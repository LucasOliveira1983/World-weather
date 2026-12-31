import { readFileSync } from "node:fs";

// Endereços de cada idioma (os mesmos que lib/routes.ts usa no site). O português fica na raiz.
const PATHS = JSON.parse(readFileSync(new URL("./lib/paths.json", import.meta.url), "utf8"));
const LANGS = ["pt", "en", "es", "fr", "zh"], OTHERS = LANGS.slice(1);

/** O navegador só fala com a nossa API; chaves de provedores nunca chegam aqui. */
const nextConfig = {
  async rewrites() {
    // As pastas são app/[lang]/mapa, ao-vivo e previsao; o endereço que a pessoa vê muda com o idioma.
    const pages = LANGS.flatMap((l) => Object.entries(PATHS).flatMap(([folder, path]) => {
      const inner = `/${l}/${folder}`, city = folder === "previsao" ? [{ source: `${path[l]}/:slug`, destination: `${inner}/:slug` }] : [];
      return path[l] === inner ? [] : [{ source: path[l], destination: inner }, ...city];
    }));
    return [
      { source: "/api/:path*", destination: `${process.env.API_URL ?? "http://localhost:8000"}/:path*` },
      { source: "/", destination: "/pt" },
      ...["reveillon", "videos"].map((p) => ({ source: `/${p}`, destination: `/pt/${p}` })), // só em português
      ...pages,
    ];
  },
  async redirects() {
    // Página inicial: quem escolheu um idioma no menu (cookie ww-lang) abre nele; na primeira visita vale o do aparelho.
    // Só ao chegar de fora: quem clica dentro do site (Referer daqui) vai exatamente para onde clicou.
    // O robô do Google não informa idioma e recebe a página em português, que lista as outras (hreflang).
    const inside = { type: "header", key: "referer", value: "https?://(?:[a-z0-9.-]*worldweather\\.com\\.br|[a-z0-9.-]+\\.vercel\\.app|localhost|127\\.0\\.0\\.1)(?::\\d+)?(?:/.*)?" };
    const chose = { type: "cookie", key: "ww-lang" };
    const device = (value) => ({ type: "header", key: "accept-language", value });
    const home = (lang, has, missing) => ({ source: "/", has, missing, destination: `/${lang}`, permanent: false });
    // Cada página tem um endereço só: o nome da pasta leva ao endereço do idioma.
    const folders = LANGS.flatMap((l) => Object.entries(PATHS).flatMap(([folder, path]) => {
      const inner = `/${l}/${folder}`;
      return path[l] === inner ? [] : [{ source: `${inner}/:rest*`, destination: `${path[l]}/:rest*`, permanent: true }];
    }));
    return [
      { source: "/pt", destination: "/", permanent: true },
      ...["reveillon", "videos"].map((p) => ({ source: `/pt/${p}`, destination: `/${p}`, permanent: true })),
      ...folders,
      ...OTHERS.map((l) => home(l, [{ ...chose, value: l }], [inside])),
      ...["es", "fr", "zh"].map((l) => home(l, [device(`${l}(?:[-,;].*)?`)], [chose, inside])),
      home("en", [device("(?:[^p*]|p[^t]).*")], [chose, inside]), // outra língua que não o português: inglês
    ];
  },
};
export default nextConfig;
