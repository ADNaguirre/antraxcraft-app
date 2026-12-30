// Pantalla de inicio (0.30): dos páginas, widgets con contenido propio y modo de edición con el dedo.
(() => {
  'use strict';
  const { el, icono } = AX;
  const $ = (id) => document.getElementById(id);
  const cuerpo = document.body, tel = $('telefono');
  const sesion = () => (window.Social ? Social.sesion() : null);
  const datos = {};                    // lo último que se sabe de cada tema
  const pad = (n) => String(n).padStart(2, '0');

  // ---------- Datos del servicio: se guardan 10 minutos para no gastar consultas ----------
  const CADA = 10 * 60000, pidiendo = {};
  const RUTAS = { misiones: ['/misiones/estado'], ranking: ['/ranking/ver', { tipo: 'puntos_semana' }], contactos: ['/contactos'], galeria: ['/galeria/lista', { orden: 'votadas' }], cartas: ['/cartas/estado'] };
  async function pedir(id, forzar) {
    const s = sesion(); if (!s || !RUTAS[id] || pidiendo[id]) return;
    const g = AX.leer('wd.' + id, null); if (g && g.u === s.usuario && !datos[id]) { datos[id] = g.d; pintar(id); }
    if (!forzar && g && g.u === s.usuario && Date.now() - g.t < CADA) return;
    pidiendo[id] = true;
    try {
      let d = await Social.api(RUTAS[id][0], RUTAS[id][1] || {});
      if (id === 'galeria') d = { fotos: (d.fotos || []).slice(0, 1) }; else if (id === 'cartas') d = { gratis: d.gratis, n: Object.keys(d.col || {}).length }; else if (id === 'contactos') d = { amigos: (d.amigos || []).slice(0, 24), entrantes: (d.entrantes || []).length }; else if (id === 'ranking') d = { top: (d.top || []).slice(0, 3), mia: d.mia };
      datos[id] = d; AX.guardar('wd.' + id, { u: s.usuario, t: Date.now(), d }); if (id === 'contactos') pintar('mensajes');
    } catch (e) { /* sin conexión: se queda lo último */ }
    pidiendo[id] = false; pintar(id);
  }

  // ---------- Piezas ----------
  const tit = (t, der) => { const c = el('span', 'g-cab'); c.append(el('b', '', t)); if (der) c.append(el('small', '', der)); return c; };
  const ns = 'http://www.w3.org/2000/svg';
  function anillo(p, color, r = 40, g = 9, extra) {
    const s = extra || document.createElementNS(ns, 'svg'); if (!extra) { s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'g-anillo'); }
    const L = 2 * Math.PI * r; for (const [c, v, cl] of [[`color-mix(in srgb,${color} 22%,transparent)`, 1, ''], [color, Math.max(.001, Math.min(1, p)), 'arco']]) { const k = document.createElementNS(ns, 'circle'); k.setAttribute('cx', 50); k.setAttribute('cy', 50); k.setAttribute('r', r); k.setAttribute('fill', 'none'); k.setAttribute('stroke', c); k.setAttribute('stroke-width', g); if (cl) { k.setAttribute('class', cl); k.setAttribute('stroke-linecap', 'round'); k.setAttribute('stroke-dasharray', `${(L * v).toFixed(1)} ${L.toFixed(1)}`); k.setAttribute('transform', 'rotate(-90 50 50)'); k.style.setProperty('--L', L.toFixed(1)); } s.append(k); }
    return s;
  }
  const vacio = (t) => el('span', 'g-txt', t);
  const entrar = (t) => vacio(sesion() ? t : 'Inicia sesión para verlo aquí.');
  // Cielo del reloj: el sol y la luna recorren el arco según la hora real, y el color del cielo cambia con ellos.
  const CIELOS = [[0, '#070b24', '#1a1d4a'], [5, '#0f1438', '#3b2a5e'], [6.5, '#3a3f7d', '#ff9a62'], [8, '#3f8fd8', '#ffd9a0'], [12, '#2f86e0', '#a5dcff'], [16, '#3a84d2', '#ffe2a8'], [18, '#4a3a86', '#ff8a4c'], [19.5, '#1d1a4d', '#a8486a'], [21, '#0a0e2c', '#28245a'], [24, '#070b24', '#1a1d4a']];
  const mezcla = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  function cielo(n, d) {
    const h = d.getHours() + d.getMinutes() / 60; let i = 0; while (CIELOS[i + 1][0] < h) i++; const A = CIELOS[i], B = CIELOS[i + 1], k = (h - A[0]) / (B[0] - A[0]);
    n.style.setProperty('--c1', mezcla(A[1], B[1], k)); n.style.setProperty('--c2', mezcla(A[2], B[2], k)); const dia = h >= 6 && h < 19, p = dia ? (h - 6) / 13 : ((h < 6 ? h + 24 : h) - 19) / 11;
    const s = el('span', 'g-cielo'); s.setAttribute('aria-hidden', 'true'); if (!dia || h > 17.5 || h < 7) s.append(el('i', 'estrellas')); const a = el('i', dia ? 'sol' : 'luna'); a.style.left = 8 + p * 84 + '%'; a.style.top = 74 - Math.sin(p * Math.PI) * 58 + '%'; s.append(a, el('i', 'nubes'), el('i', 'cerros')); return s;
  }

  const CAT = {
    reloj: { nombre: 'Reloj', tam: ['s', 'm'], ir: null, pintar(n, t) {
      const d = new Date(), h = d.getHours(), f = d.toLocaleDateString('es-MX', t === 's' ? { weekday: 'short', day: 'numeric', month: 'short' } : { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
      if (t === 's') { n.append(window.Cubos && Cubos.es(AX.leer('relojBq', 'taberna')) ? Cubos.relojOro(d) : Aero.relojAnalogo(d, true), el('span', 'g-fecha', f)); return; }
      n.append(cielo(n, d)); const c = el('span', 'g-hora'); c.append(el('b', '', `${h % 12 || 12}:${pad(d.getMinutes())}`), el('small', '', h < 12 ? 'a. m.' : 'p. m.'));
      const s = sesion(), q = h < 6 ? 'Buenas noches' : h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
      n.append(el('span', 'g-saludo', s ? `${q}, ${s.usuario}` : q), c, el('span', 'g-fecha', f.charAt(0).toUpperCase() + f.slice(1)));
    } },
    servidor: { nombre: 'Servidor', tam: ['s', 'm'], ir: 'inicio', pintar(n, t) {
      const e = datos.servidor, on = e && e.enLinea, col = !e || e.error ? '#8d98b3' : on ? 'var(--esmeralda)' : 'var(--brasa)'; n.style.setProperty('--c', col);
      const o = el('span', 'g-orbe'); o.append(anillo(on && e.max ? Math.max(.04, e.jugadores / e.max) : 0, col, 42, 8)); const c = el('span', 'g-orbe-n'); c.append(el('b', '', on ? String(e.jugadores) : '–'), el('small', '', on ? `de ${e.max || '?'}` : '')); o.append(c);
      const x = el('span', 'g-est'); x.append(el('i', 'g-punto' + (on ? ' vivo' : '')), document.createTextNode(!e ? 'Consultando' : e.error ? 'Sin datos' : on ? 'En línea' : 'Apagado'));
      if (t === 's') { n.append(o, x); return; }
      const d = el('span', 'g-col'); d.append(x, el('span', 'g-txt', on ? (e.jugadores ? 'Jugando ahora' : 'Nadie jugando todavía') : 'Toca para ver el detalle'));
      if (on && e.nombres && e.nombres.length) { const a = el('span', 'g-caras'); e.nombres.slice(0, 5).forEach((q) => a.append(AX.avatar(q))); if (e.jugadores > 5) a.append(el('span', 'g-mas', '+' + (e.jugadores - 5))); d.append(a); }
      if (datos.enApp) d.append(el('small', 'g-nota', datos.enApp === 1 ? 'Solo tú en la app' : `${datos.enApp} personas en la app`)); n.append(o, d);
    } },
    recompensas: { nombre: 'Recompensa diaria', tam: ['s', 'm'], ir: 'recompensas', pintar(n, t) {
      const d = window.Recompensas && Recompensas.datos ? Recompensas.datos() : null, listo = d && !d.hoyReclamado; n.classList.toggle('listo', !!listo);
      const ll = el('span', 'g-llama' + (d && d.racha ? ' viva' : '')); ll.append(icono('fuego', t === 's' ? 46 : 38));
      const x = el('span', 'g-racha'); x.append(el('b', '', d ? String(d.racha) : '0'), el('small', '', d && d.racha === 1 ? 'día seguido' : 'días seguidos'));
      const m = !sesion() ? 'Entra cada día y gana premios' : listo ? 'Reclama el de hoy' : window.Buzon && Buzon.total() ? `${Buzon.total()} en tu Buzón` : 'Vuelve mañana';
      if (t === 's') { n.append(ll, x, el('span', 'g-pie', m)); return; }
      const a = el('span', 'g-fila'); a.append(ll, x, el('span', 'g-pie', m)); n.append(a);
      const s = el('span', 'g-semana'); (d ? d.diarias : Array.from({ length: 7 }, () => ({ estado: 'futuro' }))).forEach((q, i) => { const k = el('i', 'd-' + q.estado); k.append(q.estado === 'reclamada' ? icono('check', 13) : q.estado === 'hoy' ? icono('regalo', 15) : document.createTextNode(String(i + 1))); s.append(k); }); n.append(s);
    } },
    mensajes: { nombre: 'Mensajes', tam: ['s', 'm', 'l'], ir: () => (sesion() ? 'mensajes' : 'cuenta'), datos: 'contactos', pintar(n, t) {
      const e = window.Social ? Social.estado() : { noLeidos: 0 }, am = ((datos.contactos || {}).amigos || []).filter((a) => a.ultimo).slice(0, t === 'l' ? 5 : 2); n.classList.toggle('listo', !!sesion() && e.noLeidos > 0);
      if (t === 's') { const b = el('span', 'g-grande'); b.append(icono('mensajes', 44)); n.append(b, el('b', 'g-num', sesion() ? String(e.noLeidos) : ''), el('span', 'g-pie', !sesion() ? 'Inicia sesión' : e.noLeidos === 1 ? 'mensaje nuevo' : 'mensajes nuevos')); return; }
      n.append(tit('Mensajes', sesion() && e.noLeidos ? (e.noLeidos === 1 ? '1 nuevo' : `${e.noLeidos} nuevos`) : ''));
      if (!am.length) { n.append(entrar('Aún no tienes conversaciones.')); return; }
      for (const a of am) { const f = el('span', 'g-chat' + (a.noLeidos ? ' sin-leer' : '')); const x = el('span', 'g-chat-tx'); x.append(el('b', '', a.usuario), el('span', '', (a.ultimo.mio ? 'Tú: ' : '') + a.ultimo.texto)); f.append(AX.avatar(a.usuario), x); if (a.noLeidos) f.append(el('i', 'g-n', String(a.noLeidos))); f.dataset.chat = a.usuario; n.append(f); }
    } },
    trofeos: { nombre: 'Trofeos', tam: ['s', 'm'], ir: 'trofeos', pintar(n, t) {
      const r = window.Trofeos ? Trofeos.resumen() : { total: 0, logrados: 0, listos: 0 }; n.classList.toggle('listo', r.listos > 0);
      const o = el('span', 'g-orbe'); o.append(anillo(r.total ? r.logrados / r.total : 0, 'var(--ambar)', 42, 8)); const c = el('span', 'g-orbe-n'); c.append(icono('trofeos', 24), el('b', '', String(r.logrados))); o.append(c);
      const p = r.listos ? (r.listos === 1 ? '1 premio en tu Buzón' : `${r.listos} premios en tu Buzón`) : `de ${r.total || '…'} trofeos`;
      if (t === 's') { n.append(o, el('span', 'g-pie', r.listos ? `${r.listos} en tu Buzón` : p)); return; }
      const d = el('span', 'g-col'); d.append(el('span', 'g-pie', p)); const e = window.Trofeos ? Trofeos._estado() : null;
      if (e && e.lista) { const cerca = e.lista.filter((q) => !q.menor && q.meta > 0).map((q) => ({ q, k: (Number(e.estadisticas[q.stat]) || 0) / q.meta })).filter((q) => q.k < 1).sort((a, b) => b.k - a.k).slice(0, 2); for (const { q, k } of cerca) { const f = el('span', 'g-cerca'); f.append(el('span', '', q.nombre)); const b = el('i'); b.style.setProperty('--p', Math.round(k * 100) + '%'); f.append(b); d.append(f); } }
      n.append(o, d);
    } },
    juego: { nombre: 'Seguir jugando', tam: ['s', 'm'], ir: null, abrir() { Juegos.abrir(juegoDe().id); }, pintar(n, t) {
      const j = juegoDe(); n.dataset.j = j.id; const a = el('img', 'g-foto g-portada'); a.src = FX.portada(j.id); a.alt = ''; const x = el('span', 'g-col'); x.append(el('b', 'g-tit', j.nombre), el('span', 'g-txt', j.mejor()));
      if (t === 'm') { const b = el('span', 'g-boton', AX.leer('ultimoJuego', '') ? 'Seguir' : 'Jugar'); x.append(b); } n.append(a, x);
    } },
    misiones: { nombre: 'Misiones', tam: ['s', 'm'], ir: 'misiones', datos: 'misiones', pintar(n, t) {
      const ms = (datos.misiones || {}).misiones || []; const col = ['#ff5f9e', '#19c39a', '#36b6ff']; let s = null; [40, 28.5, 17].forEach((r, i) => { const m = ms[i]; s = anillo(m ? m.progreso / m.meta : 0, col[i], r, 9.5, s || undefined); });
      n.classList.toggle('listo', ms.some((m) => m.lista && !m.reclamada)); const o = el('span', 'g-orbe'); o.append(s); const hechas = ms.filter((m) => m.lista).length;
      if (t === 's') { n.append(o, el('span', 'g-pie', ms.length ? `${hechas} de 3 misiones` : 'Misiones')); return; }
      const d = el('span', 'g-col'); if (!ms.length) d.append(entrar('Cargando misiones…')); ms.forEach((m, i) => { const f = el('span', 'g-mis'); f.style.setProperty('--c', col[i]); f.append(el('span', '', m.texto), el('small', '', m.lista ? 'Lista' : `${AX.formato(m.progreso)}/${AX.formato(m.meta)}`)); d.append(f); }); n.append(o, d);
    } },
    ranking: { nombre: 'Podio de la semana', tam: ['m'], ir: 'ranking', datos: 'ranking', pintar(n) {
      const d = datos.ranking; n.append(tit('Podio de la semana', d && d.mia && d.mia.pos ? `Vas #${d.mia.pos}` : '')); if (!d || !d.top.length) { n.append(entrar('Nadie ha sumado puntos esta semana. ¡Sé el primero!')); return; }
      const p = el('span', 'g-podio'); for (const i of [1, 0, 2]) { const u = d.top[i], c = el('span', 'p' + (i + 1)); if (u) c.append(AX.avatar(u.usuario), el('b', '', u.usuario), el('i', '', String(i + 1))); p.append(c); } n.append(p);
    } },
    contactos: { nombre: 'Amigos', tam: ['m'], ir: 'contactos', datos: 'contactos', pintar(n) {
      const am = ((datos.contactos || {}).amigos || []), or = [...am].sort((a, b) => (b.enJuego - a.enJuego) || (b.enLinea - a.enLinea)), on = am.filter((a) => a.enLinea || a.enJuego).length; n.append(tit('Amigos', am.length ? (on ? `${on} en línea` : 'Nadie en línea') : ''));
      if (!am.length) { n.append(entrar('Agrega a tus amigos para verlos aquí.')); return; }
      const f = el('span', 'g-amigos'); for (const a of or.slice(0, 5)) { const c = el('span', a.enJuego ? 'juega' : a.enLinea ? 'app' : ''); c.append(AX.avatar(a.usuario), el('small', '', a.usuario)); c.dataset.chat = a.usuario; f.append(c); } n.append(f);
    } },
    galeria: { nombre: 'Foto más votada', tam: ['s', 'm', 'l'], ir: 'comunidad', datos: 'galeria', pintar(n) {
      const f = ((datos.galeria || {}).fotos || [])[0]; if (!f) { n.append(tit('Galería'), entrar('Aún no hay fotos. Sube la primera.')); return; }
      const im = el('img', 'g-foto'); im.src = f.mini; im.alt = f.titulo; n.append(im); const x = el('span', 'g-foto-tx'); x.append(el('b', '', f.titulo), el('small', '', `${f.usuario}, ${f.votos} ${f.votos === 1 ? 'voto' : 'votos'}`)); n.append(x);
    } },
    novedades: { nombre: 'Última novedad', tam: ['m'], ir: 'novedades', pintar(n) {
      const a = datos.novedades; if (!a) { n.append(tit('Novedades'), vacio('Sin novedades por ahora.')); return; } n.append(tit(a.etiqueta, a.fecha), el('b', 'g-tit', a.titulo), el('span', 'g-txt dos', a.texto));
    } },
    cartas: { nombre: 'Cartas', tam: ['s', 'm'], ir: 'cartas', datos: 'cartas', pintar(n, t) {
      const d = datos.cartas || {}, g = d.gratis || 0; n.classList.toggle('listo', g > 0); const s = el('span', 'g-sobre'); s.append(el('i'), el('i'), el('i')); const x = el('span', 'g-col'); if (t === 'm') x.append(el('b', 'g-tit', 'Cartas de Antrax')); x.append(el('span', 'g-pie', g ? (g === 1 ? '1 sobre gratis' : `${g} sobres gratis`) : `${d.n || 0} de 180`)); n.append(s, x);
    } }
  };
  function juegoDe() { const l = Juegos.todos, u = AX.leer('ultimoJuego', ''); return l.find((j) => j.id === u) || l[new Date().getDate() % l.length]; }

  // ---------- Configuración: qué widgets hay, en qué página y de qué tamaño ----------
  const DEF = [['reloj', 1, 'm'], ['servidor', 1, 's'], ['recompensas', 1, 's'], ['mensajes', 2, 'm'], ['juego', 2, 's'], ['trofeos', 2, 's'], ['contactos', 2, 'm'], ['galeria', 2, 's'], ['misiones', 2, 's'], ['ranking', 2, 'm'], ['novedades', 2, 'm']].map(([id, p, t]) => ({ id, p, t }));
  function config() {
    const c = AX.leer('gadgets', null); if (Array.isArray(c)) return c.filter((g) => g && CAT[g.id]).map((g) => ({ id: g.id, p: g.p === 2 ? 2 : 1, t: CAT[g.id].tam.includes(g.t) ? g.t : CAT[g.id].tam[0] }));
    const viejo = AX.leer('widgets', null), oc = viejo && Array.isArray(viejo.ocultos) ? viejo.ocultos : [];      // quien ya había ocultado widgets los sigue teniendo ocultos
    return DEF.filter((g) => !oc.includes(g.id));
  }
  let conf = config();
  const guardar = () => { conf = []; for (const p of [1, 2]) $('widgets-' + p).querySelectorAll('.gadget').forEach((g) => conf.push({ id: g.dataset.w, p, t: g.dataset.t })); AX.guardar('gadgets', conf); };

  function crear(g) {
    const n = el('button', 'gadget t-' + g.t); n.type = 'button'; n.dataset.w = g.id; n.dataset.t = g.t; n.setAttribute('aria-label', CAT[g.id].nombre);
    n.addEventListener('click', (e) => {
      if (editando) return; AX.vibrar(8); const d = CAT[g.id], ch = e.target.closest('[data-chat]');
      if (ch && window.Social) { Nav.ir('mensajes'); setTimeout(() => Social.abrirChat(ch.dataset.chat), 60); return; }
      if (d.abrir) d.abrir(); else { const v = typeof d.ir === 'function' ? d.ir() : d.ir; if (v) Nav.ir(v); }
    });
    return n;
  }
  function llenar(n) {
    const d = CAT[n.dataset.w]; if (!d) return; const c = el('span', 'g-in g-' + n.dataset.w); n.className = 'gadget t-' + n.dataset.t + (n.classList.contains('nace') ? ' nace' : ''); n.removeAttribute('data-j');
    // las funciones de dibujo ponen clases y colores en el widget, y el contenido en su interior
    const px = new Proxy(n, { get: (o, k) => (k === 'append' ? (...h) => c.append(...h) : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) });
    try { d.pintar(px, n.dataset.t); } catch (e) { console.warn('widget', n.dataset.w, e); }
    n.replaceChildren(c); if (editando) controles(n);
  }
  function pintar(id) { document.querySelectorAll('.gadget').forEach((n) => { if (n.dataset.w === id || CAT[n.dataset.w].datos === id) llenar(n); }); }
  function montar() { for (const p of [1, 2]) { const c = $('widgets-' + p); c.replaceChildren(...conf.filter((g) => g.p === p).map(crear)); c.querySelectorAll('.gadget').forEach(llenar); } traer(); }
  function traer() { const usados = new Set(conf.map((g) => CAT[g.id].datos).filter(Boolean)); usados.forEach((i) => pedir(i)); }

  // ---------- Páginas ----------
  const pag = $('paginas'), puntos = $('puntos');
  for (const [i, t] of [[0, 'Aplicaciones'], [1, 'Widgets']]) { const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', 'Ir a ' + t); b.append(el('i'), el('span', '', t)); b.addEventListener('click', () => irPagina(i)); puntos.append(b); }
  function irPagina(i) { pag.scrollTo({ left: i * pag.clientWidth, behavior: AX.reducido() ? 'auto' : 'smooth' }); }
  let pr = 0, actualP = -1;
  function alDeslizar() {
    pr = 0; const k = pag.clientWidth ? pag.scrollLeft / pag.clientWidth : 0; if (window.Aero) Aero.pagina(k);
    const n = k > .5 ? 1 : 0; if (n !== actualP) { actualP = n; [...puntos.children].forEach((b, i) => b.setAttribute('aria-current', i === n ? 'page' : 'false')); }
  }
  // Mientras se desliza, el paisaje y las animaciones se detienen: el movimiento lo hace el propio celular, sin recalcular nada.
  let finD = 0, ritmo = [], antes = 0;
  const medir = (t) => { if (!finD) return; if (antes) ritmo.push(t - antes); antes = t; requestAnimationFrame(medir); };
  pag.addEventListener('scroll', () => {
    if (!pr) pr = requestAnimationFrame(alDeslizar); if (window.Fondo) Fondo.pausa(160);
    if (!finD) { cuerpo.classList.add('deslizando'); ritmo = []; antes = 0; finD = 1; requestAnimationFrame(medir); } else clearTimeout(finD);
    finD = setTimeout(() => { finD = 0; cuerpo.classList.remove('deslizando'); if (window.Aero) Aero.anotarTirones(ritmo.slice(0, -8)); }, 140);
  }, { passive: true });

  // ---------- Edición: mantener pulsado, arrastrar, cambiar tamaño, quitar y añadir ----------
  let cw = null, editando = false, hoja = null, arr = null, espera = 0;
  function controles(n) {
    n.querySelectorAll('.g-ctrl').forEach((x) => x.remove()); const d = CAT[n.dataset.w];
    const q = el('span', 'g-ctrl quitar'); q.setAttribute('role', 'button'); q.setAttribute('aria-label', 'Quitar ' + d.nombre); q.append(icono('cerrar', 14)); q.addEventListener('click', (e) => { e.stopPropagation(); AX.vibrar(10); flipDe(n.parentNode, () => n.remove()); guardar(); pintarHoja(); }); n.append(q);
    if (d.tam.length > 1) { const t = el('span', 'g-ctrl tam'); t.setAttribute('role', 'button'); t.setAttribute('aria-label', 'Cambiar el tamaño de ' + d.nombre); t.append(icono('tamano', 14)); t.addEventListener('click', (e) => { e.stopPropagation(); AX.vibrar(8); const i = (d.tam.indexOf(n.dataset.t) + 1) % d.tam.length; flipDe(n.parentNode, () => { n.dataset.t = d.tam[i]; llenar(n); }); guardar(); }); n.append(t); }
  }
  // Cuando algo cambia de sitio, los demás se deslizan hasta el suyo.
  function flipDe(cont, cambio) {
    const h = [...cont.children].filter((x) => x.offsetParent), a = new Map(h.map((x) => [x, x.getBoundingClientRect()])); cambio(); if (AX.reducido()) return;
    for (const x of h) { if (!x.isConnected) continue; const p = a.get(x), q = x.getBoundingClientRect(), dx = p.left - q.left, dy = p.top - q.top; if (Math.abs(dx) + Math.abs(dy) > 1) x.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1.1)' }); }
  }
  function editar(si) {
    if (editando === si) return; editando = si; if (cw) { cw.destroy(); cw = null; } if (si && window.Aero) cw = Aero.atras(() => editar(false)); cuerpo.classList.toggle('editando', si); document.querySelectorAll('.gadget').forEach((n) => { if (si) controles(n); else n.querySelectorAll('.g-ctrl').forEach((x) => x.remove()); });
    if (si) { AX.vibrar(18); hoja = el('section', 'hoja-editar'); hoja.setAttribute('aria-label', 'Editar la pantalla de inicio'); tel.append(hoja); pintarHoja(); requestAnimationFrame(() => hoja && hoja.classList.add('abierta')); }
    else if (hoja) { const h = hoja; hoja = null; h.classList.remove('abierta'); setTimeout(() => h.remove(), 260); }
  }
  function pintarHoja() {
    if (!hoja) return; const cab = el('div', 'he-cab'), listo = el('button', 'btn-madera chico', 'Listo'); listo.type = 'button'; listo.addEventListener('click', () => editar(false)); cab.append(el('b', '', 'Añadir widgets'), listo);
    const l = el('div', 'he-lista'); const faltan = Object.keys(CAT).filter((id) => !conf.some((g) => g.id === id));
    for (const id of faltan) { const b = el('button', 'he-op'); b.type = 'button'; const m = el('span', 'he-mini'); const g = crear({ id, t: CAT[id].tam[0] }); g.tabIndex = -1; const ed = editando; editando = false; llenar(g); editando = ed; m.append(g); m.inert = true; b.append(m, el('span', '', CAT[id].nombre)); b.addEventListener('click', () => { AX.vibrar(12); const p = pag.scrollLeft > pag.clientWidth / 2 ? 2 : 1, n = crear({ id, t: CAT[id].tam[0] }); n.classList.add('nace'); $('widgets-' + p).append(n); llenar(n); guardar(); traer(); pintarHoja(); n.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => n.classList.remove('nace'), 500); }); l.append(b); }
    if (!faltan.length) l.append(el('p', 'g-txt', 'Ya los tienes todos. Arrástralos para ordenarlos o quítalos con la cruz.'));
    hoja.replaceChildren(cab, l);
  }
  const sel = (t) => t.closest && t.closest('.gadget,#apps>.app');
  $('v-casa').addEventListener('contextmenu', (e) => { if (sel(e.target)) e.preventDefault(); });
  $('v-casa').addEventListener('click', (e) => { if (!editando) return; if (!e.target.closest('.g-ctrl')) { e.preventDefault(); e.stopPropagation(); if (!sel(e.target) && !arrastroHace()) editar(false); } }, true);
  let finArr = 0; const arrastroHace = () => Date.now() - finArr < 300;
  $('v-casa').addEventListener('pointerdown', (e) => {
    const n = sel(e.target); if (!n || e.target.closest('.g-ctrl') || (e.pointerType === 'mouse' && e.button)) return;
    const x = e.clientX, y = e.clientY, id = e.pointerId; clearTimeout(espera); espera = setTimeout(() => { espera = 0; if (!editando) editar(true); levantar(n, x, y, id); }, editando ? 130 : 480); arr = { x, y };
  });
  function levantar(n, x, y, id) {
    const r = n.getBoundingClientRect(), t = tel.getBoundingClientRect(), f = n.cloneNode(true); f.classList.add('fantasma'); f.style.cssText += `;left:${r.left - t.left}px;top:${r.top - t.top}px;width:${r.width}px;height:${r.height}px`; tel.append(f); n.classList.add('hueco'); AX.vibrar(12); arr = { n, f, x, y, id, vivo: true, orilla: 0 };
  }
  window.addEventListener('pointermove', (e) => {
    if (espera && arr && Math.hypot(e.clientX - arr.x, e.clientY - arr.y) > 9) { clearTimeout(espera); espera = 0; arr = null; return; }
    if (!arr || !arr.vivo) return; arr.f.style.transform = `translate(${e.clientX - arr.x}px,${e.clientY - arr.y}px) scale(1.06) rotate(-1.5deg)`;
    const t = tel.getBoundingClientRect(), widget = arr.n.classList.contains('gadget');
    const pg = pag.children[pag.scrollLeft > pag.clientWidth / 2 ? 1 : 0]; if (e.clientY < t.top + 70) pg.scrollTop -= 9; else if (e.clientY > t.bottom - 210) pg.scrollTop += 9;
    if (widget) { const lado = e.clientX < t.left + 26 ? 0 : e.clientX > t.right - 26 ? 1 : -1; if (lado < 0) arr.orilla = 0; else if (!arr.orilla) arr.orilla = Date.now(); else if (Date.now() - arr.orilla > 450) { arr.orilla = Date.now() + 1200; const c = $('widgets-' + (lado + 1)); if (c !== arr.n.parentNode) { c.prepend(arr.n); irPagina(lado); AX.vibrar(10); } } }
    const q = document.elementFromPoint(e.clientX, e.clientY), o = q && sel(q); if (!o || o === arr.n || o.parentNode !== arr.n.parentNode || Date.now() - (arr.ult || 0) < 140) return; arr.ult = Date.now();
    const h = [...arr.n.parentNode.children].filter((z) => z.offsetParent).sort((a, b) => (Number(a.style.order) || 0) - (Number(b.style.order) || 0)); if (!widget) { h.splice(h.indexOf(arr.n), 1); } const antes = widget ? h.indexOf(o) < h.indexOf(arr.n) : null;
    flipDe(arr.n.parentNode, () => { if (widget) antes ? o.before(arr.n) : o.after(arr.n); else { const r = o.getBoundingClientRect(); h.splice(h.indexOf(o) + (e.clientX > r.left + r.width / 2 ? 1 : 0), 0, arr.n); h.forEach((z, i) => { z.style.order = String(i); }); } }); AX.vibrar(5);
  });
  // Mientras se arrastra, la página no se desplaza con el dedo.
  tel.addEventListener('touchmove', (e) => { if (arr && arr.vivo && e.cancelable) e.preventDefault(); }, { passive: false });
  function soltar() {
    clearTimeout(espera); espera = 0; const a = arr; arr = null; if (!a || !a.vivo) return; finArr = Date.now(); a.n.classList.remove('hueco'); const r = a.n.getBoundingClientRect(), t = tel.getBoundingClientRect();
    a.f.style.transition = 'all .2s cubic-bezier(.2,.9,.3,1)'; a.f.style.transform = 'none'; a.f.style.left = r.left - t.left + 'px'; a.f.style.top = r.top - t.top + 'px'; setTimeout(() => a.f.remove(), 200);
    if (a.n.classList.contains('gadget')) guardar(); else if (window.Personal) Personal.guardarOrden([...document.querySelectorAll('#apps>.app')].sort((x, y) => (Number(x.style.order) || 0) - (Number(y.style.order) || 0)).map((x) => x.dataset.app));
  }
  window.addEventListener('pointerup', soltar); window.addEventListener('pointercancel', soltar);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && editando) { e.stopImmediatePropagation(); editar(false); } }, true);
  $('btn-editar-casa').addEventListener('click', () => editar(true));
  $('btn-juegos-inicio').addEventListener('click', () => Personal.juegosInicio());
  $('btn-editar-ajustes').addEventListener('click', () => { Nav.ir('casa'); setTimeout(() => { irPagina(1); editar(true); }, 450); });

  let min = -1; setInterval(() => { const m = new Date().getMinutes(); if (m !== min) { min = m; pintar('reloj'); } }, 1000);
  window.addEventListener('social-cambio', () => { if (!sesion()) for (const k of Object.keys(RUTAS)) delete datos[k]; pintar('mensajes'); pintar('recompensas'); traer(); });
  for (const q of ['trofeos-cambio', 'buzon-cambio']) window.addEventListener(q, () => { pintar('trofeos'); if (q === 'buzon-cambio') pintar('recompensas'); }); window.addEventListener('juego-cerrado', () => pintar('juego'));
  window.addEventListener('resize', () => { if (cuerpo.dataset.vista === 'casa' && !pr) pr = requestAnimationFrame(alDeslizar); });

  window.Widgets = {
    pintar, dato(id, d) { datos[id] = d; pintar(id === 'enApp' ? 'servidor' : id); }, editar, editando: () => editando,
    // Se espera a que termine la animación de volver para actualizar los widgets.
    alVolver() { if (!editando) setTimeout(() => { if (cuerpo.dataset.vista === 'casa') this.refrescar(); }, AX.reducido() ? 0 : 360); },
    refrescar() { if (editando) return; for (const i of ['mensajes', 'trofeos', 'juego', 'recompensas']) pintar(i); const viejo = AX.leer('wd.contactos', null); if (viejo && Date.now() - viejo.t > 60000) pedir('contactos', true); traer(); },
    alSalir() { editar(false); }, iniciar() { montar(); alDeslizar(); }
  };
})();
