"use client";

import { CloudSun, Map as MapIcon, Video } from "lucide-react";
import Search from "./Search";
import { InstallApp, ThemeToggle } from "./Extras";
import type { Place } from "@/lib/api";
import type { Dict, Lang } from "@/lib/i18n";

/**
 * Cabeçalho comum: marca, busca, app, tema, idioma e as abas Previsão | Mapa | Ao vivo (onde a pessoa está).
 * Celular e tablet: a busca tem uma linha só para ela. No computador, tudo cabe numa linha.
 * `divider`: linha embaixo das abas, nas páginas em que o fundo muda logo abaixo.
 */
export default function Header({ t, lang, onLang, theme, onTheme, onPick, active, divider = false }: {
  t: Dict; lang: Lang; onLang: (l: Lang) => void; theme: string; onTheme: () => void;
  onPick: (p: Place) => void; active: "forecast" | "map" | "live" | null; divider?: boolean;
}) {
  // Ícone + texto: o ícone ajuda a reconhecer, o texto tira a dúvida (nada de ícone sozinho).
  const tabs = [{ id: "forecast", href: "/", label: t.navForecast, Icon: CloudSun }, { id: "map", href: "/mapa", label: t.navMap, Icon: MapIcon },
    { id: "live", href: "/ao-vivo", label: t.navLive, Icon: Video }] as const;
  const other: Lang = lang === "pt" ? "en" : "pt";
  return (
    <header className="brand-rule bg-hero text-ink">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-on-primary">{t.skip}</a>
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-2 gap-y-3 px-4 pt-4 sm:gap-x-3 sm:px-5">
        <a href="/" className="mr-auto flex min-w-0 items-center gap-2 sm:gap-3" aria-label={t.home}>
          {/* Fundo cinza-claro + sombra leve: o círculo branco do centro aparece também no tema claro */}
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface-2 sm:h-12 sm:w-12" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="" width={36} height={36} className="logo-lift h-8 w-8 sm:h-9 sm:w-9" />
          </span>
          {/* No celular o nome encolhe junto com a tela, para caber na mesma linha dos botões */}
          <span className="min-w-0 whitespace-nowrap font-display text-[clamp(0.9rem,4.6vw,1.25rem)] font-extrabold leading-none tracking-tight sm:text-2xl sm:leading-none">
            WORLD WEATHER
            <span className="mt-1 hidden font-sans text-xs font-normal tracking-normal text-muted sm:block lg:hidden xl:block">{t.tagline}</span>
          </span>
        </a>
        <div className="order-last flex w-full min-w-0 lg:order-none lg:w-auto lg:flex-1 lg:justify-end"><Search t={t} lang={lang} onPick={onPick} /></div>
        <InstallApp t={t} />
        <ThemeToggle t={t} theme={theme} onToggle={onTheme} />
        {/* Celular: um botão com o outro idioma. Do tablet para cima: os dois, com o atual marcado. */}
        <button type="button" lang={other === "pt" ? "pt-BR" : "en"} onClick={() => onLang(other)} aria-label={other === "pt" ? "PT: mudar para português" : "EN: switch to English"}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-line-strong text-sm font-semibold text-ink hover:bg-surface-2 sm:hidden">{other.toUpperCase()}</button>
        <div className="hidden overflow-hidden rounded-lg border border-line-strong sm:flex" role="group" aria-label="Idioma / Language">
          {(["pt", "en"] as Lang[]).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => onLang(l)}
              className={`h-[42px] min-w-12 ${lang === l ? "bg-primary font-semibold text-on-primary" : "text-muted hover:bg-surface-2 hover:text-ink"}`}>{l.toUpperCase()}</button>
          ))}
        </div>
      </div>
      <div className={divider ? "border-b border-line" : ""}>
        <nav aria-label={t.navLabel} className="mx-auto mt-2 flex max-w-[1240px] px-4 min-[360px]:gap-1 sm:px-5">
          {tabs.map((x) => (
            <a key={x.id} href={x.href} aria-current={active === x.id ? "page" : undefined}
              className={`flex min-h-11 items-center gap-2 whitespace-nowrap border-b-[3px] px-2.5 text-sm font-medium min-[360px]:px-3 ${active === x.id ? "border-primary text-ink" : "border-transparent text-muted hover:border-line-strong hover:text-ink"}`}>
              <x.Icon size={18} aria-hidden="true" className={x.id === "live" ? "text-live-ink" : undefined} />{x.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
