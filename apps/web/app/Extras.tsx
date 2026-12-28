"use client";

import { useEffect, useState } from "react";
import { livecams, webcams, type Compare, type LiveCams, type Place, type Webcams } from "@/lib/api";
import { ago, num } from "@/lib/format";
import type { Dict, Lang } from "@/lib/i18n";

const fold = (x: string) => x.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const WINDY_ADD = "https://webcams-admin.windy.com";

/* ---------- Por que comparar institutos? ---------- */
export function WhyCompare({ t, lang, data, place }: { t: Dict; lang: Lang; data: Compare; place: Place }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => { try { setHidden(localStorage.getItem("ww-why-hidden") === "1"); } catch {} }, []);
  // Exemplo concreto com os números de hoje: o argumento mais claro é a própria divergência.
  const today = data.times[0]?.slice(0, 10);
  const idx = data.times.flatMap((x, i) => (x.startsWith(today) ? [i] : []));
  const highs = data.models.map((m) => ({ m, v: Math.max(...idx.map((i) => m.values.temp?.[i]).filter((v): v is number => v != null)) }))
    .filter((x) => Number.isFinite(x.v)).sort((a, b) => b.v - a.v);
  const hot = highs[0], cold = highs.at(-1);
  if (hidden) return null;
  return (
    <section className="border-b border-line bg-surface-2" aria-labelledby="why">
      <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 id="why" className="font-display text-2xl font-extrabold">{t.whyTitle}</h2>
          <button onClick={() => { setHidden(true); try { localStorage.setItem("ww-why-hidden", "1"); } catch {} }}
            className="min-h-10 text-sm text-muted underline underline-offset-4 hover:text-ink">{t.whyHide}</button>
        </div>
        <p className="mt-2 max-w-3xl text-base">{t.whyLead}</p>
        <ol className="mt-5 grid gap-3 md:grid-cols-3">
          {t.whySteps.map(([h, p]) => (
            <li key={h} className="rounded-xl border border-line bg-surface p-4 shadow-card">
              <p className="font-semibold">{h}</p><p className="mt-1 text-sm text-muted">{p}</p>
            </li>
          ))}
        </ol>
        {hot && cold && hot.v - cold.v >= 1 && (
          <p className="mt-4 rounded-xl bg-primary px-4 py-3 text-sm text-on-primary">
            {t.whyExample(place.name, `${hot.m.institute} (${hot.m.name})`, `${num(hot.v, lang)}°`, `${cold.m.institute} (${cold.m.name})`, `${num(cold.v, lang)}°`)}
          </p>
        )}
      </div>
    </section>
  );
}

