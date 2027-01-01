"use client";

// Resumo escrito da previsão de uma cidade. O texto sai pronto do servidor com os números de `server`
// (é o que o Google indexa); no navegador passa a usar `live`, os mesmos números do resto da página.
import { FileText, House } from "lucide-react";
import { SectionTitle } from "./ui";
import { rainChance } from "@/lib/consensus";
import { cityHref, cityLabel, cityName, nearestCities, type City } from "@/lib/cities";
import { dateText, num, pct } from "@/lib/format";
import type { Dict, Lang } from "@/lib/i18n";
import { pathOf } from "@/lib/routes";
import { say } from "@/lib/say";
import type { CityForecast } from "@/lib/serverForecast";
import { SITE_URL } from "@/lib/site";

/** Nenhum instituto prevê nem garoa: a frase diz "sem chuva", em vez de "0% de chance (0,2 mm)". */
const dry = (r: Parameters<typeof rainChance>[0]) => rainChance(r) === 0;

export default function CitySummary({ t, city, lang, live, server }: {
  t: Dict; city: City; lang: Lang; live: CityForecast | null; server: CityForecast | null;
}) {
  const x = t.sum, br = city.cc === "BR";
  const label = cityLabel(city, lang), name = cityName(city, lang), from = live ?? server;
  const days = from?.days ?? [], first = days[0];
  const n = (v: number | null | undefined, digits = 0) => num(v, lang, digits);
  const ag = first?.tmax && first.tmin && from && from.groups > 1 ? (first.tmax.agreement + first.tmin.agreement) / 2 : null;
  const maxes = days.map((d) => d.tmax?.value).filter((v): v is number => v != null);
  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: x.home, item: `${SITE_URL}${pathOf("home", lang)}` },
      { "@type": "ListItem", position: 2, name: x.byCity, item: `${SITE_URL}${pathOf("previsao", lang)}` },
      { "@type": "ListItem", position: 3, name: `${t.h1[0]}${label}${t.h1[1]}`, item: `${SITE_URL}${cityHref(city, lang)}` },
    ],
  };
  const crumb = "inline-flex min-h-10 items-center gap-1 underline underline-offset-4 hover:text-ink";

  return (
    <section aria-labelledby="resumo" className="border-t border-line">
      <div className="mx-auto max-w-[1240px] px-4 pb-8 pt-4 sm:px-5">
        <nav aria-label={x.where} className="text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-x-2">
            <li><a href={pathOf("home", lang)} className={crumb}><House size={14} aria-hidden="true" />{x.home}</a></li>
            <li className="flex items-center gap-2"><span aria-hidden="true">›</span><a href={pathOf("previsao", lang)} className={crumb}>{x.byCity}</a></li>
            <li className="flex items-center gap-2" aria-current="page"><span aria-hidden="true">›</span>{label}</li>
          </ol>
        </nav>
        <div className="mt-2"><SectionTitle id="resumo" Icon={FileText}>{say(t, x.title, { c: label })}</SectionTitle></div>

        {first ? (
          <p className="mt-2 max-w-3xl leading-relaxed">
            {[
              say(t, x.first, { d: dateText(first.date, lang, "long"), c: name, hi: n(first.tmax?.value), lo: n(first.tmin?.value) })
                + (first.rain?.rain_prob != null ? say(t, x.rain[dry(first.rain) ? 1 : 0], { pct: pct(rainChance(first.rain), lang), mm: n(first.rain.value, 1) }) : "") + t.stop,
              ag != null && x.agree[ag >= 75 ? "high" : ag >= 50 ? "mid" : "low"],
              maxes.length > 2 && say(t, x.week[n(Math.min(...maxes)) === n(Math.max(...maxes)) ? 0 : 1], { a: n(Math.min(...maxes)), b: n(Math.max(...maxes)) }),
            ].filter(Boolean).join(t.gap)}
          </p>
        ) : (
          <p className="mt-2 max-w-3xl leading-relaxed">{say(t, x.none, { c: name })}</p>
        )}

        {days.length > 0 && (
          <div className="mt-4 max-w-3xl overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">{say(t, x.caption, { c: label })}</caption>
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  {x.cols.map((c, i) => <th key={c} scope="col" className={`py-2 font-medium ${i ? "pl-3 text-right" : ""}`}>{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date} className="border-b border-line">
                    <th scope="row" className="whitespace-nowrap py-2 text-left font-normal first-letter:uppercase">{dateText(d.date, lang, "short")}</th>
                    <td className="whitespace-nowrap py-2 pl-3 text-right tabular-nums">{n(d.tmax?.value)} °C</td>
                    <td className="whitespace-nowrap py-2 pl-3 text-right tabular-nums">{n(d.tmin?.value)} °C</td>
                    <td className="py-2 pl-3 text-right tabular-nums">
                      {d.rain?.rain_prob != null ? <><span className="whitespace-nowrap">{pct(rainChance(d.rain), lang)}</span> · <span className="whitespace-nowrap">{n(d.rain.value, 1)} mm</span></> : "–"}
                    </td>
                    <td className="whitespace-nowrap py-2 pl-3 text-right tabular-nums">{d.wind ? `${n(d.wind.value)} km/h` : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted">{say(t, x.how, { c: name, more: x.more[br ? 1 : 0] })}</p>

        <h3 className="mt-6 font-semibold">{x.near[br ? 1 : 0]}</h3>
        <ul className="mt-1 flex flex-wrap gap-x-5 text-sm">
          {nearestCities(city, 8).map((o) => (
            <li key={o.slug}><a href={cityHref(o, lang)} className="inline-flex min-h-10 items-center text-primary underline underline-offset-4 hover:no-underline">{br && lang !== "pt" ? cityName(o, lang) : cityLabel(o, lang)}</a></li>
          ))}
          <li><a href={pathOf("previsao", lang)} className="inline-flex min-h-10 items-center font-medium text-primary underline underline-offset-4 hover:no-underline">{x.all}</a></li>
        </ul>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      </div>
    </section>
  );
}
