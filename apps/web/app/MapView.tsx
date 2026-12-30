"use client";

// Mapa do mundo. Decisões de usabilidade (Nielsen Norman Group):
// - página própria e em tela cheia: mapa embutido numa página que rola faz a pessoa arrastar o mapa
//   quando queria rolar ("swipe ambiguity", NN/g, Maps and Location Finders on Mobile Devices);
// - botões + e − visíveis e "onde estou", além de arrastar e pinçar;
// - área de toque maior que o ponto desenhado (pontos de mapa costumam ser pequenos demais para o dedo);
// - detalhes num painel que não bloqueia o mapa (bottom sheet no celular, painel lateral no computador);
// - lista das cidades visíveis como alternativa ao mapa (e para teclado e leitores de tela);
// - abas Previsão | Mapa no cabeçalho mostram onde a pessoa está.
import { CloudRain, List, Thermometer, ThermometerSun, X } from "lucide-react";
import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Map as MLMap, Marker, GeoJSONSource } from "maplibre-gl";
import Header from "./Header";
import { useTheme } from "./Extras";
import { Seg } from "./ui";
import { cityForPlace, cityHref, cityName } from "@/lib/cities";
import { nearby, worldMap, type MapPoint, type Place, type WorldMap } from "@/lib/api";
import { countryName, deg, num, pct } from "@/lib/format";
import type { Dict, Lang } from "@/lib/i18n";
import { LOCALE } from "@/lib/lang";
import { joinPlace, placeFromUrl, placeQuery, subtitle, translate } from "@/lib/place";
import { inAllLangs, pathOf } from "@/lib/routes";
import { say } from "@/lib/say";
import { useLang } from "@/lib/useLang";

/** A cidade com página própria que corresponde a um ponto do mapa (o banco traz o nome em português ou em inglês). */
const cityOf = (p: MapPoint) => cityForPlace({ name: p.name, lat: p.lat, lon: p.lon, country_code: p.country ?? undefined });
/** Nome do ponto no idioma da página. */
const names = new Map<string, string>();
function nameIn(p: MapPoint, lang: Lang) {
  const key = `${lang}:${p.id}`;
  if (!names.has(key)) { const c = cityOf(p); names.set(key, c ? cityName(c, lang) : p.name); }
  return names.get(key)!;
}

type Metric = "now" | "max" | "rain";
type Sel = { kind: "city"; p: MapPoint } | { kind: "spot"; lat: number; lon: number; name?: string; sub?: string; gid?: number; cc?: string; loading?: boolean };

