"use client";

import { CloudSun, List, Map as MapIcon, SearchX, Video } from "lucide-react";
import Header from "./Header";
import SiteFooter from "./SiteFooter";
import { useTheme } from "./Extras";
import { openPlace } from "@/lib/place";
import { inAllLangs, pathOf } from "@/lib/routes";
import { useLang } from "@/lib/useLang";

/** Página não encontrada: diz o que houve e dá caminhos, com a busca logo acima. */
export default function NotFoundView() {
  const [lang, t] = useLang();
  const { theme, toggle } = useTheme();
  const ways = [{ href: pathOf("home", lang), label: t.navForecast, Icon: CloudSun }, { href: pathOf("mapa", lang), label: t.navMap, Icon: MapIcon },
    { href: pathOf("ao-vivo", lang), label: t.navLive, Icon: Video }, { href: pathOf("previsao", lang), label: t.byCity, Icon: List }];
  return (
    <div className="flex min-h-dvh flex-col">
      <Header t={t} lang={lang} alt={inAllLangs((l) => pathOf("home", l))} theme={theme} onTheme={toggle} onPick={(p) => openPlace(p, lang)} active={null} divider />
      <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-12 outline-none sm:px-5">
        <h1 className="flex items-start gap-2.5 font-display text-3xl font-extrabold leading-tight"><SearchX size={30} aria-hidden="true" className="mt-1 shrink-0 text-muted" />{t.nf.title}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t.nf.text}</p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {ways.map((w) => (
            <li key={w.href}><a href={w.href} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line-strong bg-surface px-4 text-sm font-medium hover:bg-surface-2"><w.Icon size={18} aria-hidden="true" className="text-muted" />{w.label}</a></li>
          ))}
        </ul>
      </main>
      <SiteFooter t={t} lang={lang} />
    </div>
  );
}
