// Resumo escrito da previsão de uma cidade, montado no servidor (é o que o Google indexa).
import { FileText, House } from "lucide-react";
import { cityHref, cityLabel, nearestCities, type City } from "@/lib/cities";
import { agreementWord } from "@/lib/format";
import type { CityForecast } from "@/lib/serverForecast";
import { SITE_URL } from "@/lib/site";

const day = (d: string, style: "long" | "short" = "long") =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: style, day: "2-digit", month: "2-digit", timeZone: "UTC" }).replace(".", "");
const n = (v: number | null | undefined, digits = 0) =>
  v == null ? "–" : v.toLocaleString("pt-BR", { maximumFractionDigits: digits, minimumFractionDigits: digits });

export default function CitySummary({ city, forecast }: { city: City; forecast: CityForecast | null }) {
  const label = cityLabel(city);
  const days = forecast?.days ?? [];
  const first = days[0];
  const ag = first?.tmax && first?.tmin ? Math.round((first.tmax.agreement + first.tmin.agreement) / 2) : null;
  const maxes = days.map((d) => d.tmax?.value).filter((v): v is number => v != null);
  const near = nearestCities(city, 8);
  const br = city.cc === "BR";
  const institutes = br ? "ECMWF (Europa), NOAA (EUA), DWD (Alemanha), Météo-France, JMA (Japão), ECCC (Canadá), UK Met Office e INMET"
    : "ECMWF (Europa), NOAA (EUA), DWD (Alemanha), Météo-France, JMA (Japão), ECCC (Canadá) e UK Met Office";
  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Previsão por cidade", item: `${SITE_URL}/previsao` },
      { "@type": "ListItem", position: 3, name: `Previsão do tempo em ${label}`, item: `${SITE_URL}${cityHref(city)}` },
    ],
  };

  return (
    <section aria-labelledby="resumo" className="border-t border-line">
      <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-5">
        <nav aria-label="Onde você está" className="text-sm text-muted">
          <a href="/" className="inline-flex items-center gap-1 underline underline-offset-4"><House size={14} aria-hidden="true" />Início</a> ›{" "}
          <a href="/previsao" className="underline underline-offset-4">Previsão por cidade</a> › {label}
        </nav>
        <h2 id="resumo" className="mt-3 flex items-start gap-2 font-display text-2xl font-extrabold"><FileText size={24} aria-hidden="true" className="mt-1 shrink-0 text-muted" /><span>Previsão do tempo em {label} para os próximos 7 dias</span></h2>

        {first ? (
          <p className="mt-2 max-w-3xl leading-relaxed">
            Para {day(first.date)}, a previsão em {city.name} é de máxima de {n(first.tmax?.value)} °C e mínima de{" "}
            {n(first.tmin?.value)} °C
            {first.rain?.rain_prob != null && <>, com {n(first.rain.rain_prob * 100)}% de chance de chuva ({n(first.rain.value, 1)} mm)</>}.
            {ag != null && forecast && forecast.groups > 1 && <> Os {forecast.groups} grupos de institutos estão em {agreementWord(ag, "pt")} concordância.</>}
            {maxes.length > 2 && <> Na semana, a máxima fica entre {n(Math.min(...maxes))} °C e {n(Math.max(...maxes))} °C.</>}
          </p>
        ) : (
          <p className="mt-2 max-w-3xl leading-relaxed">A previsão de {city.name} aparece acima, com temperatura, chuva e vento hora a hora e até 15 dias.</p>
        )}

        {days.length > 0 && (
          <div className="mt-4 max-w-3xl overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Previsão diária para {label}: máxima, mínima, chuva e vento</caption>
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  <th scope="col" className="py-2 pr-3 font-medium">Dia</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">Máxima</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">Mínima</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">Chuva</th>
                  <th scope="col" className="py-2 text-right font-medium">Vento</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date} className="border-b border-line">
                    <th scope="row" className="py-2 pr-3 text-left font-normal capitalize">{day(d.date, "short")}</th>
                    <td className="py-2 pr-3 text-right tabular-nums">{n(d.tmax?.value)} °C</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{n(d.tmin?.value)} °C</td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {d.rain?.rain_prob != null ? `${n(d.rain.rain_prob * 100)}% · ${n(d.rain.value, 1)} mm` : "–"}
                    </td>
                    <td className="py-2 text-right tabular-nums">{d.wind ? `${n(d.wind.value)} km/h` : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted">
          Como fazemos: em vez de um modelo só, o WORLD WEATHER compara a previsão de {city.name} feita por {institutes},
          e combina os resultados. Quando os institutos concordam, a previsão é mais confiável; quando discordam, você vê isso
          na hora. Os números acima são atualizados algumas vezes por dia.
        </p>

        <h3 className="mt-6 font-semibold">{br ? "Previsão em cidades próximas" : "Previsão em outras cidades"}</h3>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {near.map((o) => (
            <li key={o.slug}><a href={cityHref(o)} className="inline-flex min-h-8 items-center text-primary underline underline-offset-4">{cityLabel(o)}</a></li>
          ))}
          <li><a href="/previsao" className="inline-flex min-h-8 items-center text-primary underline underline-offset-4">Todas as cidades</a></li>
        </ul>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      </div>
    </section>
  );
}
