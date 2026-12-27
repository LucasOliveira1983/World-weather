"""Cache por fonte e local + orçamento diário de chamadas ao provedor.

Usa Redis quando WW_REDIS_URL está definido; senão, memória do processo.
Coordenadas são arredondadas (0,05° ≈ 5 km) para que buscas vizinhas
reaproveitem a mesma resposta em vez de gastar chamadas novas.
"""
from __future__ import annotations

import json
import time
from datetime import date
from typing import Any

from .settings import settings

try:
    import redis  # type: ignore
except ImportError:  # pragma: no cover
    redis = None


class BudgetExceeded(RuntimeError):
    pass


class Cache:
    def __init__(self, url: str | None = None):
        self._r = redis.Redis.from_url(url) if (url and redis) else None
        self._mem: dict[str, tuple[float, str]] = {}
        self._count: dict[str, int] = {}

    def get(self, key: str) -> Any | None:
        if self._r:
            raw = self._r.get(key)
            return json.loads(raw) if raw else None
        hit = self._mem.get(key)
        if hit and hit[0] > time.time():
            return json.loads(hit[1])
        return None

    def set(self, key: str, value: Any, ttl: int) -> None:
        raw = json.dumps(value)
        if self._r:
            self._r.setex(key, ttl, raw)
        else:
            self._mem[key] = (time.time() + ttl, raw)

    def spend(self, source: str, n: int = 1, budget: int | None = None) -> int:
        """Conta chamadas ao provedor no dia; recusa ao passar do orçamento."""
        budget = budget or settings.daily_upstream_budget
        key = f"budget:{source}:{date.today().isoformat()}"
        if self._r:
            used = int(self._r.incrby(key, n))
            self._r.expire(key, 2 * 86400)
        else:
            used = self._count[key] = self._count.get(key, 0) + n
        if used > budget:
            raise BudgetExceeded(f"orçamento diário de {source} esgotado ({budget})")
        return used


def round_coord(x: float, step: float = 0.05) -> float:
    return round(round(x / step) * step, 4)


cache = Cache(settings.redis_url)
