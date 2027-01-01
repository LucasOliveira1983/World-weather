// "Vai chover na virada?": a noite de 31 de dezembro, das 21h às 3h, em cada cidade.
// As regras são as mesmas do resto do site (consensus.ts e outlook.ts); aqui só muda o recorte de horas.
import type { ModelSeries } from "./api";
import { consolidate, dailySummary, rainLimit } from "./consensus";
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

export interface Night { word: RainWord; sky: Sky; yes: number; of: number; mm: number; limit: number; temp: number | null; each: { group: string; mm: number }[] }
export interface CityEve { night: Night; day: { word: RainWord; max: number | null } | null }

/** A virada e o dia 1º num lugar, a partir das séries de cada modelo (passos de 3 h, em hora local). */
export function eveForecast(times: string[], models: Pick<ModelSeries, "id" | "group" | "values">[], e: Eve): CityEve | null {
  // A série começa no dia de hoje de cada lugar: onde já é dia 1º, as 21h ficaram para trás e vale só da meia-noite às 3h.
  const midnight = times.indexOf(`${e.newYear}T00:00`), nine = times.indexOf(`${e.eve}T21:00`);
  if (midnight < 0) return null;
  const idx = nine < 0 ? [midnight] : [nine, midnight], hours = idx.length * 3;
  const pick = (v: "temp" | "rain" | "cloud", f: (xs: number[]) => number, at = idx) => models.map((m) => {
    const xs = at.map((i) => m.values[v]?.[i]).filter((x): x is number => x != null);
    return { group: m.group, v: xs.length === at.length ? f(xs) : null };
  });
  const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
  // O mesmo limite das "Próximas horas": muda com o calor da noite (rainLimit).
  const warm = consolidate(pick("temp", (xs) => sum(xs) / xs.length), "consensus", "temp")?.value ?? null, limit = rainLimit(hours, warm);
  const wet = pick("rain", sum), rain = consolidate(wet, "consensus", "rain", limit, rainLimit(hours));
  if (!rain) return null;
  // Um voto por instituto: o ECMWF faz duas previsões, que juntas valem uma.
  const groups = new Map<string, number[]>();
  for (const { group, v } of wet) if (v != null) groups.set(group, [...(groups.get(group) ?? []), v]);
  const each = [...groups].map(([group, xs]) => ({ group, mm: sum(xs) / xs.length }));
  const cloud = consolidate(pick("cloud", (xs) => sum(xs) / xs.length), "consensus", "cloud");
  const day = dailySummary(times, models as ModelSeries[], "consensus", () => true).find((d) => d.date === e.newYear);
  return {
    night: { word: rainWord(rain), sky: skyOf({ rain, cloud }), yes: each.filter((x) => x.mm >= limit).length, of: each.length, mm: rain.value, limit,
      temp: consolidate(pick("temp", (xs) => xs[0], [midnight]), "consensus", "temp")?.value ?? null, each },
    day: day ? { word: rainWord(day.rain), max: day.tmax?.value ?? null } : null,
  };
}

/** A resposta em duas ou três palavras, com os nomes que os vídeos e as artes usam. */
export type Answer = "dry" | "slim" | "maybe" | "likely" | "heavy";
export const answerOf = (n: Pick<Night, "word">): Answer => (n.word === "none" ? "dry" : n.word);

/** "Nenhum dos 7 institutos prevê chuva", "1 de 7 institutos prevê chuva", "Os 7 institutos preveem chuva". */
export const votes = (n: Pick<Night, "yes" | "of"> & { word?: RainWord }) =>
  n.yes === 0 && n.word === "slim" ? `Nenhum dos ${n.of} institutos prevê mais que garoa` : n.yes === 0 ? `Nenhum dos ${n.of} institutos prevê chuva` : n.yes === n.of ? `Os ${n.of} institutos preveem chuva` : `${n.yes} de ${n.of} institutos ${n.yes === 1 ? "prevê" : "preveem"} chuva`;

