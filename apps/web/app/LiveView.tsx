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
import { useEffect, useMemo, useState } from "react";
import Header from "./Header";
import SiteFooter from "./SiteFooter";
import { Player, useTheme, type PlayerItem } from "./Extras";
import { capitalsLive, type CapitalLive, type CapitalsLive } from "@/lib/api";
import type { Dict, Lang } from "@/lib/i18n";
import { CITIES, REGIONS, cityHref, cityName } from "@/lib/cities";
import { countryName } from "@/lib/format";
import { LOCALE } from "@/lib/lang";
import { openPlace, placeQuery } from "@/lib/place";
import { inAllLangs, pathOf } from "@/lib/routes";
import { say } from "@/lib/say";
import { useLang } from "@/lib/useLang";

type Region = (typeof REGIONS)[number];
const MAX_POLLS = 8;

const pageOf = (c: CapitalLive) => CITIES.find((x) => x.capital_id === c.id); // toda capital tem página própria de previsão

function forecastHref(c: CapitalLive, name: string, country: string, lang: Lang) {
  const page = pageOf(c);
  return page ? cityHref(page, lang) : `${pathOf("home", lang)}?${placeQuery({ lat: c.lat, lon: c.lon, name, kind: "city", sub: country, country_code: c.country_code }, lang)}`;
}

