// Invita amigos (0.35): enlace con tu nombre, código QR, avance de cada invitado y página que ve quien abre el enlace.
// El tiempo lo mide el servidor de Minecraft; aquí solo se muestra. La invitación se confirma en el juego con /invitado NOMBRE.
(() => {
  'use strict';
  const { el, icono } = AX, C = window.ANTRAX;
  const NOMBRE_OK = /^[A-Za-z0-9_]{3,16}$/;
  const boton = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; if (f) b.addEventListener('click', f); return b; };
  const panel = (t, s) => { const p = el('section', 'panel'); if (t) p.append(el('h3', '', t)); if (s) p.append(el('p', 'panel-sub', s)); return p; };
  const enlaceDe = (n) => location.origin + location.pathname.replace(/index\.html$/, '') + '?invita=' + encodeURIComponent(n);
  const tiempo = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`), dias = (n) => (n === 1 ? '1 día' : `${n} días`);
  async function copiar(t, ok) { try { await navigator.clipboard.writeText(t); AX.toast(ok || 'Copiado'); AX.vibrar(8); } catch { AX.toast('Copia: ' + t); } }

  // ---------- Código QR (modo de bytes, corrección M, versiones 1 a 6) ----------
  const VER = [null, [16, 10, 1], [28, 16, 1], [44, 26, 1], [64, 18, 2], [86, 24, 2], [108, 16, 4]];   // datos, corrección por bloque, bloques
  const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; }
  const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
  function correccion(datos, n) {
    let g = [1]; for (let i = 0; i < n; i++) { const h = new Array(g.length + 1).fill(0); g.forEach((v, k) => { h[k] ^= v; h[k + 1] ^= mul(v, EXP[i]); }); g = h; }
    const r = new Array(n).fill(0); for (const d of datos) { const f = d ^ r.shift(); r.push(0); for (let i = 0; i < n; i++) r[i] ^= mul(g[i + 1], f); }
    return r;
  }
  function qr(texto) {
    const by = [...new TextEncoder().encode(texto)]; let v = 1; while (v < 7 && VER[v] && VER[v][0] < by.length + 2) v++;
    if (!VER[v]) return null;
    const [cap, ec, nb] = VER[v], bits = [], mete = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); };
    mete(4, 4); mete(by.length, 8); for (const b of by) mete(b, 8); for (let i = 0; i < 4 && bits.length < cap * 8; i++) bits.push(0); while (bits.length % 8) bits.push(0);
    const pal = []; for (let i = 0; i < bits.length; i += 8) pal.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; pal.length < cap; i++) pal.push(i % 2 ? 17 : 236);
    const lar = cap / nb, blo = Array.from({ length: nb }, (_, i) => pal.slice(i * lar, (i + 1) * lar)), cor = blo.map((b) => correccion(b, ec)), fin = [];
    for (let i = 0; i < lar; i++) for (const b of blo) fin.push(b[i]); for (let i = 0; i < ec; i++) for (const b of cor) fin.push(b[i]);
    const n = 17 + 4 * v, M = Array.from({ length: n }, () => new Array(n).fill(0)), F = Array.from({ length: n }, () => new Array(n).fill(false));
    const pon = (y, x, k) => { if (y >= 0 && x >= 0 && y < n && x < n) { M[y][x] = k ? 1 : 0; F[y][x] = true; } };
    for (const [y0, x0] of [[0, 0], [0, n - 7], [n - 7, 0]]) for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) { const d = Math.max(Math.abs(y - 3), Math.abs(x - 3)); pon(y0 + y, x0 + x, d !== 2 && d < 4); }
    if (v > 1) { const c = 4 * v + 10; for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) pon(c + y, c + x, Math.max(Math.abs(y), Math.abs(x)) !== 1); }
    for (let i = 8; i < n - 8; i++) { pon(6, i, i % 2 === 0); pon(i, 6, i % 2 === 0); }
    const formato = (m) => { let r = m; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537); const f = ((m << 10) | r) ^ 0x5412, b = (i) => (f >> i) & 1;   // nivel M = 00
      for (let i = 0; i < 6; i++) pon(i, 8, b(i)); pon(7, 8, b(6)); pon(8, 8, b(7)); pon(8, 7, b(8)); for (let i = 9; i < 15; i++) pon(8, 14 - i, b(i));
      for (let i = 0; i < 8; i++) pon(8, n - 1 - i, b(i)); for (let i = 8; i < 15; i++) pon(n - 15 + i, 8, b(i)); pon(n - 8, 8, 1); };
    formato(0);
    let k = 0; for (let d = n - 1, sube = true; d > 0; d -= 2, sube = !sube) { if (d === 6) d--; for (let i = 0; i < n; i++) { const y = sube ? n - 1 - i : i; for (const x of [d, d - 1]) if (!F[y][x]) { const bit = k < fin.length * 8 ? (fin[k >> 3] >> (7 - (k & 7))) & 1 : 0; k++; M[y][x] = bit ^ ((x + y) % 2 === 0 ? 1 : 0); } } }
    return M;
  }
  function lienzoQr(texto) {
    const M = qr(texto); if (!M) return null;
    const c = el('canvas', 'ref-qr'), e = 8, b = 4, n = M.length; c.width = c.height = (n + b * 2) * e; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Código QR de tu enlace');
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#140c24'; M.forEach((f, y) => f.forEach((x, i) => { if (x) g.fillRect((i + b) * e, (y + b) * e, e, e); }));
    return c;
  }

  // ---------- Sección «Invita amigos» ----------
  let datos = null, error = '', cargando = false;
  const caja = () => document.getElementById('referidos-contenido');
  async function cargar() {
    if (cargando || !(window.Social && Social.sesion())) return;
    cargando = true; error = '';
    try { datos = await Social.api('/referidos/estado'); } catch (e) { error = e.message; }
    cargando = false; pintar();
  }
  function compartir(n) {
    const url = enlaceDe(n), texto = `Juega conmigo en AntraxCraft, un servidor de Minecraft con mods. Al entrar escribe /invitado ${n} y ganamos premios los dos.`;
    if (navigator.share) navigator.share({ title: 'AntraxCraft', text: texto, url }).catch(() => { /* canceló */ }); else copiar(`${texto} ${url}`, 'Invitación copiada');
  }
  function tarjetaEnlace(n) {
    const p = panel('Tu enlace', 'Compártelo o di tu nombre: es lo único que tu amigo necesita.'), url = enlaceDe(n);
    const cod = el('code', 'comando ref-enlace', url), f = el('div', 'par-botones');
    const a = boton('Compartir', 'btn-madera', () => compartir(n)), q = boton('Mostrar QR', 'btn-vidrio', () => { const c = lienzoQr(url); if (c) AX.hoja('Escanea para unirte', [c, el('p', 'panel-sub ref-centro', 'Se abre con la cámara del celular.')]); });
    f.append(a, q); p.append(cod, f); return p;
  }
  function filaInvitado(i) {
    const f = el('div', 'clan-item ref-fila'), tx = el('div', 'clan-tx'), fin = i.estado === 'rechazado', rev = i.estado === 'revision';
    const est = fin ? 'No cuenta' : rev ? 'En revisión' : ['Empezando', 'Llegó', 'Se quedó', 'Es de la casa'][i.meta];
    tx.append(el('strong', '', i.usuario), el('small', '', `${tiempo(i.minutos)} jugados en ${dias(i.dias)}`));
    if (!fin && i.meta < 3) { const meta = [30, 180, 600][i.meta], b = el('div', 'ref-barra'), r = el('i'); r.style.width = Math.min(100, Math.round(100 * i.minutos / meta)) + '%'; b.append(r); tx.append(b); }
    f.append(AX.avatar(i.usuario), tx, el('span', 'ref-est' + (fin ? ' no' : rev ? ' rev' : i.meta >= 2 ? ' si' : ''), est)); return f;
  }
  function tarjetaMetas(d) {
    const p = panel('Qué ganan', 'El tiempo parado no suma. Los premios se entregan solos dentro del servidor.');
    for (const m of d.metas) { const k = el('div', 'ref-meta'); k.append(el('strong', '', m.nombre), el('small', '', m.pide), el('p', '', 'Tu amigo: ' + m.invitado)); if (m.invitador) k.append(el('p', '', 'Tú: ' + m.invitador)); p.append(k); }
    return p;
  }
  function tarjetaQuien(d) {   // para el jugador nuevo
    if (d.invitador) { const f = d.invitador; return panel('Te invitó ' + f.usuario, `Llevas ${tiempo(d.minutos)} jugados en ${dias(d.dias)}. Los dos ganan cuando llegues a 3 horas en 2 días distintos.`); }
    if (!d.puedeApuntar) return null;
    if (d.apunte) { const p = panel('Falta confirmar', `Dijiste que te invitó ${d.apunte}. Entra al servidor y escribe este comando (tócalo para copiarlo):`); p.append(el('code', 'comando', '/invitado ' + d.apunte), boton('Cambiar', 'btn-vidrio chico ref-cambiar', () => { d.apunte = ''; pintar(); })); return p; }
    const p = panel('¿Alguien te invitó?', 'Escribe su nombre de Minecraft. Solo para jugadores nuevos.'), f = el('form', 'buscar-form'), i = el('input', 'campo'), b = el('button', 'btn-madera chico', 'Guardar');
    i.maxLength = 16; i.autocapitalize = 'off'; i.spellcheck = false; i.placeholder = 'Nombre'; i.setAttribute('aria-label', 'Nombre de quien te invitó'); i.value = AX.leer('invitadoPor', ''); f.append(i, b);
    f.addEventListener('submit', async (e) => { e.preventDefault(); b.disabled = true; try { const r = await Social.api('/referidos/apuntar', { invitador: i.value.trim() }); d.apunte = r.apunte; AX.guardar('invitadoPor', ''); pintar(); } catch (x) { AX.toast(x.message); b.disabled = false; } });
    p.append(f); return p;
  }
  function pintar() {
    const c = caja(); if (!c) return; c.replaceChildren();
    const s = window.Social && Social.sesion();
    if (!s) { const p = panel('Inicia sesión para invitar', 'Tu enlace lleva tu nombre de Minecraft, así que necesitas tu cuenta.'); p.append(boton('Crear cuenta o entrar', 'btn-madera', () => Nav.ir('cuenta'))); c.append(p); return; }
    if (!datos) { c.append(el('p', 'vacio', error || 'Cargando tus invitados…')); if (error) c.append(boton('Reintentar', 'btn-madera', cargar)); return; }
    const d = datos;
    if (!d.abierto) { c.append(panel('Muy pronto', 'Pronto podrás invitar a tus amigos y ganar premios los dos. Te avisaremos en Novedades.')); return; }
    const q = tarjetaQuien(d); if (q) c.append(q);
    if (d.puedeInvitar || d.equipo) c.append(tarjetaEnlace(s.usuario)); else c.append(panel('Casi listo para invitar', 'Tu enlace aparece cuando tengas 3 horas jugadas en el servidor.'));
    if (d.equipo) c.append(el('p', 'nota ref-nota', 'Eres del equipo: puedes invitar y ver tus invitados, pero no ganas premios ni sales en la tabla.'));
    if (d.pendientes) c.append(panel(d.pendientes === 1 ? 'Tienes 1 premio esperándote' : `Tienes ${d.pendientes} premios esperándote`, 'Entra al servidor y juega: llegan solos en unos minutos.'));
    if (!d.equipo) {
      const sig = d.hitos.find((h) => h.n > d.validos), p = panel(d.validos === 1 ? '1 invitado válido' : `${d.validos} invitados válidos`, sig ? `Te ${sig.n - d.validos === 1 ? 'falta 1' : 'faltan ' + (sig.n - d.validos)} para el siguiente premio.` : '¡Conseguiste todos los premios!');
      for (const h of d.hitos) { const f = el('div', 'ref-hito' + (d.validos >= h.n ? ' si' : '')); f.append(el('b', '', d.validos >= h.n ? '✓' : String(h.n)), el('span', '', h.premio)); p.append(f); } c.append(p);
    }
    if (d.invitados.length) { const p = panel('Tus invitados'); for (const i of d.invitados) p.append(filaInvitado(i)); c.append(p); }
    c.append(tarjetaMetas(d));
    if (d.tabla.length) { const p = panel('Quién ha invitado más'), l = el('ol', 'rank-lista'); d.tabla.forEach((x, i) => { const f = el('li', 'rank-fila'), b = el('div', 'rank-btn'); b.append(el('span', 'rank-pos', String(i + 1)), AX.avatar(x.usuario), el('span', 'ref-nom', x.usuario), el('b', '', String(x.n))); f.append(b); l.append(f); }); p.append(l); c.append(p); }
  }

  // ---------- Página de quien abre un enlace …/?invita=NOMBRE ----------
  function abrirInvitacion(n) {
    document.querySelectorAll('.invitacion').forEach((x) => x.remove());
    AX.guardar('invitadoPor', n);
    const v = el('section', 'bienvenida invitacion'); v.setAttribute('aria-label', 'Invitación de ' + n);
    const logo = el('img', 'bv-logo'); logo.src = 'img/logo-isla.webp'; logo.alt = 'AntraxCraft';
    const pasos = el('ol', 'camino bv-pasos'), paso = (t, ...x) => { const li = el('li', '', t); li.append(...x); pasos.append(li); };
    const premio = el('p', 'ref-premio', ''); premio.hidden = true;
    paso('Necesitas una PC con Windows y Minecraft Java comprado.');
    paso('En tu PC, descarga el launcher de AntraxCraft. Si Windows muestra una ventana azul, toca «Más información» y «Ejecutar de todas formas».');
    paso('Entra al servidor y escribe: ', el('code', 'comando', '/invitado ' + n));
    const movil = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent), bs = [];
    if (C.descargaLauncher && !movil) { const a = el('a', 'btn-madera bv-boton', 'Descargar el launcher'); a.href = C.descargaLauncher; bs.push(a); }
    if (movil) bs.push(boton('Copiar enlace para mi PC', 'btn-madera bv-boton', () => copiar(enlaceDe(n), 'Enlace copiado: ábrelo en tu PC')));
    const dc = el('a', 'btn-vidrio bv-boton', 'Tengo dudas: Discord'); dc.href = C.discord; dc.target = '_blank'; dc.rel = 'noopener noreferrer'; bs.push(dc);
    v.append(logo, el('h1', 'bv-titulo', `${n} te invita a AntraxCraft`), el('p', 'bv-texto', 'Un servidor de Minecraft con mods: dimensiones, jefes, hordas y una ciudad con tiendas.'), pasos, premio, ...bs,
      boton('Ver la app del celular', 'bv-entrar', () => { v.remove(); document.body.classList.remove('en-bienvenida'); }));
    document.getElementById('telefono').append(v); document.body.classList.add('en-bienvenida');
    // Los premios solo se prometen si las invitaciones están abiertas.
    const base = (C.apiPremios || '').replace(/\/+$/, '');
    if (base) fetch(base + '/contenido', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).then((r) => r.json()).then((d) => { if (d.referidos) { premio.textContent = 'Juega 3 horas en 2 días distintos y ganan premios los dos.'; premio.hidden = false; } }).catch(() => { /* sin conexión: la página sirve igual */ });
  }
  function alCargar() {
    const q = new URLSearchParams(location.search).get('invita');
    if (q === null) return;
    history.replaceState(history.state, '', location.pathname);
    if (NOMBRE_OK.test(q)) abrirInvitacion(q);
  }

  window.addEventListener('social-cambio', () => { datos = null; error = ''; const c = caja(); if (c && c.closest('.vista').classList.contains('activa')) { pintar(); cargar(); } });
  window.Referidos = { mostrar() { pintar(); cargar(); }, abrirInvitacion, alCargar, qr, enlaceDe };
})();
