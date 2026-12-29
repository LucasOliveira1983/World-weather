import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// robots.txt: tudo liberado para os buscadores; a API não é página.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
