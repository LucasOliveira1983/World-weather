"""Conector Aviation Weather Center (NOAA): observações METAR do mundo inteiro.

Dados do governo dos EUA (domínio público), sem chave. O AWC pede consultas
pequenas e pouco frequentes (≈100/min por IP) e recomenda o arquivo de cache
para volumes grandes: um único download traz o METAR mais recente de ~5.000
estações. A verificação do dia busca na API JSON os boletins do dia inteiro, em
grupos pequenos de estações; a consulta "observado agora" de uma estação usa a
mesma API com cache de 10 minutos.
"""
from __future__ import annotations

import csv
import gzip
import io
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import httpx

from ..cache import cache
from ..settings import settings

BASE = settings.awc_url
KT_TO_KMH = 1.852


def _f(x: str | float | int | None) -> float | None:
    if x is None or x == "":
        return None
    try:
        return float(x)
    except (TypeError, ValueError):
        return None


def _kmh(kt) -> float | None:
    v = _f(kt)
    return round(v * KT_TO_KMH, 1) if v is not None else None


def parse_metar_csv(text: str) -> list[dict]:
    """Lê o arquivo de cache (CSV). Colunas repetidas (sky_cover) são ignoradas."""
    out = []
    for r in csv.DictReader(io.StringIO(text)):
        station, t = r.get("station_id"), r.get("observation_time")
        if not station or not t:
            continue
        out.append({
            "station": station,
            "observed_utc": datetime.fromisoformat(t.replace("Z", "+00:00")),
            "temp_c": _f(r.get("temp_c")),
            "dewpoint_c": _f(r.get("dewpoint_c")),
            "wind_kmh": _kmh(r.get("wind_speed_kt")),
            "gust_kmh": _kmh(r.get("wind_gust_kt")),
            "wind_dir_deg": _f(r.get("wind_dir_degrees")),
            # Só a pressão ao nível do mar é comparável a pressure_msl dos modelos.
            # QNH (altímetro) difere da pressão ao nível do mar em aeroportos altos.
            "pressure_hpa": _f(r.get("sea_level_pressure_mb")),
            "type": r.get("metar_type") or "METAR",
            "raw": r.get("raw_text"),
        })
    return out


def metar_row(m: dict) -> dict:
    """Um boletim da API JSON com os mesmos campos do arquivo de cache (parse_metar_csv)."""
    return {
        "station": m.get("icaoId"),
        "observed_utc": datetime.fromtimestamp(m["obsTime"], timezone.utc),
        "temp_c": _f(m.get("temp")),
        "dewpoint_c": _f(m.get("dewp")),
        "wind_kmh": _kmh(m.get("wspd")),
        "gust_kmh": _kmh(m.get("wgst")),
        "wind_dir_deg": _f(m.get("wdir")),      # "VRB" (variável) vira None
        "pressure_hpa": _f(m.get("slp")),       # só a pressão ao nível do mar, como no arquivo
        "type": m.get("metarType") or "METAR",
        "raw": m.get("rawOb"),
    }


def parse_metar_json(items: list[dict]) -> dict | None:
    """Converte a resposta de /api/data/metar?format=json (mais recente primeiro)."""
    if not items:
        return None
    m = max(items, key=lambda x: x.get("obsTime") or 0)
    return {
        "station": m.get("icaoId"),
        "name": m.get("name"),
        "observed_utc": datetime.fromtimestamp(m["obsTime"], timezone.utc).isoformat(),
        "temp_c": _f(m.get("temp")),
        "dewpoint_c": _f(m.get("dewp")),
        "wind_kmh": _kmh(m.get("wspd")),
        "gust_kmh": _kmh(m.get("wgst")),
        "wind_dir_deg": _f(m.get("wdir")) if m.get("wdir") != "VRB" else None,
        "qnh_hpa": _f(m.get("altim")),
        "raw": m.get("rawOb"),
        "source": "NOAA Aviation Weather Center",
    }


def hour_slot(observed_utc: datetime, tz: str, tolerance_min: int = 20) -> datetime | None:
    """Hora cheia local que esta observação representa, ou None se estiver longe dela.

    METARs costumam sair alguns minutos antes da hora (ex.: 14:50 ou 14:53 → 15:00).
    Previsões são horárias, então só comparamos o que cai a até 20 min da hora cheia.
    """
    local = observed_utc.astimezone(ZoneInfo(tz)).replace(tzinfo=None)
    slot = (local + timedelta(minutes=30)).replace(minute=0, second=0, microsecond=0)
    return slot if abs((local - slot).total_seconds()) <= tolerance_min * 60 else None


class AviationWeather:
    name = "awc"

    def __init__(self, client: httpx.AsyncClient | None = None):
        self.client = client or httpx.AsyncClient(timeout=30, headers={"User-Agent": settings.nws_user_agent})

    async def all_current(self) -> list[dict]:
        cache.spend(self.name, budget=2000)
        r = await self.client.get(f"{BASE}/data/cache/metars.cache.csv.gz")
        r.raise_for_status()
        raw = r.content
        text = gzip.decompress(raw).decode("utf-8", "replace") if raw[:2] == b"\x1f\x8b" else r.text
        return parse_metar_csv(text)

    async def until(self, icaos: list[str], end: datetime, hours: int) -> list[dict]:
        """Boletins das estações nas `hours` horas antes de `end` (UTC). O AWC devolve no máximo 400 por consulta."""
        cache.spend(self.name, budget=2000)
        r = await self.client.get(f"{BASE}/api/data/metar", params={
            "ids": ",".join(icaos), "format": "json", "date": end.strftime("%Y%m%d_%H%M"), "hours": hours})
        r.raise_for_status()
        return [metar_row(m) for m in (r.json() if r.content else []) if m.get("obsTime")]

    async def latest(self, icao: str) -> dict | None:
        key = f"awc:latest:{icao}"
        hit = cache.get(key)
        if hit is not None:
            return hit or None
        cache.spend(self.name, budget=2000)
        r = await self.client.get(f"{BASE}/api/data/metar", params={"ids": icao, "format": "json", "hours": 3})
        r.raise_for_status()
        obs = parse_metar_json(r.json() if r.content else [])
        cache.set(key, obs or {}, 600)
        return obs
