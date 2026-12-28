import json
import os
from datetime import date, datetime, timezone
from pathlib import Path

import httpx
import pytest
import respx
from fastapi.testclient import TestClient

from app.connectors.awc import hour_slot, parse_metar_csv, parse_metar_json
from app.main import app

FIX = Path(__file__).parent / "fixtures"
client = TestClient(app)


def test_parse_cache_csv_real_sample():
    obs = {o["station"]: o for o in parse_metar_csv((FIX / "metars_sample.csv").read_text())}
    assert len(obs) == 5
    assert obs["URWW"]["wind_kmh"] == pytest.approx(18.5)   # 05 m/s no boletim -> 10 kt no CSV
    assert obs["URWW"]["type"] == "SPECI"
    assert obs["KSAT"]["pressure_hpa"] == 1025.2             # SLP só existe nos EUA
    assert obs["SBGR"]["pressure_hpa"] is None                # QNH não é pressão ao nível do mar
    assert obs["KPVG"]["gust_kmh"] == pytest.approx(37.0)
    assert obs["KPVG"]["dewpoint_c"] is None
    assert obs["SBGR"]["observed_utc"] == datetime(2026, 12, 28, 15, tzinfo=timezone.utc)


def test_parse_json_real_sample():
    o = parse_metar_json(json.loads((FIX / "metar_sbgr.json").read_text()))
    assert o["station"] == "SBGR" and o["temp_c"] == 30 and o["qnh_hpa"] == 1020
    assert o["observed_utc"].startswith("2026-12-28T15:00")
    assert parse_metar_json([]) is None


def test_hour_slot():
    sp = "America/Sao_Paulo"
    assert hour_slot(datetime(2026, 12, 28, 15, 53, tzinfo=timezone.utc), sp) == datetime(2026, 12, 28, 13)
    assert hour_slot(datetime(2026, 12, 28, 15, 0, tzinfo=timezone.utc), sp) == datetime(2026, 12, 28, 12)
    assert hour_slot(datetime(2026, 12, 28, 15, 22, tzinfo=timezone.utc), sp) is None  # longe da hora cheia


@respx.mock
def test_latest_observation_endpoint():
    respx.get(url__regex=r".*/api/data/metar.*").mock(
        return_value=httpx.Response(200, json=json.loads((FIX / "metar_sbgr.json").read_text())))
    r = client.get("/v1/observations/latest", params={"lat": -23.43, "lon": -46.47}).json()
    assert r["station"]["icao"] == "SBGR" and r["observation"]["temp_c"] == 30
    far = client.get("/v1/observations/latest", params={"lat": -60, "lon": -30}).json()
    assert far["observation"] is None
    # Santos (nível do mar): Congonhas fica a ~50 km e ~800 m acima -> não representa
    santos = client.get("/v1/observations/latest", params={"lat": -23.96, "lon": -46.33, "elevation": 5}).json()
    assert santos["observation"] is None
    # Guarulhos na altitude do aeroporto: representa
    gru = client.get("/v1/observations/latest", params={"lat": -23.43, "lon": -46.47, "elevation": 750}).json()
    assert gru["observation"]["station"] == "SBGR"
    hi = client.get("/v1/observations/latest", params={"lat": -23.43, "lon": -46.47, "elevation": 0}).json()
    assert hi["observation"] is None and "m" in hi["reason"]


# ---------- integração com o banco (roda no CI com PostGIS; localmente se WW_TEST_DATABASE_URL existir) ----------
DB = os.environ.get("WW_TEST_DATABASE_URL")


@pytest.mark.skipif(not DB, reason="sem banco de teste")
def test_metar_ingestion_and_verification():
    import psycopg

    from app.connectors.base import ForecastBundle, ModelForecast
    from workers.tasks import _store_bundle, store_metars, verify

    obs = parse_metar_csv((FIX / "metars_sample.csv").read_text())
    # SPECI sintético na mesma hora cheia: o METAR de rotina deve prevalecer
    obs.append({**next(o for o in obs if o["station"] == "SBGR"), "type": "SPECI", "temp_c": 28.0,
                "observed_utc": datetime(2026, 12, 28, 15, 10, tzinfo=timezone.utc)})
    with psycopg.connect(DB) as db:
        tx = db.transaction(); tx.__enter__()
        try:
            pid = db.execute("""insert into watch_points(name, country, geom, tz) values
                ('São Paulo', 'BR', 'SRID=4326;POINT(-46.469 -23.432)', 'America/Sao_Paulo') returning id""").fetchone()[0]
            db.execute("""insert into airports(icao, iata, name, country, geom, point_id) values
                ('SBGR', 'GRU', 'Guarulhos', 'BR', 'SRID=4326;POINT(-46.469 -23.432)', %s)
                on conflict (icao) do update set point_id = excluded.point_id""", (pid,))
            # previsão gravada pelo mesmo caminho da coleta (_store_bundle)
            bundle = ForecastBundle(lat=-23.43, lon=-46.47, timezone="America/Sao_Paulo", step_hours=1, models=[
                ModelForecast("gfs_seamless", "2026-12-28T00:00:00+00:00", ["2026-12-28T11:00", "2026-12-28T12:00"],
                              {"temp": [30.0, 31.5], "rain": [0, 0], "wind": [9, 10], "pressure": [1012, 1012]})])
            assert _store_bundle(db, pid, bundle) == 2

            assert store_metars(db, obs) == 2  # METAR + SPECI de SBGR; outras estações não monitoradas
            t = db.execute("select temp_c, report_type from observations where point_id = %s", (pid,)).fetchall()
            assert t == [(30.0, "METAR")]

            assert verify(db, date(2026, 12, 28)) == 2  # temp e vento
            v = {r[0]: r[1:] for r in db.execute("""select variable, n, sum_abs, sum_bias, lead_day
                                   from forecast_verifications where point_id = %s""", (pid,)).fetchall()}
            assert v["temp"] == (1, 1.5, 1.5, 0)            # run das 00 UTC do dia 28 -> antecedência 0 dias
            assert v["wind"][1] == pytest.approx(4.8, abs=0.01)  # 10 km/h previsto vs 8 kt (14,8 km/h)
            # previsões do dia verificado foram apagadas para economizar espaço
            assert db.execute("select count(*) from forecast_points where point_id = %s", (pid,)).fetchone()[0] == 0
        finally:
            tx.__exit__(Exception, Exception("rollback"), None)
