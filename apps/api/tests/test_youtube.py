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
