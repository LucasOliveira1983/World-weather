// WORLD WEATHER — motor de consenso (versão do navegador).
// Espelha apps/api/app/consensus.py. Regra científica central: modelos que
// compartilham a mesma análise inicial formam um "grupo de independência" e
// contam como UMA opinião (ex.: ECMWF IFS e AIFS partem da mesma análise IFS).

export const MODELS = [
  { id: 'ecmwf_ifs025', inst: 'ECMWF', name: 'IFS HRES', res: '0,25° (~25 km)', group: 'ecmwf', color: '#2f6fde', meta: 'ecmwf_ifs025' },
  { id: 'ecmwf_aifs025_single', inst: 'ECMWF', name: 'AIFS Single (IA)', res: '0,25° (~25 km)', group: 'ecmwf', color: '#7aa7f5', meta: 'ecmwf_aifs025_single' },
  { id: 'gfs_seamless', inst: 'NOAA', name: 'GFS + HRRR (EUA)', res: '0,25° · 3 km', group: 'noaa', color: '#e0412f', meta: 'ncep_gfs025' },
  { id: 'icon_seamless', inst: 'DWD', name: 'ICON global/EU/D2', res: '13 · 7 · 2 km', group: 'dwd', color: '#1f9d6b', meta: 'dwd_icon' },
  { id: 'meteofrance_seamless', inst: 'Météo-France', name: 'ARPEGE + AROME', res: '0,25° · 1,3 km', group: 'mf', color: '#8a4fd6', meta: 'meteofrance_arpege_world025' },
  { id: 'jma_seamless', inst: 'JMA', name: 'GSM + MSM', res: '0,5° · 5 km', group: 'jma', color: '#d6377c', meta: 'jma_gsm' },
  { id: 'gem_seamless', inst: 'ECCC', name: 'GEM global/regional', res: '15 · 10 · 2,5 km', group: 'eccc', color: '#c9861a', meta: 'cmc_gem_gdps_15km' },
  { id: 'ukmo_seamless', inst: 'UK Met Office', name: 'UM global + UKV', res: '10 · 2 km', group: 'ukmo', color: '#18a3b8', meta: 'ukmo_global_deterministic_10km' },
];

// Escala usada para converter dispersão em índice de concordância (0–100).
export const SCALE = { temp: 4, wind: 15, cloud: 30, wave: 0.5 };
// A partir de quantos mm uma janela de N horas conta como chuva: [horas, lugar frio, lugar quente] (docs/CHUVA.md).
export const RAIN_MM = [[0, 0, 0], [3, 0.2, 1], [6, 0.5, 2], [24, 1, 2]];
/** mm a partir dos quais `hours` horas contam como chuva, com `temp` graus em média: até 18 °C vale o limiar do frio; de 24 °C em diante, o do calor. */
export function rainLimit(hours, temp = null) {
  const at = RAIN_MM.findIndex(([h]) => h > 0 && hours <= h), i = at < 0 ? RAIN_MM.length - 1 : at;
  const [h0, cool0, hot0] = RAIN_MM[i - 1], [h1, cool1, hot1] = RAIN_MM[i], k = Math.min(1, (hours - h0) / (h1 - h0));
  const heat = temp == null ? 0 : Math.min(1, Math.max(0, (temp - 18) / 6));
  const cool = cool0 + k * (cool1 - cool0), hot = hot0 + k * (hot1 - hot0);
  return cool + heat * (hot - cool);
}

const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const median = a => {
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const quantile = (a, q) => {
  const s = [...a].sort((x, y) => x - y);
  if (s.length === 1) return s[0];
  const p = (s.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p);
  return s[lo] + (s[hi] - s[lo]) * (p - lo);
};
const std = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };

/**
 * Consolida uma única "fatia" (um horário ou um dia).
 * values: { modelId: number|null }, weights: { modelId: number }
 * kind: 'temp' | 'wind' | 'rain'; rainThreshold só para chuva.
 */
export function consolidate(values, { mode = 'consensus', weights = {}, kind = 'temp', rainThreshold = 0.2, models = MODELS } = {}) {
  const groups = new Map();
  for (const m of models) {
    const v = values[m.id];
    if (v == null || Number.isNaN(v)) continue;
    const w = weights[m.id] ?? 1;
    if (!groups.has(m.group)) groups.set(m.group, { vals: [], ws: [] });
    const g = groups.get(m.group);
    g.vals.push(v); g.ws.push(w);
  }
  const all = models.map(m => values[m.id]).filter(v => v != null && !Number.isNaN(v));
  if (!groups.size) return null;
  const gv = [...groups.values()].map(g => ({ v: mean(g.vals), w: mean(g.ws) }));
  const vals = gv.map(g => g.v);

  let value;
  if (mode === 'mean') value = mean(vals);
  else if (mode === 'median') value = median(vals);
  else if (mode === 'weighted') {
    const sw = gv.reduce((s, g) => s + g.w, 0);
    value = sw > 0 ? gv.reduce((s, g) => s + g.v * g.w, 0) / sw : mean(vals);
  } else {
    // consenso: média aparada — descarta o grupo mais alto e o mais baixo quando há 5+ grupos
    const s = [...vals].sort((a, b) => a - b);
    value = mean(s.length >= 5 ? s.slice(1, -1) : s);
  }

  let agreement, rainProb = null;
  if (kind === 'rain') {
    rainProb = vals.filter(v => v >= rainThreshold).length / vals.length;
    agreement = Math.round(100 * Math.abs(2 * rainProb - 1));
  } else {
    agreement = Math.round(100 * Math.max(0, 1 - std(vals) / SCALE[kind]));
  }
  return {
    value, agreement, rainProb,
    spread: std(vals),
    p10: quantile(vals, 0.1), p90: quantile(vals, 0.9),
    min: Math.min(...all), max: Math.max(...all),
    nModels: all.length, nGroups: vals.length,
  };
}

/** Converte a série 3-horária de cada modelo em valores diários. */
export function dailyFromSteps(series, stepsPerDay = 8) {
  const days = Math.floor(series.length / stepsPerDay), out = [];
  for (let d = 0; d < days; d++) {
    const chunk = series.slice(d * stepsPerDay, (d + 1) * stepsPerDay);
    const ok = chunk.filter(v => v != null);
    out.push(ok.length < stepsPerDay * 0.75 ? null : ok);
  }
  return out;
}

export const agg = {
  max: c => (c ? Math.max(...c) : null),
  min: c => (c ? Math.min(...c) : null),
  sum: c => (c ? c.reduce((s, x) => s + x, 0) : null),
};
