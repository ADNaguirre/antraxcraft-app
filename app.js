(() => {
  'use strict';
  const C = window.ANTRAX;
  const $ = (id) => document.getElementById(id);
  const direccion = `${C.host}:${C.puerto}`;

  // ---------- Imágenes opcionales: fondo.jpg y logo.png (si no están, se usa el diseño de respaldo) ----------
  const fondo = new Image();
  fondo.onload = () => document.body.classList.add('con-fondo');
  fondo.src = 'fondo.jpg';
  const logo = $('logo');
  logo.addEventListener('load', () => { logo.hidden = false; $('cartel').hidden = true; });
  logo.src = 'logo.png';

  // ---------- Servicios de estado (el celular no puede consultar Minecraft directamente) ----------
  const proveedores = [
    {
      url: () => `https://api.mcsrvstat.us/3/${direccion}`,
      leer: (d) => ({
        enLinea: d.online === true,
        jugadores: d.players?.online ?? 0,
        max: d.players?.max ?? 0,
        version: d.version || '',
        nombres: (d.players?.list || []).map((j) => j.name).filter(Boolean)
      })
    },
    {
      url: () => `https://api.mcstatus.io/v2/status/java/${direccion}`,
      leer: (d) => ({
        enLinea: d.online === true,
        jugadores: d.players?.online ?? 0,
        max: d.players?.max ?? 0,
        version: d.version?.name_clean || '',
        nombres: (d.players?.list || []).map((j) => j.name_clean || j.name_raw).filter(Boolean)
      })
    }
  ];

  async function pedirJson(url, ms = 8000) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }

  async function consultarEstado() {
    for (const p of proveedores) {
      try { return p.leer(await pedirJson(p.url())); } catch { /* se prueba el siguiente */ }
    }
    return null; // ningún servicio respondió
  }

  // ---------- Pintar el estado ----------
  let consultando = false;
  async function actualizarEstado() {
    if (consultando) return;
    consultando = true;
    const btn = $('btn-refrescar');
    btn.disabled = true;
    $('punto').className = 'punto cargando';
    $('estado-texto').textContent = 'Consultando…';

    const e = await consultarEstado();
    const lista = $('jugadores');
    lista.replaceChildren();
    lista.hidden = true;

    if (!e) {
      $('punto').className = 'punto';
      $('estado-texto').textContent = 'No se pudo consultar';
      $('estado-detalle').textContent = navigator.onLine
        ? 'El servicio de estado no respondió. Intenta de nuevo en un momento.'
        : 'Sin conexión a internet.';
    } else if (e.enLinea) {
      $('punto').className = 'punto on';
      $('estado-texto').textContent = `En línea · ${e.jugadores}/${e.max} jugadores`;
      $('estado-detalle').textContent = e.version ? `Versión ${e.version}` : '';
      for (const n of e.nombres) { const li = document.createElement('li'); li.textContent = n; lista.append(li); }
      lista.hidden = e.nombres.length === 0;
    } else {
      $('punto').className = 'punto off';
      $('estado-texto').textContent = 'Servidor apagado';
      $('estado-detalle').textContent = 'Puede estar reiniciándose. Revisa los anuncios o el Discord.';
    }
    $('estado-hora').textContent = 'Última consulta: ' + new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    btn.disabled = false;
    consultando = false;
  }

  // ---------- Anuncios ----------
  const TIPOS = { aviso: 'Aviso', evento: 'Evento', mantenimiento: 'Mantenimiento', novedad: 'Novedad' };
  function fechaLegible(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return '';
    const [a, m, d] = s.split('-').map(Number);
    return new Date(a, m - 1, d).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function mensajeAnuncios(texto) {
    const cont = $('anuncios');
    cont.replaceChildren();
    const p = document.createElement('p'); p.className = 'detalle'; p.textContent = texto;
    cont.append(p);
  }
  async function cargarAnuncios() {
    const cont = $('anuncios');
    try {
      const r = await fetch('anuncios.json', { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const datos = await r.json();
      const items = Array.isArray(datos.anuncios) ? datos.anuncios : [];
      if (items.length === 0) { mensajeAnuncios('Todavía no hay anuncios.'); return; }
      cont.replaceChildren();
      for (const a of items) {
        const art = document.createElement('article'); art.className = 'anuncio';
        const meta = document.createElement('div'); meta.className = 'meta';
        const tipo = TIPOS[a.tipo] ? a.tipo : 'aviso';
        const et = document.createElement('span'); et.className = 'etiqueta ' + tipo; et.textContent = TIPOS[tipo];
        meta.append(et);
        const f = fechaLegible(a.fecha);
        if (f) { const sp = document.createElement('span'); sp.textContent = f; meta.append(sp); }
        const h = document.createElement('h3'); h.textContent = String(a.titulo ?? '');
        const p = document.createElement('p'); p.textContent = String(a.texto ?? '');
        art.append(meta, h, p);
        cont.append(art);
      }
    } catch {
      mensajeAnuncios('No se pudieron cargar los anuncios.');
    }
  }

  // ---------- Copiar IP ----------
  async function copiarTexto(texto) {
    try { await navigator.clipboard.writeText(texto); return true; } catch { /* se prueba el método antiguo */ }
    try {
      const t = document.createElement('textarea');
      t.value = texto; t.setAttribute('readonly', '');
      t.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.append(t); t.select();
      const ok = document.execCommand('copy');
      t.remove();
      return ok;
    } catch { return false; }
  }
  let temporizadorCopia = 0;
  $('btn-copiar').addEventListener('click', async () => {
    const btn = $('btn-copiar');
    const ok = await copiarTexto(direccion);
    btn.textContent = ok ? '¡Copiada!' : 'Mantén pulsada la IP';
    btn.classList.toggle('ok', ok);
    clearTimeout(temporizadorCopia);
    temporizadorCopia = setTimeout(() => { btn.textContent = 'Copiar IP'; btn.classList.remove('ok'); }, 2200);
  });

  // ---------- Cómo entrar, reglas y preguntas frecuentes (info.json) ----------
  function llenarLista(id, items) {
    const ol = $(id);
    ol.replaceChildren();
    for (const t of items) { const li = document.createElement('li'); li.textContent = String(t); ol.append(li); }
  }
  async function cargarInfo() {
    let datos;
    try {
      const r = await fetch('info.json', { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      datos = await r.json();
    } catch { return; } // sin info.json, esas secciones simplemente no se muestran

    const entrar = datos.entrar || {};
    const pasos = Array.isArray(entrar.pasos) ? entrar.pasos.filter(Boolean) : [];
    if (pasos.length) {
      $('entrar-intro').textContent = String(entrar.intro || '');
      llenarLista('entrar-pasos', pasos);
      if (C.descargaLauncher) { $('btn-descargar').href = C.descargaLauncher; $('btn-descargar').hidden = false; }
      $('sec-entrar').hidden = false;
    }

    const reglas = Array.isArray(datos.reglas) ? datos.reglas.filter(Boolean) : [];
    if (reglas.length) { llenarLista('reglas', reglas); $('sec-reglas').hidden = false; }

    const faq = Array.isArray(datos.faq) ? datos.faq.filter((f) => f && f.pregunta && f.respuesta) : [];
    if (faq.length) {
      const cont = $('faq');
      cont.replaceChildren();
      for (const f of faq) {
        const d = document.createElement('details'); d.className = 'guia faq-item';
        const sm = document.createElement('summary'); sm.textContent = String(f.pregunta);
        const p = document.createElement('p'); p.textContent = String(f.respuesta);
        d.append(sm, p); cont.append(d);
      }
      $('sec-faq').hidden = false;
    }
  }

  // ---------- Instalación en la pantalla de inicio ----------
  const instalada = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ua = navigator.userAgent;
  const esIphone = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const esAndroid = /android/i.test(ua);
  let eventoInstalar = null;

  function mostrarGuia() {
    if (instalada) return;
    $('instalar').hidden = false;
    // Se abre la guía que corresponde al dispositivo; en una computadora quedan las dos abiertas.
    if (esIphone) $('guia-iphone').open = true;
    else if (esAndroid) $('guia-android').open = true;
    else { $('guia-android').open = true; $('guia-iphone').open = true; }
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    eventoInstalar = e;
    $('btn-instalar').hidden = false; // Android/Chrome: instalación con un toque
  });
  $('btn-instalar').addEventListener('click', async () => {
    if (!eventoInstalar) return;
    eventoInstalar.prompt();
    try { await eventoInstalar.userChoice; } catch { /* sin respuesta */ }
    eventoInstalar = null;
    $('btn-instalar').hidden = true;
  });
  window.addEventListener('appinstalled', () => { $('instalar').hidden = true; });

  // ---------- Arranque ----------
  $('titulo').textContent = C.nombre;
  $('lema').textContent = C.lema;
  $('direccion').textContent = direccion;
  $('discord').href = C.discord;
  $('version').textContent = `${C.nombre} App v${C.version}`;
  $('btn-refrescar').addEventListener('click', () => { actualizarEstado(); cargarAnuncios(); });

  mostrarGuia();
  actualizarEstado();
  cargarAnuncios();
  cargarInfo();
  setInterval(actualizarEstado, Math.max(30, C.refrescoSegundos) * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { actualizarEstado(); cargarAnuncios(); } });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => undefined);
  }
})();
