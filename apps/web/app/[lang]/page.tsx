import type { Metadata } from "next";
import ForecastApp from "../ForecastApp";
import { eveIsNear } from "@/lib/eveNear";
import type { Lang } from "@/lib/lang";
import { pageMeta } from "@/lib/seo";

export const dynamicParams = false; // só os idiomas da lista: o resto é página não encontrada
type Props = { params: Promise<{ lang: Lang }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => pageMeta("home", (await params).lang);

export default async function Page({ params }: Props) {
  return <ForecastApp eve={(await params).lang === "pt" && eveIsNear(new Date())} />;
}
