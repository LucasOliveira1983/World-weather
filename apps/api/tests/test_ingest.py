"""Coleta diária do mapa: retoma de onde parou e não insiste quando o provedor recusa."""
import asyncio
import json
import os
from datetime import datetime, timezone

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
