// Comunidad: ranking, perfil de jugador, galería de fotos, encuestas y sorteos.
// Todo lo que escriben las personas (nombres, frases, títulos) se pinta con textContent: nunca se interpreta como HTML.
(() => {
  'use strict';
  const C = window.ANTRAX, { el, icono } = AX;
  const $ = (id) => document.getElementById(id);
  const api = (ruta, cuerpo) => window.Social.api(ruta, cuerpo || {});
  const sesion = () => (window.Social ? Social.sesion() : null);
  const estado = () => (window.Social ? Social.estado() : { verificada: false });

  // ---------- Piezas comunes ----------
  function panel(titulo, sub) { const p = el('section', 'panel'); if (titulo) p.append(el('h3', '', titulo)); if (sub) p.append(el('p', 'panel-sub', sub)); return p; }
  function boton(texto, clase, accion) { const b = el('button', clase, texto); b.type = 'button'; if (accion) b.addEventListener('click', accion); return b; }
  function pedirSesion(texto) {
    const p = panel('Inicia sesión', texto);
    p.append(boton('Iniciar sesión o crear cuenta', 'btn-madera', () => Nav.ir('cuenta')));
    return p;
  }
  function pedirVerificar(texto) {
    const p = panel('Verifica tu nombre', texto || 'Para publicar, votar o participar necesitas que tu nombre esté verificado. Se hace una sola vez, con /celular en el juego.');
    p.append(boton('Ir a Perfil', 'btn-vidrio chico', () => Nav.ir('cuenta')));
    return p;
  }
  function marcaVerificado() {
    const v = el('span', 'verif'); v.title = 'Nombre verificado en el juego'; v.setAttribute('aria-label', 'Nombre verificado'); v.append(icono('check', 13)); return v;
  }
  function nombreConMarca(usuario, verificados) {
    const n = AX.marcaRol(el('strong', '', usuario), usuario);
    if ((verificados || []).includes(usuario)) n.append(marcaVerificado());
    return n;
  }
  function modal(titulo, hijos) {
    document.querySelectorAll('.com-modal').forEach((m) => m.remove());
    const velo = el('div', 'modal-velo com-modal'), caja = el('div', 'modal bloque com-caja');
    caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); if (titulo) caja.setAttribute('aria-label', titulo);
    caja.append(...hijos); velo.append(caja);
    const cerrar = () => { velo.remove(); document.removeEventListener('keydown', tecla); };
    const tecla = (e) => { if (e.key === 'Escape') cerrar(); };
    velo.addEventListener('click', (e) => { if (e.target === velo) cerrar(); });
    document.addEventListener('keydown', tecla);
    document.body.append(velo);
    return { cerrar, caja };
  }
  const mensaje = (t, mal) => { const p = el('p', 'form-msg' + (mal ? ' mal' : ''), t); p.setAttribute('role', mal ? 'alert' : 'status'); return p; };
  const mesAnio = (t) => new Date(t).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  function fechaCorta(t) { return new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) + ', ' + new Date(t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }); }
  function nombreJuego(id) { const j = window.Juegos && Juegos.lista.find((x) => x.id === id); return j ? j.nombre : id; }
  function iconoJuego(id) { const j = window.Juegos && Juegos.lista.find((x) => x.id === id); return j ? j.icono() : null; }

  // ---------- Ranking ----------
  const TIPOS = [
    ['puntos_semana', 'Semana', 'pts'], ['puntos', 'Puntos', 'pts'], ['trofeos', 'Trofeos', 'trofeos'], ['racha', 'Racha', 'días'],
    ['mina', 'Mina', 'bloques'], ['memoria', 'Memoria', 'niveles'], ['atrapa', 'Atrapagemas', 'pts'], ['candy', 'Gemas', 'niveles'],
    ['trivia', 'Trivia', 'pts'], ['ninja', 'Filo', 'pts'], ['defensa', 'Defensa', 'oleadas'], ['corredor', 'Carrera', 'm'], ['forja', 'Forja', 'lingotes'], ['pesca', 'Pesca', 'especies']
  ];
  const TEXTO_TIPO = {
    puntos_semana: 'Puntos ganados desde el lunes. Se reinician cada semana.',
    puntos: 'Todos tus trofeos suman puntos: más difíciles, más puntos.',
    trofeos: 'Cuántos trofeos llevas cumplidos.',
    racha: 'La racha diaria más larga que has logrado.'
  };
  let rankTipo = AX.leer('rankingTipo', 'puntos_semana'); if (!TIPOS.some((t) => t[0] === rankTipo)) rankTipo = 'puntos_semana';
  let rankDatos = null, rankCargando = false;

  async function cargarRanking() {
    if (!sesion() || rankCargando) { pintarRanking(); return; }
    rankCargando = true;
    try { rankDatos = await api('/ranking/ver', { tipo: rankTipo }); } catch (e) { rankDatos = { error: e.message }; }
    rankCargando = false; pintarRanking();
  }
  function pintarRanking() {
    const cont = $('ranking-contenido'); if (!cont) return;
    cont.replaceChildren();
    if (!sesion()) { cont.append(pedirSesion('Necesitas una cuenta para ver el ranking y aparecer en él.')); return; }
    const chips = el('div', 'filtros'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Categoría del ranking');
    for (const [id, nombre] of TIPOS) {
      const b = boton(nombre, 'chip', () => { AX.vibrar(5); rankTipo = id; AX.guardar('rankingTipo', id); rankDatos = null; pintarRanking(); cargarRanking(); });
      b.setAttribute('aria-pressed', String(id === rankTipo)); chips.append(b);
    }
    cont.append(chips);
    const info = TIPOS.find((t) => t[0] === rankTipo);
    const p = panel(info[0] === 'puntos_semana' ? 'Esta semana' : info[1], TEXTO_TIPO[rankTipo] || `Mejor marca en ${nombreJuego(rankTipo)}.`);
    cont.append(p);
    if (!rankDatos) { p.append(el('p', 'vacio', 'Cargando…')); return; }
    if (rankDatos.error) { p.append(mensaje(rankDatos.error, true)); return; }
    const d = rankDatos, mia = d.mia || {};
    const resumen = el('p', 'rank-mia');
    if (mia.oculto) resumen.textContent = 'Estás oculto del ranking. Puedes cambiarlo en tu tarjeta de jugador.';
    else if (mia.pos) resumen.textContent = `Tu posición: #${mia.pos} de ${d.total}, con ${AX.formato(mia.valor)} ${info[2]}.`;
    else resumen.textContent = d.total ? 'Todavía no apareces en esta tabla. ¡Juega para entrar!' : '';
    if (resumen.textContent) p.append(resumen);
    if (!d.top.length) { p.append(el('p', 'vacio', 'Todavía nadie en esta tabla. ¡Sé el primero!')); return; }
    const lista = el('ol', 'rank-lista');
    const yo = sesion().usuario.toLowerCase();
    if (d.top.length > 2) {
      const po = el('div', 'podio-grande');
      for (const i of [1, 0, 2]) { const x = d.top[i], b = el('button', 'pg p' + (i + 1)); b.type = 'button'; b.setAttribute('aria-label', `Puesto ${i + 1}: ${x.usuario}. Ver perfil`); b.append(AX.avatar(x.usuario), el('b', '', x.usuario), el('small', '', `${AX.formato(x.valor)} ${info[2]}`), el('i', '', String(i + 1))); b.addEventListener('click', () => { AX.vibrar(6); verPerfil(x.usuario); }); po.append(b); }
      p.append(po);
    }
    for (const x of d.top.length > 2 ? d.top.slice(3) : d.top) {
      const li = el('li', 'rank-fila' + (x.usuario.toLowerCase() === yo ? ' yo' : '') + (x.pos <= 3 ? ' podio p' + x.pos : ''));
      const f = el('button', 'rank-btn'); f.type = 'button'; f.setAttribute('aria-label', `Puesto ${x.pos}: ${x.usuario}, ${x.valor} ${info[2]}. Ver perfil`);
      f.append(el('span', 'rank-pos', String(x.pos)), AX.avatar(x.usuario));
      const tx = el('span', 'persona-tx'); tx.append(nombreConMarca(x.usuario, d.verificados)); f.append(tx, el('span', 'rank-val', `${AX.formato(x.valor)} ${info[2]}`));
      f.addEventListener('click', () => { AX.vibrar(6); verPerfil(x.usuario); });
      li.append(f); lista.append(li);
    }
    p.append(lista);
    p.append(el('p', 'nota', 'La tabla se actualiza cada minuto. Los puntos de tus minijuegos se envían cuando tienes la sesión iniciada.'));
  }

  // ---------- Perfil de jugador ----------
  let perfilUsuario = '', perfilDatos = null, perfilError = '';
  function verPerfil(usuario) { perfilUsuario = usuario; perfilDatos = null; perfilError = ''; Nav.ir('perfil'); }
  async function cargarPerfil() {
    const cont = $('perfil-contenido'); if (!cont) return;
    if (!sesion()) { cont.replaceChildren(pedirSesion('Inicia sesión para ver perfiles de jugadores.')); return; }
    const objetivo = perfilUsuario || sesion().usuario;
    try { perfilDatos = await api('/perfil/ver', { usuario: objetivo }); perfilError = ''; } catch (e) { perfilDatos = null; perfilError = e.message; }
    pintarPerfil();
  }
  function fila(etq, valor) { const f = el('div', 'dato'); f.append(el('b', '', valor), el('small', '', etq)); return f; }
  function pintarPerfil() {
    const cont = $('perfil-contenido'); if (!cont) return;
    cont.replaceChildren();
    if (!sesion()) { cont.append(pedirSesion('Inicia sesión para ver perfiles de jugadores.')); return; }
    if (perfilError) { cont.append(panel('No se pudo abrir', perfilError)); return; }
    const d = perfilDatos; if (!d) { cont.append(el('p', 'vacio', 'Cargando…')); return; }
    const esYo = d.amistad === 'yo';
    const p = panel(); p.classList.add('perfil-tarjeta'); const fav = d.favorito && FX.TONO[d.favorito] ? d.favorito : 'mina'; p.style.setProperty('--portada', `url("${FX.portada(fav)}")`); p.append(el('span', 'perfil-banda')); FX.inclinar(p, 7);
    const cab = el('div', 'perfil-cab'); const av = AX.avatar(d.usuario); av.classList.add('grande'); if (av.classList.contains('con-foto')) { av.tabIndex = 0; av.setAttribute('role', 'button'); av.setAttribute('aria-label', 'Ver la foto de ' + d.usuario); av.addEventListener('click', () => { const im = el('img', 'foto-grande'); im.src = av.querySelector('img').src; im.alt = 'Foto de ' + d.usuario; const cerrar = boton('Cerrar', 'btn-vidrio chico', () => m.cerrar()); const m = modal('Foto de perfil', [im, cerrar]); }); } if (!esYo) av.classList.add(d.enLinea ? 'en-linea' : 'fuera');
    const t = el('div'); const h = el('h3', '', d.usuario); if (d.verificada) h.append(marcaVerificado());
    t.append(h, el('p', 'panel-sub', `En AntraxCraft desde ${mesAnio(d.desde)}`)); cab.append(av, t); p.append(cab);
    if (window.Extras) Extras.adornosPerfil(d, p, cab);
    if (d.privado) { p.append(el('p', 'nota', 'Este jugador mantiene su perfil privado.')); cont.append(p); acciones(cont, d); return; }
    if (d.bio) p.append(el('p', 'perfil-bio', d.bio));
    if (d.favorito) { const fv = el('p', 'perfil-fav'); const ic = iconoJuego(d.favorito); if (ic) { const s = el('span', 'fav-ic'); s.append(ic); fv.append(s); } fv.append(document.createTextNode(`Juego favorito: ${nombreJuego(d.favorito)}`)); p.append(fv); }
    const g = el('div', 'datos');
    g.append(fila('Puntos', AX.formato(d.puntos)), fila('Trofeos', `${d.trofeos}/${d.trofeosTotal}`), fila('Posición', d.posicion ? '#' + d.posicion : '–'),
      fila('Racha actual', `${d.racha} d`), fila('Mejor racha', `${d.mejorRacha} d`), fila('Fotos', String(d.fotos)));
    p.append(g);
    const ids = Object.keys(d.juegos || {});
    if (ids.length) {
      const l = el('div', 'perfil-juegos'); l.append(el('h4', 'subtit', 'Mejores marcas'));
      const g2 = el('div', 'marcas'); for (const id of ids) { const f = el('div', 'marca-j'); const im = el('img'); im.src = FX.portada(id); im.alt = ''; f.append(im, el('span', '', nombreJuego(id).replace(/ de Antrax$| de la Taberna$/, '')), el('b', '', AX.formato(d.juegos[id]))); g2.append(f); } l.append(g2);
      p.append(l);
    }
    cont.append(p);
    acciones(cont, d);
  }
  function acciones(cont, d) {
    if (d.amistad === 'yo') { cont.append(editorPerfil(d)); return; }
    const p = panel(); const msg = el('div');
    if (d.amistad === 'amigos') { p.append(boton('Enviar mensaje', 'btn-madera', () => { if (Social.abrirChat) Social.abrirChat(d.usuario); })); if (window.Extras) p.append(Extras.botonDuelo(d)); }
    else if (d.amistad === 'pendiente') p.append(el('p', 'nota', 'Ya hay una solicitud de contacto pendiente.'));
    else {
      const b = boton('Agregar a contactos', 'btn-madera', async () => {
        b.disabled = true; msg.replaceChildren();
        try { const r = await api('/contactos/solicitar', { usuario: d.usuario }); msg.append(mensaje(r.estado === 'amigos' ? 'Ahora son contactos.' : 'Solicitud enviada.')); cargarPerfil(); }
        catch (e) { msg.append(mensaje(e.message, true)); b.disabled = false; }
      });
      p.append(b);
    }
    p.append(msg); cont.append(p);
  }
  // ----- Foto de perfil -----
  function recortarCuadrado(imagen, lado, calidad, maxCaracteres) {
    const m = Math.min(imagen.naturalWidth, imagen.naturalHeight), sx = (imagen.naturalWidth - m) / 2, sy = (imagen.naturalHeight - m) / 2;
    let q = calidad, L = lado;
    for (let i = 0; i < 8; i++) {
      const cv = el('canvas'); cv.width = L; cv.height = L; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, L, L); g.drawImage(imagen, sx, sy, m, m, 0, 0, L, L);
      const d = cv.toDataURL('image/jpeg', q);
      if (d.length <= maxCaracteres) return d;
      if (q > 0.5) q -= 0.1; else L = Math.round(L * 0.85);
    }
    return null;
  }
  function selectorFoto() {
    const caja = el('div', 'foto-perfil'); const yo = Social.sesion().usuario;
    const vista = el('div', 'foto-vista'); const msg = el('div', 'foto-msg');
    const pintar = () => { vista.replaceChildren(); const av = AX.avatar(yo); av.classList.add('enorme'); vista.append(av); };
    pintar();
    const tx = el('div', 'foto-tx'); tx.append(el('strong', '', 'Foto de perfil'), el('small', '', 'La verán tú y quienes te tengan como contacto.'));
    const fila = el('div', 'foto-botones');
    const elegir = boton('Elegir foto', 'btn-vidrio chico', () => {
      const arch = el('input'); arch.type = 'file'; arch.accept = 'image/*';
      arch.addEventListener('change', () => {
        const a = arch.files && arch.files[0]; if (!a || !/^image\//.test(a.type)) return;
        const url = URL.createObjectURL(a), im = new Image();
        im.onload = async () => {
          URL.revokeObjectURL(url);
          const d = recortarCuadrado(im, 144, 0.82, 15500);
          if (!d) { AX.toast('No se pudo preparar esa imagen. Prueba con otra.'); return; }
          elegir.disabled = true;
          try { const r = await api('/foto/subir', { img: d }); const c = AX.leer('fotos', {}) || {}; c[yo.toLowerCase()] = { img: d, t: r.t }; AX.guardar('fotos', c); pintar(); AX.toast('Foto actualizada'); quitar.hidden = false; }
          catch (e) { AX.toast(e.message); }
          elegir.disabled = false;
        };
        im.onerror = () => { URL.revokeObjectURL(url); AX.toast('No se pudo abrir esa imagen.'); };
        im.src = url;
      });
      arch.click();
    });
    const quitar = boton('Quitar', 'btn-vidrio chico', async () => {
      try { await api('/foto/subir', { img: '' }); const c = AX.leer('fotos', {}) || {}; delete c[yo.toLowerCase()]; AX.guardar('fotos', c); pintar(); quitar.hidden = true; AX.toast('Foto quitada'); } catch (e) { AX.toast(e.message); }
    });
    quitar.hidden = !((AX.leer('fotos', {}) || {})[yo.toLowerCase()]);
    fila.append(elegir, quitar); tx.append(fila); caja.append(vista, tx, msg);
    return caja;
  }
  function editorPerfil(d) {
    const p = panel('Tu tarjeta de jugador', 'Tus contactos y el ranking verán esta información.');
    const f = el('form', 'form-perfil'); f.noValidate = true;
    f.append(selectorFoto());
    const l1 = el('label', 'campo-et'); l1.append(el('span', '', 'Frase (hasta 80 letras)'));
    const bio = el('input', 'campo'); bio.type = 'text'; bio.maxLength = 80; bio.value = d.bio || ''; bio.placeholder = 'Por ejemplo: Minero de corazón'; l1.append(bio);
    const l2 = el('label', 'campo-et'); l2.append(el('span', '', 'Juego favorito'));
    const sel = el('select', 'campo'); sel.append(new Option('Ninguno', ''));
    for (const j of Juegos.lista) sel.append(new Option(j.nombre, j.id)); sel.value = d.favorito || ''; l2.append(sel);
    const oc = el('div', 'ajuste'); const tx = el('span'); tx.append(el('strong', '', 'Ocultarme del ranking'), el('small', '', 'Tu perfil se vuelve privado y no apareces en las tablas.'));
    const sw = el('button', 'interruptor'); sw.type = 'button'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(!!d.oculto)); sw.setAttribute('aria-label', 'Ocultarme del ranking');
    sw.addEventListener('click', () => { sw.setAttribute('aria-checked', String(sw.getAttribute('aria-checked') !== 'true')); AX.vibrar(8); }); oc.append(tx, sw);
    const est = window.Extras ? Extras.campoEstado(d) : null;
    const msg = el('div'); const b = el('button', 'btn-madera', 'Guardar tarjeta'); b.type = 'submit';
    f.append(l1); if (est) f.append(est.etiqueta); f.append(l2, oc, b, msg);
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); b.disabled = true; msg.replaceChildren();
      try { await api('/perfil/editar', { bio: bio.value, favorito: sel.value, oculto: sw.getAttribute('aria-checked') === 'true' }); if (est) await est.guardar(); msg.append(mensaje('Tarjeta guardada.')); AX.vibrar(12); cargarPerfil(); }
      catch (er) { msg.append(mensaje(er.message, true)); }
      b.disabled = false;
    });
    p.append(f);
    const c = boton('Cuenta y seguridad', 'btn-vidrio chico', () => Nav.ir('cuenta')); c.classList.add('sep'); p.append(c);
    return p;
  }

  // ---------- Comunidad: pestañas ----------
  let tab = AX.leer('comunidadTab', 'galeria'); if (!['galeria', 'encuestas', 'sorteos', 'jugadores', 'clanes', 'duelos', 'torneo'].includes(tab)) tab = 'galeria';
  let com = null, comError = '';
  let galOrden = 'nuevas', galFotos = [], galPagina = 0, galHayMas = false, galVerificados = [], galCargando = false, galError = '';

  async function cargarComunidad() {
    if (!sesion()) { pintarComunidad(); return; }
    try { com = await api('/comunidad/estado'); comError = ''; } catch (e) { comError = e.message; }
    pintarComunidad();
    if (tab === 'galeria') cargarGaleria(true);
  }
  function pintarComunidad() {
    const cont = $('comunidad-contenido'); if (!cont) return;
    cont.replaceChildren();
    if (!sesion()) { cont.append(pedirSesion('Necesitas una cuenta para ver la galería, votar encuestas y participar en sorteos.')); return; }
    const pendE = com ? com.encuestas.filter((e) => !e.cerrada && e.voto === null).length : 0;
    const pendS = com ? com.sorteos.filter((s) => !s.cerrado && !s.participo).length : 0;
    const chips = el('div', 'filtros'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Secciones de la comunidad');
    for (const [id, nombre, n] of [['galeria', 'Galería', 0], ['encuestas', 'Encuestas', pendE], ['sorteos', 'Sorteos', pendS], ['jugadores', 'Jugadores', 0], ['clanes', 'Clanes', 0], ['duelos', 'Duelos', 0], ['torneo', 'Torneo', 0]]) {
      const b = boton(nombre, 'chip', () => { AX.vibrar(5); tab = id; AX.guardar('comunidadTab', id); pintarComunidad(); if (id === 'galeria') cargarGaleria(true); });
      b.setAttribute('aria-pressed', String(id === tab)); if (n) b.append(el('span', 'chip-n', String(n))); chips.append(b);
    }
    cont.append(chips);
    if (comError) cont.append(mensaje(comError, true));
    if (!estado().verificada) cont.append(pedirVerificar());
    if (tab === 'jugadores') { pintarJugadores(cont); return; }
    const ext = window.Extras && Extras.TABS.find((x) => x[0] === tab);
    if (ext) { const caja = el('div'); cont.append(caja); ext[2](caja); return; }
    if (tab === 'galeria') pintarGaleria(cont);
    else if (!com) cont.append(el('p', 'vacio', 'Cargando…'));
    else if (tab === 'encuestas') pintarEncuestas(cont);
    else pintarSorteos(cont);
  }

  // ----- Jugadores: buscar a cualquiera y abrir su perfil -----
  let jugContactos = null, jugBusqueda = [], jugVerificados = [], jugTexto = '';
  function filaJugador(u, sub, verificados) {
    const f = el('button', 'persona'); f.type = 'button'; f.setAttribute('aria-label', `Ver el perfil de ${u}`);
    const tx = el('span', 'persona-tx'); tx.append(nombreConMarca(u, verificados)); if (sub) tx.append(el('small', '', sub));
    f.append(AX.avatar(u), tx); f.addEventListener('click', () => verPerfil(u)); return f;
  }
  async function pintarJugadores(cont) {
    const caja = panel('Buscar jugadores', 'Escribe al menos 2 letras y toca un nombre para ver su perfil y sus estadísticas.');
    const f = el('form', 'buscar-form'); f.noValidate = true;
    const q = el('input', 'campo'); q.type = 'search'; q.placeholder = 'Nombre del jugador'; q.value = jugTexto; q.maxLength = 16; q.setAttribute('aria-label', 'Nombre del jugador');
    const b = el('button', 'btn-vidrio chico', 'Buscar'); b.type = 'submit'; f.append(q, b);
    const res = el('div', 'resultados'); caja.append(f, res); cont.append(caja);
    const pintarRes = () => { res.replaceChildren(); for (const u of jugBusqueda) res.append(filaJugador(u, '', jugVerificados)); };
    pintarRes();
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); res.replaceChildren(); jugTexto = q.value.trim().replace(/[^A-Za-z0-9_]/g, '');
      if (jugTexto.length < 2) { res.append(mensaje('Escribe al menos 2 letras.', true)); return; }
      try { const d = await api('/usuarios/buscar', { q: jugTexto }); jugBusqueda = d.usuarios || []; jugVerificados = d.verificados || []; if (!jugBusqueda.length) res.append(el('p', 'vacio', 'No hay jugadores con ese nombre.')); else pintarRes(); }
      catch (er) { res.append(mensaje(er.message, true)); }
    });
    const mis = panel('Tus contactos'); cont.append(mis);
    const pintarMis = () => {
      mis.querySelectorAll('.persona,.vacio').forEach((x) => x.remove());
      if (!jugContactos.amigos.length) mis.append(el('p', 'vacio', 'Aún no tienes contactos. Búscalos arriba y agrégalos desde su perfil.'));
      for (const a of jugContactos.amigos) mis.append(filaJugador(a.usuario, a.enJuego ? 'Jugando en el servidor' : a.enLinea ? 'En la app ahora' : '', jugContactos.verificados));
    };
    if (jugContactos) pintarMis(); else { mis.append(el('p', 'vacio', 'Cargando…')); try { jugContactos = await api('/contactos'); if (tab === 'jugadores' && mis.isConnected) { pintarMis(); } } catch (er) { mis.replaceChildren(mensaje(er.message, true)); } }
  }

  // ----- Galería -----
  async function cargarGaleria(reiniciar) {
    if (galCargando || !sesion()) return;
    galCargando = true; if (reiniciar) { galPagina = 0; galFotos = []; }
    try {
      const d = await api('/galeria/lista', { orden: galOrden, pagina: galPagina });
      galFotos = reiniciar ? d.fotos : galFotos.concat(d.fotos); galHayMas = d.hayMas; galVerificados = [...new Set([...galVerificados, ...(d.verificados || [])])]; galError = '';
    } catch (e) { galError = e.message; }
    galCargando = false; if (Nav.actual() === 'comunidad' && tab === 'galeria') pintarComunidad();
  }
  function pintarGaleria(cont) {
    const barra = el('div', 'gal-barra');
    const ord = el('div', 'filtros'); ord.setAttribute('role', 'group'); ord.setAttribute('aria-label', 'Orden de las fotos');
    for (const [id, n] of [['nuevas', 'Nuevas'], ['votadas', 'Más votadas']]) { const b = boton(n, 'chip', () => { galOrden = id; cargarGaleria(true); pintarComunidad(); }); b.setAttribute('aria-pressed', String(id === galOrden)); ord.append(b); }
    const sube = boton('Subir foto', 'btn-madera chico', abrirSubida); sube.prepend(icono('camara', 18)); sube.disabled = !estado().verificada;
    barra.append(ord, sube); cont.append(barra);
    if (galError) cont.append(mensaje(galError, true));
    if (!galFotos.length) { cont.append(el('p', 'vacio', galCargando ? 'Cargando…' : 'Todavía no hay fotos. ¡Sube la primera captura de tu construcción!')); return; }
    const rej = el('div', 'gal-rejilla');
    for (const f of galFotos) rej.append(tarjetaFoto(f));
    cont.append(rej);
    if (galHayMas) { const m = boton(galCargando ? 'Cargando…' : 'Ver más', 'btn-vidrio', () => { galPagina++; cargarGaleria(false); }); m.classList.add('sep'); cont.append(m); }
  }
  function tarjetaFoto(f) {
    const c = el('article', 'gal-foto');
    const im = el('button', 'gal-img'); im.type = 'button'; im.setAttribute('aria-label', `Abrir la foto «${f.titulo}» de ${f.usuario}`);
    const img = el('img'); img.src = f.mini; img.alt = f.titulo; img.loading = 'lazy'; im.append(img);
    im.addEventListener('click', () => abrirFoto(f));
    const pie = el('div', 'gal-pie'); const tx = el('div', 'gal-tx'); tx.append(el('strong', 'gal-tit', f.titulo));
    const au = boton(f.usuario, 'gal-autor', () => verPerfil(f.usuario)); tx.append(au);
    const corazon = botonVoto(f); pie.append(tx, corazon);
    c.append(im, pie); return c;
  }
  function botonVoto(f, alCambiar) {
    const b = el('button', 'gal-voto' + (f.vote ? ' si' : '')); b.type = 'button'; b.disabled = f.mia;
    b.setAttribute('aria-label', f.mia ? `${f.votos} votos en tu foto` : f.vote ? 'Quitar mi voto' : 'Votar esta foto'); b.setAttribute('aria-pressed', String(!!f.vote));
    b.append(icono('corazon', 16), el('span', '', String(f.votos)));
    b.addEventListener('click', async () => {
      b.disabled = true;
      try { const r = await api('/galeria/votar', { id: f.id }); f.votos = r.votos; f.vote = r.voto; AX.vibrar(r.voto ? 14 : 6); if (alCambiar) alCambiar(); pintarComunidad(); }
      catch (e) { AX.toast(e.message); b.disabled = false; }
    });
    return b;
  }
  async function abrirFoto(f) {
    const img = el('img', 'gal-grande'); img.src = f.mini; img.alt = f.titulo;
    const tit = el('h3', '', f.titulo); const au = el('p', 'nota'); au.append(document.createTextNode('Por '), boton(f.usuario, 'gal-autor', () => { m.cerrar(); verPerfil(f.usuario); }), document.createTextNode(' · ' + fechaCorta(f.t)));
    const fila2 = el('div', 'modal-fila');
    const voto = botonVoto(f, () => { fila2.replaceChild(botonVoto(f, null), fila2.firstChild); });
    fila2.append(voto);
    if (f.mia) fila2.append(boton('Borrar', 'btn-vidrio chico', async () => {
      if (!confirm('¿Borrar esta foto?')) return;
      try { await api('/galeria/borrar', { id: f.id }); m.cerrar(); AX.toast('Foto borrada'); cargarGaleria(true); } catch (e) { AX.toast(e.message); }
    }));
    else fila2.append(boton('Reportar', 'btn-vidrio chico', async () => {
      if (!confirm('¿Reportar esta foto al equipo?')) return;
      try { await api('/galeria/reportar', { id: f.id }); AX.toast('Gracias. El equipo la revisará.'); } catch (e) { AX.toast(e.message); }
    }));
    fila2.append(boton('Cerrar', 'btn-vidrio chico', () => m.cerrar()));
    const soc = document.createElement('div'); const m = modal(f.titulo, [img, tit, au, fila2, soc]);
    if (window.Extras) Extras.galeriaSocial(f).then((x) => soc.replaceWith(x));
    try { const r = await api('/galeria/ver', { id: f.id }); if (document.body.contains(img)) img.src = r.img; } catch (e) { /* se queda la miniatura */ }
  }
  // Reduce la foto en el celular antes de subirla: una versión grande y una miniatura.
  function reducir(imagen, ancho, calidad, maxCaracteres) {
    const k = Math.min(1, ancho / Math.max(imagen.naturalWidth, imagen.naturalHeight));
    let w = Math.max(1, Math.round(imagen.naturalWidth * k)), h = Math.max(1, Math.round(imagen.naturalHeight * k)), q = calidad;
    for (let i = 0; i < 8; i++) {
      const cv = el('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(imagen, 0, 0, w, h);
      const d = cv.toDataURL('image/jpeg', q);
      if (d.length <= maxCaracteres) return d;
      if (q > 0.5) q -= 0.1; else { w = Math.round(w * 0.82); h = Math.round(h * 0.82); }
    }
    return null;
  }
  function abrirSubida() {
    if (!estado().verificada) { AX.toast('Verifica tu nombre para subir fotos.'); return; }
    const arch = el('input'); arch.type = 'file'; arch.accept = 'image/*';
    arch.addEventListener('change', () => {
      const a = arch.files && arch.files[0]; if (!a || !/^image\//.test(a.type)) return;
      const url = URL.createObjectURL(a), im = new Image();
      im.onload = () => {
        URL.revokeObjectURL(url);
        const grande = reducir(im, 1280, 0.82, 320000), mini = reducir(im, 260, 0.72, 42000);
        if (!grande || !mini) { AX.toast('No se pudo preparar esa imagen. Prueba con otra.'); return; }
        const vista = el('img', 'gal-grande'); vista.src = grande; vista.alt = 'Vista previa';
        const campo = el('input', 'campo'); campo.type = 'text'; campo.maxLength = 50; campo.placeholder = 'Título de tu foto'; campo.setAttribute('aria-label', 'Título de tu foto');
        const msg = el('div'); const fila2 = el('div', 'modal-fila');
        const pub = boton('Publicar', 'btn-madera chico', async () => {
          if (!campo.value.trim()) { msg.replaceChildren(mensaje('Ponle un título a tu foto.', true)); return; }
          pub.disabled = true; msg.replaceChildren();
          try { await api('/galeria/subir', { titulo: campo.value, img: grande, mini }); m.cerrar(); AX.toast('¡Foto publicada!'); AX.vibrar(16); galOrden = 'nuevas'; cargarGaleria(true); if (window.Social) Social.refrescarYo && Social.refrescarYo(); }
          catch (e) { msg.replaceChildren(mensaje(e.message, true)); pub.disabled = false; }
        });
        fila2.append(boton('Cancelar', 'btn-vidrio chico', () => m.cerrar()), pub);
        const m = modal('Subir foto', [el('h3', '', 'Subir foto'), vista, campo, el('p', 'nota', 'Solo capturas del juego y construcciones. Las fotos que no cumplan las reglas se quitan.'), msg, fila2]);
      };
      im.onerror = () => { URL.revokeObjectURL(url); AX.toast('No se pudo abrir esa imagen.'); };
      im.src = url;
    });
    arch.click();
  }

  // ----- Encuestas -----
  function cierraTexto(t) { return new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' }); }
  function pintarEncuestas(cont) {
    if (!com.encuestas.length) { cont.append(panel('Sin encuestas por ahora', 'Cuando el equipo abra una encuesta aparecerá aquí.')); return; }
    for (const e of com.encuestas) {
      const p = panel(e.pregunta, e.cerrada ? 'Encuesta cerrada' : (e.cierraT ? `Cierra el ${cierraTexto(e.cierraT)}` : 'Abierta'));
      p.classList.add('encuesta');
      const puedeVotar = !e.cerrada && e.voto === null;
      e.opciones.forEach((o, i) => {
        if (puedeVotar) {
          const b = boton(o, 'opcion-encuesta', async () => {
            if (!estado().verificada) { AX.toast('Verifica tu nombre para votar.'); return; }
            for (const x of p.querySelectorAll('button')) x.disabled = true;
            try { await api('/comunidad/votar', { encuesta: e.id, opcion: i }); AX.vibrar(14); AX.toast('¡Voto registrado!'); await cargarComunidad(); if (window.Social && Social.refrescarYo) Social.refrescarYo(); }
            catch (er) { AX.toast(er.message); for (const x of p.querySelectorAll('button')) x.disabled = false; }
          });
          p.append(b);
        } else {
          const n = e.conteos ? e.conteos[i] : 0, pc = e.total ? Math.round(n * 100 / e.total) : 0;
          const f = el('div', 'resultado' + (e.voto === i ? ' mio' : '')); const barra = el('span', 'resultado-barra'); barra.style.width = pc + '%';
          f.append(barra, el('span', 'resultado-txt', o), el('b', 'resultado-pc', `${pc}%`)); if (e.voto === i) f.append(icono('check', 16));
          f.setAttribute('aria-label', `${o}: ${pc}% (${n} votos)${e.voto === i ? '. Tu voto' : ''}`);
          p.append(f);
        }
      });
      if (!puedeVotar) p.append(el('p', 'nota', `${e.total} ${e.total === 1 ? 'voto' : 'votos'}`));
      cont.append(p);
    }
  }

  // ----- Sorteos -----
  function cuentaAtras(t) {
    const ms = t - Date.now(); if (ms <= 0) return 'Cerrando…';
    const d = Math.floor(ms / 86400000), h = Math.floor(ms % 86400000 / 3600000), m = Math.floor(ms % 3600000 / 60000);
    return d ? `Cierra en ${d} d ${h} h` : h ? `Cierra en ${h} h ${m} min` : `Cierra en ${m} min`;
  }
  function pintarSorteos(cont) {
    if (!com.sorteos.length) { cont.append(panel('Sin sorteos por ahora', 'Cuando el equipo abra un sorteo aparecerá aquí.')); return; }
    for (const s of com.sorteos) {
      const p = panel(s.titulo, s.premio ? 'Premio: ' + s.premio : ''); p.classList.add('sorteo'); if (s.gane) p.classList.add('gane');
      p.append(el('p', 'nota', `${s.participantes} ${s.participantes === 1 ? 'participante' : 'participantes'} · ${s.ganadoresN} ${s.ganadoresN === 1 ? 'ganador' : 'ganadores'}`));
      if (!s.cerrado) {
        p.append(el('p', 'sorteo-cierra', cuentaAtras(s.cierraT)));
        if (s.participo) p.append(el('p', 'estado-canje ok', 'Estás participando. ¡Suerte!'));
        else {
          const b = boton('Participar', 'btn-madera', async () => {
            if (!estado().verificada) { AX.toast('Verifica tu nombre para participar.'); return; }
            b.disabled = true;
            try { await api('/comunidad/participar', { sorteo: s.id }); AX.vibrar(16); AX.toast('¡Ya estás participando!'); await cargarComunidad(); if (window.Social && Social.refrescarYo) Social.refrescarYo(); }
            catch (e) { AX.toast(e.message); b.disabled = false; }
          });
          p.append(b);
        }
      } else if (s.ganadores.length) {
        p.append(el('p', 'sorteo-cierra', 'Sorteo cerrado'));
        if (s.gane) { p.append(el('p', 'estado-canje ok', '¡Ganaste! Escríbele al equipo en Discord para recibir tu premio.')); const d = el('a', 'btn-vidrio chico', 'Abrir Discord'); d.href = C.discord; d.target = '_blank'; d.rel = 'noopener noreferrer'; p.append(d); }
        const l = el('div', 'ganadores'); l.append(el('h4', 'subtit', s.ganadores.length === 1 ? 'Ganador' : 'Ganadores'));
        for (const g of s.ganadores) { const f = el('button', 'persona'); f.type = 'button'; f.append(AX.avatar(g), el('span', 'persona-tx', g)); f.addEventListener('click', () => verPerfil(g)); l.append(f); }
        p.append(l);
      } else p.append(el('p', 'nota', 'Sorteo cerrado sin participantes.'));
      cont.append(p);
    }
  }

  function alMostrar(nombre) {
    if (nombre === 'ranking') { pintarRanking(); cargarRanking(); }
    else if (nombre === 'perfil') { pintarPerfil(); cargarPerfil(); }
    else if (nombre === 'comunidad') { pintarComunidad(); cargarComunidad(); }
  }
  setInterval(() => { if (!document.hidden && Nav.actual() === 'ranking') cargarRanking(); }, 60000);
  setInterval(() => { if (!document.hidden && Nav.actual() === 'comunidad' && tab === 'sorteos') pintarComunidad(); }, 30000);

  window.Comunidad = { irTab: (id) => { tab = id; AX.guardar('comunidadTab', id); }, repintar: () => pintarComunidad(), alMostrar, verPerfil, perfilActivo: () => !!perfilUsuario || !!sesion() };
})();
