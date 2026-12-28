"""Atualiza app/data/airports.json a partir do OurAirports (domínio público).

Uso:  python scripts/update_airports.py caminho/para/airports.csv
O CSV vem de https://github.com/davidmegginson/ourairports-data
"""
import csv
import json
import sys
from pathlib import Path

src = sys.argv[1] if len(sys.argv) > 1 else "airports.csv"
rows = []
for r in csv.DictReader(open(src, encoding="utf-8")):
    if r["type"] in ("large_airport", "medium_airport") and r["scheduled_service"] == "yes" and (r["icao_code"] or r["iata_code"]):
        rows.append([r["icao_code"] or r["gps_code"] or r["ident"], r["iata_code"], r["name"], r["municipality"],
                     r["iso_country"], round(float(r["latitude_deg"]), 4), round(float(r["longitude_deg"]), 4),
                     int(r["elevation_ft"] or 0), "L" if r["type"] == "large_airport" else "M"])
out = Path(__file__).parents[1] / "app" / "data" / "airports.json"
json.dump({"source": "OurAirports (ourairports.com), domínio público",
           "fields": ["icao", "iata", "name", "city", "country", "lat", "lon", "elevation_ft", "size"], "rows": rows},
          open(out, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"{len(rows)} aeroportos gravados em {out}")
