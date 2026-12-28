import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WORLD WEATHER",
  description: "Global Weather Intelligence Platform — compare os modelos de previsão do mundo inteiro.",
  manifest: "/manifest.webmanifest",
  applicationName: "World Weather",
  appleWebApp: { capable: true, title: "World Weather", statusBarStyle: "black-translucent" },
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/favicon.png", type: "image/png" }], apple: "/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0e3a4a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Archivo:wght@600;800&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-white text-slate-900 dark:bg-[#0c1418] dark:text-slate-100">{children}</body>
    </html>
  );
}
