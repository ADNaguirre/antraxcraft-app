// Guarda la app en el celular para que abra rápido y sin conexión.
// Los archivos de la app se abren desde lo guardado, sin gastar datos. Cuando se publica algo cambia este archivo (trae la huella
// de cada uno): el navegador lo nota, baja SOLO los que cambiaron, comprueba que llegaron bien y la app se recarga una vez.
// Lo que cambia seguido (noticias, trofeos, premios) sí se pide a internet cada vez, y si tarda se usa lo guardado.
// Las listas las escribe herramientas/version.py. No editarlas a mano.
// <huellas>
const BASE = {
  'index.html': '7e144fb04e27',
  'styles.css': 'e4c03c2f5261',
  'aero.css': '25d93d448ab3',
  'nuevo.css': '25b1c753afac',
  'cartas.css': 'cb6fcd45129d',
  'norte.css': '22a407908f82',
  'cubos.css': '56fd9273e324',
  'juegos3d.css': '292992939210',
  'config.js': '3407900fd934',
  'util.js': '377bad958c3a',
  'iconos_juegos.js': 'fae3dc58eded',
  'escena.js': '65afa7ec0788',
  'fondo.js': '29dc9618f8e5',
  'efectos.js': '28c15b04c748',
  'minadatos.js': 'a9e5ae23aee9',
  'juegos.js': 'c05b304a3747',
  'atrapagemas.js': '7e64e9b50a5d',
  'candy.js': 'ab9874c0f2cd',
  'trivia_datos.js': '1a611646de36',
  'trivia.js': '1e3a0013525b',
  'memoria.js': '83e7df79859c',
  'defensa_motor.js': 'a1b4d7ca1093',
  'defensa.js': '826bba290462',
  'voxel.js': 'cb4f13e9eb04',
  'juegos3d.js': 'e6cabb83c5e7',
  'corredor_motor.js': '69e860507815',
  'corredor.js': '35f2f964c263',
  'forja.js': '3aadd1c25481',
  'pesca_peces.js': '5be3c0ac4725',
  'pesca.js': 'd1673ffc53a6',
  'norte_motor.js': '295f8e493556',
  'motor_cartas.js': '5ba7c7fd8938',
  'arte_cartas.js': '5b2fdd5dad8e',
  'norte_arte.js': '443457e45877',
  'norte.js': 'ea0bf1e63def',
  'caldero_motor.js': 'f9f6f2746a73',
  'caldero.js': '723f78b8706e',
  'montacargas_motor.js': '31c5130b5439',
  'montacargas_arte.js': '42b4e2258d59',
  'montacargas_audio.js': '7d7680dd8912',
  'montacargas.js': '4d881a70a63f',
  'torre_motor.js': 'e8f2e1188046',
  'torre_arte.js': '463245ca979a',
  'torre.js': '5b6de4f0671d',
  'duelo.js': '2241d5a541a6',
  'cartas.js': '0552c023ffc9',
  'staff.js': 'fa66402b463a',
  'trofeos.js': '5151bfc1fc6b',
  'legal.js': 'fd9efc0870c5',
  'social.js': '9dab7355fea8',
  'buzon.js': '5cca0781f165',
  'recompensas.js': 'd7b33a7e8135',
  'comunidad.js': '901e0ef326bf',
  'muro.js': '8430c95941d0',
  'extras.js': 'c58d9f81b16a',
  'navegador.js': 'c5b330cd88c8',
  'buscador.js': '42eaf98bc074',
  'bloqueo.js': 'ab3b5352fa5f',
  'cubos_arte.js': '0462f0623ded',
  'cubos.js': '83ad10fc5537',
  'personal.js': '9978f54fc05a',
  'aero.js': 'f2a758ff6977',
  'widgets.js': '6da326d5aaf5',
  'app.js': '7ec09bf04af6',
  'fonts/figtree.woff2': '85d7f36bea53',
  'fonts/grenze.woff2': '2ace36c4e036',
  'fonts/antrax-pixel.woff2': 'ec0ac115160d',
  'fonts/antrax-pixel-negra.woff2': '37e61bae1797',
  'manifest.webmanifest': '551145a69278',
  'cartas.json': '59fbaa6bb2b4',
  'modpack.json': '74b98a1d3e17',
  'icons/icon-192.png': '3ef64421db0e',
  'img/logo-isla.webp': '3305055e3e95',
  'img/logo-taberna.webp': '15ed0521affa',
  'img/fondo-plaza.webp': '953fbc780814'
};
const EXTRA = {
  'img/cubos-aldea.webp': '823f1ea23c6d',
  'img/cubos-fin.webp': '62e52f436ede',
  'img/cubos-mina.webp': '9187cc33af06',
  'img/cubos-nether.webp': '06dae4b52e75',
  'img/cubos-pradera.webp': '7d19c6bcd8e4',
  'img/fondo-cascadas.webp': '946b0d5341ba',
  'img/fondo-castillo.webp': 'ab89c4590a3f',
  'img/fondo-portal.webp': '4183d4be89e8',
  'img/mini/cubos-aldea.jpg': '5367e803c037',
  'img/mini/cubos-fin.jpg': '5feae89acd3e',
  'img/mini/cubos-mina.jpg': 'ab07cbf4e125',
  'img/mini/cubos-nether.jpg': '3d20b296be3a',
  'img/mini/cubos-pradera.jpg': '1a23899e7714',
  'img/mini/fondo-cascadas.jpg': '7f644c19c004',
  'img/mini/fondo-castillo.jpg': 'd13047293efd',
  'img/mini/fondo-plaza.jpg': '87fef41622ba',
  'img/mini/fondo-portal.jpg': '249529fee467',
  'img/portada-corredor.webp': '48604c643d8f',
  'img/portada-pesca.webp': '7af71c35e615',
  'img/portada-torre.webp': '0b3d6737a75f'
};
// </huellas>
const TODO = { ...BASE, ...EXTRA };
const CACHE = 'antraxcraft-v47';   // un solo almacén: la huella de cada archivo dice si sirve
const NUEVO = CACHE + '-nuevo';
const ESPERA = 3000;

