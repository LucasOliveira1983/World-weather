import { LOCALE, type Lang } from "./lang";
import places from "./places.json";

// Os horários da API já vêm na hora local do lugar ("2026-12-28T15:00").
// Lemos como UTC só para formatar, sem o fuso do visitante interferir.
const asDate = (local: string) => new Date(`${local.length === 10 ? `${local}T00:00` : local}:00Z`);

export const weekday = (local: string, lang: Lang) =>
  asDate(local).toLocaleDateString(LOCALE[lang], { weekday: "short", timeZone: "UTC" }).replace(".", "");

/** O dia por extenso, para dentro de frases: "quinta", "Thursday", "jueves", "周四". */
export const weekdayLong = (local: string, lang: Lang) =>
  lang === "zh" ? weekday(local, lang) : asDate(local).toLocaleDateString(LOCALE[lang], { weekday: "long", timeZone: "UTC" }).replace("-feira", "");

/** Só o dia da semana, com maiúscula: "Qui", "Thu", "Jue", "Jeu", "周四". */
export const dayWord = (local: string, lang: Lang) => {
  const w = weekday(local, lang);
  return `${w[0].toUpperCase()}${w.slice(1)}`;
};

/** Só o dia do mês: "31" (em chinês, "31日"). */
export const dayNum = (local: string, lang: Lang) => `${asDate(local).getUTCDate()}${lang === "zh" ? "日" : ""}`;

/** "Qui 31", "Thu 31", "周四 31日": o dia como aparece nos botões e no gráfico. */
export const dayShort = (local: string, lang: Lang) => `${dayWord(local, lang)} ${dayNum(local, lang)}`;

const DATE: Record<Lang, { long: Intl.DateTimeFormatOptions; short: Intl.DateTimeFormatOptions }> = {
  pt: { long: { weekday: "long", day: "2-digit", month: "2-digit" }, short: { weekday: "short", day: "2-digit", month: "2-digit" } },
  en: { long: { weekday: "long", month: "long", day: "numeric" }, short: { weekday: "short", month: "short", day: "numeric" } },
  es: { long: { weekday: "long", day: "numeric", month: "long" }, short: { weekday: "short", day: "numeric", month: "short" } },
  fr: { long: { weekday: "long", day: "numeric", month: "long" }, short: { weekday: "short", day: "numeric", month: "short" } },
  zh: { long: { month: "long", day: "numeric", weekday: "long" }, short: { month: "long", day: "numeric", weekday: "short" } },
};
/** A data inteira: "quarta-feira, 30/12", "Wednesday, December 30", "miércoles 30 de diciembre", "12月30日星期三". */
export const dateText = (day: string, lang: Lang, style: "long" | "short") => {
  const s = new Date(`${day}T12:00:00Z`).toLocaleDateString(LOCALE[lang], { ...DATE[lang][style], timeZone: "UTC" });
  return lang === "es" ? s.replace(",", "").replace(".", "") : lang === "fr" ? s.replace(".", "") : lang === "pt" ? s.replace(".", "") : s;
};

const COUNTRIES = places.countries as Record<string, string[]>; // na ordem [pt, en, es, fr, zh]
const COL: Record<Lang, number> = { pt: 0, en: 1, es: 2, fr: 3, zh: 4 };
const regions = new Map<Lang, Intl.DisplayNames | null>();
/** Nome do país no idioma do site, a partir da sigla ("BR" → "Brasil"). Os das nossas cidades vêm prontos da lista; os outros, do navegador. */
export function countryName(cc: string | null | undefined, lang: Lang): string {
  if (!cc) return "";
  const own = COUNTRIES[cc.toUpperCase()]?.[COL[lang]];
  if (own) return own;
  if (!regions.has(lang)) { try { regions.set(lang, new Intl.DisplayNames([LOCALE[lang]], { type: "region" })); } catch { regions.set(lang, null); } }
  try { return regions.get(lang)?.of(cc.toUpperCase()) ?? cc; } catch { return cc; }
}

/** "15h", "3 PM", "15 h", "15:00". */
export const hour = (local: string, lang: Lang) => {
  const h = asDate(local).getUTCHours();
  return lang === "pt" ? `${h}h` : lang === "en" ? `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}` : lang === "zh" ? `${h}:00` : `${h}\u00a0h`;
};

export const axisLabel = (local: string, lang: Lang) => `${dayShort(local, lang)} · ${hour(local, lang)}`;

/** Número no formato do idioma, com o sinal de menos de verdade ("−3") e sem "-0". */
export const num = (v: number | null | undefined, lang: Lang, digits = 0) => {
  if (v == null) return "–";
  const s = v.toLocaleString(LOCALE[lang], { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return /^-[0.,]+$/.test(s) ? s.slice(1) : s.replace("-", "−");
};

/** Porcentagem de uma fração: 0.4 → "40%"; em espanhol e francês, com espaço que não quebra a linha ("40 %"). */
export const pct = (fraction: number, lang: Lang) => `${num(fraction * 100, lang)}${lang === "es" || lang === "fr" ? "\u00a0" : ""}%`;

/** O número inteiro que aparece na tela (mesmo arredondamento de num): para comparar o que a pessoa vê, não os decimais. */
export const whole = (v: number) => Math.sign(v) * Math.round(Math.abs(v)) || 0;

/** Temperatura arredondada: "33°", "−1°". */
export const deg = (v: number | null | undefined, lang: Lang) => (v == null ? "–" : `${num(v, lang)}°`);

/** "há 3 h", "3 hr. ago", "hace 3 h", "il y a 3 h", "3 小时前" */
export function ago(iso: string, lang: Lang, nowMs = Date.now()) {
  const m = Math.max(1, Math.round((nowMs - Date.parse(iso)) / 60000)); // nunca "este minuto": não encaixa em "imagem de…"
  const rtf = new Intl.RelativeTimeFormat(LOCALE[lang], { numeric: "auto", style: "short" });
  const s = m < 60 ? rtf.format(-m, "minute") : m < 48 * 60 ? rtf.format(-Math.round(m / 60), "hour") : rtf.format(-Math.round(m / 1440), "day");
  return lang === "zh" ? s.replace(/^(\d+)/, "$1 ") : s; // "10 分钟前", com espaço como no resto do site
}
