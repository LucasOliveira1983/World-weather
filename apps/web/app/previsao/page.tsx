import { Globe, List, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { CITIES, REGION_LABEL, cityHref, type City } from "@/lib/cities";
import IndexHeader from "./IndexHeader";
import SiteFooter from "../SiteFooter";

export const metadata: Metadata = {
  title: "Previsão do tempo por cidade",
  description: "Previsão do tempo comparada para as capitais e principais cidades do Brasil e as capitais do mundo: temperatura, chuva e vento até 15 dias.",
  alternates: { canonical: "/previsao" },
};

const collator = new Intl.Collator("pt-BR");
const byName = (a: City, b: City) => collator.compare(a.name, b.name);

export default function CitiesIndex() {
  const br = CITIES.filter((c) => c.cc === "BR");
  const states = [...new Set(br.map((c) => c.admin1!))].sort(collator.compare);
  const world = CITIES.filter((c) => c.cc !== "BR");
  const regions = Object.keys(REGION_LABEL);
  return (
    <div className="min-h-dvh">
      <IndexHeader />
      <main className="mx-auto max-w-[1240px] border-t border-line px-4 pb-16 sm:px-5">
        <h1 className="flex items-center gap-2.5 pt-6 font-display text-3xl font-extrabold tracking-tight"><List size={30} aria-hidden="true" className="text-muted" />Previsão do tempo por cidade</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          A previsão de cada cidade compara 8 institutos de meteorologia do mundo. Para qualquer outro lugar, use a busca no alto da página.
        </p>

        <section aria-labelledby="brasil" className="mt-8">
          <h2 id="brasil" className="flex items-center gap-2 font-display text-2xl font-extrabold"><MapPin size={22} aria-hidden="true" className="text-muted" />Brasil</h2>
          <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {states.map((s) => (
              <div key={s}>
                <h3 className="font-semibold">{s}</h3>
                <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {br.filter((c) => c.admin1 === s).sort((a, b) => Number(b.capital) - Number(a.capital) || byName(a, b)).map((c) => (
                    <li key={c.slug}><a href={cityHref(c)} className="inline-flex min-h-8 items-center text-primary underline underline-offset-4">{c.name}</a></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="mundo" className="mt-10">
          <h2 id="mundo" className="flex items-center gap-2 font-display text-2xl font-extrabold"><Globe size={22} aria-hidden="true" className="text-muted" />Capitais do mundo</h2>
          <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            {regions.map((r) => (
              <div key={r}>
                <h3 className="font-semibold">{REGION_LABEL[r]}</h3>
                <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {world.filter((c) => c.region === r).sort(byName).map((c) => (
                    <li key={c.slug}><a href={cityHref(c)} className="inline-flex min-h-8 items-center text-primary underline underline-offset-4">{c.name} <span className="ml-1 text-muted no-underline">({c.country})</span></a></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
