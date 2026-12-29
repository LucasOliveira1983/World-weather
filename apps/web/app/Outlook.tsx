"use client";

// A previsão para quem não quer ler gráfico: frase, períodos do dia, dias com barra de mínima e máxima,
// pontinhos de concordância entre institutos, avisos (geada, neve, mar) e o cartão do mar.
import { useState } from "react";
import { ArrowDown, ArrowUp, ChartLine, CircleAlert, CircleCheck, Clock, CloudSnow, Droplets, Navigation2, Snowflake, Thermometer, TriangleAlert, Waves, ChevronDown } from "lucide-react";
import type { Compare, Inmet } from "@/lib/api";
import type { Day } from "@/lib/consensus";
import { dayLabel, num, weekday } from "@/lib/format";
import type { Dict, Lang } from "@/lib/i18n";
import {
  compass, daySky, frostRisk, perModelDay, rainWord, seaState, snowRisk,
  type Level, type ModelDay, type Period, type SeaDay, type SeaNow,
} from "@/lib/outlook";
import WxIcon from "./WxIcon";
import { colorOf } from "@/lib/models";

/** Cor da barra pela máxima: do frio (azul) ao muito quente (laranja escuro). */
const tempColor = (t: number) => (t >= 32 ? "#e2673a" : t >= 27 ? "#f0a23b" : t >= 20 ? "#f2c14e" : t >= 12 ? "#6cc4b0" : t >= 3 ? "#5b9bd5" : "#8fb8e8");

