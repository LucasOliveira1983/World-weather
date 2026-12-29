// Previsão buscada no servidor para as páginas de cidade (o Google lê o texto já pronto, sem JavaScript).
import type { Compare } from "./api";
import { dailySummary, type Day } from "./consensus";

const API = process.env.API_URL ?? "http://localhost:8000";
/** As páginas de cidade são refeitas a cada 6 h: suficiente para o Google e leve para a cota do Open-Meteo. */
export const CITY_REVALIDATE = 21600;

export interface CityForecast { days: Day[]; timezone: string; models: number; groups: number }

export async function cityForecast(lat: number, lon: number): Promise<CityForecast | null> {
  try {
    // Mesma chamada que o navegador faz para esta cidade: aproveita o cache da API.
    const r = await fetch(`${API}/v1/forecast/compare?lat=${lat}&lon=${lon}&mode=consensus&days=15`,
      { next: { revalidate: CITY_REVALIDATE } });
    if (!r.ok) return null;
    const d = (await r.json()) as Compare;
    return {
      days: dailySummary(d.times, d.models, "consensus", () => true).slice(0, 7),
      timezone: d.location.timezone, models: d.models.length, groups: new Set(d.models.map((m) => m.group)).size,
    };
  } catch {
    return null; // sem previsão agora: a página sai só com o texto e os links, e o app carrega no navegador
  }
}
