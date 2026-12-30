// Os textos do site, um arquivo por idioma em lib/text. O português é a referência: os outros têm as mesmas chaves.
// Só o servidor importa `dict`: ele manda para o navegador apenas o idioma da página (app/[lang]/layout.tsx).
// No navegador, os textos vêm de useLang(). Um teste confere isto: os cinco juntos pesariam 30 kB em cada visita.
import en from "./text/en";
import es from "./text/es";
import fr from "./text/fr";
import pt, { type Dict } from "./text/pt";
import zh from "./text/zh";
import type { Lang } from "./lang";

export type { Dict, Lang };
export const dict: Record<Lang, Dict> = { pt, en, es, fr, zh };
