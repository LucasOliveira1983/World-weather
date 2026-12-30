"""Workers de coleta e verificação (Celery).

- ingest_watchlist: a cada ciclo de modelo, grava o que cada modelo previu para
  os pontos monitorados (model_runs + forecast_points). É o histórico próprio
  que permite o ranking mundial de desempenho.
- ingest_metars: uma vez por hora baixa o arquivo de cache do AWC (todos os
  METARs atuais do mundo, um único download) e grava as observações dos
  aeroportos ligados a watch_points.
- verify_day: compara previsões antigas com observações e grava o erro em
  forecast_verifications; daí saem os pesos do modo ponderado e o ranking.

Rodar:  celery -A workers.tasks worker -B --loglevel=info
"""
from __future__ import annotations

import asyncio

import httpx
from datetime import date, datetime, timedelta, timezone

import psycopg
from celery import Celery
from celery.schedules import crontab

from app.connectors import AviationWeather, OpenMeteo
from app.connectors.awc import hour_slot
from app.registry import DEFAULT_MODELS, MODELS
from app.settings import settings

celery = Celery("worldweather", broker=settings.redis_url or "redis://localhost:6379/0")
celery.conf.beat_schedule = {
    # Uma rodada por dia: às 08:40 UTC as execuções das 00 UTC de todos os modelos já saíram.
    "ingest": {"task": "workers.tasks.ingest_watchlist", "schedule": crontab(minute=40, hour=8)},
    "metars": {"task": "workers.tasks.ingest_metars", "schedule": crontab(minute=12)},
    "verify": {"task": "workers.tasks.verify_day", "schedule": crontab(minute=0, hour=4)},
}

VARS = ["temp", "rain", "wind", "pressure"]


@celery.task
def ingest_watchlist() -> int:
    return asyncio.run(_ingest())


async def _ingest(batch: int = 10, pause: float = 6, retry_after: float = 65) -> int:
    """Previsões de todos os modelos para os pontos monitorados, em lotes de 10.

    O Open-Meteo conta cada local × modelos dentro do limite por minuto (600 no plano gratuito): com 200+
    pontos, lotes em sequência rápida estouram o limite. Por isso há uma pausa entre lotes e, se um lote
    falhar, nova tentativa depois de um minuto. Lotes de 25 pontos × 7 modelos às vezes passavam de 15 s
    de resposta (tempo esgotado): lotes menores e 60 s de espera.
    """
    om = OpenMeteo(httpx.AsyncClient(timeout=60))
    n = 0
    with psycopg.connect(settings.database_url) as db:
        points = db.execute("select id, ST_Y(geom::geometry), ST_X(geom::geometry) from watch_points where active order by id").fetchall()
        calls, failed = 0, 0
        for i in range(0, len(points), batch):
            chunk = points[i:i + batch]
            if i:
                await asyncio.sleep(pause)
            bundles = None
            for attempt in range(2):
                try:
                    bundles = await om.forecast_many([(lat, lon) for _, lat, lon in chunk], DEFAULT_MODELS, VARS, days=5, step_hours=3)
                    calls += 1
                    break
                except Exception as e:
                    print(f"lote {i // batch + 1}: {type(e).__name__} {str(e)[:200]}" + (" (nova tentativa em 1 min)" if attempt == 0 else ""))
                    if attempt == 0:
                        await asyncio.sleep(retry_after)
                    else:
                        db.execute("insert into ingestion_logs(source_id, status, message) values ('open-meteo','error',%s)", (str(e)[:500],))
                        db.commit()
            if bundles is None:
                failed += len(chunk)
                continue
            for (pid, _, _), bundle in zip(chunk, bundles):
                n += _store_bundle(db, pid, bundle)
            db.commit()
        db.execute("insert into ingestion_logs(source_id, status, rows, calls) values ('open-meteo','ok',%s,%s)", (n, calls))
    print(f"{len(points) - failed} de {len(points)} pontos coletados")
    return n


def check_models(*paths: str) -> int:
    """Mostra a resposta do Open-Meteo para o horário da última rodada de cada modelo (e de outros caminhos pedidos)."""
    n = 0
    for path in [*(m.meta_path for m in MODELS.values()), *paths]:
        try:
            r = httpx.get(f"{settings.open_meteo_url}/data/{path}/static/meta.json", timeout=20)
            ts = r.json().get("last_run_initialisation_time") if r.status_code == 200 else None
            print(f"{path}: {r.status_code} {datetime.fromtimestamp(ts, timezone.utc).isoformat() if ts else r.text[:160]!r}")
            n += bool(ts)
        except Exception as e:
            print(f"{path}: {type(e).__name__} {str(e)[:160]}")
    return n


