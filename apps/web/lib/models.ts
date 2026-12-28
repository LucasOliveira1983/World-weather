// Uma cor por modelo, a mesma no gráfico, na legenda e na tabela (mapeamento consistente).
export const MODEL_COLORS: Record<string, string> = {
  ecmwf_ifs025: "#5b9bff", ecmwf_aifs025_single: "#a9c8ff", gfs_seamless: "#ff6b5e", icon_seamless: "#3ccf91",
  meteofrance_seamless: "#b48cff", jma_seamless: "#ff7eb6", gem_seamless: "#f2b33d", ukmo_seamless: "#3fd0e0",
};
export const colorOf = (id: string) => MODEL_COLORS[id] ?? "#cbd5e1";
