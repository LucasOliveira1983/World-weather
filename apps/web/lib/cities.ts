// Cidades com página própria de previsão (/previsao/<slug>), para aparecer nas buscas.
// A lista vem de apps/api/scripts/build_city_pages.py (cidades do mapa no Brasil + capitais do mundo).
import data from "./cities.json";
import places from "./places.json";
import type { Place } from "./api";
import { countryName } from "./format";
import { LANGS, type Lang } from "./lang";
import { pathOf } from "./routes";

export interface City {
  /** Endereço em português; nos outros idiomas ele é montado com o nome traduzido (slugOf). */
  slug: string;
  /** Número da GeoNames: o mesmo lugar em qualquer idioma. */
  gid: number;
  /** Nome em português; `en`, `es`, `fr` e `zh` só existem quando mudam. */
  name: string; en?: string; es?: string; fr?: string; zh?: string;
  uf: string | null; admin1: string | null; cc: string;
  lat: number; lon: number; capital: boolean; region: string; capital_id?: string;
}

export const CITIES = data as City[];
export const REGIONS = ["americas", "europe", "asia", "africa_me"] as const;

/** Nome no idioma do site: "Londres", "London", "伦敦". */
export const cityName = (c: City, lang: Lang) => (lang === "pt" ? c.name : c[lang] ?? c.name);

const slugify = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** "londres-reino-unido", "london-united-kingdom"; no Brasil é sempre "santos-sp". Em chinês vale o endereço em inglês (letras latinas). */
export function slugOf(c: City, lang: Lang): string {
  if (lang === "pt" || c.uf) return c.slug;
  const l = lang === "zh" ? "en" : lang, city = slugify(cityName(c, l)), country = slugify(countryName(c.cc, l));
  return city === country ? city : `${city}-${country}`;
}
const BY_SLUG = Object.fromEntries(LANGS.map((l) => [l, new Map(CITIES.map((c) => [slugOf(c, l), c]))])) as Record<Lang, Map<string, City>>;

export const citySlug = (slug: string, lang: Lang = "pt") => BY_SLUG[lang].get(slug);
/** A cidade de um endereço escrito em outro idioma (/en/forecast/londres-reino-unido): a página manda para o endereço certo. */
export const cityByAnySlug = (slug: string) => LANGS.map((l) => BY_SLUG[l].get(slug)).find(Boolean);
export const cityHref = (c: City, lang: Lang) => `${pathOf("previsao", lang)}/${slugOf(c, lang)}`;

/** "Santos (SP)" em português; nos outros idiomas a sigla do estado não diz nada: "Santos (Brazil)". Fora do Brasil, sempre o país. */
export function cityLabel(c: City, lang: Lang) {
  const where = lang === "pt" && c.uf ? c.uf : countryName(c.cc, lang);
  return lang === "zh" ? `${cityName(c, lang)}（${where}）` : `${cityName(c, lang)} (${where})`;
}

const STATES_ZH = places.states_zh as Record<string, string>;
/** "São Paulo, Brasil". Em chinês, o nome local vem antes, para reconhecer a cidade em placas e mapas: "Santos · 圣保罗州，巴西". */
export function cityWhere(c: City, lang: Lang) {
  const country = countryName(c.cc, lang);
  if (!c.admin1) return country;
  return lang === "zh" ? `${c.name} · ${STATES_ZH[c.admin1] ?? c.admin1}，${country}` : `${c.admin1}, ${country}`;
}

export function placeOf(c: City, lang: Lang): Place {
  return { gid: c.gid, name: cityName(c, lang), lat: c.lat, lon: c.lon, kind: "city", country_code: c.cc, sub: cityWhere(c, lang) };
}

/** Onde o site abre enquanto não sabe onde a pessoa está: uma capital que fala o idioma dela. */
const START: Record<Lang, string> = { pt: "brasilia", en: "london", es: "madrid", fr: "paris", zh: "beijing" };
export const START_PLACE = Object.fromEntries(LANGS.map((l) => [l, placeOf(CITIES.find((c) => c.capital_id === START[l])!, l)])) as Record<Lang, Place>;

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

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** A cidade com página que corresponde a um lugar: mesmo número da GeoNames, ou mesmo nome (em qualquer idioma) e país, a até 30 km. */
export function cityForPlace(p: Pick<Place, "name" | "lat" | "lon" | "country_code" | "gid">): City | undefined {
  const n = fold(p.name);
  return CITIES.find((c) => p.gid === c.gid) ??
    CITIES.find((c) => (!p.country_code || p.country_code === c.cc) && km(c, p) <= 30 && LANGS.some((l) => fold(cityName(c, l)) === n));
}

/** Um lugar guardado no aparelho (favorito, busca recente) com o nome no idioma de agora, se for uma das nossas cidades. */
export function localize(p: Place, lang: Lang): Place {
  const c = p.kind === "airport" || p.kind === "coordinate" ? undefined : cityForPlace(p);
  return c ? { ...p, gid: c.gid, name: cityName(c, lang), sub: cityWhere(c, lang), admin1: undefined, country: undefined } : p;
}
