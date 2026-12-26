(() => {
  'use strict';
  const C = window.ANTRAX;
  const $ = (id) => document.getElementById(id);
  const direccion = `${C.host}:${C.puerto}`;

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
  async function cargarAnuncios() {
    const cont = $('anuncios');
    try {
      const r = await fetch('anuncios.json', { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const datos = await r.json();
      const items = Array.isArray(datos.anuncios) ? datos.anuncios : [];
      cont.replaceChildren();
      if (items.length === 0) { cont.innerHTML = ''; const p = document.createElement('p'); p.className = 'detalle'; p.textContent = 'Todavía no hay anuncios.'; cont.append(p); return; }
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
      cont.replaceChildren();
      const p = document.createElement('p'); p.className = 'detalle'; p.textContent = 'No se pudieron cargar los anuncios.';
      cont.append(p);
    }
  }

  // ---------- Arranque ----------
  $('titulo').textContent = C.nombre;
  $('lema').textContent = C.lema;
  $('direccion').textContent = 'IP: ' + direccion;
  $('discord').href = C.discord;
  $('version').textContent = `${C.nombre} App v${C.version}`;
  $('btn-refrescar').addEventListener('click', () => { actualizarEstado(); cargarAnuncios(); });

  const instalada = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (!instalada) {
    const esIphone = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const aviso = $('instalar');
    aviso.textContent = esIphone
      ? 'Para instalarla en tu iPhone: toca Compartir y luego "Agregar a pantalla de inicio".'
      : 'Para instalarla: abre el menú del navegador y elige "Instalar app" o "Agregar a pantalla de inicio".';
    aviso.hidden = false;
  }

  actualizarEstado();
  cargarAnuncios();
  setInterval(actualizarEstado, Math.max(30, C.refrescoSegundos) * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { actualizarEstado(); cargarAnuncios(); } });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => undefined);
  }
})();
