import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "WORLD WEATHER",
  description: "Global Weather Intelligence Platform — compare os modelos de previsão do mundo inteiro.",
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1c2c" },
  ],
};

// Aplica o tema antes da primeira pintura: escolha salva, senão a do sistema.
const themeScript = `(function(){try{var t=localStorage.getItem("ww-theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="light"}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-bg font-sans text-ink">{children}</body>
    </html>
  );
}
