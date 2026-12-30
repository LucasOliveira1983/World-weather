"""Conector do mar (Open-Meteo Marine): ondas de vários institutos.

Mesmas regras da previsão do tempo: grátis só para uso não comercial e com crédito às fontes.
O serviço procura sozinho a célula de mar mais próxima; no interior todos os modelos vêm vazios
e a resposta diz que não há mar perto. A precisão junto à costa é limitada (grade de 8 a 25 km):
serve para saber se o mar estará calmo ou agitado, não para navegação.

Sem temperatura da água: só há um modelo com esse dado, sem ninguém para comparar, e junto à costa ele
erra muito (em 29/12/2026 dizia 31 °C em Santos quando outras fontes diziam perto de 26 °C).
"""
from __future__ import annotations

import math
from datetime import datetime

import httpx

from ..cache import cache, round_coord
from ..search import now_index
from ..settings import settings
from .base import http_client

# id no Open-Meteo -> (instituto, nome, grupo de independência)
WAVE_MODELS: dict[str, tuple[str, str, str]] = {
    "ecmwf_wam": ("ECMWF", "WAM", "ecmwf"),
    "meteofrance_wave": ("Météo-France", "MFWAM", "meteofrance"),
    "ncep_gfswave025": ("NOAA", "GFS Wave", "noaa"),
    "dwd_gwam": ("DWD", "GWAM", "dwd"),
}
FIELDS = {"wave": "wave_height", "period": "wave_period", "dir": "wave_direction", "swell": "swell_wave_height"}
MAX_KM = 40  # célula de mar mais longe que isso: a cidade não é do litoral
# Medido em 80 cidades (29/12/2026): as grades largas da NOAA e do DWD "veem" mar em cidade de serra ou longe da praia
# (Petrópolis, Blumenau, Joinville, Linhares, Caracas). Só vale com 2 institutos, um deles dos que respeitam a costa.
MIN_INSTITUTES = 2
COAST_AWARE = {"ecmwf_wam", "meteofrance_wave"}
# Têm ondas nos modelos, mas são rio, lago ou laguna. (sul, norte, oeste, leste)
NOT_SEA = {
    "Grandes Lagos": (41.0, 49.1, -92.3, -76.0),
    "Guaíba e Lagoa dos Patos": (-31.95, -29.6, -52.7, -50.95),
    "Belém e rio Pará": (-2.7, -1.0, -50.5, -48.2),
    "Macapá, foz do Amazonas": (-0.6, 0.7, -51.7, -50.6),
    "Rio da Prata": (-35.2, -33.8, -59.0, -57.0),
}

def km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(a))


def parse_marine(payload: dict, lat: float, lon: float) -> dict:
    """Converte a resposta multi-modelo no formato da API; vazio quando não há mar perto."""
    h = payload.get("hourly") or {}
    times = h.get("time") or []
    step = 1
    if len(times) > 1:
        step = int((datetime.fromisoformat(times[1]) - datetime.fromisoformat(times[0])).total_seconds() // 3600) or 1
    models = []
    for mid, (inst, name, group) in WAVE_MODELS.items():
        vals = {k: h.get(f"{f}_{mid}") or [None] * len(times) for k, f in FIELDS.items()}
        waves = [v for v in vals["wave"] if v is not None]
        # célula encostada na terra devolve zero o tempo todo: não é previsão, é máscara de terra
        if not waves or max(waves) < 0.05:
            continue
        models.append({"id": mid, "institute": inst, "name": name, "group": group, "values": vals})
    sea_lat, sea_lon = payload.get("latitude"), payload.get("longitude")
    dist = km(lat, lon, sea_lat, sea_lon) if sea_lat is not None and sea_lon is not None else None
    fresh = any(s <= lat <= n and w <= lon <= e for s, n, w, e in NOT_SEA.values())
    coastal = len(models) >= MIN_INSTITUTES and any(m["id"] in COAST_AWARE for m in models)
    if fresh or not coastal or (dist is not None and dist > MAX_KM):
        return {"available": False, "reason": "sem mar perto deste lugar"}
    return {
        "available": True,
        "location": {"lat": sea_lat, "lon": sea_lon, "distance_km": round(dist, 1) if dist is not None else None,
                     "timezone": payload.get("timezone", "GMT")},
        "step_hours": step,
        "times": times,
        "now_index": now_index(times, payload.get("timezone", "GMT")),
        "models": models,
        "attribution": ["Ondas: ECMWF, Météo-France, NOAA e DWD via Open-Meteo.com (CC BY 4.0)"],
        "note": "Grade de 8 a 25 km: indica o estado do mar, não serve para navegação.",
    }


class Marine:
    name = "open-meteo-marine"

    def __init__(self, client: httpx.AsyncClient | None = None):
        self.client = client or http_client(15)

    async def forecast(self, lat: float, lon: float, days: int = 8) -> dict:
        rlat, rlon = round_coord(lat), round_coord(lon)
        key = f"marine:{rlat}:{rlon}:{days}"
        hit = cache.get(key)
        if hit is not None:
            return hit
        cache.spend(self.name)
        params = {
            "latitude": rlat, "longitude": rlon, "timezone": "auto", "forecast_days": days,
            "temporal_resolution": "hourly_3",
            "hourly": ",".join(FIELDS.values()),
            "models": ",".join(WAVE_MODELS),
        }
        if settings.open_meteo_api_key:
            params["apikey"] = settings.open_meteo_api_key
        r = await self.client.get(f"{settings.open_meteo_marine_url}/v1/marine", params=params)
        r.raise_for_status()
        payload = r.json()
        if payload.get("error"):
            raise RuntimeError(payload.get("reason", "erro do Open-Meteo Marine"))
        res = parse_marine(payload, rlat, rlon)
        # interior: guarda o "sem mar" por mais tempo, para não perguntar de novo à toa
        cache.set(key, res, 3600 if res["available"] else 6 * 3600)
        return res
