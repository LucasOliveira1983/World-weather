from app.connectors.youtube import keep, parse


def test_keep_requires_city_in_title_and_camera_cues():
    assert keep("Santos AO VIVO | Canal 3 — Tour pela praia", "", "Santos")
    assert keep("🟡 SBBR AO VIVO | AEROPORTO DE BRASÍLIA AO VIVO", "", "Brasília")
    assert not keep("CAMERAS AO VIVO BRASIL - VERÃO", "", "Brasília")          # outra cidade/genérico
    assert not keep("Balneário Camboriú ao vivo - Avenida Brasil", "", "Brasília")
    assert not keep("Missa ao vivo direto de Santos", "", "Santos")            # não é câmera
    assert not keep("Jornal de Santos ao vivo", "", "Santos")
    assert keep("Praia do Gonzaga - Santos", "Câmera 24 horas na orla", "Santos")  # pista na descrição


def test_keep_drops_shows_clocks_games_and_other_towns():
    # títulos reais vistos na busca de 28/12/2026
    assert not keep("AO VIVO: GABIGOL FICA NO SANTOS? SAÍDA DE ANDRÉ DO TIMÃO", "", "Santos")
    assert not keep("TURMA DO BATE-BOLA - 28/12/2026 - AO VIVO: DUDU E SCARPA FORA DO GALO? Santos", "", "Santos")
    assert not keep("🕒🌧️LIVE Hora Certa 24/7 | RELÓGIO ao Vivo UTC-3 – Horário de Brasília", "", "Brasília")
    assert not keep("🔴 AO VIVO | BORA FAZER GRANA E ROUBO! - Brasília Roleplay", "", "Brasília")
    assert not keep("🔴 UBER AO VIVO NO RIO DE JANEIRO! ÚLTIMA SEGUNDA DO ANO", "", "Rio de Janeiro")
    assert not keep("Trem Ao Vivo em Barra Mansa - Rio de Janeiro.", "", "Rio de Janeiro")
    assert not keep("LIVE - AEROPORTO SANTOS DUMONT / RIO DE JANEIRO - BRASIL SDU", "", "Santos")
    assert not keep("🔴 AO VIVO :  Benção de todos os santos I MILAGRES HOJE", "", "Santos")
    assert not keep("Pastor Edison Santos está ao vivo!", "", "Santos")
    assert not keep("São Paulo no bairro de Santo Amaro 28/12/2026 está ao vivo!", "", "São Paulo")
    # e as câmeras de verdade continuam
    assert keep("LIVE - AEROPORTO SANTOS DUMONT / RIO DE JANEIRO - BRASIL SDU", "", "Rio de Janeiro")
    assert keep("Porto ao Vivo - Entrada no Canal do Porto de Santos", "", "Santos")
    assert keep("🔴 Praia da Aparecida AO VIVO | Veja o mar e a orla de Santos em tempo real", "", "Santos")
    assert keep("🔴 AO VIVO - RIO DE JANEIRO: BARRA DA TIJUCA, SÃO CONRADO, COPACABANA", "", "Rio de Janeiro")
    assert keep("Barra da Lagoa - Florianópolis - Santa Catarina - Brasil - AO VIVO 1", "", "Florianópolis")
    assert keep("🟡 SBBR AO VIVO | AEROPORTO DE BRASÍLIA AO VIVO | CABECEIRA 29L", "", "Brasília")


def _search(*ids_titles):
    return {"items": [{"id": {"videoId": i}, "snippet": {"title": t, "channelTitle": "Canal",
            "thumbnails": {"medium": {"url": f"https://i.ytimg.com/vi/{i}/mqdefault_live.jpg"}}}} for i, t in ids_titles]}


def _videos(*rows):
    return {"items": [{"id": i, "snippet": {"title": t, "liveBroadcastContent": live, "channelTitle": "Canal"},
                       "status": {"embeddable": emb, "privacyStatus": "public"},
                       "liveStreamingDetails": {"concurrentViewers": "13"}} for i, t, live, emb in rows]}


