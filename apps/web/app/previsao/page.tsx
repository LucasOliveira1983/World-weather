import type { Metadata } from "next";
import CitiesIndex from "./CitiesIndex";

export const metadata: Metadata = {
  title: "Previsão do tempo por cidade",
  description: "Previsão do tempo comparada para as capitais e principais cidades do Brasil e as capitais do mundo: temperatura, chuva e vento até 15 dias.",
  alternates: { canonical: "/previsao" },
};

export default function CitiesPage() {
  return <CitiesIndex />;
}
