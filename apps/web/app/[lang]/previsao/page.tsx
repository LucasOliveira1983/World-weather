import type { Metadata } from "next";
import CitiesIndex, { type CityGroup } from "../../CitiesIndex";
import { CITIES, REGIONS, cityHref, cityName, type City } from "@/lib/cities";
import { countryName } from "@/lib/format";
import { dict } from "@/lib/i18n";
import { LOCALE, type Lang } from "@/lib/lang";
import places from "@/lib/places.json";
import { pageMeta } from "@/lib/seo";

export const dynamicParams = false;
type Props = { params: Promise<{ lang: Lang }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => pageMeta("previsao", (await params).lang);

export default async function CitiesPage({ params }: Props) {
  const { lang } = await params;
  const az = new Intl.Collator(LOCALE[lang]).compare;
  const names = (list: City[]) => list.sort((a, b) => az(cityName(a, lang), cityName(b, lang)));
  const br = CITIES.filter((c) => c.cc === "BR"), states = places.states_zh as Record<string, string>;
  // Brasil: por estado, a capital primeiro. O nome local ajuda quem lê em chinês a achar a cidade.
  const brazil: CityGroup[] = [...new Set(br.map((c) => c.admin1!))].map((s) => ({ s, title: lang === "zh" ? states[s] : s })).sort((a, b) => az(a.title, b.title))
    .map(({ s, title }) => ({ title, cities: names(br.filter((c) => c.admin1 === s)).sort((a, b) => Number(b.capital) - Number(a.capital))
      .map((c) => ({ name: cityName(c, lang), href: cityHref(c, lang), where: lang === "zh" ? c.name : undefined })) }));
  const world: CityGroup[] = REGIONS.map((r) => ({ title: dict[lang].capsRegions[r],
    cities: names(CITIES.filter((c) => c.region === r)).map((c) => ({ name: cityName(c, lang), href: cityHref(c, lang), where: countryName(c.cc, lang) })) }));
  return <CitiesIndex brazil={brazil} world={world} />;
}
