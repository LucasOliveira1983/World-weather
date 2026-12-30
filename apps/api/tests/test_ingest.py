"""Coleta diária do mapa: retoma de onde parou e não insiste quando o provedor recusa."""
import asyncio
import json
import os
from datetime import date, datetime, timedelta, timezone

import httpx
import pytest
import respx

from app.connectors import OpenMeteo
from app.connectors.openmeteo import cache
from app.settings import settings

DB = os.environ.get("WW_TEST_DATABASE_URL")
MODELS = ["ecmwf_ifs025", "icon_seamless"]


def test_run_time_follows_the_redirect():
    """O horário do ICON (DWD) vem de outro servidor: o Open-Meteo responde com um desvio."""
    cache._mem.clear()
    with respx.mock(assert_all_called=False) as m:
        m.get(url__regex=r".*/data/dwd_icon/static/meta.json").mock(return_value=httpx.Response(307, headers={"location": "https://outro.example/meta.json"}))
        m.get("https://outro.example/meta.json").mock(return_value=httpx.Response(200, json={"last_run_initialisation_time": 1798372800}))
        m.get(url__regex=r".*/data/ecmwf_ifs025/static/meta.json").mock(return_value=httpx.Response(200, json={"last_run_initialisation_time": 1798372800}))
        runs = asyncio.run(OpenMeteo().run_times(MODELS))
    assert runs == dict.fromkeys(MODELS, "2026-12-27T12:00:00+00:00")


def test_refused_tells_the_limits_apart():
    from workers.tasks import refused

    def err(code, text):
        return httpx.HTTPStatusError("x", request=httpx.Request("GET", "http://x"), response=httpx.Response(code, text=text))
    assert refused(err(429, '{"reason":"Minutely API request limit exceeded. Please try again in one minute."}')) == "minute"
    assert refused(err(429, '{"reason":"Hourly API request limit exceeded. Please try again in the next hour."}')) == "hour"
    assert refused(err(429, '{"reason":"Daily API request limit exceeded. Please try again tomorrow."}')) == "day"
    assert refused(err(502, "Bad gateway")) is None and refused(httpx.ReadTimeout("")) is None


@pytest.mark.skipif(not DB, reason="sem banco de teste")
def test_ingest_resumes_where_it_stopped(monkeypatch):
    """1ª execução: o limite da hora estoura no 2º lote e ela para. 2ª: só pede o que faltou. 3ª: não pede nada."""
    import psycopg

    from workers.tasks import _ingest

    cache._mem.clear()
    monkeypatch.setattr(settings, "database_url", DB)
    asked, waits = [], []

    async def no_wait(s):
        waits.append(s)

    def forecast(req):
        lats = req.url.params["latitude"].split(",")
        asked.append(len(lats))
        if len(asked) == 2:
            return httpx.Response(429, json={"error": True, "reason": "Hourly API request limit exceeded. Please try again in the next hour."})
        one = {"timezone": "Europe/Madrid", "hourly": {"time": ["2099-01-01T00:00", "2099-01-01T03:00"],
               **{f"{v}_{m}": [1.0, 2.0] for v in ("temperature_2m", "precipitation", "wind_speed_10m", "pressure_msl")
                  for m in ("ecmwf_ifs025", "gfs_seamless", "icon_seamless", "jma_seamless")}}}
        return httpx.Response(200, content=json.dumps([{**one, "latitude": float(x), "longitude": 0.0} for x in lats]))

    today = int(datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0).timestamp())
    with psycopg.connect(DB, autocommit=True) as db:
        db.execute("update watch_points set active = false")
        ids = [db.execute("""insert into watch_points(name, country, geom, tz) values (%s, 'ES', ST_SetSRID(ST_MakePoint(0, %s), 4326)::geography, 'Europe/Madrid') returning id""",
                          (f"Coleta {i}", 40 + i)).fetchone()[0] for i in range(5)]
        try:
            with respx.mock(assert_all_called=False) as m:
                m.get(url__regex=r".*/v1/forecast.*").mock(side_effect=forecast)
                m.get(url__regex=r".*/static/meta.json").mock(return_value=httpx.Response(200, json={"last_run_initialisation_time": today}))
                run = lambda: asyncio.run(_ingest(batch=2, sleep=no_wait))  # noqa: E731
                assert run() == 16 and asked == [2, 2]         # 2 pontos × 4 modelos × 2 horários; parou no lote recusado, sem insistir
                assert 65 not in waits
                asked[:] = [0, 0]                                # as próximas respostas são boas
                assert run() == 24 and asked[2:] == [2, 1]       # só os 3 pontos que faltavam
                assert run() == 0 and asked[4:] == []
                n = db.execute("select count(distinct point_id) from forecast_points where point_id = any(%s)", (ids,)).fetchone()[0]
                assert n == 5
                last = db.execute("select status, message from ingestion_logs order by id limit 2").fetchall()
                assert last[0][0] == "error" and last[1][0] == "partial" and "Hourly" not in (last[1][1] or "") and "hour" in last[1][1]
        finally:
            db.execute("delete from forecast_points where point_id = any(%s)", (ids,))
            db.execute("delete from watch_points where id = any(%s)", (ids,))
            db.execute("delete from ingestion_logs")


def test_a_day_is_closed_only_when_it_ended_everywhere():
    from workers.tasks import closed_day
    at = lambda *a: closed_day(datetime(2026, 12, *a, tzinfo=timezone.utc))  # noqa: E731
    assert at(30, 11, 59) == date(2026, 12, 28)   # no Havaí e na linha da data ainda é dia 29
    assert at(30, 12, 0) == date(2026, 12, 29)


