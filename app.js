(() => {
  'use strict';
  const C = window.ANTRAX;
  const $ = (id) => document.getElementById(id);
  const { el, icono } = AX;
  const direccion = `${C.host}:${C.puerto}`;

  // ---------- Preferencias y arranque visual ----------
  const quiereAnim = AX.leer('animaciones', true) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!quiereAnim) document.body.classList.add('sin-anim');
  Escena.iniciar($('escena'));

  // ---------- Fondo de pantalla ----------
  const capaFondo = document.querySelector('.fondo-img');
  const FONDOS = [
    { id: 'plaza', nombre: 'La plaza', archivo: 'img/fondo-plaza.webp', mini: 'img/mini/fondo-plaza.jpg' },
    { id: 'cascadas', nombre: 'Cascadas', archivo: 'img/fondo-cascadas.webp', mini: 'img/mini/fondo-cascadas.jpg' },
    { id: 'portal', nombre: 'El portal', archivo: 'img/fondo-portal.webp', mini: 'img/mini/fondo-portal.jpg' },
    { id: 'castillo', nombre: 'El castillo', archivo: 'img/fondo-castillo.webp', mini: 'img/mini/fondo-castillo.jpg' },
    { id: 'noche', nombre: 'Noche' }
  ];
  const FONDO_INICIAL = 'plaza';
  function urlFondo(id) {
    if (id === 'foto') return AX.leer('fondoFoto', '') || null;
    const f = FONDOS.find((x) => x.id === id);
    return f && f.archivo ? f.archivo : null;
  }
  function aplicarFondo(id) {
    let url = urlFondo(id);
    if (!url && id !== 'noche') { id = FONDO_INICIAL; url = urlFondo(id); }
    if (url) { capaFondo.style.backgroundImage = `url("${url}")`; document.body.classList.add('con-fondo'); Escena.soloParticulas(true); }
    else { capaFondo.style.backgroundImage = ''; document.body.classList.remove('con-fondo'); Escena.soloParticulas(false); }
    document.body.dataset.fondo = id;
    document.querySelectorAll('.fondo-op').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.id === id)));
  }
  aplicarFondo(AX.leer('fondo', FONDO_INICIAL));
  const logo = $('logo');
  logo.addEventListener('load', () => { logo.hidden = false; $('marca').hidden = true; });
  logo.src = 'img/logo-isla.webp';

  // Íconos
  $('btn-refrescar').append(icono('refrescar', 20));
  $('banner-cerrar').append(icono('cerrar', 18)); $('ci-cerrar').append(icono('cerrar', 18));
  $('btn-atras').append(icono('volver', 22));

  // ---------- Celular: aplicaciones, dock y navegación ----------
  const TITULOS = { inicio: 'Servidor', novedades: 'Novedades', juegos: 'Juegos', trofeos: 'Trofeos', recompensas: 'Recompensas', ranking: 'Ranking', comunidad: 'Comunidad', misiones: 'Misiones', tienda: 'Tienda', cartas: 'Cartas', staff: 'Staff', soporte: 'Soporte', guia: 'Guía', ajustes: 'Ajustes', mensajes: 'Mensajes', contactos: 'Contactos', cuenta: 'Mi cuenta', perfil: 'Perfil', chat: '' };
  const PROFUNDAS = ['chat', 'perfil'];       // se abren desde otra aplicación: Atrás vuelve a ella
  const NOMBRES = ['casa', ...Object.keys(TITULOS)];
  const TONO = { mina: '#46d6e0', memoria: '#8f6bff', atrapa: '#4be08a', ninja: '#ff6b5e', candy: '#ff4d5e', trivia: '#ffb347', defensa: '#ff9d4d', corredor: '#5cd6ff', forja: '#ff7a3d', pesca: '#46a0ff' };
  const NOMBRE_CORTO = { mina: 'Mina', memoria: 'Memoria', atrapa: 'Gemas', ninja: 'Filo', candy: 'Combina', trivia: 'Trivia', defensa: 'Defensa', corredor: 'Carrera', forja: 'Forja', pesca: 'Pesca' };
  let vistaActual = 'casa';

  function crearApp(def) {
    const b = el(def.enlace ? 'a' : 'button', 'app');
    if (def.enlace) { b.href = def.enlace; b.target = '_blank'; b.rel = 'noopener noreferrer'; } else b.type = 'button';
    b.dataset.app = def.id; b.setAttribute('aria-label', def.nombre);
    const ic = el('span', 'app-ico' + (def.pixel ? ' pixel' : ''));
    if (def.tono) ic.style.setProperty('--tono', def.tono);
    ic.append(def.pixel || icono(def.ico, 30));
    b.append(ic, el('span', 'app-nom', def.corto || def.nombre));
    if (def.insignia) { const i = el('span', 'insignia'); i.id = def.insignia; i.hidden = true; b.append(i); }
    b.addEventListener('click', () => { AX.vibrar(8); if (def.juego) Juegos.abrir(def.juego); else if (def.vista) ir(def.vista); });
    return b;
  }
  // Los minijuegos viven en una carpeta: así la pantalla de inicio no se llena de íconos.
  function crearCarpeta() {
    const b = el('button', 'app carpeta'); b.type = 'button'; b.dataset.app = 'carpeta'; b.setAttribute('aria-label', 'Carpeta de juegos');
    const ic = el('span', 'app-ico carpeta-ico'); ic.style.setProperty('--tono', '#46d6e0');
    for (const j of Juegos.lista.slice(0, 4)) { const m = el('span', 'mini-juego'); m.append(j.icono()); ic.append(m); }
    b.append(ic, el('span', 'app-nom', 'Juegos'));
    b.addEventListener('click', () => { AX.vibrar(8); abrirCarpeta(); });
    return b;
  }
  function abrirCarpeta() {
    document.querySelectorAll('.carpeta-velo').forEach((v) => v.remove());
    const velo = el('div', 'modal-velo carpeta-velo'), hoja = el('div', 'carpeta-hoja bloque');
    hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-label', 'Juegos');
    hoja.append(el('h3', '', 'Juegos')); const rej = el('div', 'carpeta-rej');
    for (const j of Juegos.lista) { const a = crearApp({ id: j.id, nombre: j.nombre, corto: NOMBRE_CORTO[j.id] || j.nombre, juego: j.id, pixel: j.icono(), tono: TONO[j.id] }); a.addEventListener('click', () => velo.remove()); rej.append(a); }
    hoja.append(rej); const x = el('button', 'btn-vidrio chico', 'Cerrar'); x.type = 'button'; x.addEventListener('click', () => velo.remove()); hoja.append(x);
    velo.append(hoja); velo.addEventListener('click', (e) => { if (e.target === velo) velo.remove(); });
    document.getElementById('telefono').append(velo);
  }
  function construirCasa() {
    const apps = $('apps'), dock = $('dock');
    apps.append(
      crearCarpeta(),
      crearApp({ id: 'recompensas', nombre: 'Recompensas', vista: 'recompensas', ico: 'regalo', tono: '#ff9ad5', insignia: 'ins-recompensas' }),
      crearApp({ id: 'mensajes', nombre: 'Mensajes', vista: 'mensajes', ico: 'mensajes', tono: '#4be08a', insignia: 'ins-mensajes' }),
      crearApp({ id: 'contactos', nombre: 'Contactos', vista: 'contactos', ico: 'contactos', tono: '#46d6e0', insignia: 'ins-contactos' }),
      crearApp({ id: 'ranking', nombre: 'Ranking', vista: 'ranking', ico: 'ranking', tono: '#ffd36a' }),
      crearApp({ id: 'comunidad', nombre: 'Comunidad', vista: 'comunidad', ico: 'comunidad', tono: '#ff9ad5', insignia: 'ins-comunidad' }),
      crearApp({ id: 'misiones', nombre: 'Misiones', vista: 'misiones', ico: 'mision', tono: '#4be08a' }),
      crearApp({ id: 'tienda', nombre: 'Tienda', vista: 'tienda', ico: 'tienda', tono: '#ffb347' }),
      crearApp({ id: 'cartas', nombre: 'Cartas', vista: 'cartas', ico: 'cartas', tono: '#8f6bff' }),
      crearApp({ id: 'soporte', nombre: 'Soporte', vista: 'soporte', ico: 'soporte', tono: '#5cd6ff', insignia: 'ins-soporte' }),
      crearApp({ id: 'staff', nombre: 'Staff', vista: 'staff', ico: 'staff', tono: '#ff6b5e' }),
      crearApp({ id: 'cuenta', nombre: 'Perfil', vista: 'cuenta', ico: 'cuenta', tono: '#ffd36a' }),
      crearApp({ id: 'guia', nombre: 'Guía', vista: 'guia', ico: 'guia', tono: '#ffb347' }),
      crearApp({ id: 'discord', nombre: 'Discord', enlace: C.discord, ico: 'chat', tono: '#8f6bff' }),
      crearApp({ id: 'facebook', nombre: 'Facebook', enlace: C.facebook, ico: 'facebook', tono: '#4d7cff' }),
      crearApp({ id: 'ajustes', nombre: 'Ajustes', vista: 'ajustes', ico: 'ajustes', tono: '#cdbb9c' })
    );
    dock.append(
      crearApp({ id: 'inicio', nombre: 'Servidor', vista: 'inicio', ico: 'servidor', tono: '#4be08a' }),
      crearApp({ id: 'novedades', nombre: 'Novedades', vista: 'novedades', ico: 'novedades', tono: '#ffb347', insignia: 'insignia' }),
      crearApp({ id: 'juegos', nombre: 'Juegos', vista: 'juegos', ico: 'juegos', tono: '#46d6e0' }),
      crearApp({ id: 'trofeos', nombre: 'Trofeos', vista: 'trofeos', ico: 'trofeos', tono: '#ffd36a', insignia: 'insignia-trofeos' })
    );
  }
  construirCasa();

  function mostrar(nombre, arriba = true) {
    const anterior = vistaActual;
    vistaActual = nombre;
    document.body.dataset.vista = nombre;
    document.querySelectorAll('.vista').forEach((v) => v.classList.toggle('activa', v.id === 'v-' + nombre));
    $('barra-titulo').textContent = nombre === 'chat' ? Nav.tituloChat : (TITULOS[nombre] || '');
    if (arriba) $('vistas').scrollTop = 0;
    if (nombre === 'novedades') setTimeout(marcarVistos, 900);
    if (nombre === 'trofeos' && window.Trofeos) Trofeos.mostrar();
    if (nombre === 'recompensas' && window.Recompensas) Recompensas.mostrar();
    if (nombre === 'casa') pintarCasa();
    if (window.Social) Social.alMostrar(nombre);
    if (window.Comunidad) Comunidad.alMostrar(nombre);
    if (window.Extras) Extras.alMostrar(nombre);
    if (window.Cartas) Cartas.alMostrar(nombre);
    if (window.Staff) Staff.alMostrar(nombre);
    if (window.Personal && anterior !== nombre) Personal.animar(nombre === 'casa' ? 'volver' : anterior === 'casa' ? 'abrir' : '');
  }
  // Cada aplicación abierta es una entrada del historial: el botón Atrás del teléfono vuelve al inicio.
  function ir(nombre, arriba = true) {
    if (!NOMBRES.includes(nombre)) nombre = 'casa';
    if (nombre === vistaActual) { if (arriba) $('vistas').scrollTop = 0; return; }
    const d = (history.state && history.state.d) || 0;       // cuántas entradas del historial puso la app encima de la pantalla de inicio
    if (nombre === 'casa') {
      if (d > 0) history.go(-d);
      else mostrar('casa');
      return;
    }
    if (PROFUNDAS.includes(nombre) || vistaActual === 'casa') history.pushState({ app: nombre, d: d + 1 }, '');
    else history.replaceState({ app: nombre, d: Math.max(1, d) }, '');
    mostrar(nombre, arriba);
  }
  window.addEventListener('popstate', (e) => {
    if (e.state && e.state.juego) return;
    let destino = (e.state && e.state.app) || 'casa';
    if (destino === 'chat' && !(window.Social && Social.chatActivo())) destino = 'mensajes';
    if (destino === 'perfil' && !(window.Comunidad && Comunidad.perfilActivo())) destino = 'ranking';
    if (destino !== vistaActual && NOMBRES.includes(destino)) mostrar(destino, false);
  });
  window.Nav = { ir: (n) => ir(n), actual: () => vistaActual, tituloChat: '' };
  $('btn-atras').addEventListener('click', () => { AX.vibrar(6); if (PROFUNDAS.includes(vistaActual)) history.back(); else ir('casa'); });
  $('pill').addEventListener('click', () => { AX.vibrar(6); ir('casa'); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !Juegos.activo() && vistaActual !== 'casa') ir('casa'); });

  // ---------- Widgets de la pantalla de inicio ----------
  const pad2 = (n) => String(n).padStart(2, '0');
  function relojes() {
    const d = new Date(), h = d.getHours();
    $('w-hora').textContent = `${h % 12 || 12}:${pad2(d.getMinutes())}`;
    $('w-sufijo').textContent = h < 12 ? 'a. m.' : 'p. m.';
    const f = d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
    $('w-fecha').textContent = f.charAt(0).toUpperCase() + f.slice(1);
    $('eb-hora').textContent = `${h % 12 || 12}:${pad2(d.getMinutes())}`;
  }
  relojes(); setInterval(relojes, 15000);
  if (navigator.getBattery) {
    navigator.getBattery().then((b) => {
      const p = () => { const n = $('eb-bateria'); n.textContent = Math.round(b.level * 100) + '%'; n.hidden = false; };
      p(); b.addEventListener('levelchange', p);
    }).catch(() => undefined);
  }
  function pintarWidgetTrofeos() {
    if (!window.Trofeos) return;
    const r = Trofeos.resumen(), w = $('w-trofeos');
    if (!r.cargado || !r.total) return;
    $('w-trofeos-n').textContent = `${r.logrados} de ${r.total}`;
    $('w-trofeos-barra').style.width = Math.round((r.logrados / r.total) * 100) + '%';
    w.classList.toggle('listo', r.listos > 0);
    $('w-trofeos-txt').textContent = r.listos > 0 ? (r.listos === 1 ? 'Tienes 1 premio por reclamar' : `Tienes ${r.listos} premios por reclamar`) : (r.logrados === r.total ? 'Los tienes todos' : 'Sigue jugando para completar más retos');
  }
  function pintarWidgetMensajes() {
    const s = window.Social && Social.sesion(), est = window.Social ? Social.estado() : { noLeidos: 0, solicitudes: 0 };
    const n = $('w-msg-n'), t = $('w-msg-txt'), w = $('w-mensajes');
    w.classList.toggle('listo', !!s && est.noLeidos > 0);
    if (!s) { n.textContent = ''; t.textContent = 'Inicia sesión para chatear con tus amigos.'; return; }
    n.textContent = est.noLeidos ? (est.noLeidos === 1 ? '1 nuevo' : `${est.noLeidos} nuevos`) : '';
    t.textContent = est.noLeidos ? 'Toca para leer tus mensajes' : (est.solicitudes ? (est.solicitudes === 1 ? 'Tienes 1 solicitud de contacto' : `Tienes ${est.solicitudes} solicitudes de contacto`) : `Hola, ${s.usuario}. No tienes mensajes nuevos.`);
  }
  function pintarCasa() { pintarWidgetTrofeos(); pintarWidgetMensajes(); if (window.Recompensas) Recompensas.pintarWidget(); }
  window.addEventListener('social-cambio', pintarWidgetMensajes);
  $('w-mensajes').addEventListener('click', () => { AX.vibrar(8); ir(window.Social && Social.sesion() ? 'mensajes' : 'cuenta'); });

  // Widgets de la pantalla de inicio: se pueden ocultar y cambiar de orden (Ajustes > Pantalla de inicio).
  const WIDGETS = [
    { id: 'reloj', nombre: 'Hora y fecha' }, { id: 'servidor', nombre: 'Servidor' }, { id: 'mensajes', nombre: 'Mensajes' },
    { id: 'recompensas', nombre: 'Recompensas' }, { id: 'trofeos', nombre: 'Trofeos' }, { id: 'novedades', nombre: 'Última novedad' }
  ];
  function configWidgets() {
    const c = AX.leer('widgets', null) || {};
    const ids = WIDGETS.map((w) => w.id);
    const orden = (Array.isArray(c.orden) ? c.orden.filter((x) => ids.includes(x)) : []);
    for (const i of ids) if (!orden.includes(i)) orden.push(i);
    return { orden, ocultos: Array.isArray(c.ocultos) ? c.ocultos.filter((x) => ids.includes(x)) : [] };
  }
  function aplicarWidgets() {
    const { orden, ocultos } = configWidgets();
    document.querySelectorAll('#widgets [data-w]').forEach((w) => {
      w.style.order = String(orden.indexOf(w.dataset.w)); w.classList.toggle('oculto', ocultos.includes(w.dataset.w));
    });
    const medios = ['reloj', 'servidor'].filter((i) => !ocultos.includes(i));
    document.querySelectorAll('#widgets .w-reloj, #widgets .w-servidor').forEach((w) => w.classList.toggle('completo', medios.length === 1));
  }
  function pintarListaWidgets() {
    const cont = $('lista-widgets'); cont.replaceChildren();
    const { orden, ocultos } = configWidgets();
    orden.forEach((id, i) => {
      const def = WIDGETS.find((w) => w.id === id);
      const f = el('div', 'widget-fila'); const on = !ocultos.includes(id);
      f.append(el('strong', '', def.nombre));
      const subir = el('button', 'icono-btn sube', ''); subir.type = 'button'; subir.setAttribute('aria-label', `Subir ${def.nombre}`); subir.append(icono('volver', 18)); subir.disabled = i === 0;
      const baja = el('button', 'icono-btn baja', ''); baja.type = 'button'; baja.setAttribute('aria-label', `Bajar ${def.nombre}`); baja.append(icono('volver', 18)); baja.disabled = i === orden.length - 1;
      const sw = el('button', 'interruptor'); sw.type = 'button'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(on)); sw.setAttribute('aria-label', `Mostrar ${def.nombre}`);
      const guardar = (nuevaOrden, nuevosOcultos) => { AX.guardar('widgets', { orden: nuevaOrden, ocultos: nuevosOcultos }); aplicarWidgets(); pintarListaWidgets(); };
      subir.addEventListener('click', () => { AX.vibrar(6); const o = [...orden]; [o[i - 1], o[i]] = [o[i], o[i - 1]]; guardar(o, ocultos); });
      baja.addEventListener('click', () => { AX.vibrar(6); const o = [...orden]; [o[i + 1], o[i]] = [o[i], o[i + 1]]; guardar(o, ocultos); });
      sw.addEventListener('click', () => { AX.vibrar(8); guardar(orden, on ? [...ocultos, id] : ocultos.filter((x) => x !== id)); });
      f.append(subir, baja, sw); cont.append(f);
    });
  }
  aplicarWidgets(); pintarListaWidgets();
  window.addEventListener('trofeos-cambio', pintarWidgetTrofeos);
  $('w-servidor-abrir').addEventListener('click', () => { AX.vibrar(8); ir('inicio'); });
  $('w-trofeos').addEventListener('click', () => { AX.vibrar(8); ir('trofeos'); });
  $('w-recompensas').addEventListener('click', () => { AX.vibrar(8); ir('recompensas'); });
  $('w-nov').addEventListener('click', () => { AX.vibrar(8); ir('novedades'); });

  // ---------- Estado del servidor ----------
  const proveedores = [
    {
      url: () => `https://api.mcsrvstat.us/3/${direccion}`,
      leer: (d) => ({ enLinea: d.online === true, jugadores: d.players?.online ?? 0, max: d.players?.max ?? 0, version: d.version || '', nombres: (d.players?.list || []).map((j) => j.name).filter(Boolean) })
    },
    {
      url: () => `https://api.mcstatus.io/v2/status/java/${direccion}`,
      leer: (d) => ({ enLinea: d.online === true, jugadores: d.players?.online ?? 0, max: d.players?.max ?? 0, version: d.version?.name_clean || '', nombres: (d.players?.list || []).map((j) => j.name_clean || j.name_raw).filter(Boolean) })
    }
  ];
  async function pedirJson(url, ms = 8000) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }
  async function consultarEstado() {
    for (const p of proveedores) { try { return p.leer(await pedirJson(p.url())); } catch { /* siguiente servicio */ } }
    return null;
  }

  let numActual = 0, animNum = 0;
  function contar(hasta) {
    cancelAnimationFrame(animNum);
    const nodo = $('num');
    if (AX.reducido() || hasta === numActual) { nodo.textContent = String(hasta); numActual = hasta; return; }
    const desde = numActual, t0 = performance.now(), dur = 700;
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      nodo.textContent = String(Math.round(desde + (hasta - desde) * e));
      if (k < 1) animNum = requestAnimationFrame(paso); else numActual = hasta;
    };
    animNum = requestAnimationFrame(paso);
  }
  function pintarOrbe(estado, texto, detalle) {
    $('orbe').dataset.estado = estado;
    $('estado-texto').textContent = texto;
    $('estado-detalle').textContent = detalle;
  }

  function pintarWidgetServidor(e) {
    const w = $('w-servidor'), eb = $('eb-servidor');
    if (!e) {
      w.dataset.estado = 'error'; $('w-servidor-txt').textContent = 'Sin datos'; $('w-jug').textContent = '–'; $('w-max').textContent = '';
      eb.className = 'eb-punto';
    } else if (e.enLinea) {
      w.dataset.estado = 'on'; $('w-servidor-txt').textContent = 'En línea'; $('w-jug').textContent = String(e.jugadores);
      $('w-max').textContent = e.max ? `/ ${e.max} jugando` : 'jugando'; eb.className = 'eb-punto on';
    } else {
      w.dataset.estado = 'off'; $('w-servidor-txt').textContent = 'Apagado'; $('w-jug').textContent = '0'; $('w-max').textContent = '';
      eb.className = 'eb-punto off';
    }
  }
  let consultando = false;
  async function actualizarEstado() {
    if (consultando) return;
    consultando = true;
    const btn = $('btn-refrescar'); btn.disabled = true; btn.classList.add('girando');
    const e = await consultarEstado();
    const lista = $('jugadores'); lista.replaceChildren(); lista.hidden = true;

    if (!e) {
      pintarOrbe('error', 'No se pudo consultar', navigator.onLine ? 'El servicio de estado no respondió. Intenta de nuevo.' : 'Sin conexión a internet.');
      $('num-max').textContent = ''; $('barra-fill').style.width = '0';
    } else if (e.enLinea) {
      pintarOrbe('on', 'Servidor en línea', e.version ? `Minecraft ${e.version}` : '');
      contar(e.jugadores);
      $('num-max').textContent = `/ ${e.max}`;
      $('barra-fill').style.width = (e.max ? Math.min(100, (e.jugadores / e.max) * 100) : 0) + '%';
      for (const n of e.nombres) { const li = el('li'); li.append(AX.avatar(n), el('span', '', n)); lista.append(li); }
      lista.hidden = e.nombres.length === 0;
    } else {
      pintarOrbe('off', 'Servidor apagado', 'Puede estar reiniciándose. Revisa las novedades o el Discord.');
      contar(0); $('num-max').textContent = ''; $('barra-fill').style.width = '0';
    }
    pintarWidgetServidor(e);
    $('estado-hora').textContent = 'Última consulta a las ' + new Date().toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
    btn.disabled = false; btn.classList.remove('girando');
    consultando = false;
  }
  $('btn-refrescar').addEventListener('click', () => { AX.vibrar(8); actualizarEstado(); cargarAnuncios(); });

  // ---------- Novedades ----------
  const TIPOS = { aviso: 'Aviso', evento: 'Evento', mantenimiento: 'Mantenimiento', novedad: 'Novedad' };
  const PLURAL = { aviso: 'Avisos', evento: 'Eventos', mantenimiento: 'Mantenimiento', novedad: 'Novedades' };
  let anuncios = [], filtro = 'todos', nuevosIds = new Set();
  const idDe = (a) => `${a.fecha || ''}|${a.titulo || ''}`;
  function fechaLegible(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return '';
    const [a, m, d] = s.split('-').map(Number);
    return new Date(a, m - 1, d).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function marcarVistos() {
    AX.guardar('vistos', anuncios.map(idDe));
    $('insignia').hidden = true;
  }
  function pintarFiltros() {
    const cont = $('filtros'); cont.replaceChildren();
    const presentes = ['todos', ...Object.keys(TIPOS).filter((t) => anuncios.some((a) => (TIPOS[a.tipo] ? a.tipo : 'aviso') === t))];
    for (const f of presentes) {
      const b = el('button', 'chip', f === 'todos' ? 'Todo' : PLURAL[f]);
      b.type = 'button'; b.setAttribute('aria-pressed', String(filtro === f));
      b.addEventListener('click', () => { filtro = f; AX.vibrar(5); pintarFiltros(); pintarAnuncios(); });
      cont.append(b);
    }
    cont.hidden = presentes.length <= 2;
  }
  function pintarAnuncios() {
    const cont = $('anuncios'); cont.replaceChildren();
    const items = anuncios.filter((a) => filtro === 'todos' || (TIPOS[a.tipo] ? a.tipo : 'aviso') === filtro);
    if (!items.length) { cont.append(el('p', 'vacio', anuncios.length ? 'No hay anuncios de este tipo.' : 'Todavía no hay anuncios. Vuelve pronto.')); return; }
    for (const a of items) {
      const tipo = TIPOS[a.tipo] ? a.tipo : 'aviso';
      const art = el('article', 'anuncio'); art.dataset.tipo = tipo;
      const ico = el('div', 'anuncio-ico'); ico.append(icono(tipo, 22));
      const cuerpo = el('div');
      const meta = el('div', 'anuncio-meta');
      meta.append(el('span', '', TIPOS[tipo]));
      const f = fechaLegible(a.fecha); if (f) meta.append(el('span', '', f));
      if (nuevosIds.has(idDe(a))) meta.append(el('span', 'nuevo', 'Nuevo'));
      cuerpo.append(meta, el('h3', '', String(a.titulo ?? '')), el('p', '', String(a.texto ?? '')));
      art.append(ico, cuerpo); cont.append(art);
    }
  }
  function pintarTeaser() {
    const a = anuncios[0], t = $('teaser');
    if (!a) { t.hidden = true; return; }
    const tipo = TIPOS[a.tipo] ? a.tipo : 'aviso';
    $('teaser-tipo').className = 'etiqueta ' + tipo; $('teaser-tipo').textContent = TIPOS[tipo];
    $('teaser-fecha').textContent = fechaLegible(a.fecha);
    $('teaser-titulo').textContent = String(a.titulo ?? ''); $('teaser-texto').textContent = String(a.texto ?? '');
    t.hidden = false;
  }
  function pintarWidgetNovedades() {
    const a = anuncios[0], w = $('w-nov');
    if (!a) { w.hidden = true; return; }
    const tipo = TIPOS[a.tipo] ? a.tipo : 'aviso';
    $('w-nov-tipo').className = 'etiqueta ' + tipo; $('w-nov-tipo').textContent = TIPOS[tipo];
    $('w-nov-fecha').textContent = fechaLegible(a.fecha); $('w-nov-titulo').textContent = String(a.titulo ?? '');
    w.hidden = false;
  }
  $('teaser').addEventListener('click', () => ir('novedades'));
  // Noticias, banner y reglas que el equipo edita desde la app (si el servicio no responde, se usa lo que hay en los archivos).
  let contenidoProm = null;
  function cargarContenido() {
    const base = (C.apiPremios || '').replace(/\/+$/, '');
    if (!base) return Promise.resolve(null);
    return fetch(base + '/contenido', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}', cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  }
  function pintarAvisoEquipo(b) {
    const caja = $('aviso-equipo'); if (!caja) return;
    caja.hidden = !b; caja.className = 'aviso-equipo' + (b && b.tipo && b.tipo !== 'aviso' ? ' ' + b.tipo : ''); caja.replaceChildren();
    if (!b) return;
    const t = el('div'); t.append(el('b', '', { mantenimiento: 'Mantenimiento', evento: 'Evento', aviso: 'Aviso del equipo' }[b.tipo] || 'Aviso del equipo'), el('span', '', String(b.texto || '')));
    caja.append(t);
  }
  async function cargarAnuncios() {
    contenidoProm = cargarContenido();
    try {
      const r = await fetch('anuncios.json', { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const datos = await r.json();
      anuncios = Array.isArray(datos.anuncios) ? datos.anuncios : [];
      const extra = await contenidoProm;
      if (extra && Array.isArray(extra.noticias)) anuncios = [...extra.noticias.map((n) => ({ tipo: n.tipo, fecha: n.fecha, titulo: n.titulo, texto: n.texto })), ...anuncios];
      pintarAvisoEquipo(extra && extra.banner);
    } catch { $('anuncios').replaceChildren(el('p', 'vacio', 'No se pudieron cargar las novedades. Revisa tu conexión.')); return; }
    const vistos = new Set(AX.leer('vistos', []));
    const primera = AX.leer('vistos', null) === null;
    nuevosIds = primera ? new Set() : new Set(anuncios.map(idDe).filter((i) => !vistos.has(i)));
    if (primera) AX.guardar('vistos', anuncios.map(idDe)); // primera visita: nada cuenta como nuevo
    const n = nuevosIds.size;
    const ins = $('insignia'); ins.textContent = String(n); ins.hidden = n === 0 || vistaActual === 'novedades';
    pintarFiltros(); pintarAnuncios(); pintarTeaser(); pintarWidgetNovedades();
  }

  // ---------- Guía (info.json) ----------
  function llenarLista(id, items) {
    const ol = $(id); ol.replaceChildren();
    for (const t of items) ol.append(el('li', '', String(t)));
  }
  async function cargarInfo() {
    let datos;
    try { const r = await fetch('info.json', { cache: 'no-store' }); if (!r.ok) throw new Error(); datos = await r.json(); } catch { return; }
    const entrar = datos.entrar || {};
    const pasos = Array.isArray(entrar.pasos) ? entrar.pasos.filter(Boolean) : [];
    if (pasos.length) {
      $('entrar-intro').textContent = String(entrar.intro || ''); llenarLista('entrar-pasos', pasos);
      if (C.descargaLauncher) { $('btn-descargar').href = C.descargaLauncher; $('btn-descargar').hidden = false; }
      $('sec-entrar').hidden = false;
    }
    let reglas = Array.isArray(datos.reglas) ? datos.reglas.filter(Boolean) : [];
    try { const extra = await (contenidoProm || cargarContenido()); if (extra && Array.isArray(extra.reglas) && extra.reglas.length) reglas = extra.reglas; } catch { /* se queda con las del archivo */ }
    if (reglas.length) { llenarLista('reglas', reglas); $('sec-reglas').hidden = false; }
    const faq = Array.isArray(datos.faq) ? datos.faq.filter((f) => f && f.pregunta && f.respuesta) : [];
    if (faq.length) {
      const cont = $('faq'); cont.replaceChildren();
      for (const f of faq) {
        const d = el('details', 'fila'); const s = el('summary', '', String(f.pregunta));
        d.append(s, el('p', '', String(f.respuesta))); cont.append(d);
      }
      $('sec-faq').hidden = false;
    }
  }

  // ---------- Instalación ----------
  const modoApp = window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches
    || window.matchMedia('(display-mode: minimal-ui)').matches || navigator.standalone === true;
  if (modoApp) { AX.guardar('instalada', true); AX.guardar('abiertaComoApp', true); }          // ya la abrió como app: no se le vuelve a ofrecer
  const instalada = modoApp || AX.leer('instalada', false);
  const ua = navigator.userAgent;
  const esIphone = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const esAndroid = /android/i.test(ua);
  const enCelular = esIphone || esAndroid;
  let eventoInstalar = null;
  $('banner-instalar').hidden = true;                  // el aviso ahora vive en la pantalla de inicio del celular
  if (!instalada) {
    $('instalar').hidden = false;
    if (esIphone) $('guia-iphone').open = true;
    else if (esAndroid) $('guia-android').open = true;
    else { $('guia-android').open = true; $('guia-iphone').open = true; }
  }
  const POSPUESTO = 7 * 86400000;
  function pintarInstalar() {
    const caja = $('casa-instalar');
    const pospuesto = Date.now() - AX.leer('instalarPospuesto', 0) < POSPUESTO;
    if (instalada || !enCelular || pospuesto) { caja.hidden = true; return; }
    caja.hidden = false;
    const pasos = $('ci-pasos'), boton = $('ci-instalar'), texto = $('ci-texto');
    boton.hidden = !eventoInstalar;
    pasos.replaceChildren();
    if (eventoInstalar) { texto.textContent = 'Instálala con un toque: se abre a pantalla completa y sin barra del navegador.'; pasos.hidden = true; return; }
    texto.textContent = 'Ábrela a pantalla completa, sin barra del navegador.';
    const lista = esIphone
      ? ['Abre esta página en Safari (si viniste de otra app, copia el enlace y pégalo en Safari).', 'Toca Compartir, el cuadro con una flecha hacia arriba.', 'Elige «Agregar a pantalla de inicio» y toca Agregar.']
      : ['Toca los tres puntos de Chrome, arriba a la derecha.', 'Elige «Instalar app» o «Agregar a pantalla de inicio».', 'Confirma con Instalar.'];
    for (const p of lista) pasos.append(el('li', '', p));
    pasos.hidden = false;
  }
  pintarInstalar();
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); eventoInstalar = e; $('btn-instalar').hidden = false; pintarInstalar(); });
  async function instalarAhora() {
    if (!eventoInstalar) return;
    const ev = eventoInstalar; eventoInstalar = null; $('btn-instalar').hidden = true;
    ev.prompt(); let r = null; try { r = await ev.userChoice; } catch { /* sin respuesta */ }
    if (r && r.outcome === 'accepted') { AX.guardar('instalada', true); $('instalar').hidden = true; $('casa-instalar').hidden = true; AX.toast('Instalando… búscala en tu pantalla de inicio'); }
    else pintarInstalar();
  }
  // ----- Enlace de instalación (…/?i=1): pantalla de bienvenida pensada para redes sociales y Discord -----
  const enNavegadorDeApp = /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Snapchat|Line\/|MicroMessenger|Twitter|Discord|; wv\)/i.test(ua);
  function enlaceInstalar() { return location.origin + location.pathname + '?i=1'; }
  function pintarBienvenida() {
    const caja = $('bienvenida');
    if (caja.hidden) return;
    const texto = $('bv-texto'), pasos = $('bv-pasos'), bI = $('bv-instalar'), bC = $('bv-chrome'), bK = $('bv-copiar');
    for (const b of [bI, bC, bK]) b.hidden = true; pasos.replaceChildren(); pasos.hidden = true;
    const lista = (items) => { for (const p of items) pasos.append(el('li', '', p)); pasos.hidden = false; };
    if (enNavegadorDeApp) {
      texto.textContent = 'Estás dentro de otra app. Para instalar AntraxCraft ábrelo en tu navegador.';
      if (esAndroid) { bC.hidden = false; lista(['Toca «Abrir en Chrome».', 'Si no abre, copia el enlace y pégalo en Chrome.', 'En Chrome toca «Instalar AntraxCraft».']); }
      else lista(['Toca «Copiar enlace».', 'Abre Safari y pega el enlace en la barra de direcciones.', 'Toca Compartir y elige «Agregar a pantalla de inicio».']);
      bK.hidden = false; return;
    }
    if (eventoInstalar) { texto.textContent = 'Un toque y queda en tu pantalla de inicio, como cualquier app.'; bI.hidden = false; return; }
    if (esIphone) { texto.textContent = 'Agrégala a tu pantalla de inicio en 3 pasos:'; lista(['Toca el botón Compartir, el cuadro con una flecha hacia arriba (abajo en Safari).', 'Desliza y elige «Agregar a pantalla de inicio».', 'Toca Agregar. Abre AntraxCraft desde el ícono nuevo.']); return; }
    if (esAndroid) { texto.textContent = 'Agrégala a tu pantalla de inicio:'; lista(['Toca los tres puntos de Chrome, arriba a la derecha.', 'Elige «Instalar app» o «Agregar a pantalla de inicio».', 'Confirma con Instalar.']); return; }
    texto.textContent = 'AntraxCraft es una app para celular. Abre este enlace en tu teléfono para instalarla.'; bK.hidden = false;
  }
  const quiereInstalar = new URLSearchParams(location.search).has('i') || location.hash === '#instalar';
  if (quiereInstalar && !instalada) { $('bienvenida').hidden = false; document.body.classList.add('en-bienvenida'); pintarBienvenida(); }
  const cerrarBienvenida = () => { $('bienvenida').hidden = true; document.body.classList.remove('en-bienvenida'); };
  $('bv-entrar').addEventListener('click', cerrarBienvenida);
  $('bv-instalar').addEventListener('click', async () => { await instalarAhora(); if (AX.leer('instalada', false)) cerrarBienvenida(); else pintarBienvenida(); });
  $('bv-chrome').addEventListener('click', () => { location.href = `intent://${location.host}${location.pathname}?i=1#Intent;scheme=https;package=com.android.chrome;end`; });
  $('bv-copiar').addEventListener('click', async () => { try { await navigator.clipboard.writeText(enlaceInstalar()); AX.toast('Enlace copiado'); } catch { AX.toast('Copia este enlace: ' + enlaceInstalar()); } });
  window.addEventListener('beforeinstallprompt', pintarBienvenida);
  window.addEventListener('appinstalled', cerrarBienvenida);
  $('btn-instalar').addEventListener('click', instalarAhora);
  $('ci-instalar').addEventListener('click', instalarAhora);
  $('ci-cerrar').addEventListener('click', () => { AX.guardar('instalarPospuesto', Date.now()); $('casa-instalar').hidden = true; });
  window.addEventListener('appinstalled', () => { AX.guardar('instalada', true); $('instalar').hidden = true; $('casa-instalar').hidden = true; });
  $('banner-cerrar').addEventListener('click', () => { $('banner-instalar').hidden = true; });
  $('banner-ir').addEventListener('click', () => { ir('guia'); });
  $('btn-jugar').addEventListener('click', () => { ir('guia'); });
  // Tocar un comando de la guía lo copia.
  document.addEventListener('click', async (e) => {
    const c = e.target.closest && e.target.closest('code.comando'); if (!c) return;
    const t = c.textContent.trim();
    try { await navigator.clipboard.writeText(t); AX.toast(`Copiado: ${t}`); AX.vibrar(8); } catch { /* sin permiso para copiar */ }
  });

  // Al tocar una notificación se abre directo en la sección que corresponde.
  const destinoNotif = (d) => { if (d && Object.prototype.hasOwnProperty.call(TITULOS, d) && !PROFUNDAS.includes(d)) ir(d); };
  destinoNotif0();
  function destinoNotif0() { const d = new URLSearchParams(location.search).get('ir'); if (d) setTimeout(() => destinoNotif(d), 500); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => destinoNotif(e.data && e.data.ir));

  // ---------- Juegos ----------
  function pintarJuegos() {
    const cont = $('lista-juegos'); cont.replaceChildren();
    for (const j of Juegos.lista) {
      const b = el('button', 'bloque juego-tarjeta'); b.type = 'button';
      const ic = el('span', 'juego-icono'); ic.append(j.icono());
      const tx = el('span'); tx.append(el('h3', '', j.nombre), el('p', '', j.desc), el('span', 'juego-record', j.mejor()));
      b.append(ic, tx);
      b.addEventListener('click', () => { AX.vibrar(10); Juegos.abrir(j.id); });
      cont.append(b);
    }
  }
  window.addEventListener('juego-cerrado', () => { pintarJuegos(); if (window.Trofeos) Trofeos.revisar(); });
  if (window.Trofeos) Trofeos.iniciar();
  if (window.Social) Social.iniciar();

  // ---------- Ajustes ----------
  function pintarFondos() {
    const cont = $('fondos'); cont.replaceChildren();
    const opciones = [...FONDOS];
    if (AX.leer('fondoFoto', '')) opciones.push({ id: 'foto', nombre: 'Mi foto', archivo: 'x' });
    for (const f of opciones) {
      const b = el('button', 'fondo-op' + (f.id === 'noche' ? ' noche' : '')); b.type = 'button'; b.dataset.id = f.id;
      b.setAttribute('role', 'radio'); b.setAttribute('aria-label', 'Fondo ' + f.nombre);
      if (f.mini) b.style.backgroundImage = `url("${f.mini}")`;
      if (f.id === 'foto') b.style.backgroundImage = `url("${AX.leer('fondoFoto', '')}")`;
      b.append(el('span', '', f.nombre));
      b.addEventListener('click', () => { AX.vibrar(8); AX.guardar('fondo', f.id); aplicarFondo(f.id); });
      cont.append(b);
    }
    const sub = el('button', 'fondo-op noche'); sub.type = 'button'; sub.setAttribute('aria-label', 'Usar una foto mía');
    sub.append(icono('camara', 30), el('span', '', 'Subir foto'));
    sub.addEventListener('click', () => $('fondo-archivo').click());
    cont.append(sub);
    aplicarFondo(AX.leer('fondo', FONDO_INICIAL));
  }
  $('fondo-archivo').addEventListener('change', (ev) => {
    const archivo = ev.target.files && ev.target.files[0]; ev.target.value = '';
    if (!archivo || !/^image\//.test(archivo.type)) return;
    const img = new Image(), url = URL.createObjectURL(archivo);
    img.onload = () => {
      // Se reduce para que ocupe poco espacio en el celular (vertical, hasta 1080 px de alto).
      const k = Math.min(1, 1080 / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = el('canvas'); cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      const data = cv.toDataURL('image/jpeg', 0.82);
      try { localStorage.setItem('antrax.fondoFoto', JSON.stringify(data)); } catch (e) { AX.toast('La foto es muy pesada para guardarla. Prueba con otra.'); return; }
      AX.guardar('fondo', 'foto'); pintarFondos(); AX.toast('Fondo cambiado');
    };
    img.onerror = () => { URL.revokeObjectURL(url); AX.toast('No se pudo abrir esa imagen.'); };
    img.src = url;
  });
  function interruptor(id, clave, alCambiar) {
    const sw = $(id); const valor = AX.leer(clave, true);
    sw.setAttribute('aria-checked', String(valor));
    sw.addEventListener('click', () => {
      const nuevo = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(nuevo)); AX.guardar(clave, nuevo); AX.vibrar(10);
      if (alCambiar) alCambiar(nuevo);
    });
  }
  interruptor('sw-anim', 'animaciones', (on) => { document.body.classList.toggle('sin-anim', !on); Escena.animar(on); });
  interruptor('sw-vib', 'vibracion');
  if (!quiereAnim) $('sw-anim').setAttribute('aria-checked', 'false');
  // Sonido de los juegos y pantalla de bloqueo
  const SonJ = window.Atrapagemas && Atrapagemas.Son;
  if (SonJ) { $('sw-son').setAttribute('aria-checked', String(!SonJ.mudo())); $('sw-son').addEventListener('click', () => { const mudo = SonJ.alternar(); $('sw-son').setAttribute('aria-checked', String(!mudo)); AX.vibrar(10); }); }
  interruptor('sw-bloqueo', 'bloqueo');
  window.addEventListener('focus', () => { if (SonJ) $('sw-son').setAttribute('aria-checked', String(!SonJ.mudo())); });

  // ---------- Arranque ----------
  $('titulo').textContent = C.nombre; $('lema').textContent = C.lema;
  $('discord').href = C.discord; $('facebook').href = C.facebook;
  $('version').textContent = `${C.nombre}, versión ${C.version}`;
  pintarJuegos();
  pintarFondos();
  $('buscador-ic').append(icono('lupa', 18));
  const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  $('guia-buscar').addEventListener('input', () => {
    const q = norm($('guia-buscar').value.trim());
    let hay = false;
    document.querySelectorAll('#v-guia > .panel').forEach((p) => {
      const ok = !q || norm(p.textContent).includes(q);
      p.classList.toggle('filtrada', !ok); if (ok && !p.hidden) hay = true;
      if (q) p.querySelectorAll('details').forEach((d) => { d.open = norm(d.textContent).includes(q); });
    });
    $('guia-vacia').hidden = !q || hay;
  });
  if (window.Personal) { Personal.construirAjustes(); Personal.aplicar(); }
  const inicial = location.hash.replace('#', '');
  if (history.state && history.state.app && NOMBRES.includes(history.state.app)) {
    const respaldo = { chat: 'mensajes', perfil: 'ranking' }[history.state.app];   // el chat y los perfiles no se pueden reabrir solos
    if (respaldo) history.replaceState({ app: respaldo }, '');
    mostrar(respaldo || history.state.app, false);
  }
  else if (inicial && inicial !== 'casa' && NOMBRES.includes(inicial)) ir(inicial, false);
  else mostrar('casa', false);

  actualizarEstado(); cargarAnuncios(); cargarInfo();
  // ---------- Personas con la app abierta ahora ----------
  // La app avisa al servicio de premios cada minuto, solo si está abierta y a la vista.
  // Solo se envía un identificador al azar de este dispositivo.
  const API_PRES = (C.apiPremios || '').replace(/\/+$/, '');
  let ultimoLatido = 0;
  function idDispositivo() {
    let d = AX.leer('dispositivo', '');
    if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); AX.guardar('dispositivo', d); }
    return d;
  }
  async function latido() {
    if (!API_PRES || document.hidden || Date.now() - ultimoLatido < 15000) return;
    ultimoLatido = Date.now();
    try {
      const r = await fetch(API_PRES + '/presencia', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ dispositivo: idDispositivo() }) });
      const d = await r.json();
      if (!r.ok || !Number.isFinite(d.conectados)) return;
      const n = Math.max(1, d.conectados);
      $('conectados-texto').textContent = n === 1 ? 'Eres la única persona en la app ahora' : `${n} personas en la app ahora`;
      $('conectados').hidden = false;
      $('w-conect').textContent = n === 1 ? 'Eres la única persona en la app' : `${n} personas en la app`; $('w-conect').hidden = false;
    } catch (e) { /* sin conexión: el contador simplemente no aparece */ }
  }
  latido();
  setInterval(latido, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) latido(); });

  setInterval(actualizarEstado, Math.max(30, C.refrescoSegundos) * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { actualizarEstado(); cargarAnuncios(); } });
  setTimeout(() => document.body.classList.remove('cargando'), 1100);
  if (window.Bloqueo) Bloqueo.alIniciar();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const tuvoControl = !!navigator.serviceWorker.controller;
    let recargado = false;
    // Cuando una versión nueva toma el control, recarga una sola vez para mostrarla.
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (tuvoControl && !recargado) { recargado = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      document.addEventListener('visibilitychange', () => { if (!document.hidden) (reg && reg.update ? reg.update() : Promise.resolve()).catch(() => undefined); });
    }).catch(() => undefined);
  }
  // Botón de rescate: borra lo guardado de la app (no toca tus récords ni tu progreso) y la vuelve a descargar.
  $('btn-actualizar')?.addEventListener('click', async () => {
    const b = $('btn-actualizar'); b.disabled = true; b.textContent = 'Actualizando...';
    try {
      const regs = await (navigator.serviceWorker?.getRegistrations?.() || []);
      await Promise.all(regs.map((r) => r.unregister()));
      if (window.caches) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    } catch (e) { /* si algo falla, igual recarga */ }
    location.replace(location.pathname + '?v=' + Date.now());
  });
})();
