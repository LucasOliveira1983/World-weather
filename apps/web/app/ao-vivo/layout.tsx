import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ao vivo nas capitais",
  alternates: { canonical: "/ao-vivo" },
  description: "Câmeras ao vivo nas principais capitais do mundo, para ver o tempo agora em Londres, Paris, Tóquio, Buenos Aires e outras.",
};

export default function LiveLayout({ children }: { children: React.ReactNode }) {
  return children;
}
