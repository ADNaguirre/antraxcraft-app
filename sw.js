// Guarda la app para que abra sin conexión. Los anuncios siempre se piden primero a internet.
const CACHE = 'antraxcraft-v3';
const BASE = ['./', 'index.html', 'styles.css', 'app.js', 'config.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // las APIs de estado no se tocan

  if (url.pathname.endsWith('/anuncios.json') || url.pathname.endsWith('/info.json')) {
    // Textos editables: red primero; si no hay conexión, el último guardado.
    e.respondWith(
      fetch(req).then((r) => {
        const copia = r.clone();
        caches.open(CACHE).then((c) => c.put(req, copia));
        return r;
      }).catch(() => caches.match(req))
    );
    return;
  }
  // Archivos de la app (y fondo.jpg / logo.png si existen): caché primero y se refresca en segundo plano.
  e.respondWith(
    caches.match(req).then((hit) => {
      const red = fetch(req).then((r) => {
        if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
        return r;
      }).catch(() => hit);
      return hit || red;
    })
  );
});
