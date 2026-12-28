"""Aplica as migrações de db/migrations em ordem, uma vez cada.

Uso:  WW_DATABASE_URL=... python scripts/migrate.py
A migração 002 (TimescaleDB) é opcional e só roda com --timescale.
"""
import sys
from pathlib import Path

import psycopg

sys.path.insert(0, str(Path(__file__).parents[1]))
from app.settings import settings  # noqa: E402

MIGRATIONS = Path(__file__).parents[3] / "db" / "migrations"
use_timescale = "--timescale" in sys.argv

with psycopg.connect(settings.database_url, autocommit=True) as db:
    db.execute("create table if not exists schema_migrations (name text primary key, applied_at timestamptz default now())")
    done = {r[0] for r in db.execute("select name from schema_migrations")}
    for f in sorted(MIGRATIONS.glob("*.sql")):
        if f.name in done or ("timescale" in f.name and not use_timescale):
            print(f"pulando {f.name}")
            continue
        with db.transaction():
            db.execute(f.read_text(encoding="utf-8"))
            db.execute("insert into schema_migrations(name) values (%s)", (f.name,))
        print(f"aplicada {f.name}")
