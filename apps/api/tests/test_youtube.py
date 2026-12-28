from app.connectors.youtube import keep, parse


def test_keep_requires_city_in_title_and_camera_cues():
    assert keep("Santos AO VIVO | Canal 3 — Tour pela praia", "", "Santos")
    assert keep("🟡 SBBR AO VIVO | AEROPORTO DE BRASÍLIA AO VIVO", "", "Brasília")
    assert not keep("CAMERAS AO VIVO BRASIL - VERÃO", "", "Brasília")          # outra cidade/genérico
    assert not keep("Balneário Camboriú ao vivo - Avenida Brasil", "", "Brasília")
    assert not keep("Missa ao vivo direto de Santos", "", "Santos")            # não é câmera
    assert not keep("Jornal de Santos ao vivo", "", "Santos")
    assert keep("Praia do Gonzaga - Santos", "Câmera 24 horas na orla", "Santos")  # pista na descrição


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
    assert [c["id"] for c in cams] == ["a1"]
    assert cams[0]["viewers"] == 13 and cams[0]["embed"].startswith("https://www.youtube-nocookie.com/embed/a1")
