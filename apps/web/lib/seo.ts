// Títulos e descrições que o Google e os aplicativos de mensagem mostram, em cada idioma.
// Só o servidor usa este arquivo: não pesa na página.
import type { Metadata } from "next";
import { cityHref, cityLabel, cityName, cityWhere, type City } from "./cities";
import { LANGS, type Lang } from "./lang";
import { inAllLangs, pathOf, type PageId } from "./routes";
import { SITE_URL } from "./site";

/** Código de idioma nos avisos ao Google (hreflang). "pt" e "zh-Hans" valem para qualquer país que leia essa língua. */
const HREFLANG: Record<Lang, string> = { pt: "pt", en: "en", es: "es", fr: "fr", zh: "zh-Hans" };
const OG_LOCALE: Record<Lang, string> = { pt: "pt_BR", en: "en_US", es: "es_ES", fr: "fr_FR", zh: "zh_CN" };

interface Text { title: string; description: string }
interface Texts {
  home: Text; mapa: Text; "ao-vivo": Text; previsao: Text; keywords: string[]; notFound: string;
  city: (label: string, where: string, institutes: number, sample: string) => Text;
}

const TEXT: Record<Lang, Texts> = {
  pt: {
    home: { title: "WORLD WEATHER — previsão do tempo comparada", description: "Compare a previsão do tempo de 8 institutos do mundo (ECMWF, NOAA, INMET, Météo-France, DWD, JMA e outros) para qualquer cidade, com previsão de até 15 dias, mapa e câmeras ao vivo. Grátis." },
    mapa: { title: "Mapa do tempo", description: "Mapa do mundo com a previsão combinada dos institutos de meteorologia para as cidades acompanhadas." },
    "ao-vivo": { title: "Ao vivo nas capitais", description: "Câmeras ao vivo nas principais capitais do mundo, para ver o tempo agora em Londres, Paris, Tóquio, Buenos Aires e outras." },
    previsao: { title: "Previsão do tempo por cidade", description: "Previsão do tempo comparada para as capitais e principais cidades do Brasil e as capitais do mundo: temperatura, chuva e vento até 15 dias." },
    city: (label, where, n, sample) => ({ title: `Previsão do tempo em ${label}`, description: `Previsão do tempo para ${where}: temperatura, chuva e vento hora a hora e para os próximos 15 dias, comparando ${n} institutos de meteorologia (${sample} e outros). Grátis.` }),
    keywords: ["previsão do tempo", "tempo", "clima", "meteorologia", "previsão 15 dias", "INMET", "ECMWF", "GFS", "chuva", "temperatura"],
    notFound: "Página não encontrada",
  },
  en: {
    home: { title: "WORLD WEATHER — weather forecasts compared", description: "Compare the weather forecasts of 8 institutes (ECMWF, NOAA, UK Met Office, Météo-France, DWD, JMA and others) for any city: up to 15 days, map and live cameras. Free." },
    mapa: { title: "World weather map", description: "A world map with the combined forecast of the weather institutes for the cities we follow." },
    "ao-vivo": { title: "Live cameras from the world's capitals", description: "Live cameras in the world's main capitals, to see the weather right now in London, Paris, Tokyo, Buenos Aires and more." },
    previsao: { title: "Weather forecast by city", description: "Weather forecasts compared for the world's capitals and the main cities of Brazil: temperature, rain and wind for up to 15 days." },
    city: (label, where, n, sample) => ({ title: `Weather forecast for ${label}`, description: `Weather forecast for ${where}: temperature, rain and wind hour by hour and for the next 15 days, comparing ${n} weather institutes (${sample} and others). Free.` }),
    keywords: ["weather forecast", "weather", "15 day forecast", "compare weather forecasts", "ECMWF", "GFS", "rain", "temperature"],
    notFound: "Page not found",
  },
  es: {
    home: { title: "WORLD WEATHER — pronóstico del tiempo comparado", description: "Compara el pronóstico del tiempo de 8 institutos del mundo (ECMWF, NOAA, Météo-France, DWD, JMA y otros) para cualquier ciudad: hasta 15 días, mapa y cámaras en vivo. Gratis." },
    mapa: { title: "Mapa del tiempo", description: "Mapa del mundo con el pronóstico combinado de los institutos de meteorología para las ciudades que seguimos." },
    "ao-vivo": { title: "En vivo en las capitales", description: "Cámaras en vivo en las principales capitales del mundo, para ver el tiempo ahora en Madrid, Londres, París, Tokio, Buenos Aires y otras." },
    previsao: { title: "Pronóstico del tiempo por ciudad", description: "Pronóstico del tiempo comparado para las capitales del mundo y las principales ciudades de Brasil: temperatura, lluvia y viento hasta 15 días." },
    city: (label, where, n, sample) => ({ title: `El tiempo en ${label}: pronóstico a 15 días`, description: `Pronóstico del tiempo para ${where}: temperatura, lluvia y viento hora a hora y para los próximos 15 días, comparando ${n} institutos de meteorología (${sample} y otros). Gratis.` }),
    keywords: ["pronóstico del tiempo", "el tiempo", "clima", "previsión del tiempo", "tiempo 15 días", "ECMWF", "GFS", "lluvia", "temperatura"],
    notFound: "Página no encontrada",
  },
  fr: {
    home: { title: "WORLD WEATHER — prévisions météo comparées", description: "Comparez les prévisions météo de 8 instituts (Météo-France, ECMWF, NOAA, DWD, JMA et d’autres) pour toute ville\u00a0: jusqu’à 15 jours, carte et caméras en direct. Gratuit." },
    mapa: { title: "Carte météo du monde", description: "Une carte du monde avec la prévision combinée des instituts météo pour les villes suivies." },
    "ao-vivo": { title: "En direct des capitales", description: "Des caméras en direct dans les principales capitales du monde, pour voir le temps qu’il fait maintenant à Paris, Londres, Tokyo, Buenos Aires et ailleurs." },
    previsao: { title: "Prévisions météo par ville", description: "Prévisions météo comparées pour les capitales du monde et les principales villes du Brésil\u00a0: température, pluie et vent jusqu’à 15 jours." },
    city: (label, where, n, sample) => ({ title: `Météo ${label}\u00a0: prévisions à 15 jours`, description: `Prévisions météo pour ${where}\u00a0: température, pluie et vent heure par heure et pour les 15 prochains jours, en comparant ${n} instituts météo (${sample} et d’autres). Gratuit.` }),
    keywords: ["prévisions météo", "météo", "météo 15 jours", "comparer la météo", "ECMWF", "GFS", "pluie", "température"],
    notFound: "Page introuvable",
  },
  zh: {
    home: { title: "WORLD WEATHER — 全球天气预报对比", description: "比较 8 家气象机构（ECMWF、NOAA、DWD、Météo-France、JMA 等）对任意城市的天气预报：最长 15 天，附地图和直播摄像头。免费。" },
    mapa: { title: "全球天气地图", description: "一张世界地图，显示各气象机构对已收录城市的综合预报。" },
    "ao-vivo": { title: "全球主要城市直播", description: "全球主要城市的直播摄像头，看看伦敦、巴黎、东京、布宜诺斯艾利斯等地现在的天气。" },
    previsao: { title: "各城市天气预报", description: "全球主要城市和巴西各大城市的天气预报对比：气温、降雨和风速，最长 15 天。" },
    city: (label, where, n, sample) => ({ title: `${label}天气预报：未来 15 天`, description: `${where}天气预报：逐小时及未来 15 天的气温、降雨和风速，比较 ${n} 家气象机构（${sample.replace(/, /g, "、")} 等）的预报。免费。` }),
    keywords: ["天气预报", "天气", "15天天气预报", "全球天气", "天气预报对比", "ECMWF", "GFS", "降雨", "气温"],
    notFound: "找不到页面",
  },
};

