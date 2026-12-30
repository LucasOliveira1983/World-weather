"""Os cinco idiomas do site na API: português, inglês, espanhol, francês e chinês."""
import httpx
import pytest
import respx
from fastapi.testclient import TestClient

from app import main
from app.cache import cache
from app.langs import search_lang, simplified
from app.settings import settings

client = TestClient(main.app)
SAO_PAULO = {"id": 3448439, "name": "圣保罗", "admin1": "聖保羅州", "country": "巴西", "country_code": "BR",
             "latitude": -23.5475, "longitude": -46.63611, "timezone": "America/Sao_Paulo", "population": 12400232}


@pytest.fixture(autouse=True)
def fresh_cache():
    cache._mem.clear()


def test_chinese_is_always_simplified():
    # o geocodificador mistura as duas escritas na mesma resposta
    assert simplified("聖保羅州") == "圣保罗州" and simplified("倫敦") == "伦敦" and simplified("東京") == "东京"
    assert simplified("São Paulo") == "São Paulo" and simplified(None) is None


def test_typing_in_chinese_works_in_any_language():
    assert search_lang("北京", "pt") == "zh" and search_lang("巴黎", "en") == "zh"
    assert search_lang("Pequim", "pt") == "pt" and search_lang("Pékin", "fr") == "fr"


@respx.mock
@pytest.mark.parametrize("lang", ["pt", "en", "es", "fr", "zh"])
def test_every_language_is_accepted_and_reaches_the_geocoder(lang):
    route = respx.get(url__regex=r".*/v1/search.*").mock(return_value=httpx.Response(200, json={"results": [SAO_PAULO]}))
    r = client.get("/v1/geocode", params={"q": "sao paulo", "lang": lang})
    assert r.status_code == 200 and route.calls[0].request.url.params["language"] == lang
    assert r.json()[0]["gid"] == 3448439
    assert client.get("/v1/geocode", params={"q": "sao paulo", "lang": "xx"}).status_code == 422


@respx.mock
def test_chinese_results_have_one_script_and_latin_ones_are_untouched():
    respx.get(url__regex=r".*/v1/search.*").mock(return_value=httpx.Response(200, json={"results": [SAO_PAULO]}))
    zh = client.get("/v1/geocode", params={"q": "圣保罗", "lang": "zh"}).json()[0]
    assert (zh["name"], zh["admin1"], zh["country"]) == ("圣保罗", "圣保罗州", "巴西")


@respx.mock
def test_place_gives_the_same_place_in_another_language():
    route = respx.get(url__regex=r".*/v1/get.*").mock(side_effect=lambda req: httpx.Response(200, json={
        **SAO_PAULO, "name": "São Paulo", "admin1": "São Paulo", "country": "Brésil"}) if req.url.params["id"] == "3448439"
        else httpx.Response(400, json={"error": True}))
    p = client.get("/v1/place", params={"id": 3448439, "lang": "fr"}).json()
    assert p["name"] == "São Paulo" and p["country"] == "Brésil" and p["gid"] == 3448439 and p["kind"] == "city"
    client.get("/v1/place", params={"id": 3448439, "lang": "fr"})
    assert route.call_count == 1  # a segunda vez vem do cache
    assert client.get("/v1/place", params={"id": 999999999, "lang": "fr"}).status_code == 404


@respx.mock
def test_inmet_finds_the_town_when_the_site_is_in_chinese():
    respx.get(url__regex=r".*/v1/get.*").mock(return_value=httpx.Response(200, json={**SAO_PAULO, "name": "São Paulo", "admin1": "São Paulo"}))
    respx.get(url__regex=r".*/municipios").mock(return_value=httpx.Response(200, json=[{"id": 3550308, "nome": "São Paulo"}]))
    respx.get(url__regex=r".*/previsao/3550308").mock(return_value=httpx.Response(200, json={"3550308": {
        "30/12/2026": {"resumo": "Poucas nuvens", "temp_max": 30, "temp_min": 20}}}))
    q = {"name": "圣保罗", "admin1": "圣保罗州", "country": "BR"}
    assert client.get("/v1/inmet", params=q).json()["available"] is False
    r = client.get("/v1/inmet", params={**q, "id": 3448439}).json()
    assert r["available"] is True and r["municipality"] == "São Paulo" and r["days"][0]["tmax"] == 30


@respx.mock
def test_live_cams_use_one_search_for_all_languages(monkeypatch):
    seen = []

    async def fake(city, country, lang, lat, lon, debug):
        seen.append(city)
        return {"cams": [], "names": [city], "capital": None}

    monkeypatch.setattr(settings, "youtube_api_key", "k")
    monkeypatch.setattr(main.youtube, "live_cams", fake)
    respx.get(url__regex=r".*/v1/get.*").mock(return_value=httpx.Response(200, json={**SAO_PAULO, "name": "São Paulo"}))
    for lang, city in (("pt", "São Paulo"), ("zh", "圣保罗"), ("es", "San Pablo")):
        assert client.get("/v1/livecams", params={"city": city, "country": "BR", "lang": lang, "id": 3448439}).json()["available"]
    assert seen == ["São Paulo"] * 3


@respx.mock
def test_windy_falls_back_to_english_when_it_does_not_know_the_language(monkeypatch):
    monkeypatch.setattr(settings, "windy_api_key", "k")
    route = respx.get(url__regex=r".*/webcams/api/v3/webcams.*").mock(side_effect=lambda req: httpx.Response(
        200 if req.url.params["lang"] == "en" else 400, json={"webcams": []}))
    assert client.get("/v1/webcams", params={"lat": 1.5, "lon": 2.5, "lang": "zh"}).json()["available"] is True
    assert [c.request.url.params["lang"] for c in route.calls] == ["zh", "en"]
