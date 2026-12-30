import type { Metadata } from "next";
import NotFoundAnywhere from "./NotFoundAnywhere";
import { FIRST_PAINT } from "@/lib/firstPaint";
import { TAG } from "@/lib/lang";
import { notFoundMeta } from "@/lib/seo";

export const metadata: Metadata = notFoundMeta("pt");

// Endereço que não existe em idioma nenhum: esta página é uma só para o site todo, então o idioma é descoberto no navegador.
export default function NotFound() {
  return (
    <html lang={TAG.pt} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: FIRST_PAINT }} />
      </head>
      <body className="bg-bg font-sans text-ink">
        <NotFoundAnywhere />
      </body>
    </html>
  );
}
