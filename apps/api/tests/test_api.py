import httpx
import respx
from fastapi.testclient import TestClient

from app.connectors.nws import parse_alerts
from app.main import app

client = TestClient(app)
MODELS = ["ecmwf_ifs025", "ecmwf_aifs025_single", "gfs_seamless"]


def payload():
    times = ["2026-12-27T00:00", "2026-12-27T03:00", "2026-12-27T06:00"]
    h = {"time": times}
    for i, m in enumerate(MODELS):
        h[f"temperature_2m_{m}"] = [20 + i, 21 + i, None]
        h[f"precipitation_{m}"] = [0, 1.0 * i, 0]
    return {"latitude": -23.95, "longitude": -46.35, "timezone": "America/Sao_Paulo", "hourly": h}


@respx.mock
def test_compare_returns_models_and_consensus():
    respx.get(url__regex=r".*/v1/forecast.*").mock(return_value=httpx.Response(200, json=payload()))
    respx.get(url__regex=r".*/static/meta.json").mock(return_value=httpx.Response(200, json={"last_run_initialisation_time": 1798372800}))
    r = client.get("/v1/forecast/compare", params={"lat": -23.96, "lon": -46.33, "models": ",".join(MODELS), "variables": "temp,rain", "mode": "mean"})
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["step_hours"] == 3 and len(j["models"]) == 3
    assert 0 <= j["now_index"] < len(j["times"])
    assert j["models"][0]["run_time"].startswith("2026-12-27T12:00")
    t0 = j["consolidated"]["temp"][0]
    # ECMWF (20, 21) vira um grupo = 20.5; GFS = 22 -> média 21.25 com 2 grupos
    assert t0["n_groups"] == 2 and abs(t0["value"] - 21.25) < 1e-9
    assert j["consolidated"]["temp"][2] is None
    assert j["attribution"]


@respx.mock
def test_provider_failure_is_502_not_crash():
    respx.get(url__regex=r".*/v1/forecast.*").mock(return_value=httpx.Response(429, json={"error": True, "reason": "limit"}))
    r = client.get("/v1/forecast/compare", params={"lat": 10.5, "lon": 10.5})
    assert r.status_code == 502


def test_geocode_accepts_coordinates():
    r = client.get("/v1/geocode", params={"q": "-23.96, -46.33"})
    assert r.status_code == 200 and r.json()[0]["kind"] == "coordinate"
    assert client.get("/v1/geocode", params={"q": "95, 10"}).status_code == 422


def test_catalogue_and_sources():
    ms = client.get("/v1/models").json()
    assert {m["group"] for m in ms if m["institute"] == "ECMWF"} == {"ecmwf"}
    assert "open-meteo" in client.get("/v1/sources").json()


def test_nws_alert_fields_are_preserved():
    a = parse_alerts({"features": [{"properties": {"id": "x", "event": "Winter Storm Warning", "severity": "Severe",
                                                    "senderName": "NWS New York NY", "expires": "2026-12-28T12:00:00-05:00"}}]})[0]
    assert a["severity"] == "Severe" and a["issuer"] == "NWS New York NY" and a["expires"]


@respx.mock
def test_forecast_many_splits_locations():
    import asyncio

    from app.connectors.openmeteo import OpenMeteo

    a, b = payload(), {**payload(), "latitude": 40.7, "longitude": -74.0, "timezone": "America/New_York"}
    route = respx.get(url__regex=r".*/v1/forecast.*").mock(return_value=httpx.Response(200, json=[a, b]))
    respx.get(url__regex=r".*/static/meta.json").mock(return_value=httpx.Response(200, json={"last_run_initialisation_time": 1798372800}))
    bundles = asyncio.run(OpenMeteo().forecast_many([(-23.96, -46.33), (40.71, -74.01)], MODELS, ["temp"], days=1, step_hours=3))
    assert route.call_count == 1                       # uma requisição para os dois pontos
    assert [b.timezone for b in bundles] == ["America/Sao_Paulo", "America/New_York"]
    assert "-23.9600,40.7100" in str(route.calls[0].request.url).replace("%2C", ",")
