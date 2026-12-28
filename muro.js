// Comunidad (0.31): el muro (publicaciones con texto y fotos) y los clanes con meta semanal.
// Todo lo que escriben las personas se pinta con textContent: nunca se interpreta como HTML.
(() => {
  'use strict';
  const { el, icono } = AX, $ = (id) => document.getElementById(id);
  const api = (r, c) => Social.api(r, c || {}), sesion = () => Social.sesion(), estado = () => Social.estado();
  const bot = (t, c, f, ic) => { const b = el('button', c); b.type = 'button'; if (ic) { b.append(icono(ic, 20)); b.classList.add('con-ico'); } if (t) b.append(el('span', '', t)); if (f) b.addEventListener('click', f); return b; };
  const panel = (t, s) => { const p = el('section', 'panel'); if (t) p.append(el('h3', '', t)); if (s) p.append(el('p', 'panel-sub', s)); return p; };
  const msg = (t, mal) => { const p = el('p', 'form-msg' + (mal ? ' mal' : ''), t); p.setAttribute('role', mal ? 'alert' : 'status'); return p; };
  const verif = (n, u, vs) => { AX.marcaRol(n, u); if ((vs || []).includes(u)) { const v = el('span', 'verif'); v.title = 'Nombre verificado en el juego'; v.append(icono('check', 13)); n.append(v); } return n; };
  const etiqueta = (c) => { const s = el('span', 'clan-tag', c.etiqueta); s.style.setProperty('--c', c.color || '#ffb347'); return s; };

  // ---------- Muro ----------
  const FILTROS = [['todo', 'Todos'], ['contactos', 'Contactos'], ['clan', 'Mi clan'], ['populares', 'Populares']];
  const VACIO = { todo: 'Todavía no hay publicaciones. ¡Escribe la primera!', contactos: 'Tus contactos aún no han publicado nada.', clan: 'Nadie de tu clan ha publicado. Si no tienes clan, únete a uno en la sección Clan.', populares: 'Aún no hay publicaciones populares este mes.' };
  let filtro = AX.leer('muroFiltro', 'todo'), posts = [], pag = 0, mas = false, pidiendo = false, vs = new Set(), error = '', turno = 0, vigia = null;
  if (!FILTROS.some((f) => f[0] === filtro)) filtro = 'todo';
  const grandes = new Map();
  const ojo = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { ojo.unobserve(e.target); enfocar(e.target); } }, { rootMargin: '200px' }) : null;
  async function enfocar(im) { const id = Number(im.dataset.id); try { let s = grandes.get(id); if (!s) { s = (await api('/galeria/ver', { id })).img; grandes.set(id, s); if (grandes.size > 40) grandes.delete(grandes.keys().next().value); } im.src = s; im.classList.add('nitida'); } catch { im.classList.add('nitida'); } }
  async function cargar(desdeCero) {
    if (pidiendo && !desdeCero) return; const v = ++turno; pidiendo = true; if (desdeCero) pag = 0;
    try { const d = await api('/galeria/lista', { muro: true, filtro, pagina: pag }); if (v !== turno) return; const ya = new Set(desdeCero ? [] : posts.map((p) => p.id)); posts = [...(desdeCero ? [] : posts), ...d.fotos.filter((f) => !ya.has(f.id))]; mas = d.hayMas; error = ''; for (const u of d.verificados) vs.add(u); } catch (e) { if (v !== turno) return; error = e.message; mas = false; }
    pidiendo = false; const l = $('muro-lista'); if (l) lista(l, desdeCero);
  }
  function lista(l, entera) {
    if (entera) l.replaceChildren(); l.querySelectorAll('.vacio,.form-msg,.muro-fin').forEach((n) => n.remove());
    const ya = new Set([...l.querySelectorAll('.post')].map((n) => Number(n.dataset.id))); for (const p of posts) if (!ya.has(p.id)) l.append(tarjeta(p));
    if (error) l.append(msg(error, true)); else if (!posts.length) l.append(el('p', 'vacio', pidiendo ? 'Cargando…' : VACIO[filtro]));
    if (mas) { const f = el('p', 'muro-fin vacio', 'Cargando más…'); l.append(f); if (vigia) vigia.disconnect(); if (ojo) { vigia = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting) && !pidiendo) { pag++; cargar(false); } }, { rootMargin: '600px' }); vigia.observe(f); } else f.replaceWith(bot('Ver más', 'btn-vidrio muro-fin', () => { pag++; cargar(false); })); }
  }
  function tarjeta(p, enHoja) {
    const c = el('article', 'post' + (p.mini ? '' : ' de-texto')); c.dataset.id = p.id;
    const cab = el('header', 'post-cab'), quien = bot('', 'post-autor', () => { if (enHoja) enHoja.cerrar(); Comunidad.verPerfil(p.usuario); }), tx = el('span', 'post-quien'), l1 = el('span', 'post-l1'); quien.setAttribute('aria-label', 'Ver el perfil de ' + p.usuario);
    l1.append(verif(el('b', '', p.usuario), p.usuario, [...vs])); if (p.clan) l1.append(etiqueta(p.clan)); tx.append(l1, el('time', '', AX.hace(p.t))); quien.append(AX.avatar(p.usuario), tx);
    const m = bot('', 'post-mas', () => opciones(p, c, enHoja)); m.append(icono('mas', 22)); m.setAttribute('aria-label', 'Más opciones'); cab.append(quien, m); c.append(cab);
    if (p.texto) c.append(AX.textoRico(el('p', 'post-texto'), p.texto));
    if (p.mini) {
      const k = el('div', 'post-foto'), im = el('img'); im.src = grandes.get(p.id) || p.mini; im.alt = p.titulo; im.dataset.id = p.id; if (grandes.has(p.id)) im.classList.add('nitida'); else if (ojo) ojo.observe(im); else enfocar(im);
      let t0 = 0; k.append(im); k.addEventListener('click', (e) => { const n = performance.now(); if (n - t0 < 320) { t0 = 0; clearTimeout(k._t); if (!p.vote) gusta(p, c, e); else latido(k); } else { t0 = n; k._t = setTimeout(() => ampliar(im), 330); } }); c.append(k);
    }
    const pie = el('footer', 'post-pie'), g = bot(String(p.votos), 'post-btn gusta' + (p.vote ? ' si' : ''), (e) => gusta(p, c, e), 'corazon'); g.setAttribute('aria-label', p.mia ? `${p.votos} me gusta` : p.vote ? 'Quitar me gusta' : 'Me gusta'); g.setAttribute('aria-pressed', String(p.vote));
    const k = bot(String(p.coment || 0), 'post-btn com', () => comentarios(p, c), 'comentar'); k.setAttribute('aria-label', `Comentarios: ${p.coment || 0}`); const s = bot('', 'post-btn', () => Social.compartir(`📌 Publicación de ${p.usuario}: «${(p.texto || p.titulo).slice(0, 90)}» #p${p.id}`), 'enviar'); s.setAttribute('aria-label', 'Enviar a un contacto o grupo'); pie.append(g, k, s); c.append(pie); return c;
  }
  function latido(k) { if (AX.reducido()) return; const h = el('span', 'post-latido'); h.append(icono('corazon', 96)); k.append(h); setTimeout(() => h.remove(), 800); }
  async function gusta(p, c, e) {
    if (p.mia) { AX.toast(p.votos === 1 ? '1 persona le dio me gusta' : `${p.votos} personas le dieron me gusta`); return; } if (!estado().verificada) { pedirVer(); return; }
    const b = c.querySelector('.gusta'), pon = () => { b.classList.toggle('si', p.vote); b.lastChild.textContent = String(p.votos); b.setAttribute('aria-pressed', String(p.vote)); }; if (b.disabled) return; b.disabled = true;
    p.vote = !p.vote; p.votos += p.vote ? 1 : -1; pon(); AX.vibrar(p.vote ? 14 : 6); if (p.vote) { const f = c.querySelector('.post-foto'); if (f) latido(f); if (window.FX && !AX.reducido()) { const r = b.getBoundingClientRect(); FX.chispas(r.left + 22, r.top + 20, { n: 12, fuerza: 150, vida: .6, tam: 5, colores: ['#ff6a5a', '#ff9ad5', '#fff'] }); } }
    try { const r = await api('/galeria/votar', { id: p.id }); p.votos = r.votos; p.vote = r.voto; } catch (er) { p.vote = !p.vote; p.votos += p.vote ? 1 : -1; AX.toast(er.message); } b.disabled = false; pon();
  }
  function pedirVer() { const h = AX.hoja('Verifica tu nombre', [el('p', 'panel-sub', 'Para publicar, dar me gusta y comentar hay que verificar tu nombre una sola vez: pide un código en tu cuenta y escribe /celular en el juego.'), bot('Verificar mi nombre', 'btn-madera', () => { h.cerrar(); Nav.ir('cuenta'); })]); }
  function ampliar(im) { const v = el('div', 'visor'), g = el('img'); g.src = im.src; g.alt = im.alt; v.append(g); let cw = null; const fin = () => { v.remove(); document.removeEventListener('keydown', t, true); if (cw) { const x = cw; cw = null; x.destroy(); } }, t = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fin(); } }; v.addEventListener('click', fin); document.addEventListener('keydown', t, true); $('telefono').append(v); if (window.Aero) cw = Aero.atras(fin); }
  function opciones(p, c, enHoja) {
    const ops = [bot('Ver perfil de ' + p.usuario, 'op-hoja', () => { h.cerrar(); if (enHoja) enHoja.cerrar(); Comunidad.verPerfil(p.usuario); }, 'cuenta')];
    if (p.mia) ops.push(bot('Borrar publicación', 'op-hoja peligro', async () => { h.cerrar(); if (!confirm('¿Borrar esta publicación? También se borran sus comentarios.')) return; try { await api('/galeria/borrar', { id: p.id }); posts = posts.filter((x) => x.id !== p.id); c.remove(); if (enHoja) enHoja.cerrar(); AX.toast('Publicación borrada'); } catch (e) { AX.toast(e.message); } }, 'basura'));
    else ops.push(bot('Reportar al equipo', 'op-hoja peligro', async () => { h.cerrar(); if (!confirm('¿Reportar esta publicación al equipo?')) return; try { await api('/galeria/reportar', { id: p.id }); AX.toast('Gracias. El equipo la revisará.'); } catch (e) { AX.toast(e.message); } }, 'aviso'));
    const h = AX.hoja('', ops);
  }
  async function comentarios(p, c) {
    const caja = el('div', 'coms'); caja.append(el('p', 'vacio', 'Cargando…')); const h = AX.hoja('Comentarios', [caja]);
    const pinta = (d) => {
      p.coment = d.comentarios.length; const k = c && c.querySelector('.com span'); if (k) k.textContent = String(p.coment); caja.replaceChildren();
      const fr = el('div', 'reacciones'); for (const [e, n] of Object.entries(d.reacciones)) { const b = el('button', 'chip reac', n ? `${e} ${n}` : e); b.type = 'button'; b.setAttribute('aria-pressed', String(d.mias.includes(e))); b.addEventListener('click', async () => { try { pinta(await api('/galeria/reaccionar', { foto: p.id, emoji: e })); } catch (er) { AX.toast(er.message); } }); fr.append(b); } caja.append(fr);
      const l = el('div', 'coms-lista'); if (!d.comentarios.length) l.append(el('p', 'vacio', 'Sin comentarios todavía. Escribe el primero.'));
      for (const x of d.comentarios) { const f = el('div', 'com-fila'), t = el('div', 'com-tx'), q = bot('', 'com-de', () => { h.cerrar(); Comunidad.verPerfil(x.usuario); }); q.append(verif(el('b', '', x.usuario), x.usuario, d.verificados)); const cb = el('div'); cb.append(q, el('time', '', AX.hace(x.t))); t.append(cb, AX.textoRico(el('p'), x.texto)); f.append(AX.avatar(x.usuario), t); if (x.mio || p.mia) { const b = bot('', 'com-x', async () => { try { pinta(await api('/galeria/comentario/borrar', { id: x.id })); } catch (er) { AX.toast(er.message); } }); b.append(icono('cerrar', 16)); b.setAttribute('aria-label', 'Borrar comentario'); f.append(b); } l.append(f); } caja.append(l);
      if (!estado().verificada) { caja.append(bot('Verifica tu nombre para comentar', 'btn-vidrio', () => { h.cerrar(); Nav.ir('cuenta'); })); return; }
      const fo = el('form', 'com-form'), i = el('input', 'campo'), b = el('button', 'btn-madera'); i.type = 'text'; i.maxLength = 200; i.placeholder = 'Escribe un comentario'; i.setAttribute('aria-label', 'Comentario'); i.enterKeyHint = 'send'; b.type = 'submit'; b.setAttribute('aria-label', 'Enviar'); b.append(icono('arriba', 22)); fo.append(i, b);
      fo.addEventListener('submit', async (e) => { e.preventDefault(); if (!i.value.trim()) return; b.disabled = true; try { pinta(await api('/galeria/comentar', { foto: p.id, texto: i.value })); caja.querySelector('.coms-lista').lastChild.scrollIntoView({ block: 'nearest' }); } catch (er) { AX.toast(er.message); b.disabled = false; } }); caja.append(fo);
    };
    try { pinta(await api('/galeria/extras', { foto: p.id })); } catch (e) { caja.replaceChildren(msg(e.message, true)); }
  }
  async function abrirPublicacion(id) {
    try { const d = await api('/galeria/lista', { muro: true, id }); if (!d.fotos.length) { AX.toast('Esa publicación ya no está.'); return; } for (const u of d.verificados) vs.add(u); const caja = el('div'), h = AX.hoja('', [caja]); caja.append(tarjeta(d.fotos[0], h)); } catch (e) { AX.toast(e.message); }
  }
  function publicar(conFoto) {
    if (!estado().verificada) { pedirVer(); return; }
    const t = el('textarea', 'campo'), cuenta = el('small', 'pub-cuenta', '280'), vista = el('div', 'pub-foto'), m = el('div'); t.rows = 4; t.maxLength = 280; t.placeholder = '¿Qué construiste, encontraste o ganaste hoy?'; t.setAttribute('aria-label', 'Texto de tu publicación'); let foto = null;
    const ok = bot('Publicar', 'btn-madera', async () => { ok.disabled = true; m.replaceChildren(); try { await api('/galeria/subir', { texto: t.value, ...(foto ? { img: foto.grande, mini: foto.mini } : {}) }); h.cerrar(); AX.vibrar(18); AX.toast('¡Publicado!'); filtro = 'todo'; AX.guardar('muroFiltro', filtro); Comunidad.repintar(); Social.refrescarYo(); } catch (e) { m.append(msg(e.message, true)); ver(); } });
    const ver = () => { ok.disabled = !foto && t.value.trim().length < 2; cuenta.textContent = String(280 - t.value.length); }; t.addEventListener('input', ver);
    const elegir = () => Comunidad.elegirFoto((f) => { foto = f; vista.replaceChildren(); const im = el('img'); im.src = f.grande; im.alt = 'Foto elegida'; const x = bot('', 'com-x', () => { foto = null; vista.replaceChildren(); ver(); }); x.append(icono('cerrar', 18)); x.setAttribute('aria-label', 'Quitar foto'); vista.append(im, x); ver(); });
    const fila = el('div', 'pub-fila'); fila.append(bot('Foto', 'btn-vidrio chico', elegir, 'camara'), cuenta);
    const h = AX.hoja('Nueva publicación', [t, vista, fila, el('p', 'nota', 'La verán todos los jugadores con cuenta. El equipo quita lo que no cumpla las reglas.'), m, ok]); ver(); if (conFoto) elegir(); else setTimeout(() => t.focus(), 80);
  }
  function pintarMuro(cont) {
    const yo = sesion().usuario, c = el('div', 'escribir panel'); const b = bot('', 'escribir-tx', () => publicar(false)); b.append(AX.avatar(yo), el('span', '', `¿Qué hay de nuevo, ${yo}?`)); const f = bot('', 'icono-btn', () => publicar(true)); f.append(icono('camara', 22)); f.setAttribute('aria-label', 'Publicar una foto'); c.append(b, f); cont.append(c);
    const ch = el('div', 'filtros'); ch.setAttribute('role', 'group'); ch.setAttribute('aria-label', 'Qué publicaciones ver'); for (const [id, n] of FILTROS) { const x = el('button', 'chip', n); x.type = 'button'; x.setAttribute('aria-pressed', String(id === filtro)); x.addEventListener('click', () => { filtro = id; AX.guardar('muroFiltro', id); AX.vibrar(5); posts = []; Comunidad.repintar(); }); ch.append(x); } cont.append(ch);
    const l = el('div', 'muro'); l.id = 'muro-lista'; cont.append(l); pidiendo = true; lista(l, true); cargar(true);
  }
  // Fotos y textos de una persona, para su perfil.
  async function deUsuario(u, cont) {
    let d; try { d = await api('/galeria/lista', { muro: true, usuario: u }); } catch { return; } if (!cont.isConnected || !d.fotos.length) return;
    const p = panel('Publicaciones'), g = el('div', 'rejilla-pub'); for (const x of d.fotos) { const b = bot('', x.mini ? '' : 'solo-texto', () => abrirPublicacion(x.id)); b.setAttribute('aria-label', x.titulo); if (x.mini) { const im = el('img'); im.src = x.mini; im.alt = ''; im.loading = 'lazy'; b.append(im); } else b.append(el('span', '', x.texto)); g.append(b); } p.append(g); cont.append(p);
  }
  async function actividad() {
    if (!sesion()) { Nav.ir('cuenta'); return; } let a; try { a = (await api('/avisos/lista')).avisos.filter((x) => x.tipo === 'comunidad'); } catch (e) { AX.toast(e.message); return; }
    const l = el('div'); if (!a.length) l.append(el('p', 'vacio', 'Aquí verás los me gusta, comentarios y avisos de tu clan de los últimos 3 días.'));
    for (const x of a) { const id = (/^(?:megusta|coment)-(\d+)/.exec(x.tag || '') || [])[1], f = el('button', 'persona'), t = el('span', 'persona-tx'); f.type = 'button'; t.append(el('strong', '', x.titulo), el('small', 'dos-lineas', x.texto)); f.append(id ? AX.avatar(x.titulo) : AX.emblema(x.titulo, '#b45cff'), t, el('time', 'chat-hora', AX.hace(x.t))); f.addEventListener('click', () => { h.cerrar(); if (id) abrirPublicacion(Number(id)); else { Comunidad.irTab(/^clan/.test(x.tag || '') ? 'clan' : 'eventos'); Comunidad.repintar(); } }); l.append(f); }
    AX.guardar('actividadVista', Date.now()); const h = AX.hoja('Actividad', [l]);
  }

  // ---------- Clan ----------
  const RAZONES = [['trofeos', 'Una meta semanal en equipo', 'Las misiones y trofeos de todos llenan una sola barra. Al llegar a 100, 300 y 600 puntos, cada quien cobra puntos para la tienda.'], ['mensajes', 'Un chat solo del clan', 'Se crea solo y aparece en Mensajes. Quien entra al clan entra al chat.'], ['bandera', 'Tu etiqueta junto a tu nombre', 'Se ve en el muro y en tu perfil, y tu clan compite en la tabla semanal.']];
  function razones(t) { const p = panel(t); for (const [ic, a, b] of RAZONES) { const f = el('div', 'razon'), x = el('span', 'razon-ic'), d = el('div'); x.append(icono(ic, 22)); d.append(el('b', '', a), el('p', '', b)); f.append(x, d); p.append(f); } return p; }
  async function pintarClan(cont) {
    cont.append(el('p', 'vacio', 'Cargando…')); let d; try { d = await api('/clan/estado'); } catch (e) { cont.replaceChildren(msg(e.message, true)); return; } if (!cont.isConnected) return; pinta(cont, d);
  }
  function pinta(cont, d) {
    cont.replaceChildren(); const act = async (ruta, cuerpo, ok) => { try { const r = await api(ruta, cuerpo); if (ok) AX.toast(ok); AX.vibrar(12); if (cont.isConnected) pinta(cont, r); Social.refrescarYo(); return r; } catch (e) { AX.toast(e.message); return null; } };
    if (d.mio) miClan(cont, d, act);
    else {
      if ((d.invitaciones || []).length) cont.append(invitaciones(d, act));
      cont.append(razones('¿Para qué sirve un clan?'));
      if (!d.verificada) cont.append(bot('Verifica tu nombre para entrar a un clan', 'btn-madera', () => Nav.ir('cuenta')));
      else { const p = el('div', 'par-botones'); p.append(bot('Crear mi clan', 'btn-madera', () => crear(act), 'bandera')); cont.append(p); }
    }
    const q = panel(d.mio ? 'Tabla de clanes' : 'Elige un clan', d.mio ? 'Puntos de esta semana. Se reinicia cada lunes.' : 'Los abiertos te aceptan al instante. En los demás, el líder decide.'); if (!d.ranking.length) q.append(el('p', 'vacio', 'Todavía no hay clanes. ¡Crea el primero!'));
    d.ranking.forEach((c, i) => {
      const f = el('div', 'clan-item' + (d.mio && d.mio.id === c.id ? ' yo' : '')), t = el('div', 'clan-tx'), n = el('b', '', c.nombre); n.append(etiqueta(c)); t.append(n); if (c.descripcion) t.append(el('p', '', c.descripcion)); t.append(el('small', '', `${c.miembros} de ${d.max} personas, ${AX.formato(c.semana)} puntos esta semana`));
      const e = AX.emblema(c.nombre, c.color); if (d.mio) f.append(el('span', 'clan-pos', String(i + 1))); f.append(e, t);
      if (!d.mio && d.verificada) f.append(c.lleno ? el('small', 'pill-mini', 'Lleno') : c.pedida ? bot('Cancelar', 'btn-vidrio chico', () => act('/clan/unirse', { id: c.id, cancelar: true }, 'Solicitud cancelada')) : bot(c.abierto ? 'Entrar' : 'Pedir entrar', 'btn-madera chico', () => act('/clan/unirse', { id: c.id }, c.abierto ? `¡Bienvenido a ${c.nombre}!` : 'Solicitud enviada al líder'))); q.append(f);
    }); cont.append(q);
  }
  // Invitaciones que me mandaron: van primero, porque esperan una respuesta.
  function invitaciones(d, act) {
    const p = panel(d.invitaciones.length > 1 ? 'Te invitaron a estos clanes' : 'Te invitaron a un clan'); p.classList.add('clan-invit');
    for (const c of d.invitaciones) {
      const f = el('div', 'clan-item'), t = el('div', 'clan-tx'), n = el('b', '', c.nombre), a = el('div', 'par-botones'); n.append(etiqueta(c)); t.append(n); if (c.descripcion) t.append(el('p', '', c.descripcion)); t.append(el('small', '', `Te invita ${c.de}. Son ${c.miembros} de ${d.max} personas.`)); f.append(AX.emblema(c.nombre, c.color), t);
      a.append(c.lleno ? el('small', 'pill-mini', 'Está lleno') : d.verificada ? bot('Aceptar', 'btn-madera chico', async () => { if (await act('/clan/invitacion', { id: c.id, aceptar: true }, `¡Bienvenido a ${c.nombre}!`) && AX.confeti) AX.confeti(); }) : bot('Verificar mi nombre', 'btn-madera chico', () => Nav.ir('cuenta')), bot('Rechazar', 'btn-vidrio chico', () => act('/clan/invitacion', { id: c.id, aceptar: false }, 'Invitación rechazada'))); p.append(f, a);
    }
    if (!d.verificada) p.append(el('p', 'nota', 'Para entrar a un clan necesitas verificar tu nombre de Minecraft una sola vez.')); return p;
  }
  // Invitar: tus contactos a la mano y un buscador para cualquier otro jugador.
  async function invitar(d, act) {
    let m = d.mio, amigos = []; try { amigos = (await api('/contactos')).amigos.map((x) => x.usuario); } catch { /* queda el buscador */ }
    const f = el('form', 'campo-fila'), q = el('input', 'campo'), l = el('div', 'invitar-lista'), aviso = el('p', 'panel-sub'); let hallados = null; f.noValidate = true; q.type = 'search'; q.maxLength = 16; q.placeholder = 'Nombre del jugador'; q.autocomplete = 'off'; q.autocapitalize = 'off'; q.spellcheck = false; q.enterKeyHint = 'search'; q.setAttribute('aria-label', 'Buscar jugador'); const b = el('button', 'btn-vidrio chico', 'Buscar'); b.type = 'submit'; f.append(q, b);
    const es = (a, u) => a.toLowerCase() === u.toLowerCase();
    function fila(u) {
      const x = el('div', 'persona'), dentro = m.miembros.some((k) => es(k.usuario, u)), ya = (m.invitadas || []).some((k) => es(k.usuario, u)); x.append(AX.avatar(u), el('span', 'persona-tx', u));
      if (dentro) x.append(el('small', 'pill-mini', 'Ya es del clan')); else { const k = bot(ya ? 'Cancelar' : 'Invitar', (ya ? 'btn-vidrio' : 'btn-madera') + ' chico', async () => { k.disabled = true; const r = await act('/clan/invitar', { usuario: u, cancelar: ya }, ya ? 'Invitación cancelada' : ''); k.disabled = false; if (r) { if (!ya) AX.toast(r.entro ? `${u} ya había pedido entrar. ¡Ya es del clan!` : `Invitación enviada a ${u}`); m = r.mio; pintarLista(); } }); x.append(k); } return x;
    }
    function pintarLista() {
      const libres = d.max - m.miembros.length; aviso.textContent = libres > 0 ? `Quedan ${libres} lugares. La invitación dura 14 días.` : 'Tu clan está lleno.'; l.replaceChildren();
      if (hallados) { l.append(el('p', 'panel-sub', 'Resultados')); if (!hallados.length) l.append(el('p', 'vacio', 'No hay jugadores con ese nombre en la app. Pídele que cree su cuenta.')); for (const u of hallados) l.append(fila(u)); return; }
      l.append(el('p', 'panel-sub', 'Tus contactos')); if (!amigos.length) l.append(el('p', 'vacio', 'Todavía no tienes contactos. Busca a la persona por su nombre de Minecraft.')); for (const u of amigos) l.append(fila(u));
    }
    q.addEventListener('input', () => { if (!q.value.trim() && hallados) { hallados = null; pintarLista(); } });
    f.addEventListener('submit', async (e) => { e.preventDefault(); const x = q.value.replace(/[^A-Za-z0-9_]/g, ''); if (x.length < 2) { AX.toast('Escribe al menos 2 letras.'); return; } b.disabled = true; try { hallados = (await api('/usuarios/buscar', { q: x })).usuarios; pintarLista(); } catch (er) { AX.toast(er.message); } b.disabled = false; });
    pintarLista(); AX.hoja('Invitar al clan', [aviso, f, l]);
  }
  function miClan(cont, d, act) {
    const m = d.mio, p = el('section', 'panel clan-hero'), cab = el('div', 'clan-cab'), t = el('div'), n = el('h3', '', m.nombre); p.style.setProperty('--c', m.color); n.append(etiqueta(m)); t.append(n, el('p', '', m.descripcion || (m.rol === 'dueno' ? 'Escribe una presentación en Ajustes.' : 'Tu clan en AntraxCraft.')), el('small', '', `Puesto ${m.puesto} de ${d.total} esta semana`)); cab.append(AX.emblema(m.nombre, m.color), t); p.append(cab);
    const b = el('div', 'par-botones'), lider = m.rol === 'dueno'; if (lider) { const v = bot('Invitar al clan', 'btn-madera', () => invitar(d, act), 'personamas'); v.classList.add('clan-invitar'); p.append(v); } b.append(bot('Abrir el chat', (lider ? 'btn-vidrio' : 'btn-madera') + ' chico', () => Social.abrirGrupo({ id: m.grupo, nombre: m.nombre }), 'mensajes'), bot(m.rol === 'dueno' ? 'Ajustes' : 'Opciones', 'btn-vidrio chico', () => ajustes(m, act), 'ajustes')); p.append(b); cont.append(p);
    if (m.solicitudes.length) { const s = panel('Quieren entrar'); for (const u of m.solicitudes) { const f = el('div', 'persona'), a = el('span', 'acciones-fila'); a.append(bot('Aceptar', 'btn-madera chico', () => act('/clan/responder', { usuario: u, aceptar: true }, `${u} ya es del clan`)), bot('Rechazar', 'btn-vidrio chico', () => act('/clan/responder', { usuario: u, aceptar: false }))); const av = AX.avatar(u); av.addEventListener('click', () => Comunidad.verPerfil(u)); f.append(av, el('span', 'persona-tx', u), a); s.append(f); } cont.append(s); }
    if ((m.invitadas || []).length) { const s = panel('Invitaciones enviadas', 'Falta que respondan.'); for (const x of m.invitadas) { const f = el('div', 'persona fila-corta'), t = el('span', 'persona-tx'), av = AX.avatar(x.usuario); av.addEventListener('click', () => Comunidad.verPerfil(x.usuario)); t.append(el('strong', '', x.usuario), el('small', '', AX.hace(x.t))); f.append(av, t, bot('Cancelar', 'btn-vidrio chico', () => act('/clan/invitar', { usuario: x.usuario, cancelar: true }, 'Invitación cancelada'))); s.append(f); } cont.append(s); }
    const g = panel('Meta de la semana', `Entre todos llevan ${m.semana} puntos. Se reinicia en ${resta(d.termina)}.`), tope = m.metas[m.metas.length - 1].meta, bar = el('div', 'meta-barra'), r = el('i'); r.style.width = Math.min(100, m.semana / tope * 100) + '%'; bar.append(r); for (const x of m.metas) { const k = el('span', x.lista ? 'si' : '', String(x.meta)); k.style.left = x.meta / tope * 100 + '%'; bar.append(k); } g.append(bar);
    m.metas.forEach((x, i) => { const f = el('div', 'meta-fila' + (x.lista ? ' lista' : '')), tx = el('span'); tx.append(el('b', '', `${x.meta} puntos`), el('small', '', `Premio: ${x.premio} puntos para cada quien`)); f.append(tx); if (x.cobrada) f.append(icono('check', 22)); else if (x.lista) { const c = bot('Cobrar', 'btn-madera chico', async () => { const z = await act('/clan/meta', { nivel: i }); if (z && z.puntos) { AX.toast(`+${z.puntos} puntos para la tienda`); if (AX.confeti) AX.confeti(); } }); f.append(c); } else f.append(el('small', '', `Faltan ${x.meta - m.semana}`)); g.append(f); });
    g.append(el('p', 'nota', m.aporte >= m.aporteMinimo ? `Tú aportaste ${m.aporte} puntos.` : `Tú aportaste ${m.aporte}. Llega a ${m.aporteMinimo} para poder cobrar: una misión basta.`), bot('Ir a mis misiones', 'btn-vidrio', () => Nav.ir('misiones'), 'mision')); cont.append(g);
    const l = panel(`Miembros (${m.miembros.length} de ${d.max})`, 'Lo que aportó cada quien esta semana.'), max = Math.max(1, ...m.miembros.map((x) => x.semana));
    for (const x of m.miembros) { const f = el('button', 'persona aporte'), tx = el('span', 'persona-tx'), nm = verif(el('strong', '', x.usuario), x.usuario, d.verificados), br = el('span', 'aporte-b'), z = el('i'); f.type = 'button'; if (x.rol === 'dueno') nm.append(el('span', 'pill-mini', 'Líder')); z.style.width = x.semana / max * 100 + '%'; br.append(z); tx.append(nm, br); f.append(AX.avatar(x.usuario), tx, el('b', 'aporte-n', String(x.semana)));
      f.addEventListener('click', () => { const yo = x.usuario.toLowerCase() === sesion().usuario.toLowerCase(); if (yo || m.rol !== 'dueno') { Comunidad.verPerfil(x.usuario); return; } const o = AX.hoja(x.usuario, [bot('Ver perfil', 'op-hoja', () => { o.cerrar(); Comunidad.verPerfil(x.usuario); }, 'cuenta'), bot('Nombrar líder', 'op-hoja', () => { o.cerrar(); if (confirm(`${x.usuario} será el nuevo líder y tú pasarás a ser miembro. ¿Seguro?`)) act('/clan/ceder', { usuario: x.usuario }, `${x.usuario} es el nuevo líder`); }, 'staff'), bot('Expulsar del clan', 'op-hoja peligro', () => { o.cerrar(); if (confirm(`¿Expulsar a ${x.usuario} del clan?`)) act('/clan/expulsar', { usuario: x.usuario }, 'Expulsado'); }, 'salir')]); }); l.append(f); }
    cont.append(l);
  }
  const resta = (t) => { const ms = Math.max(0, t - Date.now()), d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5); return d ? `${d} d ${h} h` : h ? `${h} h` : 'menos de una hora'; };
  function campos(m) {
    const de = el('textarea', 'campo'), col = Social.paleta(m && m.color), sw = el('button', 'interruptor'), fila = el('div', 'ajuste'), tx = el('span'); de.rows = 2; de.maxLength = 120; de.placeholder = 'Presentación: qué hacen y a quién buscan'; de.setAttribute('aria-label', 'Presentación del clan'); de.value = m ? m.descripcion : '';
    sw.type = 'button'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(m ? m.abierto : true)); sw.setAttribute('aria-label', 'Cualquiera puede entrar'); sw.addEventListener('click', () => { sw.setAttribute('aria-checked', String(sw.getAttribute('aria-checked') !== 'true')); AX.vibrar(8); }); tx.append(el('strong', '', 'Cualquiera puede entrar'), el('small', '', 'Si lo apagas, tú aceptas cada solicitud.')); fila.append(tx, sw);
    return { nodos: [de, col, fila], valor: () => ({ descripcion: de.value, color: col.valor, abierto: sw.getAttribute('aria-checked') === 'true' }) };
  }
  function crear(act) {
    const n = el('input', 'campo'), e = el('input', 'campo'), c = campos(null); n.type = e.type = 'text'; n.maxLength = 16; n.placeholder = 'Nombre (3 a 16 letras)'; n.setAttribute('aria-label', 'Nombre del clan'); e.maxLength = 4; e.placeholder = 'Etiqueta: 2 a 4 letras, por ejemplo TAB'; e.setAttribute('aria-label', 'Etiqueta del clan'); e.autocapitalize = 'characters';
    const h = AX.hoja('Crear clan', [n, e, ...c.nodos, bot('Crear clan', 'btn-madera', async () => { const r = await act('/clan/crear', { nombre: n.value, etiqueta: e.value, ...c.valor() }, '¡Clan creado! Ahora invita a tus amigos.'); if (r) { h.cerrar(); setTimeout(() => invitar(r, act), 380); } })]);
  }
  function ajustes(m, act) {
    const l = []; if (m.rol === 'dueno') { const c = campos(m); l.push(...c.nodos, bot('Guardar cambios', 'btn-madera', async () => { if (await act('/clan/editar', c.valor(), 'Clan actualizado')) h.cerrar(); })); }
    l.push(bot('Ver para qué sirve el clan', 'op-hoja', () => { h.cerrar(); AX.hoja('', [razones('¿Para qué sirve un clan?')]); }, 'aviso'), bot('Salir del clan', 'op-hoja peligro', async () => { if (confirm(m.rol === 'dueno' && m.miembros.length > 1 ? 'Otro miembro quedará como líder. ¿Salir del clan?' : '¿Salir del clan?') && await act('/clan/salir', {}, 'Saliste del clan')) h.cerrar(); }, 'salir'));
    if (m.rol === 'dueno') l.push(bot('Disolver el clan', 'op-hoja peligro', async () => { if (confirm('Se borran el clan y su chat para todos. No se puede deshacer. ¿Seguro?') && await act('/clan/disolver', {}, 'Clan disuelto')) h.cerrar(); }, 'basura'));
    const h = AX.hoja(m.rol === 'dueno' ? 'Ajustes del clan' : m.nombre, l);
  }
  window.Muro = { pintarMuro, pintarClan, publicar, abrirPublicacion, deUsuario, actividad };
})();
