"use client";

// Lista de todas as cidades com página própria. Sai pronta do servidor em português (para o Google)
// e muda de idioma no navegador, como o resto do site.
import { Globe, List, MapPin } from "lucide-react";
import Header from "../Header";
import SiteFooter from "../SiteFooter";
import { useTheme } from "../Extras";
import { SectionTitle } from "../ui";
import { CITIES, REGION_LABEL, cityHref, cityName, type City } from "@/lib/cities";
import { countryName } from "@/lib/format";
import { dict, type Lang } from "@/lib/i18n";
import { openPlace } from "@/lib/openPlace";
import { useLang } from "@/lib/useLang";

const collator = new Intl.Collator("pt-BR");
const byName = (lang: Lang) => (a: City, b: City) => collator.compare(cityName(a, lang), cityName(b, lang));
const BR = CITIES.filter((c) => c.cc === "BR"), WORLD = CITIES.filter((c) => c.cc !== "BR");
const STATES = [...new Set(BR.map((c) => c.admin1!))].sort(collator.compare);
const link = "inline-flex min-h-10 items-center text-primary underline underline-offset-4 hover:no-underline sm:min-h-8";

export default function CitiesIndex() {
  const [lang, changeLang] = useLang();
  const t = dict[lang];
  const { theme, toggle } = useTheme();
  return (
    <div className="min-h-dvh">
      <Header t={t} lang={lang} onLang={changeLang} theme={theme} onTheme={toggle} onPick={openPlace} active="forecast" divider />
      <main id="conteudo" tabIndex={-1} className="mx-auto max-w-[1240px] px-4 pb-16 outline-none sm:px-5">
        <h1 className="flex items-start gap-2.5 pt-6 font-display text-3xl font-extrabold leading-tight tracking-tight"><List size={30} aria-hidden="true" className="mt-1 shrink-0 text-muted" />{t.idx.title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">{t.idx.help}</p>

        <section aria-labelledby="brasil" className="mt-8">
          <SectionTitle id="brasil" Icon={MapPin}>{t.idx.brazil}</SectionTitle>
          <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {STATES.map((s) => (
              <div key={s}>
                <h3 className="font-semibold">{s}</h3>
                <ul className="flex flex-wrap gap-x-4 text-sm">
                  {BR.filter((c) => c.admin1 === s).sort((a, b) => Number(b.capital) - Number(a.capital) || byName("pt")(a, b)).map((c) => (
                    <li key={c.slug}><a href={cityHref(c)} className={link}>{c.name}</a></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="mundo" className="mt-10">
          <SectionTitle id="mundo" Icon={Globe}>{t.idx.world}</SectionTitle>
          <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
            {Object.keys(REGION_LABEL).map((r) => (
              <div key={r}>
                <h3 className="font-semibold">{t.capsRegions[r] ?? REGION_LABEL[r]}</h3>
                <ul className="flex flex-wrap gap-x-4 text-sm">
                  {WORLD.filter((c) => c.region === r).sort(byName(lang)).map((c) => (
                    <li key={c.slug} className="inline-flex flex-wrap items-center gap-x-1"><a href={cityHref(c)} className={link}>{cityName(c, lang)}</a><span className="text-muted">({lang === "pt" ? c.country : countryName(c.cc, lang)})</span></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
