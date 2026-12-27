"""WORLD WEATHER — API pública (FastAPI).

Endpoints do MVP:
  GET /health
  GET /v1/models               catálogo de modelos com grupo de independência
  GET /v1/sources              fontes, licenças e condições de uso
  GET /v1/geocode?q=           busca global de cidades
  GET /v1/forecast/compare     previsões por modelo + consolidado no mesmo payload
  GET /v1/alerts?lat&lon       alertas oficiais (EUA nesta versão)
"""
from __future__ import annotations

import re
from typing import Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .cache import BudgetExceeded
from .connectors import NWSAlerts, OpenMeteo
from .consensus import RAIN_THRESHOLD_STEP, consolidate_series
from .registry import DEFAULT_MODELS, MODELS, SOURCES
from .settings import settings

app = FastAPI(title="WORLD WEATHER API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["GET"], allow_headers=["*"])

openmeteo = OpenMeteo()
nws = NWSAlerts()

KIND = {"temp": "temp", "rain": "rain", "wind": "wind", "gust": "wind", "pressure": "pressure"}
COORD = re.compile(r"^\s*(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)\s*$")


@app.get("/health")
def health():
    return {"ok": True}


@app.get("/v1/models")
def models():
    return [m.__dict__ for m in MODELS.values()]


@app.get("/v1/sources")
def sources():
    return SOURCES


@app.get("/v1/geocode")
async def geocode(q: str = Query(min_length=2, max_length=80), lang: Literal["pt", "en"] = "pt"):
    m = COORD.match(q)
    if m:
        lat, lon = float(m[1]), float(m[2])
        if not (-90 <= lat <= 90 and -180 <= lon <= 180):
            raise HTTPException(422, "coordenada fora do intervalo")
        return [{"name": f"{lat:.2f}, {lon:.2f}", "lat": lat, "lon": lon, "kind": "coordinate"}]
    try:
        return await openmeteo.geocode(q, lang)
    except BudgetExceeded as e:
        raise HTTPException(503, str(e))


@app.get("/v1/forecast/compare")
async def compare(
    lat: float = Query(ge=-90, le=90),
    lon: float = Query(ge=-180, le=180),
    models: str | None = None,
    variables: str = "temp,rain,wind",
    mode: Literal["mean", "weighted", "median", "consensus"] = "consensus",
    days: int = Query(5, ge=1, le=10),
    step_hours: Literal[1, 3] = 3,
):
    model_ids = [m for m in (models.split(",") if models else DEFAULT_MODELS) if m in MODELS]
    var_ids = [v for v in variables.split(",") if v in KIND]
    if len(model_ids) < 1 or not var_ids:
        raise HTTPException(422, "nenhum modelo ou variável válida")
    try:
        bundle = await openmeteo.forecast(lat, lon, model_ids, var_ids, days, step_hours)
    except BudgetExceeded as e:
        raise HTTPException(503, str(e))
    except Exception as e:  # provedor fora do ar: o portal não pode quebrar
        raise HTTPException(502, f"provedor indisponível: {e}")

    consolidated = {}
    for v in var_ids:
        series = {mf.model_id: mf.values[v] for mf in bundle.models}
        consolidated[v] = [c.dict() if c else None for c in consolidate_series(
            series, mode=mode, kind=KIND[v], rain_threshold=RAIN_THRESHOLD_STEP * step_hours / 3)]

    return {
        "location": {"lat": bundle.lat, "lon": bundle.lon, "timezone": bundle.timezone},
        "step_hours": bundle.step_hours,
        "times": bundle.models[0].times if bundle.models else [],
        "mode": mode,
        "models": [{
            **MODELS[mf.model_id].__dict__, "run_time": mf.run_time, "source": mf.source, "values": mf.values,
        } for mf in bundle.models],
        "unavailable": bundle.errors,
        "consolidated": consolidated,
        "attribution": [SOURCES["open-meteo"]["attribution"]],
    }


@app.get("/v1/alerts")
async def alerts(lat: float = Query(ge=-90, le=90), lon: float = Query(ge=-180, le=180)):
    try:
        return {"alerts": await nws.active(lat, lon), "coverage": ["US"]}
    except Exception as e:
        raise HTTPException(502, f"provedor de alertas indisponível: {e}")
