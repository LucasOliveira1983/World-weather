"""Previsão oficial do INMET (Instituto Nacional de Meteorologia) para municípios do Brasil.

Fonte: apiprevmet3.inmet.gov.br/previsao/{código IBGE}, aberta e sem chave. Traz 5 dias: hoje e amanhã
divididos em manhã, tarde e noite; depois um resumo por dia. Cada dia: máxima, mínima, umidade, vento
e um resumo em português. O código IBGE do município vem da API de localidades do IBGE.

O INMET só dá máxima e mínima do dia (sem curva hora a hora), então entra nos resumos diários,
não no gráfico. Dados medidos das estações automáticas agora exigem token (pedido ao INMET).
"""
from __future__ import annotations

import unicodedata
from datetime import datetime

import httpx

from ..cache import cache
from ..settings import settings



def fold(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", (s or "").lower().strip()) if unicodedata.category(c) != "Mn")


UF = {fold(k): v for k, v in {
    "Acre": "AC", "Alagoas": "AL", "Amapá": "AP", "Amazonas": "AM", "Bahia": "BA", "Ceará": "CE", "Distrito Federal": "DF",
    "Federal District": "DF", "Espírito Santo": "ES", "Goiás": "GO", "Maranhão": "MA", "Mato Grosso": "MT",
    "Mato Grosso do Sul": "MS", "Minas Gerais": "MG", "Pará": "PA", "Paraíba": "PB", "Paraná": "PR", "Pernambuco": "PE",
    "Piauí": "PI", "Rio de Janeiro": "RJ", "Rio Grande do Norte": "RN", "Rio Grande do Sul": "RS", "Rondônia": "RO",
    "Roraima": "RR", "Santa Catarina": "SC", "São Paulo": "SP", "Sergipe": "SE", "Tocantins": "TO"}.items()}
UF.update({v.lower(): v for v in set(UF.values())})


def uf_of(admin1: str | None) -> str | None:
    return UF.get(fold(admin1 or ""))


def parse_forecast(raw: dict, code: str) -> list[dict]:
    """Normaliza a resposta do INMET em dias: data ISO, máx., mín., resumo, períodos, umidade, vento."""
    days = []
    for d, v in (raw.get(str(code)) or {}).items():
        try:
            iso = datetime.strptime(d, "%d/%m/%Y").date().isoformat()
        except ValueError:
            continue
        parts = [(p, v[p]) for p in ("manha", "tarde", "noite") if isinstance(v.get(p), dict)]
        rows = [x for _, x in parts] or [v]
        num = lambda k, f: f([r[k] for r in rows if isinstance(r.get(k), (int, float))], default=None)  # noqa: E731
        main = (v.get("tarde") or v.get("manha") or v) if parts else v
        days.append({
            "date": iso, "tmax": num("temp_max", max), "tmin": num("temp_min", min),
            "summary": main.get("resumo"),
            "periods": [{"period": p, "summary": x.get("resumo")} for p, x in parts] or None,
            "humidity": [num("umidade_min", min), num("umidade_max", max)],
            "wind": " ".join(filter(None, [main.get("int_vento"), main.get("dir_vento")])) or None,
        })
    return sorted(days, key=lambda x: x["date"])


class INMET:
    name = "inmet"

    def __init__(self, client: httpx.AsyncClient | None = None):
        self.client = client or httpx.AsyncClient(timeout=10, headers={"User-Agent": "WorldWeather/1.0 (+https://www.worldweather.com.br)"})

    async def municipality(self, name: str, uf: str) -> dict | None:
        key = f"ibge:{uf}"
        towns = cache.get(key)
        if towns is None:
            r = await self.client.get(f"{settings.ibge_url}/estados/{uf}/municipios")
            r.raise_for_status()
            towns = [{"code": str(t["id"]), "name": t["nome"]} for t in r.json()]
            cache.set(key, towns, 30 * 86400)
        f = fold(name)
        return next((t for t in towns if fold(t["name"]) == f), None)

    async def forecast(self, name: str, admin1: str | None) -> dict | None:
        uf = uf_of(admin1)
        if not uf:
            return None
        town = await self.municipality(name, uf)
        if not town:
            return None
        key = f"inmet:{town['code']}"
        hit = cache.get(key)
        if hit is not None:
            return hit
        r = await self.client.get(f"{settings.inmet_url}/previsao/{town['code']}")
        r.raise_for_status()
        res = {"code": town["code"], "municipality": town["name"], "uf": uf, "days": parse_forecast(r.json(), town["code"])}
        cache.set(key, res, 3600)
        return res
