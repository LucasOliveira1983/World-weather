import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// sitemap.xml: as páginas que o Google deve conhecer. A previsão muda o tempo todo, por isso "hourly".
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE_URL}/mapa`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${SITE_URL}/ao-vivo`, lastModified: now, changeFrequency: "hourly", priority: 0.7 },
  ];
}
