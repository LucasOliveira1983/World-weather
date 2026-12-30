// Os idiomas do site. Para acrescentar um: esta lista, um arquivo em lib/text, os caminhos em lib/paths.json,
// os nomes de lugares em apps/api/app/data/nomes.json e o código aceito pela API (apps/api/app/langs.py).
export const LANGS = ["pt", "en", "es", "fr", "zh"] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (x: unknown): x is Lang => (LANGS as readonly unknown[]).includes(x);

/** Cada idioma com o próprio nome: quem não lê português ainda reconhece o seu. */
export const LANG_NAME: Record<Lang, string> = { pt: "Português", en: "English", es: "Español", fr: "Français", zh: "中文" };
/** Versão curta, para o celular. */
export const LANG_CODE: Record<Lang, string> = { pt: "PT", en: "EN", es: "ES", fr: "FR", zh: "中文" };
/** Código que vai no <html lang>: diz ao navegador e aos leitores de tela em que língua a página está. */
export const TAG: Record<Lang, string> = { pt: "pt-BR", en: "en", es: "es", fr: "fr", zh: "zh-CN" };
/** Formato de números e datas. */
export const LOCALE: Record<Lang, string> = { pt: "pt-BR", en: "en-US", es: "es", fr: "fr", zh: "zh-CN" };

/** Guarda o idioma escolhido no aparelho: a página inicial passa a abrir direto nele (regras em next.config.mjs). */
export const rememberLang = (l: Lang) => { document.cookie = `ww-lang=${l}; path=/; max-age=31536000; samesite=lax`; };

/** "Minha localização" em cada idioma: reconhece um lugar salvo sem nome de cidade, em qualquer idioma em que tenha sido salvo. */
export const MY_LOCATION: Record<Lang, string> = { pt: "Minha localização", en: "My location", es: "Mi ubicación", fr: "Ma position", zh: "我的位置" };
