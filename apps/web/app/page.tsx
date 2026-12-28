"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Chart from "./Chart";
import Search, { subtitle } from "./Search";
import { FavBar, FavButton, InstallApp, ThemeToggle, WebcamSection, WhyCompare, useFavorites, useTheme } from "./Extras";
import { compare, latestObs, type Compare, type LatestObs, type Mode, type Place, type Variable } from "@/lib/api";
import { dailySummary, seriesFor, type Day } from "@/lib/consensus";
import { agreementWord, ago, dayLabel, hour, num, weekday } from "@/lib/format";
import { dict, type Dict, type Lang } from "@/lib/i18n";
import { colorOf } from "@/lib/models";
import { askPosition, placeFromCoords } from "@/lib/geo";

// Cidade inicial enquanto o navegador não informa onde a pessoa está.
const BRASILIA: Place = { name: "Brasília", lat: -15.79, lon: -47.88, country_code: "BR", kind: "city", admin1: "Distrito Federal", country: "Brasil" };
const VARS: Variable[] = ["temp", "rain", "wind"];
const MODES: Mode[] = ["consensus", "median", "mean", "weighted"];
const RANGES = ["5", "10", "15"] as const;
type Range = (typeof RANGES)[number];

// Link compartilhável: ?lat=…&lon=…&name=…&kind=…
function placeFromUrl(): Place | null {
  const u = new URLSearchParams(window.location.search);
  const lat = Number(u.get("lat")), lon = Number(u.get("lon"));
  if (!u.get("lat") || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { name: u.get("name") || `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon, kind: (u.get("kind") as Place["kind"]) || "coordinate", sub: u.get("sub") || undefined };
}
function placeToUrl(p: Place) {
  const u = new URLSearchParams({ lat: String(p.lat), lon: String(p.lon), name: p.name, kind: p.kind ?? "city" });
  const sub = p.sub ?? [p.icao, p.admin1, p.country ?? p.country_code].filter(Boolean).join(", ");
  if (sub) u.set("sub", sub);
  window.history.replaceState(null, "", `?${u}`);
}

export default function Home() {
  const [lang, setLang] = useState<Lang>("pt");
  const t = dict[lang];
  const [place, setPlace] = useState<Place>(BRASILIA);
  const [copied, setCopied] = useState(false);
  const [obs, setObs] = useState<LatestObs | null>(null);
  const [mode, setMode] = useState<Mode>("consensus");
  const [variable, setVariable] = useState<Variable>("temp");
  const [range, setRange] = useState<Range>("5");
  const [data, setData] = useState<Compare | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [attempt, setAttempt] = useState(0);
  const [offline, setOffline] = useState(false);
  const [geo, setGeo] = useState<"idle" | "locating" | "denied">("idle");
  const fav = useFavorites();
  const { theme, toggle: toggleTheme } = useTheme();
  useEffect(() => {
    const up = () => setOffline(!navigator.onLine);
    up(); window.addEventListener("online", up); window.addEventListener("offline", up);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", up); };
  }, []);

  // Abre no lugar do link, se houver; senão em Brasília e já pede a localização.
  // Se a pessoa permitir, troca para a cidade dela (coordenada arredondada a ~1 km).
  useEffect(() => {
    let en = false;
    try {
      en = localStorage.getItem("ww-lang") === "en"; if (en) setLang("en");
      const r = localStorage.getItem("ww-range"); if (r === "10" || r === "15") setRange(r);
    } catch {}
    const fromUrl = placeFromUrl();
    if (fromUrl) { setPlace(fromUrl); return; }
    let live = true;
    setGeo("locating");
    askPosition().then(async (r) => {
      if (!live) return;
      if (r === "denied" || r === "failed") { setGeo(r === "denied" ? "denied" : "idle"); return; }
      const p = await placeFromCoords(r.lat, r.lon, dict[en ? "en" : "pt"], en ? "en" : "pt", 2);
      if (!live) return;
      setGeo("idle");
      setPlace((cur) => (cur === BRASILIA ? p : cur)); // não passa por cima de uma busca feita enquanto isso
    });
    return () => { live = false; };
  }, []);
  useEffect(() => { document.documentElement.lang = lang === "pt" ? "pt-BR" : "en"; }, [lang]);

  // A previsão é pedida uma vez por lugar; trocar o modo recalcula na tela, sem esperar a rede.
  useEffect(() => {
    let live = true;
    setErr(null); setData(null);
    compare(place, "consensus").then((d) => live && setData(d)).catch((e) => live && setErr(String(e.message ?? e)));
    return () => { live = false; };
  }, [place, attempt]);

  const elev = data?.location.elevation;
  useEffect(() => {
    let live = true;
    setObs(null);
    if (elev === undefined) return;
    latestObs(place.lat, place.lon, elev).then((o) => live && setObs(o)).catch(() => {});
    return () => { live = false; };
  }, [place, elev]);

  const enabled = useCallback((id: string) => !hidden.has(id), [hidden]);
  const toggle = (id: string) => setHidden((h) => {
    const n = new Set(h);
    if (n.has(id)) n.delete(id);
    else if (data && data.models.length - n.size > 1) n.add(id); // nunca esconder o último modelo
    return n;
  });

  // Período escolhido: o gráfico e os cartões usam só os primeiros N dias (a API já trouxe 15).
  const view = useMemo<Compare | null>(() => {
    if (!data) return null;
    const k = Math.min(data.times.length, (Number(range) * 24) / data.step_hours);
    return { ...data, times: data.times.slice(0, k), models: data.models.map((m) => ({
      ...m, values: Object.fromEntries(Object.entries(m.values).map(([v, a]) => [v, a?.slice(0, k)])) as typeof m.values })) };
  }, [data, range]);
  const n = view?.times.length ?? 0;
  const cons = useMemo(() => (view ? seriesFor(view.models, variable, mode, enabled, n) : []), [view, variable, mode, enabled, n]);
  const temps = useMemo(() => (data ? seriesFor(data.models, "temp", mode, enabled, data.times.length) : []), [data, mode, enabled]);
  const days = useMemo(() => (view ? dailySummary(view.times, view.models, mode, enabled) : []), [view, mode, enabled]);
  const groupsOn = useMemo(() => new Set(data?.models.filter((m) => enabled(m.id)).map((m) => m.group)).size, [data, enabled]);

  function choose(p: Place) { setPlace(p); setHidden(new Set()); setGeo("idle"); placeToUrl(p); }
  function changeRange(r: Range) { setRange(r); try { localStorage.setItem("ww-range", r); } catch {} }
  function changeLang(l: Lang) { setLang(l); try { localStorage.setItem("ww-lang", l); } catch {} }
  async function share() {
    placeToUrl(place);
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  }

  return (
    <main className="overflow-x-clip">
      <header className="brand-rule bg-hero text-ink">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
          <a href="/" className="mr-auto flex min-w-0 items-center gap-3" aria-label="WORLD WEATHER — início">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {/* Fundo cinza-claro + sombra leve: o círculo branco do centro aparece também no tema claro */}
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface-2 sm:h-12 sm:w-12" aria-hidden="true">
              <img src="/logo.svg" alt="" width={36} height={36} className="logo-lift h-8 w-8 sm:h-9 sm:w-9" />
            </span>
            <span className="min-w-0 font-display text-xl font-extrabold leading-none tracking-tight sm:text-2xl">
              WORLD WEATHER
              <span className="mt-1 block font-sans text-xs font-normal tracking-normal text-muted">{t.tagline}</span>
            </span>
          </a>
          <div className="order-last flex w-full min-w-0 sm:order-none sm:w-auto sm:flex-1 sm:justify-end"><Search t={t} lang={lang} onPick={choose} /></div>
          <InstallApp t={t} />
          <ThemeToggle t={t} theme={theme} onToggle={toggleTheme} />
          <div className="flex overflow-hidden rounded-lg border border-line-strong" role="group" aria-label="Idioma / Language">
            {(["pt", "en"] as Lang[]).map((l) => (
              <button key={l} aria-pressed={lang === l} onClick={() => changeLang(l)}
                className={`h-11 min-w-12 ${lang === l ? "bg-primary font-semibold text-on-primary" : "text-muted hover:text-ink"}`}>{l.toUpperCase()}</button>
            ))}
          </div>
        </div>
      </header>
      <FavBar t={t} favs={fav.favs} current={place} onPick={choose} onRemove={fav.remove} />
      {offline && <p role="status" className="bg-warning-solid px-4 py-2 text-center text-sm font-semibold text-[#1f1400]">{t.offline}</p>}

      <section className="border-b border-line bg-hero pb-10 text-ink">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-4 sm:px-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <div className="min-w-0">
            <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">{place.name}</h1>
            <p className="mt-1 text-sm text-muted">{subtitle(place, t) || `${place.lat.toFixed(2)}, ${place.lon.toFixed(2)}`}</p>
            {geo !== "idle" && place === BRASILIA && (
              <p role="status" className="mt-2 flex items-center gap-2 text-sm text-muted">
                {geo === "locating" && <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-primary motion-reduce:animate-none" aria-hidden="true" />}
                {geo === "locating" ? t.autoLocating : t.autoDenied}
              </p>
            )}
            {err ? <ErrorBox t={t} err={err} onRetry={() => setAttempt((a) => a + 1)} />
              : !data ? <Skeleton t={t} />
              : <Now t={t} lang={lang} data={data} temps={temps} day={days[0]} obs={obs} />}
            <div className="mt-2 flex flex-wrap items-center gap-4">
              <FavButton t={t} on={fav.isFav(place)} onClick={() => fav.toggle(place)} />
              <button onClick={share} className="mt-3 min-h-10 text-sm text-muted underline decoration-line underline-offset-4 hover:text-ink">{copied ? `✓ ${t.copied}` : t.share}</button>
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <Seg label={t.varLabel} items={VARS} value={variable} onChange={setVariable} text={(v) => t[v]} />
              <Seg label={t.modeLabel} items={MODES} value={mode} onChange={setMode} text={(m) => t[m]} />
              <Seg label={t.rangeLabel} items={[...RANGES]} value={range} onChange={changeRange} text={(r) => t.rangeDays(Number(r))} />
            </div>
            <p className="mt-2 min-h-10 text-sm text-muted" aria-live="polite">{t.modeHelp[mode]}</p>
            <h2 className="mt-3 text-sm font-semibold">{t.chartTitle[variable]}</h2>
            {view && <Chart data={view} variable={variable} label={t[mode]} nowIndex={view.now_index} cons={cons} enabled={enabled} lang={lang} title={t.chartTitle[variable]} theme={theme} />}
            {!data && !err && <div className="mt-2 h-[320px] animate-pulse rounded-lg bg-surface-2 sm:h-[380px]" />}
            {view && <Legend t={t} data={view} enabled={enabled} toggle={toggle} reset={() => setHidden(new Set())} />}
            <p className="mt-3 text-xs text-muted">{t.chartHelp}</p>
          </div>
        </div>
      </section>

      {data && <WhyCompare t={t} lang={lang} data={data} place={place} />}

      {data && (
        <>
          <section className="mx-auto max-w-[1240px] px-4 pt-10 sm:px-5">
            <h2 className="font-display text-2xl font-extrabold">{t.daysTitle}</h2>
            <p className="mt-1 text-sm text-muted">{t.daysHelp}{range !== "5" && <> {t.rangeHelp}</>}</p>
            <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {days.map((d, i) => <DayCard key={d.date} t={t} lang={lang} d={d} first={i === 0} groupsOn={groupsOn} />)}
            </ol>
          </section>

          <WebcamSection t={t} lang={lang} place={place} />

          <section className="mx-auto max-w-[1240px] px-4 pt-12 sm:px-5">
            <h2 className="font-display text-2xl font-extrabold">{t.tableTitle}</h2>
            <p className="mt-1 text-sm text-muted">{t.tableHelp}</p>
            <ModelTable t={t} lang={lang} data={data} enabled={enabled} toggle={toggle} />
          </section>
        </>
      )}

      <section className="mx-auto max-w-[1240px] px-4 py-12 sm:px-5">
        <h2 className="font-display text-2xl font-extrabold">{t.howTitle}</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {t.how.map(([q, a]) => (
            <details key={q} className="group rounded-lg border border-line bg-surface p-4">
              <summary className="cursor-pointer list-none font-semibold marker:hidden">
                <span className="mr-2 inline-block transition-transform group-open:rotate-90" aria-hidden="true">›</span>{q}
              </summary>
              <p className="mt-2 text-sm text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-line">
        <p className="mx-auto max-w-[1240px] px-4 py-6 text-xs text-muted sm:px-5">{t.sources}</p>
      </footer>
    </main>
  );
}

function Seg<T extends string>({ label, items, value, onChange, text }: { label: string; items: T[]; value: T; onChange: (v: T) => void; text: (v: T) => string }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs text-muted">{label}</p>
      <div className="flex flex-wrap rounded-lg bg-surface-2 p-1" role="radiogroup" aria-label={label}>
        {items.map((i) => (
          <button key={i} role="radio" aria-checked={value === i} onClick={() => onChange(i)}
            className={`min-h-10 rounded-md px-3 text-sm transition-colors ${value === i ? "bg-primary font-semibold text-on-primary" : "text-muted hover:bg-surface hover:text-ink"}`}>{text(i)}</button>
        ))}
      </div>
    </div>
  );
}

function Now({ t, lang, data, temps, day, obs }: { t: Dict; lang: Lang; data: Compare; temps: ReturnType<typeof seriesFor>; day?: Day; obs: LatestObs | null }) {
  const i = data.now_index, now = temps[i];
  const from = data.times[i], to = data.times[i + 1];
  const next = temps.slice(i, i + Math.round(48 / data.step_hours)).filter(Boolean);
  const ag = next.length ? Math.round(next.reduce((s, c) => s + c!.agreement, 0) / next.length) : null;
  return (
    <div className="mt-6">
      <p className="text-sm font-semibold text-muted">{t.nowTitle} · {t.between} {hour(from, lang)}{to ? ` ${t.to} ${hour(to, lang)}` : ""}</p>
      <p className="font-display text-8xl font-extrabold leading-none">{now ? `${Math.round(now.value)}°` : "–"}</p>
      {day && (
        <p className="mt-3 text-base">
          {t.max} <b>{num(day.tmax?.value, lang)}°</b> · {t.min} <b>{num(day.tmin?.value, lang)}°</b>
          {day.rain && <> · {num((day.rain.rain_prob ?? 0) * 100, lang)}% {t.rainChance}</>}
        </p>
      )}
      {obs?.observation?.temp_c != null && obs.station && <ObsLine t={t} lang={lang} o={obs} forecast={now?.value} />}
      {ag != null && now && (
        <div className="mt-4 rounded-lg bg-surface-2 p-3">
          <div className="flex items-baseline justify-between text-sm"><span>{t.agreement}</span><b>{ag}/100 · {agreementWord(ag, lang)}</b></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={ag} aria-label={t.agreement}>
            <div className="h-full rounded-full" style={{ width: `${ag}%`, background: ag >= 75 ? "var(--ww-good)" : ag >= 50 ? "var(--ww-mid)" : "var(--ww-low)" }} />
          </div>
          <p className="mt-2 text-xs text-muted">{t.agreeSentence(agreementWord(ag, lang), now.n_models, now.n_groups)}</p>
        </div>
      )}
    </div>
  );
}

function ObsLine({ t, lang, o, forecast }: { t: Dict; lang: Lang; o: LatestObs; forecast?: number }) {
  const ob = o.observation!, st = o.station!;
  const diff = forecast != null && ob.temp_c != null ? forecast - ob.temp_c : null;
  return (
    <p className="mt-3 rounded-lg border border-line px-3 py-2 text-sm" title={ob.raw}>
      <b>{t.observed}: {Math.round(ob.temp_c!)}°</b> {t.obsAt} {st.iata ?? st.icao} · {ago(ob.observed_utc, lang)}
      {diff != null && <span className="text-muted"> · {t.obsDiff} {diff > 0 ? "+" : ""}{num(diff, lang, 1)}°</span>}
    </p>
  );
}

function Legend({ t, data, enabled, toggle, reset }: { t: Dict; data: Compare; enabled: (id: string) => boolean; toggle: (id: string) => void; reset: () => void }) {
  const anyHidden = data.models.some((m) => !enabled(m.id));
  return (
    <div className="mt-3" role="group" aria-label={t.legendLabel}>
      <div className="flex flex-wrap gap-2">
        {data.models.map((m) => (
          <button key={m.id} aria-pressed={enabled(m.id)} onClick={() => toggle(m.id)}
            className={`flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs transition ${enabled(m.id) ? "border-line-strong text-ink" : "border-dashed border-line-strong text-muted opacity-60"}`}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: enabled(m.id) ? colorOf(m.id) : "transparent", border: `2px solid ${colorOf(m.id)}` }} />
            {m.institute} · {m.name}
          </button>
        ))}
        {anyHidden && <button onClick={reset} className="min-h-9 px-2 text-xs text-muted underline underline-offset-4 hover:text-ink">{t.allModels}</button>}
      </div>
    </div>
  );
}

function DayCard({ t, lang, d, first, groupsOn }: { t: Dict; lang: Lang; d: Day; first: boolean; groupsOn: number }) {
  const p = d.rain?.rain_prob ?? 0;
  const ag = d.tmax && d.tmin ? Math.round((d.tmax.agreement + d.tmin.agreement) / 2) : null;
  const ng = d.tmax?.n_groups ?? 0, few = ng > 0 && ng < 3; // com 1–2 institutos, "concordância" não diz nada
  return (
    <li className={`rounded-xl border p-4 ${first ? "border-primary bg-surface shadow-card" : "border-line-strong"}`}>
      <p className="text-sm font-semibold capitalize">{first ? t.today : weekday(d.date, lang)} <span className="font-normal text-muted">{dayLabel(d.date, lang).replace(/^\D+/, "")}</span></p>
      <p className="mt-2 font-display text-3xl font-extrabold">{num(d.tmax?.value, lang)}° <span className="text-lg font-semibold text-muted">{num(d.tmin?.value, lang)}°</span></p>
      <p className="mt-2 text-sm">{t.rain}: {num(p * 100, lang)}% · {num(d.rain?.value, lang, 1)} mm</p>
      <p className="text-sm text-muted">{t.windMax} {num(d.wind?.value, lang)} km/h</p>
      {few ? <p className="mt-2 text-xs font-semibold text-warning">{t.fewModels}</p>
        : ag != null && <p className="mt-2 text-xs text-muted">{t.agreement} {agreementWord(ag, lang)}</p>}
      {ng > 0 && ng < groupsOn && <p className="text-xs text-muted">{t.institutes(ng, groupsOn)}</p>}
    </li>
  );
}

function ModelTable({ t, lang, data, enabled, toggle }: { t: Dict; lang: Lang; data: Compare; enabled: (id: string) => boolean; toggle: (id: string) => void }) {
  const today = data.times[0]?.slice(0, 10);
  const idx = data.times.flatMap((x, i) => (x.startsWith(today) ? [i] : []));
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="text-left text-xs text-muted">
          <tr><th className="p-2">{t.use}</th><th className="p-2">{t.institute}</th><th className="p-2">{t.model}</th><th className="p-2">{t.resolution}</th><th className="p-2">{t.horizon}</th><th className="p-2">{t.updated}</th><th className="p-2 text-right">{t.todayMax}</th></tr>
        </thead>
        <tbody>
          {data.models.map((m) => {
            const hrs = m.run_time ? (Date.now() - Date.parse(m.run_time)) / 3.6e6 : null;
            const state = hrs == null ? "none" : hrs > 30 ? "stale" : "fresh";
            const maxT = Math.max(...idx.map((i) => m.values.temp?.[i]).filter((v): v is number => v != null));
            const last = (m.values.temp ?? []).reduce((acc: number, v, i) => (v != null ? i : acc), -1);
            const reach = last < 0 ? null : Math.floor(((last + 1) * data.step_hours) / 24);
            return (
              <tr key={m.id} className={`border-t border-line ${enabled(m.id) ? "" : "opacity-50"}`}>
                <td className="p-2"><input type="checkbox" className="h-5 w-5 accent-primary" checked={enabled(m.id)} onChange={() => toggle(m.id)} aria-label={`${m.institute} ${m.name}`} /></td>
                <td className="p-2"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: colorOf(m.id) }} />{m.institute}</td>
                <td className="p-2">{m.name}{m.kind === "ai" && <span className="ml-2 rounded bg-surface-2 px-1.5 text-[11px] font-semibold text-muted">IA</span>}</td>
                <td className="p-2 text-muted">{m.resolution}</td>
                <td className="p-2 tabular-nums">{reach ? t.horizonDays(reach) : "–"}</td>
                <td className="p-2">
                  {m.run_time ? ago(m.run_time, lang) : "–"}{" "}
                  <span className={`ml-1 rounded px-1.5 py-0.5 text-[11px] font-semibold ${state === "fresh" ? "bg-success-bg text-success" : state === "stale" ? "bg-warning-bg text-warning" : "bg-surface-2 text-muted"}`}>
                    {state === "fresh" ? t.fresh : state === "stale" ? t.stale : t.noRun}
                  </span>
                </td>
                <td className="p-2 text-right font-semibold tabular-nums">{Number.isFinite(maxT) ? `${num(maxT, lang, 1)}°` : "–"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {Object.keys(data.unavailable).length > 0 && (
        <p className="mt-2 text-xs text-muted">{Object.keys(data.unavailable).join(", ")}: {t.unavailable}</p>
      )}
    </div>
  );
}

function Skeleton({ t }: { t: Dict }) {
  return (
    <div className="mt-6" aria-busy="true">
      <p className="text-sm text-muted">{t.loading}</p>
      <div className="mt-2 h-24 w-40 animate-pulse rounded-lg bg-surface-2" />
      <div className="mt-4 h-20 animate-pulse rounded-lg bg-surface-2" />
    </div>
  );
}

function ErrorBox({ t, err, onRetry }: { t: Dict; err: string; onRetry: () => void }) {
  return (
    <div role="alert" className="mt-6 rounded-lg bg-surface-2 p-4">
      <p className="font-semibold">{t.error}</p>
      <p className="mt-1 text-sm text-muted">{err}</p>
      <button onClick={onRetry} className="mt-3 min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover">{t.retry}</button>
    </div>
  );
}
