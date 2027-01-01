// Tipos e chamadas da API pública (apps/api). O navegador acessa /api/*,
// que o Next.js reencaminha para o backend: nenhuma chave fica no cliente.

import { seaUpToDate, upToDate } from "./clock";

export type Mode = "mean" | "weighted" | "median" | "consensus";
export type Variable = "temp" | "rain" | "wind";
/** Séries que a API devolve por modelo: as do gráfico mais céu (nuvens, %) e neve (cm). */
export type Series = Variable | "cloud" | "snow";

export type PlaceKind = "city" | "airport" | "coordinate" | "gps";

export interface Place {
  name: string; lat: number; lon: number; kind?: PlaceKind;
  country_code?: string; admin1?: string; country?: string; timezone?: string;
  icao?: string; iata?: string | null; sub?: string;
  /** Número da GeoNames: o mesmo lugar em qualquer idioma. */
  gid?: number;
  /** Posição de GPS sem cidade por perto: o "nome" é só "Minha localização". */
  nameless?: boolean;
}

export interface Nearby {
  lat: number; lon: number;
  city: { gid?: number; name: string; admin1?: string | null; country?: string | null; country_code: string; distance_km: number } | null;
  airport: { icao: string; iata: string | null; name: string; city: string; country_code: string; distance_km: number } | null }

export interface Consolidated {
  value: number; agreement: number; spread: number; p10: number; p90: number;
  min: number; max: number; n_models: number; n_groups: number;
  rain_prob: number | null;   // parte dos grupos que prevê chuva
  rain_some?: number | null;  // parte dos grupos que prevê ao menos garoa
}

export interface ModelSeries {
  id: string; institute: string; name: string; group: string; resolution: string; kind: string;
  run_time: string | null; source: string; values: Partial<Record<Series, (number | null)[]>>;
}

export interface Compare {
  location: { lat: number; lon: number; timezone: string; elevation: number | null };
  step_hours: number; times: string[]; now_index: number; mode: Mode;
  models: ModelSeries[]; unavailable: Record<string, string>;
  consolidated: Partial<Record<Series, (Consolidated | null)[]>>;
  attribution: string[];
}

async function get<T>(path: string, fix?: (data: T, now: Date) => T): Promise<T> {
  const r = await fetch(`/api${path}`);
  if (!r.ok) throw new Error((await r.json().catch(() => null))?.detail ?? `HTTP ${r.status}`);
  const data: T = await r.json();
  // Relógio de aparelho atrasado: vale o da resposta. Resposta antiga (sem internet): vale o do aparelho.
  return fix ? fix(data, new Date(Math.max(Date.now(), Date.parse(r.headers.get("date") ?? "") || 0))) : data;
}

export const geocode = (q: string, lang: string) => get<Place[]>(`/v1/geocode?q=${encodeURIComponent(q)}&lang=${lang}`);
/** O mesmo lugar com o nome em outro idioma (quando a pessoa troca o idioma do site). */
export const placeById = (gid: number, lang: string) => get<Place>(`/v1/place?id=${gid}&lang=${lang}`);

export const compare = (p: Place, mode: Mode, models?: string[]) =>
  get<Compare>(`/v1/forecast/compare?lat=${p.lat}&lon=${p.lon}&mode=${mode}&days=15${models ? `&models=${models.join(",")}` : ""}`, upToDate);

export interface MarineModel { id: string; institute: string; name: string; group: string;
  values: { wave: (number | null)[]; period: (number | null)[]; dir: (number | null)[]; swell: (number | null)[] } }
export interface Marine {
  available: boolean; reason?: string; location?: { lat: number; lon: number; distance_km: number | null; timezone: string };
  step_hours?: number; times?: string[]; now_index?: number; models?: MarineModel[];
  attribution?: string[]; note?: string;
}
export const marine = (lat: number, lon: number) => get<Marine>(`/v1/marine?lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}`, seaUpToDate);

export const nearby = (lat: number, lon: number, lang: string) => get<Nearby>(`/v1/nearby?lat=${lat}&lon=${lon}&lang=${lang}`);

export interface LatestObs {
  station: { icao: string; iata: string | null; name: string; city: string; distance_km: number } | null;
  observation: { station: string; observed_utc: string; temp_c: number | null; wind_kmh: number | null; gust_kmh: number | null; raw: string; source: string } | null;
}
export const latestObs = (lat: number, lon: number, elevation?: number | null) =>
  get<LatestObs>(`/v1/observations/latest?lat=${lat}&lon=${lon}${elevation != null ? `&elevation=${elevation}` : ""}`);

export interface Webcam { id: string; title: string; city?: string; region?: string; country?: string; lat: number; lon: number; distance_km: number | null; image: string; thumbnail: string; updated: string | null; player: string | null; page: string; kind: "image" }
export interface Webcams { available: boolean; reason?: string; webcams: Webcam[]; map_url: string; attribution: string; note: string }
export const webcams = (lat: number, lon: number, lang: string) => get<Webcams>(`/v1/webcams?lat=${lat}&lon=${lon}&lang=${lang}`);

export interface MapPoint {
  id: number; name: string; country: string | null; lat: number; lon: number; tz: string;
  now: { value: number; agreement: number; n_groups: number } | null;
  tmax: { value: number; agreement: number; n_groups: number } | null;
  tmin: { value: number; agreement: number } | null;
  rain: { prob: number | null; mm: number; agreement: number } | null;
}
export interface WorldMap { points: MapPoint[]; runs: Record<string, string>; reason?: string }
export const worldMap = () => get<WorldMap>("/v1/map");

export interface LiveCam { id: string; title: string; channel: string | null; thumbnail: string | null; viewers: number | null; url: string; embed: string; kind: "live" }
export interface LiveCams { available: boolean; reason?: string; cams: LiveCam[]; names?: string[]; capital?: string | null; attribution: string; note: string }
/** `gid`: com ele a API busca pelo nome em português em qualquer idioma do site, e a mesma cidade gasta uma busca só. */
export const livecams = (city: string, country: string | undefined, lang: string, lat: number, lon: number, gid?: number) =>
  get<LiveCams>(`/v1/livecams?city=${encodeURIComponent(city)}${country ? `&country=${country}` : ""}&lang=${lang}&lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}${gid ? `&id=${gid}` : ""}`);

export interface CapitalLive {
  id: string; name_pt: string; name_en: string; country_code: string; lat: number; lon: number;
  region: "americas" | "europe" | "asia" | "africa_me"; cam: LiveCam | null; pending: boolean;
}
export interface CapitalsLive { available: boolean; reason?: string; capitals: CapitalLive[]; pending: number; budget_exhausted?: boolean; paused?: boolean; attribution: string }
export const capitalsLive = () => get<CapitalsLive>("/v1/livecams/capitals");

export interface InmetDay { date: string; tmax: number | null; tmin: number | null; summary: string | null; periods: { period: string; summary: string | null }[] | null; humidity: (number | null)[]; wind: string | null }
export interface Inmet { available: boolean; reason?: string; code?: string; municipality?: string; uf?: string; days: InmetDay[]; attribution: string }
/** Só para municípios do Brasil. `gid`: quando o nome não está em português ("圣保罗"), a API descobre o nome pelo número. */
export const inmetForecast = (name: string, admin1: string | undefined, gid?: number) =>
  get<Inmet>(`/v1/inmet?name=${encodeURIComponent(name)}${admin1 ? `&admin1=${encodeURIComponent(admin1)}` : ""}&country=BR${gid ? `&id=${gid}` : ""}`);
