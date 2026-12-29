"""Câmeras ao vivo no YouTube (YouTube Data API v3).

Muitas cidades têm transmissões 24 h de câmeras (praias, avenidas, praças, aeroportos) feitas por canais
independentes. O site incorpora o player oficial (youtube-nocookie.com), como o YouTube permite.

Custo: cada busca gasta 100 unidades da cota gratuita (10.000/dia); conferir até 50 vídeos gasta 1.
Por isso:
- o resultado bruto da busca fica guardado no banco (app/store.py), valendo para todas as instâncias;
- quando há câmera no ar, a busca vale por 7 dias e só se confere, de hora em hora, se ela continua
  ao vivo (1 unidade). Se caiu, busca de novo depois de 3 h; se nunca houve câmera, depois de 24 h;
- há um teto diário de buscas, contado no banco.
Como se guarda o resultado bruto, mudar o filtro não exige buscar de novo.

Curadoria automática, porque a busca traz muita coisa que não é câmera da cidade:
- o título tem que ter o nome da cidade em alguma grafia (Londres, London; Tóquio, Tokyo, 東京);
- tem que parecer câmera (câmera, webcam, live cam, ao vivo, 24h…);
- fica de fora o que parece noticiário, missa/culto, jogo, podcast, rádio, música, guerra etc.;
- só transmissões ao vivo agora e que permitem ser incorporadas.
"""
from __future__ import annotations

import asyncio
import re
import time
import unicodedata
from datetime import date, datetime
from zoneinfo import ZoneInfo

import httpx

from ..cache import BudgetExceeded
from ..capitals import CAPITALS, Capital, find_capital
from ..settings import settings
from ..store import store

SEARCHES_PER_DAY = 90      # 90 × 100 unidades = 9.000, abaixo das 10.000 diárias
CHECKS_PER_DAY = 600       # conferências (1 unidade cada, até 50 vídeos por vez)
FOUND_TTL = 7 * 86400      # há câmera no ar: a busca vale 7 dias
LOST_TTL = 3 * 3600        # havia câmera e caiu: busca de novo depois de 3 h
EMPTY_TTL = 86400          # nunca houve câmera: busca de novo depois de 24 h (capitais: 48 h)
CHECK_EVERY = 3600         # confere de hora em hora se a câmera continua ao vivo
CHECK_V = 2                # versão da conferência (2 = todas as candidatas)
KEEP_FOR = 8 * 86400       # quanto tempo o resultado fica guardado
NEW_SEARCHES_PER_CALL = 10 # na galeria das capitais, buscas novas por visita (o resto vem nas próximas)
PARALLEL = 3               # buscas ao mesmo tempo (o YouTube recusa rajadas com 429)
COOLDOWN = 600             # depois de uma recusa por cota/limite, 10 min sem chamar o YouTube
REFUSED = ("quotaExceeded", "rateLimitExceeded", "userRateLimitExceeded", "dailyLimitExceeded")


def _youtube_day() -> date:
    """A cota do YouTube vira à meia-noite do horário do Pacífico (5h em Brasília)."""
    return datetime.now(ZoneInfo("America/Los_Angeles")).date()


