"""Dados do mapa mundial: hoje em cada ponto monitorado, já combinado.

Lê do banco a rodada mais recente de cada modelo (coleta diária) e consolida com o
mesmo algoritmo do site. Não chama provedores: o mapa não gasta a cota do Open-Meteo.
"""
from __future__ import annotations

from collections import defaultdict
from datetime import datetime

from .consensus import consolidate, rain_chance, rain_limit

SQL = """
with latest as (  -- para cada ponto e modelo, a rodada mais recente que tem dados dele (um lote que falhou não some do mapa)
  select distinct on (fp.point_id, r.model_id) fp.point_id, r.id, r.model_id, r.run_time
    from forecast_points fp
    join model_runs r on r.id = fp.run_id
   where r.run_time > now() - interval '4 days'
   order by fp.point_id, r.model_id, r.run_time desc
)
select wp.id, wp.name, wp.country, st_y(wp.geom::geometry), st_x(wp.geom::geometry), wp.tz,
       l.model_id, l.run_time, fp.valid_local, fp.temp_c, fp.precip_mm, fp.wind_kmh,
       (now() at time zone wp.tz)::timestamp
  from latest l
  join forecast_points fp on fp.run_id = l.id and fp.point_id = l.point_id
  join watch_points wp on wp.id = fp.point_id
 where wp.active
   and fp.valid_local >= date_trunc('day', now() at time zone wp.tz)
   and fp.valid_local <  date_trunc('day', now() at time zone wp.tz) + interval '1 day'
"""

DAY_MIN_STEPS = 6  # com passos de 3 h, um modelo precisa cobrir 3/4 do dia para entrar nos valores do dia


def build(rows: list[tuple]) -> dict:
    """Agrupa as linhas do banco por ponto e modelo e consolida agora, máxima, mínima e chuva de hoje."""
    pts: dict[int, dict] = {}
    steps: dict[int, dict[str, list[tuple]]] = defaultdict(lambda: defaultdict(list))
    runs: dict[str, str] = {}
    for pid, name, cc, lat, lon, tz, model, run_time, valid, temp, rain, wind, local_now in rows:
        pts.setdefault(pid, {"id": pid, "name": name, "country": cc, "lat": round(lat, 4), "lon": round(lon, 4),
                             "tz": tz, "_now": local_now})
        steps[pid][model].append((valid, temp, rain, wind))
        runs[model] = run_time.isoformat() if isinstance(run_time, datetime) else str(run_time)

    out = []
    for pid, p in pts.items():
        now_t, tmax, tmin, rain = {}, {}, {}, {}
        for model, ss in steps[pid].items():
            ss.sort(key=lambda s: s[0])
            cur = [s for s in ss if s[0] <= p["_now"]]
            if cur and cur[-1][1] is not None:
                now_t[model] = cur[-1][1]
            temps = [s[1] for s in ss if s[1] is not None]
            if len(temps) >= DAY_MIN_STEPS:
                tmax[model], tmin[model] = max(temps), min(temps)
            rains = [s[2] for s in ss if s[2] is not None]
            if len(rains) >= DAY_MIN_STEPS:
                rain[model] = sum(rains)
        c_now = consolidate(now_t, kind="temp")
        c_max, c_min = consolidate(tmax, kind="temp"), consolidate(tmin, kind="temp")
        warm = (c_max.value + c_min.value) / 2 if c_max and c_min else None
        c_rain = consolidate(rain, kind="rain", rain_threshold=rain_limit(24, warm), rain_floor=rain_limit(24))
        if not (c_now or c_max):
            continue
        p.pop("_now")
        out.append({**p,
                    "now": c_now and {"value": round(c_now.value, 1), "agreement": c_now.agreement, "n_groups": c_now.n_groups},
                    "tmax": c_max and {"value": round(c_max.value, 1), "agreement": c_max.agreement, "n_groups": c_max.n_groups},
                    "tmin": c_min and {"value": round(c_min.value, 1), "agreement": c_min.agreement},
                    "rain": c_rain and {"prob": rain_chance(c_rain), "mm": round(c_rain.value, 1), "agreement": c_rain.agreement}})
    out.sort(key=lambda p: p["name"])
    return {"points": out, "runs": runs}