def _store_bundle(db, pid: int, bundle) -> int:
    n = 0
    for mf in bundle.models:
        if not mf.run_time:
            continue
        run_id = db.execute(
            """insert into model_runs(model_id, run_time, source_id) values (%s,%s,'open-meteo')
               on conflict (model_id, run_time) do update set fetched_at = now() returning id""",
            (mf.model_id, mf.run_time)).fetchone()[0]
        rows = [(run_id, pid, t, bundle.timezone, *(mf.values[v][i] for v in VARS)) for i, t in enumerate(mf.times)]
        with db.cursor() as cur:
            cur.executemany(
                """insert into forecast_points(run_id, point_id, valid_local, tz, temp_c, precip_mm, wind_kmh, pressure_hpa)
                   values (%s,%s,%s,%s,%s,%s,%s,%s) on conflict do nothing""", rows)
        n += len(rows)
    return n


@celery.task
def ingest_metars() -> int:
    obs = asyncio.run(AviationWeather().all_current())
    with psycopg.connect(settings.database_url) as db:
        n = store_metars(db, obs)
        db.execute("insert into ingestion_logs(source_id, status, rows, calls) values ('awc','ok',%s,1)", (n,))
        return n


def store_metars(db, observations: list[dict]) -> int:
    """Grava METARs dos aeroportos monitorados, na hora cheia local que representam.

    Um METAR de rotina tem prioridade sobre um SPECI da mesma hora; boletins
    repetidos não duplicam (chave point_id + hora + fonte).
    """
    stations = {icao: (pid, tz) for icao, pid, tz in db.execute(
        """select a.icao, a.point_id, w.tz from airports a
             join watch_points w on w.id = a.point_id where w.active""").fetchall()}
    rows = []
    for o in sorted(observations, key=lambda o: o["type"] != "METAR"):  # METAR primeiro
        if o["station"] not in stations:
            continue
        pid, tz = stations[o["station"]]
        slot = hour_slot(o["observed_utc"], tz)
        if slot is None:
            continue
        rows.append((pid, slot, o["station"], o["temp_c"], o["wind_kmh"], o["pressure_hpa"], o["observed_utc"],
                     o["dewpoint_c"], o["gust_kmh"], o["wind_dir_deg"], o["type"], o["raw"]))
    with db.cursor() as cur:
        cur.executemany(
            """insert into observations(point_id, observed_local, source_id, station_id, temp_c, wind_kmh, pressure_hpa,
                                        observed_utc, dewpoint_c, gust_kmh, wind_dir_deg, report_type, raw_text)
               values (%s,%s,'awc',%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) on conflict do nothing""", rows)
    return len(rows)


# variável na verificação -> coluna em forecast_points / observations
VERIFY_VARS = {"temp": "temp_c", "wind": "wind_kmh", "pressure": "pressure_hpa"}


@celery.task
def verify_day(day: str | None = None) -> int:
    """Erro absoluto por modelo, variável e horizonte para o dia indicado (padrão: ontem)."""
    d = date.fromisoformat(day) if day else date.today() - timedelta(days=1)
    with psycopg.connect(settings.database_url) as db:
        return verify(db, d)


def verify(db, d: date) -> int:
    """Grava o erro agregado do dia d e apaga previsões que já não serão verificadas."""
    total = 0
    for var, col in VERIFY_VARS.items():
        cur = db.execute(
            f"""insert into forecast_verifications(model_id, point_id, variable, lead_day, valid_date, n, sum_abs, sum_bias)
                select r.model_id, f.point_id, %s,
                       floor(extract(epoch from (f.valid_local - (r.run_time at time zone f.tz))) / 86400)::smallint as lead_day,
                       %s, count(*), sum(abs(f.{col} - o.{col})), sum(f.{col} - o.{col})
                  from forecast_points f
                  join model_runs r on r.id = f.run_id
                  join observations o on o.point_id = f.point_id and o.observed_local = f.valid_local
                 where f.valid_local::date = %s and f.{col} is not null and o.{col} is not null
                 group by 1, 2, 4
                on conflict do nothing""", (var, d, d))
        total += cur.rowcount
    # previsões do dia verificado (e anteriores) não servem mais: libera espaço
    db.execute("delete from forecast_points where valid_local < %s", (d + timedelta(days=1),))
    db.execute("delete from observations where observed_local < %s", (d - timedelta(days=30),))
    db.execute("refresh materialized view model_skill")
    return total
