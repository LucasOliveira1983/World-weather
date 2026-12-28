// Uma cor por modelo, a mesma no gráfico, na legenda e na tabela (mapeamento consistente).
// Tons médios escolhidos para ter contraste mínimo de 3:1 tanto no fundo claro quanto no escuro.
export const MODEL_COLORS: Record<string, string> = {
  ecmwf_ifs025: "#2e78db", ecmwf_aifs025_single: "#5e8fea", gfs_seamless: "#e0524a", icon_seamless: "#1fa36b",
  meteofrance_seamless: "#a45bd9", jma_seamless: "#d9488f", gem_seamless: "#b97f0a", ukmo_seamless: "#0e9aa7",
};
export const colorOf = (id: string) => MODEL_COLORS[id] ?? "#7f92a3";
