// Service worker: permite instalar la app y abrirla SIN cobertura (sótanos, salas de máquinas…).
// Con conexión carga siempre la última versión (red primero). Si no hay red, o tarda más de
// 4 segundos, usa la última copia guardada. Firebase y demás webs externas no se tocan.
const CACHE = "povisa-v1";
const ESPERA = self.ESPERA_RED ?? 4000;
const PRECARGA = ["./", "index.html", "donde.html", "donde.js?v=3", "donde-util.js?v=3", "firebase-config.js?v=16"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(PRECARGA.map(u => c.add(u)))));
});
self.addEventListener("activate", e => e.waitUntil(Promise.all([
  self.clients.claim(),
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))),
])));
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  const red = fetch(r); red.catch(() => {});
  e.respondWith(
    Promise.race([red, new Promise((_, no) => setTimeout(no, ESPERA))])
      .then(resp => { if (resp.ok && resp.type === "basic") { const copia = resp.clone(); caches.open(CACHE).then(c => c.put(r, copia)); } return resp; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(c => c || red)));
});
