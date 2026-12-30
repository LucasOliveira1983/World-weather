"use client";

// Lista de todas as cidades com página própria. Chega do servidor já em ordem alfabética no idioma da página:
// servidor e navegador podem ordenar acentos e ideogramas de jeitos diferentes.
import { Globe, List, MapPin } from "lucide-react";
import Header from "./Header";
import SiteFooter from "./SiteFooter";
import { useTheme } from "./Extras";
import { SectionTitle } from "./ui";
import { openPlace } from "@/lib/place";
import { inAllLangs, pathOf } from "@/lib/routes";
import { useLang } from "@/lib/useLang";

/** Um grupo (estado do Brasil ou região do mundo) com as cidades dele. `where`: o país, nas capitais do mundo. */
export interface CityGroup { title: string; cities: { name: string; href: string; where?: string }[] }

const link = "inline-flex min-h-10 items-center text-primary underline underline-offset-4 hover:no-underline sm:min-h-8";

export default function CitiesIndex({ brazil, world }: { brazil: CityGroup[]; world: CityGroup[] }) {
  const [lang, t] = useLang();
  const { theme, toggle } = useTheme();
  const groups = (list: CityGroup[]) => list.map((g) => (
    <div key={g.title}>
      <h3 className="font-semibold">{g.title}</h3>
      <ul className="flex flex-wrap gap-x-4 text-sm">
        {g.cities.map((c) => (
          <li key={c.href} className="inline-flex flex-wrap items-center gap-x-1"><a href={c.href} className={link}>{c.name}</a>{c.where && <span className="text-muted">({c.where})</span>}</li>
        ))}
      </ul>
    </div>
  ));
  // Fora do português, quem abre esta lista em geral procura primeiro as capitais do mundo.
  const sections = [
    <section key="br" aria-labelledby="brasil" className="mt-10 first:mt-8">
      <SectionTitle id="brasil" Icon={MapPin}>{t.idx.brazil}</SectionTitle>
      <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">{groups(brazil)}</div>
    </section>,
    <section key="world" aria-labelledby="mundo" className="mt-10 first:mt-8">
      <SectionTitle id="mundo" Icon={Globe}>{t.idx.world}</SectionTitle>
      <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">{groups(world)}</div>
    </section>,
  ];
  return (
    <div className="min-h-dvh">
      <Header t={t} lang={lang} alt={inAllLangs((l) => pathOf("previsao", l))} theme={theme} onTheme={toggle} onPick={(p) => openPlace(p, lang)} active="forecast" divider />
      <main id="conteudo" tabIndex={-1} className="mx-auto max-w-[1240px] px-4 pb-16 outline-none sm:px-5">
        <h1 className="flex items-start gap-2.5 pt-6 font-display text-3xl font-extrabold leading-tight tracking-tight"><List size={30} aria-hidden="true" className="mt-1 shrink-0 text-muted" />{t.idx.title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">{t.idx.help}</p>
        <div>{lang === "pt" ? sections : [...sections].reverse()}</div>
      </main>
      <SiteFooter t={t} lang={lang} />
    </div>
  );
}