export default function LiveView() {
  const [lang, t] = useLang();
  const { theme, toggle: toggleTheme } = useTheme();
  const [data, setData] = useState<CapitalsLive | null>(null);
  const [failed, setFailed] = useState(false);
  const [region, setRegion] = useState<Region | "all">("all");
  const [open, setOpen] = useState<PlayerItem | null>(null);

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

  const nameOf = (c: CapitalLive) => { const page = pageOf(c); return page ? cityName(page, lang) : lang === "pt" ? c.name_pt : c.name_en; };
  const countryOf = (c: CapitalLive) => countryName(c.country_code, lang);
  const collator = useMemo(() => new Intl.Collator(LOCALE[lang]), [lang]);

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

  return (
    <div className="min-h-dvh">
      <Header t={t} lang={lang} alt={inAllLangs((l) => pathOf("ao-vivo", l))} theme={theme} onTheme={toggleTheme} onPick={(p) => openPlace(p, lang)} active="live" divider />
      <main id="conteudo" tabIndex={-1} className={`mx-auto max-w-[1240px] px-4 pb-16 outline-none sm:px-5 ${loading ? "min-h-dvh" : ""}`}>
        <h1 className="flex items-start gap-2.5 pt-6 font-display text-3xl font-extrabold leading-tight tracking-tight"><Video size={30} aria-hidden="true" className="mt-1 shrink-0 text-live-ink" />{t.capsTitle}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">{t.capsHelp}</p>

        {/* Filtro por região: botões de alternância, com quantas estão ao vivo em cada uma */}
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={t.capsRegionLabel}>
          {(["all", ...REGIONS] as const).map((r) => {
            const n = r === "all" ? liveN(caps) : liveN(byRegion.get(r) ?? []);
            const on = region === r;
            return (
              <button key={r} type="button" aria-pressed={on} onClick={() => setRegion(r)}
                className={`min-h-11 rounded-full border px-4 text-sm ${on ? "border-primary bg-primary font-semibold text-on-primary" : "border-line-strong bg-surface text-ink hover:bg-surface-2"}`}>
                {r === "all" && <Globe size={16} aria-hidden="true" className="-ml-1 mr-1.5 inline align-[-3px]" />}{r === "all" ? t.capsAll : t.capsRegions[r]}
                {/* o lugar do número já existe enquanto ele não chega: os botões não mudam de tamanho */}
                <span className={`ml-1.5 inline-block min-w-[2ch] text-left tabular-nums ${on ? "" : "text-muted"}`}>{data?.available ? n : ""}</span>
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-sm text-muted" aria-live="polite">
          {loading ? t.capsLoading
            : failed || !data?.available ? t.capsOff
            : data.pending > 0 ? `${say(t, t.capsCount, { n: liveN(caps), total: caps.length })} · ${data.paused ? t.capsSoon : t.capsLoading}`
            : say(t, t.capsCount, { n: liveN(caps), total: caps.length })}
        </p>

        {loading && <Skeleton n={12} />}

        {data?.available && shown.map((r) => {
          const list = byRegion.get(r) ?? [];
          // Em pausa (limite do YouTube), as que faltam não ficam "carregando" para sempre: vão para "Ainda sem resultado".
          const paused = !!data.paused;
          const live = list.filter((c) => c.cam), wait = paused ? [] : list.filter((c) => c.pending);
          const later = paused ? list.filter((c) => c.pending) : [], none = list.filter((c) => !c.cam && !c.pending);
          return (
            <section key={r} aria-labelledby={`r-${r}`} className="mt-8">
              <h2 id={`r-${r}`} className="font-display text-xl font-extrabold leading-tight sm:text-2xl">{t.capsRegions[r]}</h2>
              {(live.length > 0 || wait.length > 0) && (
                <ul className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                  {live.map((c) => <Card key={c.id} t={t} c={c} name={nameOf(c)} country={countryOf(c)} href={forecastHref(c, nameOf(c), countryOf(c), lang)} onOpen={setOpen} />)}
                  {wait.map((c) => <li key={c.id} aria-hidden="true"><div className="aspect-video animate-pulse rounded-xl bg-surface-2" /><div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-surface-2" /></li>)}
                </ul>
              )}
              {later.length > 0 && <Others title={t.capsLater} help={t.capsLaterHelp} list={later} nameOf={nameOf} hrefOf={(c) => forecastHref(c, nameOf(c), countryOf(c), lang)} />}
              {none.length > 0 && <Others title={t.capsNone} help={t.capsNoneHelp} list={none} nameOf={nameOf} hrefOf={(c) => forecastHref(c, nameOf(c), countryOf(c), lang)} />}
            </section>
          );
        })}

        <p className="mt-10 max-w-3xl text-xs text-muted">{t.capsAuto}{t.gap}{t.liveCredit}</p>
      </main>
      <SiteFooter t={t} lang={lang} />
      {open && <Player t={t} open={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Card({ t, c, name, country, href, onOpen }: { t: Dict; c: CapitalLive; name: string; country: string; href: string; onOpen: (p: PlayerItem) => void }) {
  const cam = c.cam!;
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card">
      <button type="button" className="group relative block w-full text-left" aria-label={say(t, t.capsWatch, { city: name })}
        onClick={() => onOpen({ title: `${name} — ${cam.title}`, src: cam.embed, page: cam.url, pageLabel: t.liveOpen, credit: t.liveCredit })}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {cam.thumbnail ? <img src={cam.thumbnail} alt="" loading="lazy" className="aspect-video w-full bg-surface-2 object-cover transition group-hover:opacity-90" />
          : <div className="aspect-video w-full bg-surface-2" />}
        <span className="absolute left-2 top-2 rounded bg-live px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-white">{t.liveBadge}</span>
        {cam.viewers != null && <span className="absolute bottom-1.5 right-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[11px] text-white sm:bottom-2 sm:right-2">{say(t, t.liveViewers, { n: cam.viewers })}</span>}
        <span className="absolute inset-0 m-auto flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white opacity-90 group-hover:opacity-100 sm:h-12 sm:w-12" aria-hidden="true">
          <Play size={20} fill="currentColor" aria-hidden="true" />
        </span>
      </button>
      <div className="flex flex-1 flex-col p-2.5 sm:p-3">
        <p className="font-semibold leading-tight">{name}<span className="block text-sm font-normal text-muted sm:inline"><span className="hidden sm:inline"> · </span>{country}</span></p>
        <p className="mt-1 hidden text-xs text-muted sm:line-clamp-1" title={cam.title}>{cam.title}</p>
        <a href={href} className="mt-auto inline-flex min-h-11 items-center gap-1.5 self-start pt-1 text-sm font-medium text-primary underline underline-offset-4 hover:no-underline">
          <CloudSun size={16} aria-hidden="true" />{t.capsForecast}<span className="sr-only">: {name}</span>
        </a>
      </div>
    </li>
  );
}

function Others({ title, help, list, nameOf, hrefOf }: {
  title: string; help: string; list: CapitalLive[]; nameOf: (c: CapitalLive) => string; hrefOf: (c: CapitalLive) => string;
}) {
  return (
    <div className="mt-4 rounded-xl border border-line bg-surface p-4 text-sm">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-muted">{help}</p>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
        {list.map((c) => (
          <a key={c.id} href={hrefOf(c)} className="inline-flex min-h-10 items-center text-primary underline underline-offset-4 hover:no-underline sm:min-h-8">
            {nameOf(c)}
          </a>
        ))}
      </p>
    </div>
  );
}

function Skeleton({ n }: { n: number }) {
  return (
    <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <div key={i} className="aspect-video animate-pulse rounded-xl bg-surface-2" />)}
    </div>
  );
}
