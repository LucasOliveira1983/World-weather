import type { Lang } from "./i18n";

// Os horários da API já vêm na hora local do lugar ("2026-12-28T15:00").
// Lemos como UTC só para formatar, sem o fuso do visitante interferir.
const asDate = (local: string) => new Date(`${local.length === 10 ? `${local}T00:00` : local}:00Z`);
const loc = (lang: Lang) => (lang === "pt" ? "pt-BR" : "en-US");

export const weekday = (local: string, lang: Lang) =>
  asDate(local).toLocaleDateString(loc(lang), { weekday: "short", timeZone: "UTC" }).replace(".", "");

/** O dia por extenso, para dentro de frases: "quinta", "Thursday". */
export const weekdayLong = (local: string, lang: Lang) =>
  asDate(local).toLocaleDateString(loc(lang), { weekday: "long", timeZone: "UTC" }).replace("-feira", "");

/** Só o dia do mês: "31". */
export const dayNum = (local: string) => asDate(local).getUTCDate();

/** "Qui 31" / "Thu 31": o dia como aparece nos botões e no gráfico. */
export const dayShort = (local: string, lang: Lang) => {
  const w = weekday(local, lang);
  return `${w[0].toUpperCase()}${w.slice(1)} ${dayNum(local)}`;
};

const regions = new Map<Lang, Intl.DisplayNames | null>();
/** Nome do país no idioma do site, a partir da sigla ("BR" → "Brasil"). */
export function countryName(cc: string | null | undefined, lang: Lang): string {
  if (!cc) return "";
  if (!regions.has(lang)) { try { regions.set(lang, new Intl.DisplayNames([loc(lang)], { type: "region" })); } catch { regions.set(lang, null); } }
  try { return regions.get(lang)?.of(cc.toUpperCase()) ?? cc; } catch { return cc; }
}

export const hour = (local: string, lang: Lang) =>
  lang === "pt" ? `${asDate(local).getUTCHours()}h` : asDate(local).toLocaleTimeString("en-US", { hour: "numeric", timeZone: "UTC" });

export const axisLabel = (local: string, lang: Lang) => `${dayShort(local, lang)} · ${hour(local, lang)}`;

/** Número no formato do idioma, com o sinal de menos de verdade ("−3") e sem "-0". */
export const num = (v: number | null | undefined, lang: Lang, digits = 0) => {
  if (v == null) return "–";
  const s = v.toLocaleString(loc(lang), { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return /^-[0.,]+$/.test(s) ? s.slice(1) : s.replace("-", "−");
};

/** O número inteiro que aparece na tela (mesmo arredondamento de num): para comparar o que a pessoa vê, não os decimais. */
export const whole = (v: number) => Math.sign(v) * Math.round(Math.abs(v)) || 0;

/** Temperatura arredondada: "33°", "−1°". */
export const deg = (v: number | null | undefined, lang: Lang) => (v == null ? "–" : `${num(v, lang)}°`);

/** "há 3 h", "há 25 min", "há 2 dias" */
export function ago(iso: string, lang: Lang, nowMs = Date.now()) {
  const m = Math.max(0, Math.round((nowMs - Date.parse(iso)) / 60000));
  const rtf = new Intl.RelativeTimeFormat(loc(lang), { numeric: "auto", style: "short" });
  if (m < 60) return rtf.format(-m, "minute");
  if (m < 48 * 60) return rtf.format(-Math.round(m / 60), "hour");
  return rtf.format(-Math.round(m / 1440), "day");
}
