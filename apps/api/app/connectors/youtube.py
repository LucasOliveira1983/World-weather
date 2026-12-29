"""Câmeras ao vivo no YouTube (YouTube Data API v3).

Muitas cidades têm transmissões 24 h de câmeras (praias, avenidas, aeroportos) feitas por canais
independentes. O site incorpora o player oficial (youtube-nocookie.com), como o YouTube permite.

Custo: cada busca gasta 100 unidades da cota gratuita (10.000/dia) e a checagem dos vídeos, 1.
Por isso o resultado fica 6 h em cache por cidade e há um teto diário de buscas.

Curadoria automática, porque a busca traz muita coisa que não é câmera da cidade:
- o título tem que ter o nome da cidade (a descrição não basta: muitas listam várias cidades);
- tem que parecer câmera (câmera, webcam, live cam, ao vivo, 24h…);
- fica de fora o que parece noticiário, missa/culto, jogo, podcast, rádio etc.;
- só transmissões ao vivo agora e que permitem ser incorporadas.
"""
from __future__ import annotations

import re
import unicodedata

import httpx

from ..cache import cache
from ..settings import settings

SEARCHES_PER_DAY = 90  # 90 × 101 unidades ≈ 9.100, abaixo das 10.000 diárias


def fold(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")


CAM = re.compile(r"c[aâ]mera|\bcam\b|webcam|live ?cam|ao vivo|\b24 ?h|24 horas|\blive\b|en vivo|en direct|in diretta", re.I)
NOT_CAM = re.compile(
    r"missa|culto|igreja|louvor|ora[cç][aã]o|ter[cç]o|not[ií]cia|jornal|\bnews\b|telejornal|podcast|futebol|\bjogo\b|"
    r"gameplay|minecraft|roblox|free ?fire|r[aá]dio|\bshow\b|entrevista|debate|pol[ií]tic|novela|filme|\bdj\b|karaok|"
    r"loteria|leil[aã]o|venda|promo|"
    # vistos em 28/12: programas esportivos, relógios "horário de Brasília", jogos, transmissões pessoais (IRL)
    r"\?|\bespn\b|bate-?bola|gabigol|mercado da bola|contrata|refor[cç]o|uber|\birl\b|festival|roleplay|\brp\b|\bgta\b|"
    r"rel[oó]gio|hora certa|hor[aá]rio de|hora atual|milagre|b[eê]n[cç][aã]o|pastor|\bpr\.|padre|bispo|ap[oó]stolo|"
    # "Fulano está ao vivo!" é o título automático de transmissões pessoais, não de câmeras
    r"est[aá] ao vivo", re.I)

# Para escolher a melhor câmera da cidade: pistas fortes de câmera e de paisagem.
STRONG = re.compile(r"c[aâ]mera|webcam|\bcam\b|live ?cam|24 ?h|24 horas", re.I)
SCENE = re.compile(r"praia|orla|porto|beach|avenida|centro|skyline|vista|copacabana|baía|baia|lagoa|ponte|aeroporto|mar\b", re.I)


def score(c: dict) -> tuple:
    t = c["title"]
    return (2 * bool(STRONG.search(t)) + bool(SCENE.search(t)), min(c.get("viewers") or 0, 200))

# Nomes que contêm o da cidade mas falam de outra coisa (Santos Dumont é aeroporto do Rio).
FALSE_FRIENDS = {"santos": ("santos dumont", "todos os santos"), "vitoria": ("vitoria da conquista",),
                 "sao paulo": ("sao paulo fc", "sao paulo x", "x sao paulo")}


def keep(title: str, description: str, city: str) -> bool:
    """A transmissão parece uma câmera desta cidade?"""
    t = fold(title)
    if not re.search(rf"(^|[^a-z0-9]){re.escape(fold(city))}($|[^a-z0-9])", t):
        return False
    if NOT_CAM.search(title):
        return False
    if any(f in t for f in FALSE_FRIENDS.get(fold(city), ())):
        return False
    # "Trem ao vivo em Barra Mansa - Rio de Janeiro": o lugar é outro; a cidade aparece só como estado.
    m = re.search(rf"\bem\s+(.+?)\s*[-–—|,]\s*{re.escape(fold(city))}", t)
    if m and fold(city) not in m.group(1):
        return False
    return bool(CAM.search(title) or CAM.search(description or ""))


def parse(search: dict, videos: dict, city: str) -> list[dict]:
    """Junta a busca com a checagem dos vídeos e aplica a curadoria."""
    info = {v["id"]: v for v in videos.get("items", [])}
    out = []
    for it in search.get("items", []):
        vid = (it.get("id") or {}).get("videoId")
        sn = it.get("snippet") or {}
        v = info.get(vid)
        if not vid or not v:
            continue
        vs, st, live = v.get("snippet") or {}, v.get("status") or {}, v.get("liveStreamingDetails") or {}
        if vs.get("liveBroadcastContent") != "live" or st.get("embeddable") is False or st.get("privacyStatus") not in (None, "public"):
            continue
        title = vs.get("title") or sn.get("title") or ""
        if not keep(title, vs.get("description") or sn.get("description") or "", city):
            continue
        th = (vs.get("thumbnails") or sn.get("thumbnails") or {})
        thumb = (th.get("medium") or th.get("high") or th.get("default") or {}).get("url")
        viewers = live.get("concurrentViewers")
        out.append({
            "id": vid, "title": title, "channel": vs.get("channelTitle") or sn.get("channelTitle"),
            "thumbnail": thumb, "viewers": int(viewers) if viewers else None,
            "url": f"https://www.youtube.com/watch?v={vid}",
            "embed": f"https://www.youtube-nocookie.com/embed/{vid}?autoplay=1&mute=1&rel=0&modestbranding=1",
            "kind": "live",
        })
    # Uma câmera por cidade (a que mais parece câmera; empate: mais gente assistindo)
    out.sort(key=score, reverse=True)
    return out[:1]


class YouTubeLive:
    name = "youtube"

    def __init__(self, client: httpx.AsyncClient | None = None):
        self.client = client or httpx.AsyncClient(timeout=10)

    @property
    def configured(self) -> bool:
        return bool(settings.youtube_api_key)

    async def live_cams(self, city: str, country: str | None = None, lang: str = "pt") -> list[dict]:
        key = f"yt1:{fold(city)}:{country or ''}"
        hit = cache.get(key)
        if hit is not None:
            return hit
        cache.spend(self.name, budget=SEARCHES_PER_DAY)
        words = "câmera|webcam|\"ao vivo\"|\"live cam\"" if lang == "pt" else "webcam|\"live cam\"|camera|\"ao vivo\""
        params = {"part": "snippet", "type": "video", "eventType": "live", "maxResults": 25, "safeSearch": "moderate",
                  "q": f"\"{city}\" {words}", "relevanceLanguage": lang, "key": settings.youtube_api_key}
        if country:
            params["regionCode"] = country.upper()
        r = await self.client.get(f"{settings.youtube_url}/search", params=params)
        r.raise_for_status()
        search = r.json()
        ids = [it["id"]["videoId"] for it in search.get("items", []) if (it.get("id") or {}).get("videoId")]
        videos = {"items": []}
        if ids:
            r = await self.client.get(f"{settings.youtube_url}/videos", params={
                "part": "snippet,status,liveStreamingDetails", "id": ",".join(ids), "key": settings.youtube_api_key})
            r.raise_for_status()
            videos = r.json()
        cams = parse(search, videos, city)
        cache.set(key, cams, 6 * 3600)  # 1 por cidade
        return cams