/* ---------- Câmeras perto do lugar ---------- */
export function WebcamSection({ t, lang, place }: { t: Dict; lang: Lang; place: Place }) {
  const [res, setRes] = useState<Webcams | null>(null);
  const [live, setLive] = useState<LiveCams | null>(null);
  const [open, setOpen] = useState<{ title: string; src: string; page: string; pageLabel: string; credit: string } | null>(null);
  // Só procura transmissões quando o lugar tem nome de cidade (não "Minha localização" nem coordenada).
  const city = place.kind === "coordinate" || place.name === t.myLocation ? null : place.name;
  useEffect(() => {
    let on = true;
    setRes(null); setLive(null);
    webcams(place.lat, place.lon, lang).then((r) => on && setRes(r)).catch(() => on && setRes(null));
    if (city) livecams(city, place.country_code, lang).then((r) => on && setLive(r)).catch(() => {});
    return () => { on = false; };
  }, [place, lang, city]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  // Há câmera na própria cidade? Transmissões do YouTube só entram com o nome da cidade no título.
  // No Windy, pelo nome da cidade; só quando o Windy não informa, a até 3 km.
  const cams = res?.available ? res.webcams.slice(0, 8) : [];
  const lives = live?.available ? live.cams : [];
  const inCity = lives.length > 0 || cams.some((c) => (c.city && c.city !== "unknown" ? fold(c.city) === fold(place.name) : c.distance_km != null && c.distance_km <= 3));
  const region = cams.length > 0 && !inCity;
  const addLink = <a href={WINDY_ADD} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">{t.camsAdd} ↗</a>;

  return (
    <section className="mx-auto max-w-[1240px] px-4 pt-12 sm:px-5" aria-labelledby="cams">
      <h2 id="cams" className="font-display text-2xl font-extrabold">{region ? t.camsTitleRegion(place.name) : t.camsTitle(place.name)}</h2>
      <p className="mt-1 text-sm text-muted">{lives.length ? t.camsHelpLive : t.camsHelp}</p>
      {region && <p className="mt-2 text-sm">{t.camsNoneInCity(place.name)}</p>}

      {lives.length > 0 && (
        <>
          <h3 className="mt-5 flex items-center gap-2 text-base font-semibold">
            <span className="h-2.5 w-2.5 rounded-full bg-live" aria-hidden="true" />{t.liveTitle}
          </h3>
          <ul className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {lives.map((c) => (
              <li key={c.id} className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
                <button className="group relative block w-full text-left" aria-label={`${c.title} — ${t.liveTitle}`}
                  onClick={() => setOpen({ title: c.title, src: c.embed, page: c.url, pageLabel: t.liveOpen, credit: t.liveCredit })}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {c.thumbnail && <img src={c.thumbnail} alt="" loading="lazy" className="aspect-video w-full bg-surface-2 object-cover transition group-hover:opacity-90" />}
                  <span className="absolute left-2 top-2 rounded bg-live px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-white">{t.liveBadge}</span>
                  <span className="absolute inset-0 m-auto flex h-12 w-12 items-center justify-center rounded-full bg-black/60 text-white opacity-90 group-hover:opacity-100" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                  </span>
                </button>
                <div className="p-3">
                  <p className="line-clamp-2 text-sm font-semibold">{c.title}</p>
                  <p className="mt-1 text-xs text-muted">{[c.channel, c.viewers != null ? t.liveViewers(c.viewers) : null].filter(Boolean).join(" · ")}</p>
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs text-primary underline underline-offset-4">{t.liveOpen} ↗</a>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">{t.liveCredit}</p>
          {(cams.length > 0 || !res) && <h3 className="mt-8 text-base font-semibold">{t.imagesTitle}</h3>}
        </>
      )}

      {!res && <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="aspect-video animate-pulse rounded-xl bg-surface-2" />)}</div>}
      {res && !res.available && !lives.length && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4">
          <p className="text-sm">{t.camsOff}</p>
          <a href={res.map_url} target="_blank" rel="noopener noreferrer" className="min-h-10 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover">{t.camsMap} ↗</a>
        </div>
      )}
      {res?.available && res.webcams.length === 0 && !lives.length && (
        <div className="mt-4 rounded-xl border border-line bg-surface p-4 text-sm">
          <p>{t.camsNone}</p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            <a className="text-primary underline underline-offset-4" href={res.map_url} target="_blank" rel="noopener noreferrer">{t.camsMap} ↗</a>{addLink}
          </p>
        </div>
      )}
      {cams.length > 0 && (
        <>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cams.map((c) => (
              <li key={c.id} className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
                <button className="group block w-full text-left" aria-label={`${c.title} — ${t.camsTimelapse}`}
                  onClick={() => c.player ? setOpen({ title: c.title, src: c.player, page: c.page, pageLabel: t.camsOpen, credit: t.camsCredit }) : window.open(c.page, "_blank", "noopener")}>
                  {/* imagem no tamanho original ou menor, como pedem os termos do Windy */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image} alt={c.title} loading="lazy" className="aspect-video w-full bg-surface-2 object-cover transition group-hover:opacity-90" />
                </button>
                <div className="p-3">
                  <p className="line-clamp-2 text-sm font-semibold">{c.title}</p>
                  <p className="mt-1 text-xs text-muted">
                    {c.updated ? `${t.camsUpdated} ${ago(c.updated, lang)}` : ""}{c.distance_km != null ? ` · ${num(c.distance_km, lang)} ${t.camsKm}` : ""}
                  </p>
                  <a href={c.page} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs text-primary underline underline-offset-4">{t.camsOpen} ↗</a>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <a href="https://www.windy.com/webcams" target="_blank" rel="noopener noreferrer" className="underline">{t.camsCredit}</a>{addLink}
          </p>
        </>
      )}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" role="dialog" aria-modal="true" aria-label={open.title} onClick={() => setOpen(null)}>
          <div className="w-full max-w-4xl overflow-hidden rounded-xl bg-surface" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 p-3">
              <p className="min-w-0 truncate font-semibold">{open.title}</p>
              <button onClick={() => setOpen(null)} autoFocus className="min-h-10 rounded-lg border border-line-strong px-3 text-sm hover:bg-surface-2">{t.camsClose}</button>
            </div>
            <iframe src={open.src} title={open.title} className="aspect-video w-full" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
            <p className="p-3 text-xs text-muted"><a href={open.page} target="_blank" rel="noopener noreferrer" className="underline">{open.pageLabel} ↗</a> · {open.credit}</p>
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------- Favoritos (guardados no aparelho) ---------- */
const FAV_KEY = "ww-favs";
const same = (a: Place, b: Place) => Math.abs(a.lat - b.lat) < 1e-3 && Math.abs(a.lon - b.lon) < 1e-3;

export function useFavorites() {
  const [favs, setFavs] = useState<Place[]>([]);
  useEffect(() => { try { setFavs(JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]")); } catch {} }, []);
  const save = (list: Place[]) => { setFavs(list); try { localStorage.setItem(FAV_KEY, JSON.stringify(list)); } catch {} };
  return {
    favs,
    isFav: (p: Place) => favs.some((f) => same(f, p)),
    toggle: (p: Place) => save(favs.some((f) => same(f, p)) ? favs.filter((f) => !same(f, p)) : [...favs, p].slice(-12)),
    remove: (p: Place) => save(favs.filter((f) => !same(f, p))),
  };
}

export function FavButton({ t, on, onClick }: { t: Dict; on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={on}
      className={`mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm ${on ? "border-star text-star" : "border-line-strong text-ink hover:bg-surface-2"}`}>
      <span aria-hidden="true">{on ? "★" : "☆"}</span>{on ? t.faved : t.fav}
    </button>
  );
}

export function FavBar({ t, favs, current, onPick, onRemove }: { t: Dict; favs: Place[]; current: Place; onPick: (p: Place) => void; onRemove: (p: Place) => void }) {
  if (!favs.length) return null;
  return (
    <nav className="border-t border-line bg-hero text-ink" aria-label={t.favTitle}>
      <div className="mx-auto flex max-w-[1240px] items-center gap-2 overflow-x-auto px-4 py-2 sm:px-5">
        <span className="shrink-0 text-xs text-muted">★ {t.favTitle}</span>
        {favs.map((f) => {
          const active = same(f, current);
          return (
            <span key={`${f.lat},${f.lon}`} className={`flex shrink-0 items-center rounded-full border ${active ? "border-primary bg-primary text-on-primary" : "border-line-strong"}`}>
              <button onClick={() => onPick(f)} className="min-h-9 pl-3 pr-1 text-sm" aria-current={active ? "true" : undefined}>{f.name}</button>
              <button onClick={() => onRemove(f)} aria-label={`${t.favRemove} ${f.name}`} className="min-h-9 px-2 text-sm opacity-60 hover:opacity-100">×</button>
            </span>
          );
        })}
      </div>
    </nav>
  );
}

/* ---------- Instalar como aplicativo (PWA) ---------- */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<any> };

export function InstallApp({ t }: { t: Dict }) {
  const [evt, setEvt] = useState<BIP | null>(null);
  const [ios, setIos] = useState(false);
  const [showIos, setShowIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
    if (standalone) { setInstalled(true); return; }
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    const h = (e: Event) => { e.preventDefault(); setEvt(e as BIP); };
    window.addEventListener("beforeinstallprompt", h);
    window.addEventListener("appinstalled", () => { setInstalled(true); setEvt(null); });
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  if (installed || (!evt && !ios)) return null;
  return (
    <div className="relative">
      <button onClick={async () => { if (evt) { await evt.prompt(); setEvt(null); } else setShowIos((s) => !s); }}
        className="flex h-11 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-on-primary hover:bg-primary-hover">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
        {t.install}
      </button>
      {showIos && <p role="status" className="absolute right-0 top-12 z-30 w-64 rounded-lg border border-line bg-surface p-3 text-sm text-ink shadow-xl">{t.installIos}</p>}
    </div>
  );
}

/* ---------- Tema claro / escuro ---------- */
// Primeira visita segue o sistema; depois que a pessoa escolhe, a escolha fica salva no aparelho.
export function useTheme() {
  const [theme, setTheme] = useState("light");
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = (e: MediaQueryListEvent) => {
      let saved: string | null = null;
      try { saved = localStorage.getItem("ww-theme"); } catch {}
      if (saved) return;
      const t = e.matches ? "dark" : "light";
      document.documentElement.dataset.theme = t; setTheme(t);
    };
    mq.addEventListener("change", follow);
    return () => mq.removeEventListener("change", follow);
  }, []);
  const toggle = () => {
    const t = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = t; setTheme(t);
    try { localStorage.setItem("ww-theme", t); } catch {}
  };
  return { theme, toggle };
}

export function ThemeToggle({ t, theme, onToggle }: { t: Dict; theme: string; onToggle: () => void }) {
  const dark = theme === "dark";
  const label = dark ? t.themeToLight : t.themeToDark;
  return (
    <button onClick={onToggle} aria-label={label} title={label}
      className="flex h-11 w-11 items-center justify-center rounded-lg border border-line-strong text-ink hover:bg-surface-2">
      {dark ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a7 7 0 0 0 10.7 10.7Z" />
        </svg>
      )}
    </button>
  );
}
