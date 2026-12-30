import type { MetadataRoute } from "next";
import { CITIES, cityHref } from "@/lib/cities";
import { LANGS, type Lang } from "@/lib/lang";
import { pathOf } from "@/lib/routes";
import { alternates } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

// sitemap.xml: as páginas que o Google deve conhecer, nos cinco idiomas, cada uma com as versões dela nos outros.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  type Freq = "hourly" | "daily" | "weekly";
  const page = (pathIn: (l: Lang) => string, changeFrequency: Freq, priority: number) => LANGS.map((l) => ({
    url: `${SITE_URL}${pathIn(l)}`, lastModified: now, changeFrequency, priority,
    alternates: { languages: Object.fromEntries(Object.entries(alternates(l, pathIn).languages).map(([k, v]) => [k, `${SITE_URL}${v}`])) },
  }));
  return [
    ...page((l) => pathOf("home", l), "hourly", 1),
    ...page((l) => pathOf("mapa", l), "daily", 0.8),
    ...page((l) => pathOf("ao-vivo", l), "daily", 0.7),
    ...page((l) => pathOf("previsao", l), "weekly", 0.8),
    { url: `${SITE_URL}/reveillon`, lastModified: now, changeFrequency: "hourly", priority: 0.9 }, // só em português
    // Uma página por cidade: capitais primeiro
    ...CITIES.flatMap((c) => page((l) => cityHref(c, l), "daily", c.cc === "BR" ? (c.capital ? 0.9 : 0.8) : 0.7)),
  ];
}
