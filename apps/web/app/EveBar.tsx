"use client";

import { PartyPopper } from "lucide-react";
import { useEffect, useState } from "react";
import { eveIsNear } from "@/lib/eveNear";

/** Faixa que leva a /reveillon nos dias em volta da virada. O servidor diz se é hora; quem está com uma página guardada não a vê depois. */
export default function EveBar() {
  const [over, setOver] = useState(false);
  useEffect(() => setOver(!eveIsNear(new Date())), []);
  if (over) return null;
  return (
    <a href="/reveillon" className="flex min-h-11 items-center justify-center gap-2 bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover">
      <PartyPopper size={18} aria-hidden="true" className="shrink-0" /><span className="underline underline-offset-4">Vai chover na virada? Veja na sua cidade</span>
    </a>
  );
}
