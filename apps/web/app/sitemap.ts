import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { CITIES, cityHref } from "@/lib/cities";

// sitemap.xml: as páginas que o Google deve conhecer. A previsão muda o tempo todo, por isso "hourly".
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE_URL}/mapa`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${SITE_URL}/ao-vivo`, lastModified: now, changeFrequency: "hourly", priority: 0.7 },
    { url: `${SITE_URL}/previsao`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    // Uma página por cidade: capitais primeiro
    ...CITIES.map((c) => ({ url: `${SITE_URL}${cityHref(c)}`, lastModified: now, changeFrequency: "hourly" as const,
      priority: c.cc === "BR" ? (c.capital ? 0.9 : 0.8) : 0.7 })),
  ];
}
