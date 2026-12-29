// A previsão em linguagem de gente: períodos do dia, céu, frase-resumo, geada, neve e mar.
// Tudo sai dos mesmos números do gráfico, com regras fixas e explicáveis (sem IA, sem custo).
import type { Compare, Consolidated, Marine, ModelSeries, Mode, Series } from "./api";
import { consolidate, type Day } from "./consensus";
import type { Lang } from "./i18n";

export type Sky = "clear" | "partly" | "cloudy" | "showers" | "rain" | "snow";
export type PeriodKey = "dawn" | "morning" | "afternoon" | "evening";
export type Level = "high" | "mid" | "low";

const BLOCKS: { key: PeriodKey; from: number; to: number; night: boolean }[] = [
  { key: "dawn", from: 0, to: 6, night: true },
  { key: "morning", from: 6, to: 12, night: false },
  { key: "afternoon", from: 12, to: 18, night: false },
  { key: "evening", from: 18, to: 24, night: true },
];
const hourOf = (t: string) => Number(t.slice(11, 13));
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const avg = (xs: number[]) => sum(xs) / xs.length;

function per(on: ModelSeries[], idx: number[], v: Series, f: (xs: number[]) => number) {
  return on.map((m) => {
    const xs = idx.map((i) => m.values[v]?.[i]).filter((x): x is number => x != null);
    return { group: m.group, v: xs.length && xs.length >= idx.length * 0.5 ? f(xs) : null };
  });
}

export interface Block { temp: Consolidated | null; rain: Consolidated | null; cloud: Consolidated | null; snow: Consolidated | null }

/** Céu de um período ou dia: neve e chuva mandam; sem elas, a nebulosidade. */
export function skyOf(b: { rain?: Consolidated | null; cloud?: Consolidated | null; snow?: Consolidated | null }): Sky {
  if ((b.snow?.rain_prob ?? 0) >= 0.5) return "snow";
  const p = b.rain?.rain_prob ?? 0;
  if (p >= 0.5) return "rain";
  if (p >= 0.25) return "showers";
  const c = b.cloud?.value;
  if (c == null) return "partly";
  return c < 30 ? "clear" : c < 70 ? "partly" : "cloudy";
}

export interface Period extends Block { key: PeriodKey; date: string; night: boolean; today: boolean; sky: Sky }

/** O bloco atual (madrugada, manhã, tarde ou noite) e os seguintes, só com o que ainda não passou. */
export function nextPeriods(data: Compare, mode: Mode, enabled: (id: string) => boolean, count = 4): Period[] {
  const on = data.models.filter((m) => enabled(m.id));
  if (!on.length || !data.times.length) return [];
  const now = data.times[Math.min(data.now_index, data.times.length - 1)];
  const today = now.slice(0, 10);
  const dates = [...new Set(data.times.map((t) => t.slice(0, 10)))];
  const out: Period[] = [];
  for (const date of dates.slice(dates.indexOf(today))) {
    for (const b of BLOCKS) {
      if (out.length >= count) return out;
      const idx = data.times.flatMap((t, i) => (i >= data.now_index && t.startsWith(date) && hourOf(t) >= b.from && hourOf(t) < b.to ? [i] : []));
      if (!idx.length) continue;
      const blk: Block = {
        temp: consolidate(per(on, idx, "temp", (xs) => (b.night ? Math.min(...xs) : Math.max(...xs))), mode, "temp"),
        rain: consolidate(per(on, idx, "rain", sum), mode, "rain", 0.5),
        cloud: consolidate(per(on, idx, "cloud", avg), mode, "cloud"),
        snow: consolidate(per(on, idx, "snow", sum), mode, "rain", 0.2),
      };
      out.push({ ...blk, key: b.key, date, night: b.night, today: date === today, sky: skyOf(blk) });
    }
  }
  return out;
}

export type RainWord = "none" | "maybe" | "likely" | "heavy";
export function rainWord(r: Consolidated | null | undefined): RainWord {
  const p = r?.rain_prob ?? 0;
  if (p >= 0.6) return (r?.value ?? 0) >= 20 ? "heavy" : "likely";
  return p >= 0.25 ? "maybe" : "none";  // mesmo limiar do ícone (skyOf)
}

export type Frost = "weak" | "moderate" | "strong";
/**
 * Risco de geada. Não há um dado pronto: a geada se forma quando o ar perto do chão esfria muito,
 * o que acontece em madrugadas de céu limpo e vento fraco. Regra usada (temperatura do ar, a 2 m):
 * mínima até 3 °C com céu limpo e vento fraco, ou até 1 °C com qualquer céu.
 * Intensidade: até 3 °C fraca, até 1 °C moderada, até −2 °C forte.
 */
