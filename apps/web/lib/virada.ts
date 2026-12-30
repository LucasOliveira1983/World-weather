// "Vai chover na virada?": a noite de 31 de dezembro, das 21h às 3h, em cada cidade.
// As regras são as mesmas do resto do site (consensus.ts e outlook.ts); aqui só muda o recorte de horas.
import type { ModelSeries } from "./api";
import { consolidate, dailySummary } from "./consensus";
import { rainWord, skyOf, type RainWord, type Sky } from "./outlook";
import { CITIES, cityHref } from "./cities";
import { placeQuery } from "./place";

/** A virada que interessa agora. `days`: quantos dias faltam para o 31 de dezembro. `started`: já passou da meia-noite. */
export interface Eve { eve: string; newYear: string; year: number; days: number; started: boolean }
/** As horas que a página mostra: depois da meia-noite, só o que falta. */
export const hoursOf = (e: Eve) => (e.started ? "da meia-noite às 3h" : "das 21h às 3h");

const DAY = 86400000;
/** Pelo relógio de Brasília. Até as 6h de 1º de janeiro ainda vale a virada que está acontecendo. */
export function eveOf(now: Date): Eve {
  const local = new Date(now.getTime() - 3 * 3600000); // Brasília: UTC−3 o ano todo
  const y = local.getUTCFullYear(), during = local.getUTCMonth() === 0 && local.getUTCDate() === 1 && local.getUTCHours() < 6;
  const eveYear = during ? y - 1 : y, today = Date.UTC(y, local.getUTCMonth(), local.getUTCDate());
  return { eve: `${eveYear}-12-31`, newYear: `${eveYear + 1}-01-01`, year: eveYear + 1, days: Math.max(0, Math.round((Date.UTC(eveYear, 11, 31) - today) / DAY)), started: during };
}
/** Nenhum instituto prevê com mais de 15 dias: antes disso a página só avisa quando volta. */
export const HORIZON = 14;

/** Chove a partir de 0,5 mm em 6 horas: o mesmo limite das "Próximas horas". */
const WET = 0.5;
export interface Night { word: RainWord; sky: Sky; yes: number; of: number; mm: number; temp: number | null; each: { group: string; mm: number }[] }
export interface CityEve { night: Night; day: { word: RainWord; max: number | null } | null }

/** A virada e o dia 1º num lugar, a partir das séries de cada modelo (passos de 3 h, em hora local). */
export function eveForecast(times: string[], models: Pick<ModelSeries, "id" | "group" | "values">[], e: Eve): CityEve | null {
  // A série começa no dia de hoje de cada lugar: onde já é dia 1º, as 21h ficaram para trás e vale só da meia-noite às 3h.
  const midnight = times.indexOf(`${e.newYear}T00:00`), nine = times.indexOf(`${e.eve}T21:00`);
  if (midnight < 0) return null;
  const idx = nine < 0 ? [midnight] : [nine, midnight], limit = (WET * idx.length) / 2;
  const pick = (v: "temp" | "rain" | "cloud", f: (xs: number[]) => number, at = idx) => models.map((m) => {
    const xs = at.map((i) => m.values[v]?.[i]).filter((x): x is number => x != null);
    return { group: m.group, v: xs.length === at.length ? f(xs) : null };
  });
  const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
  const wet = pick("rain", sum), rain = consolidate(wet, "consensus", "rain", limit);
  if (!rain) return null;
  // Um voto por instituto: o ECMWF faz duas previsões, que juntas valem uma.
  const groups = new Map<string, number[]>();
  for (const { group, v } of wet) if (v != null) groups.set(group, [...(groups.get(group) ?? []), v]);
  const each = [...groups].map(([group, xs]) => ({ group, mm: sum(xs) / xs.length }));
  const cloud = consolidate(pick("cloud", (xs) => sum(xs) / xs.length), "consensus", "cloud");
  const day = dailySummary(times, models as ModelSeries[], "consensus", () => true).find((d) => d.date === e.newYear);
  return {
    night: { word: rainWord(rain), sky: skyOf({ rain, cloud }), yes: each.filter((x) => x.mm >= limit).length, of: each.length, mm: rain.value,
      temp: consolidate(pick("temp", (xs) => xs[0], [midnight]), "consensus", "temp")?.value ?? null, each },
    day: day ? { word: rainWord(day.rain), max: day.tmax?.value ?? null } : null,
  };
}

/**
 * A resposta em duas ou três palavras. Aqui o voto de cada instituto está à vista: com um só prevendo chuva,
 * "sem chuva" pareceria contradição, então vira "pouca chance".
 */
