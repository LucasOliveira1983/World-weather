from datetime import datetime
from zoneinfo import ZoneInfo

import httpx
import pytest
import respx
from fastapi.testclient import TestClient

from app.main import app
from app.search import nearest_airport, now_index, parse_coordinates, search_airports

client = TestClient(app)


@pytest.mark.parametrize("q,expected", [
    ("-23.96, -46.33", (-23.96, -46.33)),
    ("-23,96; -46,33", (-23.96, -46.33)),
    ("23°57'S 46°20'W", (-23.95, -46.33333)),
    ("23°57'S 46°20'O", (-23.95, -46.33333)),     # O = oeste em português
    ("46°20'W 23°57'S", (-23.95, -46.33333)),     # ordem invertida
    ("40.71 N, 74.01 W", (40.71, -74.01)),
])
def test_parse_coordinates(q, expected):
    assert parse_coordinates(q) == pytest.approx(expected, abs=1e-4)


@pytest.mark.parametrize("q", ["Santos", "95, 10", "10 N 20 N", ""])
def test_parse_coordinates_rejects(q):
    assert parse_coordinates(q) is None


def test_airport_codes_and_names():
    assert search_airports("SBGR")[0]["iata"] == "GRU"
    assert search_airports("gru")[0]["icao"] == "SBGR"
    assert search_airports("jfk")[0]["icao"] == "KJFK"
    assert any(a["icao"] == "SBSP" for a in search_airports("congonhas"))
    assert any(a["icao"] == "SBGR" for a in search_airports("guarulhos"))  # sem acento/maiúscula


def test_nearest_airport():
    a = nearest_airport(-23.55, -46.63)  # centro de São Paulo
    assert a["icao"] == "SBSP" and a["distance_km"] < 15
    assert nearest_airport(-60.0, -30.0) is None  # meio do oceano


def test_now_index_uses_local_time():
    times = ["2026-12-27T00:00", "2026-12-27T03:00", "2026-12-27T06:00", "2026-12-27T09:00"]
    # 07:30 em São Paulo = 10:30 UTC -> intervalo das 06:00
    now = datetime(2026, 12, 27, 10, 30, tzinfo=ZoneInfo("UTC"))
    assert now_index(times, "America/Sao_Paulo", now) == 2
    assert now_index(times, "America/Sao_Paulo", datetime(2026, 12, 26, 12, tzinfo=ZoneInfo("UTC"))) == 0
    assert now_index(times, "America/Sao_Paulo", datetime(2026, 12, 29, tzinfo=ZoneInfo("UTC"))) == 3


@respx.mock
def test_geocode_merges_airport_and_city():
    respx.get(url__regex=r".*/v1/search.*").mock(return_value=httpx.Response(200, json={"results": [
        {"name": "Gru", "latitude": 1, "longitude": 2, "country_code": "XX"}]}))
    r = client.get("/v1/geocode", params={"q": "GRU"}).json()
    assert r[0]["kind"] == "airport" and r[0]["icao"] == "SBGR"
    assert any(x["kind"] == "city" for x in r)


@respx.mock
def test_big_city_comes_before_airport_code():
    # "sant" é o código ICAO de Tucumán, mas quem digita está a caminho de "Santos"
    respx.get(url__regex=r".*/v1/search.*").mock(return_value=httpx.Response(200, json={"results": [
        {"name": "Santos", "latitude": -23.96, "longitude": -46.33, "country_code": "BR", "population": 418608}]}))
    r = client.get("/v1/geocode", params={"q": "sant"}).json()
    assert r[0]["name"] == "Santos" and any(x.get("icao") == "SANT" for x in r)
    assert client.get("/v1/geocode", params={"q": "SANT"}).json()[0]["icao"] == "SANT"  # maiúsculas: é o código
    assert not any(a["icao"] == "XXXX" for a in search_airports("santa"))


@respx.mock
def test_geocode_survives_geocoder_outage():
    respx.get(url__regex=r".*/v1/search.*").mock(return_value=httpx.Response(500))
    r = client.get("/v1/geocode", params={"q": "KJFK"})
    assert r.status_code == 200 and r.json()[0]["icao"] == "KJFK"


def test_geocode_dms_and_nearby():
    r = client.get("/v1/geocode", params={"q": "23°57'S 46°20'W"}).json()
    assert r[0]["kind"] == "coordinate" and r[0]["lat"] == pytest.approx(-23.95)
    n = client.get("/v1/nearby", params={"lat": -23.43, "lon": -46.47}).json()
    assert n["airport"]["icao"] == "SBGR"


def test_nearest_city_names_gps_positions():
    from app.search import nearest_city
    assert nearest_city(-23.96, -46.33)["name"] == "Santos"
    assert nearest_city(-22.88, -43.10)["name"] == "Niteroi"   # não "Rio de Janeiro"
    assert nearest_city(-23.45, -46.53)["name"] == "Guarulhos" # não "São Paulo"
    assert nearest_city(-15.79, -47.88)["country_code"] == "BR"
    assert nearest_city(0.0, -30.0) is None                    # meio do Atlântico
