"""Gera app/data/cities.tsv (lat, lon, nome, país) a partir da base GeoNames cities1000
(cidades com 1.000+ habitantes, licença CC BY 4.0), distribuída no pacote reverse_geocoder.

    pip install reverse_geocoder && python scripts/update_cities.py
"""
import csv
from pathlib import Path

import reverse_geocoder

src = Path(reverse_geocoder.__file__).parent / "rg_cities1000.csv"
out = Path(__file__).resolve().parents[1] / "app" / "data" / "cities.tsv"
n = 0
with open(src, encoding="utf-8") as f, open(out, "w", encoding="utf-8") as o:
    o.write("# GeoNames cities1000 (CC BY 4.0) — https://www.geonames.org\n")
    for r in csv.DictReader(f):
        o.write(f"{float(r['lat']):.3f}\t{float(r['lon']):.3f}\t{r['name']}\t{r['cc']}\n")
        n += 1
print(n, "cidades em", out, f"({out.stat().st_size / 1e6:.1f} MB)")