export type Answer = "dry" | "slim" | "maybe" | "likely" | "heavy";
export const answerOf = (n: Pick<Night, "word" | "yes">): Answer => (n.word === "none" ? (n.yes ? "slim" : "dry") : n.word);

/** "Nenhum dos 7 institutos prevê chuva", "1 de 7 institutos prevê chuva", "Os 7 institutos preveem chuva". */
export const votes = (n: Pick<Night, "yes" | "of">) =>
  n.yes === 0 ? `Nenhum dos ${n.of} institutos prevê chuva` : n.yes === n.of ? `Os ${n.of} institutos preveem chuva` : `${n.yes} de ${n.of} institutos ${n.yes === 1 ? "prevê" : "preveem"} chuva`;

export interface Spot { id: string; name: string; uf: string; lat: number; lon: number; href: string }
/** Praias e serras muito procuradas na virada que ainda não têm página própria (coordenadas da GeoNames). */
const EXTRA: [id: string, name: string, uf: string, state: string, gid: number, lat: number, lon: number][] = [
  ["praia-grande-sp", "Praia Grande", "SP", "São Paulo", 3452465, -24.006, -46.403],
  ["sao-vicente-sp", "São Vicente", "SP", "São Paulo", 3448136, -23.963, -46.392],
  ["bertioga-sp", "Bertioga", "SP", "São Paulo", 3470052, -23.854, -46.139],
  ["itanhaem-sp", "Itanhaém", "SP", "São Paulo", 3460791, -24.183, -46.789],
  ["sao-sebastiao-sp", "São Sebastião", "SP", "São Paulo", 3448257, -23.76, -45.41],
  ["ilhabela-sp", "Ilhabela", "SP", "São Paulo", 3461425, -23.778, -45.358],
  ["buzios-rj", "Búzios", "RJ", "Rio de Janeiro", 3471487, -22.747, -41.882],
  ["paraty-rj", "Paraty", "RJ", "Rio de Janeiro", 3455036, -23.218, -44.713],
  ["balneario-camboriu-sc", "Balneário Camboriú", "SC", "Santa Catarina", 3471039, -26.991, -48.635],
  ["gramado-rs", "Gramado", "RS", "Rio Grande do Sul", 3462284, -29.379, -50.874],
  ["jericoacoara-ce", "Jericoacoara", "CE", "Ceará", 6317383, -2.795, -40.513],
  ["maragogi-al", "Maragogi", "AL", "Alagoas", 3395458, -9.012, -35.223],
];
const REGIONS: [title: string, ids: string][] = [
  ["Litoral de São Paulo", "santos-sp guaruja-sp praia-grande-sp sao-vicente-sp bertioga-sp itanhaem-sp sao-sebastiao-sp ilhabela-sp ubatuba-sp"],
  ["Rio de Janeiro", "rio-de-janeiro-rj cabo-frio-rj buzios-rj angra-dos-reis-rj paraty-rj petropolis-rj"],
  ["Sul", "florianopolis-sc balneario-camboriu-sc curitiba-pr foz-do-iguacu-pr porto-alegre-rs gramado-rs"],
  ["Nordeste", "salvador-ba porto-seguro-ba aracaju-se maceio-al maragogi-al recife-pe fernando-de-noronha-pe joao-pessoa-pb natal-rn fortaleza-ce jericoacoara-ce teresina-pi sao-luis-ma"],
  ["Sudeste e Centro-Oeste", "sao-paulo-sp campinas-sp belo-horizonte-mg vitoria-es brasilia-df goiania-go caldas-novas-go cuiaba-mt campo-grande-ms"],
  ["Norte", "belem-pa macapa-ap manaus-am boa-vista-rr porto-velho-ro rio-branco-ac palmas-to"],
];
function spot(id: string): Spot {
  const x = EXTRA.find((e) => e[0] === id);
  if (x) {
    const [, name, uf, state, gid, lat, lon] = x;
    return { id, name, uf, lat, lon, href: `/?${placeQuery({ name, lat, lon, kind: "city", sub: `${state}, Brasil`, country_code: "BR", gid }, "pt")}` };
  }
  const c = CITIES.find((c) => c.slug === id)!;
  return { id, name: c.name, uf: c.uf!, lat: c.lat, lon: c.lon, href: cityHref(c, "pt") };
}
export const SPOTS: { title: string; spots: Spot[] }[] = REGIONS.map(([title, ids]) => ({ title, spots: ids.split(" ").map(spot) }));
export const ALL_SPOTS = SPOTS.flatMap((r) => r.spots);