const STYLE = { light: "https://tiles.openfreemap.org/styles/positron", dark: "https://tiles.openfreemap.org/styles/dark" };
const TEMP_STOPS: [number, string][] = [[-20, "#3b4cc0"], [-5, "#5e8fea"], [5, "#3fb2d6"], [15, "#2fae7e"], [22, "#d9b72e"], [28, "#ec8a32"], [34, "#d9443c"], [40, "#9e1a3a"]];
const RAIN_STOPS: [number, string][] = [[0, "#9bb0c2"], [0.5, "#4fa8f5"], [1, "#0f73d0"]];
// No tema escuro o mapa fica cinza (não preto): o estilo "dark" do OpenFreeMap recolorido.
// Terra em cinza médio, água um tom abaixo, ruas e fronteiras mais claras, nomes quase brancos.
const GRAY = {
  land: "#4d535a", water: "#363c42", green: "#52585e", residential: "#51575d", building: "#484e54", ice: "#5b6167",
  road: "#5d636a", roadMajor: "#6b7178", casing: "#43484e", rail: "#596067", boundary: "#8d939a", boundaryState: "#6d737a",
  text: "#e4e7ea", textMuted: "#b6bcc2", waterText: "#9ba2a9", halo: "rgba(46,51,57,0.85)",
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function grayDark(style: any) {
  const pick = (id: string): string | null => {
    if (id === "background" || id.startsWith("road_area") || id === "road_pier" || id.endsWith("_dashline")) return GRAY.land;
    if (id === "water" || id === "waterway") return GRAY.water;
    if (id.startsWith("landcover_ice") || id.startsWith("landcover_glacier")) return GRAY.ice;
    if (id === "landuse_residential") return GRAY.residential;
    if (id === "landcover_wood" || id === "landuse_park") return GRAY.green;
    if (id === "building") return GRAY.building;
    if (id.endsWith("_casing")) return GRAY.casing;
    if (id.startsWith("aeroway")) return GRAY.road;
    if (id === "highway_major_inner" || id === "highway_motorway_inner") return GRAY.roadMajor;
    if (id.startsWith("highway_")) return GRAY.road;
    if (id.startsWith("railway")) return GRAY.rail;
    if (id === "boundary_state") return GRAY.boundaryState;
    if (id.startsWith("boundary")) return GRAY.boundary;
    return null;
  };
  for (const l of style.layers ?? []) {
    l.paint = l.paint ?? {};
    if (l.type === "symbol") {
      if (!l.layout?.["text-field"]) continue;
      const major = /^place_(country|city|state)/.test(l.id);
      l.paint["text-color"] = l.id === "water_name" ? GRAY.waterText : major ? GRAY.text : GRAY.textMuted;
      l.paint["text-halo-color"] = GRAY.halo;
      continue;
    }
    const c = pick(l.id);
    if (!c) continue;
    const prop = l.type === "background" ? "background-color" : l.type === "line" ? "line-color" : l.type === "fill" ? "fill-color" : null;
    if (prop) l.paint[prop] = c;
  }
  return style;
}

// Estilo do mapa com os nomes de lugares no idioma do site, quando existirem. Em chinês, primeiro a escrita simplificada.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function loadStyle(theme: string, lang: Lang): Promise<any> {
  const style = await (await fetch(theme === "dark" ? STYLE.dark : STYLE.light)).json();
  if (theme === "dark") grayDark(style);
  for (const l of style.layers ?? []) {
    const tf = l.layout?.["text-field"];
    if (tf && JSON.stringify(tf).includes("name")) l.layout["text-field"] = ["coalesce", ...(lang === "zh" ? [["get", "name:zh-Hans"]] : []), ["get", `name:${lang}`], ["get", "name:latin"], ["get", "name"]];
  }
  return style;
}
const reduceMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function valueOf(p: MapPoint, m: Metric): number | null {
  if (m === "now") return p.now?.value ?? p.tmax?.value ?? null;
  if (m === "max") return p.tmax?.value ?? null;
  return p.rain?.prob ?? null;
}
const labelOf = (v: number, m: Metric) => (m === "rain" ? `${Math.round(v * 100)}%` : `${Math.round(v)}°`); // hífen comum: as letras do mapa podem não ter o sinal de menos

function geojson(points: MapPoint[], m: Metric) {
  return {
    type: "FeatureCollection" as const,
    features: points.flatMap((p) => {
      const v = valueOf(p, m);
      return v == null ? [] : [{ type: "Feature" as const, geometry: { type: "Point" as const, coordinates: [p.lon, p.lat] },
        properties: { id: p.id, v, label: labelOf(v, m) } }];
    }),
  };
}
const colorExpr = (m: Metric) => ["interpolate", ["linear"], ["get", "v"], ...(m === "rain" ? RAIN_STOPS : TEMP_STOPS).flat()];