/** Endereço principal da página e o dela em cada idioma. Quem fala outra língua recebe a página inicial (que escolhe pelo aparelho) ou a versão em inglês. */
export function alternates(lang: Lang, pathIn: (l: Lang) => string) {
  const all = inAllLangs(pathIn);
  return { canonical: all[lang], languages: { ...Object.fromEntries(LANGS.map((l) => [HREFLANG[l], all[l]])), "x-default": all.pt === "/" ? "/" : all.en } };
}

function build(lang: Lang, x: Text, pathIn: (l: Lang) => string, brand = true): Metadata {
  const full = brand ? `${x.title} · WORLD WEATHER` : x.title, images = [{ url: `/og/${lang}.png`, width: 1200, height: 630, alt: TEXT[lang].home.title }];
  return {
    title: brand ? x.title : { absolute: x.title }, description: x.description, alternates: alternates(lang, pathIn),
    openGraph: { type: "website", siteName: "WORLD WEATHER", locale: OG_LOCALE[lang], alternateLocale: LANGS.filter((l) => l !== lang).map((l) => OG_LOCALE[l]), url: pathIn(lang), title: full, description: x.description, images },
    twitter: { card: "summary_large_image", title: full, description: x.description, images },
  };
}

export const pageMeta = (page: PageId, lang: Lang) => build(lang, TEXT[lang][page], (l) => pathOf(page, l), page !== "home");

