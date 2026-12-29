"use client";

// Resumo escrito da previsão de uma cidade. O texto sai pronto do servidor com os números de `server`
// (é o que o Google indexa); no navegador passa a usar `live`, os mesmos números do resto da página.
import { FileText, House } from "lucide-react";
import { SectionTitle } from "../ui";
import { cityHref, cityLabel, cityName, nearestCities, type City } from "@/lib/cities";
import type { Day } from "@/lib/consensus";
import { num } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import type { CityForecast } from "@/lib/serverForecast";
import { SITE_URL } from "@/lib/site";

const DATE: Record<Lang, { loc: string; long: Intl.DateTimeFormatOptions; short: Intl.DateTimeFormatOptions }> = {
  pt: { loc: "pt-BR", long: { weekday: "long", day: "2-digit", month: "2-digit" }, short: { weekday: "short", day: "2-digit", month: "2-digit" } },
  en: { loc: "en-US", long: { weekday: "long", month: "long", day: "numeric" }, short: { weekday: "short", month: "short", day: "numeric" } },
};
const day = (d: string, lang: Lang, style: "long" | "short") =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString(DATE[lang].loc, { ...DATE[lang][style], timeZone: "UTC" }).replace(".", "");

const INSTITUTES = {
  pt: "ECMWF (Europa), NOAA (EUA), DWD (Alemanha), Météo-France, JMA (Japão), ECCC (Canadá)",
  en: "ECMWF (Europe), NOAA (USA), DWD (Germany), Météo-France, JMA (Japan), ECCC (Canada)",
};

const TEXT = {
  pt: {
    where: "Onde você está", home: "Início", byCity: "Previsão por cidade", all: "Todas as cidades",
    title: (c: string) => `Previsão do tempo em ${c} para os próximos 7 dias`,
    first: (d: string, c: string, hi: string, lo: string) => `Para ${d}, a previsão em ${c} é de máxima de ${hi} °C e mínima de ${lo} °C`,
    rain: (p: string, mm: string) => `, com ${p}% de chance de chuva (${mm} mm)`,
    agree: { high: "Os institutos concordam.", mid: "Os institutos concordam em parte.", low: "Os institutos divergem, então a previsão é incerta." },
    week: (a: string, b: string) => (a === b ? `Na semana, a máxima fica em ${a} °C.` : `Na semana, a máxima fica entre ${a} °C e ${b} °C.`),
    none: (c: string) => `A previsão de ${c} aparece acima, com temperatura, chuva e vento hora a hora e até 15 dias.`,
    caption: (c: string) => `Previsão diária para ${c}: máxima, mínima, chuva e vento`,
    cols: ["Dia", "Máxima", "Mínima", "Chuva", "Vento"],
    how: (c: string, br: boolean) => `Como fazemos: em vez de um instituto só, o WORLD WEATHER compara a previsão de ${c} feita por ${INSTITUTES.pt}${br ? ", UK Met Office e INMET" : " e UK Met Office"}, e combina os resultados. Quando eles concordam, a previsão é mais confiável; quando discordam, você vê isso na hora.`,
    near: (br: boolean) => (br ? "Previsão em cidades próximas" : "Previsão em outras cidades"),
  },
  en: {
    where: "Where you are", home: "Home", byCity: "Forecast by city", all: "All cities",
    title: (c: string) => `Weather forecast for ${c} for the next 7 days`,
    first: (d: string, c: string, hi: string, lo: string) => `For ${d}, the forecast for ${c} is a high of ${hi} °C and a low of ${lo} °C`,
    rain: (p: string, mm: string) => `, with a ${p}% chance of rain (${mm} mm)`,
    agree: { high: "The institutes agree.", mid: "The institutes partly agree.", low: "The institutes disagree, so the forecast is uncertain." },
    week: (a: string, b: string) => (a === b ? `This week the high stays at ${a} °C.` : `This week the high ranges from ${a} °C to ${b} °C.`),
    none: (c: string) => `The forecast for ${c} is above, with temperature, rain and wind hour by hour and up to 15 days.`,
    caption: (c: string) => `Daily forecast for ${c}: high, low, rain and wind`,
    cols: ["Day", "High", "Low", "Rain", "Wind"],
    how: (c: string, br: boolean) => `How we do it: instead of a single institute, WORLD WEATHER compares the forecast for ${c} made by ${INSTITUTES.en}${br ? ", the UK Met Office and INMET" : " and the UK Met Office"}, and combines the results. When they agree the forecast is more reliable; when they disagree you see it right away.`,
    near: (br: boolean) => (br ? "Forecast for nearby cities" : "Forecast for other cities"),
  },
};

