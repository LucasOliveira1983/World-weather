"""WORLD WEATHER — API pública (FastAPI).

Endpoints do MVP:
  GET /health
  GET /v1/models               catálogo de modelos com grupo de independência
  GET /v1/sources              fontes, licenças e condições de uso
  GET /v1/geocode?q=           busca global: cidade, aeroporto (ICAO/IATA) ou coordenada
  GET /v1/place?id=            um lugar pelo número da GeoNames, com o nome no idioma pedido
  GET /v1/nearby?lat&lon       aeroporto mais próximo de uma posição de GPS
  GET /v1/forecast/compare     previsões por modelo + consolidado no mesmo payload
  GET /v1/forecast/many        temperatura e chuva de vários lugares numa consulta só
  GET /v1/observations/latest  METAR mais recente perto de um ponto
  GET /v1/webcams              câmeras públicas perto de um ponto (Windy)
  GET /v1/skill                ranking de modelos (precisa do banco)
  GET /v1/alerts?lat&lon       alertas oficiais (EUA nesta versão)
  GET /v1/marine?lat&lon       ondas (4 institutos) e temperatura da água, só perto do mar
"""
from __future__ import annotations

import asyncio
import hashlib
import re
import time
from datetime import datetime, timezone
from typing import Literal

from fastapi import FastAPI, HTTPException, Query, Response
from fastapi.middleware.cors import CORSMiddleware

from .cache import BudgetExceeded, cache
from .connectors import AviationWeather, NWSAlerts, OpenMeteo, WindyWebcams
from .connectors.windy import map_url
from .connectors.youtube import YouTubeLive
from .connectors.inmet import INMET
from .connectors.marine import Marine
from .consensus import STEP_THRESHOLD, consolidate_series, rain_limit
from .langs import Lang, search_lang
from .registry import DEFAULT_MODELS, MODELS, SOURCES
from .search import looks_like_code, nearest_airport, nearest_city, now_index, parse_coordinates, search_airports
from .settings import settings
from .store import store

