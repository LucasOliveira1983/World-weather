import { nearby, type Place } from "./api";
import type { Dict, Lang } from "./i18n";

/** Dá nome a uma posição de GPS: a cidade mais próxima (até 40 km), com estado e país.
 *  Sem cidade, "Minha localização" com o aeroporto mais próximo ou a coordenada. */
export async function placeFromCoords(lat: number, lon: number, t: Dict, lang: Lang, digits = 4): Promise<Place> {
  const la = +lat.toFixed(digits), lo = +lon.toFixed(digits);
  try {
    const { city: c, airport: a } = await nearby(la, lo, lang);
    if (c) return { name: c.name, lat: la, lon: lo, kind: "gps", country_code: c.country_code, admin1: c.admin1 ?? undefined,
      sub: [c.admin1, c.country ?? c.country_code].filter(Boolean).join(", ") + ` · ${t.yourLocation}` };
    if (a) return { name: t.myLocation, lat: la, lon: lo, kind: "gps", sub: `${t.near} ${a.city || a.name} (${a.iata ?? a.icao})` };
  } catch { /* sem contexto: fica a coordenada */ }
  return { name: t.myLocation, lat: la, lon: lo, kind: "gps", sub: `${la.toFixed(2)}, ${lo.toFixed(2)}` };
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