export function frostRisk(d: Day): Frost | null {
  const t = d.tmin?.value;
  if (t == null || t > 3) return null;
  const clear = (d.nightCloud?.value ?? 100) <= 50, calm = (d.nightWind?.value ?? 99) <= 15;
  if (t > 1 && !(clear && calm)) return null;
  return t <= -2 ? "strong" : t <= 1 ? "moderate" : "weak";
}

export function snowRisk(d: Day): { level: "maybe" | "likely"; cm: number } | null {
  const p = d.snow?.rain_prob ?? 0;
  if (p < 0.25) return null;
  return { level: p >= 0.5 ? "likely" : "maybe", cm: d.snow?.value ?? 0 };
}

export function daySky(d: Day): Sky {
  return skyOf({ rain: d.rain, cloud: d.cloud, snow: d.snow?.rain_prob != null && d.snow.rain_prob >= 0.5 ? d.snow : null });
}

/** Quanto os institutos concordam hoje e amanhã (temperatura e chuva). */
export function confidence(days: Day[], periods: Period[]): Level | null {
  const xs = [days[0]?.tmax, days[0]?.tmin, days[1]?.tmax, days[1]?.tmin, ...periods.map((p) => p.rain)]
    .filter((c): c is Consolidated => !!c && c.n_groups > 1).map((c) => c.agreement);
  if (!xs.length) return null;
  const a = avg(xs);
  return a >= 75 ? "high" : a >= 55 ? "mid" : "low";
}

export interface ModelDay { id: string; label: string; tmax: number | null; tmin: number | null; rain: number | null }
/** Máxima, mínima e chuva do dia em cada modelo ligado: os pontinhos de concordância. */
export function perModelDay(data: Compare, date: string, enabled: (id: string) => boolean): ModelDay[] {
  const idx = data.times.flatMap((t, i) => (t.startsWith(date) ? [i] : []));
  return data.models.filter((m) => enabled(m.id)).map((m) => {
    const t = idx.map((i) => m.values.temp?.[i]).filter((x): x is number => x != null);
    const r = idx.map((i) => m.values.rain?.[i]).filter((x): x is number => x != null);
    const ok = (xs: number[]) => xs.length >= idx.length * 0.75;
    return { id: m.id, label: m.kind === "ai" ? `${m.institute} IA` : m.institute,
      tmax: ok(t) ? Math.max(...t) : null, tmin: ok(t) ? Math.min(...t) : null, rain: ok(r) ? sum(r) : null };
  });
}

/* ---------------- Frase-resumo ---------------- */

const FEEL = {
  pt: (t: number) => (t >= 32 ? "Dia muito quente" : t >= 27 ? "Dia quente" : t >= 20 ? "Temperatura agradável" : t >= 13 ? "Dia fresco" : t >= 5 ? "Dia frio" : "Muito frio"),
  en: (t: number) => (t >= 32 ? "A very hot day" : t >= 27 ? "A hot day" : t >= 20 ? "Pleasant temperatures" : t >= 13 ? "A cool day" : t >= 5 ? "A cold day" : "Very cold"),
};
export const WHEN = {
  pt: { dawn: "de madrugada", morning: "pela manhã", afternoon: "à tarde", evening: "à noite" },
  en: { dawn: "overnight", morning: "in the morning", afternoon: "in the afternoon", evening: "in the evening" },
};
export const SKY_WORD = {
  pt: { clear: "sol", partly: "sol entre nuvens", cloudy: "céu nublado", showers: "pode chover", rain: "chuva", snow: "neve" },
  en: { clear: "sunny", partly: "sun and clouds", cloudy: "cloudy", showers: "chance of showers", rain: "rain", snow: "snow" },
};

