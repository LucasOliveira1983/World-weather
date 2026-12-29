import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ForecastApp from "../../ForecastApp";
import CitySummary from "../CitySummary";
import { cityHref, cityLabel, citySlug, placeOf } from "@/lib/cities";
import { cityForecast } from "@/lib/serverForecast";

// Cada página é montada na primeira visita e guardada por 6 h (o mesmo prazo de cityForecast).
// Não se geram todas no build: cada publicação do site gastaria 174 consultas de previsão.
export const revalidate = 21600;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const city = citySlug((await params).slug);
  if (!city) return {};
  const where = city.uf ? `${city.name}, ${city.uf}` : `${city.name}, ${city.country}`;
  const title = `Previsão do tempo em ${cityLabel(city)}`;
  const description = `Previsão do tempo para ${where}: temperatura, chuva e vento hora a hora e para os próximos 15 dias, ` +
    `comparando 8 institutos de meteorologia (ECMWF, NOAA${city.cc === "BR" ? ", INMET" : ""} e outros). Grátis.`;
  return {
    title, description,
    alternates: { canonical: cityHref(city) },
    openGraph: { type: "website", locale: "pt_BR", siteName: "WORLD WEATHER", url: cityHref(city),
      title: `${title} · WORLD WEATHER`, description, images: ["/opengraph-image"] },
    twitter: { card: "summary_large_image", title: `${title} · WORLD WEATHER`, description, images: ["/opengraph-image"] },
  };
}

export default async function CityPage({ params }: Props) {
  const city = citySlug((await params).slug);
  if (!city) notFound();
  const forecast = await cityForecast(city.lat, city.lon);
  return <ForecastApp initialPlace={placeOf(city)} below={<CitySummary city={city} forecast={forecast} />} />;
}