app = FastAPI(title="WORLD WEATHER API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["GET"], allow_headers=["*"])

openmeteo = OpenMeteo()
nws = NWSAlerts()
awc = AviationWeather()
windy = WindyWebcams()
youtube = YouTubeLive()
inmet = INMET()
marine = Marine()

# neve conta como chuva: o que importa é quantos institutos preveem acima do limiar
KIND = {"temp": "temp", "rain": "rain", "wind": "wind", "gust": "wind", "pressure": "pressure", "cloud": "cloud", "snow": "rain"}


def share(r: Response, seconds: int, fallback: int = 6 * 3600) -> None:
    """Deixa a rede da Vercel guardar a resposta: quem abre a mesma cidade nesses segundos recebe a mesma cópia, sem rodar a API
    nem gastar a cota grátis do Open-Meteo. Vencido o prazo, ela entrega a cópia e busca outra por trás; se o provedor
    recusar, a cópia vale por mais `fallback` segundos. Só para resposta boa: erro não se guarda.
    O site acerta sozinho o "agora" e o "hoje" de uma cópia de alguns minutos atrás (apps/web/lib/clock.ts)."""
    r.headers["Cache-Control"] = f"public, max-age=0, s-maxage={seconds}, stale-while-revalidate={seconds}, stale-if-error={fallback}"


COORD = re.compile(r"^\s*(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)\s*$")


@app.get("/health")
def health():
    return {"ok": True}


@app.get("/v1/models")
def models(response: Response):
    share(response, 3600)
    return [m.__dict__ for m in MODELS.values()]


@app.get("/v1/sources")
def sources(response: Response):
    share(response, 3600)
    return SOURCES


@app.get("/v1/geocode")
async def geocode(response: Response, q: str = Query(min_length=2, max_length=80), lang: Lang = "pt"):
    """Busca unificada: coordenada, aeroporto (ICAO/IATA ou nome) e cidade."""
    coord = parse_coordinates(q)
    if coord:
        lat, lon = coord
        return [{"kind": "coordinate", "name": f"{lat:.4f}, {lon:.4f}", "lat": lat, "lon": lon}]
    if COORD.match(q):
        raise HTTPException(422, "coordenada fora do intervalo")
    airports = search_airports(q, limit=5 if looks_like_code(q) else 3)
    try:
        cities = [{"kind": "city", **c} for c in await openmeteo.geocode(q, search_lang(q, lang))]
        share(response, 86400)
    except BudgetExceeded as e:
        if not airports:
            raise HTTPException(503, str(e))
        cities = []
    except Exception:
        cities = []  # geocodificador fora do ar: ainda devolvemos aeroportos
    exact = [a for a in airports if q.strip().upper() in (a["icao"], a["iata"])]
    rest = [a for a in airports if a not in exact]
    # "sant" a caminho de "Santos" é também o código de um aeroporto argentino, e "rec", o do Recife: havendo cidade
    # grande com esse começo, ela vem primeiro. Código só ganha digitado em maiúsculas ou sem cidade grande (GRU, KJFK).
    big_city = any((c.get("population") or 0) >= 100_000 for c in cities[:3])
    code_first = q.strip().isupper() or not big_city
    return (exact + cities[:6] + rest if code_first else cities[:6] + exact + rest)[:10]


@app.get("/v1/nearby")
async def nearby(lat: float = Query(ge=-90, le=90), lon: float = Query(ge=-180, le=180),
                 lang: Lang = "pt"):
    """Contexto para uma posição de GPS: cidade (até 40 km) e aeroporto (até 60 km) mais próximos.

    A cidade vem da GeoNames (nome sem acento) e é traduzida pelo geocodificador, que devolve
    "São Paulo" e "Niterói" com estado e país; sem ele, fica o nome da GeoNames.
    """
    city = nearest_city(lat, lon)
    if city:
        try:
            hits = [c for c in await openmeteo.geocode(city["name"], lang, count=10)
                    if c.get("country_code") == city["country_code"]]
            near = min(hits, key=lambda c: (c["lat"] - city["lat"]) ** 2 + (c["lon"] - city["lon"]) ** 2, default=None)
            if near and abs(near["lat"] - city["lat"]) < 0.3 and abs(near["lon"] - city["lon"]) < 0.3:
                city.update(name=near["name"], admin1=near.get("admin1"), country=near.get("country"), gid=near.get("gid"))
        except Exception:
            pass  # geocodificador fora do ar: fica o nome da GeoNames
    return {"lat": round(lat, 4), "lon": round(lon, 4), "city": city, "airport": nearest_airport(lat, lon)}


@app.get("/v1/place")
async def place(response: Response, id: int = Query(ge=1), lang: Lang = "pt"):
    """Um lugar pelo número da GeoNames (`gid` na busca). O site usa para trocar o nome ao mudar de idioma."""
    try:
        p = await openmeteo.place(id, lang)
    except BudgetExceeded as e:
        raise HTTPException(503, str(e))
    except Exception:
        raise HTTPException(502, "geocodificador fora do ar")
    if not p:
        raise HTTPException(404, "lugar não encontrado")
    share(response, 86400)
    return {"kind": "city", **p}


async def local_name(id: int | None, name: str, admin1: str | None = None) -> tuple[str, str | None]:
    """Nome e estado em português, pelo número da GeoNames. O INMET e a busca de câmeras no Brasil só conhecem
    "São Paulo", e o site pode estar em chinês ("圣保罗"). Sem número, ou com o serviço fora do ar, fica o nome recebido."""
    if not id:
        return name, admin1
    try:
        p = await openmeteo.place(id, "pt")
    except Exception:
        p = None
    return (p["name"], p.get("admin1") or admin1) if p else (name, admin1)


# Representatividade: uma estação só "fala" por um lugar se estiver perto e na mesma altitude.
OBS_MAX_KM = 25
OBS_MAX_DELEV_M = 150


@app.get("/v1/observations/latest")
async def latest_observation(
    response: Response, lat: float = Query(ge=-90, le=90), lon: float = Query(ge=-180, le=180), elevation: float | None = None,
):
    """Observação mais recente (METAR) de uma estação representativa do local.

    Exige estação a até 25 km e, se a altitude do local for informada, diferença
    de até 150 m. Ex.: Congonhas não representa Santos (50 km e ~800 m acima).
    """
    ap = nearest_airport(lat, lon, max_km=OBS_MAX_KM)
    if not ap:
        return {"station": None, "observation": None, "reason": f"nenhuma estação a até {OBS_MAX_KM} km"}
    if elevation is not None and abs(ap["elevation_m"] - elevation) > OBS_MAX_DELEV_M:
        return {"station": ap, "observation": None,
                "reason": f"estação {abs(ap['elevation_m'] - elevation):.0f} m acima/abaixo do local"}
    try:
        obs = await awc.latest(ap["icao"])
    except BudgetExceeded as e:
        raise HTTPException(503, str(e))
    except Exception:
        obs = None  # observação é complemento: falha não derruba a página
    if obs:
        share(response, 300, fallback=1800)
    return {"station": ap, "observation": obs}


@app.get("/v1/webcams")
async def webcams(
    lat: float = Query(ge=-90, le=90), lon: float = Query(ge=-180, le=180),
    radius_km: int = Query(50, ge=5, le=250), lang: Lang = "pt",
):
    """Câmeras públicas perto do ponto (Windy). Sem chave configurada, devolve só o link do mapa."""
    base = {"map_url": map_url(lat, lon), "attribution": "Webcams provided by windy.com",
            "note": "Imagens atualizadas periodicamente e timelapses; não é vídeo ao vivo."}
    if not windy.configured:
        return {**base, "available": False, "reason": "not_configured", "webcams": []}
    try:
        cams = await windy.nearby(lat, lon, radius_km, lang=lang)
    except BudgetExceeded:
        return {**base, "available": False, "reason": "budget", "webcams": []}
    except Exception:
        return {**base, "available": False, "reason": "provider_error", "webcams": []}
    return {**base, "available": True, "webcams": cams}


@app.get("/v1/inmet")
async def inmet_forecast(response: Response, name: str = Query(min_length=2, max_length=80), admin1: str | None = Query(None, max_length=60),
                         country: str | None = Query(None, max_length=2), id: int | None = Query(None, ge=1)):
    """Previsão oficial do INMET para um município brasileiro (5 dias: máx., mín., resumo em português).

    `id` (número da GeoNames): use quando o nome estiver em outro idioma; a API procura o nome em português.
    """
    base = {"source": "INMET", "attribution": "Previsão: Instituto Nacional de Meteorologia (INMET)"}
    if country and country.upper() != "BR":
        return {**base, "available": False, "reason": "fora_do_brasil", "days": []}
    try:
        res = await inmet.forecast(*await local_name(id, name, admin1))
    except Exception:
        return {**base, "available": False, "reason": "provider_error", "days": []}
    share(response, 1800)
    if not res or not res["days"]:
        return {**base, "available": False, "reason": "municipio_nao_encontrado", "days": []}
    return {**base, "available": True, **res}


@app.get("/v1/livecams")
async def livecams(response: Response, city: str = Query(min_length=2, max_length=80), country: str | None = Query(None, max_length=2),
                   lang: Lang = "pt", lat: float | None = Query(None, ge=-90, le=90),
                   lon: float | None = Query(None, ge=-180, le=180), id: int | None = Query(None, ge=1), debug: bool = False):
    """Câmera ao vivo da cidade no YouTube (vídeo em tempo real, player oficial incorporado).

    Curadoria automática: título com o nome da cidade (em qualquer grafia: Londres, London), cara de câmera,
    nada de noticiário ou culto. `names` traz as grafias aceitas (o site usa para reconhecer as câmeras do
    Windy da mesma cidade). `id` (número da GeoNames): com ele a busca é sempre pelo nome em português, senão a mesma
    cidade gastaria uma busca da cota por idioma. Sem chave (WW_YOUTUBE_API_KEY) devolve available: false e o site mostra só o Windy.
    """
    base = {"attribution": "YouTube", "note": "Transmissões ao vivo de canais independentes no YouTube."}
    if not youtube.configured:
        return {**base, "available": False, "reason": "not_configured", "cams": [], "names": [city]}
    city, _ = await local_name(id, city)
    try:
        res = await youtube.live_cams(city, country, lang, lat, lon, debug)
    except BudgetExceeded:
        return {**base, "available": False, "reason": "budget", "cams": [], "names": [city]}
    except Exception:
        return {**base, "available": False, "reason": "provider_error", "cams": [], "names": [city]}
    if not debug:
        share(response, 300, fallback=1800)
    return {**base, "available": True, **res}


@app.get("/v1/livecams/capitals")
async def livecams_capitals(response: Response, debug: bool = False):
    """Uma câmera ao vivo para cada uma das principais capitais do mundo (galeria "Ao vivo" do site).

    Os resultados ficam guardados no banco e são conferidos de hora em hora. Capitais ainda não buscadas
    vêm com `pending: true`; o site pede de novo e elas vão chegando (até 10 buscas novas por chamada).
    """
    base = {"attribution": "YouTube", "note": "Transmissões ao vivo de canais independentes no YouTube."}
    if not youtube.configured:
        return {**base, "available": False, "reason": "not_configured", "capitals": [], "pending": 0}
    key = "yt:capitals"
    if not debug and (hit := cache.get(key)) is not None:
        share(response, 300, fallback=1800)
        return hit
    try:
        res = await youtube.capitals(debug)
    except Exception:
        return {**base, "available": False, "reason": "provider_error", "capitals": [], "pending": 0}
    out = {**base, "available": True, **res}
    if not debug and not res["pending"]:
        cache.set(key, out, 300)
        share(response, 300, fallback=1800)
    return out


@app.get("/v1/skill")
def skill(response: Response, variable: str = "temp", country: str | None = None):
    """Ranking de modelos: erro médio absoluto dos últimos 90 dias (visão model_skill)."""
    import psycopg

    try:
        with psycopg.connect(settings.database_url, connect_timeout=3, prepare_threshold=None) as db:
            rows = db.execute(
                """select model_id, lead_band, (sum(mae * n) / sum(n))::float, sum(n)::int from model_skill
                    where variable = %s and (%s::text is null or country = %s)
                    group by 1, 2 order by 2, 3""", (variable, country, country)).fetchall()
    except psycopg.Error:
        raise HTTPException(503, "banco de verificação indisponível")
    share(response, 3600)
    return [{"model_id": m, "lead_band": b, "mae": mae, "n": n} for m, b, mae, n in rows]


@app.get("/v1/forecast/compare")
async def compare(
    response: Response,
    lat: float = Query(ge=-90, le=90),
    lon: float = Query(ge=-180, le=180),
    models: str | None = None,
    variables: str = "temp,rain,wind,cloud,snow",
    mode: Literal["mean", "weighted", "median", "consensus"] = "consensus",
    days: int = Query(5, ge=1, le=16),
    step_hours: int = Query(3, description="1 ou 3"),
):
    if step_hours not in (1, 3):
        raise HTTPException(422, "step_hours deve ser 1 ou 3")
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

    share(response, 120 if bundle.errors else 600)
    times = bundle.models[0].times if bundle.models else []
    consolidated = {}
    series = {v: {mf.model_id: mf.values[v] for mf in bundle.models} for v in var_ids}
    warm = [c and c.value for c in consolidate_series(series.get("temp", {}), mode=mode)]  # o limiar da chuva muda com a temperatura
    for v in var_ids:
        wet = {"rain_thresholds": [rain_limit(step_hours, t) for t in warm], "rain_threshold": rain_limit(step_hours),
               "rain_floor": rain_limit(step_hours)} if v == "rain" else {"rain_threshold": STEP_THRESHOLD * step_hours / 3}
        consolidated[v] = [c.dict() if c else None for c in consolidate_series(series[v], mode=mode, kind=KIND[v], **wet)]

    return {
        "location": {"lat": bundle.lat, "lon": bundle.lon, "timezone": bundle.timezone, "elevation": bundle.elevation},
        "step_hours": bundle.step_hours,
        "times": times,
        "now_index": now_index(times, bundle.timezone),
        "mode": mode,
        "models": [{
            **MODELS[mf.model_id].__dict__, "run_time": mf.run_time, "source": mf.source, "values": mf.values,
        } for mf in bundle.models],
        "unavailable": bundle.errors,
        "consolidated": consolidated,
        "attribution": [SOURCES["open-meteo"]["attribution"]],
    }


MANY_FRESH = 5400          # 1 h 30: os modelos saem a cada 6 h, e cada lugar conta na cota grátis do Open-Meteo
MANY_KEEP = 12 * 3600      # se o provedor não responder, vale a última resposta de até 12 h, com a hora dela


@app.get("/v1/forecast/many")
async def forecast_many(response: Response, points: str = Query(description="lat,lon;lat,lon;... (até 60)"), days: int = Query(3, ge=1, le=16)):
    """Temperatura, chuva e nuvens de cada modelo em vários lugares, para páginas que comparam cidades.

    A resposta fica no banco: todas as instâncias da API usam a mesma, e um lugar não é consultado duas vezes à toa.
    """
    try:
        pts = [(round(float(a), 2), round(float(b), 2)) for a, b in (p.split(",") for p in points.split(";") if p)]
    except ValueError:
        raise HTTPException(422, "use lat,lon;lat,lon")
    if not 1 <= len(pts) <= 60 or any(abs(la) > 90 or abs(lo) > 180 for la, lo in pts):
        raise HTTPException(422, "de 1 a 60 pontos válidos")
    key = f"many:{days}:" + hashlib.sha1(repr(pts).encode()).hexdigest()
    last = cache.get(key) or store.get(key)
    if last and time.time() - datetime.fromisoformat(last["at"]).timestamp() < MANY_FRESH:
        cache.set(key, last, 600)
        share(response, 600)
        return last
    try:
        lots = await asyncio.gather(*(openmeteo.forecast_many(pts[i:i + 12], DEFAULT_MODELS, ["temp", "rain", "cloud"], days, 3, with_runs=False)
                                      for i in range(0, len(pts), 12)))
    except Exception as e:
        if last:
            return last
        raise HTTPException(503 if isinstance(e, BudgetExceeded) else 502, f"provedor indisponível: {type(e).__name__}")
    res = {
        "at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "places": [{"lat": la, "lon": lo, "timezone": b.timezone, "times": b.models[0].times if b.models else [],
                    "models": [{"id": m.model_id, "group": MODELS[m.model_id].group, "values": m.values} for m in b.models]}
                   for (la, lo), b in zip(pts, [b for lot in lots for b in lot])],
        "attribution": [SOURCES["open-meteo"]["attribution"]],
    }
    cache.set(key, res, 600)
    store.set_many({key: res}, MANY_KEEP)
    share(response, 600)
    return res


