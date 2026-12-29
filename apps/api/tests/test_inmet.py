from app.connectors.inmet import parse_forecast, uf_of

RAW = {"3548500": {
    "28/12/2026": {"manha": {"resumo": "Muitas nuvens com pancadas de chuva isoladas", "temp_max": 31, "temp_min": 22, "umidade_max": 100, "umidade_min": 65, "int_vento": "Fracos", "dir_vento": "SE-NW"},
                   "tarde": {"resumo": "Muitas nuvens com chuva isolada", "temp_max": 31, "temp_min": 22, "umidade_max": 100, "umidade_min": 65, "int_vento": "Fracos", "dir_vento": "E-SE"},
                   "noite": {"resumo": "Muitas nuvens", "temp_max": 31, "temp_min": 22, "umidade_max": 100, "umidade_min": 65, "int_vento": "Fracos", "dir_vento": "E-SE"}},
    "30/12/2026": {"resumo": "Poucas nuvens", "temp_max": 37, "temp_min": 24, "umidade_max": 90, "umidade_min": 40, "int_vento": "Fracos", "dir_vento": "N-SE"},
}}


def test_parse_inmet_days_with_and_without_periods():
    d = parse_forecast(RAW, "3548500")
    assert [x["date"] for x in d] == ["2026-12-28", "2026-12-30"]
    assert d[0]["tmax"] == 31 and d[0]["tmin"] == 22 and d[0]["summary"] == "Muitas nuvens com chuva isolada"
    assert [p["period"] for p in d[0]["periods"]] == ["manha", "tarde", "noite"]
    assert d[1]["periods"] is None and d[1]["summary"] == "Poucas nuvens" and d[1]["humidity"] == [40, 90]
    assert d[1]["wind"] == "Fracos N-SE"


def test_uf_from_state_names():
    assert uf_of("São Paulo") == "SP" and uf_of("Distrito Federal") == "DF" and uf_of("Federal District") == "DF"
    assert uf_of("sp") == "SP" and uf_of("Bavaria") is None
