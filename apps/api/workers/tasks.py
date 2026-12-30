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
from datetime import date, datetime, timedelta, timezone
from time import monotonic

import httpx
import psycopg
from celery import Celery
from celery.schedules import crontab

from app.connectors import AviationWeather, OpenMeteo
from app.connectors.awc import hour_slot
from app.connectors.base import http_client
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
def ingest_watchlist(everything: str = "") -> int:
    """`everything="todos"` coleta de novo até quem já tem a previsão de hoje."""
    return asyncio.run(_ingest(everything=bool(everything)))


# O que falta coletar: pontos em que menos da metade dos modelos tem uma rodada de hoje (UTC). Assim a tarefa pode
# rodar várias vezes no dia: a primeira pega tudo e as outras só completam o que não veio.
PENDING = """
select w.id, ST_Y(w.geom::geometry), ST_X(w.geom::geometry) from watch_points w
 where w.active and (%s or (
       select count(distinct r.model_id) from forecast_points f join model_runs r on r.id = f.run_id
        where f.point_id = w.id and r.run_time >= date_trunc('day', now() at time zone 'utc') at time zone 'utc') < %s)
 order by w.id"""


def refused(e: Exception) -> str | None:
    """'minute', 'hour' ou 'day' quando o Open-Meteo recusou por excesso de consultas (429); None nos outros erros."""
    if isinstance(e, httpx.HTTPStatusError) and e.response.status_code == 429:
        reason = e.response.text.lower()
        return "day" if "daily" in reason else "hour" if "hourly" in reason else "minute"
    return None