export default function CitySummary({ city, lang, live, server }: {
  city: City; lang: Lang; live: { days: Day[]; groups: number } | null; server: CityForecast | null;
}) {
  const x = TEXT[lang], br = city.cc === "BR";
  const label = cityLabel(city, lang), name = cityName(city, lang), from = live ?? server;
  const days = from?.days ?? [], first = days[0];
  const n = (v: number | null | undefined, digits = 0) => num(v, lang, digits);
  const ag = first?.tmax && first.tmin && from && from.groups > 1 ? (first.tmax.agreement + first.tmin.agreement) / 2 : null;
  const maxes = days.map((d) => d.tmax?.value).filter((v): v is number => v != null);
  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Previsão por cidade", item: `${SITE_URL}/previsao` },
      { "@type": "ListItem", position: 3, name: `Previsão do tempo em ${cityLabel(city)}`, item: `${SITE_URL}${cityHref(city)}` },
    ],
  };
  const crumb = "inline-flex min-h-10 items-center gap-1 underline underline-offset-4 hover:text-ink";

  return (
    <section aria-labelledby="resumo" className="border-t border-line">
      <div className="mx-auto max-w-[1240px] px-4 pb-8 pt-4 sm:px-5">
        <nav aria-label={x.where} className="text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-x-2">
            <li><a href="/" className={crumb}><House size={14} aria-hidden="true" />{x.home}</a></li>
            <li className="flex items-center gap-2"><span aria-hidden="true">›</span><a href="/previsao" className={crumb}>{x.byCity}</a></li>
            <li className="flex items-center gap-2" aria-current="page"><span aria-hidden="true">›</span>{label}</li>
          </ol>
        </nav>
        <div className="mt-2"><SectionTitle id="resumo" Icon={FileText}>{x.title(label)}</SectionTitle></div>

        {first ? (
          <p className="mt-2 max-w-3xl leading-relaxed">
            {x.first(day(first.date, lang, "long"), name, n(first.tmax?.value), n(first.tmin?.value))}
            {first.rain?.rain_prob != null && x.rain(n(first.rain.rain_prob * 100), n(first.rain.value, 1))}.
            {ag != null && <> {x.agree[ag >= 75 ? "high" : ag >= 50 ? "mid" : "low"]}</>}
            {maxes.length > 2 && <> {x.week(n(Math.min(...maxes)), n(Math.max(...maxes)))}</>}
          </p>
        ) : (
          <p className="mt-2 max-w-3xl leading-relaxed">{x.none(name)}</p>
        )}

        {days.length > 0 && (
          <div className="mt-4 max-w-3xl overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">{x.caption(label)}</caption>
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  {x.cols.map((c, i) => <th key={c} scope="col" className={`py-2 font-medium ${i ? "pl-3 text-right" : ""}`}>{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date} className="border-b border-line">
                    <th scope="row" className="whitespace-nowrap py-2 text-left font-normal first-letter:uppercase">{day(d.date, lang, "short")}</th>
                    <td className="whitespace-nowrap py-2 pl-3 text-right tabular-nums">{n(d.tmax?.value)} °C</td>
                    <td className="whitespace-nowrap py-2 pl-3 text-right tabular-nums">{n(d.tmin?.value)} °C</td>
                    <td className="py-2 pl-3 text-right tabular-nums">
                      {d.rain?.rain_prob != null ? <><span className="whitespace-nowrap">{n(d.rain.rain_prob * 100)}%</span> · <span className="whitespace-nowrap">{n(d.rain.value, 1)} mm</span></> : "–"}
                    </td>
                    <td className="whitespace-nowrap py-2 pl-3 text-right tabular-nums">{d.wind ? `${n(d.wind.value)} km/h` : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted">{x.how(name, br)}</p>

        <h3 className="mt-6 font-semibold">{x.near(br)}</h3>
        <ul className="mt-1 flex flex-wrap gap-x-5 text-sm">
          {nearestCities(city, 8).map((o) => (
            <li key={o.slug}><a href={cityHref(o)} className="inline-flex min-h-10 items-center text-primary underline underline-offset-4 hover:no-underline">{cityLabel(o, lang)}</a></li>
          ))}
          <li><a href="/previsao" className="inline-flex min-h-10 items-center font-medium text-primary underline underline-offset-4 hover:no-underline">{x.all}</a></li>
        </ul>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      </div>
    </section>
  );
}
