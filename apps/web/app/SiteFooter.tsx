// Rodapé do site: marca, navegação, cidades mais buscadas, de onde vêm os dados e direitos.
// Sem estado: serve tanto às páginas do servidor quanto às do navegador (recebe o idioma por parâmetro).
import { ArrowRight, CloudSun, ExternalLink, List, Map as MapIcon, Video } from "lucide-react";
import type { Lang } from "@/lib/i18n";

const TEXT = {
  pt: {
    home: "WORLD WEATHER, página inicial",
    tagline: "O mundo inteiro. Todas as previsões. Uma única plataforma.",
    pitch: "Comparamos a previsão de 8 institutos de meteorologia para mostrar o que é provável e o quanto eles concordam.",
    explore: "Explorar", forecast: "Previsão", map: "Mapa", live: "Ao vivo", byCity: "Previsão por cidade",
    popular: "Cidades mais buscadas", allCities: "Todas as cidades",
    data: "De onde vêm os dados",
    institutes: "ECMWF, NOAA, DWD, Météo-France, JMA, ECCC, UK Met Office e INMET.",
    credits: "Modelos via Open-Meteo (CC BY 4.0) · observações: NOAA Aviation Weather Center · câmeras: Windy e YouTube · mapa: OpenFreeMap e © colaboradores do OpenStreetMap · cidades: GeoNames (CC BY 4.0).",
    rights: (y: number) => `© ${y} WW Studio. Todos os direitos reservados.`,
    disclaimer: "Previsões são estimativas e podem mudar. Em situação de risco, siga os avisos oficiais do",
    alerts: "INMET", civil: "e da Defesa Civil.",
  },
  en: {
    home: "WORLD WEATHER, home page",
    tagline: "The whole world. Every forecast. One platform.",
    pitch: "We compare forecasts from 8 weather institutes to show what is likely and how much they agree.",
    explore: "Explore", forecast: "Forecast", map: "Map", live: "Live", byCity: "Forecast by city",
    popular: "Most searched cities", allCities: "All cities",
    data: "Where the data comes from",
    institutes: "ECMWF, NOAA, DWD, Météo-France, JMA, ECCC, UK Met Office and INMET.",
    credits: "Models via Open-Meteo (CC BY 4.0) · observations: NOAA Aviation Weather Center · cameras: Windy and YouTube · map: OpenFreeMap and © OpenStreetMap contributors · cities: GeoNames (CC BY 4.0).",
    rights: (y: number) => `© ${y} WW Studio. All rights reserved.`,
    disclaimer: "Forecasts are estimates and may change. When there is danger, follow the official warnings from",
    alerts: "INMET", civil: "and Civil Defense.",
  },
} as const;

// Ligações para as páginas de cidade mais procuradas (também ajudam o Google a encontrá-las).
const POPULAR = [
  ["São Paulo", "sao-paulo-sp"], ["Rio de Janeiro", "rio-de-janeiro-rj"], ["Brasília", "brasilia-df"],
  ["Belo Horizonte", "belo-horizonte-mg"], ["Salvador", "salvador-ba"], ["Curitiba", "curitiba-pr"],
  ["Porto Alegre", "porto-alegre-rs"], ["Recife", "recife-pe"], ["Santos", "santos-sp"], ["Lisboa", "lisboa-portugal"],
] as const;

const link = "inline-flex min-h-10 items-center text-sm text-muted underline-offset-4 hover:text-ink hover:underline md:min-h-8";

export default function SiteFooter({ lang = "pt", note }: { lang?: Lang; note?: React.ReactNode }) {
  const t = TEXT[lang];
  const year = new Date().getFullYear();
  return (
    <footer className="mt-10 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-[1240px] gap-8 px-4 py-10 sm:px-5 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.2fr_1.4fr]">
        <div>
          <a href="/" className="inline-flex items-center gap-3" aria-label={t.home}>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface-2" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.svg" alt="" width={32} height={32} className="logo-lift h-8 w-8" />
            </span>
            <span className="font-display text-lg font-extrabold leading-none tracking-tight">WORLD WEATHER</span>
          </a>
          <p className="mt-3 text-sm font-medium">{t.tagline}</p>
          <p className="mt-2 max-w-sm text-sm text-muted">{t.pitch}</p>
        </div>

        <nav aria-label={t.explore}>
          <h2 className="text-sm font-semibold">{t.explore}</h2>
          <ul className="mt-1">
            <li><a href="/" className={`${link} gap-2`}><CloudSun size={16} aria-hidden="true" />{t.forecast}</a></li>
            <li><a href="/mapa" className={`${link} gap-2`}><MapIcon size={16} aria-hidden="true" />{t.map}</a></li>
            <li><a href="/ao-vivo" className={`${link} gap-2`}><Video size={16} aria-hidden="true" />{t.live}</a></li>
            <li><a href="/previsao" className={`${link} gap-2`}><List size={16} aria-hidden="true" />{t.byCity}</a></li>
          </ul>
        </nav>

        <nav aria-label={t.popular}>
          <h2 className="text-sm font-semibold">{t.popular}</h2>
          <ul className="mt-1 grid grid-cols-2 gap-x-4">
            {POPULAR.map(([name, slug]) => (
              <li key={slug}><a href={`/previsao/${slug}`} className={link}>{name}</a></li>
            ))}
            <li className="col-span-2"><a href="/previsao" className={`${link} whitespace-nowrap font-medium text-primary`}>{t.allCities}<ArrowRight size={15} aria-hidden="true" className="ml-1" /></a></li>
          </ul>
        </nav>

        <div>
          <h2 className="text-sm font-semibold">{t.data}</h2>
          <p className="mt-2 text-sm text-muted">{t.institutes}</p>
          <p className="mt-2 text-xs leading-relaxed text-muted">{t.credits}</p>
          {note && <p className="mt-2 text-xs leading-relaxed text-muted">{note}</p>}
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-4 py-5 text-xs text-muted sm:px-5 md:flex-row md:items-center md:justify-between">
          <p className="font-medium text-ink">{t.rights(year)}</p>
          <p className="max-w-2xl md:text-right">
            {t.disclaimer}{" "}
            <a href="https://portal.inmet.gov.br" target="_blank" rel="noopener noreferrer" className="inline-block py-1 underline underline-offset-4 hover:text-ink">{t.alerts}<ExternalLink size={12} aria-hidden="true" className="ml-0.5 inline align-[-1px]" /></a>{" "}
            {t.civil}
          </p>
        </div>
      </div>
    </footer>
  );
}