async def _ingest(batch: int = 10, pause: float = 6, everything: bool = False, budget: float = 22 * 60, sleep=asyncio.sleep) -> int:
    """Previsões de todos os modelos para os pontos monitorados, em lotes de 10.

    O Open-Meteo conta cada local × modelos dentro do limite por minuto (600 no plano gratuito): por isso a
    pausa entre lotes. Se o limite do minuto estourar, espera e tenta de novo. Se estourar o da hora ou o do dia,
    se três lotes seguidos ficarem sem resposta ou se o tempo acabar, para aqui: a próxima execução do dia
    (outra máquina, outro endereço) continua de onde esta parou.
    """
    om = OpenMeteo(http_client(45, connect=8))
    start, rows, calls, done, silent, stop = monotonic(), 0, 0, 0, 0, ""
    with psycopg.connect(settings.database_url) as db:
        points = db.execute(PENDING, (everything, len(DEFAULT_MODELS) // 2)).fetchall()
        lots = [points[i:i + batch] for i in range(0, len(points), batch)]
        run_ids: dict[tuple[str, str], int] = {}
        for k, lot in enumerate(lots, 1):
            if monotonic() - start > budget:
                stop = "tempo da tarefa esgotado"
                break
            if k > 1:
                await sleep(pause)
            t0, bundles, error, limit = monotonic(), None, "", None
            for attempt in range(3):
                if attempt:
                    await sleep(65 if limit == "minute" else 5)
                try:
                    bundles = await om.forecast_many([(lat, lon) for _, lat, lon in lot], DEFAULT_MODELS, VARS, days=5, step_hours=3)
                    calls += 1
                    break
                except Exception as e:
                    limit, error = refused(e), f"{type(e).__name__} {str(e)[:160]}"
                    print(f"lote {k} de {len(lots)}: {error}" + (f" (limite por {limit})" if limit else ""))
                    if limit in ("hour", "day"):
                        break
            if bundles is None:
                silent += 1
                db.execute("insert into ingestion_logs(source_id, status, message) values ('open-meteo','error',%s)", (error,))
                db.commit()
                if limit in ("hour", "day") or silent == 3:
                    stop = f"limite do Open-Meteo por {limit}" if limit else "o Open-Meteo não responde"
                    break
                continue
            silent, t1 = 0, monotonic()
            for (pid, _, _), bundle in zip(lot, bundles):
                rows += _store_bundle(db, pid, bundle, run_ids)
            db.commit()
            done += len(lot)
            print(f"lote {k} de {len(lots)}: {len(lot)} pontos (previsão em {t1 - t0:.1f} s, banco em {monotonic() - t1:.1f} s)")
        db.execute("insert into ingestion_logs(source_id, status, rows, calls, message) values ('open-meteo',%s,%s,%s,%s)",
                   ("ok" if done == len(points) else "partial", rows, calls, stop or None))
    print(f"{done} de {len(points)} pontos coletados" + (f"; parou antes do fim: {stop}" if stop else ""))
    return rows


def check_models(*paths: str) -> int:
    """Mostra a resposta do Open-Meteo para o horário da última rodada de cada modelo (e de outros caminhos pedidos)."""
    n = 0
    for path in [*(m.meta_path for m in MODELS.values()), *paths]:
        try:
            r = httpx.get(f"{settings.open_meteo_url}/data/{path}/static/meta.json", timeout=20, follow_redirects=True)
            ts = r.json().get("last_run_initialisation_time") if r.status_code == 200 else None
            via = f" (desviado para {r.url.host})" if r.history else ""
            print(f"{path}: {r.status_code} {datetime.fromtimestamp(ts, timezone.utc).isoformat() if ts else r.text[:160]!r}{via}")
            n += bool(ts)
        except Exception as e:
            print(f"{path}: {type(e).__name__} {str(e)[:160]}")
    return n


def check_rain_steps() -> int:
    """Confere com dados de verdade como o Open-Meteo rotula a chuva de 3 em 3 horas (diagnóstico; não grava nada).

    Compara a soma das três horas antes e a das três horas depois de cada horário com o valor de 3 em 3 h.
    """
    ok = 0
    for place, lat, lon in (("Manaus", -3.1, -60.02), ("Santos", -23.96, -46.33), ("Belém", -1.45, -48.5)):
        q = {"latitude": lat, "longitude": lon, "hourly": "precipitation", "forecast_days": 3, "timezone": "America/Sao_Paulo",
             "models": ",".join(DEFAULT_MODELS)}
        h1 = httpx.get(f"{settings.open_meteo_url}/v1/forecast", params=q, timeout=60).json()["hourly"]
        h3 = httpx.get(f"{settings.open_meteo_url}/v1/forecast", params={**q, "temporal_resolution": "hourly_3"}, timeout=60).json()["hourly"]
        for m in DEFAULT_MODELS:
            one, three = h1.get(f"precipitation_{m}") or [], h3.get(f"precipitation_{m}") or []
            before = after = total = 0.0
            for i, t in enumerate(h3["time"]):
                j = h1["time"].index(t)
                if j < 3 or j + 3 > len(one) or i >= len(three) or None in (three[i], *one[j - 2:j + 3]):
                    continue
                total += three[i]
                before += abs(three[i] - sum(one[j - 2:j + 1]))
                after += abs(three[i] - sum(one[j:j + 3]))
            print(f"{place} {m}: total {total:.1f} mm | diferença para as 3 h antes {before:.1f} | para as 3 h depois {after:.1f}")
            ok += total > 0 and before < after
    return ok


def _store_bundle(db, pid: int, bundle, run_ids: dict[tuple[str, str], int] | None = None) -> int:
    """Grava as previsões de um ponto. `run_ids` guarda o número de cada rodada já vista, para não perguntar de novo ao banco."""
    run_ids = {} if run_ids is None else run_ids
    rows = []
    for mf in bundle.models:
        if not mf.run_time:
            continue
        key = (mf.model_id, mf.run_time)
        if key not in run_ids:
            run_ids[key] = db.execute(
                """insert into model_runs(model_id, run_time, source_id) values (%s,%s,'open-meteo')
                   on conflict (model_id, run_time) do update set fetched_at = now() returning id""", key).fetchone()[0]
        rows += [(run_ids[key], pid, t, bundle.timezone, *(mf.values[v][i] for v in VARS)) for i, t in enumerate(mf.times)]
    with db.cursor() as cur:
        cur.executemany(
            """insert into forecast_points(run_id, point_id, valid_local, tz, temp_c, precip_mm, wind_kmh, pressure_hpa)
               values (%s,%s,%s,%s,%s,%s,%s,%s) on conflict do nothing""", rows)
    return len(rows)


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
