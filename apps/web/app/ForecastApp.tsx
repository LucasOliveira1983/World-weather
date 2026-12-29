"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Chart from "./Chart";
import Header from "./Header";
import { subtitle } from "./Search";
import { FavBar, FavButton, WebcamSection, WhyCompare, useFavorites, useTheme } from "./Extras";
import { compare, inmetForecast, latestObs, type Compare, type Inmet, type LatestObs, type Mode, type Place, type Variable } from "@/lib/api";
import { dailySummary, seriesFor, type DailyExtra, type Day } from "@/lib/consensus";
import { agreementWord, ago, dayLabel, hour, num, weekday } from "@/lib/format";
import { dict, type Dict, type Lang } from "@/lib/i18n";
import { colorOf } from "@/lib/models";
import { askPosition, placeFromCoords } from "@/lib/geo";
import { cityForPlace, cityHref } from "@/lib/cities";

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
  return { name: u.get("name") || `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon, kind: (u.get("kind") as Place["kind"]) || "coordinate",
    sub: u.get("sub") || undefined, country_code: u.get("cc")?.toUpperCase().slice(0, 2) || undefined };
}
function placeQuery(p: Place) {
  const u = new URLSearchParams({ lat: String(p.lat), lon: String(p.lon), name: p.name, kind: p.kind ?? "city" });
  const sub = p.sub ?? [p.icao, p.admin1, p.country ?? p.country_code].filter(Boolean).join(", ");
  if (sub) u.set("sub", sub);
  if (p.country_code) u.set("cc", p.country_code);
  return u.toString();
}
function placeToUrl(p: Place) {
  window.history.replaceState(null, "", `?${placeQuery(p)}`);
}

const INMET_ID = "inmet";
const INMET_COLOR = "#7c8a1e";

/**
 * A previsão comparada de um lugar. Na página inicial abre no lugar do link, na cidade de quem acessa
 * ou em Brasília; nas páginas de cidade (/previsao/<cidade>) abre direto nela (`initialPlace`) e mostra,
 * antes do rodapé, o resumo escrito que vem pronto do servidor (`below`).
 */
export default function ForecastApp({ initialPlace, below }: { initialPlace?: Place; below?: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("pt");
  const t = dict[lang];
  const [place, setPlace] = useState<Place>(initialPlace ?? BRASILIA);
  const [copied, setCopied] = useState(false);
  const [obs, setObs] = useState<LatestObs | null>(null);
  const [mode, setMode] = useState<Mode>("consensus");
  const [variable, setVariable] = useState<Variable>("temp");
  const [range, setRange] = useState<Range>("5");
  const [data, setData] = useState<Compare | null>(null);
  const [inmet, setInmet] = useState<Inmet | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [attempt, setAttempt] = useState(0);
  const [offline, setOffline] = useState(false);
  const [showModeHelp, setShowModeHelp] = useState(false);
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
      const off = JSON.parse(localStorage.getItem("ww-off") ?? "[]"); if (Array.isArray(off)) setHidden(new Set(off));
    } catch {}
    if (initialPlace) return; // página de cidade: o lugar já vem definido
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { document.documentElement.lang = lang === "pt" ? "pt-BR" : "en"; }, [lang]);

  // A previsão é pedida uma vez por lugar; trocar o modo recalcula na tela, sem esperar a rede.
  useEffect(() => {
    let live = true;
    setErr(null); setData(null);
    compare(place, "consensus").then((d) => live && setData(d)).catch((e) => live && setErr(String(e.message ?? e)));
    return () => { live = false; };
  }, [place, attempt]);

  // INMET: previsão oficial, só para municípios do Brasil.
  useEffect(() => {
    let live = true;
    setInmet(null);
    const br = place.country_code === "BR" || /\bBrasil\b|\bBrazil\b/.test(place.sub ?? "") || place === BRASILIA;
    if (!br || place.kind === "coordinate" || place.kind === "airport" || place.name === t.myLocation) return;
    const admin1 = place.admin1 ?? place.sub?.split(/[,·]/)[0]?.trim();
    inmetForecast(place.name, admin1).then((r) => live && setInmet(r.available ? r : null)).catch(() => {});
    return () => { live = false; };
  }, [place, t.myLocation]);

  const elev = data?.location.elevation;
  useEffect(() => {
    let live = true;
    setObs(null);
    if (elev === undefined) return;
    latestObs(place.lat, place.lon, elev).then((o) => live && setObs(o)).catch(() => {});
    return () => { live = false; };
  }, [place, elev]);

  // Seleção livre: quais e quantos institutos quiser (inclusive nenhum). Fica salva no aparelho.
  const enabled = useCallback((id: string) => !hidden.has(id), [hidden]);
  const saveHidden = (h: Set<string>) => { setHidden(h); try { localStorage.setItem("ww-off", JSON.stringify([...h])); } catch {} };
  const allIds = useMemo(() => [...(data?.models.map((m) => m.id) ?? []), ...(inmet ? [INMET_ID] : [])], [data, inmet]);
  const toggle = (id: string) => { const n = new Set(hidden); if (n.has(id)) n.delete(id); else n.add(id); saveHidden(n); };
  const selectAll = () => saveHidden(new Set());
  const selectNone = () => saveHidden(new Set(allIds));

  // Período escolhido: o gráfico e os dias usam só os primeiros N dias (a API já trouxe 15).
  const view = useMemo<Compare | null>(() => {
    if (!data) return null;
    const k = Math.min(data.times.length, (Number(range) * 24) / data.step_hours);
    return { ...data, times: data.times.slice(0, k), models: data.models.map((m) => ({
      ...m, values: Object.fromEntries(Object.entries(m.values).map(([v, a]) => [v, a?.slice(0, k)])) as typeof m.values })) };
  }, [data, range]);
  const n = view?.times.length ?? 0;
  const inmetOn = !!inmet && enabled(INMET_ID);
  const extra = useMemo<DailyExtra[]>(() => (inmet && inmetOn ? [{ group: INMET_ID, days: Object.fromEntries(inmet.days.map((d) => [d.date, { tmax: d.tmax, tmin: d.tmin }])) }] : []), [inmet, inmetOn]);
  const cons = useMemo(() => (view ? seriesFor(view.models, variable, mode, enabled, n) : []), [view, variable, mode, enabled, n]);
  const temps = useMemo(() => (data ? seriesFor(data.models, "temp", mode, enabled, data.times.length) : []), [data, mode, enabled]);
  const days = useMemo(() => (view ? dailySummary(view.times, view.models, mode, enabled, extra) : []), [view, mode, enabled, extra]);
  const modelsOn = data?.models.filter((m) => enabled(m.id)).length ?? 0;
  const groupsOn = new Set(data?.models.filter((m) => enabled(m.id)).map((m) => m.group)).size + (inmetOn ? 1 : 0);

  function choose(p: Place) {
    if (initialPlace) { // numa página de cidade, outro lugar é outra página
      const c = cityForPlace(p);
      window.location.href = c ? cityHref(c) : `/?${placeQuery(p)}`;
      return;
    }
    setPlace(p); setGeo("idle"); placeToUrl(p);
  }
  function changeRange(r: Range) { setRange(r); try { localStorage.setItem("ww-range", r); } catch {} }
  function changeLang(l: Lang) { setLang(l); try { localStorage.setItem("ww-lang", l); } catch {} }
  async function share() {
    if (!initialPlace) placeToUrl(place);
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  }
  const mapHref = `/mapa?${new URLSearchParams({ lat: String(place.lat), lon: String(place.lon), z: "7", name: place.name, sub: subtitle(place, t) })}`;

  return (
    <main className="overflow-x-clip">
      <Header t={t} lang={lang} onLang={changeLang} theme={theme} onTheme={toggleTheme} onPick={choose} active="forecast" />
      <FavBar t={t} favs={fav.favs} current={place} onPick={choose} onRemove={fav.remove} />
      {offline && <p role="status" className="bg-warning-solid px-4 py-2 text-center text-sm font-semibold text-[#1f1400]">{t.offline}</p>}

      <section className="bg-hero pb-8 text-ink">
        <div className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-5">
          {/* Lugar e agora */}
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
            <div className="min-w-0">
              <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">{place.name}</h1>
              <p className="mt-1 text-sm text-muted">{subtitle(place, t) || `${place.lat.toFixed(2)}, ${place.lon.toFixed(2)}`}</p>
              {geo !== "idle" && place === BRASILIA && (
                <p role="status" className="mt-2 flex items-center gap-2 text-sm text-muted">
                  {geo === "locating" && <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-primary motion-reduce:animate-none" aria-hidden="true" />}
                  {geo === "locating" ? t.autoLocating : t.autoDenied}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 text-sm">
              <FavButton t={t} on={fav.isFav(place)} onClick={() => fav.toggle(place)} />
              <button onClick={share} className="min-h-11 text-muted underline decoration-line underline-offset-4 hover:text-ink">{copied ? `✓ ${t.copied}` : t.share}</button>
              <a href={mapHref} className="flex min-h-11 items-center text-muted underline decoration-line underline-offset-4 hover:text-ink">{t.seeOnMap}</a>
            </div>
          </div>
          {err ? <ErrorBox t={t} err={err} onRetry={() => setAttempt((a) => a + 1)} />
            : !data ? <Skeleton t={t} />
            : <Now t={t} lang={lang} data={data} temps={temps} day={days[0]} obs={obs} groupsOn={groupsOn} />}

          {/* Controles: um principal, dois menus compactos */}
          <div className="mt-8 flex flex-wrap items-end gap-x-6 gap-y-3">
            <Seg label={t.varLabel} items={VARS} value={variable} onChange={setVariable} text={(v) => t[v]} />
            <label className="text-xs text-muted">{t.rangeLabel}
              <select value={range} onChange={(e) => changeRange(e.target.value as Range)}
                className="mt-1 block h-10 rounded-lg border border-line-strong bg-surface pl-3 text-sm text-ink">
                {RANGES.map((r) => <option key={r} value={r}>{t.rangeDays(Number(r))}</option>)}
              </select>
            </label>
            <div className="text-xs text-muted">
              <label htmlFor="combine">{t.combineLabel}</label>
              <button onClick={() => setShowModeHelp((v) => !v)} aria-expanded={showModeHelp} aria-controls="mode-help"
                className="ml-2 underline underline-offset-2 hover:text-ink">{t.whatIsThis}</button>
              <select id="combine" value={mode} onChange={(e) => setMode(e.target.value as Mode)}
                className="mt-1 block h-10 rounded-lg border border-line-strong bg-surface pl-3 text-sm text-ink">
                {MODES.map((m) => <option key={m} value={m}>{t[m]}</option>)}
              </select>
            </div>
          </div>
          {showModeHelp && <p id="mode-help" className="mt-2 max-w-2xl text-sm text-muted">{t.modeHelp[mode]}</p>}

          {/* Institutos: escolha livre */}
          {data && <Institutes t={t} data={data} inmet={inmet} enabled={enabled} toggle={toggle} all={selectAll} none={selectNone} />}

          {/* Gráfico */}
          <h2 className="mt-6 text-sm font-semibold">{t.chartTitle[variable]}</h2>
          {view && modelsOn > 0 && <Chart data={view} variable={variable} label={t[mode]} nowIndex={view.now_index} cons={cons} enabled={enabled} lang={lang} title={t.chartTitle[variable]} theme={theme} />}
          {view && modelsOn === 0 && (
            <div className="mt-2 flex h-[220px] items-center justify-center rounded-lg border border-dashed border-line-strong p-6 text-center text-sm text-muted">
              {inmetOn ? t.inmetOnly : t.pickOne}
            </div>
          )}
          {!data && !err && <div className="mt-2 h-[320px] animate-pulse rounded-lg bg-surface-2 sm:h-[380px]" />}
          {view && modelsOn > 0 && <p className="mt-2 text-xs text-muted">{t.chartHelp}</p>}
        </div>
      </section>

      {data && (
        <section className="mx-auto max-w-[1240px] px-4 pt-10 sm:px-5" aria-labelledby="days">
          <h2 id="days" className="font-display text-2xl font-extrabold">{t.daysTitle}</h2>
          <p className="mt-1 text-sm text-muted">{t.daysHelp}{range !== "5" && <> {t.rangeHelp}</>}</p>
          <DaysList t={t} lang={lang} days={days} inmet={inmetOn ? inmet : null} groupsOn={groupsOn} />
        </section>
      )}

      {data && <WebcamSection t={t} lang={lang} place={place} />}

      {/* Para quem quer saber mais: recolhido */}
      <section className="mx-auto max-w-[1240px] px-4 py-12 sm:px-5">
        <div className="divide-y divide-line border-y border-line">
          {data && (
            <More title={t.whyTitle}><WhyCompare t={t} lang={lang} data={data} place={place} /></More>
          )}
          {data && (
            <More title={t.detailsModels}>
              <p className="mt-2 text-sm text-muted">{t.tableHelp}</p>
              <ModelTable t={t} lang={lang} data={data} enabled={enabled} toggle={toggle} />
            </More>
          )}
          <More title={t.howTitle}>
            <dl className="mt-2 grid gap-4 md:grid-cols-2">
              {t.how.map(([q, a]) => <div key={q}><dt className="font-semibold">{q}</dt><dd className="mt-1 text-sm text-muted">{a}</dd></div>)}
            </dl>
          </More>
        </div>
      </section>

      {below}
      <footer className="border-t border-line">
        <p className="mx-auto max-w-[1240px] px-4 pt-6 text-sm sm:px-5">
          <a href="/previsao" className="text-primary underline underline-offset-4">{t.byCity}</a>
        </p>
        <p className="mx-auto max-w-[1240px] px-4 py-6 text-xs text-muted sm:px-5">{t.sources}{inmet && " · previsão oficial: INMET"}</p>
      </footer>
    </main>
  );
}

function More({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group py-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold marker:hidden">
        <span className="inline-block w-3 text-muted transition-transform group-open:rotate-90 motion-reduce:transition-none" aria-hidden="true">›</span>{title}
      </summary>
      {children}
    </details>
  );
}

function Seg<T extends string>({ label, items, value, onChange, text }: { label: string; items: T[]; value: T; onChange: (v: T) => void; text: (v: T) => string }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs text-muted">{label}</p>
      <div className="flex flex-wrap rounded-lg bg-surface-2 p-1" role="radiogroup" aria-label={label}>
        {items.map((i) => (
          <button key={i} role="radio" aria-checked={value === i} onClick={() => onChange(i)}
            className={`min-h-9 rounded-md px-3 text-sm transition-colors ${value === i ? "bg-primary font-semibold text-on-primary" : "text-muted hover:text-ink"}`}>{text(i)}</button>
        ))}
      </div>
    </div>
  );
}

/** Escolha de institutos: tocar liga/desliga; "Nenhum" e depois um = ver só aquele. */
function Institutes({ t, data, inmet, enabled, toggle, all, none }: {
  t: Dict; data: Compare; inmet: Inmet | null; enabled: (id: string) => boolean; toggle: (id: string) => void; all: () => void; none: () => void;
}) {
  const items = [
    ...data.models.map((m) => ({ id: m.id, label: m.institute, sub: m.name, color: colorOf(m.id), tag: m.kind === "ai" ? "IA" : null })),
    ...(inmet ? [{ id: INMET_ID, label: t.inmetName, sub: t.inmetModel, color: INMET_COLOR, tag: t.inmetTag }] : []),
  ];
  const on = items.filter((i) => enabled(i.id)).length;
  return (
    <div className="mt-6" role="group" aria-labelledby="inst-label">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <p id="inst-label" className="text-xs text-muted">{t.institutesLabel} <span className="tabular-nums">({on}/{items.length})</span></p>
        <button onClick={all} disabled={on === items.length} className="min-h-9 text-xs text-primary underline underline-offset-4 disabled:text-muted disabled:no-underline">{t.selectAll}</button>
        <button onClick={none} disabled={on === 0} className="min-h-9 text-xs text-primary underline underline-offset-4 disabled:text-muted disabled:no-underline">{t.selectNone}</button>
      </div>
      <div className="mt-1 flex flex-wrap gap-2">
        {items.map((i) => {
          const sel = enabled(i.id);
          return (
            <button key={i.id} role="checkbox" aria-checked={sel} onClick={() => toggle(i.id)} title={i.sub}
              className={`flex min-h-10 items-center gap-2 rounded-full border px-3 text-sm transition-colors ${sel ? "border-line-strong bg-surface text-ink" : "border-line text-muted hover:text-ink"}`}>
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: sel ? i.color : "transparent", boxShadow: `inset 0 0 0 2px ${i.color}` }} aria-hidden="true" />
              <span>{i.label}<span className="hidden text-muted sm:inline"> · {i.sub}</span></span>
              {i.tag && <span className="rounded bg-surface-2 px-1.5 text-[11px] font-semibold text-muted">{i.tag}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Now({ t, lang, data, temps, day, obs, groupsOn }: { t: Dict; lang: Lang; data: Compare; temps: ReturnType<typeof seriesFor>; day?: Day; obs: LatestObs | null; groupsOn: number }) {
  const i = data.now_index, now = temps[i];
  const from = data.times[i], to = data.times[i + 1];
  const next = temps.slice(i, i + Math.round(48 / data.step_hours)).filter(Boolean);
  const ag = next.length ? Math.round(next.reduce((s, c) => s + c!.agreement, 0) / next.length) : null;
  return (
    <div className="mt-5 flex flex-wrap items-end gap-x-8 gap-y-3">
      <div>
        <p className="text-sm text-muted">{t.nowTitle} · {t.between} {hour(from, lang)}{to ? ` ${t.to} ${hour(to, lang)}` : ""}</p>
        <p className="font-display text-7xl font-extrabold leading-none sm:text-8xl">{now ? `${Math.round(now.value)}°` : "–"}</p>
      </div>
      <div className="min-w-0 pb-1 text-sm">
        {day && (day.tmax || day.tmin) && (
          <p className="text-base">
            {t.max} <b>{num(day.tmax?.value, lang)}°</b> · {t.min} <b>{num(day.tmin?.value, lang)}°</b>
            {day.rain && <> · {num((day.rain.rain_prob ?? 0) * 100, lang)}% {t.rainChance}</>}
          </p>
        )}
        {now && groupsOn > 1 && ag != null && (
          <p className="mt-1 flex items-center gap-2 text-muted">
            <span className="inline-block h-1.5 w-16 overflow-hidden rounded-full bg-line" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={ag} aria-label={t.agreement}>
              <span className="block h-full rounded-full" style={{ width: `${ag}%`, background: ag >= 75 ? "var(--ww-good)" : ag >= 50 ? "var(--ww-mid)" : "var(--ww-low)" }} />
            </span>
            {t.agreeLine(agreementWord(ag, lang), now.n_groups)} ({ag}/100)
          </p>
        )}
        {now && groupsOn === 1 && <p className="mt-1 text-muted">{t.oneInstitute}</p>}
        {obs?.observation?.temp_c != null && obs.station && <ObsLine t={t} lang={lang} o={obs} forecast={now?.value} />}
      </div>
    </div>
  );
}

function ObsLine({ t, lang, o, forecast }: { t: Dict; lang: Lang; o: LatestObs; forecast?: number }) {
  const ob = o.observation!, st = o.station!;
  const diff = forecast != null && ob.temp_c != null ? forecast - ob.temp_c : null;
  return (
    <p className="mt-1 text-muted" title={ob.raw}>
      <span className="text-ink">{t.observed}: <b>{Math.round(ob.temp_c!)}°</b></span> {t.obsAt} {st.iata ?? st.icao} · {ago(ob.observed_utc, lang)}
      {diff != null && <> · {t.obsDiff} {diff > 0 ? "+" : ""}{num(diff, lang, 1)}°</>}
    </p>
  );
}

/** Próximos dias em linhas leves; o resumo do INMET entra em texto quando escolhido. */
function DaysList({ t, lang, days, inmet, groupsOn }: { t: Dict; lang: Lang; days: Day[]; inmet: Inmet | null; groupsOn: number }) {
  const byDate = new Map(inmet?.days.map((d) => [d.date, d]) ?? []);
  return (
    <ol className="mt-4 divide-y divide-line border-y border-line">
      {days.map((d, i) => {
        const p = d.rain?.rain_prob;
        const ag = d.tmax && d.tmin ? Math.round((d.tmax.agreement + d.tmin.agreement) / 2) : null;
        const ng = d.tmax?.n_groups ?? 0, few = ng > 0 && ng < 3;
        const inm = byDate.get(d.date);
        return (
          <li key={d.date} className="grid grid-cols-[minmax(76px,auto)_1fr_auto] items-baseline gap-x-4 gap-y-1 py-3 sm:grid-cols-[110px_120px_150px_1fr]">
            <p className="text-sm font-semibold capitalize">{i === 0 ? t.today : weekday(d.date, lang)} <span className="font-normal text-muted">{dayLabel(d.date, lang).replace(/^\D+/, "")}</span></p>
            <p className="font-display text-xl font-extrabold tabular-nums">{num(d.tmax?.value, lang)}° <span className="text-base font-semibold text-muted">{num(d.tmin?.value, lang)}°</span></p>
            <p className="text-right text-sm tabular-nums sm:text-left">{p != null ? <>{t.rain} {num(p * 100, lang)}%<span className="hidden text-muted sm:inline"> · {num(d.rain?.value, lang, 1)} mm</span></> : <span className="text-muted">–</span>}</p>
            <p className="col-span-3 text-xs text-muted sm:col-span-1 sm:text-sm">
              {inm?.summary && <span className="text-ink">{t.inmetName}: {inm.summary}{inm.tmax != null && ` (${inm.tmax}°/${inm.tmin}°)`}</span>}
              {inm?.summary && " · "}
              {few ? <span className="font-semibold text-warning">{t.fewModels}</span>
                : ag != null && groupsOn > 1 && <>{t.agreement} {agreementWord(ag, lang)}</>}
              {ng > 0 && ng < groupsOn && <> · {t.institutes(ng, groupsOn)}</>}
            </p>
          </li>
        );
      })}
    </ol>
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
    <div className="mt-5" aria-busy="true">
      <p className="text-sm text-muted">{t.loading}</p>
      <div className="mt-2 h-20 w-40 animate-pulse rounded-lg bg-surface-2" />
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
