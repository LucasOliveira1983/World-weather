export type Lang = "pt" | "en";

export const dict = {
  pt: {
    tagline: "O mundo inteiro. Todas as previsões. Uma única plataforma.",
    search: "Buscar cidade, região ou lat,lon",
    temp: "Temperatura", rain: "Chuva", wind: "Vento",
    mean: "Média", weighted: "Ponderada", median: "Mediana", consensus: "Consenso",
    models: "modelos", groups: "grupos independentes", agreement: "Concordância",
    institute: "Instituto", model: "Modelo", resolution: "Resolução", run: "Execução (UTC)",
    unavailable: "Sem dados aqui", loading: "Carregando…", error: "Não foi possível carregar a previsão",
    pick: "Busque um lugar para comparar os modelos.",
  },
  en: {
    tagline: "The whole world. Every forecast. One platform.",
    search: "Search a city, region or lat,lon",
    temp: "Temperature", rain: "Rain", wind: "Wind",
    mean: "Mean", weighted: "Weighted", median: "Median", consensus: "Consensus",
    models: "models", groups: "independent groups", agreement: "Agreement",
    institute: "Institute", model: "Model", resolution: "Resolution", run: "Run (UTC)",
    unavailable: "No data here", loading: "Loading…", error: "Could not load the forecast",
    pick: "Search a place to compare the models.",
  },
} as const;

export type Dict = (typeof dict)[Lang];
