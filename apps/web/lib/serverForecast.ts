// Previsão buscada no servidor para as páginas de cidade (o Google lê o texto já pronto, sem JavaScript).
import { unstable_cache } from "next/cache";
import type { Compare, Consolidated } from "./api";
import { dailySummary, rainChance } from "./consensus";
import type { Lang } from "./lang";
import { ALL_SPOTS, eveForecast, type CityEve, type Eve } from "./virada";

const API = process.env.API_URL ?? "http://localhost:8000", HOUR = 3600;

/** Só o que o resumo escreve: cada página guardada conta na cota grátis da Vercel (200 mil gravações de 8 KB por mês). */
export interface SummaryDay {
  date: string;
  tmax: Pick<Consolidated, "value" | "agreement"> | null; tmin: Pick<Consolidated, "value" | "agreement"> | null;
  rain: Pick<Consolidated, "value" | "rain_prob"> | null; wind: Pick<Consolidated, "value"> | null;
}
export interface CityForecast { days: SummaryDay[]; groups: number }

async function compute(lat: number, lon: number): Promise<CityForecast> {
  // Mesma chamada que o navegador faz para esta cidade: aproveita o cache da API.
  const r = await fetch(`${API}/v1/forecast/compare?lat=${lat}&lon=${lon}&mode=consensus&days=15`, { cache: "no-store" });
  if (!r.ok) throw new Error(`previsão indisponível (${r.status})`);
  const d = (await r.json()) as Compare, n = (x: number) => +x.toFixed(2);
  return {
    days: dailySummary(d.times, d.models, "consensus", () => true).slice(0, 7).map((x) => ({
      date: x.date,
      tmax: x.tmax && { value: n(x.tmax.value), agreement: n(x.tmax.agreement) }, tmin: x.tmin && { value: n(x.tmin.value), agreement: n(x.tmin.agreement) },
      rain: x.rain && { value: n(x.rain.value), rain_prob: rainChance(x.rain) }, wind: x.wind && { value: n(x.wind.value) },
    })),
    groups: new Set(d.models.map((m) => m.group)).size,
  };
}

// Os cinco idiomas dividem a mesma previsão guardada. A página em português é refeita no máximo a cada 12 h e as outras
// a cada 24 h (os números ao vivo substituem estes assim que a página abre). Mesmo com as 870 páginas visitadas todo dia,
// são cerca de 157 mil gravações por mês: cabe na cota grátis.
const every12h = unstable_cache(compute, ["city-forecast", "chuva-2"], { revalidate: 12 * HOUR });
const every24h = unstable_cache(compute, ["city-forecast", "chuva-2"], { revalidate: 24 * HOUR });
/** Sem previsão agora, a página sai só com o texto e os links, e tenta de novo em 10 minutos (sem isto ficaria assim até a próxima publicação). */
const retrySoon = unstable_cache(async () => Date.now(), ["city-retry"], { revalidate: 600 });

export async function cityForecast(lat: number, lon: number, lang: Lang): Promise<CityForecast | null> {
  try {
    return await (lang === "pt" ? every12h : every24h)(lat, lon);
  } catch {
    await retrySoon().catch(() => null);
    return null;
  }
}

/** A virada do ano nas cidades da página /reveillon: uma consulta só para todas, refeita a cada meia hora. Um dia a mais: no Acre ainda é ontem. */
async function computeEve(eve: Eve): Promise<{ at: string; results: Record<string, CityEve | null> }> {
  const points = ALL_SPOTS.map((s) => `${s.lat},${s.lon}`).join(";");
  const r = await fetch(`${API}/v1/forecast/many?days=${Math.min(16, eve.days + 3)}&points=${encodeURIComponent(points)}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`previsão indisponível (${r.status})`);
  const d = (await r.json()) as { at: string; places: { times: string[]; models: Compare["models"] }[] }, n = (x: number) => +x.toFixed(1);
  return { at: d.at, results: Object.fromEntries(ALL_SPOTS.map((s, i) => {
    const x = eveForecast(d.places[i].times, d.places[i].models, eve);
    return [s.id, x && { night: { ...x.night, mm: n(x.night.mm), temp: x.night.temp, each: x.night.each.map((e) => ({ group: e.group, mm: +e.mm.toFixed(2) })) }, day: x.day }];
  })) };
}
// A quantidade de lugares entra na chave: mudou a lista, a resposta guardada antes da publicação não serve mais.
const everyHalfHour = unstable_cache(computeEve, ["virada", String(ALL_SPOTS.length)], { revalidate: 1800 });
export async function eveResults(eve: Eve) {
  try { return await everyHalfHour(eve); } catch { await retrySoon().catch(() => null); return null; }
}
