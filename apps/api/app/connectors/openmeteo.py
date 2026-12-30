"""Conector Open-Meteo: previsões multi-modelo, metadados de execução e geocodificação.

Atenção à licença: a API gratuita é só para uso não comercial e tem limite de
10.000 chamadas/dia. Para produção, usar WW_OPEN_METEO_API_KEY (plano pago) ou
apontar WW_OPEN_METEO_URL para uma instância própria (o código é AGPLv3).
"""
from __future__ import annotations

from datetime import datetime, timezone

import httpx

from ..cache import cache, round_coord
from ..langs import simplified
from ..registry import MODELS
from ..settings import settings
from .base import VARIABLES, ForecastBundle, ModelForecast


def _params(extra: dict) -> dict:
    if settings.open_meteo_api_key:
        extra["apikey"] = settings.open_meteo_api_key
    return extra


# Chuva e neve são somas, e o Open-Meteo põe em cada horário a soma das horas ANTERIORES (o valor das 18h é a chuva
# das 15h às 18h; conferido com dados de verdade: python -m workers.run steps). O site lê cada horário como o começo:
# "18h" é das 18h às 21h. Por isso estas séries andam um passo para trás, e a consulta pede um dia a mais, que é
# cortado, para o último horário não ficar sem valor.
SUMS = {"rain", "snow"}
MAX_DAYS = 16