export default function MapView() {
  const [lang, t] = useLang();
  const { theme, toggle: toggleTheme } = useTheme();
  const [data, setData] = useState<WorldMap | null>(null);
  const [failed, setFailed] = useState(false);
  const [metric, setMetric] = useState<Metric>("now");
  const [sel, setSel] = useState<Sel | null>(null);
  const [inView, setInView] = useState<MapPoint[]>([]);
  const [showList, setShowList] = useState(false);
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const lib = useRef<typeof import("maplibre-gl") | null>(null);
  const live = useRef({ points: [] as MapPoint[], metric: "now" as Metric, selId: -1 });
  const styleKey = useRef("");
  const fromUrl = useRef(false);

  useEffect(() => {
    worldMap().then(setData).catch(() => setData({ points: [], runs: {}, reason: "erro" }));
  }, []);

  // Camadas do mapa: pontos coloridos pelo valor, número por cima e anel no selecionado.
  const addLayers = useCallback(() => {
    const m = map.current; if (!m || m.getSource("pts")) return;
    const { points, metric: mt, selId } = live.current;
    m.addSource("pts", { type: "geojson", data: geojson(points, mt) });
    m.addLayer({ id: "pts-circle", type: "circle", source: "pts", paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 9, 4, 14, 8, 18],
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      "circle-color": colorExpr(mt) as any, "circle-stroke-color": "#ffffff", "circle-stroke-width": 1.5 } });
    m.addLayer({ id: "pts-label", type: "symbol", source: "pts", layout: {
      "text-field": ["get", "label"], "text-font": ["Noto Sans Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 1, 9, 4, 11, 8, 13] },
      paint: { "text-color": "#ffffff", "text-halo-color": "rgba(11,27,42,0.55)", "text-halo-width": 1 } });
    m.addLayer({ id: "pts-sel", type: "circle", source: "pts", filter: ["==", ["get", "id"], selId], paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 14, 4, 19, 8, 23], "circle-color": "rgba(0,0,0,0)",
      "circle-stroke-color": "#0f73d0", "circle-stroke-width": 3 } });
  }, []);

  const refreshView = useCallback(() => {
    const m = map.current; if (!m) return;
    const b = m.getBounds();
    setInView(live.current.points.filter((p) => b.contains([p.lon, p.lat])).sort((a, c) => nameIn(a, lang).localeCompare(nameIn(c, lang), LOCALE[lang])));
  }, [lang]);

  const fly = useCallback((lon: number, lat: number, zoom?: number) => {
    const m = map.current; if (!m) return;
    const z = Math.max(m.getZoom(), zoom ?? 6);
    // No celular o painel de detalhes cobre a parte de baixo: o ponto fica acima dele.
    const pad = window.innerWidth < 1024 ? { padding: { top: 0, left: 0, right: 0, bottom: Math.round(m.getContainer().clientHeight * 0.5) } } : {};
    if (reduceMotion()) m.jumpTo({ center: [lon, lat], zoom: z, ...pad }); else m.flyTo({ center: [lon, lat], zoom: z, speed: 1.4, ...pad });
  }, []);

  const placeMarker = useCallback((lon: number, lat: number) => {
    marker.current?.remove(); marker.current = null;
    if (!lib.current || !map.current) return;
    marker.current = new lib.current.Marker({ color: "#0f73d0" }).setLngLat([lon, lat]).addTo(map.current);
  }, []);

  const selectCity = useCallback((p: MapPoint, move = true) => {
    marker.current?.remove(); marker.current = null;
    setSel({ kind: "city", p }); setShowList(false);
    if (move) fly(p.lon, p.lat, 5);
  }, [fly]);

  const selectSpot = useCallback((lat: number, lon: number, known?: Place) => {
    placeMarker(lon, lat); setShowList(false);
    if (known) { setSel({ kind: "spot", lat, lon, name: known.name, sub: subtitle(known, lang), gid: known.gid, cc: known.country_code }); return; }
    setSel({ kind: "spot", lat, lon, loading: true });
    nearby(+lat.toFixed(3), +lon.toFixed(3), lang).then(({ city }) => setSel((s) => s?.kind === "spot" && s.lat === lat ? {
      kind: "spot", lat, lon, name: city?.name, sub: city ? joinPlace([city.admin1, city.country ?? city.country_code], lang) : undefined, gid: city?.gid, cc: city?.country_code,
    } : s)).catch(() => setSel((s) => (s?.kind === "spot" && s.lat === lat ? { ...s, loading: false } : s)));
  }, [lang, placeMarker]);

  // Cria o mapa uma vez (a biblioteca só carrega nesta página).
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const mod = await import("maplibre-gl");
        if (dead || !el.current) return;
        lib.current = mod;
        const url = placeFromUrl(window.location.search, lang), z = Number(new URLSearchParams(window.location.search).get("z"));
        const style = await loadStyle(document.documentElement.dataset.theme === "dark" ? "dark" : "light", lang);
        styleKey.current = document.documentElement.dataset.theme ?? "light";
        if (dead || !el.current) return;
        const m = new mod.Map({
          container: el.current, style,
          center: url ? [url.place.lon, url.place.lat] : [-20, 15], zoom: url ? (Number.isFinite(z) && z > 0 ? z : 6) : 1.4,
          attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, renderWorldCopies: true,
          locale: { "NavigationControl.ZoomIn": t.mapZoomIn, "NavigationControl.ZoomOut": t.mapZoomOut, "GeolocateControl.FindMyLocation": t.mapLocate, "GeolocateControl.LocationNotAvailable": t.geoFail,
            "AttributionControl.ToggleAttribution": t.mapCredits, "Map.Title": t.mapTitle },
        });
        m.touchZoomRotate.disableRotation();
        m.addControl(new mod.NavigationControl({ showCompass: false }), "top-right");
        m.addControl(new mod.GeolocateControl({ positionOptions: { enableHighAccuracy: false }, fitBoundsOptions: { maxZoom: 9 } }), "top-right");
        map.current = m;
        m.on("style.load", addLayers);
        m.on("moveend", refreshView);
        m.on("load", refreshView);
        m.on("error", (e) => { if (String(e?.error?.message ?? "").includes("style")) setFailed(true); });
        // Toque generoso: 14 px em volta do ponto contam como toque nele.
        m.on("click", (e) => {
          const f = m.queryRenderedFeatures([[e.point.x - 14, e.point.y - 14], [e.point.x + 14, e.point.y + 14]], { layers: ["pts-circle"] })[0];
          const p = f && live.current.points.find((x) => x.id === f.properties?.id);
          if (p) selectCity(p, window.innerWidth < 1024); else selectSpot(e.lngLat.lat, e.lngLat.lng);
        });
        m.on("mouseenter", "pts-circle", () => { m.getCanvas().style.cursor = "pointer"; });
        m.on("mouseleave", "pts-circle", () => { m.getCanvas().style.cursor = ""; });
        if (url) {
          fromUrl.current = true;
          const named = url.place.kind !== "coordinate" || /[^\d.,\s-]/.test(url.place.name);
          // veio da mesma página em outro idioma: o nome do lugar é traduzido
          const place = url.written ? await translate(url.place, lang) : url.place;
          if (!dead) selectSpot(place.lat, place.lon, named ? place : undefined);
        }
      } catch { setFailed(true); }
    })();
    return () => { dead = true; map.current?.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dados, métrica e seleção vão para a fonte do mapa.
  useEffect(() => {
    live.current.points = data?.points ?? []; live.current.metric = metric;
    live.current.selId = sel?.kind === "city" ? sel.p.id : -1;
    const m = map.current;
    const src = m?.getSource("pts") as GeoJSONSource | undefined;
    if (!m || !src) return; // sem a fonte ainda: o "style.load" cria com os dados atuais
    src.setData(geojson(live.current.points, metric));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (m.getLayer("pts-circle")) m.setPaintProperty("pts-circle", "circle-color", colorExpr(metric) as any);
    if (m.getLayer("pts-sel")) m.setFilter("pts-sel", ["==", ["get", "id"], live.current.selId]);
    refreshView();
  }, [data, metric, sel, refreshView]);

  // Veio de "Ver no mapa": se o lugar for (quase) uma cidade acompanhada, mostra a cidade com os dados dela.
  useEffect(() => {
    if (!fromUrl.current || !data?.points.length || sel?.kind !== "spot") return;
    fromUrl.current = false;
    const near = data.points.find((p) => Math.abs(p.lat - sel.lat) < 0.27 && Math.abs(p.lon - sel.lon) < 0.27);
    if (near) selectCity(near, false);
  }, [data, sel, selectCity]);

  // Tema: troca o estilo do mapa. diff: false recarrega por inteiro e dispara o
  // "style.load", que recoloca as camadas das cidades (com diff elas sumiam).
  useEffect(() => {
    if (!map.current || styleKey.current === theme) return;
    styleKey.current = theme;
    loadStyle(theme, lang).then((st) => map.current?.setStyle(st, { diff: false })).catch(() => setFailed(true));
  }, [theme, lang]);

  function pickFromSearch(p: Place) { fly(p.lon, p.lat, 8); selectSpot(p.lat, p.lon, p); }

  const noData = data && data.points.length === 0;
  const panel = sel
    ? <Detail t={t} lang={lang} sel={sel} onClose={() => { setSel(null); marker.current?.remove(); marker.current = null; }} />
    : <CityList t={t} lang={lang} points={inView} metric={metric} onPick={(p) => selectCity(p)} />;

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <Header t={t} lang={lang} alt={inAllLangs((l) => pathOf("mapa", l))} theme={theme} onTheme={toggleTheme} onPick={pickFromSearch} active="map" divider />
      <main id="conteudo" tabIndex={-1} className="relative flex min-h-0 flex-1 outline-none">
        <h1 className="sr-only">{t.mapTitle}</h1>
        {/* Computador: painel lateral com controles, legenda e lista ou detalhes */}
        <aside className="hidden w-[360px] shrink-0 flex-col overflow-y-auto border-r border-line bg-hero p-4 lg:flex">
          <p className="text-sm text-muted">{t.mapHelp}</p>
          <div className="mt-4"><Controls t={t} metric={metric} onMetric={setMetric} /></div>
          <Legend t={t} metric={metric} />
          <Status t={t} data={data} failed={failed} />
          <div className="mt-4 min-h-0 flex-1">{panel}</div>
        </aside>

        <div className="relative min-w-0 flex-1">
          <div ref={el} className="h-full w-full" role="region" aria-label={t.mapRegion} />
          {!data && <p role="status" className="absolute inset-x-0 top-1/2 text-center text-sm text-muted">{t.mapLoading}</p>}

          {/* Celular e tablet: controles por cima do mapa, detalhes num painel que sobe de baixo */}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start gap-2 p-3 pr-16 lg:hidden">
            <div className="pointer-events-auto rounded-lg bg-hero/95 p-2 shadow-card"><Controls t={t} metric={metric} onMetric={setMetric} compact /></div>
            <button type="button" onClick={() => { setSel(null); setShowList((v) => !v); }} aria-expanded={showList}
              className="pointer-events-auto flex min-h-11 items-center gap-1.5 rounded-lg border border-line-strong bg-hero/95 px-3 text-sm font-medium text-ink shadow-card">
              <List size={17} aria-hidden="true" />{t.mapList}
            </button>
          </div>
          {!sel && !showList && (
            <div className="pointer-events-none absolute bottom-12 left-3 w-56 rounded-lg bg-hero/95 p-2 shadow-card lg:hidden"><Legend t={t} metric={metric} compact /></div>
          )}
          {(sel || showList || noData || failed) && (
            <section className="absolute inset-x-0 bottom-0 max-h-[60%] overflow-y-auto rounded-t-2xl border-t border-line bg-hero p-4 shadow-[0_-8px_24px_rgba(11,27,42,0.12)] lg:hidden"
              aria-label={sel ? (sel.kind === "city" ? nameIn(sel.p, lang) : t.mapPicked) : t.mapList}>
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" aria-hidden="true" />
              {(noData || failed) && !sel && <Status t={t} data={data} failed={failed} />}
              {sel ? panel : showList && <CityList t={t} lang={lang} points={inView} metric={metric} onPick={(p) => selectCity(p)} onClose={() => setShowList(false)} />}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

const METRICS = ["now", "max", "rain"] as const;
const METRIC_ICON = { now: Thermometer, max: ThermometerSun, rain: CloudRain };

function Controls({ t, metric, onMetric, compact }: { t: Dict; metric: Metric; onMetric: (m: Metric) => void; compact?: boolean }) {
  const label = { now: t.mapNow, max: t.mapMax, rain: t.mapRain };
  return <Seg label={t.mapShow} items={METRICS} value={metric} onChange={onMetric} text={(m) => label[m]} icon={(m) => METRIC_ICON[m]} compact={compact} />;
}

function Legend({ t, metric, compact }: { t: Dict; metric: Metric; compact?: boolean }) {
  const rain = metric === "rain";
  const stops = rain ? RAIN_STOPS : TEMP_STOPS;
  const lo = stops[0][0], hi = stops[stops.length - 1][0];
  const grad = stops.map(([v, c]) => `${c} ${((v - lo) / (hi - lo)) * 100}%`).join(", ");
  const ticks = rain ? ["0%", "50%", "100%"] : ["−20°", "0°", "20°", "40°"];
  return (
    <div className={compact ? "" : "mt-4"}>
      <p className="text-xs text-muted">{rain ? t.mapLegendRain : t.mapLegendTemp}</p>
      <div className="mt-1 h-2.5 rounded-full" style={{ background: `linear-gradient(90deg, ${grad})` }} aria-hidden="true" />
      <div className="mt-1 flex justify-between text-[11px] text-muted" aria-hidden="true">{ticks.map((x) => <span key={x}>{x}</span>)}</div>
    </div>
  );
}

function Status({ t, data, failed }: { t: Dict; data: WorldMap | null; failed: boolean }) {
  if (failed) return <p role="alert" className="mt-3 text-sm text-warning">{t.mapError}</p>;
  if (!data) return null;
  return <p className="mt-3 text-xs text-muted">{data.points.length ? t.mapUpdated : t.mapNoData}</p>;
}

function CityList({ t, lang, points, metric, onPick, onClose }: { t: Dict; lang: Lang; points: MapPoint[]; metric: Metric; onPick: (p: MapPoint) => void; onClose?: () => void }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{say(t, t.mapListTitle, { n: points.length })}</h2>
        {onClose && <button type="button" onClick={onClose} className="-mr-2 flex min-h-11 items-center gap-1 px-2 text-sm text-muted underline underline-offset-4 hover:text-ink"><X size={16} aria-hidden="true" />{t.mapClose}</button>}
      </div>
      {points.length === 0 ? <p className="mt-2 text-sm text-muted">{t.mapListEmpty}</p> : (
        <ul className="mt-2 divide-y divide-line">
          {points.map((p) => {
            const v = valueOf(p, metric);
            return (
              <li key={p.id}>
                <button type="button" onClick={() => onPick(p)} className="flex min-h-11 w-full items-center justify-between gap-3 py-1 text-left text-sm hover:text-primary">
                  <span className="min-w-0 truncate">{nameIn(p, lang)}{p.country && <span className="text-muted"> · {countryName(p.country, lang)}</span>}</span>
                  <span className="shrink-0 font-semibold tabular-nums">{v == null ? "–" : metric === "rain" ? pct(v, lang) : deg(v, lang)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Detail({ t, lang, sel, onClose }: { t: Dict; lang: Lang; sel: Sel; onClose: () => void }) {
  const close = <button type="button" onClick={onClose} className="min-h-11 shrink-0 px-2 text-sm text-muted underline underline-offset-4 hover:text-ink">{t.mapBack}</button>;
  if (sel.kind === "spot") {
    const name = sel.name ?? t.mapPicked;
    const q = placeQuery({ lat: +sel.lat.toFixed(4), lon: +sel.lon.toFixed(4), name, kind: sel.name ? "city" : "coordinate", sub: sel.sub, gid: sel.gid, country_code: sel.cc }, lang);
    return (
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-extrabold leading-tight">{sel.loading ? t.mapPicked : name}</h2>
            <p className="text-sm text-muted">{sel.sub || `${sel.lat.toFixed(2)}, ${sel.lon.toFixed(2)}`}</p>
          </div>
          {close}
        </div>
        <p className="mt-3 text-sm text-muted">{t.mapPickedHelp}</p>
        <a href={`${pathOf("home", lang)}?${q}`} className="mt-4 flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover">{t.mapHere}</a>
      </div>
    );
  }
  const p = sel.p;
  const q = placeQuery({ lat: p.lat, lon: p.lon, name: p.name, kind: "city", sub: countryName(p.country, lang) || undefined, country_code: p.country ?? undefined }, lang);
  const city = cityOf(p); // tem página própria?
  const ag = p.tmax?.agreement ?? p.now?.agreement;
  const ng = p.tmax?.n_groups ?? p.now?.n_groups ?? 0;
  return (
    <div>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-extrabold leading-tight">{nameIn(p, lang)}</h2>
          {p.country && <p className="text-sm text-muted">{countryName(p.country, lang)}</p>}
        </div>
        {close}
      </div>
      {p.now && <p className="mt-3 text-sm font-semibold text-muted">{t.nowTitle}</p>}
      {p.now && <p className="font-display text-5xl font-extrabold leading-none">{deg(p.now.value, lang)}</p>}
      <p className="mt-3 text-sm">
        {p.tmax && <>{t.max} <b>{deg(p.tmax.value, lang)}</b></>}{p.tmin && <> · {t.min} <b>{deg(p.tmin.value, lang)}</b></>}
        {p.rain?.prob != null && <> · {say(t, t.rainChance, { pct: pct(p.rain.prob, lang) })}</>}
      </p>
      {ag != null && (
        <p className="mt-2 text-sm text-muted">{ng < 3 ? t.fewModels : t.s.conf[ag >= 75 ? "high" : ag >= 55 ? "mid" : "low"]}{t.stop}</p>
      )}
      <a href={city ? cityHref(city, lang) : `${pathOf("home", lang)}?${q}`} className="mt-4 flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover">{t.mapOpen}</a>
    </div>
  );
}
