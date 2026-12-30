"use client";

import { Check, ChevronDown, Globe } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/i18n";
import { LANGS, LANG_CODE, LANG_NAME, TAG, rememberLang, type Lang } from "@/lib/lang";

/**
 * Menu de idioma. Cada opção é um link de verdade para esta mesma página no outro idioma (funciona sem JavaScript
 * e o Google segue), escrita na própria língua: quem não lê a atual ainda reconhece a sua.
 * O botão mostra o idioma de agora; no celular, só a sigla.
 */
export default function LangMenu({ t, lang, alt }: { t: Dict; lang: Lang; alt: Record<Lang, string> }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", away); document.addEventListener("focusin", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("focusin", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  function choose(e: React.MouseEvent<HTMLAnchorElement>, l: Lang) {
    rememberLang(l);
    setOpen(false);
    if (l === lang) { e.preventDefault(); button.current?.focus(); return; }
    // o lugar que está na tela vai junto, com o aviso de em que idioma o nome dele está escrito
    const q = new URLSearchParams(window.location.search);
    if (q.has("lat")) { if (!q.has("hl")) q.set("hl", lang); e.currentTarget.href = `${alt[l]}?${q}`; }
  }

  return (
    <div ref={box} className="shrink-0 sm:relative">
      <button ref={button} type="button" aria-expanded={open} aria-controls="idiomas" aria-label={`${t.language}${t.colon}${LANG_NAME[lang]}`} onClick={() => setOpen((v) => !v)}
        className="flex h-11 items-center gap-1 rounded-lg border border-line-strong px-1.5 text-sm font-semibold min-[360px]:px-2 text-ink hover:bg-surface-2 sm:gap-1.5 sm:px-3 sm:font-medium">
        <Globe size={18} aria-hidden="true" className="hidden text-muted sm:block" />
        <span aria-hidden="true" className="sm:hidden">{LANG_CODE[lang]}</span><span aria-hidden="true" className="hidden sm:inline">{LANG_NAME[lang]}</span>
        <ChevronDown size={16} aria-hidden="true" className={`text-muted transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
      </button>
      <ul id="idiomas" hidden={!open} className="absolute right-4 z-30 mt-1 w-48 overflow-hidden sm:right-0 sm:top-12 sm:mt-0 rounded-lg border border-line bg-surface py-1 text-ink shadow-xl">
        {LANGS.map((l) => (
          <li key={l}>
            <a href={alt[l]} lang={TAG[l]} hrefLang={TAG[l]} aria-current={l === lang ? "true" : undefined} onClick={(e) => choose(e, l)}
              className={`flex min-h-11 items-center justify-between gap-3 px-4 text-sm hover:bg-surface-2 ${l === lang ? "font-semibold" : ""}`}>
              {LANG_NAME[l]}{l === lang && <Check size={16} aria-hidden="true" className="text-primary" />}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