export function Confidence({ t, level, onOpen }: { t: Dict; level: Level | null; onOpen?: () => void }) {
  if (!level) return null;
  const tone = level === "high" ? "bg-success-bg text-success" : level === "mid" ? "bg-surface-2 text-ink" : "bg-warning-bg text-warning";
  const Tag = onOpen ? "button" : "p";
  return (
    <Tag onClick={onOpen} className={`inline-flex min-h-9 flex-wrap items-center gap-x-2 gap-y-0.5 rounded-md px-2.5 py-1 text-left text-sm ${tone} ${onOpen ? "hover:brightness-95" : ""}`}>
      {level === "high" ? <CircleCheck size={16} aria-hidden="true" /> : level === "mid" ? <CircleAlert size={16} aria-hidden="true" /> : <TriangleAlert size={16} aria-hidden="true" />}
      {t.s.conf[level]}
      {onOpen && <span className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"><ChartLine size={15} aria-hidden="true" />{t.s.seeChart}</span>}
    </Tag>
  );
}

export function Periods({ t, lang, periods }: { t: Dict; lang: Lang; periods: Period[] }) {
  if (!periods.length) return null;
  return (
    <div className="mt-6">
      <h2 className="flex items-center gap-1.5 text-sm font-semibold"><Clock size={16} aria-hidden="true" className="text-muted" />{t.s.periods}</h2>
      <ol className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {periods.map((p) => {
          const rw = rainWord(p.rain), snowy = p.sky === "snow";
          return (
            <li key={`${p.date}-${p.key}`} className="flex items-center gap-3 rounded-xl bg-surface-2 px-3 py-3 sm:flex-col sm:items-start sm:gap-1">
              <WxIcon sky={p.sky} night={p.night} size={34} label={(p.night ? t.s.skyNight : t.s.sky)[p.sky]} />
              <div className="min-w-0">
                <p className="text-xs text-muted">{t.s.period[p.key]}{!p.today && <> · {t.s.tomorrowShort}</>}</p>
                <p className="font-display text-2xl font-extrabold leading-tight tabular-nums">{p.temp ? `${Math.round(p.temp.value)}°` : "–"}</p>
                <p className={`flex items-center gap-1 text-xs ${rw === "none" && !snowy ? "text-muted" : "font-semibold text-rain"}`}>{(rw !== "none" || snowy) && <Droplets size={13} aria-hidden="true" />}{snowy ? t.s.snowWord : t.s.rain[rw]}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export interface AlertItem { kind: "frost" | "snow" | "sea"; text: string }

export function alertsFor(t: Dict, lang: Lang, days: Day[], seaDays: SeaDay[]): AlertItem[] {
  const out: AlertItem[] = [];
  const rank = { weak: 0, moderate: 1, strong: 2 } as const;
  const frost: { when: string; level: keyof typeof rank; tmin: number }[] = [];
  days.slice(0, 3).forEach((d, i) => {
    const when = t.s.whenDay(i, weekday(d.date, lang));
    const sn = snowRisk(d);
    if (sn) out.push({ kind: "snow", text: `${t.s.alertSnow[sn.level]} ${when}${sn.cm >= 0.5 ? ` (${num(sn.cm, lang)} cm)` : ""}` });
    const f = frostRisk(d);
    if (f && !(sn && sn.level === "likely")) frost.push({ when, level: f, tmin: d.tmin?.value ?? 0 }); // com neve, o aviso é a neve
  });
  if (frost.length) {
    // um aviso só, com os dias juntos: "Risco de geada forte hoje, amanhã e qui (mínima de −3°)"
    const worst = frost.reduce((a, b) => (rank[b.level] > rank[a.level] ? b : a));
    const whens = frost.map((f) => f.when);
    const list = whens.length > 1 ? `${whens.slice(0, -1).join(", ")} ${lang === "pt" ? "e" : "and"} ${whens[whens.length - 1]}` : whens[0];
    out.unshift({ kind: "frost", text: `${t.s.alertFrost[worst.level]} ${list} (${lang === "pt" ? "mínima de" : "low of"} ${num(Math.min(...frost.map((f) => f.tmin)), lang)}°)` });
  }
  const rough = seaDays.slice(0, 3).find((d) => d.wave.value >= 2.5);
  if (rough) {
    const i = seaDays.indexOf(rough);
    out.push({ kind: "sea", text: `${t.s.alertSea} ${t.s.whenDay(i, weekday(rough.date, lang))}: ${t.s.waves} ${num(rough.wave.value, lang, 1)} m` });
  }
  return out;
}

export function Alerts({ t, items }: { t: Dict; items: AlertItem[] }) {
  if (!items.length) return null;
  return (
    <ul className="mt-4 flex flex-wrap gap-2" aria-label="Avisos">
      {items.map((a) => (
        <li key={a.text} className="flex items-center gap-2 rounded-lg border border-line-strong bg-warning-bg px-3 py-2 text-sm font-semibold text-warning">
          {a.kind === "frost" ? <Snowflake size={18} aria-hidden="true" /> : a.kind === "snow" ? <CloudSnow size={18} aria-hidden="true" /> : <Waves size={18} aria-hidden="true" />}{a.text}
        </li>
      ))}
      {items.some((a) => a.kind === "frost") && <li className="basis-full text-xs text-muted">{t.s.frostHelp}</li>}
    </ul>
  );
}

/* ---------- O que cada instituto prevê: uma frase e uma tabela curta (nada para decifrar) ---------- */

type Dot = { label: string; v: number };

export function cluster(items: Dot[], tol: number) {
  const s = [...items].sort((a, b) => a.v - b.v);
  const med = s[Math.floor(s.length / 2)]?.v ?? 0;
  const inside = s.filter((d) => Math.abs(d.v - med) <= tol);
  return { lo: inside[0]?.v ?? med, hi: inside[inside.length - 1]?.v ?? med,
    above: s.filter((d) => d.v - med > tol), below: s.filter((d) => med - d.v > tol) };
}

function DayModels({ t, lang, models }: { t: Dict; lang: Lang; models: (ModelDay & { color: string })[] }) {
  if (!models.length) return null;
  const r = (v: number) => Math.round(v);
  const mm = (v: number) => num(v, lang, v < 10 && v % 1 ? 1 : 0);
  const c = cluster(models.flatMap((m) => (m.tmax == null ? [] : [{ label: m.label, v: m.tmax }])), 1.5);
  const hot = new Set(c.above.map((d) => d.label)), cold = new Set(c.below.map((d) => d.label));
  const names = (ds: Dot[]) => ds.map((d) => `${d.label} (${r(d.v)}°)`).join(", ");
  const wet = models.filter((m) => (m.rain ?? 0) >= 1).length;
  return (
    <div className="pb-5 pt-1">
      <p className="max-w-2xl text-sm">
        {t.s.dotsMostly(r(c.lo), r(c.hi))}
        {c.above.length > 0 && <> {t.s.dotsHot(names(c.above))}</>}
        {c.below.length > 0 && <> {t.s.dotsCold(names(c.below))}</>}
        {" "}{t.s.dotsRainCount(wet, models.length)}
      </p>
      <table className="mt-3 w-full max-w-xl text-sm tabular-nums">
        <caption className="sr-only">{t.s.eachTitle}</caption>
        <thead>
          <tr className="border-b border-line text-left text-xs text-muted">
            <th scope="col" className="py-1.5 font-normal">{t.institute}</th>
            <th scope="col" className="py-1.5 text-right font-normal">{t.max}</th>
            <th scope="col" className="py-1.5 text-right font-normal">{t.min}</th>
            <th scope="col" className="py-1.5 text-right font-normal">{t.rain}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {models.map((m) => {
            const up = hot.has(m.label), down = cold.has(m.label), rain = m.rain ?? 0;
            return (
              <tr key={m.id}>
                <th scope="row" className="py-1.5 text-left font-normal">
                  <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: m.color }} aria-hidden="true" />{m.label}
                </th>
                <td className={`py-1.5 text-right font-semibold ${up ? "text-[color:var(--ww-low)]" : down ? "text-frost" : ""}`}>
                  {/* seta além da cor: quem não distingue cores também vê quem destoa */}
                  {up && <ArrowUp size={13} aria-label={t.s.hotter} className="mr-0.5 inline align-[-2px]" />}
                  {down && <ArrowDown size={13} aria-label={t.s.cooler} className="mr-0.5 inline align-[-2px]" />}
                  {m.tmax != null ? `${r(m.tmax)}°` : "–"}
                </td>
                <td className="py-1.5 text-right text-muted">{m.tmin != null ? `${r(m.tmin)}°` : "–"}</td>
                <td className={`py-1.5 text-right ${rain >= 1 ? "font-semibold text-rain" : "text-muted"}`}>{rain >= 1 ? `${mm(rain)} mm` : "–"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Próximos dias ---------- */

export function DaysOutlook({ t, lang, days, view, enabled, inmet, groupsOn, header }: {
  t: Dict; lang: Lang; days: Day[]; view: Compare; enabled: (id: string) => boolean; inmet: Inmet | null; groupsOn: number; header: React.ReactNode;
}) {
  const [open, setOpen] = useState<string | null>(days[1]?.date ?? null);
  const temps = days.flatMap((d) => [d.tmin?.value, d.tmax?.value]).filter((x): x is number => x != null);
  const lo = Math.floor(Math.min(...temps)) - 1, hi = Math.ceil(Math.max(...temps)) + 1;
  const byDate = new Map(inmet?.days.map((d) => [d.date, d]) ?? []);
  return (
    <section className="mx-auto max-w-[1240px] px-4 pt-10 sm:px-5" aria-labelledby="days">
      {header}
      <ol className="mt-3 max-w-4xl divide-y divide-line border-y border-line">
        {days.map((d, i) => {
          const rw = rainWord(d.rain), sky = daySky(d), isOpen = open === d.date, snowy = sky === "snow";
          const ag = d.tmax && d.tmin ? Math.round((d.tmax.agreement + d.tmin.agreement) / 2) : null;
          const tmin = d.tmin?.value, tmax = d.tmax?.value, inm = byDate.get(d.date);
          const models = isOpen ? perModelDay(view, d.date, enabled).map((m) => ({ ...m, color: colorOf(m.id) })) : [];
          return (
            <li key={d.date}>
              <button onClick={() => setOpen(isOpen ? null : d.date)} aria-expanded={isOpen}
                className="grid min-h-14 w-full grid-cols-[minmax(84px,120px)_28px_30px_minmax(0,1fr)_34px_18px] items-center gap-x-2.5 py-2.5 text-left hover:bg-surface-2/60 sm:grid-cols-[170px_30px_36px_minmax(0,1fr)_38px_20px] sm:gap-x-3">
                <span className="min-w-0">
                  <span className="block text-sm font-semibold capitalize">{i === 0 ? t.today : weekday(d.date, lang)} <span className="font-normal text-muted">{dayLabel(d.date, lang).replace(/^\D+/, "")}</span>
                    {groupsOn > 1 && ag != null && ag < 50 && <span className="ml-1.5 rounded bg-warning-bg px-1 text-[11px] font-semibold normal-case text-warning">{t.s.uncertain}</span>}</span>
                  <span className={`flex items-center gap-1 truncate text-xs ${rw === "none" && !snowy ? "text-muted" : "font-semibold text-rain"}`}>{(rw !== "none" || snowy) && <Droplets size={12} aria-hidden="true" className="shrink-0" />}{snowy ? `${t.s.snowWord}${d.snow ? ` · ${num(d.snow.value, lang)} cm` : ""}` : t.s.rain[rw]}{!snowy && d.rain && rw !== "none" && <span className="hidden sm:inline"> · {num(d.rain.value, lang, d.rain.value < 10 ? 1 : 0)} mm</span>}</span>
                </span>
                <WxIcon sky={sky} size={28} label={t.s.sky[sky]} />
                <span className="text-right text-sm tabular-nums text-muted">{tmin != null ? `${Math.round(tmin)}°` : "–"}</span>
                <span className="relative h-1.5 rounded-full bg-surface-2" aria-hidden="true">
                  {tmin != null && tmax != null && (
                    <span className="absolute inset-y-0 rounded-full" style={{ left: `${((tmin - lo) / (hi - lo)) * 100}%`, width: `${Math.max(3, ((tmax - tmin) / (hi - lo)) * 100)}%`, background: tempColor(tmax) }} />
                  )}
                </span>
                <span className="font-display text-lg font-extrabold tabular-nums">{tmax != null ? `${Math.round(tmax)}°` : "–"}</span>
                <ChevronDown size={18} aria-hidden="true" className={`text-primary transition-transform motion-reduce:transition-none ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && (
                <div>
                  <DayModels t={t} lang={lang} models={models} />
                  {inm?.summary && <p className="-mt-2 pb-5 text-sm"><span className="font-semibold">{t.inmetName}:</span> {inm.summary}{inm.tmax != null && ` (${inm.tmax}°/${inm.tmin}°)`}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-2 max-w-4xl text-xs text-muted">{t.s.dayHelp}</p>
    </section>
  );
}

/* ---------- Mar ---------- */

export function SeaCard({ t, lang, now, days }: { t: Dict; lang: Lang; now: SeaNow | null; days: SeaDay[] }) {
  if (!now) return null;
  const st = t.s.seaState[seaState(now.wave.value)];
  const today = days[0];
  return (
    <section className="mx-auto max-w-[1240px] px-4 pt-10 sm:px-5" aria-labelledby="sea">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="sea" className="flex items-center gap-2 font-display text-2xl font-extrabold"><Waves size={26} aria-hidden="true" className="text-rain" />{t.s.sea}</h2>
        {now.sst != null && <p className="flex items-center gap-1 rounded-md bg-surface-2 px-2.5 py-1 text-sm" title={t.s.waterHelp}><Thermometer size={16} aria-hidden="true" className="text-muted" />{t.s.water} <b className="tabular-nums">~{num(now.sst, lang)}°</b></p>}
      </div>
      <p className="mt-2 flex items-start gap-2 text-lg">
        {/* a seta aponta para onde as ondas vão (vêm do lado oposto): direção lida sem precisar de bússola */}
        {now.dir != null && <Navigation2 size={22} aria-hidden="true" className="mt-1 shrink-0 text-rain" style={{ transform: `rotate(${(now.dir + 180) % 360}deg)` }} />}
        <span><b>{t.s.seaNow(st)}.</b> {t.s.seaWaves(num(now.wave.value, lang, 1), now.dir != null ? compass(now.dir, lang) : null, now.period != null ? num(now.period, lang) : null)}</span>
      </p>
      <ol className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {days.slice(0, 7).map((d, i) => (
          <li key={d.date} className={`rounded-xl bg-surface-2 px-3 py-2 ${i === 6 ? "hidden lg:block" : ""}`}>
            <p className="text-xs capitalize text-muted">{i === 0 ? t.today : weekday(d.date, lang)}</p>
            <p className="font-display text-xl font-extrabold tabular-nums">{num(d.wave.value, lang, 1)} m</p>
            <p className={`text-xs ${d.wave.value >= 2.5 ? "font-semibold text-warning" : "text-muted"}`}>{t.s.seaState[seaState(d.wave.value)]}</p>
          </li>
        ))}
      </ol>
      {today && today.perModel.length > 1 && (
        <div className="mt-4">
          <p className="text-xs font-semibold text-muted">{t.s.seaDots}</p>
          <ul className="mt-2 flex flex-wrap gap-2 text-sm tabular-nums">
            {today.perModel.map((p) => <li key={p.label} className="rounded-lg border border-line px-2.5 py-1">{p.label} <b>{num(p.v, lang, 1)} m</b></li>)}
          </ul>
        </div>
      )}
      <p className="mt-3 text-xs text-muted">{t.s.seaNote} {t.s.seaSource}</p>
    </section>
  );
}
