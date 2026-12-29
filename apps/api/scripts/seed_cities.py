"""Acrescenta cidades aos pontos monitorados (watch_points) a partir de uma lista pronta.

Os pontos iniciais vieram dos grandes aeroportos, no máximo 3 por país: o Brasil ficou com 3.
Este script põe as capitais e as principais cidades de cada região (app/data/cidades_br.json).
Pode rodar quantas vezes quiser: pula a cidade que já tem ponto com o mesmo nome a até 30 km,
ou qualquer ponto a até 3 km.

Uso:  WW_DATABASE_URL=... python scripts/seed_cities.py app/data/cidades_br.json
Custo: a coleta pede 25 pontos por chamada ao Open-Meteo, uma vez por dia.
"""
import json
import sys
import unicodedata
from math import asin, cos, radians, sin, sqrt
from pathlib import Path

import psycopg

sys.path.insert(0, str(Path(__file__).parents[1]))
from app.settings import settings  # noqa: E402


def fold(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", (s or "").lower()) if unicodedata.category(c) != "Mn")


def km(a: float, b: float, c: float, d: float) -> float:
    p1, p2 = radians(a), radians(c)
    dp, dl = p2 - p1, radians(d - b)
    return 2 * 6371 * asin(sqrt(sin(dp / 2) ** 2 + cos(p1) * cos(p2) * sin(dl / 2) ** 2))


def plan(cities: list[dict], existing: list[tuple[str, float, float]]) -> list[dict]:
    """As cidades que ainda não têm ponto."""
    out = []
    have = list(existing)
    for c in cities:
        dup = any((fold(n) == fold(c["name"]) and km(la, lo, c["lat"], c["lon"]) <= 30) or km(la, lo, c["lat"], c["lon"]) <= 3
                  for n, la, lo in have)
        if not dup:
            out.append(c)
            have.append((c["name"], c["lat"], c["lon"]))
    return out


def main(path: str) -> None:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    with psycopg.connect(settings.database_url) as db:
        existing = db.execute("select name, ST_Y(geom::geometry), ST_X(geom::geometry) from watch_points").fetchall()
        new = plan(data["cities"], existing)
        for c in new:
            db.execute("""insert into watch_points(name, country, geom, tz, reason)
                          values (%s, %s, ST_SetSRID(ST_MakePoint(%s, %s), 4326)::geography, %s, %s)""",
                       (c["name"], data["country"], c["lon"], c["lat"], c["tz"], c["reason"]))
    print(f"{len(new)} cidades novas ({len(data['cities']) - len(new)} já tinham ponto)")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).parents[1] / "app" / "data" / "cidades_br.json"))
