"use client";

/**
 * Ao vivo nas capitais: uma câmera do YouTube por capital, agrupadas por região.
 *
 * Decisões (NN/g):
 * - agrupar por região com títulos e permitir filtrar: lista longa fica fácil de varrer;
 * - o cartão inteiro da imagem abre o vídeo (alvo grande); "Previsão" é um link separado, com texto;
 * - o que ainda está carregando aparece como esqueleto no lugar certo, sem a página pular;
 * - capitais sem transmissão não somem em silêncio: ficam listadas, com link para a previsão.
 */
import { CloudSun, Globe, Play, Video } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import Header from "../Header";
import SiteFooter from "../SiteFooter";
import { Player, useTheme, type PlayerItem } from "../Extras";
import { capitalsLive, type CapitalLive, type CapitalsLive, type Place } from "@/lib/api";
import { dict, type Dict, type Lang } from "@/lib/i18n";
import { CITIES, cityHref } from "@/lib/cities";

const REGIONS = ["americas", "europe", "asia", "africa_me"] as const;
type Region = (typeof REGIONS)[number];
const MAX_POLLS = 8;

function forecastHref(c: CapitalLive, name: string, country: string) {
  const page = CITIES.find((x) => x.capital_id === c.id); // toda capital tem página própria de previsão
  if (page) return cityHref(page);
  const q = new URLSearchParams({ lat: String(c.lat), lon: String(c.lon), name, kind: "city", sub: country, cc: c.country_code });
  return `/?${q}`;
}

