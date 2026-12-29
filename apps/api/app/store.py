"""Cache que sobrevive entre instâncias da API, guardado no Postgres (Supabase).

Na Vercel cada instância tem a própria memória e some sem aviso. Para o que custa cota (buscas no
YouTube: 100 unidades de 10.000 por dia), isso faria a mesma busca ser repetida a cada instância nova
e o teto diário deixaria de valer. Aqui o resultado e o contador do dia ficam no banco.
Sem banco (testes, desenvolvimento) tudo cai para a memória do processo, com o mesmo comportamento.
"""
from __future__ import annotations

import json
import time
from datetime import date, datetime, timezone
from typing import Any

from .settings import settings

DDL = """
create table if not exists kv_cache (
  key text primary key,
  value jsonb not null,
  expires_at timestamptz not null
);
create table if not exists provider_budget (
  source text not null,
  day date not null,
  used integer not null default 0,
  primary key (source, day)
);
"""


class Store:
    def __init__(self, url: str | None):
        self.url = url
        self._ready = False
        self._down_until = 0.0
        self._mem: dict[str, tuple[float, Any]] = {}
        self._count: dict[str, int] = {}
        self.last_error: str | None = None

    def _fail(self, e: Exception) -> None:
        # só a classe e o código SQL: a mensagem pode citar o endereço do banco
        self.last_error = f"{type(e).__name__} {getattr(e, 'sqlstate', '') or ''}".strip()
        self._down_until = time.time() + 60

    def status(self) -> dict:
        return {"db": bool(self.url) and self._ready and time.time() >= self._down_until, "last_error": self.last_error}

    def _conn(self):
        if not self.url or time.time() < self._down_until:
            return None
        try:
            import psycopg

            db = psycopg.connect(self.url, connect_timeout=3, prepare_threshold=None, autocommit=True)
            if not self._ready:
                db.execute(DDL)
                self._ready = True
            return db
        except Exception as e:
            self._fail(e)  # banco fora: memória por 1 min antes de tentar de novo
            return None

    def get_many(self, keys: list[str]) -> dict[str, Any]:
        if not keys:
            return {}
        db = self._conn()
        if db:
            try:
                with db:
                    rows = db.execute("select key, value from kv_cache where key = any(%s) and expires_at > now()",
                                      (list(keys),)).fetchall()
                return {k: v for k, v in rows}
            except Exception as e:
                self._fail(e)
        now = time.time()
        return {k: v for k in keys if (hit := self._mem.get(k)) and hit[0] > now for v in [hit[1]]}

    def get(self, key: str) -> Any | None:
        return self.get_many([key]).get(key)

    def set_many(self, items: dict[str, Any], ttl: int) -> None:
        if not items:
            return
        db = self._conn()
        if db:
            try:
                from psycopg.types.json import Jsonb

                with db:
                    with db.cursor() as cur:
                        cur.executemany(
                            "insert into kv_cache(key, value, expires_at) values (%s, %s, now() + make_interval(secs => %s)) "
                            "on conflict (key) do update set value = excluded.value, expires_at = excluded.expires_at",
                            [(k, Jsonb(v), ttl) for k, v in items.items()])
                return
            except Exception as e:
                self._fail(e)
        exp = time.time() + ttl
        for k, v in items.items():
            self._mem[k] = (exp, json.loads(json.dumps(v)))

    def spend(self, source: str, n: int, budget: int, day: date | None = None) -> int:
        """Conta chamadas do dia e recusa além do orçamento. Devolve o total usado.

        `day`: o dia do provedor (a cota do YouTube vira à meia-noite do Pacífico); sem ele, o dia UTC.
        """
        day = day or datetime.now(timezone.utc).date()
        from .cache import BudgetExceeded

        db = self._conn()
        used = None
        if db:
            try:
                with db:
                    used = db.execute(
                        "insert into provider_budget(source, day, used) values (%s, %s, %s) "
                        "on conflict (source, day) do update set used = provider_budget.used + excluded.used returning used",
                        (source, day, n)).fetchone()[0]
            except Exception as e:
                self._fail(e)
        if used is None:
            key = f"{source}:{day.isoformat()}"
            used = self._count[key] = self._count.get(key, 0) + n
        if used > budget:
            raise BudgetExceeded(f"orçamento diário de {source} esgotado ({budget})")
        return used


store = Store(settings.database_url)