def fold(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")


CAM = re.compile(r"c[aâ]mera|\bcam\b|webcam|live ?cam|ao vivo|\b24 ?h|24/7|24 horas|\blive\b|en vivo|en direct|in diretta|"
                 r"livestream|ライブ|라이브|实时|直播|онлайн|veb-?kamera|kamera|canl[ıi] yay[ıi]n|"
                 r"earthcam|earthtv|skylinewebcams|webcamtaxi|ipcamlive|medview|camview", re.I)
NOT_CAM = re.compile(
    r"missa|culto|igreja|louvor|ora[cç][aã]o|ter[cç]o|not[ií]cia|jornal|\bnews\b|telejornal|podcast|futebol|\bjogo\b|"
    r"gameplay|minecraft|roblox|free ?fire|r[aá]dio|\bshow\b|entrevista|debate|pol[ií]tic|novela|filme|\bdj\b|karaok|"
    r"loteria|leil[aã]o|venda|promo|"
    # vistos em 28/12: programas esportivos, relógios "horário de Brasília", jogos, transmissões pessoais (IRL)
    r"\?|\bespn\b|bate-?bola|gabigol|mercado da bola|contrata|refor[cç]o|uber|\birl\b|festival|roleplay|\brp\b|\bgta\b|"
    r"rel[oó]gio|hora certa|hor[aá]rio de|hora atual|milagre|b[eê]n[cç][aã]o|pastor|\bpr\.|padre|bispo|ap[oó]stolo|"
    # "Fulano está ao vivo!" é o título automático de transmissões pessoais, não de câmeras
    r"est[aá] ao vivo|"
    # em inglês e outras línguas: notícias, culto, música, jogos, esportes, guerra
    r"breaking|noticias|nachrichten|\bmass\b|church|sermon|worship|prayer|\bpray|lo-?fi|\bmusic\b|m[uú]sica|\bsongs?\b|"
    r"\bbeats\b|playlist|concert|\bgame\b|gaming|\bmatch\b|football|soccer|\bnba\b|\bnfl\b|f[oó]rmula ?1|\bf1\b|"
    r"\bwar\b|guerra|\bmissile|m[ií]ssil|attack|ataque|airstrike|bombing|explos|protest|riot|election|elei[cç]|"
    r"tiktok|asmr|\bchat ?with\b|q ?& ?a|giveaway|crypto|bitcoin|forex|trading|stock market|"
    # vistos em 29/12 nas capitais: relógios em espanhol/inglês, igreja, música, guerra, desfiles, bichos, painéis de voos
    r"reloj|hora actual|qu[eé] hora|hora exacta|\bclock\b|current time|time ?zones?|what time|\buhr\b|countdown|"
    r"contagem regressiva|cuenta regresiva|iglesia|cristian|crist[aã]|\bmisa\b|adoraci[oó]n|rosario de|predica|sermón|"
    r"\bholy\b|\bpope\b|vatican|christ the king|sacred heart|deep house|house mix|\bmood\b|\bchill\b|jazz|lounge|bossa|"
    r"\bsalsa\b|cumbia|reggaeton|remix|\bvibes?\b|🎶|🎵|🎺|🎷|🎹|🎧|guitar|piano|lullaby|sleep music|\bsports?\b|deportes|"
    r"esportes|\bmma\b|\bufc\b|knockout|strikes?\b|military|militar|crisis|crise|aftermath|\btrump\b|conflict|conflito|"
    r"frontline|war room|reacts?\b|parade|desfile|turmfalke|falke|falcon|kestrel|\bnest\b|ninho|\bbirds?\b|v[oö]gel|eagle|"
    r"\bowls?\b|storch|stork|aquarium|aqu[aá]rio|\bzoo\b|[aá]llatkert|panda|wildlife|feeder|\bcats?\b|kitten|puppy|"
    r"departures|arrivals|flight info|flight tracker|ads-b|\bradar\b|walking|\bwalk\b|caminhada|caminando|explor(es|ing)|"
    r"travel stream|\bvlog|driving|dirigindo|bike ride|\bpov\b|cab ?view|webcams? tour|cams? tour|around the world|"
    r"worldwide|random cams|journey|\b\d{2,} (top )?live (web)?cams|cities across|\balerts?\b|middle east|flightradar|\bgraphic\b|watch live:|\bpresident|\bpresidente\b|embassy|embajada|embaixada|"
    r"\brall(y|ies)\b|surrender|summit|cumbre|speech|discurso|press conference|coletiva|live updates|correspondent|\bminist|"
    # "Programa - 28/12/2026": episódio de programa, não câmera (24/7 tem uma barra só e passa)
    r"\b\d{1,2}/\d{1,2}/\d{2,4}\b", re.I)

# Para escolher a melhor câmera da cidade: pistas fortes de câmera e de paisagem.
STRONG = re.compile(r"c[aâ]mera|webcam|\bcam\b|live ?cam|24 ?h|24/7|24 horas|kamera|earthcam|earthtv|medview|camview", re.I)
SCENE = re.compile(r"praia|orla|porto|beach|avenida|centro|skyline|vista|copacabana|baía|baia|lagoa|ponte|aeroporto|mar\b|"
                   r"square|street|crossing|harbou?r|port\b|river|bridge|tower|plaza|pra[cç]a|downtown|panorama|city ?view|"
                   r"scramble|piazza|platz|plein|avenue|boulevard|waterfront|bay\b", re.I)
# Andar com a câmera na mão (walking tour) mostra a cidade, mas uma câmera fixa é melhor para ver o tempo.
WALK = re.compile(r"\bwalk|walking|caminhada|passeio|\btour\b|\bdrive\b|driving|dirigindo|bike ride", re.I)


def score(c: dict) -> tuple:
    t = c["title"]
    return (2 * bool(STRONG.search(t)) + bool(SCENE.search(t)) - 2 * bool(WALK.search(t)), min(c.get("viewers") or 0, 200))

# Nomes que contêm o da cidade mas falam de outra coisa (Santos Dumont é aeroporto do Rio).
FALSE_FRIENDS = {"santos": ("santos dumont", "todos os santos"), "vitoria": ("vitoria da conquista",),
                 "sao paulo": ("sao paulo fc", "sao paulo x", "x sao paulo")}


def _names(names: str | list[str] | tuple[str, ...]) -> list[str]:
    return [names] if isinstance(names, str) else list(names)


def keep(title: str, description: str, names: str | list[str] | tuple[str, ...], avoid: tuple[str, ...] = (),
         strict: bool = False) -> bool:
    """A transmissão parece uma câmera desta cidade? `names`: as grafias aceitas no título.

    `strict`: exige "câmera/webcam/cam/24h" no próprio título (cidades em que a busca vem tomada por noticiário).
    """
    t = fold(title)
    hits = [fold(n) for n in _names(names) if re.search(rf"(^|[^a-z0-9]){re.escape(fold(n))}($|[^a-z0-9])", t)]
    if not hits:
        return False
    if NOT_CAM.search(title):
        return False
    if any(f in t for h in hits for f in FALSE_FRIENDS.get(h, ())) or any(fold(a) in t for a in avoid):
        return False
    # "Trem ao vivo em Barra Mansa - Rio de Janeiro": o lugar é outro; a cidade aparece só como estado.
    for h in hits:
        m = re.search(rf"\bem\s+(.+?)\s*[-–—|,]\s*{re.escape(h)}", t)
        if m and not any(x in m.group(1) for x in hits):
            return False
    if strict:
        return bool(STRONG.search(title))
    return bool(CAM.search(title) or CAM.search(description or ""))


def _strict(names) -> bool:
    """Capitais marcadas como `strict` (ver capitals.py), reconhecidas pelas grafias."""
    first = _names(names)[0] if names else ""
    return any(c.strict and first in c.names for c in CAPITALS)


def _title(it: dict, info: dict) -> tuple[str, str]:
    vid = (it.get("id") or {}).get("videoId")
    v, sn = info.get(vid) or {}, it.get("snippet") or {}
    vs = v.get("snippet") or {}
    return vs.get("title") or sn.get("title") or "", vs.get("description") or sn.get("description") or ""


def candidates(search: dict, videos: dict, names, avoid: tuple[str, ...] = ()) -> list[str]:
    """Ids dos vídeos que passam no filtro de título (ao vivo ou não): são os que vale conferir depois."""
    info = {v["id"]: v for v in videos.get("items", [])}
    out = []
    for it in search.get("items", []):
        vid = (it.get("id") or {}).get("videoId")
        title, desc = _title(it, info)
        if vid and keep(title, desc, names, avoid, _strict(names)):
            out.append(vid)
    return out


def parse(search: dict, videos: dict, names, avoid: tuple[str, ...] = (), limit: int | None = 1) -> list[dict]:
    """Junta a busca com a checagem dos vídeos e aplica a curadoria. Uma câmera por cidade, por padrão."""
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
        title, desc = _title(it, info)
        if not keep(title, desc, names, avoid, _strict(names)):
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
    # A que mais parece câmera fixa; empate: mais gente assistindo
    out.sort(key=score, reverse=True)
    return out if limit is None else out[:limit]


# Guardar só o que a curadoria usa (o resultado bruto inteiro passa de 50 KB por cidade).
def _slim_search(search: dict) -> dict:
    items = []
    for it in search.get("items", []):
        vid = (it.get("id") or {}).get("videoId")
        if not vid:
            continue
        sn = it.get("snippet") or {}
        th = (sn.get("thumbnails") or {}).get("medium")
        items.append({"id": {"videoId": vid}, "snippet": {
            "title": sn.get("title"), "description": (sn.get("description") or "")[:300],
            "channelTitle": sn.get("channelTitle"), "thumbnails": {"medium": th} if th else {}}})
    return {"items": items}


def _slim_videos(videos: dict) -> dict:
    items = []
    for v in videos.get("items", []):
        vs = v.get("snippet") or {}
        th = (vs.get("thumbnails") or {}).get("medium")
        items.append({
            "id": v.get("id"),
            "snippet": {"title": vs.get("title"), "description": (vs.get("description") or "")[:300],
                        "channelTitle": vs.get("channelTitle"), "liveBroadcastContent": vs.get("liveBroadcastContent"),
                        "thumbnails": {"medium": th} if th else {}},
            "status": {k: (v.get("status") or {}).get(k) for k in ("embeddable", "privacyStatus")},
            "liveStreamingDetails": {"concurrentViewers": (v.get("liveStreamingDetails") or {}).get("concurrentViewers")},
        })
    return {"items": items}


class ProviderError(RuntimeError):
    """Erro do YouTube sem a URL da chamada (ela contém a chave)."""


_cool_until = 0.0


def _check(r: httpx.Response) -> dict:
    global _cool_until
    if r.status_code >= 400:
        try:
            reason = (r.json().get("error", {}).get("errors") or [{}])[0].get("reason", "")
        except Exception:
            reason = ""
        if r.status_code == 429 or reason in REFUSED:
            _cool_until = time.time() + COOLDOWN
        raise ProviderError(f"youtube {r.status_code} {reason}".strip())
    return r.json()


def _not_cooling() -> None:
    if time.time() < _cool_until:
        raise ProviderError("youtube pausado (cota ou limite; tenta de novo em alguns minutos)")


class Target:
    """O que procurar para um lugar: chave no cache, grafias aceitas no título e o texto da busca."""

    def __init__(self, key: str, names, query: str, pt: bool, avoid: tuple[str, ...] = (), capital: Capital | None = None):
        self.key, self.names, self.query, self.pt, self.avoid, self.capital = key, list(names), query, pt, avoid, capital

    @classmethod
    def for_capital(cls, c: Capital) -> "Target":
        return cls(c.key, c.names, c.q or f'"{c.query_name}"', c.search_pt, c.avoid, c)

    @classmethod
    def for_place(cls, city: str, country: str | None, lat: float | None = None, lon: float | None = None) -> "Target":
        cap = find_capital(city, country, lat, lon, fold=fold)
        if cap:
            return cls.for_capital(cap)
        cc = (country or "").upper()
        names = [city]
        pt = cc in ("BR", "PT", "AO", "MZ", "CV", "GW", "ST", "TL", "")
        if lat is not None and lon is not None:
            from ..search import nearest_city

            near = nearest_city(lat, lon, max_km=12)
            # nome da GeoNames (em geral o inglês): "New York City" para "Nova York", "Munich" para "Munique"
            if near and (not cc or near["country_code"] == cc) and fold(near["name"]) != fold(city):
                names.append(near["name"])
                if near["name"].endswith(" City"):
                    names.append(near["name"][:-5])
        query = f'"{city}"' if pt or len(names) == 1 else f'"{names[1]}"'
        return cls(f"city:{fold(city)}:{cc}", names, query, pt)

    def params(self) -> dict:
        words = 'câmera|webcam|"ao vivo"|"live cam"' if self.pt else 'webcam|"live cam"|"live camera"|"en vivo"'
        p = {"part": "snippet", "type": "video", "eventType": "live", "maxResults": 25, "safeSearch": "moderate",
             "q": f"{self.query} {words}", "relevanceLanguage": "pt" if self.pt else "en"}
        if self.pt:
            p["regionCode"] = self.capital.cc if self.capital else "BR"
        return p

    def signature(self) -> str:
        """Muda quando a busca muda: aí vale buscar de novo, mesmo com o resultado guardado ainda na validade."""
        p = self.params()
        return f'{p["q"]}\t{p.get("regionCode", "")}\t{p["relevanceLanguage"]}'



def _needs_search(state: dict | None, names, avoid, now: float, sig: str | None = None, empty_ttl: int = EMPTY_TTL) -> bool:
    if not state:
        return True
    if sig:
        old = state.get("sig")
        if old is None:  # guardado antes de existir a assinatura: compara o texto; com região definida, busca de novo
            q, region = sig.split("\t")[:2]
            if state.get("q") != q or region:
                return True
        elif old != sig and old != sig.replace("\t", "|"):  # assinaturas antigas usavam "|" como separador
            return True
    age = now - state.get("searched_at", 0)
    if parse(state["search"], state["videos"], names, avoid):
        return age > FOUND_TTL
    if candidates(state["search"], state["videos"], names, avoid):
        return age > LOST_TTL
    return age > empty_ttl


class YouTubeLive:
    name = "youtube"

    def __init__(self, client: httpx.AsyncClient | None = None):
        self.client = client or httpx.AsyncClient(timeout=10)

    @property
    def configured(self) -> bool:
        return bool(settings.youtube_api_key)

    async def _videos(self, ids: list[str]) -> dict:
        items = []
        for i in range(0, len(ids), 50):
            _not_cooling()
            await asyncio.to_thread(store.spend, "youtube-check", 1, CHECKS_PER_DAY, _youtube_day())
            r = await self.client.get(f"{settings.youtube_url}/videos", params={
                "part": "snippet,status,liveStreamingDetails", "id": ",".join(ids[i:i + 50]), "key": settings.youtube_api_key})
            items += _check(r).get("items", [])
        return _slim_videos({"items": items})

    async def _search(self, target: Target) -> dict:
        _not_cooling()
        # "youtube-busca": o contador "youtube" de 29/12/2026 misturou o dia UTC com o do Pacífico
        await asyncio.to_thread(store.spend, "youtube-busca", 1, SEARCHES_PER_DAY, _youtube_day())
        r = await self.client.get(f"{settings.youtube_url}/search", params={**target.params(), "key": settings.youtube_api_key})
        search = _slim_search(_check(r))
        ids = [it["id"]["videoId"] for it in search["items"]]
        videos = await self._videos(ids) if ids else {"items": []}
        now = time.time()
        return {"names": target.names, "q": target.params()["q"], "sig": target.signature(), "search": search, "videos": videos,
                "searched_at": now, "checked_at": now, "check_v": CHECK_V}

    async def _recheck(self, states: dict[str, dict], targets: dict[str, Target], now: float) -> set[str]:
        """Confere de uma vez (até 50 vídeos por unidade) se as câmeras guardadas continuam ao vivo."""
        # todas as candidatas, não só as 5 primeiras: a escolhida pode estar mais abaixo na busca
        # (em 29/12/2026 a câmera de Santos era a 7ª, encerrou e continuou na tela). Até 50 ids = 1 unidade.
        # check_v: o que foi conferido pela regra antiga (só 5) é conferido de novo já, sem esperar a hora
        due = {k: candidates(s["search"], s["videos"], targets[k].names, targets[k].avoid)[:50]
               for k, s in states.items() if s and (now - s.get("checked_at", 0) > CHECK_EVERY or s.get("check_v") != CHECK_V)}
        due = {k: ids for k, ids in due.items() if ids}
        if not due:
            return set()
        fresh = {v["id"]: v for v in (await self._videos(sorted({i for ids in due.values() for i in ids})))["items"]}
        for k, ids in due.items():
            s = states[k]
            keep_items = [v for v in s["videos"]["items"] if v["id"] not in ids]
            s["videos"] = {"items": keep_items + [fresh[i] for i in ids if i in fresh]}  # sumiu da resposta = encerrada
            s["checked_at"], s["check_v"] = now, CHECK_V
        return set(due)

    async def _resolve(self, targets: dict[str, Target], max_new: int, strict: bool = True) -> tuple[dict[str, dict], dict]:
        """Estado de cada alvo: do banco, conferido de hora em hora e buscado de novo quando venceu."""
        now = time.time()
        states = await asyncio.to_thread(store.get_many, list(targets))
        changed: set[str] = set()
        info = {"searched": 0, "pending": 0, "budget": False, "errors": []}
        try:
            changed |= await self._recheck(states, targets, now)
        except BudgetExceeded:
            info["budget"] = True
        except (httpx.HTTPError, ProviderError) as e:
            info["errors"].append(str(e) if isinstance(e, ProviderError) else type(e).__name__)
        need = [k for k, tg in targets.items()
                if _needs_search(states.get(k), tg.names, tg.avoid, now, tg.signature(), EMPTY_TTL * (2 if tg.capital else 1))]
        todo, info["pending"] = need[:max_new], max(0, len(need) - max_new)

        gate = asyncio.Semaphore(PARALLEL)

        async def one(k: str):
            try:
                async with gate:
                    states[k] = await self._search(targets[k])
                changed.add(k)
                info["searched"] += 1
            except BudgetExceeded:
                info["budget"] = True
            except (httpx.HTTPError, ProviderError) as e:
                info["errors"].append(str(e) if isinstance(e, ProviderError) else type(e).__name__)
                if k not in states:
                    raise

        results = await asyncio.gather(*(one(k) for k in todo), return_exceptions=True)
        errors = [r for r in results if isinstance(r, Exception)]
        if changed:
            await asyncio.to_thread(store.set_many, {k: states[k] for k in changed}, KEEP_FOR)
        if strict and errors and len(errors) == len(todo) and not any(states.get(k) for k in targets):
            raise errors[0]
        return states, info

    async def live_cams(self, city: str, country: str | None = None, lang: str = "pt",
                        lat: float | None = None, lon: float | None = None, debug: bool = False) -> dict:
        tg = Target.for_place(city, country, lat, lon)
        states, info = await self._resolve({tg.key: tg}, max_new=1)
        s = states.get(tg.key)
        if s is None and info["budget"]:
            raise BudgetExceeded("youtube")
        # até 3 por cidade: se uma cair ou não agradar, as outras ficam ao lado
        cams = parse(s["search"], s["videos"], tg.names, tg.avoid, limit=3) if s else []
        out = {"cams": cams, "names": tg.names, "capital": tg.capital.id if tg.capital else None}
        if debug:
            out["diag"] = {"store": store.status(), "searched": info["searched"], "errors": info["errors"][:5]}
            if s:
                out["debug"] = _debug(s, tg)
        return out

    async def capitals(self, debug: bool = False) -> dict:
        targets = {c.key: Target.for_capital(c) for c in CAPITALS}
        states, info = await self._resolve(targets, max_new=NEW_SEARCHES_PER_CALL, strict=False)
        items = []
        for c in CAPITALS:
            tg, s = targets[c.key], states.get(c.key)
            cam = (parse(s["search"], s["videos"], tg.names, tg.avoid) or [None])[0] if s else None
            row = {"id": c.id, "name_pt": c.pt, "name_en": c.en, "country_code": c.cc, "lat": c.lat, "lon": c.lon,
                   "region": c.region, "cam": cam, "pending": s is None}
            if debug and s:
                row["debug"] = _debug(s, tg)
            items.append(row)
        out = {"capitals": items, "pending": sum(1 for i in items if i["pending"]), "budget_exhausted": info["budget"],
               "paused": info["budget"] or bool(info["errors"])}  # não deu para buscar agora: o site para de pedir
        if debug:
            out["diag"] = {"store": store.status(), "searched": info["searched"], "errors": info["errors"][:5]}
        return out


def _debug(s: dict, tg: Target) -> dict:
    info = {v["id"]: v for v in s["videos"]["items"]}
    rows = []
    for it in s["search"]["items"][:15]:
        vid = it["id"]["videoId"]
        title, desc = _title(it, info)
        v = info.get(vid) or {}
        rows.append({"title": title[:90], "live": (v.get("snippet") or {}).get("liveBroadcastContent"),
                     "kept": keep(title, desc, tg.names, tg.avoid, _strict(tg.names))})
    return {"q": s.get("q"), "age_h": round((time.time() - s.get("searched_at", 0)) / 3600, 1), "results": rows}
