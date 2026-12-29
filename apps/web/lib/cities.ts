// Cidades com página própria de previsão (/previsao/<slug>), para aparecer nas buscas.
// A lista vem de apps/api/scripts/build_city_pages.py (cidades do mapa no Brasil + capitais do mundo).
import data from "./cities.json";
import type { Place } from "./api";
import { countryName } from "./format";
import type { Lang } from "./i18n";

export interface City {
  slug: string; name: string; name_en?: string; uf: string | null; admin1: string | null; country: string; cc: string;
  lat: number; lon: number; tz: string | null; capital: boolean; region: string; capital_id?: string;
}

export const CITIES = data as City[];
const BY_SLUG = new Map(CITIES.map((c) => [c.slug, c]));

export const REGION_LABEL: Record<string, string> = {
  americas: "Américas", europe: "Europa", asia: "Ásia e Oceania", africa_me: "África e Oriente Médio",
};

export const citySlug = (slug: string) => BY_SLUG.get(slug);
export const cityHref = (c: City) => `/previsao/${c.slug}`;

/** Nome no idioma do site: "Londres" ou "London" (só as capitais do mundo mudam). */
export const cityName = (c: City, lang: Lang) => (lang === "en" ? c.name_en ?? c.name : c.name);

/** "Santos (SP)", "Londres (Reino Unido)" ou "London (United Kingdom)". */
export const cityLabel = (c: City, lang: Lang = "pt") => `${cityName(c, lang)} (${c.uf ?? (lang === "pt" ? c.country : countryName(c.cc, lang))})`;

export function placeOf(c: City): Place {
  return {
    name: c.name, lat: c.lat, lon: c.lon, kind: "city", country_code: c.cc, country: c.country,
    admin1: c.admin1 ?? undefined, sub: c.admin1 ? `${c.admin1}, ${c.country}` : c.country,
  };
}

function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** As n cidades com página mais perto desta (para links entre páginas). */
export function nearestCities(c: City, n = 6): City[] {
  return CITIES.filter((o) => o.slug !== c.slug && (c.cc === "BR" ? o.cc === "BR" : true))
    .map((o) => ({ o, d: km(c, o) })).sort((a, b) => a.d - b.d).slice(0, n).map((x) => x.o);
}

/** A cidade com página que corresponde a um lugar escolhido (mesmo nome e país, a até 30 km). */
export function cityForPlace(p: Pick<Place, "name" | "lat" | "lon" | "country_code">): City | undefined {
  const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return CITIES.find((c) => fold(c.name) === fold(p.name) && (!p.country_code || p.country_code === c.cc) && km(c, p) <= 30);
}
