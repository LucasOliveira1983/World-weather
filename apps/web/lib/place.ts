// Um lugar escolhido pela pessoa: como ele se escreve na tela e no endereço da página.
import { placeById, type Place } from "./api";
import { cityForPlace, cityHref, cityWhere, cityName } from "./cities";
import { countryName } from "./format";
import { MY_LOCATION, isLang, type Lang } from "./lang";
import { pathOf } from "./routes";

/** "São Paulo, Brasil" ou "圣保罗州，巴西": estado e país, com a vírgula do idioma. */
export const joinPlace = (parts: (string | null | undefined)[], lang: Lang) => parts.filter(Boolean).join(lang === "zh" ? "，" : ", ");

/** A linha pequena embaixo do nome: onde fica o lugar. */
export function subtitle(p: Place, lang: Lang): string {
  if (p.kind === "airport") return [p.iata ?? p.icao, p.admin1, countryName(p.country_code, lang)].filter(Boolean).join(" · ");
  return p.sub ?? joinPlace([p.admin1, p.country], lang);
}

const isHere = (p: Place) => !!p.nameless || Object.values(MY_LOCATION).includes(p.name);
/** O lugar tem nome de cidade? "Minha localização" (em qualquer idioma) e coordenada não têm. */
export const hasCityName = (p: Place) => p.kind !== "coordinate" && p.kind !== "airport" && !isHere(p);

/** O número do lugar, só quando o nome dele pode não estar em português (é por ele que a API acha o nome para o INMET e as câmeras). */
export const gidIfForeign = (p: Place, lang: Lang) => (lang !== "pt" || window.location.search.includes("hl=") ? p.gid : undefined);

/** Endereço que abre neste lugar: ?lat=…&lon=…&name=… */
export function placeQuery(p: Place, lang: Lang) {
  const u = new URLSearchParams({ lat: String(p.lat), lon: String(p.lon), name: p.name, kind: p.kind ?? "city" });
  const sub = p.kind === "airport" ? p.admin1 : subtitle(p, lang); // aeroporto: a cidade; código e país vão à parte
  if (sub) u.set("sub", sub);
  if (p.iata || p.icao) u.set("code", (p.iata ?? p.icao)!);
  if (p.country_code) u.set("cc", p.country_code);
  if (p.gid) u.set("id", String(p.gid));
  return u.toString();
}

/** O lugar que está no endereço da página. `written`: idioma em que o nome foi escrito, quando não é o desta página. */
export function placeFromUrl(search: string, lang: Lang): { place: Place; written: Lang | null } | null {
  const u = new URLSearchParams(search), lat = Number(u.get("lat")), lon = Number(u.get("lon"));
  if (!u.get("lat") || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  const hl = u.get("hl"), id = Number(u.get("id"));
  const place: Place = {
    name: u.get("name") || `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon, kind: (u.get("kind") as Place["kind"]) || "coordinate",
    sub: u.get("sub") || undefined, country_code: u.get("cc")?.toUpperCase().slice(0, 2) || undefined, gid: Number.isInteger(id) && id > 0 ? id : undefined,
  };
  const code = u.get("code")?.toUpperCase().slice(0, 4);
  if (place.kind === "airport" && code) Object.assign(place, { admin1: place.sub, sub: undefined }, code.length === 3 ? { iata: code } : { icao: code });
  return { place, written: isLang(hl) && hl !== lang ? hl : null };
}

/** O mesmo lugar com o nome no idioma da página. Aeroporto e coordenada ficam como estão. */
export async function translate(p: Place, lang: Lang): Promise<Place> {
  if (isHere(p)) return { ...p, name: MY_LOCATION[lang], nameless: true };
  if (p.kind === "coordinate" || p.kind === "airport") return p;
  const c = cityForPlace(p);
  if (c) return { ...p, name: cityName(c, lang), sub: cityWhere(c, lang), gid: c.gid };
  try {
    if (p.gid) { const n = await placeById(p.gid, lang); return { ...p, name: n.name, sub: joinPlace([n.admin1, n.country], lang) }; }
  } catch { /* geocodificador fora do ar: fica o nome antigo, só o país muda */ }
  return { ...p, sub: countryName(p.country_code, lang) || p.sub };
}

/** Da busca para a previsão: abre a página da cidade, se ela tiver uma; senão, a previsão daquele lugar. */
export function openPlace(p: Place, lang: Lang) {
  const c = p.kind === "airport" ? undefined : cityForPlace(p);
  window.location.href = c ? cityHref(c, lang) : `${pathOf("home", lang)}?${placeQuery(p, lang)}`;
}