@app.get("/v1/marine")
async def marine_forecast(response: Response, lat: float = Query(ge=-90, le=90), lon: float = Query(ge=-180, le=180),
                          days: int = Query(8, ge=1, le=8)):
    """Ondas por instituto e temperatura da água; no interior responde available=false."""
    try:
        res = await marine.forecast(lat, lon, days)
    except BudgetExceeded as e:
        raise HTTPException(503, str(e))
    except Exception as e:
        raise HTTPException(502, f"provedor do mar indisponível: {type(e).__name__}")
    share(response, 1800)
    return res


@app.get("/v1/map")
def world_map(response: Response):
    """Hoje em cada ponto monitorado (agora, máxima, mínima, chuva), combinado, para o mapa mundial.

    Vem do banco (coleta diária), sem chamar provedores; cache de 15 minutos.
    """
    import psycopg

    from .mapdata import SQL, build

    hit = cache.get("map:today")
    if hit is not None:
        share(response, 600)
        return hit
    try:
        with psycopg.connect(settings.database_url, connect_timeout=3, prepare_threshold=None) as db:
            rows = db.execute(SQL).fetchall()
    except psycopg.Error:
        return {"points": [], "runs": {}, "reason": "banco indisponível"}
    res = {**build(rows), "updated": "diária"}
    cache.set("map:today", res, 900)
    if res["points"]:
        share(response, 600)
    return res


@app.get("/v1/alerts")
async def alerts(lat: float = Query(ge=-90, le=90), lon: float = Query(ge=-180, le=180)):
    try:
        return {"alerts": await nws.active(lat, lon), "coverage": ["US"]}
    except Exception as e:
        raise HTTPException(502, f"provedor de alertas indisponível: {e}")