const huella = async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 6).map((x) => x.toString(16).padStart(2, '0')).join('');
const sirve = async (r, h) => !!r && r.ok && await huella(await r.clone().arrayBuffer()) === h;
// Pone un archivo en el almacén: si alguno de los guardados ya es el correcto se copia; si no, se baja y se comprueba.
async function traer(destino, u, h) {
  for (const n of await caches.keys()) { const r = await (await caches.open(n)).match(u); if (await sirve(r, h)) { await destino.put(u, r); return; } }
  let r = await fetch(new Request(u, { cache: 'no-cache' })); if (!(await sirve(r, h))) r = await fetch(new Request(u, { cache: 'reload' }));
  if (!(await sirve(r, h))) throw new Error('Llegó otra versión de ' + u);   // la publicación va a medias: se queda la app anterior y se intenta después
  await destino.put(u, r);
}
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    await caches.delete(NUEVO); const c = await caches.open(NUEVO);
    await Promise.all(Object.entries(BASE).map(([u, h]) => traer(c, u, h)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE), n = await caches.open(NUEVO);
    if ((await n.keys()).length) {
      for (const [u, h] of Object.entries(EXTRA)) if (!(await sirve(await c.match(u), h))) { const viejo = await caches.match(u); if (await sirve(viejo, h)) await c.put(u, viejo); else await c.delete(u); }
      await Promise.all(Object.keys(BASE).map(async (u) => c.put(u, await n.match(u))));
      const vale = new Set(Object.keys(TODO).map((u) => new URL(u, self.registration.scope).href));
      for (const q of await c.keys()) if (!vale.has(q.url) && !q.url.endsWith('.json')) await c.delete(q);
    }
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
const ruta = (url) => { const b = new URL(self.registration.scope).pathname; return url.pathname.startsWith(b) ? decodeURIComponent(url.pathname.slice(b.length)) : ''; };
async function dato(req) {   // noticias, trofeos y demás datos: internet primero, con límite de tiempo si hay algo guardado
  const c = await caches.open(CACHE), hay = await c.match(req, { ignoreSearch: true });
  const red = fetch(new Request(req, { cache: 'no-cache' })).then(async (r) => { if (r.ok) await c.put(req.url.split('?')[0], r.clone()); return r; });
  if (!hay) return red; red.catch(() => undefined);
  return Promise.race([red.then((r) => (r.ok ? r : hay), () => hay), new Promise((s) => setTimeout(() => s(hay), ESPERA))]);
}
async function archivo(req, u) {
  const c = await caches.open(CACHE), hit = await c.match(u); if (hit) return hit;
  try { const r = await fetch(req); if (EXTRA[u] && await sirve(r, EXTRA[u])) await c.put(u, r.clone()); return r; }
  catch (err) { if (req.mode === 'navigate') { const i = await c.match('index.html'); if (i) return i; } throw err; }
}
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // las APIs de estado no se tocan
  const u = ruta(url) || 'index.html';
  if (!TODO[u] && u.endsWith('.json')) { e.respondWith(dato(req)); return; }
  e.respondWith(archivo(req, u));
});
// La app avisa cuando hay wifi (o cuando la persona lo pide) para guardar también los fondos que no se han usado.
self.addEventListener('message', (e) => {
  if (!e.data || e.data.que !== 'completar') return;
  e.waitUntil((async () => { const c = await caches.open(CACHE); for (const [u, h] of Object.entries(EXTRA)) if (!(await c.match(u))) { try { await traer(c, u, h); } catch (err) { return; } } })());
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
