"""Idiomas do site e os ajustes de texto que dependem deles."""
from __future__ import annotations

import re
from functools import lru_cache
from pathlib import Path
from typing import Literal

Lang = Literal["pt", "en", "es", "fr", "zh"]

HAN = re.compile(r"[\u3400-\u9fff]")
_T2S = Path(__file__).parent / "data" / "t2s.txt"


@lru_cache(maxsize=1)
def _table() -> dict[int, int]:
    _, trad, simp = _T2S.read_text(encoding="utf-8").splitlines()[:3]
    return str.maketrans(trad, simp)


def simplified(s: str | None) -> str | None:
    """Chinês simplificado. O geocodificador mistura as duas escritas ("圣保罗, 聖保羅州"); o site usa uma só."""
    return s.translate(_table()) if s and HAN.search(s) else s


def search_lang(q: str, lang: str) -> str:
    """Quem digita em chinês é atendido em qualquer idioma do site: o geocodificador só acha 北京 em "zh"."""
    return "zh" if HAN.search(q) else lang
