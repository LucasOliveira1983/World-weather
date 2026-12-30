// Endereços do site em cada idioma. O português fica na raiz (/mapa); os outros, atrás do código (/en/map).
// As pastas de app/[lang] têm nome em português; next.config.mjs liga cada endereço daqui à pasta certa.
import { LANGS, type Lang } from "./lang";
import paths from "./paths.json";

export type PageId = "home" | keyof typeof paths;

export const pathOf = (page: PageId, lang: Lang): string => (page === "home" ? (lang === "pt" ? "/" : `/${lang}`) : paths[page][lang]);

/** O mesmo endereço nos cinco idiomas: alimenta o menu de idioma e os avisos ao Google (hreflang). */
export const inAllLangs = (f: (l: Lang) => string) => Object.fromEntries(LANGS.map((l) => [l, f(l)])) as Record<Lang, string>;

/** Idioma de um endereço: "/en/map" → "en"; sem código, português. */
export function langOfPath(pathname: string): Lang {
  const first = pathname.split("/")[1];
  return LANGS.find((l) => l !== "pt" && l === first) ?? "pt";
}
