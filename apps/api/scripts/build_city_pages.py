"""Gera apps/web/lib/cities.json: as cidades que ganham página própria de previsão (SEO).

Fonte: as cidades brasileiras do mapa (app/data/cidades_br.json) e as capitais das câmeras
(app/capitals.py). Endereço de cada página: /previsao/<slug>, por exemplo santos-sp ou londres-reino-unido.
Rodar de novo quando uma das listas mudar:  python scripts/build_city_pages.py
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from app.capitals import CAPITALS  # noqa: E402

UF = {
    "Rio Branco": "AC", "Cruzeiro do Sul": "AC", "Maceió": "AL", "Arapiraca": "AL", "Macapá": "AP", "Oiapoque": "AP",
    "Manaus": "AM", "Parintins": "AM", "Tabatinga": "AM", "São Gabriel da Cachoeira": "AM", "Tefé": "AM",
    "Salvador": "BA", "Feira de Santana": "BA", "Vitória da Conquista": "BA", "Ilhéus": "BA", "Barreiras": "BA",
    "Porto Seguro": "BA", "Fortaleza": "CE", "Juazeiro do Norte": "CE", "Sobral": "CE", "Brasília": "DF",
    "Vitória": "ES", "Linhares": "ES", "Cachoeiro de Itapemirim": "ES", "Goiânia": "GO", "Anápolis": "GO",
    "Rio Verde": "GO", "Caldas Novas": "GO", "São Luís": "MA", "Imperatriz": "MA", "Caxias": "MA", "Balsas": "MA",
    "Cuiabá": "MT", "Rondonópolis": "MT", "Sinop": "MT", "Cáceres": "MT", "Barra do Garças": "MT",
    "Campo Grande": "MS", "Dourados": "MS", "Corumbá": "MS", "Três Lagoas": "MS", "Belo Horizonte": "MG",
    "Uberlândia": "MG", "Juiz de Fora": "MG", "Montes Claros": "MG", "Governador Valadares": "MG", "Uberaba": "MG",
    "Poços de Caldas": "MG", "Teófilo Otoni": "MG", "Divinópolis": "MG", "Belém": "PA", "Santarém": "PA",
    "Marabá": "PA", "Altamira": "PA", "João Pessoa": "PB", "Campina Grande": "PB", "Patos": "PB", "Curitiba": "PR",
    "Londrina": "PR", "Maringá": "PR", "Cascavel": "PR", "Foz do Iguaçu": "PR", "Ponta Grossa": "PR",
    "Guarapuava": "PR", "Recife": "PE", "Caruaru": "PE", "Petrolina": "PE", "Garanhuns": "PE",
    "Fernando de Noronha": "PE", "Teresina": "PI", "Parnaíba": "PI", "Floriano": "PI", "Picos": "PI",
    "Rio de Janeiro": "RJ", "Petrópolis": "RJ", "Campos dos Goytacazes": "RJ", "Volta Redonda": "RJ",
    "Cabo Frio": "RJ", "Angra dos Reis": "RJ", "Natal": "RN", "Mossoró": "RN", "Porto Alegre": "RS",
    "Caxias do Sul": "RS", "Pelotas": "RS", "Santa Maria": "RS", "Passo Fundo": "RS", "Uruguaiana": "RS",
    "Porto Velho": "RO", "Ji-Paraná": "RO", "Vilhena": "RO", "Boa Vista": "RR", "Florianópolis": "SC",
    "Joinville": "SC", "Blumenau": "SC", "Chapecó": "SC", "Criciúma": "SC", "Lages": "SC", "São Paulo": "SP",
    "Campinas": "SP", "Santos": "SP", "Guarujá": "SP", "São José dos Campos": "SP", "Ribeirão Preto": "SP",
    "Sorocaba": "SP", "São José do Rio Preto": "SP", "Bauru": "SP", "Presidente Prudente": "SP", "Ubatuba": "SP",
    "Araçatuba": "SP", "Franca": "SP", "Aracaju": "SE", "Palmas": "TO", "Araguaína": "TO", "Gurupi": "TO",
}
STATES = {
    "AC": "Acre", "AL": "Alagoas", "AP": "Amapá", "AM": "Amazonas", "BA": "Bahia", "CE": "Ceará",
    "DF": "Distrito Federal", "ES": "Espírito Santo", "GO": "Goiás", "MA": "Maranhão", "MT": "Mato Grosso",
    "MS": "Mato Grosso do Sul", "MG": "Minas Gerais", "PA": "Pará", "PB": "Paraíba", "PR": "Paraná",
    "PE": "Pernambuco", "PI": "Piauí", "RJ": "Rio de Janeiro", "RN": "Rio Grande do Norte",
    "RS": "Rio Grande do Sul", "RO": "Rondônia", "RR": "Roraima", "SC": "Santa Catarina", "SP": "São Paulo",
    "SE": "Sergipe", "TO": "Tocantins",
}
COUNTRY = {
    "AR": "Argentina", "CL": "Chile", "PE": "Peru", "CO": "Colômbia", "UY": "Uruguai", "PY": "Paraguai",
    "BO": "Bolívia", "EC": "Equador", "VE": "Venezuela", "MX": "México", "US": "Estados Unidos", "CA": "Canadá",
    "CU": "Cuba", "PA": "Panamá", "GB": "Reino Unido", "FR": "França", "ES": "Espanha", "PT": "Portugal",
    "IT": "Itália", "DE": "Alemanha", "NL": "Países Baixos", "BE": "Bélgica", "AT": "Áustria", "CZ": "Tchéquia",
    "PL": "Polônia", "GR": "Grécia", "IE": "Irlanda", "SE": "Suécia", "NO": "Noruega", "DK": "Dinamarca",
    "FI": "Finlândia", "CH": "Suíça", "HU": "Hungria", "RU": "Rússia", "UA": "Ucrânia", "IS": "Islândia",
    "JP": "Japão", "KR": "Coreia do Sul", "CN": "China", "TW": "Taiwan", "IN": "Índia", "TH": "Tailândia",
    "SG": "Singapura", "ID": "Indonésia", "PH": "Filipinas", "MY": "Malásia", "VN": "Vietnã", "AU": "Austrália",
    "NZ": "Nova Zelândia", "EG": "Egito", "ZA": "África do Sul", "KE": "Quênia", "AO": "Angola", "MZ": "Moçambique",
    "MA": "Marrocos", "SN": "Senegal", "SA": "Arábia Saudita", "AE": "Emirados Árabes Unidos", "QA": "Catar",
    "TR": "Turquia",
}


def slugify(s: str) -> str:
    s = "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def main() -> None:
    br = json.loads((ROOT / "app" / "data" / "cidades_br.json").read_text(encoding="utf-8"))
    out = []
    for c in br["cities"]:
        uf = UF[c["name"]]
        out.append({"slug": f"{slugify(c['name'])}-{uf.lower()}", "name": c["name"], "uf": uf, "admin1": STATES[uf],
                    "country": "Brasil", "cc": "BR", "lat": c["lat"], "lon": c["lon"], "tz": c["tz"],
                    "capital": c["reason"] == "capital", "region": "brasil"})
    for cap in CAPITALS:
        if cap.cc == "BR":
            next(o for o in out if o["name"] == cap.pt)["capital_id"] = cap.id
            continue
        country = COUNTRY[cap.cc]
        slug = slugify(cap.pt) if slugify(cap.pt) == slugify(country) else f"{slugify(cap.pt)}-{slugify(country)}"
        out.append({"slug": slug, "name": cap.pt, **({"name_en": cap.en} if cap.en != cap.pt else {}), "uf": None, "admin1": None, "country": country, "cc": cap.cc,
                    "lat": cap.lat, "lon": cap.lon, "tz": None, "capital": True, "region": cap.region, "capital_id": cap.id})
    slugs = [o["slug"] for o in out]
    assert len(slugs) == len(set(slugs)), "slug repetido"
    dest = ROOT.parent / "web" / "lib" / "cities.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(out), "cidades →", dest)


if __name__ == "__main__":
    main()