export function cityMeta(c: City, lang: Lang): Metadata {
  const where = lang === "pt" && c.uf ? `${c.name}, ${c.uf}` : lang === "zh" ? cityLabel(c, lang) : c.admin1 ? `${cityName(c, lang)}, ${cityWhere(c, lang)}` : `${cityName(c, lang)}, ${cityWhere(c, lang)}`;
  const br = c.cc === "BR";
  return build(lang, TEXT[lang].city(cityLabel(c, lang), where, br ? 8 : 7, br ? "ECMWF, NOAA, INMET" : "ECMWF, NOAA, DWD"), (l) => cityHref(c, l));
}

/** A página do Réveillon (/reveillon) só existe em português: não tem versões em outros idiomas para avisar. */
export function eveMeta(year: number, cities: number): Metadata {
  const title = `Vai chover no Réveillon ${year}? Previsão da virada por cidade`, url = "/reveillon";
  const description = `Vai chover na virada do ano? Compare o que 7 institutos de meteorologia preveem para a noite de 31 de dezembro, das 21h às 3h, no Rio de Janeiro, em São Paulo, Salvador, Nova York, Paris, Tóquio e em mais ${cities - 6} cidades.`;
  const images = [{ url: "/og/reveillon.png", width: 1200, height: 630, alt: "Vai chover na virada?" }];
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: "website", siteName: "WORLD WEATHER", locale: "pt_BR", url, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** O que vale para o site inteiro num idioma. */
export const siteMeta = (lang: Lang): Metadata => ({
  metadataBase: new URL(SITE_URL),
  ...pageMeta("home", lang),
  title: { default: TEXT[lang].home.title, template: "%s · WORLD WEATHER" },
  keywords: TEXT[lang].keywords,
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  manifest: lang === "pt" ? "/manifest.webmanifest" : `/manifest.${lang}.webmanifest`,
  applicationName: "World Weather",
  appleWebApp: { capable: true, title: "World Weather", statusBarStyle: "default" },
  // "?v=4": nome novo a cada troca de logo, para o navegador não manter o ícone antigo em cache.
  icons: {
    icon: [
      { url: "/favicon.ico?v=4", sizes: "16x16 32x32 48x48" },
      { url: "/favicon.svg?v=4", type: "image/svg+xml" },
      { url: "/favicon.png?v=4", type: "image/png", sizes: "48x48" },
    ],
    shortcut: "/favicon.ico?v=4",
    apple: "/apple-touch-icon.png?v=4",
  },
  formatDetection: { telephone: false },
});

export const notFoundMeta = (lang: Lang): Metadata => ({ title: TEXT[lang].notFound, robots: { index: false } });
export const siteDescription = (lang: Lang) => TEXT[lang].home.description;
