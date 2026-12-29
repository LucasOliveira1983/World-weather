"""Motor de previsão consolidada.

Mesmo algoritmo de prototype/consensus.js:
1. Agrupa os modelos por grupo de independência e tira a média dentro do grupo.
2. Consolida entre grupos no modo pedido (mean, weighted, median, consensus).
3. Mede dispersão (desvio-padrão, p10–p90, min–max) e concordância (0–100).

Para chuva (e neve), a concordância mede quantos grupos preveem acima do limiar.
"""
from __future__ import annotations

from dataclasses import dataclass, asdict
from statistics import mean, median, pstdev
from typing import Iterable, Literal, Mapping

from .registry import MODELS

Mode = Literal["mean", "weighted", "median", "consensus"]
Kind = Literal["temp", "wind", "rain", "pressure", "cloud", "wave"]

SCALE: dict[str, float] = {"temp": 4.0, "wind": 15.0, "pressure": 4.0, "cloud": 30.0, "wave": 0.5}
RAIN_THRESHOLD_STEP = 0.2  # mm por intervalo
RAIN_THRESHOLD_DAY = 1.0   # mm por dia


@dataclass
class Consolidated:
    value: float
    agreement: int
    spread: float
    p10: float
    p90: float
    min: float
    max: float
    n_models: int
    n_groups: int
    rain_prob: float | None = None

    def dict(self) -> dict:
        return asdict(self)


def _quantile(values: list[float], q: float) -> float:
    s = sorted(values)
    if len(s) == 1:
        return s[0]
    p = (len(s) - 1) * q
    lo, hi = int(p), min(int(p) + 1, len(s) - 1)
    return s[lo] + (s[hi] - s[lo]) * (p - lo)


def consolidate(
    values: Mapping[str, float | None],
    *,
    mode: Mode = "consensus",
    kind: Kind = "temp",
    weights: Mapping[str, float] | None = None,
    rain_threshold: float = RAIN_THRESHOLD_STEP,
    groups: Mapping[str, str] | None = None,
) -> Consolidated | None:
    """Consolida os valores de vários modelos para um mesmo instante (ou dia)."""
    weights = weights or {}
    group_of = groups or {mid: m.group for mid, m in MODELS.items()}

    buckets: dict[str, tuple[list[float], list[float]]] = {}
    present: list[float] = []
    for model_id, v in values.items():
        if v is None:
            continue
        present.append(v)
        g = group_of.get(model_id, model_id)  # modelo desconhecido = grupo próprio
        vals, ws = buckets.setdefault(g, ([], []))
        vals.append(v)
        ws.append(weights.get(model_id, 1.0))
    if not buckets:
        return None

    gv = [(mean(v), mean(w)) for v, w in buckets.values()]
    vals = [v for v, _ in gv]

    if mode == "mean":
        value = mean(vals)
    elif mode == "median":
        value = median(vals)
    elif mode == "weighted":
        sw = sum(w for _, w in gv)
        value = sum(v * w for v, w in gv) / sw if sw > 0 else mean(vals)
    elif mode == "consensus":
        s = sorted(vals)
        value = mean(s[1:-1] if len(s) >= 5 else s)
    else:
        raise ValueError(f"modo desconhecido: {mode}")

    spread = pstdev(vals) if len(vals) > 1 else 0.0
    rain_prob = None
    if kind == "rain":
        rain_prob = sum(v >= rain_threshold for v in vals) / len(vals)
        agreement = round(100 * abs(2 * rain_prob - 1))
    else:
        agreement = round(100 * max(0.0, 1 - spread / SCALE[kind]))

    return Consolidated(
        value=value, agreement=agreement, spread=spread,
        p10=_quantile(vals, 0.1), p90=_quantile(vals, 0.9),
        min=min(present), max=max(present),
        n_models=len(present), n_groups=len(vals), rain_prob=rain_prob,
    )


def consolidate_series(
    series: Mapping[str, list[float | None]], **kw
) -> list[Consolidated | None]:
    """Consolida passo a passo séries alinhadas no tempo."""
    n = max((len(s) for s in series.values()), default=0)
    return [
        consolidate({m: (s[i] if i < len(s) else None) for m, s in series.items()}, **kw)
        for i in range(n)
    ]


def skill_weights(mae_by_model: Mapping[str, float], floor: float = 0.25) -> dict[str, float]:
    """Pesos a partir do erro médio absoluto histórico (tabela forecast_verifications).

    Peso ∝ 1/MAE, normalizado para média 1. `floor` evita zerar um modelo.
    """
    inv = {m: 1 / max(e, 1e-6) for m, e in mae_by_model.items()}
    avg = mean(inv.values())
    return {m: max(floor, v / avg) for m, v in inv.items()}


def daily(series: Iterable[float | None], steps_per_day: int, how: str) -> list[float | None]:
    """Agrega uma série sub-diária em valores diários (max, min, sum)."""
    s = list(series)
    out: list[float | None] = []
    for d in range(len(s) // steps_per_day):
        chunk = [x for x in s[d * steps_per_day:(d + 1) * steps_per_day] if x is not None]
        if len(chunk) < steps_per_day * 0.75:
            out.append(None)
        else:
            out.append({"max": max, "min": min, "sum": sum}[how](chunk))
    return out