/** `utc`: só nas cidades de fora do Brasil, a diferença para Greenwich em 31 de dezembro (diz a que horas de Brasília é a virada lá). */
export interface Spot { id: string; name: string; uf: string; lat: number; lon: number; href: string; utc?: number }
/**
 * A virada pelo mundo, na ordem em que ela acontece. O site é mundial: estas vêm antes das regiões do Brasil.
 * A API aceita 60 lugares por consulta: hoje são 10 aqui e 50 no Brasil.
 */
const WORLD: [id: string, utc: number, extra?: { name: string; cc: string; sub: string; gid: number; lat: number; lon: number }][] = [
  ["sydney", 11, { name: "Sydney", cc: "AU", sub: "Nova Gales do Sul, Austrália", gid: 2147714, lat: -33.868, lon: 151.207 }],
  ["toquio-japao", 9],
  ["dubai", 4, { name: "Dubai", cc: "AE", sub: "Dubai, Emirados Árabes Unidos", gid: 292223, lat: 25.077, lon: 55.309 }],
  ["cidade-do-cabo-africa-do-sul", 2],
  ["paris-franca", 1],
  ["londres-reino-unido", 0],
  ["lisboa-portugal", 0],
  ["buenos-aires-argentina", -3],
  ["nova-york", -5, { name: "Nova York", cc: "US", sub: "Nova York, Estados Unidos", gid: 5128581, lat: 40.714, lon: -74.006 }],
  ["los-angeles", -8, { name: "Los Angeles", cc: "US", sub: "Califórnia, Estados Unidos", gid: 5368361, lat: 34.052, lon: -118.244 }],
];
/** A que horas de Brasília é a meia-noite num lugar: Sydney (+11) "às 10h", Buenos Aires (−3) "à meia-noite", Nova York (−5) "às 2h". */
export const midnightInBrasilia = (utc: number) => { const h = (((21 - utc) % 24) + 24) % 24; return h === 0 ? "à meia-noite" : `${h === 1 ? "à" : "às"} ${h}h`; };
/** Já passou da meia-noite lá? */
export const alreadyNewYear = (utc: number, e: Pick<Eve, "newYear">, now: number) => now >= Date.parse(`${e.newYear}T00:00:00Z`) - utc * 3600000;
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
  ["Rio de Janeiro", "rio-de-janeiro-rj cabo-frio-rj buzios-rj angra-dos-reis-rj paraty-rj petropolis-rj"],
  ["Sudeste e Centro-Oeste", "sao-paulo-sp campinas-sp belo-horizonte-mg vitoria-es brasilia-df goiania-go caldas-novas-go cuiaba-mt campo-grande-ms"],
  ["Norte", "belem-pa macapa-ap manaus-am boa-vista-rr porto-velho-ro rio-branco-ac palmas-to"],
  ["Nordeste", "salvador-ba porto-seguro-ba aracaju-se maceio-al maragogi-al recife-pe fernando-de-noronha-pe joao-pessoa-pb natal-rn fortaleza-ce jericoacoara-ce teresina-pi sao-luis-ma"],
  ["Sul", "florianopolis-sc balneario-camboriu-sc curitiba-pr foz-do-iguacu-pr porto-alegre-rs gramado-rs"],
  ["Litoral de São Paulo", "ubatuba-sp ilhabela-sp sao-sebastiao-sp bertioga-sp guaruja-sp santos-sp sao-vicente-sp praia-grande-sp itanhaem-sp"],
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
const abroad = ([id, utc, x]: (typeof WORLD)[number]): Spot => {
  if (x) return { id, name: x.name, uf: "", utc, lat: x.lat, lon: x.lon, href: `/?${placeQuery({ name: x.name, lat: x.lat, lon: x.lon, kind: "city", sub: x.sub, country_code: x.cc, gid: x.gid }, "pt")}` };
  const c = CITIES.find((c) => c.slug === id)!;
  return { id, name: c.name, uf: "", utc, lat: c.lat, lon: c.lon, href: cityHref(c, "pt") };
};
export const SPOTS: { title: string; note?: string; spots: Spot[] }[] = [{ title: "Pelo mundo", note: "Na ordem em que a virada acontece, no horário de Brasília.", spots: WORLD.map(abroad) }, ...REGIONS.map(([title, ids]) => ({ title, spots: ids.split(" ").map(spot) }))];
export const ALL_SPOTS = SPOTS.flatMap((r) => r.spots);
