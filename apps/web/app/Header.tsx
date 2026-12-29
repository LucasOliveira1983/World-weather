"use client";

import { CloudSun, Map as MapIcon, Video } from "lucide-react";
import Search from "./Search";
import { InstallApp, ThemeToggle } from "./Extras";
import type { Place } from "@/lib/api";
import type { Dict, Lang } from "@/lib/i18n";

/** Cabeçalho comum: marca, busca, app, tema, idioma e as abas Previsão | Mapa | Ao vivo (onde a pessoa está). */
export default function Header({ t, lang, onLang, theme, onTheme, onPick, active }: {
  t: Dict; lang: Lang; onLang: (l: Lang) => void; theme: string; onTheme: () => void;
  onPick: (p: Place) => void; active: "forecast" | "map" | "live";
}) {
  // Ícone + texto: o ícone ajuda a reconhecer, o texto tira a dúvida (nada de ícone sozinho).
  const tabs = [{ id: "forecast", href: "/", label: t.navForecast, Icon: CloudSun }, { id: "map", href: "/mapa", label: t.navMap, Icon: MapIcon },
    { id: "live", href: "/ao-vivo", label: t.navLive, Icon: Video }] as const;
  return (
    <header className="brand-rule bg-hero text-ink">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-3 px-4 pt-4 sm:px-5">
        <a href="/" className="mr-auto flex min-w-0 items-center gap-3" aria-label="WORLD WEATHER — início">
          {/* Fundo cinza-claro + sombra leve: o círculo branco do centro aparece também no tema claro */}
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface-2 sm:h-12 sm:w-12" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="" width={36} height={36} className="logo-lift h-8 w-8 sm:h-9 sm:w-9" />
          </span>
          <span className="min-w-0 font-display text-xl font-extrabold leading-none tracking-tight sm:text-2xl">
            WORLD WEATHER
            <span className="mt-1 hidden font-sans text-xs font-normal tracking-normal text-muted sm:block">{t.tagline}</span>
          </span>
        </a>
        <div className="order-last flex w-full min-w-0 sm:order-none sm:w-auto sm:flex-1 sm:justify-end"><Search t={t} lang={lang} onPick={onPick} /></div>
        <InstallApp t={t} />
        <ThemeToggle t={t} theme={theme} onToggle={onTheme} />
        <div className="flex overflow-hidden rounded-lg border border-line-strong" role="group" aria-label="Idioma / Language">
          {(["pt", "en"] as Lang[]).map((l) => (
            <button key={l} aria-pressed={lang === l} onClick={() => onLang(l)}
              className={`h-11 min-w-12 ${lang === l ? "bg-primary font-semibold text-on-primary" : "text-muted hover:text-ink"}`}>{l.toUpperCase()}</button>
          ))}
        </div>
      </div>
      <nav aria-label={t.navLabel} className="mx-auto mt-2 flex max-w-[1240px] gap-1 px-4 sm:px-5">
        {tabs.map((x) => (
          <a key={x.id} href={x.href} aria-current={active === x.id ? "page" : undefined}
            className={`flex min-h-11 items-center gap-2 border-b-[3px] px-3 text-sm font-medium ${active === x.id ? "border-primary text-ink" : "border-transparent text-muted hover:text-ink"}`}>
            <x.Icon size={18} aria-hidden="true" className={x.id === "live" && active !== "live" ? "text-live" : undefined} />{x.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
