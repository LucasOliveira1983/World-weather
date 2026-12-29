import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1] / "scripts"))
from seed_cities import plan  # noqa: E402

DATA = json.loads((Path(__file__).parents[1] / "app" / "data" / "cidades_br.json").read_text(encoding="utf-8"))


def test_brazil_list_has_every_state_capital_and_valid_points():
    cities = DATA["cities"]
    assert sum(c["reason"] == "capital" for c in cities) == 27
    assert len({c["name"] for c in cities}) == len(cities) >= 100
    for c in cities:
        assert -34 < c["lat"] < 6 and -74 < c["lon"] < -32 and c["tz"].startswith("America/"), c


def test_plan_skips_cities_that_already_have_a_point():
    existing = [("Brasilia", -15.80, -47.90), ("Aeroporto", -23.962, -46.334)]  # mesmo nome; ou a menos de 3 km
    new = {c["name"] for c in plan(DATA["cities"], existing)}
    assert "Brasília" not in new and "Santos" not in new and "Guarujá" in new
    assert len(plan(DATA["cities"], [(c["name"], c["lat"], c["lon"]) for c in DATA["cities"]])) == 0  # idempotente
