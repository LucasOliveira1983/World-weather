"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Dict, Lang } from "./i18n";

// O idioma vem do endereço da página (/en/…), nunca do aparelho: o servidor já entrega o texto certo e nada troca depois de abrir.
const LangContext = createContext<[Lang, Dict] | null>(null);

/** `t`: só os textos deste idioma, mandados pelo servidor. */
export function LangProvider({ lang, t, children }: { lang: Lang; t: Dict; children: ReactNode }) {
  const value = useMemo<[Lang, Dict]>(() => [lang, t], [lang, t]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

/** O idioma da página e os textos dele. */
export function useLang(): [Lang, Dict] {
  const v = useContext(LangContext);
  if (!v) throw new Error("useLang fora do LangProvider");
  return v;
}
