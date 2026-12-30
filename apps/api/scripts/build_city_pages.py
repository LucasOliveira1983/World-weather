"""Gera apps/web/lib/cities.json (as cidades que ganham página própria de previsão) e apps/web/lib/places.json
(nomes de países em cinco idiomas e dos estados do Brasil em chinês).

Fonte: as cidades brasileiras do mapa (app/data/cidades_br.json), as capitais das câmeras (app/capitals.py) e os
nomes em inglês, espanhol, francês e chinês (app/data/nomes.json). Endereço de cada página em português:
/previsao/<slug>, por exemplo santos-sp ou londres-reino-unido; nos outros idiomas o site monta o slug com o nome
traduzido (/en/forecast/london-united-kingdom).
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
def slugify(s: str) -> str:
    s = "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def main() -> None:
    br = json.loads((ROOT / "app" / "data" / "cidades_br.json").read_text(encoding="utf-8"))
    names = json.loads((ROOT / "app" / "data" / "nomes.json").read_text(encoding="utf-8"))
    out = []
    for c in br["cities"]:
        uf = UF[c["name"]]
        out.append({"slug": f"{slugify(c['name'])}-{uf.lower()}", "name": c["name"], **names["brasil"][c["name"]],
                    "uf": uf, "admin1": STATES[uf], "cc": "BR", "lat": c["lat"], "lon": c["lon"],
                    "capital": c["reason"] == "capital", "region": "brasil"})
    for cap in CAPITALS:
        if cap.cc == "BR":
            next(o for o in out if o["name"] == cap.pt)["capital_id"] = cap.id
            continue
        country = names["paises"][cap.cc][0]
        slug = slugify(cap.pt) if slugify(cap.pt) == slugify(country) else f"{slugify(cap.pt)}-{slugify(country)}"
        out.append({"slug": slug, "name": cap.pt, **names["capitais"][cap.id], "uf": None, "admin1": None, "cc": cap.cc,
                    "lat": cap.lat, "lon": cap.lon, "capital": True, "region": cap.region, "capital_id": cap.id})
    for key in ("slug", "gid"):
        vals = [o[key] for o in out]
        assert len(vals) == len(set(vals)), f"{key} repetido"
    lib = ROOT.parent / "web" / "lib"
    save = lambda f, d: (lib / f).write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")  # noqa: E731
    save("cities.json", out)
    save("places.json", {"countries": names["paises"], "states_zh": names["estados_zh"]})
    print(len(out), "cidades e", len(names["paises"]), "países →", lib)


if __name__ == "__main__":
    main()