def test_parse_keeps_only_live_embeddable_city_cams():
    s = _search(("a1", "Santos AO VIVO | Canal 3"), ("b2", "Santos ao vivo câmera"), ("c3", "Peruíbe ao Vivo"),
                ("d4", "Santos live cam (encerrada)"))
    v = _videos(("a1", "Santos AO VIVO | Canal 3", "live", True), ("b2", "Santos ao vivo câmera", "live", False),
                ("c3", "Peruíbe ao Vivo", "live", True), ("d4", "Santos live cam (encerrada)", "none", True))
    cams = parse(s, v, "Santos")
    assert [c["id"] for c in cams] == ["a1"]   # uma por cidade
    assert cams[0]["viewers"] == 13 and cams[0]["embed"].startswith("https://www.youtube-nocookie.com/embed/a1")


def test_parse_picks_the_most_camera_like_stream():
    s = _search(("x1", "Santos AO VIVO | Canal 3"), ("x2", "Câmera ao vivo 24h - Praia do Gonzaga, Santos"))
    v = _videos(("x1", "Santos AO VIVO | Canal 3", "live", True), ("x2", "Câmera ao vivo 24h - Praia do Gonzaga, Santos", "live", True))
    assert [c["id"] for c in parse(s, v, "Santos")] == ["x2"]


# ---------- capitais: outras grafias, nomes que enganam e o ciclo busca → conferência ----------
import asyncio  # noqa: E402

import httpx  # noqa: E402

from app.capitals import CAPITALS, BY_ID, find_capital  # noqa: E402
from app.connectors import youtube as yt  # noqa: E402
from app.store import Store  # noqa: E402


def _cap(i):
    tg = yt.Target.for_capital(BY_ID[i])
    return lambda title: yt.keep(title, "", tg.names, tg.avoid, BY_ID[i].strict)


def test_capitals_accept_their_names_in_any_language_and_drop_namesakes():
    tokyo, london, panama, paris = _cap("tokyo"), _cap("london"), _cap("panama-city"), _cap("paris")
    assert tokyo("【LIVE】Shibuya Scramble Crossing 24/7 Live Camera")
    assert tokyo("東京 ライブカメラ 新宿")
    assert london("London Live Cam - Abbey Road Crossing")
    assert not london("Lo-fi beats - rainy London night 24/7")              # música, não câmera
    assert not london("London, Ontario Downtown Live Cam")                    # outra London
    assert not panama("Panama City Beach Live Cam - Pier Park")               # Flórida
    assert panama("Ciudad de Panamá EN VIVO - Cinta Costera")
    assert not paris("PSG x Marseille AO VIVO Paris")
    assert _cap("washington")("Washington DC Live Cam - Capitol")
    assert not _cap("washington")("Mount Washington Observatory live cam")
    assert not _cap("kyiv")("Kyiv live: air raid sirens after missile attack")  # guerra fica de fora
    assert _cap("lisbon")("Lisboa ao vivo - Praça do Comércio")


def test_find_capital_by_name_country_or_position():
    assert find_capital("Londres", "GB", fold=yt.fold).id == "london"
    assert find_capital("London", "CA", fold=yt.fold) is None                 # London, Ontário
    assert find_capital("Tóquio", None, fold=yt.fold).id == "tokyo"
    assert find_capital(None, "BR", -15.80, -47.89, fold=yt.fold).id == "brasilia"
    assert find_capital("Taguatinga", "BR", -15.83, -48.05, fold=yt.fold) is None
    assert len({c.id for c in CAPITALS}) == len(CAPITALS) >= 55


def test_search_query_uses_english_abroad_and_portuguese_at_home():
    assert yt.Target.for_place("Londres", "GB").params()["q"].startswith('"London"')
    assert yt.Target.for_place("Santos", "BR").params()["q"].startswith('"Santos"')
    assert yt.Target.for_place("Lisboa", "PT").params()["q"].startswith('"Lisboa"')
    t = yt.Target.for_place("Nova York", "US", 40.71, -74.0)
    assert t.query == '"New York City"' and "New York" in t.names


