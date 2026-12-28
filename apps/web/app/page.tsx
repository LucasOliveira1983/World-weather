"use client";

import { useEffect, useState } from "react";
import Chart from "./Chart";
import Search, { subtitle } from "./Search";
import { compare, latestObs, type Compare, type LatestObs, type Mode, type Place, type Variable } from "@/lib/api";
import { dict, type Dict, type Lang } from "@/lib/i18n";

const SANTOS: Place = { name: "Santos", lat: -23.96, lon: -46.33, country_code: "BR", kind: "city", admin1: "São Paulo", country: "Brasil" };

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
const VARS: Variable[] = ["temp", "rain", "wind"];
const MODES: Mode[] = ["mean", "weighted", "median", "consensus"];

export default function Home() {
  const [lang, setLang] = useState<Lang>("pt");
  const t = dict[lang];
  const [place, setPlace] = useState<Place>(SANTOS);
  const [copied, setCopied] = useState(false);
  const [obs, setObs] = useState<LatestObs | null>(null);
  const [mode, setMode] = useState<Mode>("consensus");
  const [variable, setVariable] = useState<Variable>("temp");
  const [data, setData] = useState<Compare | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const fromUrl = placeFromUrl();
    if (fromUrl) setPlace(fromUrl);
    try { if (localStorage.getItem("ww-lang") === "en") setLang("en"); } catch {}
  }, []);

  useEffect(() => {
    let live = true;
    setErr(null); setData(null);
    compare(place, mode).then((d) => live && setData(d)).catch((e) => live && setErr(String(e.message ?? e)));
    return () => { live = false; };
  }, [place, mode]);

  // Espera a previsão para saber a altitude do local e só mostrar estação representativa.
  const elev = data?.location.elevation;
  useEffect(() => {
    let live = true;
    setObs(null);
    if (elev === undefined) return;
    latestObs(place.lat, place.lon, elev).then((o) => live && setObs(o)).catch(() => {});
    return () => { live = false; };
  }, [place, elev]);

  function choose(p: Place) { setPlace(p); placeToUrl(p); }
  function changeLang(l: Lang) { setLang(l); try { localStorage.setItem("ww-lang", l); } catch {} }
  async function share() {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  }

  const ni = data?.now_index ?? 0;
  const now = data?.consolidated.temp[ni] ?? data?.consolidated.temp.find(Boolean);
  const nowTime = data?.times[ni];

  return (
    <main>
      <header className="bg-band text-on">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-4 px-5 py-4">
          <div className="mr-auto font-display text-2xl font-extrabold">
            WORLD WEATHER<span className="block font-sans text-xs font-medium text-onm">{t.tagline}</span>
          </div>
          <Search t={t} lang={lang} onPick={choose} />
          <div className="flex overflow-hidden rounded-lg border border-[#2c6578]">
            {(["pt", "en"] as Lang[]).map((l) => (
              <button key={l} aria-pressed={lang === l} onClick={() => changeLang(l)}
                className={`h-11 min-w-12 ${lang === l ? "bg-on text-band" : "text-onm"}`}>{l.toUpperCase()}</button>
            ))}
          </div>
        </div>
      </header>

      <section className="bg-band pb-8 text-on">
        <div className="mx-auto grid max-w-[1240px] gap-7 px-5 md:grid-cols-[300px_minmax(0,1fr)]">
          <div>
            <h1 className="font-display text-5xl font-extrabold">{place.name}</h1>
            <p className="mt-1 text-sm text-onm">{[subtitle(place, t), `${place.lat.toFixed(2)}, ${place.lon.toFixed(2)}`, data?.location.timezone].filter(Boolean).join(" · ")}</p>
            <button onClick={share} className="mt-3 min-h-10 rounded-lg border border-[#2c6578] px-3 text-sm text-onm hover:text-on">{copied ? t.copied : t.share}</button>
            <p className="mt-6 font-display text-8xl font-extrabold">{now ? `${Math.round(now.value)}°` : "–"}</p>
            {obs?.observation?.temp_c != null && obs.station && (
              <ObsLine o={obs} t={t} consensus={now?.value} />
            )}
            {now && <p className="text-sm text-onm">{t.nowFor} {nowTime?.replace("T", " ").slice(5, 16)} · {now.n_models} {t.models} · {now.n_groups} {t.groups} · {t.agreement} {now.agreement}/100</p>}
          </div>
          <div>
            <div className="mb-3 flex flex-wrap justify-between gap-2">
              <Seg items={VARS} value={variable} onChange={setVariable} label={(v) => t[v]} />
              <Seg items={MODES} value={mode} onChange={setMode} label={(m) => t[m]} />
            </div>
            {err && <p role="alert" className="rounded-lg bg-band2 p-4">{t.error}: {err}</p>}
            {!data && !err && <p className="p-4 text-onm">{t.loading}</p>}
            {data && <Chart data={data} variable={variable} label={t[mode]} nowIndex={ni} />}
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

function ObsLine({ o, t, consensus }: { o: LatestObs; t: Dict; consensus?: number }) {
  const ob = o.observation!, st = o.station!;
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(ob.observed_utc)) / 60000));
  const diff = consensus != null && ob.temp_c != null ? consensus - ob.temp_c : null;
  return (
    <p className="mb-2 rounded-lg bg-band2 px-3 py-2 text-sm text-on" title={ob.raw}>
      <b>{t.observed}: {Math.round(ob.temp_c!)}°</b> · {st.iata ?? st.icao} ({st.distance_km} km) · {t.ago} {mins} {t.min}
      {diff != null && <span className="text-onm"> · {t.obsDiff} {diff > 0 ? "+" : ""}{diff.toFixed(1)}°</span>}
      <span className="block text-xs text-onm">METAR · {ob.source}</span>
    </p>
  );
}
