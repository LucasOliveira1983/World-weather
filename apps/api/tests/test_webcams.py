import httpx
import respx
from fastapi.testclient import TestClient

from app import main
from app.connectors.windy import parse_webcams
from app.settings import settings

client = TestClient(main.app)

SAMPLE = {"total": 3, "webcams": [
    {"webcamId": 111, "title": "Santos: Praia do Gonzaga", "status": "active", "lastUpdatedOn": "2026-12-28T19:50:00.000Z",
     "location": {"city": "Santos", "region": "São Paulo", "country": "Brazil", "latitude": -23.97, "longitude": -46.33},
     "images": {"current": {"preview": "https://imgproxy.windy.com/x/preview.jpg?token=a", "thumbnail": "https://imgproxy.windy.com/x/thumb.jpg?token=a"}},
     "player": {"day": "https://webcams.windy.com/webcams/public/embed/player/111/day"},
     "urls": {"detail": "https://www.windy.com/webcams/111"}},
    {"webcamId": 222, "title": "Guarujá", "status": "active",
     "location": {"city": "Guarujá", "latitude": -23.99, "longitude": -46.25},
     "images": {"current": {"preview": "https://imgproxy.windy.com/y.jpg"}}, "urls": {}},  # sem link: fica de fora
    {"webcamId": 333, "title": "Inativa", "status": "inactive", "location": {}, "images": {}, "urls": {"detail": "x"}},
]}


def test_parse_keeps_only_linkable_active_cams():
    cams = parse_webcams(SAMPLE, -23.96, -46.33)
    assert [c["id"] for c in cams] == ["111"]
    c = cams[0]
    assert c["page"].startswith("https://www.windy.com") and c["player"].endswith("/day")
    assert c["distance_km"] < 2 and c["kind"] == "image"


def test_endpoint_without_key_explains_and_links_map(monkeypatch):
    monkeypatch.setattr(settings, "windy_api_key", None)
    r = client.get("/v1/webcams", params={"lat": -23.96, "lon": -46.33}).json()
    assert r["available"] is False and r["reason"] == "not_configured"
    assert r["map_url"].startswith("https://www.windy.com/") and "não é vídeo ao vivo" in r["note"]


@respx.mock
def test_endpoint_with_key_sends_header(monkeypatch):
    monkeypatch.setattr(settings, "windy_api_key", "k123")
    route = respx.get(url__regex=r".*/webcams/api/v3/webcams.*").mock(return_value=httpx.Response(200, json=SAMPLE))
    r = client.get("/v1/webcams", params={"lat": -23.9, "lon": -46.3}).json()
    assert r["available"] is True and r["webcams"][0]["title"].startswith("Santos")
    req = route.calls[0].request
    assert req.headers["x-windy-api-key"] == "k123" and "nearby=" in str(req.url)


@respx.mock
def test_provider_error_degrades(monkeypatch):
    monkeypatch.setattr(settings, "windy_api_key", "k123")
    respx.get(url__regex=r".*/webcams/api/v3/webcams.*").mock(return_value=httpx.Response(500))
    r = client.get("/v1/webcams", params={"lat": 10.1, "lon": 10.1}).json()
    assert r["available"] is False and r["reason"] == "provider_error"
