"""Cria os pontos monitorados (watch_points) a partir dos grandes aeroportos.

Cada ponto recebe previsões de todos os modelos a cada ciclo e observações
METAR de hora em hora — é a base do ranking de modelos.

Uso:  python scripts/seed_watchpoints.py --limit 300 --per-country 3
Custo: cada ponto gasta ~8 chamadas/dia ao Open-Meteo (coleta a cada 3 h).
"""
import argparse
import json
from collections import Counter
from pathlib import Path

import psycopg
from timezonefinder import TimezoneFinder

import sys
sys.path.insert(0, str(Path(__file__).parents[1]))
from app.settings import settings  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--limit", type=int, default=300)
ap.add_argument("--per-country", type=int, default=3)
args = ap.parse_args()

data = json.loads((Path(__file__).parents[1] / "app" / "data" / "airports.json").read_text(encoding="utf-8"))
rows = [dict(zip(data["fields"], r)) for r in data["rows"]]
tf = TimezoneFinder()

# Grandes aeroportos primeiro, distribuídos por país, para cobrir o mundo todo.
per = Counter()
chosen = []
for a in sorted(rows, key=lambda a: (a["size"] != "L", a["country"])):
    if len(a["icao"]) != 4 or per[a["country"]] >= args.per_country:
        continue
    per[a["country"]] += 1
    chosen.append(a)
    if len(chosen) >= args.limit:
        break

with psycopg.connect(settings.database_url) as db:
    for a in chosen:
        tz = tf.timezone_at(lat=a["lat"], lng=a["lon"]) or "UTC"
        pid = db.execute(
            """insert into watch_points(name, country, geom, tz, reason)
               values (%s, %s, ST_SetSRID(ST_MakePoint(%s, %s), 4326)::geography, %s, 'airport') returning id""",
            (a["city"] or a["name"], a["country"], a["lon"], a["lat"], tz)).fetchone()[0]
        db.execute(
            """insert into airports(icao, iata, name, country, geom, elevation_m, point_id)
               values (%s, %s, %s, %s, ST_SetSRID(ST_MakePoint(%s, %s), 4326)::geography, %s, %s)
               on conflict (icao) do update set point_id = excluded.point_id""",
            (a["icao"], a["iata"] or None, a["name"], a["country"], a["lon"], a["lat"], round(a["elevation_ft"] * 0.3048), pid))
print(f"{len(chosen)} pontos monitorados em {len(per)} países")
