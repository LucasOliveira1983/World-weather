import json

import httpx
import respx
from fastapi.testclient import TestClient

from app import main
from app.connectors.nws import parse_alerts
from app.main import app
from app.registry import DEFAULT_MODELS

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
    # a mesma cidade, para muita gente: a rede da Vercel guarda por 10 min e, se o provedor cair, vale a última por 6 h
    assert r.headers["cache-control"] == "public, max-age=0, s-maxage=600, stale-while-revalidate=600, stale-if-error=21600"
    assert j["consolidated"]["temp"][2] is None
    assert j["attribution"]


@respx.mock
def test_rain_is_labelled_by_the_start_of_the_interval():
    """O Open-Meteo põe às 18h a chuva das 15h às 18h; aqui "15h" quer dizer das 15h às 18h, e o último horário não fica vazio."""
    day = [f"2026-12-{d}T{h:02d}:00" for d in (30, 31) for h in range(0, 24, 3)]
    sent = {"latitude": 1.0, "longitude": 1.0, "timezone": "UTC", "hourly": {
        "time": day, "temperature_2m": list(range(16)), "precipitation": [0, 0, 0, 0, 0, 0, 7, 0, 5] + [0] * 7, "snowfall": [0] * 16}}
    route = respx.get(url__regex=r".*/v1/forecast.*").mock(return_value=httpx.Response(200, json=sent))
    respx.get(url__regex=r".*/static/meta.json").mock(return_value=httpx.Response(200, json={}))
    j = client.get("/v1/forecast/compare", params={"lat": 1.01, "lon": 1.01, "models": "gfs_seamless", "days": 1, "step_hours": 3, "variables": "temp,rain"}).json()
    v = j["models"][0]["values"]
    assert route.calls[0].request.url.params["forecast_days"] == "2"       # um dia a mais, para as 21h terem valor
    assert len(j["times"]) == len(v["rain"]) == len(v["temp"]) == 8
    assert v["rain"] == [0, 0, 0, 0, 0, 7, 0, 5]                             # 15h às 18h e 21h às 24h
    assert v["temp"] == list(range(8))                                      # a temperatura é a do horário: não anda
    assert client.get("/v1/forecast/compare", params={"lat": 1, "lon": 1, "step_hours": 2}).status_code == 422


@respx.mock
def test_forecast_many_places():
    """Vários lugares em lotes de 12; a segunda vez não consulta de novo; provedor fora do ar: vale a última resposta."""
    one = payload()
    for m in DEFAULT_MODELS:
        one["hourly"].setdefault(f"temperature_2m_{m}", [20, 21, 22]); one["hourly"].setdefault(f"precipitation_{m}", [0, 1, 0])
    route = respx.get(url__regex=r".*/v1/forecast.*").mock(side_effect=lambda r: httpx.Response(200, json=[one] * len(r.url.params["latitude"].split(","))))
    pts = ";".join(["-23.961,-46.334", "-22.9,-43.2"] + [f"{i}.5,10" for i in range(20)])
    ask = lambda: client.get("/v1/forecast/many", params={"points": pts, "days": 3})  # noqa: E731
    j = ask().json()
    assert route.call_count == 2 and len(j["places"]) == 22 and (j["places"][0]["lat"], j["places"][1]["lon"]) == (-23.96, -43.2)
    assert len(j["places"][21]["models"]) == len(DEFAULT_MODELS) and set(j["places"][0]["models"][0]["values"]) == {"temp", "rain", "cloud"}
    assert ask().json()["at"] == j["at"] and route.call_count == 2
    route.mock(return_value=httpx.Response(502))
    for v in (main.cache._mem, main.store._mem):                             # a resposta envelheceu
        for k in [k for k in v if k.startswith("many:")]:
            exp, val = v[k]; old = json.loads(val) if isinstance(val, str) else val
            old = {**old, "at": "2026-12-30T00:00:00+00:00"}; v[k] = (exp, json.dumps(old) if isinstance(val, str) else old)
    main.MANY_FRESH, fresh = 0, main.MANY_FRESH
    try:
        assert ask().json()["at"] == "2026-12-30T00:00:00+00:00"
    finally:
        main.MANY_FRESH = fresh
    for bad in ("", "a,b", "95,10", ";".join(["1,1"] * 61)):
        assert client.get("/v1/forecast/many", params={"points": bad}).status_code == 422


@respx.mock
def test_provider_failure_is_502_not_crash():
    respx.get(url__regex=r".*/v1/forecast.*").mock(return_value=httpx.Response(429, json={"error": True, "reason": "limit"}))
    r = client.get("/v1/forecast/compare", params={"lat": 10.5, "lon": 10.5})
    assert r.status_code == 502 and "s-maxage" not in r.headers.get("cache-control", "")  # erro nunca fica guardado


@respx.mock
def test_answer_without_the_provider_is_not_shared():
    """Com o geocodificador fora do ar a busca ainda acha aeroportos, mas essa resposta incompleta não pode ficar guardada um dia."""
    respx.get(url__regex=r".*/v1/search.*").mock(return_value=httpx.Response(500))
    r = client.get("/v1/geocode", params={"q": "guarulhos aeroporto"})
    assert r.status_code == 200 and "cache-control" not in r.headers
    assert "cache-control" not in client.get("/health").headers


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
