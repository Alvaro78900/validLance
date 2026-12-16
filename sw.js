/* ValidLance · service worker: abre sin conexión y siempre busca primero la versión nueva. Versión: 32a0830167 */
const V = 'vl-32a0830167';
const CORE = ['./', 'index.html', 'styles.css?v=32a0830167', 'app.js?v=32a0830167', 'orion-edu.js?v=32a0830167', 'v3.js?v=32a0830167', 'v3.css?v=32a0830167', 'privacidad.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'og.jpg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return; // el servidor de IA y las webs externas no pasan por aquí
  if (/\/nueva\//.test(u.pathname)) return; // la versión nueva tiene su propio service worker: la clásica no la toca ni la guarda
  if (/\/datos\//.test(u.pathname)) { e.respondWith(fetch(r).catch(() => caches.match(r))); return; } // datos de mercado del día: siempre los nuevos
  if (r.mode === 'navigate') { // la página: primero la red (versión nueva); sin conexión, la guardada
    const app = /\/(index\.html)?$/.test(u.pathname); // la app; otras páginas (privacidad.html) se guardan con su propio nombre
    e.respondWith(fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put(app ? 'index.html' : r, cp)); } return res; })
      .catch(() => (app ? caches.match('index.html').then((m) => m || caches.match('./')) : caches.match(r, { ignoreSearch: true }).then((m) => m || caches.match('index.html')))));
    return;
  }
  e.respondWith(caches.match(r).then((m) => m || fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); } return res; })));
});
