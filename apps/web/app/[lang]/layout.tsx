import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import { FIRST_PAINT } from "@/lib/firstPaint";
import { dict } from "@/lib/i18n";
import { LANGS, TAG, isLang } from "@/lib/lang";
import { pathOf } from "@/lib/routes";
import { siteDescription, siteMeta } from "@/lib/seo";
import { SITE_URL, SOCIAL } from "@/lib/site";
import { LangProvider } from "@/lib/useLang";

type Props = { params: Promise<{ lang: string }> };

export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? siteMeta(lang) : {};
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Cor da barra do navegador no tema claro, que é o padrão; quem escolhe o escuro tem a cor trocada em useTheme.
  themeColor: "#ffffff",
};

export default async function LangLayout({ children, params }: Props & { children: React.ReactNode }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={TAG[lang]} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: FIRST_PAINT }} />
      </head>
      <body className="bg-bg font-sans text-ink">
        <LangProvider lang={lang} t={dict[lang]}>{children}</LangProvider>
        {/* Contagem de acessos sem cookies (Vercel Web Analytics, plano grátis) */}
        <Analytics />
        {/* Dados estruturados: ajudam o Google a entender que é um site e quem o publica */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org", "@type": "WebSite", name: "WORLD WEATHER", url: `${SITE_URL}${pathOf("home", lang)}`,
          inLanguage: TAG[lang], description: siteDescription(lang),
          publisher: { "@type": "Organization", name: "WORLD WEATHER", logo: `${SITE_URL}/icon-512.png`, sameAs: Object.values(SOCIAL) },
        }) }} />
      </body>
    </html>
  );
}
