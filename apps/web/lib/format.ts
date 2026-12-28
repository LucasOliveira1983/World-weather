import type { Lang } from "./i18n";

// Os horários da API já vêm na hora local do lugar ("2026-12-28T15:00").
// Lemos como UTC só para formatar, sem o fuso do visitante interferir.
const asDate = (local: string) => new Date(`${local.length === 10 ? `${local}T00:00` : local}:00Z`);
const loc = (lang: Lang) => (lang === "pt" ? "pt-BR" : "en-US");

export const weekday = (local: string, lang: Lang) =>
  asDate(local).toLocaleDateString(loc(lang), { weekday: "short", timeZone: "UTC" }).replace(".", "");

export const dayLabel = (local: string, lang: Lang) =>
  asDate(local).toLocaleDateString(loc(lang), { weekday: "short", day: "numeric", timeZone: "UTC" }).replace(".", "");

export const hour = (local: string, lang: Lang) =>
  lang === "pt" ? `${asDate(local).getUTCHours()}h` : asDate(local).toLocaleTimeString("en-US", { hour: "numeric", timeZone: "UTC" });

export const axisLabel = (local: string, lang: Lang) => `${dayLabel(local, lang)} · ${hour(local, lang)}`;

export const num = (v: number | null | undefined, lang: Lang, digits = 0) =>
  v == null ? "–" : v.toLocaleString(loc(lang), { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** "há 3 h", "há 25 min", "há 2 dias" */
export function ago(iso: string, lang: Lang, nowMs = Date.now()) {
  const m = Math.max(0, Math.round((nowMs - Date.parse(iso)) / 60000));
  const rtf = new Intl.RelativeTimeFormat(loc(lang), { numeric: "auto", style: "short" });
  if (m < 60) return rtf.format(-m, "minute");
  if (m < 48 * 60) return rtf.format(-Math.round(m / 60), "hour");
  return rtf.format(-Math.round(m / 1440), "day");
}

/** Palavras no lugar de números soltos: o que significa 73/100? */
export const agreementWord = (a: number, lang: Lang) =>
  a >= 75 ? (lang === "pt" ? "alta" : "high") : a >= 50 ? (lang === "pt" ? "média" : "medium") : (lang === "pt" ? "baixa" : "low");
