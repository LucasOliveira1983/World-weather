import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Virada from "../../Virada";
import { eveMeta, notFoundMeta } from "@/lib/seo";
import { eveResults } from "@/lib/serverForecast";
import { ALL_SPOTS, HORIZON, eveOf } from "@/lib/virada";
import { isLang } from "@/lib/lang";

// worldweather.com.br/reveillon: o mesmo endereço todos os anos. De 17 a 31 de dezembro mostra a previsão da virada;
// no resto do ano, avisa quando ela volta.
export const revalidate = 1800;
export const dynamicParams = true;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return lang === "pt" ? eveMeta(eveOf(new Date()).year, ALL_SPOTS.length) : isLang(lang) ? notFoundMeta(lang) : {};
}

export default async function EvePage({ params }: Props) {
  if ((await params).lang !== "pt") notFound();
  const eve = eveOf(new Date()), data = eve.days <= HORIZON ? await eveResults(eve) : null;
  return <Virada eve={eve} at={data?.at ?? null} results={data?.results ?? null} />;
}
