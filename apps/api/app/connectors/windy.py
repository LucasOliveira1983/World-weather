"""Conector Windy Webcams (API v3): câmeras públicas perto de um ponto.

Regras do plano gratuito (https://api.windy.com/webcams/terms):
- a chave vai só no cabeçalho `x-windy-api-key` e fica no servidor (WW_WINDY_API_KEY);
- as URLs das imagens trazem tokens que expiram em 10 minutos, por isso o cache
  é curto e as imagens nunca são guardadas;
- toda imagem precisa levar à página da câmera no Windy ou ao player de timelapse;
- não esticar imagens.
As câmeras são imagens atualizadas periodicamente (e timelapses), não vídeo ao
vivo: o site diz isso ao lado de cada uma.
"""
from __future__ import annotations

from datetime import datetime, timezone
from math import asin, cos, radians, sin, sqrt

import httpx

from ..cache import cache, round_coord
from ..settings import settings



def _km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    p1, p2 = radians(lat1), radians(lat2)
    dp, dl = p2 - p1, radians(lon2 - lon1)
    return 2 * 6371 * asin(sqrt(sin(dp / 2) ** 2 + cos(p1) * cos(p2) * sin(dl / 2) ** 2))


def map_url(lat: float, lon: float) -> str:
    """Mapa de câmeras do Windy centrado no ponto (funciona sem chave)."""
    return f"https://www.windy.com/-Webcams/webcams?{lat:.3f},{lon:.3f},11"


def _updated(v) -> str | None:
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return datetime.fromtimestamp(v, timezone.utc).isoformat()
    return str(v)


def parse_webcams(payload: dict, lat: float, lon: float) -> list[dict]:
    out = []
    for w in payload.get("webcams", []):
        if w.get("status") not in (None, "active"):
            continue
        loc = w.get("location") or {}
        img = ((w.get("images") or {}).get("current") or {})
        player = w.get("player") or {}
        urls = w.get("urls") or {}
        image = img.get("preview") or img.get("thumbnail")
        page = urls.get("detail") or urls.get("provider")
        if not image or not page:  # sem imagem ou sem link exigido pelos termos: não mostrar
            continue
        wlat, wlon = loc.get("latitude"), loc.get("longitude")
        out.append({
            "id": str(w.get("webcamId")),
            "title": w.get("title"),
            "city": loc.get("city"), "region": loc.get("region"), "country": loc.get("country"),
            "lat": wlat, "lon": wlon,
            "distance_km": round(_km(lat, lon, wlat, wlon), 1) if wlat is not None and wlon is not None else None,
            "image": image,
            "thumbnail": img.get("thumbnail") or image,
            "updated": _updated(w.get("lastUpdatedOn")),
            "player": player.get("day") or player.get("live") or player.get("lifetime"),
            "page": page,
            "kind": "image",  # imagem periódica + timelapse, não vídeo ao vivo
        })
    out.sort(key=lambda c: c["distance_km"] if c["distance_km"] is not None else 1e9)
    return out


class WindyWebcams:
    name = "windy-webcams"

    def __init__(self, client: httpx.AsyncClient | None = None):
        self.client = client or httpx.AsyncClient(timeout=10)

    @property
    def configured(self) -> bool:
        return bool(settings.windy_api_key)

    async def nearby(self, lat: float, lon: float, radius_km: int = 50, limit: int = 12, lang: str = "pt") -> list[dict]:
        lat, lon = round_coord(lat, 0.02), round_coord(lon, 0.02)
        key = f"windy:{lat}:{lon}:{radius_km}:{limit}:{lang}"
        hit = cache.get(key)
        if hit is not None:
            return hit
        cache.spend(self.name, budget=5000)
        async def ask(lang: str) -> httpx.Response:
            return await self.client.get(settings.windy_url, headers={"x-windy-api-key": settings.windy_api_key or ""}, params={
                "nearby": f"{lat},{lon},{radius_km}", "limit": limit, "lang": lang,
                "include": "images,location,player,urls",
            })

        r = await ask(lang)
        if r.status_code in (400, 422) and lang != "en":  # idioma que o Windy não conhece: os nomes vêm em inglês
            r = await ask("en")
        r.raise_for_status()
        cams = parse_webcams(r.json(), lat, lon)
        cache.set(key, cams, 300)  # 5 min: os tokens das imagens valem 10
        return cams
