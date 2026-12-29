// WORLD WEATHER — service worker: abre como app e mostra a última previsão sem internet.
const VERSION = "ww-v10";
const SHELL = ["/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // imagens de câmeras etc.: sempre da rede

  // Arquivos com hash do Next: cache primeiro (nunca mudam).
  if (url.pathname.startsWith("/_next/static/") || /\.(png|svg|ico|webmanifest)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res;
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
  }).catch(() => caches.match(req).then((hit) => hit || caches.match("/"))));
});
