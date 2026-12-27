"use client";

import { useEffect, useState } from "react";
import Chart from "./Chart";
import { compare, geocode, type Compare, type Mode, type Place, type Variable } from "@/lib/api";
import { dict, type Lang } from "@/lib/i18n";

const SANTOS: Place = { name: "Santos", lat: -23.96, lon: -46.33, country_code: "BR" };
const VARS: Variable[] = ["temp", "rain", "wind"];
const MODES: Mode[] = ["mean", "weighted", "median", "consensus"];

export default function Home() {
  const [lang, setLang] = useState<Lang>("pt");
  const t = dict[lang];
  const [place, setPlace] = useState<Place>(SANTOS);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Place[]>([]);
  const [mode, setMode] = useState<Mode>("consensus");
  const [variable, setVariable] = useState<Variable>("temp");
  const [data, setData] = useState<Compare | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setErr(null);
    compare(place, mode).then(setData).catch((e) => setErr(String(e.message ?? e)));
  }, [place, mode]);

  useEffect(() => {
    if (q.trim().length < 2) { setHits([]); return; }
    const id = setTimeout(() => geocode(q, lang).then(setHits).catch(() => setHits([])), 250);
    return () => clearTimeout(id);
  }, [q, lang]);

  const now = data?.consolidated.temp.find(Boolean);

  return (
    <main>
      <header className="bg-band text-on">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-4 px-5 py-4">
          <div className="mr-auto font-display text-2xl font-extrabold">
            WORLD WEATHER<span className="block font-sans text-xs font-medium text-onm">{t.tagline}</span>
          </div>
          <div className="relative w-full max-w-md flex-1">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search}
              className="h-11 w-full rounded-lg border border-[#2c6578] bg-[#0b2f3b] px-4 text-base text-on placeholder:text-onm" />
            {hits.length > 0 && (
              <ul className="absolute inset-x-0 top-12 z-10 overflow-hidden rounded-lg bg-white text-slate-900 shadow-xl">
                {hits.map((h) => (
                  <li key={`${h.lat},${h.lon}`}>
                    <button className="min-h-11 w-full px-4 py-2 text-left hover:bg-sky-50" onClick={() => { setPlace(h); setQ(""); setHits([]); }}>
                      {h.name} <small className="text-slate-500">{[h.admin1, h.country].filter(Boolean).join(", ")}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex overflow-hidden rounded-lg border border-[#2c6578]">
            {(["pt", "en"] as Lang[]).map((l) => (
              <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}
                className={`h-11 min-w-12 ${lang === l ? "bg-on text-band" : "text-onm"}`}>{l.toUpperCase()}</button>
            ))}
          </div>
        </div>
      </header>

      <section className="bg-band pb-8 text-on">
        <div className="mx-auto grid max-w-[1240px] gap-7 px-5 md:grid-cols-[300px_minmax(0,1fr)]">
          <div>
            <h1 className="font-display text-5xl font-extrabold">{place.name}</h1>
            <p className="mt-1 text-sm text-onm">{place.lat.toFixed(2)}, {place.lon.toFixed(2)} · {data?.location.timezone}</p>
            <p className="mt-6 font-display text-8xl font-extrabold">{now ? `${Math.round(now.value)}°` : "–"}</p>
            {now && <p className="text-sm text-onm">{now.n_models} {t.models} · {now.n_groups} {t.groups} · {t.agreement} {now.agreement}/100</p>}
          </div>
          <div>
            <div className="mb-3 flex flex-wrap justify-between gap-2">
              <Seg items={VARS} value={variable} onChange={setVariable} label={(v) => t[v]} />
              <Seg items={MODES} value={mode} onChange={setMode} label={(m) => t[m]} />
            </div>
            {err && <p role="alert" className="rounded-lg bg-band2 p-4">{t.error}: {err}</p>}
            {!data && !err && <p className="p-4 text-onm">{t.loading}</p>}
            {data && <Chart data={data} variable={variable} label={t[mode]} />}
          </div>
        </div>
      </section>

      {data && (
        <section className="mx-auto max-w-[1240px] px-5 py-10">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-slate-500">
                <tr><th className="p-2">{t.institute}</th><th className="p-2">{t.model}</th><th className="p-2">{t.resolution}</th><th className="p-2">{t.run}</th></tr>
              </thead>
              <tbody>
                {data.models.map((m) => (
                  <tr key={m.id} className="border-t border-slate-200 dark:border-slate-800">
                    <td className="p-2">{m.institute}</td><td className="p-2">{m.name}</td><td className="p-2">{m.resolution}</td>
                    <td className="p-2">{m.run_time?.slice(0, 16).replace("T", " ") ?? "–"}</td>
                  </tr>
                ))}
                {Object.keys(data.unavailable).map((id) => (
                  <tr key={id} className="border-t border-slate-200 text-slate-500"><td className="p-2" colSpan={4}>{id}: {t.unavailable}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-6 text-xs text-slate-500">{data.attribution.join(" · ")}</p>
        </section>
      )}
    </main>
  );
}

function Seg<T extends string>({ items, value, onChange, label }: { items: T[]; value: T; onChange: (v: T) => void; label: (v: T) => string }) {
  return (
    <div className="flex flex-wrap rounded-lg bg-[#0a2a35] p-1" role="group">
      {items.map((i) => (
        <button key={i} aria-pressed={value === i} onClick={() => onChange(i)}
          className={`min-h-10 rounded-md px-3 text-sm ${value === i ? "bg-on font-semibold text-band" : "text-onm"}`}>{label(i)}</button>
      ))}
    </div>
  );
}
