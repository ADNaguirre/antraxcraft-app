// Guarda la app para que abra sin conexión. Siempre pide primero a internet (sin usar copias viejas del navegador)
// y solo usa lo guardado cuando no hay conexión, así las versiones nuevas llegan a todos.
const CACHE = 'antraxcraft-v45';
const BASE = ['./', 'index.html', 'styles.css', 'aero.css', 'nuevo.css', 'muro.js', 'navegador.js', 'buscador.js', 'fondo.js', 'efectos.js', 'aero.js', 'widgets.js', 'fonts/grenze.woff2', 'fonts/figtree.woff2', 'app.js', 'util.js', 'escena.js', 'juegos.js', 'atrapagemas.js', 'candy.js', 'trivia_datos.js', 'trivia.js', 'memoria.js', 'defensa_motor.js', 'defensa.js', 'corredor.js', 'forja.js', 'pesca.js', 'caldero_motor.js', 'caldero.js', 'norte_motor.js', 'norte_arte.js', 'norte.js', 'norte.css', 'cubos_arte.js', 'cubos.js', 'cubos.css', 'fonts/antrax-pixel.woff2', 'fonts/antrax-pixel-negra.woff2', 'extras.js', 'cartas.js', 'staff.js', 'motor_cartas.js', 'arte_cartas.js', 'duelo.js', 'cartas.css', 'cartas.json', 'modpack.json', 'comunidad.js', 'bloqueo.js', 'personal.js', 'comunidad.json', 'minadatos.js', 'trofeos.js', 'social.js', 'legal.js', 'buzon.js', 'recompensas.js', 'premios_app.json', 'config.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'img/logo-isla.webp', 'img/logo-taberna.webp', 'img/fondo-plaza.webp', 'img/fondo-cascadas.webp', 'img/fondo-portal.webp', 'img/fondo-castillo.webp',
  'img/mini/fondo-plaza.jpg', 'img/mini/fondo-cascadas.jpg', 'img/mini/fondo-portal.jpg', 'img/mini/fondo-castillo.jpg',
  'img/mini/cubos-pradera.jpg', 'img/mini/cubos-aldea.jpg', 'img/mini/cubos-mina.jpg', 'img/mini/cubos-nether.jpg', 'img/mini/cubos-fin.jpg'];

self.addEventListener('install', (e) => {
  // 'reload' evita que el caché HTTP del navegador (GitHub Pages guarda 10 minutos) meta archivos viejos.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(BASE.map((u) => fetch(new Request(u, { cache: 'reload' })).then((r) => (r.ok ? c.put(u, r) : undefined))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // las APIs de estado no se tocan
  e.respondWith(
    fetch(new Request(req, { cache: 'reload' }))
      .then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)); } return r; })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('index.html')))
  );
});

// ---------- Notificaciones push ----------
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (er) { d = { titulo: 'AntraxCraft', texto: e.data ? e.data.text() : '' }; }
  e.waitUntil((async () => {
    const abiertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (d.tipo !== 'prueba' && abiertas.some((c) => c.visibilityState === 'visible' && c.focused)) return;   // ya la está viendo: la app avisa por dentro
    await self.registration.showNotification(d.titulo || 'AntraxCraft', {
      body: d.texto || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: d.tag || undefined, renotify: !!d.tag, data: { ir: d.ir || '', tag: d.tag || '' }
    });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const { ir = '', tag = '' } = e.notification.data || {};
  e.waitUntil((async () => {
    const abiertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (abiertas.length) { const c = abiertas[0]; await c.focus(); if (ir || tag) c.postMessage({ ir, tag }); return; }
    await self.clients.openWindow('./index.html' + (ir || tag ? '?ir=' + encodeURIComponent(ir) + '&tag=' + encodeURIComponent(tag) : ''));
  })());
});
