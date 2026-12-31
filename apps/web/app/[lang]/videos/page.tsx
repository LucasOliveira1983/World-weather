import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Videos from "../../Videos";
import { dayVideos } from "@/lib/videos";

// worldweather.com.br/videos: os vídeos da previsão do dia, para baixar e postar. É uma página de trabalho, só em
// português: não aparece no menu, no mapa do site nem no Google.
export const dynamic = "force-dynamic"; // sempre os vídeos de agora, nunca os de ontem guardados
export const metadata: Metadata = { title: "Vídeos do dia", description: "A previsão do dia em vídeo, um por região do Brasil.", robots: { index: false, follow: false }, alternates: { canonical: "/videos" } };

export default async function VideosPage({ params }: { params: Promise<{ lang: string }> }) {
  if ((await params).lang !== "pt") notFound();
  const data = await dayVideos(), today = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
  return <Videos data={data} ready={!!data && data.date >= today} />;
}
