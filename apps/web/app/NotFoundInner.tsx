"use client";

import { useEffect, useState } from "react";
import NotFoundView from "./NotFoundView";
import type { Dict } from "@/lib/i18n";
import { TAG, type Lang } from "@/lib/lang";
import { langOfPath } from "@/lib/routes";
import pt from "@/lib/text/pt";
import { LangProvider } from "@/lib/useLang";

const OTHERS: Record<Exclude<Lang, "pt">, () => Promise<{ default: Dict }>> = {
  en: () => import("@/lib/text/en"), es: () => import("@/lib/text/es"), fr: () => import("@/lib/text/fr"), zh: () => import("@/lib/text/zh"),
};

/** Página não encontrada, no idioma do endereço digitado (/en/qualquer-coisa → inglês). */
export default function NotFoundInner() {
  const [now, setNow] = useState<{ lang: Lang; t: Dict }>({ lang: "pt", t: pt });
  useEffect(() => {
    const lang = langOfPath(window.location.pathname);
    if (lang !== "pt") OTHERS[lang]().then((m) => { setNow({ lang, t: m.default }); document.documentElement.lang = TAG[lang]; document.title = `${m.default.nf.title} · WORLD WEATHER`; }).catch(() => {});
  }, []);
  return <LangProvider {...now}><NotFoundView /></LangProvider>;
}
