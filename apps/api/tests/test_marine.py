import httpx
import respx
from fastapi.testclient import TestClient

from app.connectors.marine import parse_marine
from app.main import app

client = TestClient(app)
TIMES = ["2026-12-29T00:00", "2026-12-29T03:00", "2026-12-29T06:00"]


def sea(lat=-24.0, lon=-46.25, **over):
    h = {"time": TIMES}
    for m, w in {"ecmwf_wam": 0.2, "meteofrance_wave": 1.3, "ncep_gfswave025": 0.9, "dwd_gwam": 0.6}.items():
        h[f"wave_height_{m}"] = [w, w + 0.1, w]
        h[f"wave_period_{m}"] = [5, 5, 6]
        h[f"wave_direction_{m}"] = [120, 130, 140]
        h[f"swell_wave_height_{m}"] = [w / 2] * 3
    h.update(over)
    return {"latitude": lat, "longitude": lon, "timezone": "America/Sao_Paulo", "hourly": h}


def test_coastal_city_gets_four_institutes():
    r = parse_marine(sea(), -23.96, -46.33)
    assert r["available"] and r["step_hours"] == 3
    assert [m["institute"] for m in r["models"]] == ["ECMWF", "Météo-France", "NOAA", "DWD"]
    assert r["location"]["distance_km"] < 15


def without(*models, **kw):
    return sea(**kw, **{f"wave_height_{m}": [None] * 3 for m in models})


def test_inland_cities_seen_only_by_coarse_grids_have_no_sea():
    # Petrópolis (serra): só o DWD; Joinville e Linhares: NOAA e DWD, sem nenhum dos que respeitam a costa
    assert parse_marine(without("ecmwf_wam", "meteofrance_wave", "ncep_gfswave025", lat=-22.5, lon=-43.2), -22.5, -43.18)["available"] is False
    assert parse_marine(without("ecmwf_wam", "meteofrance_wave", lat=-26.3, lon=-48.8), -26.3, -48.85)["available"] is False
    # São Luís: dois institutos, um deles o ECMWF
    assert parse_marine(without("meteofrance_wave", "ncep_gfswave025", lat=-2.5, lon=-44.3), -2.53, -44.3)["available"] is True


def test_rivers_and_lakes_are_not_the_sea():
    def at(lat, lon):
        return parse_marine(sea(lat=lat, lon=lon), lat, lon)["available"]
    for name, lat, lon in [("Chicago", 41.88, -87.63), ("Porto Alegre", -30.03, -51.23), ("Pelotas", -31.77, -52.34),
                           ("Belém", -1.46, -48.5), ("Macapá", 0.04, -51.07), ("Buenos Aires", -34.61, -58.44)]:
        assert at(lat, lon) is False, name
    for name, lat, lon in [("Rio Grande", -32.03, -52.1), ("Tramandaí", -29.99, -50.13), ("Santos", -23.96, -46.33),
                           ("Montevidéu", -34.9, -56.16), ("Nova York", 40.71, -74.01)]:
        assert at(lat, lon) is True, name


def test_land_mask_model_is_dropped():
    # célula encostada na terra: zero o tempo todo não é previsão
    r = parse_marine(sea(wave_height_ncep_gfswave025=[0, 0, 0]), -23.96, -46.33)
    assert "NOAA" not in [m["institute"] for m in r["models"]]


def test_inland_city_has_no_sea():
    empty = sea(**{f"wave_height_{m}": [None] * 3 for m in ["ecmwf_wam", "meteofrance_wave", "ncep_gfswave025", "dwd_gwam"]})
    assert parse_marine(empty, -23.55, -46.63)["available"] is False
    # o serviço achou mar, mas a 100 km: a cidade não é do litoral
    assert parse_marine(sea(lat=-24.5, lon=-45.5), -23.55, -46.63)["available"] is False


@respx.mock
def test_marine_endpoint_and_provider_failure():
    respx.get(url__regex=r".*/v1/marine.*").mock(return_value=httpx.Response(200, json=sea()))
    r = client.get("/v1/marine", params={"lat": -23.96, "lon": -46.33})
    assert r.status_code == 200 and r.json()["available"]
    respx.get(url__regex=r".*/v1/marine.*").mock(return_value=httpx.Response(500))
    assert client.get("/v1/marine", params={"lat": 40.1, "lon": -30.1}).status_code == 502


@respx.mock
def test_compare_includes_cloud_and_snow_by_default():
    h = {"time": TIMES}
    for m in ["ecmwf_ifs025", "gfs_seamless"]:
        h[f"temperature_2m_{m}"] = [-1, -2, -3]
        h[f"precipitation_{m}"] = [0.5, 0.5, 0]
        h[f"wind_speed_10m_{m}"] = [5, 5, 5]
        h[f"cloud_cover_{m}"] = [100, 80, 10]
        h[f"snowfall_{m}"] = [0.7, 0.4, 0]
    respx.get(url__regex=r".*/v1/forecast.*").mock(return_value=httpx.Response(
        200, json={"latitude": 45.0, "longitude": 7.0, "timezone": "Europe/Rome", "hourly": h}))
    respx.get(url__regex=r".*/static/meta.json").mock(return_value=httpx.Response(200, json={}))
    j = client.get("/v1/forecast/compare", params={"lat": 45.0, "lon": 7.0, "models": "ecmwf_ifs025,gfs_seamless"}).json()
    assert j["models"][0]["values"]["cloud"] == [100, 80, 10]
    assert j["consolidated"]["snow"][0]["rain_prob"] == 1.0  # os dois preveem neve
    assert j["consolidated"]["cloud"][2]["agreement"] == 100
