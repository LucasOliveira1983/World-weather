import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import ForecastApp from "../../../ForecastApp";
import { cityByAnySlug, cityHref, citySlug } from "@/lib/cities";
import { eveIsNear } from "@/lib/eveNear";
import { isLang } from "@/lib/lang";
import { cityMeta, notFoundMeta } from "@/lib/seo";
import { cityForecast } from "@/lib/serverForecast";

// Cada página é montada na primeira visita e guardada (12 h em português, 24 h nos outros idiomas; ver cityForecast).
// Não se geram todas no build: cada publicação do site gastaria 174 consultas de previsão.
export const dynamicParams = true;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const city = citySlug(slug, lang);
  return city ? cityMeta(city, lang) : notFoundMeta(lang);
}

export default async function CityPage({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const city = citySlug(slug, lang);
  if (!city) {
    const other = cityByAnySlug(slug); // endereço com o nome da cidade em outro idioma
    if (other) permanentRedirect(cityHref(other, lang));
    notFound();
  }
  return <ForecastApp city={city} summary={await cityForecast(city.lat, city.lon, lang)} eve={lang === "pt" && city.cc === "BR" && eveIsNear(new Date())} />;
}