class _FakeYT:
    """Imita a API do YouTube: conta as chamadas e deixa derrubar transmissões."""

    def __init__(self):
        self.searches, self.checks, self.live = 0, 0, {"v1": True, "v2": True}

    def handler(self, request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("/search"):
            self.searches += 1
            return httpx.Response(200, json=_search(("v1", "London Live Cam - Tower Bridge 24/7"),
                                                    ("v2", "London webcam Piccadilly"), ("v3", "London news live")))
        self.checks += 1
        ids = request.url.params["id"].split(",")
        rows = [(i, {"v1": "London Live Cam - Tower Bridge 24/7", "v2": "London webcam Piccadilly", "v3": "London news live"}[i],
                 "live", True) for i in ids if self.live.get(i, i == "v3")]
        return httpx.Response(200, json=_videos(*rows))


def test_live_cams_are_stored_rechecked_hourly_and_searched_again_only_when_needed(monkeypatch):
    fake = _FakeYT()
    monkeypatch.setattr(yt, "store", Store(None))
    monkeypatch.setattr(yt.settings, "youtube_api_key", "teste")
    clock = [1_000_000.0]
    monkeypatch.setattr(yt.time, "time", lambda: clock[0])
    api = yt.YouTubeLive(httpx.AsyncClient(transport=httpx.MockTransport(fake.handler)))
    run = lambda: asyncio.run(api.live_cams("Londres", "GB"))  # noqa: E731

    r = run()
    # até 3 por cidade, a que mais parece câmera fixa primeiro
    assert [c["id"] for c in r["cams"]] == ["v1", "v2"] and r["capital"] == "london" and "London" in r["names"]
    assert (fake.searches, fake.checks) == (1, 1)
    run()                                         # dentro da hora: nada de chamada
    assert (fake.searches, fake.checks) == (1, 1)
    clock[0] += 2 * 3600
    fake.live["v1"] = False                       # a câmera principal caiu: fica a outra
    assert [c["id"] for c in run()["cams"]] == ["v2"]
    assert (fake.searches, fake.checks) == (1, 2)  # só conferiu (1 unidade), não buscou
    clock[0] += 2 * 3600
    fake.live["v2"] = False                       # caíram todas: vazio agora…
    assert run()["cams"] == []
    clock[0] += 4 * 3600                          # …e busca de novo depois de 3 h
    fake.live.update(v1=True)
    assert [c["id"] for c in run()["cams"]] == ["v1"] and fake.searches == 2  # v2 continua fora do ar


def test_capitals_gallery_fills_in_batches(monkeypatch):
    fake = _FakeYT()
    monkeypatch.setattr(yt, "store", Store(None))
    monkeypatch.setattr(yt.settings, "youtube_api_key", "teste")
    api = yt.YouTubeLive(httpx.AsyncClient(transport=httpx.MockTransport(fake.handler)))
    first = asyncio.run(api.capitals())
    assert fake.searches == yt.NEW_SEARCHES_PER_CALL and first["pending"] == len(CAPITALS) - yt.NEW_SEARCHES_PER_CALL
    london = next(c for c in first["capitals"] if c["id"] == "london")
    assert london["pending"] or london["cam"]["id"] == "v1"
    for _ in range(10):
        if not asyncio.run(api.capitals())["pending"]:
            break
    assert fake.searches == len(CAPITALS)


def test_real_capital_titles_from_29_12():
    """Títulos reais da busca de 29/12/2026: o que não é câmera da capital fica de fora."""
    out = {
        "montevideo": "EN VIVO 🔴 Reloj 🇺🇾 Hora Actual en Uruguay / Qué Hora Es en Montevideo Ahora",
        "mexico-city": "🕒 LIVE: Central Standard Time (CST) Clock | Chicago, Mexico City, Winnipeg",
        "bogota": "IGLESIA CRISTIANA MMM VISTA HERMOSA BOGOTA ZONA 108",
        "la-paz": "Que No Me Pierda La Paz - 28/12/2026",
        "washington": "🔴 LIVE: 🇺🇸 Washington DC Christmas Boat Parade 2027 🎄 Spectacular Boats",
        "havana": "CUBA AFTERMATH LIVE: First Views Of Havana After US Hits Military Targets",
        "paris": "Cigarette in Paris | Deep House Mood | LIVE 24/7 French Chill",
        "berlin": "Live - Turmfalken - Webcam - Corbusierhaus - Berlin (innen II)",
        "amsterdam": "IJmuiden Port Live Webcam - the gateway to Amsterdam",
        "brussels": "🔴 Brussels Airport LIVE · Departures & Arrivals Board + Runway Radar 24/7",
        "athens": "Hudson-Athens Lighthouse Livestream",
        "moscow": "🕹 LIVE CAMERA Russia Saint Petersburg interactive PTZ control real sound Moscow",
        "kyiv": "LIVE: Ukraine real-time skyline cameras from Kharkiv, Donetsk, Kyiv, Sumy and more",
        "manila": "Xmandre Explores Manila Live 🇵🇭 Family-Friendly Travel Stream",
        "buenos-aires": "🔴 MAR DEL SUD EN VIVO 24/7 | Playa, Mar y Clima | Buenos Aires, Argentina",
        "jakarta": "🔴 INDONESIA LIVE 24/7 | Jakarta, Bali, Surabaya | CCTV Indonesia",
        "vienna": "CITY VOYAGE ☕ Paris, New York, London, Vienna & Kyoto | Relaxing Café Jazz",
        "havana": "Live Cams & Alerts 24/7 | Cuba, Middle East, Poland, Russia & the Baltics, Tel Aviv, Havana",
        "athens": "WATCH LIVE: Flightradar24 graphic shows airspace over Athens airport",
        "caracas": "LIVE: 'No One Here Surrenders…', President Rallies Thousands Outside US Embassy In Caracas",
    }
    havana = _cap("havana")
    assert not havana("LIVE: Havana tonight")              # sem "câmera/webcam" no título, fica de fora
    assert havana("Havana Live Cam - Malecón")
    for cid, title in out.items():
        assert not _cap(cid)(title), (cid, title)
    ok = {
        "washington": "EarthCam Live:  Washington Monument (Washington, D.C.)",
        "mexico-city": "En vivo Zócalo de la Ciudad de México",
        "paris": "Sacré-Cœur de Montmartre - Live Webcam 24/7 | PARIS TV",
        "berlin": "🔴 LIVE: Berlin Alexanderplatz – Panorama-Webcam mit Blick über die Hauptstadt",
        "moscow": "Камера Новокосино, Москва, Россия / Live camera Novokosino, Moscow, Russia",
        "athens": "🟢Live Παράθυρο στην Αθήνα / Window in Athens | 4K-UHD",
        "stockholm": "MEDview: DN-Skrapan, Stockholm",
        "ankara": "Ali Özütemiz (Kıvırcık Ali) Parkı - Yenimahalle / Ankara - Canlı Yayın",
        "tokyo": "【ライブ】いまの渋谷・スクランブル交差点　ライブカメラ　Shibuya Scramble Crossing - Tokyo, Japan",
        "seoul": "🔴 LIVE 4K Hongdae Seoul Street Cam 24/7 | Relaxing View for Work & Study",
        "lisbon": "🔴 LIVE 24/7 Lisbon Airport Live Cam 28.12.2026 • Plane Spotting",
        "london": "EarthCam Live:  Abbey Road Crossing (London, England)",
        "oslo": "Oslo Skimore LIVE",
    }
    for cid, title in ok.items():
        assert _cap(cid)(title), (cid, title)


def test_changing_the_search_triggers_a_new_search():
    tg = yt.Target.for_capital(BY_ID["brasilia"])
    assert tg.params()["regionCode"] == "BR"
    state = {"search": {"items": []}, "videos": {"items": []}, "searched_at": 1e9, "checked_at": 1e9, "sig": "antiga"}
    assert yt._needs_search(state, tg.names, tg.avoid, 1e9 + 60, tg.signature())
    state["sig"] = tg.signature()
    assert not yt._needs_search(state, tg.names, tg.avoid, 1e9 + 60, tg.signature())


def test_results_saved_before_signatures_are_reused_unless_the_region_changed():
    london, brasilia = yt.Target.for_capital(BY_ID["london"]), yt.Target.for_capital(BY_ID["brasilia"])
    old = lambda tg: {"search": {"items": []}, "videos": {"items": []}, "searched_at": 1e9, "checked_at": 1e9,  # noqa: E731
                      "q": tg.params()["q"]}
    assert not yt._needs_search(old(london), london.names, london.avoid, 1e9 + 60, london.signature())
    assert yt._needs_search(old(brasilia), brasilia.names, brasilia.avoid, 1e9 + 60, brasilia.signature())


def test_provider_errors_never_carry_the_key(monkeypatch):
    monkeypatch.setattr(yt, "store", Store(None))
    monkeypatch.setattr(yt.settings, "youtube_api_key", "SEGREDO123")
    monkeypatch.setattr(yt, "_cool_until", 0.0)
    def quota(request):  # noqa: E306
        return httpx.Response(403, json={"error": {"errors": [{"reason": "quotaExceeded"}]}})
    api = yt.YouTubeLive(httpx.AsyncClient(transport=httpx.MockTransport(quota)))
    r = asyncio.run(api.capitals(debug=True))
    errs = r["diag"]["errors"]
    assert errs and "quotaExceeded" in errs[0] and all("SEGREDO" not in e for e in errs)


def test_refusal_pauses_calls_instead_of_hammering(monkeypatch):
    monkeypatch.setattr(yt, "store", Store(None))
    monkeypatch.setattr(yt.settings, "youtube_api_key", "x")
    monkeypatch.setattr(yt, "_cool_until", 0.0)
    calls = []
    def limited(request):  # noqa: E306
        calls.append(1)
        return httpx.Response(429, json={"error": {"errors": [{"reason": "rateLimitExceeded"}]}})
    api = yt.YouTubeLive(httpx.AsyncClient(transport=httpx.MockTransport(limited)))
    asyncio.run(api.capitals())
    first = len(calls)
    assert first <= yt.PARALLEL                    # parou logo depois das primeiras recusas
    asyncio.run(api.capitals())
    assert len(calls) == first                     # em pausa: nenhuma chamada nova
    monkeypatch.setattr(yt, "_cool_until", 0.0)


def test_old_pipe_signatures_still_match():
    tg = yt.Target.for_capital(BY_ID["paris"])
    st = {"search": {"items": []}, "videos": {"items": []}, "searched_at": 1e9, "checked_at": 1e9,
          "sig": tg.signature().replace("\t", "|")}
    assert not yt._needs_search(st, tg.names, tg.avoid, 1e9 + 60, tg.signature(), 2 * yt.EMPTY_TTL)


def test_recheck_covers_the_chosen_camera_even_when_it_is_not_in_the_first_five():
    import asyncio
    from app.connectors import youtube as yt

    names = ["Santos"]
    items = [{"id": {"videoId": f"v{i}"}, "snippet": {"title": f"Santos ao vivo câmera {i}", "description": ""}} for i in range(8)]
    live = lambda i: {"id": f"v{i}", "snippet": {"title": f"Santos ao vivo câmera {i}", "liveBroadcastContent": "live"},
                      "status": {"embeddable": True, "privacyStatus": "public"}, "liveStreamingDetails": {}}
    state = {"search": {"items": items}, "videos": {"items": [live(i) for i in range(8)]}, "checked_at": 0}
    asked: list[str] = []

    class Fake(yt.YouTubeLive):
        async def _videos(self, ids):
            asked.extend(ids)
            return {"items": [live(i) for i in range(7)]}  # a 8ª encerrou

    tg = yt.Target.for_place("Santos", "BR", -23.96, -46.33)
    asyncio.run(Fake()._recheck({tg.key: state}, {tg.key: tg}, 10_000.0))
    assert "v7" in asked
    assert "v7" not in [c["id"] for c in yt.parse(state["search"], state["videos"], names, limit=None)]