def test_catch_up_waits_for_the_morning_runs(monkeypatch):
    """Antes das 8h30 UTC não há previsão nova para coletar; se a verificação falhar, a coleta do mapa acontece mesmo assim."""
    from workers import tasks
    done = []

    async def verify_days(db, now, sleep):
        done.append("verificação")
        if now.day == 31:
            raise RuntimeError("banco")

    async def ingest(sleep):
        done.append("previsões")
        return 1

    class NoDb:
        def __enter__(self): return self
        def __exit__(self, *a): return False
    monkeypatch.setattr(tasks, "_verify_days", lambda db, now, sleep: verify_days(db, now, sleep) if now.day == 31 else _zero(done))
    monkeypatch.setattr(tasks, "_ingest", lambda sleep: ingest(sleep))
    monkeypatch.setattr(tasks.psycopg, "connect", lambda *a, **k: NoDb())
    run = lambda d, h, m: asyncio.run(tasks._catch_up(datetime(2026, 12, d, h, m, tzinfo=timezone.utc)))  # noqa: E731
    assert run(30, 8, 17) == 0 and done == ["verificação"]
    assert run(30, 8, 47) == 1 and done[1:] == ["verificação", "previsões"]
    with pytest.raises(RuntimeError):
        run(31, 13, 0)
    assert done[3:] == ["verificação", "previsões"]


async def _zero(done):
    done.append("verificação")
    return 0


@pytest.mark.skipif(not DB, reason="sem banco de teste")
def test_one_run_verifies_every_day_that_was_missed(monkeypatch):
    """O GitHub pulou dois dias: a primeira execução busca os boletins de cada dia que terminou e verifica todos."""
    import psycopg

    from app.connectors.base import ForecastBundle, ModelForecast
    from workers.tasks import _store_bundle, _verify_days

    cache._mem.clear()
    asked, down = [], []

    async def no_wait(s):
        pass

    def metars(req):
        ids, end = req.url.params["ids"].split(","), datetime.strptime(req.url.params["date"], "%Y%m%d_%H%M").replace(tzinfo=timezone.utc)
        asked.append((ids, req.url.params["date"], req.url.params["hours"]))
        if down:
            return httpx.Response(204)
        # boletins de hora em hora, dez minutos antes da hora cheia
        return httpx.Response(200, json=[{"icaoId": i, "obsTime": int((end - timedelta(minutes=40, hours=h)).timestamp()), "temp": 20, "wspd": 10,
                                          "wdir": "VRB", "metarType": "METAR", "rawOb": f"METAR {i}"} for i in ids for h in range(24)])

    places = [("ZZSP", "America/Sao_Paulo"), ("ZZTK", "Asia/Tokyo")]
    times = [f"2026-12-{d}T{h:02d}:00" for d in (28, 29, 30) for h in range(0, 24, 3)]
    with psycopg.connect(DB) as db:
        db.execute("update watch_points set active = false")
        ids = []
        for icao, tz in places:
            pid = db.execute("""insert into watch_points(name, country, geom, tz) values (%s, 'BR', 'SRID=4326;POINT(0 0)', %s) returning id""", (icao, tz)).fetchone()[0]
            db.execute("insert into airports(icao, name, country, geom, point_id) values (%s, %s, 'BR', 'SRID=4326;POINT(0 0)', %s)", (icao, icao, pid))
            _store_bundle(db, pid, ForecastBundle(lat=0, lon=0, timezone=tz, step_hours=3, models=[
                ModelForecast("gfs_seamless", "2026-12-28T00:00:00+00:00", times, {"temp": [22.0] * 24, "rain": [0] * 24, "wind": [18.52] * 24, "pressure": [None] * 24})]))
            ids.append(pid)
        db.commit()
        left = lambda: [r[0] for r in db.execute("select distinct valid_local::date from forecast_points where point_id = any(%s) order by 1", (ids,))]  # noqa: E731
        run = lambda d, h: asyncio.run(_verify_days(db, datetime(2026, 12, d, h, tzinfo=timezone.utc), sleep=no_wait))  # noqa: E731
        try:
            with respx.mock(assert_all_called=False) as m:
                m.get(url__regex=r".*/api/data/metar.*").mock(side_effect=metars)
                assert run(30, 13) > 0
                # cada estação no seu fuso: 23h30 do dia 28 é 14h30 UTC em Tóquio e 2h30 UTC do dia 29 em São Paulo
                assert asked == [(["ZZTK"], "20261228_1430", "24"), (["ZZSP"], "20261229_0230", "24"),
                                 (["ZZTK"], "20261229_1430", "24"), (["ZZSP"], "20261230_0230", "24")]
                got = db.execute("""select valid_date, variable, sum(n)::int, sum(sum_abs) from forecast_verifications
                                    where point_id = %s group by 1, 2 order by 1, 2""", (ids[0],)).fetchall()
                assert got == [(date(2026, 12, d), v, 8, e) for d in (28, 29) for v, e in (("temp", 16.0), ("wind", 0.0))]  # os 8 horários do dia
                assert left() == [date(2026, 12, 30)]
                assert run(30, 14) == 0 and len(asked) == 4                     # nada falta: nem pergunta
                down.append(1)
                assert run(31, 13) == 0 and left() == [date(2026, 12, 30)]      # AWC fora do ar: guarda as previsões e tenta depois
                down.clear()
                assert run(31, 14) > 0 and left() == []
        finally:
            db.rollback()
            for q in ("forecast_verifications", "observations", "forecast_points"):
                db.execute(f"delete from {q} where point_id = any(%s)", (ids,))
            db.execute("delete from airports where icao like 'ZZ%'")
            db.execute("delete from watch_points where id = any(%s)", (ids,))
            db.execute("delete from ingestion_logs")
            db.commit()
