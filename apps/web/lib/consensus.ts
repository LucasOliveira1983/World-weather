// Espelho de apps/api/app/consensus.py, usado só para os resumos diários na tela.
// A fonte da verdade do algoritmo continua sendo o Python.
import type { Consolidated, ModelSeries, Mode, Series, Variable } from "./api";

const SCALE = { temp: 4, wind: 15, cloud: 30, wave: 0.5 } as const;
export type Kind = keyof typeof SCALE | "rain";
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const std = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
const q = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); if (s.length === 1) return s[0]; const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };

// A partir de quantos mm uma janela de N horas conta como chuva: [horas, lugar frio, lugar quente]. No calor, os modelos
// espalham garoa que quase nunca cai: com 0,5 mm em 6 h, a "chuva provável" só se confirmava em 44% das vezes no Brasil
// em dezembro; com 2 mm, em 59%. A medição está em docs/CHUVA.md.
const RAIN_MM = [[0, 0, 0], [3, 0.2, 1], [6, 0.5, 2], [24, 1, 2]] as const, COOL = 18, HOT = 24;
/** mm a partir dos quais uma janela de `hours` horas conta como chuva, com `temp` graus em média. Sem temperatura, o limiar do frio. */
export function rainLimit(hours: number, temp: number | null = null): number {
  const at = RAIN_MM.findIndex(([h]) => h > 0 && hours <= h), i = at < 0 ? RAIN_MM.length - 1 : at;
  const [h0, cool0, hot0] = RAIN_MM[i - 1], [h1, cool1, hot1] = RAIN_MM[i], k = Math.min(1, (hours - h0) / (h1 - h0));
  const heat = temp == null ? 0 : Math.min(1, Math.max(0, (temp - COOL) / (HOT - COOL)));
  const cool = cool0 + k * (cool1 - cool0), hot = hot0 + k * (hot1 - hot0);
  return cool + heat * (hot - cool);
}
/** A chance que a tela mostra: a parte dos institutos que prevê chuva. Se algum prevê só garoa, 10%, e não zero. */
export const rainChance = (r: Pick<Consolidated, "rain_prob" | "rain_some">) => Math.max(r.rain_prob ?? 0, r.rain_some ? 0.1 : 0);

export function consolidate(values: { group: string; v: number | null }[], mode: Mode, kind: Kind, rainThreshold = 1, rainFloor = rainThreshold): Consolidated | null {
  const groups = new Map<string, number[]>();
  const all: number[] = [];
  for (const { group, v } of values) {
    if (v == null || Number.isNaN(v)) continue;
    all.push(v);
    groups.set(group, [...(groups.get(group) ?? []), v]);
  }
  if (!groups.size) return null;
  const vals = [...groups.values()].map(mean);
  const sorted = [...vals].sort((a, b) => a - b);
  const value = mode === "median" ? median(vals)
    : mode === "consensus" ? mean(sorted.length >= 5 ? sorted.slice(1, -1) : sorted)
    : mean(vals); // "weighted" usa pesos iguais até existir histórico de verificação
  const spread = vals.length > 1 ? std(vals) : 0;
  let agreement: number, rain_prob: number | null = null, rain_some: number | null = null;
  if (kind === "rain") { rain_prob = vals.filter((v) => v >= rainThreshold).length / vals.length; rain_some = vals.filter((v) => v >= rainFloor).length / vals.length; agreement = Math.round(100 * Math.abs(2 * rain_prob - 1)); }
  else agreement = Math.round(100 * Math.max(0, 1 - spread / SCALE[kind]));
  return { value, agreement, spread, p10: q(vals, 0.1), p90: q(vals, 0.9), min: Math.min(...all), max: Math.max(...all), n_models: all.length, n_groups: vals.length, rain_prob, rain_some };
}

export interface Day {
  date: string; tmax: Consolidated | null; tmin: Consolidated | null; rain: Consolidated | null; wind: Consolidated | null;
  cloud?: Consolidated | null;      // céu das 6h às 18h (% coberto)
  snow?: Consolidated | null;       // neve do dia (cm); rain_prob = parte dos institutos que prevê neve
  nightCloud?: Consolidated | null; // madrugada (até 9h): céu e vento decidem se forma geada
  nightWind?: Consolidated | null;
}

/** Agrega cada modelo por dia local e só então consolida (não é média das médias). */
// extra: fontes que só publicam máxima e mínima do dia (INMET), por data ISO.
export type DailyExtra = { group: string; days: Record<string, { tmax: number | null; tmin: number | null }> };

export function dailySummary(times: string[], models: ModelSeries[], mode: Mode, enabled: (id: string) => boolean, extra: DailyExtra[] = []): Day[] {
  const days = [...new Set(times.map((t) => t.slice(0, 10)))];
  const out: Day[] = [];
  for (const d of days) {
    const idx = times.flatMap((t, i) => (t.startsWith(d) ? [i] : []));
    if (idx.length < Math.max(2, Math.round(times.length / days.length * 0.75))) continue; // dia incompleto
    const per = (v: Series, f: (xs: number[]) => number, ids = idx) => models.filter((m) => enabled(m.id)).map((m) => {
      const xs = ids.map((i) => m.values[v]?.[i]).filter((x): x is number => x != null);
      return { group: m.group, v: ids.length && xs.length >= ids.length * 0.75 ? f(xs) : null };
    });
    const hourOf = (i: number) => Number(times[i].slice(11, 13));
    const day = idx.filter((i) => hourOf(i) >= 6 && hourOf(i) < 18), night = idx.filter((i) => hourOf(i) < 9);
    const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
    const ex = (k: "tmax" | "tmin") => extra.map((e) => ({ group: e.group, v: e.days[d]?.[k] ?? null }));
    const tmax = consolidate([...per("temp", (xs) => Math.max(...xs)), ...ex("tmax")], mode, "temp");
    const tmin = consolidate([...per("temp", (xs) => Math.min(...xs)), ...ex("tmin")], mode, "temp");
    const warm = tmax && tmin ? (tmax.value + tmin.value) / 2 : null;
    out.push({
      date: d, tmax, tmin,
      rain: consolidate(per("rain", (xs) => xs.reduce((s, x) => s + x, 0)), mode, "rain", rainLimit(24, warm), rainLimit(24)),
      wind: consolidate(per("wind", (xs) => Math.max(...xs)), mode, "wind"),
      cloud: consolidate(per("cloud", avg, day), mode, "cloud"),
      snow: consolidate(per("snow", (xs) => xs.reduce((s, x) => s + x, 0)), mode, "rain", 0.5),
      nightCloud: consolidate(per("cloud", avg, night), mode, "cloud"),
      nightWind: consolidate(per("wind", avg, night), mode, "wind"),
    });
  }
  return out;
}

/** Consolida passo a passo só com os modelos ligados (legenda/tabela). */
export function seriesFor(models: ModelSeries[], v: Variable, mode: Mode, enabled: (id: string) => boolean, n: number): (Consolidated | null)[] {
  const on = models.filter((m) => enabled(m.id));
  return Array.from({ length: n }, (_, i) => consolidate(on.map((m) => ({ group: m.group, v: m.values[v]?.[i] ?? null })), mode, v, 0.2));
}
