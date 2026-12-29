import type { Place } from "./api";
import { cityForPlace, cityHref } from "./cities";

/** Da busca para a previsão: abre a página da cidade, se ela tiver uma; senão, a previsão daquele lugar. */
export function openPlace(p: Place) {
  const c = cityForPlace(p);
  if (c) { window.location.href = cityHref(c); return; }
  const q = new URLSearchParams({ lat: String(p.lat), lon: String(p.lon), name: p.name, kind: p.kind ?? "city" });
  const sub = p.sub ?? [p.admin1, p.country].filter(Boolean).join(", ");
  if (sub) q.set("sub", sub);
  if (p.country_code) q.set("cc", p.country_code);
  window.location.href = `/?${q}`;
}
