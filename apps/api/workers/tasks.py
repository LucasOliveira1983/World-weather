"""Workers de coleta e verificação (Celery).

- ingest_watchlist: a cada ciclo de modelo, grava o que cada modelo previu para
  os pontos monitorados (model_runs + forecast_points). É o histórico próprio
  que permite o ranking mundial de desempenho.
- verify_day: compara previsões antigas com observações e grava o erro em
  forecast_verifications; daí saem os pesos do modo ponderado.

Rodar:  celery -A workers.tasks worker -B --loglevel=info
"""
from __future__ import annotations

import asyncio
from datetime import date, timedelta

import psycopg
from celery import Celery
from celery.schedules import crontab

from app.connectors import OpenMeteo
from app.registry import DEFAULT_MODELS
from app.settings import settings

celery = Celery("worldweather", broker=settings.redis_url or "redis://localhost:6379/0")
celery.conf.beat_schedule = {
    # Modelos globais rodam a cada 6 h e ficam disponíveis algumas horas depois.
    "ingest": {"task": "workers.tasks.ingest_watchlist", "schedule": crontab(minute=20, hour="*/3")},
    "verify": {"task": "workers.tasks.verify_day", "schedule": crontab(minute=0, hour=4)},
}

VARS = ["temp", "rain", "wind", "pressure"]


@celery.task
def ingest_watchlist() -> int:
    return asyncio.run(_ingest())


async def _ingest() -> int:
    om = OpenMeteo()
    n = 0
    with psycopg.connect(settings.database_url) as db:
        points = db.execute("select id, ST_Y(geom::geometry), ST_X(geom::geometry) from watch_points where active").fetchall()
        for pid, lat, lon in points:
            try:
                bundle = await om.forecast(lat, lon, DEFAULT_MODELS, VARS, days=7, step_hours=1)
            except Exception as e:
                db.execute("insert into ingestion_logs(source_id, status, message) values ('open-meteo','error',%s)", (str(e),))
                continue
            for mf in bundle.models:
                if not mf.run_time:
                    continue
                run_id = db.execute(
                    """insert into model_runs(model_id, run_time, source_id) values (%s,%s,'open-meteo')
                       on conflict (model_id, run_time) do update set fetched_at = now() returning id""",
                    (mf.model_id, mf.run_time)).fetchone()[0]
                rows = [(run_id, pid, t, bundle.timezone, *(mf.values[v][i] for v in VARS))
                        for i, t in enumerate(mf.times)]
                with db.cursor() as cur:
                    cur.executemany(
                        """insert into forecast_points(run_id, point_id, valid_local, tz, temp_c, precip_mm, wind_kmh, pressure_hpa)
                           values (%s,%s,%s,%s,%s,%s,%s,%s) on conflict do nothing""", rows)
                n += len(rows)
        db.execute("insert into ingestion_logs(source_id, status, rows) values ('open-meteo','ok',%s)", (n,))
    return n


@celery.task
def verify_day(day: str | None = None) -> int:
    """Erro absoluto por modelo, variável e horizonte para o dia indicado (padrão: ontem)."""
    d = date.fromisoformat(day) if day else date.today() - timedelta(days=1)
    with psycopg.connect(settings.database_url) as db:
        cur = db.execute(
            """insert into forecast_verifications(model_id, point_id, variable, lead_hours, valid_date, abs_error, bias)
               select r.model_id, f.point_id, 'temp',
                      extract(epoch from (f.valid_local - (r.run_time at time zone f.tz))) / 3600,
                      %s, abs(f.temp_c - o.temp_c), f.temp_c - o.temp_c
                 from forecast_points f
                 join model_runs r on r.id = f.run_id
                 join observations o on o.point_id = f.point_id and o.observed_local = f.valid_local
                where f.valid_local::date = %s and f.temp_c is not null and o.temp_c is not null
               on conflict do nothing""", (d, d))
        return cur.rowcount