export function headline(days: Day[], periods: Period[], lang: Lang, tomorrow = true): string {
  const n = (x: number | undefined) => (x == null ? "–" : Math.round(x));
  const parts: string[] = [];
  const d0 = days[0], d1 = days[1];
  if (d0?.tmax) parts.push(lang === "pt" ? `${FEEL.pt(d0.tmax.value)}, máxima de ${n(d0.tmax.value)}°.` : `${FEEL.en(d0.tmax.value)}, high of ${n(d0.tmax.value)}°.`);
  const wet = periods.find((p) => (p.rain?.rain_prob ?? 0) >= 0.5), maybe = periods.find((p) => (p.rain?.rain_prob ?? 0) >= 0.25);
  const snowy = periods.find((p) => (p.snow?.rain_prob ?? 0) >= 0.5);
  const when = (p: Period) => `${!p.today ? (lang === "pt" ? "amanhã " : "tomorrow ") : ""}${WHEN[lang][p.key]}`;
  if (snowy) parts.push(lang === "pt" ? `Neve provável ${when(snowy)}.` : `Snow likely ${when(snowy)}.`);
  else if (wet) parts.push(lang === "pt" ? `Chuva provável ${when(wet)}.` : `Rain likely ${when(wet)}.`);
  else if (maybe) parts.push(lang === "pt" ? `Pode chover um pouco ${when(maybe)}.` : `A little rain is possible ${when(maybe)}.`);
  else if (periods.length) parts.push(lang === "pt" ? "Sem chuva nas próximas horas." : "No rain in the next few hours.");
  if (tomorrow && d1?.tmax && d1.tmin) {  // sem repetir o que o placar já diz
    const s = SKY_WORD[lang][daySky(d1)];
    parts.push(lang === "pt" ? `Amanhã: ${s}, de ${n(d1.tmin.value)}° a ${n(d1.tmax.value)}°.` : `Tomorrow: ${s}, ${n(d1.tmin.value)}° to ${n(d1.tmax.value)}°.`);
  }
  return parts.join(" ");
}

/* ---------------- Mar ---------------- */

export type SeaState = "calm" | "slight" | "moderate" | "rough" | "veryRough";
/** Escala de Douglas, simplificada pela altura das ondas (m). */
export const seaState = (h: number): SeaState => (h < 0.5 ? "calm" : h < 1.25 ? "slight" : h < 2.5 ? "moderate" : h < 4 ? "rough" : "veryRough");

function circMean(ds: number[]) {
  const x = avg(ds.map((d) => Math.cos((d * Math.PI) / 180))), y = avg(ds.map((d) => Math.sin((d * Math.PI) / 180)));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}
const COMPASS = {
  pt: ["norte", "nordeste", "leste", "sudeste", "sul", "sudoeste", "oeste", "noroeste"],
  en: ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"],
};
export const compass = (deg: number, lang: Lang) => COMPASS[lang][Math.round(deg / 45) % 8];

export interface SeaNow { wave: Consolidated; period: number | null; dir: number | null; sst: number | null }
export interface SeaDay { date: string; wave: Consolidated; perModel: { label: string; v: number }[] }

/** Agora e os próximos dias no mar: consenso entre institutos (um voto por grupo). */
export function seaOutlook(m: Marine): { now: SeaNow | null; days: SeaDay[] } {
  if (!m.available || !m.times || !m.models?.length) return { now: null, days: [] };
  const times = m.times, models = m.models, i0 = Math.min(m.now_index ?? 0, times.length - 1);
  const at = (i: number, k: "wave" | "period" | "dir") => models.map((x) => ({ group: x.group, v: x.values[k][i] ?? null }));
  const w = consolidate(at(i0, "wave"), "consensus", "wave");
  const periods = at(i0, "period").map((x) => x.v).filter((x): x is number => x != null);
  const dirs = at(i0, "dir").map((x) => x.v).filter((x): x is number => x != null);
  const today = times[i0].slice(0, 10);
  const sstDay = (m.sst ?? []).filter((x, i): x is number => x != null && times[i].startsWith(today));
  const sst = sstDay.length ? avg(sstDay) : null;
  const now = w ? { wave: w, period: periods.length ? avg(periods) : null, dir: dirs.length ? circMean(dirs) : null, sst } : null;
  const dates = [...new Set(times.map((t) => t.slice(0, 10)))].filter((d) => d >= times[i0].slice(0, 10));
  const days: SeaDay[] = [];
  for (const date of dates) {
    const idx = times.flatMap((t, i) => (t.startsWith(date) && i >= i0 ? [i] : []));
    const perModel = models.map((x) => {
      const xs = idx.map((i) => x.values.wave[i]).filter((v): v is number => v != null);
      return { label: x.institute, group: x.group, v: xs.length ? Math.max(...xs) : null };
    });
    const wave = consolidate(perModel.map((p) => ({ group: p.group, v: p.v })), "consensus", "wave");
    if (wave) days.push({ date, wave, perModel: perModel.flatMap((p) => (p.v == null ? [] : [{ label: p.label, v: p.v }])) });
  }
  return { now, days };
}
