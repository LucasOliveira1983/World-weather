import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "./globals.css";
import { SITE_URL } from "@/lib/site";
import { Analytics } from "@vercel/analytics/next";

const DESCRIPTION =
  "Compare a previsão do tempo de 8 institutos do mundo (ECMWF, NOAA, INMET, Météo-France, DWD, JMA e outros) " +
  "para qualquer cidade, com previsão de até 15 dias, mapa e câmeras ao vivo. Grátis.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "WORLD WEATHER — previsão do tempo comparada", template: "%s · WORLD WEATHER" },
  description: DESCRIPTION,
  keywords: ["previsão do tempo", "tempo", "clima", "meteorologia", "previsão 15 dias", "INMET", "ECMWF", "GFS", "chuva", "temperatura"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website", locale: "pt_BR", siteName: "WORLD WEATHER", url: "/",
    title: "WORLD WEATHER — previsão do tempo comparada", description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: "WORLD WEATHER — previsão do tempo comparada", description: DESCRIPTION },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  manifest: "/manifest.webmanifest",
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
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Cor da barra do navegador no tema claro, que é o padrão; quem escolhe o escuro tem a cor trocada em useTheme.
  themeColor: "#ffffff",
};

// Roda antes da primeira pintura, para nada piscar nem pular:
// - tema: o site é claro para todo mundo, mesmo com o aparelho no modo escuro; o escuro é só para quem tocou na lua;
// - boas-vindas já fechadas somem; quem tem locais salvos já encontra o espaço da barra deles.
const firstPaint = `(function(){var d=document.documentElement.dataset;d.theme="light";try{var g=function(k){return localStorage.getItem(k)};if(g("ww-theme")==="dark")d.theme="dark";if(g("ww-welcome")==="1")d.welcome="off";if((g("ww-favs")||"[]").length>2)d.favs="on"}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: firstPaint }} />
      </head>
      <body className="bg-bg font-sans text-ink">
        {children}
        {/* Contagem de acessos sem cookies (Vercel Web Analytics, plano grátis) */}
        <Analytics />
        {/* Dados estruturados: ajudam o Google a entender que é um site e quem o publica */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org", "@type": "WebSite", name: "WORLD WEATHER", url: SITE_URL,
          inLanguage: "pt-BR", description: DESCRIPTION,
          publisher: { "@type": "Organization", name: "WORLD WEATHER", logo: `${SITE_URL}/icon-512.png` },
        }) }} />
      </body>
    </html>
  );
}
