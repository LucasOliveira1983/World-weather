// WORLD WEATHER — service worker: abre como app e mostra a última previsão sem internet.
const VERSION = "ww-v11";
const SHELL = ["/icon-192.png", "/icon-512.png", "/logo.svg"];
const HOMES = ["/", "/en", "/es", "/fr", "/zh"]; // a página inicial de cada idioma
const homeOf = (path) => { const h = `/${path.split("/")[1]}`; return HOMES.includes(h) ? h : "/"; };

// Só guarda a página de verdade: a inicial pode responder com um desvio para outro idioma, e um desvio guardado não abre.
const keep = async (cache, path) => { const r = await fetch(path); if (r.ok && !r.redirected) await cache.put(path, r); };

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(SHELL);
    // A página que a pessoa está vendo e a inicial do mesmo idioma: abrem sem internet já na próxima vez.
    const tabs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const paths = tabs.map((t) => new URL(t.url).pathname);
    await Promise.all([...new Set([...paths, ...paths.map(homeOf)])].map((p) => keep(cache, p).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Sem internet: a mesma página, sem os parâmetros; depois a inicial do idioma; depois qualquer inicial guardada.
async function offlinePage(path) {
  for (const p of [path, homeOf(path), ...HOMES]) { const hit = await caches.match(p, { ignoreSearch: true }); if (hit) return hit; }
  return Response.error();
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // imagens de câmeras etc.: sempre da rede

  // Arquivos com hash do Next: cache primeiro (nunca mudam).
  if (url.pathname.startsWith("/_next/static/") || /\.(png|svg|ico|webmanifest)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    })));
    return;
  }

  // Páginas e previsões: rede primeiro; sem internet, a última resposta salva.
  // Câmeras não entram no cache: os links das imagens expiram em 10 minutos.
  if (url.pathname.startsWith("/api/v1/webcams")) return;
  // Contagem de acessos: nunca do cache.
  if (url.pathname.startsWith("/_vercel/")) return;
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(async () => (await caches.match(req)) ?? (req.mode === "navigate" ? offlinePage(url.pathname) : Response.error())));
});
