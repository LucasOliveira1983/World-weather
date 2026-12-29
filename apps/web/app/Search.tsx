"use client";

import { Crosshair, LocateFixed, MapPin, Plane, Search as SearchIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { geocode, type Place } from "@/lib/api";
import { placeFromCoords } from "@/lib/geo";
import type { Dict, Lang } from "@/lib/i18n";

const RECENT_KEY = "ww-recent";

function loadRecent(): Place[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); } catch { return []; }
}
function saveRecent(p: Place) {
  try {
    const list = [p, ...loadRecent().filter((r) => r.lat !== p.lat || r.lon !== p.lon)].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch { /* navegador sem armazenamento: segue sem recentes */ }
}

export function subtitle(p: Place, t: Dict): string {
  if (p.kind === "airport") return [p.icao, p.iata, p.admin1, p.country_code].filter(Boolean).join(" · ");
  if (p.sub) return p.sub;
  return [p.admin1, p.country].filter(Boolean).join(", ");
}

const KIND_ICON = { city: MapPin, airport: Plane, coordinate: Crosshair, gps: LocateFixed } as const;

export default function Search({ t, lang, onPick }: { t: Dict; lang: Lang; onPick: (p: Place) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Place[]>([]);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  const showingRecent = q.trim().length < 2;

  useEffect(() => {
    if (showingRecent) { setItems(loadRecent()); setActive(-1); setStatus(null); return; }
    let live = true;
    const id = setTimeout(() => {
      geocode(q, lang)
        .then((r) => { if (live) { setItems(r); setActive(-1); setStatus(r.length ? null : t.noResults); } })
        .catch((e) => live && setStatus(String(e.message ?? e)));
    }, 250);
    return () => { live = false; clearTimeout(id); };
  }, [q, lang, showingRecent, t.noResults]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function pick(p: Place) {
    saveRecent(p);
    onPick(p);
    setQ(""); setOpen(false); setStatus(null);
  }

  function locate() {
    if (!("geolocation" in navigator)) { setStatus(t.geoFail); setOpen(true); return; }
    setBusy(true); setStatus(t.locating);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const p = await placeFromCoords(coords.latitude, coords.longitude, t, lang);
        setBusy(false); setStatus(null);
        pick(p);
      },
      (err) => {
        setBusy(false); setOpen(true);
        setStatus(err.code === err.PERMISSION_DENIED ? t.geoDenied : t.geoFail);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, items.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && open && items.length) { e.preventDefault(); pick(items[Math.max(active, 0)]); }
    else if (e.key === "Escape") setOpen(false);
  }

  return (
    <div ref={box} className="relative flex w-full min-w-0 gap-2 sm:max-w-lg sm:flex-1">
      <div className="relative w-full min-w-0">
      <SearchIcon size={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input
        value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKey}
        placeholder={t.search} aria-label={t.search} role="combobox" aria-expanded={open} aria-controls={listId} autoComplete="off"
        aria-activedescendant={open && items[active] ? `${listId}-${active}` : undefined}
        className="h-11 w-full min-w-0 rounded-lg border border-line-strong bg-surface pl-10 pr-4 text-base text-ink placeholder:text-muted"
      />
      </div>
      <button onClick={locate} disabled={busy} title={t.myLocation} aria-label={t.myLocation}
        className="flex h-11 shrink-0 items-center gap-2 rounded-lg border border-line-strong px-3 text-sm text-ink hover:bg-surface-2 disabled:opacity-50">
        <LocateFixed size={20} aria-hidden="true" className={busy ? "animate-pulse motion-reduce:animate-none" : undefined} />
        <span className="hidden sm:inline">{busy ? t.locating : t.myLocationShort}</span>
      </button>
      {open && (items.length > 0 || status) && (
        <div className="absolute inset-x-0 top-12 z-20 overflow-hidden rounded-lg border border-line bg-surface text-ink shadow-xl">
          {showingRecent && items.length > 0 && <p className="px-4 pt-2 text-xs text-muted">{t.recent}</p>}
          <ul id={listId} role="listbox">
            {items.map((p, i) => (
              <li key={`${p.kind}-${p.lat},${p.lon}-${i}`} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                <button onMouseEnter={() => setActive(i)} onClick={() => pick(p)}
                  className={`flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left ${i === active ? "bg-primary/10" : ""}`}>
                  {(() => { const K = KIND_ICON[p.kind ?? "city"]; return (
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted" title={t.kind[p.kind ?? "city"]}>
                      <K size={17} aria-hidden="true" /><span className="sr-only">{t.kind[p.kind ?? "city"]}</span>
                    </span>); })()}
                  <span className="min-w-0">
                    <span className="block truncate">{p.name}</span>
                    <small className="block truncate text-muted">{subtitle(p, t)}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {status && <p role="status" className="px-4 py-3 text-sm text-muted">{status}</p>}
        </div>
      )}
    </div>
  );
}
