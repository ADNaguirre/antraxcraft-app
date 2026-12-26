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

  const fondo = new Image();
  // Fondo opcional del launcher (fondo.jpg) y logo (logo.png)
  const capaFondo = document.querySelector('.fondo-img');
  fondo.onload = () => { capaFondo.style.backgroundImage = "url('fondo.jpg')"; document.body.classList.add('con-fondo'); Escena.soloParticulas(true); };
  fondo.src = 'fondo.jpg';
  const logo = $('logo');
  logo.addEventListener('load', () => { logo.hidden = false; $('marca').hidden = true; });
  logo.src = 'logo.png';

  // Íconos
  document.querySelectorAll('.tab').forEach((t) => t.querySelector('.tab-ico').append(icono(t.dataset.vista, 24)));
  $('btn-refrescar').append(icono('refrescar', 20));
  $('ip-accion').append(icono('copiar', 22));
  $('banner-cerrar').append(icono('cerrar', 18));

  // ---------- Navegación ----------
  const NOMBRES = ['inicio', 'novedades', 'juegos', 'trofeos', 'guia'];
  let vistaActual = 'inicio';
  function ir(nombre, arriba = true) {
    if (!NOMBRES.includes(nombre)) nombre = 'inicio';
    vistaActual = nombre;
    document.querySelectorAll('.vista').forEach((v) => v.classList.toggle('activa', v.id === 'v-' + nombre));
    document.querySelectorAll('.tab').forEach((t) => {
      const on = t.dataset.vista === nombre;
      t.classList.toggle('activa', on); t.setAttribute('aria-selected', String(on));
    });
    if (arriba) window.scrollTo(0, 0);
    if (nombre === 'novedades') setTimeout(marcarVistos, 900);
    if (nombre === 'trofeos' && window.Trofeos) Trofeos.mostrar();
  }
  document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => { AX.vibrar(6); ir(t.dataset.vista); }));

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
    $('estado-hora').textContent = 'Última consulta a las ' + new Date().toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
    btn.disabled = false; btn.classList.remove('girando');
    consultando = false;
  }
  $('btn-refrescar').addEventListener('click', () => { AX.vibrar(8); actualizarEstado(); cargarAnuncios(); });

  // ---------- Copiar IP ----------
  async function copiarTexto(texto) {
    try { await navigator.clipboard.writeText(texto); return true; } catch { /* método antiguo */ }
    try {
      const t = el('textarea'); t.value = texto; t.setAttribute('readonly', '');
      t.style.cssText = 'position:fixed;opacity:0;top:0;left:0'; document.body.append(t); t.select();
      const ok = document.execCommand('copy'); t.remove(); return ok;
    } catch { return false; }
  }
  let tCopia = 0;
  $('btn-copiar').addEventListener('click', async () => {
    const ok = await copiarTexto(direccion);
    const b = $('btn-copiar'), acc = $('ip-accion');
    AX.vibrar(12);
    if (ok) {
      AX.toast('IP copiada. Pégala en Multijugador.');
      b.classList.add('copiada'); acc.replaceChildren(icono('check', 22));
    } else { AX.toast(`No se pudo copiar. La IP es ${direccion}`); }
    clearTimeout(tCopia);
    tCopia = setTimeout(() => { b.classList.remove('copiada'); acc.replaceChildren(icono('copiar', 22)); }, 2200);
  });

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
  $('teaser').addEventListener('click', () => ir('novedades'));
  async function cargarAnuncios() {
    try {
      const r = await fetch('anuncios.json', { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const datos = await r.json();
      anuncios = Array.isArray(datos.anuncios) ? datos.anuncios : [];
    } catch { $('anuncios').replaceChildren(el('p', 'vacio', 'No se pudieron cargar las novedades. Revisa tu conexión.')); return; }
    const vistos = new Set(AX.leer('vistos', []));
    const primera = AX.leer('vistos', null) === null;
    nuevosIds = primera ? new Set() : new Set(anuncios.map(idDe).filter((i) => !vistos.has(i)));
    if (primera) AX.guardar('vistos', anuncios.map(idDe)); // primera visita: nada cuenta como nuevo
    const n = nuevosIds.size;
    const ins = $('insignia'); ins.textContent = String(n); ins.hidden = n === 0 || vistaActual === 'novedades';
    pintarFiltros(); pintarAnuncios(); pintarTeaser();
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
    const reglas = Array.isArray(datos.reglas) ? datos.reglas.filter(Boolean) : [];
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
  const instalada = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ua = navigator.userAgent;
  const esIphone = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const esAndroid = /android/i.test(ua);
  let eventoInstalar = null;
  if (!instalada) {
    $('instalar').hidden = false;
    if (esIphone) $('guia-iphone').open = true;
    else if (esAndroid) $('guia-android').open = true;
    else { $('guia-android').open = true; $('guia-iphone').open = true; }
    if (!AX.leer('bannerOculto', false)) $('banner-instalar').hidden = false;
  }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); eventoInstalar = e; $('btn-instalar').hidden = false; });
  $('btn-instalar').addEventListener('click', async () => {
    if (!eventoInstalar) return;
    eventoInstalar.prompt(); try { await eventoInstalar.userChoice; } catch { /* sin respuesta */ }
    eventoInstalar = null; $('btn-instalar').hidden = true;
  });
  window.addEventListener('appinstalled', () => { $('instalar').hidden = true; $('banner-instalar').hidden = true; });
  $('banner-cerrar').addEventListener('click', () => { AX.guardar('bannerOculto', true); $('banner-instalar').hidden = true; });
  $('banner-ir').addEventListener('click', () => { ir('guia'); setTimeout(() => $('instalar').scrollIntoView({ behavior: AX.reducido() ? 'auto' : 'smooth', block: 'start' }), 60); });
  $('btn-jugar').addEventListener('click', () => { ir('guia'); });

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

  // ---------- Ajustes ----------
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

  // ---------- Arranque ----------
  $('titulo').textContent = C.nombre; $('lema').textContent = C.lema;
  $('direccion').textContent = direccion; $('discord').href = C.discord;
  $('version').textContent = `${C.nombre}, versión ${C.version}`;
  pintarJuegos();
  const inicial = location.hash.replace('#', '');
  if (NOMBRES.includes(inicial)) ir(inicial, false);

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
    } catch (e) { /* sin conexión: el contador simplemente no aparece */ }
  }
  latido();
  setInterval(latido, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) latido(); });

  setInterval(actualizarEstado, Math.max(30, C.refrescoSegundos) * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { actualizarEstado(); cargarAnuncios(); } });
  setTimeout(() => document.body.classList.remove('cargando'), 1100);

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
