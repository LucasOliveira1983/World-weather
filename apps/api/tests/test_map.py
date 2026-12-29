from datetime import datetime

from app.mapdata import build


def _rows():
    now = datetime(2026, 12, 28, 14, 0)
    rows = []
    for model, off in [("ecmwf_ifs025", 0), ("gfs_seamless", 1), ("icon_seamless", -1), ("jma_seamless", 0.5),
                       ("gem_seamless", -0.5), ("ukmo_seamless", 2)]:
        for h in range(0, 24, 3):
            t = 20 + off + (8 if 12 <= h <= 15 else 0)
            rain = 0.5 if model in ("gfs_seamless", "icon_seamless") else 0.0
            rows.append((1, "Santos", "BR", -23.96, -46.33, "America/Sao_Paulo", model,
                         datetime(2026, 12, 28, 0), datetime(2026, 12, 28, h), t, rain, 10.0, now))
    # modelo com só 2 passos no dia: entra no "agora", não na máxima do dia
    for h in (12, 15):
        rows.append((1, "Santos", "BR", -23.96, -46.33, "America/Sao_Paulo", "meteofrance_seamless",
                     datetime(2026, 12, 28, 0), datetime(2026, 12, 28, h), 40.0, 0.0, 10.0, now))
    return rows


def test_map_builds_today_per_point():
    res = build(_rows())
    (p,) = res["points"]
    assert p["name"] == "Santos" and p["lat"] == -23.96
    assert p["now"]["n_groups"] == 7               # o passo das 12 h vale às 14 h
    assert p["tmax"]["n_groups"] == 6              # Météo-France fora: cobre menos de 3/4 do dia
    assert 27 <= p["tmax"]["value"] <= 30
    assert p["rain"]["prob"] == 2 / 6               # 2 de 6 grupos com 1 mm ou mais (4 mm)
    assert set(res["runs"]) >= {"ecmwf_ifs025", "meteofrance_seamless"}


def test_map_empty_without_rows():
    assert build([]) == {"points": [], "runs": {}}


# ---------- SQL do mapa contra o banco (roda no CI com PostGIS) ----------
import os  # noqa: E402

import pytest  # noqa: E402

DB = os.environ.get("WW_TEST_DATABASE_URL")


@pytest.mark.skipif(not DB, reason="sem banco de teste")
def test_map_sql_reads_today_from_latest_run():
    import psycopg

    from app.connectors.base import ForecastBundle, ModelForecast
    from app.mapdata import SQL
    from workers.tasks import _store_bundle

    with psycopg.connect(DB) as db:
        tx = db.transaction(); tx.__enter__()
        try:
            pid = db.execute("""insert into watch_points(name, country, geom, tz) values
                ('Teste Mapa', 'BR', 'SRID=4326;POINT(-46.33 -23.96)', 'America/Sao_Paulo') returning id""").fetchone()[0]
            today = db.execute("select (now() at time zone 'America/Sao_Paulo')::date").fetchone()[0]
            times = [f"{today}T{h:02d}:00" for h in range(0, 24, 3)]
            bundle = ForecastBundle(lat=-23.96, lon=-46.33, timezone="America/Sao_Paulo", step_hours=3, models=[
                ModelForecast("gfs_seamless", "2099-01-01T00:00:00+00:00", times,
                              {"temp": [25.0] * 8, "rain": [0.0] * 8, "wind": [10.0] * 8, "pressure": [1012.0] * 8})])
            assert _store_bundle(db, pid, bundle) == 8
            rows = [r for r in db.execute(SQL).fetchall() if r[0] == pid]
            assert len(rows) == 8 and rows[0][6] == "gfs_seamless"
            p = next(x for x in build(rows)["points"] if x["id"] == pid)
            assert p["now"]["value"] == 25.0 and p["tmax"]["value"] == 25.0
        finally:
            tx.__exit__(Exception, Exception("rollback"), None)


@pytest.mark.skipif(not DB, reason="sem banco de teste")
def test_map_keeps_points_missing_from_the_newest_run():
    """Um lote que falhou na coleta mais nova não tira o ponto do mapa: vale a rodada anterior dele."""
    import psycopg

    from app.connectors.base import ForecastBundle, ModelForecast
    from app.mapdata import SQL
    from workers.tasks import _store_bundle

    with psycopg.connect(DB) as db:
        tx = db.transaction(); tx.__enter__()
        try:
            ids = [db.execute(f"""insert into watch_points(name, country, geom, tz) values
                ('Lote {i}', 'BR', 'SRID=4326;POINT(-46.{i} -23.9)', 'America/Sao_Paulo') returning id""").fetchone()[0] for i in (1, 2)]
            today = db.execute("select (now() at time zone 'America/Sao_Paulo')::date").fetchone()[0]
            times = [f"{today}T{h:02d}:00" for h in range(0, 24, 3)]

            def bundle(run, t):
                return ForecastBundle(lat=-23.9, lon=-46.1, timezone="America/Sao_Paulo", step_hours=3, models=[
                    ModelForecast("gfs_seamless", run, times, {"temp": [t] * 8, "rain": [0.0] * 8, "wind": [5.0] * 8, "pressure": [1010.0] * 8})])
            _store_bundle(db, ids[0], bundle("2099-01-01T00:00:00+00:00", 20.0))   # rodada anterior: os dois pontos
            _store_bundle(db, ids[1], bundle("2099-01-01T00:00:00+00:00", 21.0))
            _store_bundle(db, ids[0], bundle("2099-01-01T06:00:00+00:00", 22.0))   # rodada nova: só o primeiro
            pts = {p["id"]: p for p in build([r for r in db.execute(SQL).fetchall() if r[0] in ids])["points"]}
            assert pts[ids[0]]["now"]["value"] == 22.0 and pts[ids[1]]["now"]["value"] == 21.0
        finally:
            tx.__exit__(Exception, Exception("rollback"), None)
