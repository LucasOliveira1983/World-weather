import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mapa",
  alternates: { canonical: "/mapa" },
  description: "Mapa do mundo com a previsão combinada dos institutos de meteorologia para as cidades acompanhadas.",
};

export default function MapLayout({ children }: { children: React.ReactNode }) {
  return children;
}
