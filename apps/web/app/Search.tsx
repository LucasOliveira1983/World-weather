"use client";

import { useEffect, useId, useRef, useState } from "react";
import { geocode, nearby, type Place } from "@/lib/api";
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
        const lat = +coords.latitude.toFixed(4), lon = +coords.longitude.toFixed(4);
        let sub = `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
        try {
          const n = await nearby(lat, lon);
          if (n.airport) sub = `${t.near} ${n.airport.city || n.airport.name} (${n.airport.iata ?? n.airport.icao})`;
        } catch { /* sem contexto, mostra só a coordenada */ }
        setBusy(false); setStatus(null);
        pick({ name: t.myLocation, lat, lon, kind: "gps", sub });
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
      <input
        value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKey}
        placeholder={t.search} aria-label={t.search} role="combobox" aria-expanded={open} aria-controls={listId} autoComplete="off"
        aria-activedescendant={open && items[active] ? `${listId}-${active}` : undefined}
        className="h-11 w-full min-w-0 rounded-lg border border-line-strong bg-surface px-4 text-base text-ink placeholder:text-muted"
      />
      <button onClick={locate} disabled={busy} title={t.myLocation} aria-label={t.myLocation}
        className="flex h-11 shrink-0 items-center gap-2 rounded-lg border border-line-strong px-3 text-sm text-ink hover:bg-surface-2 disabled:opacity-50">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        </svg>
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
                  <span className="shrink-0 rounded bg-surface-2 px-1.5 py-0.5 text-[11px] font-semibold text-muted">{t.kind[p.kind ?? "city"]}</span>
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
