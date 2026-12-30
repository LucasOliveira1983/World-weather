// Monta as frases a partir dos modelos de lib/text. Os textos são só dados: o servidor manda para o navegador
// apenas os do idioma da página, e quem traduz não precisa mexer em código.
import type { Dict } from "./i18n";

type Value = string | number | null | undefined;

// Francês: o artigo de "Le Caire" se junta à preposição ("au Caire", "du Caire"), e "de" perde o "e" antes de vogal ("d’Athènes").
const FRENCH: Record<string, (x: string) => string> = {
  à: (x) => (x.startsWith("Le ") ? `au ${x.slice(3)}` : x.startsWith("Les ") ? `aux ${x.slice(4)}` : `à ${x}`),
  de: (x) => (x.startsWith("Le ") ? `du ${x.slice(3)}` : x.startsWith("Les ") ? `des ${x.slice(4)}` : /^[aeiouy]/i.test(x.normalize("NFD")) ? `d’${x}` : `de ${x}`),
};

/**
 *   {city}                troca pelo valor
 *   {n|dia|dias}          singular ou plural, pelo número (em francês, 0 também é singular)
 *   {place@de}            francês: a preposição já junta ao nome
 *   [, a cada {per} s]    trecho que some quando falta o valor (null)
 */
export function say(t: Pick<Dict, "zeroIsOne">, model: string, v: Record<string, Value> = {}): string {
  return model
    .replace(/\[([^[\]]*)\]/g, (_, part: string) => ([...part.matchAll(/\{([^{}|@]+)/g)].every(([, k]) => v[k] != null) ? part : ""))
    .replace(/\{([^{}|@]+)(?:@([^{}|]+)|\|([^{}|]*)\|([^{}|]*))?\}/g, (all, k: string, prep?: string, one?: string, many?: string) => {
      const x = v[k];
      if (x === undefined) return all; // esquecimento no código: aparece "{n}" na tela, e os testes acusam
      if (one !== undefined) return Number(x) === 1 || (t.zeroIsOne && Number(x) === 0) ? one : many!;
      const s = x === null ? "" : String(x);
      return prep ? FRENCH[prep](s) : s;
    });
}

/** "hoje, amanhã e quinta" */
export const listOf = (t: Dict, xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(t.s.list[0])}${t.s.list[1]}${xs[xs.length - 1]}` : xs[0] ?? "");

/** "em 31°" ou "entre 31° e 32°" */
const at = (t: Dict, a: string, b: string) => say(t, t.s.at[a === b ? 0 : 1], { a, b });
/** Quantas previsões ficam juntas. "previsões", não "institutos": o ECMWF tem duas (a tradicional e a de IA). */
export const scoreLine = (t: Dict, k: number, n: number, a: string, b: string) => say(t, t.s.scoreLine[k === n && n > 1 ? 0 : 1], { k, n, at: at(t, a, b) });
/** Dia incerto: a frase dá a distância entre a menor e a maior, senão o número grande parece mais certo do que é. */
export const scoreWide = (t: Dict, min: string, max: string, k: number, n: number, a: string, b: string) => say(t, t.s.scoreWide, { min, max, k, n, at: at(t, a, b) });
/** "hoje", "amanhã", "quinta" (em espanhol, "el jueves"). */
export const whenDay = (t: Dict, i: number, wd: string) => say(t, t.s.whenDay[Math.min(i, 2)], { wd });
