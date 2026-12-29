"""Busca global: coordenadas, aeroportos e (via conector) cidades.

Aeroportos: base OurAirports (domínio público), só aeroportos grandes e médios
com voos regulares e código ICAO ou IATA (~3.300). Atualizar com
`python scripts/update_airports.py`.
"""
from __future__ import annotations

import json
import re
import unicodedata
from datetime import datetime
from functools import lru_cache
from pathlib import Path
from zoneinfo import ZoneInfo

DATA = Path(__file__).parent / "data" / "airports.json"


def fold(s: str) -> str:
    """Minúsculas sem acento, para comparar 'Sao Paulo' com 'São Paulo'."""
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")


# ---------- coordenadas ----------
_DEC = re.compile(r"^\s*(-?\d+(?:[.,]\d+)?)\s*[,; ]\s*(-?\d+(?:[.,]\d+)?)\s*$")
_PART = r"(\d+(?:[.,]\d+)?)\s*°?\s*(?:(\d+(?:[.,]\d+)?)\s*['′]?\s*)?(?:(\d+(?:[.,]\d+)?)\s*(?:\"|″|'')?\s*)?([NSEWLOnsewlo])"
_DMS = re.compile(rf"^\s*{_PART}\s*[,; ]?\s*{_PART}\s*$")


def _num(x: str | None) -> float:
    return float(x.replace(",", ".")) if x else 0.0


def parse_coordinates(q: str) -> tuple[float, float] | None:
    """Aceita '-23.96, -46.33', '-23,96; -46,33' e '23°57'S 46°20'W' (também L/O em português)."""
    m = _DEC.match(q)
    if m:
        lat, lon = _num(m[1]), _num(m[2])
    else:
        m = _DMS.match(q)
        if not m:
            return None
        g = m.groups()
        vals = []
        for i in (0, 4):
            v = _num(g[i]) + _num(g[i + 1]) / 60 + _num(g[i + 2]) / 3600
            hemi = g[i + 3].upper()
            vals.append((-v if hemi in "SWO" else v, hemi))
        (a, ha), (b, hb) = vals
        if ha in "EWLO" and hb in "NS":
            (a, ha), (b, hb) = (b, hb), (a, ha)
        if ha not in "NS" or hb not in "EWLO":
            return None
        lat, lon = a, b
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return None
    return round(lat, 5), round(lon, 5)


# ---------- aeroportos ----------
@lru_cache(maxsize=1)
def _airports() -> list[dict]:
    raw = json.loads(DATA.read_text(encoding="utf-8"))
    keys = raw["fields"]
    out = []
    for r in raw["rows"]:
        a = dict(zip(keys, r))
        if a["icao"] == "XXXX":  # "aeroporto do Papai Noel no Polo Norte": brincadeira que está na base pública
            continue
        a["_k"] = fold(f"{a['name']} {a['city'] or ''}")
        out.append(a)
    return out


def search_airports(q: str, limit: int = 5) -> list[dict]:
    """Código ICAO/IATA exato primeiro; depois nome ou cidade que começam com o termo."""
    code = q.strip().upper()
    f = fold(q.strip())
    exact, starts, contains = [], [], []
    for a in _airports():
        if code and code in (a["icao"], a["iata"]):
            exact.append(a)
        elif len(f) >= 3 and any(w.startswith(f) for w in a["_k"].split()):
            starts.append(a)
        elif len(f) >= 4 and f in a["_k"]:
            contains.append(a)
    hits = (exact + starts + contains)[:limit]
    return [{
        "kind": "airport", "name": a["name"], "icao": a["icao"], "iata": a["iata"] or None,
        "admin1": a["city"], "country_code": a["country"], "lat": a["lat"], "lon": a["lon"],
        "elevation_m": round(a["elevation_ft"] * 0.3048),
    } for a in hits]


def looks_like_code(q: str) -> bool:
    return bool(re.fullmatch(r"[A-Za-z0-9]{3,4}", q.strip()))


# ---------- horário local ----------
def now_index(times: list[str], tz: str, now: datetime | None = None) -> int:
    """Índice do primeiro passo da série que ainda não passou, no fuso do local."""
    if not times:
        return 0
    try:
        zone = ZoneInfo(tz)
    except Exception:
        zone = ZoneInfo("UTC")
    local = (now or datetime.now(zone)).astimezone(zone).replace(tzinfo=None)
    for i, t in enumerate(times):
        if datetime.fromisoformat(t) >= local:
            # o passo anterior ainda está "valendo" se começou há menos de um intervalo
            return max(0, i - 1) if i and datetime.fromisoformat(times[i - 1]) <= local else i
    return len(times) - 1


def nearest_airport(lat: float, lon: float, max_km: float = 60) -> dict | None:
    """Aeroporto mais próximo (para dar nome a uma posição de GPS sem outro provedor)."""
    from math import asin, cos, radians, sin, sqrt

    def km(a: dict) -> float:
        p1, p2 = radians(lat), radians(a["lat"])
        dp, dl = p2 - p1, radians(a["lon"] - lon)
        return 2 * 6371 * asin(sqrt(sin(dp / 2) ** 2 + cos(p1) * cos(p2) * sin(dl / 2) ** 2))

    best = min(_airports(), key=km, default=None)
    if not best or km(best) > max_km:
        return None
    return {"icao": best["icao"], "iata": best["iata"] or None, "name": best["name"], "city": best["city"],
            "country_code": best["country"], "distance_km": round(km(best), 1),
            "elevation_m": round(best["elevation_ft"] * 0.3048)}


# ---------- cidade mais próxima (para nomear uma posição de GPS) ----------
CITIES = Path(__file__).parent / "data" / "cities.tsv"


@lru_cache(maxsize=1)
def _city_grid() -> dict[tuple[int, int], list[tuple[float, float, str, str]]]:
    """Cidades GeoNames agrupadas em células de 1°, para achar a mais próxima sem varrer tudo."""
    grid: dict[tuple[int, int], list[tuple[float, float, str, str]]] = {}
    with open(CITIES, encoding="utf-8") as f:
        for line in f:
            if line.startswith("#"):
                continue
            la, lo, name, cc = line.rstrip("\n").split("\t")
            lat, lon = float(la), float(lo)
            grid.setdefault((int(lat // 1), int(lon // 1)), []).append((lat, lon, name, cc))
    return grid


def nearest_city(lat: float, lon: float, max_km: float = 40) -> dict | None:
    """Cidade (1.000+ habitantes) mais próxima. Nome em ASCII da GeoNames; a API traduz depois."""
    from math import asin, cos, radians, sin, sqrt

    def km(la: float, lo: float) -> float:
        p1, p2 = radians(lat), radians(la)
        dp, dl = p2 - p1, radians(lo - lon)
        return 2 * 6371 * asin(sqrt(sin(dp / 2) ** 2 + cos(p1) * cos(p2) * sin(dl / 2) ** 2))

    grid, cy, cx = _city_grid(), int(lat // 1), int(lon // 1)
    cand = [c for dy in (-1, 0, 1) for dx in (-1, 0, 1)
            for c in grid.get((cy + dy, ((cx + dx + 180) % 360) - 180), [])]
    if not cand:
        return None
    best = min(cand, key=lambda c: km(c[0], c[1]))
    d = km(best[0], best[1])
    if d > max_km:
        return None
    return {"name": best[2], "country_code": best[3], "lat": best[0], "lon": best[1], "distance_km": round(d, 1)}
