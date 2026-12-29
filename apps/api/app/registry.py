"""Catálogo de modelos e fontes.

`group` define o grupo de independência: modelos do mesmo grupo partem da mesma
análise inicial (ou são o mesmo modelo redistribuído) e contam como UMA opinião
no motor de consenso. Ex.: ECMWF IFS e AIFS Single são inicializados pela mesma
análise IFS; GFS pela Open-Meteo e GFS pela NOAA são o mesmo modelo.
"""
from dataclasses import dataclass, field


@dataclass(frozen=True)
class ModelInfo:
    id: str               # id do modelo no provedor (Open-Meteo)
    institute: str
    name: str
    group: str            # grupo de independência
    resolution: str
    meta_path: str        # caminho dos metadados de execução no Open-Meteo
    horizon_days: int
    kind: str = "physics"  # physics | ai
    regions: tuple[str, ...] = field(default=("global",))


MODELS: dict[str, ModelInfo] = {m.id: m for m in [
    ModelInfo("ecmwf_ifs025", "ECMWF", "IFS HRES", "ecmwf", "0.25° (~25 km)", "ecmwf_ifs025", 15),
    ModelInfo("ecmwf_aifs025_single", "ECMWF", "AIFS Single", "ecmwf", "0.25° (~25 km)", "ecmwf_aifs025_single", 15, kind="ai"),
    ModelInfo("gfs_seamless", "NOAA", "GFS + HRRR", "noaa", "0.25° · 3 km (EUA)", "ncep_gfs025", 16, regions=("global", "us")),
    ModelInfo("icon_seamless", "DWD", "ICON global/EU/D2", "dwd", "13 · 7 · 2 km", "dwd_icon", 7, regions=("global", "eu")),
    ModelInfo("meteofrance_seamless", "Météo-France", "ARPEGE + AROME", "meteofrance", "0.25° · 1.3 km", "meteofrance_arpege_world025", 4, regions=("global", "fr")),
    ModelInfo("jma_seamless", "JMA", "GSM + MSM", "jma", "0.5° · 5 km", "jma_gsm", 11, regions=("global", "jp")),
    ModelInfo("gem_seamless", "ECCC", "GEM global/regional", "eccc", "15 · 10 · 2.5 km", "cmc_gem_gdps_15km", 10, regions=("global", "ca")),
    ModelInfo("ukmo_seamless", "UK Met Office", "UM global + UKV", "ukmo", "10 · 2 km", "ukmo_global_deterministic_10km", 7, regions=("global", "uk")),
]}

DEFAULT_MODELS = list(MODELS)

# Política de elegibilidade: só integrar diretamente o que a licença permite.
SOURCES = {
    "open-meteo": {
        "license": "CC BY 4.0 (dados); API gratuita só para uso não comercial, <10.000 chamadas/dia",
        "commercial": "plano pago ou auto-hospedagem (código AGPLv3)",
        "attribution": "Weather data by Open-Meteo.com",
    },
    "ecmwf-open-data": {
        "license": "CC BY 4.0 + ECMWF Terms of Use",
        "commercial": "permitido com atribuição",
        "attribution": "© ECMWF, CC BY 4.0",
    },
    "nws-api": {
        "license": "Domínio público (governo dos EUA)",
        "commercial": "permitido; exige User-Agent identificável",
        "attribution": "NOAA/National Weather Service",
    },
    "windy-webcams": {
        "license": "Termos Windy; chave no cabeçalho x-windy-api-key; URLs de imagem expiram em 10 min no plano gratuito; cada imagem liga à página ou ao player do Windy",
        "commercial": "plano profissional",
        "attribution": "Webcams provided by windy.com (link obrigatório)",
    },
    "inmet": {
        "license": "Dado público do governo federal (INMET); previsão por município via apiprevmet3, sem chave",
        "commercial": "permitido com citação da fonte",
        "attribution": "Previsão: Instituto Nacional de Meteorologia (INMET)",
    },
    "youtube": {
        "license": "Termos da API do YouTube; player oficial incorporado (youtube-nocookie.com); dados da API em cache por no máximo 6 h",
        "commercial": "permitido conforme os termos da API do YouTube",
        "attribution": "Transmissões ao vivo do YouTube, de canais independentes",
    },
    "geonames": {
        "license": "CC BY 4.0; base cities1000 embutida em app/data/cities.tsv (nome da cidade mais próxima da posição de GPS)",
        "commercial": "permitido com atribuição",
        "attribution": "Cidades: GeoNames (CC BY 4.0)",
    },
}
