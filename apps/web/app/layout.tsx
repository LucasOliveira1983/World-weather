// Só junta as letras e o estilo. O <html> fica em app/[lang]/layout.tsx, que sabe o idioma da página
// (e em app/not-found.tsx, para endereços que não existem).
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
