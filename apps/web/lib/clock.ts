// O "agora" e o "hoje" de uma previsão, conferidos no aparelho. A resposta pode ter alguns minutos: a rede da Vercel guarda
// a mesma cópia para todo mundo que abre a cidade, e sem internet o site mostra a última que baixou.
import type { Compare, Marine } from "./api";

/** Data e hora no fuso do lugar, no formato das séries da API: "2026-12-30T01:24". */
export function localTime(tz: string, now: Date): string {
  const parts = (timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(now);
  let p; try { p = parts(tz); } catch { p = parts("UTC"); }
  const v = Object.fromEntries(p.map((x) => [x.type, x.value]));
  return `${v.year}-${v.month}-${v.day}T${v.hour}:${v.minute}`;
}

/** O horário que está valendo: o último da série que já começou (a mesma regra da API). */
export const nowIndex = (times: string[], local: string) => Math.max(0, times.filter((t) => t <= local).length - 1);

/** Tira os dias que já passaram (uma cópia das 23h50 aberta à 0h10) e acerta o horário de agora. */
export function upToDate(d: Compare, now: Date): Compare {
  const local = localTime(d.location.timezone, now), from = Math.max(0, d.times.findIndex((t) => t.slice(0, 10) >= local.slice(0, 10)));
  const cut = <T,>(byVariable: T): T => (from ? Object.fromEntries(Object.entries(byVariable as object).map(([k, xs]) => [k, xs.slice(from)])) as T : byVariable);
  const times = d.times.slice(from);
  return { ...d, times, now_index: nowIndex(times, local), consolidated: cut(d.consolidated), models: d.models.map((m) => ({ ...m, values: cut(m.values) })) };
}

export const seaUpToDate = (m: Marine, now: Date): Marine =>
  (m.times && m.location ? { ...m, now_index: nowIndex(m.times, localTime(m.location.timezone, now)) } : m);
