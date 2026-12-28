export type Lang = "pt" | "en";

export const dict = {
  pt: {
    tagline: "O mundo inteiro. Todas as previsões. Uma única plataforma.",
    search: "Cidade, aeroporto ou lat,lon",
    temp: "Temperatura", rain: "Chuva", wind: "Vento",
    mean: "Média", weighted: "Ponderada", median: "Mediana", consensus: "Consenso",
    models: "modelos", groups: "grupos independentes", agreement: "Concordância",
    institute: "Instituto", model: "Modelo", resolution: "Resolução", run: "Execução (UTC)",
    unavailable: "Sem dados aqui", loading: "Carregando…", error: "Não foi possível carregar a previsão",
    pick: "Busque um lugar para comparar os modelos.",
    myLocation: "Minha localização", locating: "Localizando…", near: "perto de",
    geoDenied: "Sem permissão de localização. Libere no navegador ou busque pelo nome.",
    geoFail: "Não foi possível obter sua localização.",
    recent: "Buscas recentes", noResults: "Nada encontrado. Tente o nome da cidade, um código de aeroporto (GRU, SBGR) ou coordenadas.",
    kind: { city: "Cidade", airport: "Aeroporto", coordinate: "Coordenada", gps: "GPS" },
    nowFor: "consenso para", share: "Copiar link", copied: "Link copiado",
    observed: "Observado", obsDiff: "consenso", ago: "há", min: "min",
  },
  en: {
    tagline: "The whole world. Every forecast. One platform.",
    search: "City, airport or lat,lon",
    temp: "Temperature", rain: "Rain", wind: "Wind",
    mean: "Mean", weighted: "Weighted", median: "Median", consensus: "Consensus",
    models: "models", groups: "independent groups", agreement: "Agreement",
    institute: "Institute", model: "Model", resolution: "Resolution", run: "Run (UTC)",
    unavailable: "No data here", loading: "Loading…", error: "Could not load the forecast",
    pick: "Search a place to compare the models.",
    myLocation: "My location", locating: "Locating…", near: "near",
    geoDenied: "Location permission denied. Allow it in your browser or search by name.",
    geoFail: "Could not get your location.",
    recent: "Recent searches", noResults: "Nothing found. Try a city name, an airport code (JFK, KJFK) or coordinates.",
    kind: { city: "City", airport: "Airport", coordinate: "Coordinate", gps: "GPS" },
    nowFor: "consensus for", share: "Copy link", copied: "Link copied",
    observed: "Observed", obsDiff: "consensus", ago: "", min: "min ago",
  },
} as const;

export type Dict = (typeof dict)[Lang];
