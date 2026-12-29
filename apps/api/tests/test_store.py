"""Cache persistente: memória sem banco; Postgres de verdade no CI (WW_TEST_DATABASE_URL)."""
import os

import pytest

from app.cache import BudgetExceeded
from app.store import Store


def _roundtrip(s: Store):
    s.set_many({"a": {"x": 1}, "b": [1, 2]}, ttl=60)
    assert s.get_many(["a", "b", "c"]) == {"a": {"x": 1}, "b": [1, 2]}
    s.set_many({"a": {"x": 2}}, ttl=60)
    assert s.get("a") == {"x": 2}
    src = f"teste-{os.getpid()}"
    assert s.spend(src, 1, budget=2) == 1 and s.spend(src, 1, budget=2) == 2
    with pytest.raises(BudgetExceeded):
        s.spend(src, 1, budget=2)


def test_store_in_memory():
    _roundtrip(Store(None))


def test_store_falls_back_to_memory_when_db_is_down():
    _roundtrip(Store("postgresql://ninguem:x@127.0.0.1:1/nada"))


@pytest.mark.skipif(not os.environ.get("WW_TEST_DATABASE_URL"), reason="sem banco de teste")
def test_store_in_postgres():
    s = Store(os.environ["WW_TEST_DATABASE_URL"])
    _roundtrip(s)
    assert s._ready  # usou o banco (criou as tabelas sozinho)