def parse_forecast(payload: dict, models: list[str], variables: list[str],
                   runs: dict[str, str | None] | None = None, days: int | None = None) -> ForecastBundle:
    """Converte a resposta multi-modelo do Open-Meteo no formato interno, com os primeiros `days` dias."""
    hourly = payload.get("hourly", {})
    times = hourly.get("time", [])
    step = 1
    if len(times) > 1:
        t0, t1 = (datetime.fromisoformat(t) for t in times[:2])
        step = int((t1 - t0).total_seconds() // 3600)
    total = len(times)
    times = times[:days * 24 // step] if days else times
    bundle = ForecastBundle(lat=payload.get("latitude"), lon=payload.get("longitude"),
                            timezone=payload.get("timezone", "GMT"), step_hours=step,
                            elevation=payload.get("elevation"))
    for m in models:
        vals = {}
        for v in variables:
            key = f"{VARIABLES[v]}_{m}" if len(models) > 1 else VARIABLES[v]
            series = hourly.get(key) or [None] * total
            vals[v] = ([*series[1:], None] if v in SUMS else series)[:len(times)]
        if all(x is None for s in vals.values() for x in s):
            bundle.errors[m] = "sem dados para este local/horizonte"
            continue
        bundle.models.append(ModelForecast(m, (runs or {}).get(m), times, vals))
    return bundle


class OpenMeteo:
    name = "open-meteo"

    def __init__(self, client: httpx.AsyncClient | None = None):
        self.client = client or httpx.AsyncClient(timeout=15)

    async def run_times(self, models: list[str]) -> dict[str, str | None]:
        out: dict[str, str | None] = {}
        for m in models:
            key = f"om:meta:{m}"
            hit = cache.get(key)
            if hit is not None:
                out[m] = hit or None
                continue
            ts = None
            for _ in range(2):  # uma nova tentativa: falhas desse arquivo costumam ser passageiras
                try:
                    cache.spend(self.name)
                    # alguns modelos (o ICON, do DWD) respondem com um desvio para outro servidor do Open-Meteo
                    r = await self.client.get(f"{settings.open_meteo_url}/data/{MODELS[m].meta_path}/static/meta.json", follow_redirects=True)
                    r.raise_for_status()
                    ts = r.json().get("last_run_initialisation_time")
                    break
                except Exception:
                    continue
            out[m] = datetime.fromtimestamp(ts, timezone.utc).isoformat() if ts else None
            # sucesso fica 15 min em cache; falha só 1 min, para não esconder o modelo
            cache.set(key, out[m] or "", 900 if ts else 60)
        return out

    async def forecast(self, lat: float, lon: float, models: list[str], variables: list[str],
                       days: int = 5, step_hours: int = 1) -> ForecastBundle:
        lat, lon = round_coord(lat), round_coord(lon)
        key = f"om:fc2:{lat}:{lon}:{','.join(models)}:{','.join(variables)}:{days}:{step_hours}"
        payload = cache.get(key)
        if payload is None:
            cache.spend(self.name)
            params = _params({
                "latitude": lat, "longitude": lon, "timezone": "auto", "forecast_days": min(days + 1, MAX_DAYS),
                "hourly": ",".join(VARIABLES[v] for v in variables), "models": ",".join(models),
            })
            if step_hours == 3:
                params["temporal_resolution"] = "hourly_3"
            r = await self.client.get(f"{settings.open_meteo_url}/v1/forecast", params=params)
            r.raise_for_status()
            payload = r.json()
            if payload.get("error"):
                raise RuntimeError(payload.get("reason", "erro do Open-Meteo"))
            cache.set(key, payload, settings.forecast_cache_seconds)
        runs = await self.run_times(models)
        return parse_forecast(payload, models, variables, runs, days)

    async def forecast_many(self, points: list[tuple[float, float]], models: list[str], variables: list[str],
                            days: int = 7, step_hours: int = 1, with_runs: bool = True) -> list[ForecastBundle]:
        """Previsão para vários pontos de uma vez (o Open-Meteo aceita listas de coordenadas).

        `with_runs=False` não pergunta o horário da rodada de cada modelo (8 consultas a menos).
        """
        if not points:
            return []
        cache.spend(self.name)
        params = _params({
            "latitude": ",".join(f"{lat:.4f}" for lat, _ in points),
            "longitude": ",".join(f"{lon:.4f}" for _, lon in points),
            "timezone": "auto", "forecast_days": min(days + 1, MAX_DAYS),
            "hourly": ",".join(VARIABLES[v] for v in variables), "models": ",".join(models),
        })
        if step_hours == 3:
            params["temporal_resolution"] = "hourly_3"
        r = await self.client.get(f"{settings.open_meteo_url}/v1/forecast", params=params)
        r.raise_for_status()
        payload = r.json()
        if isinstance(payload, dict):
            if payload.get("error"):
                raise RuntimeError(payload.get("reason", "erro do Open-Meteo"))
            payload = [payload]
        runs = await self.run_times(models) if with_runs else None
        return [parse_forecast(p, models, variables, runs, days) for p in payload]

    async def geocode(self, q: str, lang: str = "pt", count: int = 8) -> list[dict]:
        key = f"om:geo:{lang}:{q.lower()}"
        hit = cache.get(key)
        if hit is not None:
            return hit
        cache.spend(self.name)
        r = await self.client.get(f"{settings.open_meteo_geocoding_url}/v1/search",
                                  params={"name": q, "count": count, "language": lang})
        r.raise_for_status()
        res = [_place(x, lang) for x in r.json().get("results", [])]
        cache.set(key, res, settings.geocode_cache_seconds)
        return res

    async def place(self, gid: int, lang: str = "pt") -> dict | None:
        """Um lugar pelo número da GeoNames, com nome, estado e país no idioma pedido."""
        key = f"om:place:{lang}:{gid}"
        hit = cache.get(key)
        if hit is not None:
            return hit or None
        cache.spend(self.name)
        r = await self.client.get(f"{settings.open_meteo_geocoding_url}/v1/get", params={"id": gid, "language": lang})
        if 400 <= r.status_code < 500 and r.status_code != 429:  # número que não existe
            cache.set(key, {}, settings.geocode_cache_seconds)
            return None
        r.raise_for_status()
        res = _place(r.json(), lang)
        cache.set(key, res, settings.geocode_cache_seconds)
        return res


def _place(x: dict, lang: str) -> dict:
    """`gid`, o número da GeoNames, é o mesmo em todos os idiomas: é por ele que o site troca o nome ao mudar de idioma."""
    text = simplified if lang == "zh" else (lambda s: s)
    return {
        "gid": x.get("id"), "name": text(x["name"]), "country_code": x.get("country_code"), "admin1": text(x.get("admin1")),
        "country": text(x.get("country")), "lat": x["latitude"], "lon": x["longitude"],
        "timezone": x.get("timezone"), "population": x.get("population"),
    }
