"use client";

import { useEffect, useState } from "react";
import { webcams, type Compare, type Place, type Webcams } from "@/lib/api";
import { ago, num } from "@/lib/format";
import type { Dict, Lang } from "@/lib/i18n";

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
    <section className="border-b border-slate-200 bg-sky-50/60 dark:border-slate-800 dark:bg-slate-900/40" aria-labelledby="why">
      <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 id="why" className="font-display text-2xl font-extrabold">{t.whyTitle}</h2>
          <button onClick={() => { setHidden(true); try { localStorage.setItem("ww-why-hidden", "1"); } catch {} }}
            className="min-h-10 text-sm text-slate-500 underline underline-offset-4 hover:text-slate-800 dark:hover:text-slate-200">{t.whyHide}</button>
        </div>
        <p className="mt-2 max-w-3xl text-base">{t.whyLead}</p>
        <ol className="mt-5 grid gap-3 md:grid-cols-3">
          {t.whySteps.map(([h, p]) => (
            <li key={h} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
              <p className="font-semibold">{h}</p><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{p}</p>
            </li>
          ))}
        </ol>
        {hot && cold && hot.v - cold.v >= 1 && (
          <p className="mt-4 rounded-xl bg-band px-4 py-3 text-sm text-on">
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
  const [open, setOpen] = useState<{ title: string; player: string; page: string } | null>(null);
  useEffect(() => {
    let live = true;
    setRes(null);
    webcams(place.lat, place.lon, lang).then((r) => live && setRes(r)).catch(() => live && setRes(null));
    return () => { live = false; };
  }, [place, lang]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <section className="mx-auto max-w-[1240px] px-4 pt-12 sm:px-5" aria-labelledby="cams">
      <h2 id="cams" className="font-display text-2xl font-extrabold">{t.camsTitle(place.name)}</h2>
      <p className="mt-1 text-sm text-slate-500">{t.camsHelp}</p>
      {!res && <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="aspect-video animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />)}</div>}
      {res && !res.available && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <p className="text-sm">{t.camsOff}</p>
          <a href={res.map_url} target="_blank" rel="noopener noreferrer" className="min-h-10 rounded-lg bg-band px-4 py-2 text-sm font-semibold text-on">{t.camsMap} ↗</a>
        </div>
      )}
      {res?.available && res.webcams.length === 0 && (
        <p className="mt-4 text-sm">{t.camsNone} <a className="underline" href={res.map_url} target="_blank" rel="noopener noreferrer">{t.camsMap} ↗</a></p>
      )}
      {res?.available && res.webcams.length > 0 && (
        <>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {res.webcams.slice(0, 8).map((c) => (
              <li key={c.id} className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                <button className="group block w-full text-left" onClick={() => c.player ? setOpen({ title: c.title, player: c.player, page: c.page }) : window.open(c.page, "_blank", "noopener")}
                  aria-label={`${c.title} — ${t.camsTimelapse}`}>
                  {/* imagem no tamanho original ou menor, como pedem os termos do Windy */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image} alt={c.title} loading="lazy" className="aspect-video w-full bg-slate-100 object-cover transition group-hover:opacity-90 dark:bg-slate-800" />
                </button>
                <div className="p-3">
                  <p className="line-clamp-2 text-sm font-semibold">{c.title}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {c.updated ? `${t.camsUpdated} ${ago(c.updated, lang)}` : ""}{c.distance_km != null ? ` · ${num(c.distance_km, lang)} ${t.camsKm}` : ""}
                  </p>
                  <a href={c.page} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs text-sky-700 underline underline-offset-4 dark:text-sky-300">{t.camsOpen} ↗</a>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500"><a href="https://www.windy.com/webcams" target="_blank" rel="noopener noreferrer" className="underline">{t.camsCredit}</a></p>
        </>
      )}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" role="dialog" aria-modal="true" aria-label={open.title} onClick={() => setOpen(null)}>
          <div className="w-full max-w-4xl overflow-hidden rounded-xl bg-white dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 p-3">
              <p className="min-w-0 truncate font-semibold">{open.title}</p>
              <button onClick={() => setOpen(null)} autoFocus className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm dark:border-slate-700">{t.camsClose}</button>
            </div>
            <iframe src={open.player} title={open.title} className="aspect-video w-full" allowFullScreen />
            <p className="p-3 text-xs text-slate-500"><a href={open.page} target="_blank" rel="noopener noreferrer" className="underline">{t.camsOpen} ↗</a> · {t.camsCredit}</p>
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
      className={`mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm ${on ? "border-[#f2b33d] text-[#f2b33d]" : "border-[#2c6578] text-on hover:bg-band2"}`}>
      <span aria-hidden="true">{on ? "★" : "☆"}</span>{on ? t.faved : t.fav}
    </button>
  );
}

export function FavBar({ t, favs, current, onPick, onRemove }: { t: Dict; favs: Place[]; current: Place; onPick: (p: Place) => void; onRemove: (p: Place) => void }) {
  if (!favs.length) return null;
  return (
    <nav className="border-t border-[#1d5062] bg-band text-on" aria-label={t.favTitle}>
      <div className="mx-auto flex max-w-[1240px] items-center gap-2 overflow-x-auto px-4 py-2 sm:px-5">
        <span className="shrink-0 text-xs text-onm">★ {t.favTitle}</span>
        {favs.map((f) => {
          const active = same(f, current);
          return (
            <span key={`${f.lat},${f.lon}`} className={`flex shrink-0 items-center rounded-full border ${active ? "border-on bg-on text-band" : "border-[#2c6578]"}`}>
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
        className="flex h-11 items-center gap-2 rounded-lg bg-on px-3 text-sm font-semibold text-band">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
        {t.install}
      </button>
      {showIos && <p role="status" className="absolute right-0 top-12 z-30 w-64 rounded-lg bg-white p-3 text-sm text-slate-900 shadow-xl">{t.installIos}</p>}
    </div>
  );
}
