"use client";

// O que só o WORLD WEATHER mostra: o número de cada instituto, com a bandeira do país, e se eles concordam.
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Globe, Info, X } from "lucide-react";
import type { Compare, Inmet } from "@/lib/api";
import type { Day } from "@/lib/consensus";
import { dayLabel, weekday } from "@/lib/format";
import type { Dict, Lang } from "@/lib/i18n";
import { SKY_WORD, daySky, perModelDay, rainWord } from "@/lib/outlook";
import { cluster } from "./Outlook";

const FLAG: Record<string, string> = { ECMWF: "eu", NOAA: "us", DWD: "de", "Météo-France": "fr", JMA: "jp", ECCC: "ca", "UK Met Office": "gb", INMET: "br" };
const COUNTRY: Record<Lang, Record<string, string>> = {
  pt: { eu: "Europa", us: "EUA", de: "Alemanha", fr: "França", jp: "Japão", ca: "Canadá", gb: "Reino Unido", br: "Brasil" },
  en: { eu: "Europe", us: "USA", de: "Germany", fr: "France", jp: "Japan", ca: "Canada", gb: "United Kingdom", br: "Brazil" },
};

/** Faixa de boas-vindas: só na primeira visita; fechada, não volta. */
export function Welcome({ t, onHow }: { t: Dict; onHow: () => void }) {
  const [show, setShow] = useState(false);
  useEffect(() => { try { setShow(localStorage.getItem("ww-welcome") !== "1"); } catch {} }, []);
  if (!show) return null;
  const close = () => { setShow(false); try { localStorage.setItem("ww-welcome", "1"); } catch {} };
  return (
    <div role="note" className="mb-5 flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-ink">
      <Globe size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
      <p className="text-sm leading-relaxed sm:text-base">
        {t.s.welcome}{" "}
        <button onClick={onHow} className="font-semibold text-primary underline underline-offset-4">{t.s.howLink}</button>
      </p>
      <button onClick={close} aria-label={t.s.closeWelcome} className="-mr-2 -mt-1 ml-auto grid min-h-10 min-w-10 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink">
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}

export function Scoreboard({ t, lang, view, days, enabled, inmet, selected, onPick }: {
  t: Dict; lang: Lang; view: Compare; days: Day[]; enabled: (id: string) => boolean; inmet: Inmet | null;
  selected: string | null; onPick: (date: string) => void;
}) {
  // Sem escolha da pessoa: antes das 15h interessa hoje; depois, amanhã.
  const def = days[Number(view.times[view.now_index]?.slice(11, 13) ?? 0) < 15 ? 0 : 1] ?? days[0];
  const d = days.find((x) => x.date === selected) ?? def;
  const opts = days.slice(0, 4);
  if (d && !opts.includes(d)) opts.push(d); // dia escolhido lá embaixo, além dos 4 primeiros
  if (!d?.tmax) return null;
  const inst = new Map(view.models.map((m) => [m.id, m.institute]));
  const items = perModelDay(view, d.date, enabled).flatMap((m) =>
    m.tmax == null ? [] : [{ label: m.label, flag: FLAG[inst.get(m.id) ?? ""] ?? "eu", v: m.tmax }]);
  const inm = inmet?.days.find((x) => x.date === d.date);
  if (inm?.tmax != null) items.push({ label: "INMET", flag: "br", v: inm.tmax });
  const c = cluster(items, 1.5), r = Math.round;
  const inside = items.length - c.above.length - c.below.length;
  const name = (i: number) => { const k = days.indexOf(opts[i]); return k === 0 ? t.today : k === 1 ? t.s.tomorrow : `${weekday(opts[i].date, lang)} ${dayLabel(opts[i].date, lang).replace(/^\D+/, "")}`; };
  const sky = daySky(d), dry = rainWord(d.rain) === "none" && (sky === "clear" || sky === "partly" || sky === "cloudy");
  const skyText = `${SKY_WORD[lang][sky]}${dry ? (lang === "pt" ? " e sem chuva" : ", no rain") : ""}`;
  const idx = opts.indexOf(d);
  return (
    <section id="placar-dia" className="mt-6 scroll-mt-4" aria-labelledby="placar">
      <h2 id="placar" className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
        <span className="capitalize">{name(idx)}</span>: {r(d.tmax.value)}°, {skyText}
      </h2>
      <p className="mt-1 text-base text-muted">
        {t.s.scoreLine(inside, items.length, r(c.lo), r(c.hi))}
        {c.above.length > 0 && <> {t.s.scoreHot(c.above.length)}</>}
        {c.below.length > 0 && <> {t.s.scoreCold(c.below.length)}</>}
      </p>

      <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label={t.s.pickDay}>
        {opts.map((o, i) => (
          <button key={o.date} role="radio" aria-checked={i === idx} onClick={() => onPick(o.date)}
            className={`min-h-10 rounded-lg px-3.5 text-sm capitalize ${i === idx ? "bg-ink font-semibold text-bg" : "bg-surface-2 text-muted hover:text-ink"}`}>{name(i)}</button>
        ))}
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(124px,1fr))]">
        {items.map((it) => {
          const up = c.above.some((a) => a.label === it.label), down = c.below.some((b) => b.label === it.label);
          return (
            <li key={it.label} className={`flex items-center justify-between gap-2 rounded-xl border bg-surface px-3 py-2 sm:block sm:py-2.5 ${up ? "border-[color:var(--ww-low)]" : down ? "border-frost" : "border-line"}`}>
              <div className="min-w-0">
              <p className="flex items-center gap-1.5 whitespace-nowrap text-xs text-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/flags/${it.flag}.svg`} alt="" width={18} height={13} className="h-[13px] w-[18px] rounded-[2px] object-cover shadow-[0_0_0_0.5px_rgba(0,0,0,0.2)]" />
                {COUNTRY[lang][it.flag]}
              </p>
              <p className="mt-0.5 text-sm font-semibold leading-tight sm:mt-1 sm:truncate">{it.label}</p>
              </div>
              <p className={`shrink-0 font-display text-2xl font-extrabold tabular-nums ${up ? "text-[color:var(--ww-low)]" : down ? "text-frost" : ""}`}>
                {r(it.v)}°
                {up && <ArrowUp size={16} aria-label={t.s.hotter} className="ml-1 inline align-[2px]" />}
                {down && <ArrowDown size={16} aria-label={t.s.cooler} className="ml-1 inline align-[2px]" />}
              </p>
            </li>
          );
        })}
      </ul>
      {inm?.summary && <p className="mt-3 text-sm"><span className="font-semibold">{t.inmetName}:</span> {inm.summary}</p>}
      <p className="mt-3 flex items-start gap-1.5 text-sm text-muted"><Info size={16} aria-hidden="true" className="mt-0.5 shrink-0" />{t.s.promise}</p>
    </section>
  );
}
