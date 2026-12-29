"use client";

// A previsão para quem não quer ler gráfico: períodos do dia, dias com barra de mínima e máxima,
// selo de concordância, avisos (geada, neve, mar) e o cartão do mar.
import { ChartLine, CircleAlert, CircleCheck, Clock, CloudSnow, Droplets, Navigation2, Snowflake, TriangleAlert, Users, Waves } from "lucide-react";
import type { Day } from "@/lib/consensus";
import { dayNum, dayShort, deg, num, weekdayLong } from "@/lib/format";
import type { Dict, Lang } from "@/lib/i18n";
import {
  compass, daySky, frostRisk, isUncertain, rainWord, seaState, snowRisk,
  type Level, type Period, type SeaDay, type SeaNow,
} from "@/lib/outlook";
import { SectionTitle } from "./ui";
import WxIcon from "./WxIcon";

/** Cor da barra pela máxima: do frio (azul) ao muito quente (laranja escuro). */
const tempColor = (t: number) => (t >= 32 ? "#e2673a" : t >= 27 ? "#f0a23b" : t >= 20 ? "#f2c14e" : t >= 12 ? "#6cc4b0" : t >= 3 ? "#5b9bd5" : "#8fb8e8");

export function Confidence({ t, level, onOpen }: { t: Dict; level: Level | null; onOpen?: () => void }) {
  if (!level) return null;
  const tone = level === "high" ? "bg-success-bg text-success" : level === "mid" ? "bg-surface-2 text-ink" : "bg-warning-bg text-warning";
  const Tag = onOpen ? "button" : "p";
  return (
    <Tag type={onOpen ? "button" : undefined} onClick={onOpen} className={`inline-flex min-h-10 flex-wrap items-center gap-x-2 gap-y-0.5 rounded-md px-2.5 py-1 text-left text-sm ${tone} ${onOpen ? "hover:brightness-95" : ""}`}>
      {level === "high" ? <CircleCheck size={16} aria-hidden="true" /> : level === "mid" ? <CircleAlert size={16} aria-hidden="true" /> : <TriangleAlert size={16} aria-hidden="true" />}
      {t.s.conf[level]}
      {onOpen && <span className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"><ChartLine size={15} aria-hidden="true" />{t.s.seeChart}</span>}
    </Tag>
  );
}

export function Periods({ t, lang, periods }: { t: Dict; lang: Lang; periods: Period[] }) {
  if (!periods.length) return null;
  return (
    <section className="mt-8" aria-labelledby="periodos">
      <SectionTitle id="periodos" Icon={Clock}>{t.s.periods}</SectionTitle>
      <ol className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {periods.map((p) => {
          const rw = rainWord(p.rain), snowy = p.sky === "snow";
          return (
            <li key={`${p.date}-${p.key}`} className="rounded-xl bg-surface-2 px-3 py-3">
              <p className="text-xs text-muted">{t.s.period[p.key]}{!p.today && <> · {t.s.tomorrowShort}</>}</p>
              <div className="mt-1 flex items-center gap-3">
                <WxIcon sky={p.sky} night={p.night} size={36} label={(p.night ? t.s.skyNight : t.s.sky)[p.sky]} />
                <div className="min-w-0">
                  <p className="font-display text-2xl font-extrabold leading-tight tabular-nums">{deg(p.temp?.value, lang)}</p>
                  <p className={`flex items-center gap-1 text-xs ${rw === "none" && !snowy ? "text-muted" : "font-semibold text-rain"}`}>{(rw !== "none" || snowy) && <Droplets size={13} aria-hidden="true" className="shrink-0" />}{snowy ? t.s.snowWord : t.s.rain[rw]}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export interface AlertItem { kind: "frost" | "snow" | "sea"; text: string }

export function alertsFor(t: Dict, lang: Lang, days: Day[], seaDays: SeaDay[], nowHour: number): AlertItem[] {
  const out: AlertItem[] = [];
  const rank = { weak: 0, moderate: 1, strong: 2 } as const;
  const frost: { when: string; level: keyof typeof rank; tmin: number }[] = [];
  days.slice(0, 3).forEach((d, i) => {
    const when = t.s.whenDay(i, weekdayLong(d.date, lang));
    const sn = snowRisk(d);
    if (sn) out.push({ kind: "snow", text: `${t.s.alertSnow[sn.level]} ${when}${sn.cm >= 0.5 ? ` (${num(sn.cm, lang)} cm)` : ""}` });
    const f = i === 0 && nowHour >= 9 ? null : frostRisk(d); // depois das 9h, a madrugada de hoje já passou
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
    out.push({ kind: "sea", text: `${t.s.alertSea} ${t.s.whenDay(i, weekdayLong(rough.date, lang))}: ${t.s.waves} ${num(rough.wave.value, lang, 1)} m` });
  }
  return out;
}

export function Alerts({ t, items }: { t: Dict; items: AlertItem[] }) {
  if (!items.length) return null;
  return (
    <ul className="mt-4 flex flex-wrap gap-2" aria-label={t.s.alerts}>
      {items.map((a) => (
        <li key={a.text} className="flex items-center gap-2 rounded-lg border border-line-strong bg-warning-bg px-3 py-2 text-sm font-semibold text-warning">
          {a.kind === "frost" ? <Snowflake size={18} aria-hidden="true" /> : a.kind === "snow" ? <CloudSnow size={18} aria-hidden="true" /> : <Waves size={18} aria-hidden="true" />}{a.text}
        </li>
      ))}
      {items.some((a) => a.kind === "frost") && <li className="basis-full text-xs text-muted">{t.s.frostHelp}</li>}
    </ul>
  );
}

/* ---------- Quem está com a maioria e quem destoa ---------- */

type Item = { label: string; v: number };

/** Separa os números perto do valor do meio (até `tol` graus) dos que ficam acima e abaixo dele. */
export function cluster(items: Item[], tol: number) {
  const s = [...items].sort((a, b) => a.v - b.v);
  const med = s[Math.floor(s.length / 2)]?.v ?? 0;
  const inside = s.filter((d) => Math.abs(d.v - med) <= tol);
  return { lo: inside[0]?.v ?? med, hi: inside[inside.length - 1]?.v ?? med,
    above: s.filter((d) => d.v - med > tol), below: s.filter((d) => med - d.v > tol) };
}

/** Selo "incerto": igual na lista de dias e no placar. */
export const UncertainTag = ({ t }: { t: Dict }) => <span className="inline-block rounded bg-warning-bg px-1.5 align-[1px] text-[11px] font-semibold leading-[18px] text-warning">{t.s.uncertain}</span>;

/* ---------- Próximos dias ---------- */

export function DaysOutlook({ t, lang, days, groupsOn, header, selected, onPick, nowHour }: {
  t: Dict; lang: Lang; days: Day[]; groupsOn: number; header: React.ReactNode; selected: string | null; onPick: (date: string) => void; nowHour: number;
}) {
  const temps = days.flatMap((d) => [d.tmin?.value, d.tmax?.value]).filter((x): x is number => x != null);
  const lo = Math.floor(Math.min(...temps)) - 1, hi = Math.ceil(Math.max(...temps)) + 1;
  return (
    <section className="mx-auto max-w-[1240px] px-4 pt-10 sm:px-5" aria-labelledby="days">
      {header}
      <ol className="mt-3 divide-y divide-line border-y border-line">
        {days.map((d, i) => {
          const rw = rainWord(d.rain), sky = daySky(d), on = selected === d.date, snowy = sky === "snow";
          const tmin = d.tmin?.value, tmax = d.tmax?.value, night = i === 0 && nowHour >= 18;
          const name = i === 0 ? t.today : dayShort(d.date, lang).split(" ")[0];
          return (
            <li key={d.date}>
              {/* tocar num dia leva ao placar com aquele dia: o que cada instituto prevê fica num lugar só */}
              <button type="button" onClick={() => onPick(d.date)} aria-current={on ? "true" : undefined}
                className={`relative grid min-h-14 w-full grid-cols-[minmax(0,1fr)_28px_30px_34px_18px] items-center gap-x-2.5 py-2.5 text-left min-[360px]:grid-cols-[minmax(84px,120px)_28px_30px_minmax(0,1fr)_34px_18px] sm:grid-cols-[170px_30px_36px_minmax(0,1fr)_38px_20px] sm:gap-x-3 ${on ? "bg-primary/10" : "hover:bg-surface-2/60"}`}>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{name} <span className="font-normal text-muted">{dayNum(d.date)}</span>{" "}
                    {groupsOn > 1 && isUncertain(d) && <UncertainTag t={t} />}</span>
                  <span className={`flex items-center gap-1 truncate text-xs ${rw === "none" && !snowy ? "text-muted" : "font-semibold text-rain"}`}>{(rw !== "none" || snowy) && <Droplets size={12} aria-hidden="true" className="shrink-0" />}{snowy ? `${t.s.snowWord}${d.snow ? ` · ${num(d.snow.value, lang)} cm` : ""}` : t.s.rain[rw]}{!snowy && d.rain && rw !== "none" && <span className="hidden sm:inline"> · {num(d.rain.value, lang, d.rain.value < 10 ? 1 : 0)} mm</span>}</span>
                </span>
                <WxIcon sky={sky} night={night} size={28} label={(night ? t.s.skyNight : t.s.sky)[sky]} />
                <span className="text-right text-sm tabular-nums text-muted">{deg(tmin, lang)}</span>
                <span className="relative hidden h-1.5 rounded-full bg-surface-2 min-[360px]:block" aria-hidden="true">
                  {tmin != null && tmax != null && (
                    <span className="absolute inset-y-0 rounded-full" style={{ left: `${((tmin - lo) / (hi - lo)) * 100}%`, width: `${Math.max(3, ((tmax - tmin) / (hi - lo)) * 100)}%`, background: tempColor(tmax) }} />
                  )}
                </span>
                <span className="font-display text-lg font-extrabold tabular-nums">{deg(tmax, lang)}</span>
                <Users size={17} aria-hidden="true" className={on ? "text-primary" : "text-muted"} />
                <span className="sr-only">{t.s.seeInstitutes}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-xs text-muted">{t.s.dayHelp}</p>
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
      <SectionTitle id="sea" Icon={Waves} tone="text-rain">{t.s.sea}</SectionTitle>
      <p className="mt-2 flex items-start gap-2 text-lg">
        {/* a seta aponta para onde as ondas vão (vêm do lado oposto): direção lida sem precisar de bússola */}
        {now.dir != null && <Navigation2 size={22} aria-hidden="true" className="mt-1 shrink-0 text-rain" style={{ transform: `rotate(${(now.dir + 180) % 360}deg)` }} />}
        <span><b>{t.s.seaNow(st)}.</b> {t.s.seaWaves(num(now.wave.value, lang, 1), now.dir != null ? compass(now.dir, lang) : null, now.period != null ? num(now.period, lang) : null)}</span>
      </p>
      <ol className="mt-3 grid grid-cols-3 gap-2 md:grid-cols-6 lg:grid-cols-7">
        {days.slice(0, 7).map((d, i) => (
          <li key={d.date} className={`rounded-xl bg-surface-2 px-3 py-2 ${i === 6 ? "hidden lg:block" : ""}`}>
            <p className="text-xs text-muted">{i === 0 ? t.today : dayShort(d.date, lang)}</p>
            <p className="font-display text-xl font-extrabold tabular-nums">{num(d.wave.value, lang, 1)}&nbsp;m</p>
            <p className={`text-xs ${d.wave.value >= 2.5 ? "font-semibold text-warning" : "text-muted"}`}>{t.s.seaState[seaState(d.wave.value)]}</p>
          </li>
        ))}
      </ol>
      {today && today.perModel.length > 1 && (
        <div className="mt-4">
          <p className="text-xs font-semibold text-muted">{t.s.seaDots}</p>
          <ul className="mt-2 flex flex-wrap gap-2 text-sm tabular-nums">
            {today.perModel.map((p) => <li key={p.label} className="rounded-lg border border-line px-2.5 py-1">{p.label} <b>{num(p.v, lang, 1)}&nbsp;m</b></li>)}
          </ul>
        </div>
      )}
      <p className="mt-3 text-xs text-muted">{t.s.seaNote} {t.s.seaSource}</p>
    </section>
  );
}
