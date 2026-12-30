"use client";

import dynamic from "next/dynamic";

// Toda página do site leva junto a ligação para esta tela. Os textos dela ficam num arquivo à parte,
// baixado só quando alguém abre um endereço que não existe.
export default dynamic(() => import("./NotFoundInner"));
