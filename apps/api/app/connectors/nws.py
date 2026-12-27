"""Conector NOAA/NWS: alertas oficiais para os EUA (domínio público).

Preserva classificação, severidade, validade e autoridade emissora, como pede
o Módulo 9. A API exige User-Agent identificável.
"""
from __future__ import annotations

import httpx

from ..settings import settings


def parse_alerts(payload: dict) -> list[dict]:
    out = []
    for f in payload.get("features", []):
        p = f.get("properties", {})
        out.append({
            "id": p.get("id"),
            "event": p.get("event"),
            "severity": p.get("severity"),
            "urgency": p.get("urgency"),
            "certainty": p.get("certainty"),
            "headline": p.get("headline"),
            "onset": p.get("onset"),
            "expires": p.get("expires"),
            "issuer": p.get("senderName"),
            "area": p.get("areaDesc"),
            "source": "NOAA/NWS",
        })
    return out


class NWSAlerts:
    name = "nws-api"

    def __init__(self, client: httpx.AsyncClient | None = None):
        self.client = client or httpx.AsyncClient(timeout=15, headers={
            "User-Agent": settings.nws_user_agent, "Accept": "application/geo+json"})

    async def active(self, lat: float, lon: float) -> list[dict]:
        r = await self.client.get("https://api.weather.gov/alerts/active",
                                  params={"point": f"{lat:.4f},{lon:.4f}"})
        if r.status_code == 404:  # ponto fora dos EUA
            return []
        r.raise_for_status()
        return parse_alerts(r.json())
