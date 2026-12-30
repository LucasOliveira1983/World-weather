import { nearby, type Place } from "./api";
import type { Dict, Lang } from "./i18n";
import { MY_LOCATION } from "./lang";
import { joinPlace } from "./place";
import { say } from "./say";

/** Dá nome a uma posição de GPS: a cidade mais próxima (até 40 km), com estado e país.
 *  Sem cidade, "Minha localização" com o aeroporto mais próximo ou a coordenada. */
export async function placeFromCoords(lat: number, lon: number, t: Dict, lang: Lang, digits = 4): Promise<Place> {
  const la = +lat.toFixed(digits), lo = +lon.toFixed(digits);
  const here = { name: MY_LOCATION[lang], lat: la, lon: lo, kind: "gps" as const, nameless: true };
  try {
    const { city: c, airport: a } = await nearby(la, lo, lang);
    if (c) return { ...here, nameless: false, name: c.name, gid: c.gid, country_code: c.country_code, admin1: c.admin1 ?? undefined,
      sub: `${joinPlace([c.admin1, c.country ?? c.country_code], lang)} · ${t.yourLocation}` };
    if (a) return { ...here, sub: say(t, t.nearAirport, { x: `${a.city || a.name} (${a.iata ?? a.icao})` }) };
  } catch { /* sem contexto: fica a coordenada */ }
  return { ...here, sub: `${la.toFixed(2)}, ${lo.toFixed(2)}` };
}

/** Pede a posição ao navegador. Devolve "denied" sem perguntar de novo quando a pessoa já recusou. */
export async function askPosition(): Promise<{ lat: number; lon: number } | "denied" | "failed"> {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) return "failed";
  try {
    const st = await navigator.permissions?.query({ name: "geolocation" as PermissionName });
    if (st?.state === "denied") return "denied";
  } catch { /* Safari antigo: sem Permissions API, pergunta direto */ }
  return new Promise((res) => navigator.geolocation.getCurrentPosition(
    ({ coords }) => res({ lat: coords.latitude, lon: coords.longitude }),
    (e) => res(e.code === e.PERMISSION_DENIED ? "denied" : "failed"),
    { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 },
  ));
}
