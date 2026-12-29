"""Principais capitais do mundo, para as câmeras ao vivo.

Cada uma tem o nome em português (o que o site mostra), o nome em inglês (o que se usa na busca do
YouTube, porque a maioria das transmissões é titulada em inglês) e apelidos: o nome local e outras
grafias que aparecem nos títulos. `avoid` lista o que contém o nome mas é outro lugar ou outra coisa
(Paris, Texas; Panama City Beach, na Flórida). `q` troca a busca quando o nome sozinho é ambíguo.
A Cidade do Cabo entra como capital legislativa da África do Sul.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from math import asin, cos, radians, sin, sqrt

REGIONS = ("americas", "europe", "asia", "africa_me")


@dataclass(frozen=True)
class Capital:
    id: str
    pt: str
    en: str
    cc: str
    lat: float
    lon: float
    region: str
    aliases: tuple[str, ...] = ()
    avoid: tuple[str, ...] = ()
    q: str | None = None
    search_pt: bool = False  # transmissões tituladas em português (Brasil, Portugal, África lusófona)
    strict: bool = False     # busca tomada por noticiário: só aceita título com "câmera/webcam/cam/24h"
    names: tuple[str, ...] = field(init=False)

    def __post_init__(self):
        seen: list[str] = []
        for n in (self.pt, self.en, *self.aliases):
            if n and n not in seen:
                seen.append(n)
        object.__setattr__(self, "names", tuple(seen))

    @property
    def key(self) -> str:
        return f"cap:{self.id}"

    @property
    def query_name(self) -> str:
        return self.pt if self.search_pt else self.en


C = Capital
CAPITALS: tuple[Capital, ...] = (
    # Américas
    C("brasilia", "Brasília", "Brasilia", "BR", -15.794, -47.882, "americas", search_pt=True),
    C("buenos-aires", "Buenos Aires", "Buenos Aires", "AR", -34.608, -58.437, "americas", (),
      ("mar del", "mar de las pampas", "pinamar", "gesell", "costa atl", "partido de la costa", "san bernardo", "bariloche", "rosario",
       "playa", "provincia", "patagonia")),
    C("santiago", "Santiago", "Santiago", "CL", -33.457, -70.648, "americas", ("Santiago de Chile",),
      ("compostela", "bernabeu", "del estero", "de cuba", "de los caballeros", "de queretaro", "dominican"),
      q='"Santiago" Chile'),
    C("lima", "Lima", "Lima", "PE", -12.046, -77.043, "americas", (), ("ohio",)),
    C("bogota", "Bogotá", "Bogota", "CO", 4.610, -74.082, "americas"),
    C("montevideo", "Montevidéu", "Montevideo", "UY", -34.901, -56.164, "americas"),
    C("asuncion", "Assunção", "Asuncion", "PY", -25.286, -57.647, "americas", ("Asunción",)),
    C("la-paz", "La Paz", "La Paz", "BO", -16.500, -68.150, "americas", (), ("baja", "bcs", "mexico", "méxico", "entre rios", "honduras"),
      q='"La Paz" Bolivia'),
    C("quito", "Quito", "Quito", "EC", -0.229, -78.525, "americas"),
    C("caracas", "Caracas", "Caracas", "VE", 10.488, -66.879, "americas"),
    C("mexico-city", "Cidade do México", "Mexico City", "MX", 19.428, -99.128, "americas",
      ("Ciudad de México", "Ciudad de Mexico", "CDMX")),
    C("washington", "Washington", "Washington", "US", 38.895, -77.036, "americas", ("Washington DC", "Washington D.C."),
      ("washington state", "mount washington", "mt washington", "mt. washington", "lake washington", "washington square",
       "port washington", "fort washington", "washington, pa", "washington pa", "seattle", "spokane", "tacoma"),
      q='"Washington DC"'),
    C("ottawa", "Ottawa", "Ottawa", "CA", 45.411, -75.698, "americas", (), ("kansas", "illinois")),
    C("havana", "Havana", "Havana", "CU", 23.133, -82.383, "americas", ("La Habana", "Habana"), ("little havana", "miami", "florida", "tel aviv", "baltics"), strict=True),
    C("panama-city", "Cidade do Panamá", "Panama City", "PA", 8.994, -79.519, "americas", ("Ciudad de Panamá", "Ciudad de Panama"),
      ("beach", "florida", "fl ", ", fl", "pcb")),
    # Europa
    C("london", "Londres", "London", "GB", 51.509, -0.126, "europe", (), ("new london", "ontario", "london, ky", "london ky")),
    C("paris", "Paris", "Paris", "FR", 48.853, 2.349, "europe", (), ("hilton", "saint-germain", "saint germain", "psg", "texas", "paris, tx", "tennessee")),
    C("madrid", "Madri", "Madrid", "ES", 40.417, -3.704, "europe", (), ("real madrid", "atletico", "atlético")),
    C("lisbon", "Lisboa", "Lisbon", "PT", 38.717, -9.133, "europe", (), (), search_pt=True),
    C("rome", "Roma", "Rome", "IT", 41.892, 12.511, "europe", (), ("as roma", "roma x", "roma vs", "georgia", "rome, ga", "rome ny", "rome, ny", "texas")),
    C("berlin", "Berlim", "Berlin", "DE", 52.524, 13.411, "europe", (), ("union berlin", "hertha", "new hampshire", "berlin, nh", "wisconsin")),
    C("amsterdam", "Amsterdã", "Amsterdam", "NL", 52.374, 4.890, "europe", ("Amsterdão",), ("new amsterdam", "ijmuiden", "zandvoort")),
    C("brussels", "Bruxelas", "Brussels", "BE", 50.850, 4.349, "europe", ("Bruxelles", "Brussel")),
    C("vienna", "Viena", "Vienna", "AT", 48.208, 16.372, "europe", ("Wien",), ("virginia", "vienna, va", "vienna va")),
    C("prague", "Praga", "Prague", "CZ", 50.088, 14.421, "europe", ("Praha",)),
    C("warsaw", "Varsóvia", "Warsaw", "PL", 52.230, 21.012, "europe", ("Warszawa",)),
    C("athens", "Atenas", "Athens", "GR", 37.984, 23.728, "europe", ("Athina", "Αθήνα"),
      ("georgia", "athens, ga", "athens ga", "ohio", "athens, oh", "tennessee", "alabama", "texas", "hudson", "new york")),
    C("dublin", "Dublin", "Dublin", "IE", 53.344, -6.267, "europe", (), ("ohio", "california", "dublin, ca", "dublin, ga", "georgia")),
    C("stockholm", "Estocolmo", "Stockholm", "SE", 59.333, 18.065, "europe"),
    C("oslo", "Oslo", "Oslo", "NO", 59.913, 10.739, "europe"),
    C("copenhagen", "Copenhague", "Copenhagen", "DK", 55.676, 12.566, "europe", ("København", "Kobenhavn")),
    C("helsinki", "Helsinque", "Helsinki", "FI", 60.169, 24.935, "europe"),
    C("bern", "Berna", "Bern", "CH", 46.948, 7.447, "europe", ("Berne",)),
    C("budapest", "Budapeste", "Budapest", "HU", 47.498, 19.040, "europe"),
    C("moscow", "Moscou", "Moscow", "RU", 55.752, 37.616, "europe", ("Москва", "Moskva"), ("idaho", "petersburg", "санкт", "петербург")),
    C("kyiv", "Kiev", "Kyiv", "UA", 50.454, 30.524, "europe", ("Kiev", "Київ", "Киев"),
      ("kharkiv", "donetsk", "odesa", "odessa", "sumy", "zaporizhzhia", "kramatorsk", "sloviansk", "russia")),
    C("reykjavik", "Reykjavík", "Reykjavik", "IS", 64.135, -21.895, "europe"),
    # Ásia e Oceania
    C("tokyo", "Tóquio", "Tokyo", "JP", 35.690, 139.692, "asia", ("東京", "Shibuya", "Shinjuku", "渋谷", "新宿")),
    C("seoul", "Seul", "Seoul", "KR", 37.566, 126.978, "asia", ("서울",)),
    C("beijing", "Pequim", "Beijing", "CN", 39.907, 116.397, "asia", ("北京", "Peking")),
    C("taipei", "Taipé", "Taipei", "TW", 25.048, 121.532, "asia", ("台北",)),
    C("new-delhi", "Nova Délhi", "New Delhi", "IN", 28.614, 77.209, "asia", ("Delhi",), q='"Delhi"'),
    C("bangkok", "Bangkok", "Bangkok", "TH", 13.754, 100.501, "asia", ("Banguecoque", "กรุงเทพ")),
    C("singapore", "Singapura", "Singapore", "SG", 1.290, 103.850, "asia"),
    C("jakarta", "Jacarta", "Jakarta", "ID", -6.214, 106.845, "asia", (), ("bali", "surabaya", "bandung")),
    C("manila", "Manila", "Manila", "PH", 14.604, 120.982, "asia", (), ("manila bay", "manila, ar")),
    C("kuala-lumpur", "Kuala Lumpur", "Kuala Lumpur", "MY", 3.141, 101.687, "asia", ("KL",)),
    C("hanoi", "Hanói", "Hanoi", "VN", 21.025, 105.841, "asia", ("Ha Noi", "Hà Nội")),
    C("canberra", "Camberra", "Canberra", "AU", -35.283, 149.128, "asia"),
    C("wellington", "Wellington", "Wellington", "NZ", -41.287, 174.776, "asia", (), ("florida", "wellington, fl", "wellington fl", "duke", "boots")),
    # África e Oriente Médio
    C("cairo", "Cairo", "Cairo", "EG", 30.063, 31.249, "africa_me", ("القاهرة",), ("illinois", "georgia")),
    C("cape-town", "Cidade do Cabo", "Cape Town", "ZA", -33.926, 18.423, "africa_me", ("Kaapstad",)),
    C("nairobi", "Nairóbi", "Nairobi", "KE", -1.283, 36.817, "africa_me"),
    C("luanda", "Luanda", "Luanda", "AO", -8.837, 13.234, "africa_me", (), (), search_pt=True),
    C("maputo", "Maputo", "Maputo", "MZ", -25.966, 32.583, "africa_me", (), (), search_pt=True),
    C("rabat", "Rabat", "Rabat", "MA", 34.013, -6.833, "africa_me", ("الرباط",), ("malta",)),
    C("dakar", "Dakar", "Dakar", "SN", 14.693, -17.447, "africa_me", (), ("rally", "rali")),
    C("riyadh", "Riad", "Riyadh", "SA", 24.688, 46.722, "africa_me", ("Riyad", "الرياض")),
    C("abu-dhabi", "Abu Dhabi", "Abu Dhabi", "AE", 24.467, 54.367, "africa_me", ("أبوظبي",), ("grand prix", "f1", "formula")),
    C("doha", "Doha", "Doha", "QA", 25.286, 51.533, "africa_me", ("الدوحة",)),
    C("ankara", "Ancara", "Ankara", "TR", 39.920, 32.854, "africa_me"),
)
del C

BY_ID = {c.id: c for c in CAPITALS}


def _km(a_lat: float, a_lon: float, b_lat: float, b_lon: float) -> float:
    p1, p2 = radians(a_lat), radians(b_lat)
    dp, dl = p2 - p1, radians(b_lon - a_lon)
    return 2 * 6371 * asin(sqrt(sin(dp / 2) ** 2 + cos(p1) * cos(p2) * sin(dl / 2) ** 2))


def find_capital(city: str | None, country: str | None, lat: float | None = None, lon: float | None = None,
                 fold=lambda s: s.lower()) -> Capital | None:
    """A cidade pedida é uma destas capitais? Pelo nome (em qualquer grafia) e país.

    Só pela distância (até 25 km do centro) quando não veio nome: uma cidade vizinha com nome próprio
    (Taguatinga, perto de Brasília) não deve ganhar a câmera da capital como se fosse dela.
    """
    cc = (country or "").upper()
    if city:
        f = fold(city)
        for c in CAPITALS:
            if (not cc or c.cc == cc) and any(fold(n) == f for n in c.names):
                return c
    if not city and lat is not None and lon is not None:
        best = min(CAPITALS, key=lambda c: _km(lat, lon, c.lat, c.lon))
        if _km(lat, lon, best.lat, best.lon) <= 25 and (not cc or best.cc == cc):
            return best
    return None
