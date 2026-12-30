"""Contrato comum dos conectores.

Cada fonte vira um conector isolado: se uma cair, as outras continuam.
Os conectores devolvem dados já normalizados (unidades SI usuais, horários ISO).
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Protocol

import httpx


def http_client(read: float, connect: float = 4, tries: int = 3) -> httpx.AsyncClient:
    """Cliente que desiste logo de uma conexão que não abre e tenta de novo. O Open-Meteo às vezes não atende na primeira
    (30/12/2026: 11 de 24 lotes da coleta); esperar 45 segundos não adiantava, a tentativa seguinte abria na hora."""
    return httpx.AsyncClient(timeout=httpx.Timeout(read, connect=connect), transport=httpx.AsyncHTTPTransport(retries=tries - 1))


VARIABLES = {
    "temp": "temperature_2m",        # °C
    "rain": "precipitation",         # mm do horário até o próximo
    "wind": "wind_speed_10m",        # km/h
    "gust": "wind_gusts_10m",        # km/h
    "pressure": "pressure_msl",      # hPa
    "humidity": "relative_humidity_2m",  # %
    "cloud": "cloud_cover",          # % do céu coberto
    "snow": "snowfall",              # cm do horário até o próximo
}


@dataclass
class ModelForecast:
    model_id: str
    run_time: str | None                     # início da execução (UTC, ISO)
    times: list[str]                         # horário local da previsão
    values: dict[str, list[float | None]]    # variável -> série
    source: str = "open-meteo"


@dataclass
class ForecastBundle:
    lat: float
    lon: float
    timezone: str
    step_hours: int
    elevation: float | None = None
    models: list[ModelForecast] = field(default_factory=list)
    errors: dict[str, str] = field(default_factory=dict)


class ForecastConnector(Protocol):
    name: str

    async def forecast(self, lat: float, lon: float, models: list[str], variables: list[str],
                       days: int, step_hours: int) -> ForecastBundle: ...
