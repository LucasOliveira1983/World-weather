"use client";

import { useCallback, useEffect, useState } from "react";
import type { Lang } from "./i18n";

/** Idioma guardado no aparelho (português quando não há escolha). */
export function storedLang(): Lang {
  try { return localStorage.getItem("ww-lang") === "en" ? "en" : "pt"; } catch { return "pt"; }
}

/** Idioma da página, igual em todas elas. Também avisa o navegador e os leitores de tela em que língua o texto está. */
export function useLang(): [Lang, (l: Lang) => void] {
  const [lang, set] = useState<Lang>("pt");
  useEffect(() => set(storedLang()), []);
  useEffect(() => { document.documentElement.lang = lang === "pt" ? "pt-BR" : "en"; }, [lang]);
  const change = useCallback((l: Lang) => { set(l); try { localStorage.setItem("ww-lang", l); } catch {} }, []);
  return [lang, change];
}