export default function LivePage() {
  const [lang, setLang] = useState<Lang>("pt");
  const t = dict[lang];
  const { theme, toggle: toggleTheme } = useTheme();
  const [data, setData] = useState<CapitalsLive | null>(null);
  const [failed, setFailed] = useState(false);
  const [region, setRegion] = useState<Region | "all">("all");
  const [open, setOpen] = useState<PlayerItem | null>(null);

  useEffect(() => {
    try { if (localStorage.getItem("ww-lang") === "en") setLang("en"); } catch {}
  }, []);
  function changeLang(l: Lang) { setLang(l); try { localStorage.setItem("ww-lang", l); } catch {} }

  // Capitais ainda não buscadas chegam aos poucos: pede de novo enquanto houver pendentes.
  useEffect(() => {
    let on = true, polls = 0;
    const load = () => capitalsLive().then((r) => {
      if (!on) return;
      setData(r);
      if (r.available && r.pending > 0 && !r.paused && !r.budget_exhausted && ++polls < MAX_POLLS) setTimeout(load, 1200);
    }).catch(() => on && setFailed(true));
    load();
    return () => { on = false; };
  }, []);

  const countries = useMemo(() => {
    try { return new Intl.DisplayNames([lang === "pt" ? "pt-BR" : "en"], { type: "region" }); } catch { return null; }
  }, [lang]);
  const nameOf = (c: CapitalLive) => (lang === "pt" ? c.name_pt : c.name_en);
  const countryOf = (c: CapitalLive) => countries?.of(c.country_code) ?? c.country_code;
  const collator = useMemo(() => new Intl.Collator(lang === "pt" ? "pt-BR" : "en"), [lang]);

  const caps = data?.available ? data.capitals : [];
  const byRegion = useMemo(() => {
    const m = new Map<Region, CapitalLive[]>(REGIONS.map((r) => [r, []]));
    for (const c of caps) m.get(c.region)?.push(c);
    for (const list of m.values()) list.sort((a, b) => collator.compare(nameOf(a), nameOf(b)));
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caps, collator, lang]);
  const liveN = (list: CapitalLive[]) => list.filter((c) => c.cam).length;
  const loading = !data && !failed;
  const shown = region === "all" ? REGIONS : [region];

  const pickFromSearch = useCallback((p: Place) => {
    const q = new URLSearchParams({ lat: String(p.lat), lon: String(p.lon), name: p.name, kind: p.kind ?? "city" });
    const sub = p.sub ?? [p.admin1, p.country].filter(Boolean).join(", ");
    if (sub) q.set("sub", sub);
    if (p.country_code) q.set("cc", p.country_code);
    window.location.href = `/?${q}`;
  }, []);

  return (
    <div className="min-h-dvh">
      <Header t={t} lang={lang} onLang={changeLang} theme={theme} onTheme={toggleTheme} onPick={pickFromSearch} active="live" />
      <main className="mx-auto max-w-[1240px] border-t border-line px-4 pb-16 sm:px-5">
        <h1 className="flex items-center gap-2.5 pt-6 font-display text-3xl font-extrabold tracking-tight"><Video size={30} aria-hidden="true" className="text-live" />{t.capsTitle}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">{t.capsHelp}</p>

        {/* Filtro por região: botões de alternância, com quantas estão ao vivo em cada uma */}
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={t.capsRegionLabel}>
          {(["all", ...REGIONS] as const).map((r) => {
            const n = r === "all" ? liveN(caps) : liveN(byRegion.get(r) ?? []);
            const on = region === r;
            return (
              <button key={r} aria-pressed={on} onClick={() => setRegion(r)}
                className={`min-h-11 rounded-full border px-4 text-sm ${on ? "border-primary bg-primary font-semibold text-on-primary" : "border-line-strong bg-surface text-ink hover:bg-surface-2"}`}>
                {r === "all" && <Globe size={16} aria-hidden="true" className="-ml-1 mr-1.5 inline align-[-3px]" />}{r === "all" ? t.capsAll : t.capsRegions[r]}
                {data?.available && <span className={`ml-1.5 tabular-nums ${on ? "" : "text-muted"}`}>{n}</span>}
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-sm text-muted" aria-live="polite">
          {loading ? t.capsLoading
            : failed || !data?.available ? t.capsOff
            : data.pending > 0 ? `${t.capsCount(liveN(caps), caps.length)} · ${data.paused ? t.capsSoon : t.capsLoading}`
            : t.capsCount(liveN(caps), caps.length)}
        </p>


        {loading && <Skeleton n={8} />}

        {data?.available && shown.map((r) => {
          const list = byRegion.get(r) ?? [];
          // Em pausa (limite do YouTube), as que faltam não ficam "carregando" para sempre: vão para "Ainda sem resultado".
          const paused = !!data.paused;
          const live = list.filter((c) => c.cam), wait = paused ? [] : list.filter((c) => c.pending);
          const later = paused ? list.filter((c) => c.pending) : [], none = list.filter((c) => !c.cam && !c.pending);
          return (
            <section key={r} aria-labelledby={`r-${r}`} className="mt-8">
              <h2 id={`r-${r}`} className="font-display text-xl font-extrabold">{t.capsRegions[r]}</h2>
              {(live.length > 0 || wait.length > 0) && (
                <ul className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                  {live.map((c) => <Card key={c.id} t={t} c={c} name={nameOf(c)} country={countryOf(c)} onOpen={setOpen} />)}
                  {wait.map((c) => <li key={c.id} aria-hidden="true"><div className="aspect-video animate-pulse rounded-xl bg-surface-2" /><div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-surface-2" /></li>)}
                </ul>
              )}
              {later.length > 0 && <Others t={t} title={t.capsLater} help={t.capsLaterHelp} list={later} nameOf={nameOf} countryOf={countryOf} />}
              {none.length > 0 && <Others t={t} title={t.capsNone} help={t.capsNoneHelp} list={none} nameOf={nameOf} countryOf={countryOf} />}
            </section>
          );
        })}

        <p className="mt-10 max-w-3xl text-xs text-muted">{t.capsAuto} {t.liveCredit}</p>
      </main>
      <SiteFooter lang={lang} />
      {open && <Player t={t} open={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Card({ t, c, name, country, onOpen }: { t: Dict; c: CapitalLive; name: string; country: string; onOpen: (p: PlayerItem) => void }) {
  const cam = c.cam!;
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card">
      <button className="group relative block w-full text-left" aria-label={t.capsWatch(name)}
        onClick={() => onOpen({ title: `${name} — ${cam.title}`, src: cam.embed, page: cam.url, pageLabel: t.liveOpen, credit: t.liveCredit })}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {cam.thumbnail ? <img src={cam.thumbnail} alt="" loading="lazy" className="aspect-video w-full bg-surface-2 object-cover transition group-hover:opacity-90" />
          : <div className="aspect-video w-full bg-surface-2" />}
        <span className="absolute left-2 top-2 rounded bg-live px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-white">{t.liveBadge}</span>
        {cam.viewers != null && <span className="absolute bottom-1.5 right-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[11px] text-white sm:bottom-2 sm:right-2">{t.liveViewers(cam.viewers)}</span>}
        <span className="absolute inset-0 m-auto flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white opacity-90 group-hover:opacity-100 sm:h-12 sm:w-12" aria-hidden="true">
          <Play size={20} fill="currentColor" aria-hidden="true" />
        </span>
      </button>
      <div className="flex flex-1 flex-col p-2.5 sm:p-3">
        <p className="font-semibold leading-tight">{name}<span className="block text-sm font-normal text-muted sm:inline"><span className="hidden sm:inline"> · </span>{country}</span></p>
        <p className="mt-1 hidden text-xs text-muted sm:line-clamp-1" title={cam.title}>{cam.title}</p>
        <a href={forecastHref(c, name, country)} className="mt-auto inline-flex min-h-10 items-center gap-1.5 pt-2 text-sm font-medium text-primary underline underline-offset-4">
          <CloudSun size={16} aria-hidden="true" />{t.capsForecast}
        </a>
      </div>
    </li>
  );
}

function Others({ t, title, help, list, nameOf, countryOf }: {
  t: Dict; title: string; help: string; list: CapitalLive[]; nameOf: (c: CapitalLive) => string; countryOf: (c: CapitalLive) => string;
}) {
  return (
    <div className="mt-4 rounded-xl border border-line bg-surface p-4 text-sm">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-muted">{help}</p>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
        {list.map((c) => (
          <a key={c.id} href={forecastHref(c, nameOf(c), countryOf(c))} className="inline-flex min-h-8 items-center text-primary underline underline-offset-4">
            {nameOf(c)}
          </a>
        ))}
      </p>
    </div>
  );
}

function Skeleton({ n }: { n: number }) {
  return (
    <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <div key={i} className="aspect-video animate-pulse rounded-xl bg-surface-2" />)}
    </div>
  );
}
