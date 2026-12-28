// Navegador (0.31): páginas dentro de la app, lector para las wikis, historial por cuenta y ventana privada.
// El historial y los favoritos se guardan solo en este celular; nunca se envían al servicio.
(() => {
  'use strict';
  const { el, icono } = AX, $ = (id) => document.getElementById(id);
  const boton = (t, c, f, et) => { const b = el('button', c, t); b.type = 'button'; if (et) b.setAttribute('aria-label', et); if (f) b.addEventListener('click', f); return b; };
  const duenio = () => { const s = window.Social && Social.sesion(); return s ? s.usuario.toLowerCase() : 'invitado'; };
  const cl = (k) => `nav.${k}.${duenio()}`;
  const guardaHist = () => AX.leer(cl('guardar'), true) !== false;
  const MAX_HIST = 300;
  const WIKIS = {
    minecraft: { nombre: 'Minecraft Wiki', base: 'https://es.minecraft.wiki', pag: '/w/', api: '/api.php' },
    wikipedia: { nombre: 'Wikipedia', base: 'https://es.wikipedia.org', pag: '/wiki/', api: '/w/api.php' }
  };
  const FAV_INICIAL = [
    { t: 'Minecraft', u: 'https://es.minecraft.wiki/w/Minecraft_Wiki', c: '#4fa84a' }, { t: 'Wikipedia', u: 'https://es.wikipedia.org/wiki/Wikipedia:Portada', c: '#7f8ba0' },
    { t: 'YouTube', u: 'https://www.youtube.com/', c: '#ff4d4d' }, { t: 'Modrinth', u: 'https://modrinth.com/', c: '#1bd96a' }
  ];
  // Sitios que se sabe que no permiten mostrarse dentro de otra app: se evita la espera y la pantalla en blanco.
  const NO_MARCO = /(^|\.)(google\.[a-z.]+|youtube\.com|facebook\.com|instagram\.com|x\.com|twitter\.com|tiktok\.com|discord\.(com|gg)|github\.com|whatsapp\.com|twitch\.tv|reddit\.com|netflix\.com|spotify\.com|amazon\.[a-z.]+|mercadolibre\.[a-z.]+|microsoft\.com|live\.com|minecraft\.net|modrinth\.com|curseforge\.com|planetminecraft\.com|pinterest\.[a-z.]+|roblox\.com|duckduckgo\.com|openai\.com|chatgpt\.com)$/i;

  let llega = null, base = 0, pila = [], pos = -1, privado = false, marco = null, turno = 0, montado = false, chip = null;
  const actual = () => pila[pos] || null;
  const dominio = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  const colorDe = (u) => `hsl(${AX.hash(dominio(u)) % 360} 48% 44%)`;

  // ---------- Direcciones ----------
  function interpretar(t) {
    t = String(t || '').trim(); if (!t) return null;
    if (/^https?:\/\//i.test(t)) { try { const u = new URL(t); u.protocol = 'https:'; return { url: u.href }; } catch { return { q: t }; } }
    if (!/\s/.test(t) && /^([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?([/?#].*)?$/i.test(t)) { try { return { url: new URL('https://' + t).href }; } catch { /* se busca */ } }
    return { q: t };
  }
  const urlWeb = (q) => 'https://www.bing.com/search?setlang=es&adlt=strict&q=' + encodeURIComponent(q);     // siempre con filtro para menores
  function esWiki(u) {
    try { const x = new URL(u); for (const [id, w] of Object.entries(WIKIS)) { const b = new URL(w.base); if ((x.hostname === b.hostname || x.hostname === b.hostname.replace('.wikipedia', '.m.wikipedia')) && x.pathname.startsWith(w.pag) && x.pathname.length > w.pag.length) return { wiki: id, pagina: decodeURIComponent(x.pathname.slice(w.pag.length)), ancla: decodeURIComponent(x.hash.slice(1)) }; } } catch { /* no lo es */ }
    return null;
  }
  function video(u) { try { const x = new URL(u), h = x.hostname.replace(/^(www|m)\./, ''); let id = ''; if (h === 'youtu.be') id = x.pathname.slice(1); else if (h === 'youtube.com') id = x.pathname === '/watch' ? x.searchParams.get('v') : (/^\/(shorts|live|embed)\/([\w-]+)/.exec(x.pathname) || [])[2]; return /^[\w-]{11}$/.test(id || '') ? id : ''; } catch { return ''; } }

  // ---------- Historial ----------
  const historial = () => { const h = AX.leer(cl('hist'), []); return Array.isArray(h) ? h : []; };
  function anotar(p) {
    if (privado || !guardaHist() || !p.url) return;
    const h = historial(); if (h[0] && h[0].u === p.url) { h[0].t = Date.now(); h[0].n = p.titulo || h[0].n; } else h.unshift({ u: p.url, n: p.titulo || dominio(p.url), t: Date.now() });
    AX.guardar(cl('hist'), h.slice(0, MAX_HIST));
  }
  const favoritos = () => { const f = AX.leer(cl('fav'), null); return Array.isArray(f) ? f : FAV_INICIAL; };
  const esFav = (u) => favoritos().some((f) => f.u === u);
  function alternarFav() { const p = actual(); if (!p || !p.url) { AX.toast('Abre una página para guardarla en favoritos.'); return; } const f = favoritos(); AX.guardar(cl('fav'), esFav(p.url) ? f.filter((x) => x.u !== p.url) : [...f, { t: (p.titulo || dominio(p.url)).slice(0, 40), u: p.url }].slice(-24)); AX.vibrar(10); AX.toast(esFav(p.url) ? 'Guardada en favoritos' : 'Quitada de favoritos'); barra(); }

  // ---------- Ir a una página. Cada una es una entrada del historial del celular: Atrás regresa a la anterior. ----------
  function abrir(texto, { desde } = {}) {
    const d = interpretar(texto); if (!d) return;
    const p = d.q ? { tipo: 'buscar', q: d.q, donde: desde || AX.leer('nav.donde', 'web'), url: urlWeb(d.q), titulo: `«${d.q}»` } : pagina(d.url); if (!p) return;
    if (Nav.actual() !== 'navegador') {      // desde un chat o el buscador: Atrás y cerrar regresan justo ahí
      privado = false; pila = [p]; pos = 0; llega = p; Nav.ir('navegador'); return;
    }
    pila = pila.slice(0, pos + 1); pila.push(p); pos = pila.length - 1;
    const s = history.state || {}; history.pushState({ app: 'navegador', d: (s.d || 0) + 1, nav: pos }, '');
    mostrarPagina();
  }
  function pagina(url) {
    if (new URL(url).origin === location.origin) { AX.toast('Ya estás en la app de AntraxCraft.'); return null; }
    const w = esWiki(url); if (w) return { tipo: 'lector', ...w, url, titulo: w.pagina.replace(/_/g, ' ') };
    const v = video(url); if (v) return { tipo: 'video', id: v, url, titulo: 'Video de YouTube' };
    return { tipo: NO_MARCO.test(new URL(url).hostname) ? 'fuera' : 'marco', url, titulo: dominio(url) };
  }
  function empezar() { pila = [{ tipo: 'inicio', titulo: 'Inicio' }]; pos = 0; }
  function abrirFuera(u) { window.open(u, '_blank', 'noopener,noreferrer'); }

  // ---------- Pantallas ----------
  function quitarMarco() { if (marco) { marco.remove(); marco = null; } if (chip) { chip.remove(); chip = null; } }
  function nuevoMarco(src, extra) {
    const f = el('iframe', 'nv-marco'); f.title = 'Página web'; f.setAttribute('sandbox', extra && extra.lector ? 'allow-same-origin allow-popups allow-popups-to-escape-sandbox' : 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation');
    f.referrerPolicy = extra && extra.video ? 'strict-origin-when-cross-origin' : 'no-referrer'; f.allow = 'fullscreen; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
    if (privado) f.credentialless = true;                         // sin cookies guardadas ni sesión en la ventana privada
    if (extra && extra.lector) f.srcdoc = src; else f.src = src;
    return f;
  }
  function cargando(si) { $('nv-carga').hidden = !si; }
  function mostrarPagina() {
    if (!montado) montar(); const p = actual(); if (!p) { empezar(); return mostrarPagina(); }
    const v = ++turno, c = $('nv-cuerpo'); quitarMarco(); c.replaceChildren(); c.scrollTop = 0; cargando(false); barra();
    if (p.tipo === 'inicio') return pintarInicio(c);
    if (p.tipo === 'historial') return pintarHistorial(c);
    if (p.tipo === 'buscar') { anotar(p); return pintarBusqueda(c, p, v); }
    if (p.tipo === 'lector') return pintarLector(c, p, v);
    if (p.tipo === 'video') { anotar(p); marco = nuevoMarco('https://www.youtube-nocookie.com/embed/' + p.id + '?rel=0', { video: true }); marco.classList.add('video'); c.append(marco, tarjetaFuera(p, 'También puedes verlo en YouTube.', 'Abrir en YouTube')); return; }
    if (p.tipo === 'fuera') { anotar(p); c.append(tarjetaFuera(p)); return; }
    comprobar(c, p, v);
  }
  function tarjetaFuera(p, texto, bot) {
    const k = el('section', 'panel nv-fuera'), i = el('span', 'nv-letra', dominio(p.url)[0].toUpperCase()); i.style.background = colorDe(p.url);
    k.append(i, el('h3', '', dominio(p.url)), el('p', 'panel-sub', texto || 'Este sitio no permite mostrarse dentro de otras apps. Ábrelo en una pestaña de tu celular y vuelve aquí cuando quieras.'), boton(bot || 'Abrir en una pestaña', 'btn-madera', () => abrirFuera(p.url)));
    if (!texto && privado) k.append(el('p', 'nota', 'Ojo: esa pestaña es de tu navegador normal, no de la ventana privada.'));
    return k;
  }
  // Se pregunta al servicio si el sitio acepta mostrarse aquí, para no dejar una pantalla en blanco.
  async function comprobar(c, p, v) {
    cargando(true); let r = null;
    if (window.Social && Social.sesion()) try { r = await Social.api('/nav/ver', { url: p.url }); } catch { /* se intenta igual */ }
    if (v !== turno) return;
    if (r && r.url && r.url !== p.url) { const q = pagina(r.url); if (q && q.tipo !== 'marco') { pila[pos] = q; return mostrarPagina(); } p.url = r.url; }
    if (r && r.titulo) p.titulo = r.titulo; barra(); anotar(p);
    if (r && r.marco === false) { cargando(false); c.append(tarjetaFuera(p)); return; }
    ponerMarco(c, p.url, v, !(r && r.marco));
  }
  function ponerMarco(c, url, v, duda) {
    let cargas = 0; cargando(true); marco = nuevoMarco(url); c.append(marco);
    marco.addEventListener('load', () => { if (v !== turno) return; cargando(false); cargas++; if (cargas > 1 || duda) avisoBlanco(); });
    setTimeout(() => { if (v === turno) cargando(false); }, 9000);
  }
  // Al tocar enlaces dentro de una página, el navegador no puede saber a dónde fuiste (lo impide la web). Se ofrece una salida.
  function avisoBlanco() {
    if (chip || AX.leer('nav.sinAviso', false)) return; chip = el('div', 'nv-chip'); chip.append(el('span', '', '¿Quedó en blanco? Ese sitio no se deja ver aquí.'), boton('Volver', 'btn-vidrio chico', () => history.back()), boton('', 'nv-x', () => { chip.hidden = true; }, 'Ocultar')); chip.lastChild.append(icono('cerrar', 16)); $('nv-raiz').append(chip);
  }

  // ----- Página de inicio -----
  function campoBuscar(valor) {
    const f = el('form', 'nv-buscar'); const i = el('input', 'campo'); i.type = 'search'; i.enterKeyHint = 'go'; i.placeholder = 'Busca o escribe una dirección'; i.setAttribute('aria-label', 'Buscar o escribir una dirección'); i.value = valor || ''; i.autocapitalize = 'off'; i.spellcheck = false;
    const b = el('button', 'nv-ir'); b.type = 'submit'; b.setAttribute('aria-label', 'Ir'); b.append(icono('flecha', 20)); f.append(icono('lupa', 20), i, b);
    f.addEventListener('submit', (e) => { e.preventDefault(); if (i.value.trim()) { i.blur(); abrir(i.value); } }); return f;
  }
  function selectorDonde(p) {
    const s = el('div', 'filtros'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Dónde buscar'); const de = p ? p.donde : AX.leer('nav.donde', 'web');
    for (const [id, n] of [['web', 'Toda la web'], ['minecraft', 'Minecraft Wiki'], ['wikipedia', 'Wikipedia']]) { const b = boton(n, 'chip', () => { AX.guardar('nav.donde', id); AX.vibrar(5); if (p) { p.donde = id; mostrarPagina(); } else s.replaceWith(selectorDonde()); }); b.setAttribute('aria-pressed', String(id === de)); s.append(b); }
    return s;
  }
  function filaSitio(x, alQuitar) {
    const f = el('div', 'nv-fila'), b = boton('', 'nv-sitio', () => { const q = /^https:\/\/www\.bing\.com\/search/.test(x.u) && new URL(x.u).searchParams.get('q'); abrir(q ? q : x.u); }), l = el('span', 'nv-letra', (dominio(x.u)[0] || '?').toUpperCase()), t = el('span', 'nv-tx');
    l.style.background = x.c || colorDe(x.u); t.append(el('b', '', x.n || x.t), el('small', '', dominio(x.u) + (x.t && !x.c && typeof x.t === 'number' ? ', ' + new Date(x.t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }) : ''))); b.append(l, t); f.append(b);
    if (alQuitar) { const q = boton('', 'nv-x', alQuitar, 'Quitar ' + (x.n || x.t)); q.append(icono('cerrar', 18)); f.append(q); } return f;
  }
  function pintarInicio(c) {
    const h = el('div', 'nv-hero'); h.append(el('h2', '', privado ? 'Ventana privada' : 'Navegador'), el('p', '', privado ? 'Lo que veas aquí no se guarda en tu historial. Al salir de la ventana privada se olvida todo.' : 'Busca en la web sin salir de tu celular de AntraxCraft.'), campoBuscar(), selectorDonde()); c.append(h);
    if (privado) { c.append(boton('Salir de la ventana privada', 'btn-vidrio', () => cambiarPrivado(false))); return; }
    const fav = el('section', 'panel'); fav.append(el('h3', '', 'Favoritos')); const g = el('div', 'nv-favs');
    for (const x of favoritos()) { const b = boton('', 'nv-fav', () => abrir(x.u)), l = el('span', 'nv-letra', (x.t[0] || '?').toUpperCase()); l.style.background = x.c || colorDe(x.u); b.append(l, el('span', '', x.t)); g.append(b); }
    if (!g.childElementCount) fav.append(el('p', 'panel-sub', 'Guarda una página con la estrella de abajo y aparecerá aquí.')); fav.append(g); c.append(fav);
    const p = el('section', 'panel'), hs = historial().slice(0, 4); p.append(el('h3', '', 'Historial'));
    if (!guardaHist()) p.append(el('p', 'panel-sub', 'El historial está apagado: no se guarda lo que visitas.'));
    else if (!hs.length) p.append(el('p', 'panel-sub', 'Aquí aparecerá lo que visites. Solo se guarda en este celular.'));
    for (const x of hs) p.append(filaSitio(x));
    const fila = el('div', 'nv-botones'); fila.append(boton('Ver y administrar', 'btn-vidrio chico', () => irA('historial')), boton('Ventana privada', 'btn-vidrio chico', () => cambiarPrivado(true))); p.append(fila); c.append(p);
  }
  function irA(tipo) { pila = pila.slice(0, pos + 1); pila.push({ tipo, titulo: tipo === 'historial' ? 'Historial' : 'Inicio' }); pos++; history.pushState({ app: 'navegador', d: ((history.state || {}).d || 0) + 1, nav: pos }, ''); mostrarPagina(); }

  // ----- Historial -----
  function pintarHistorial(c) {
    const p = el('section', 'panel'); p.append(el('h3', '', 'Historial'));
    const aj = el('div', 'ajuste'), tx = el('span'); tx.append(el('strong', '', 'Guardar mi historial'), el('small', '', 'Se guarda solo en este celular, separado para cada cuenta.'));
    const sw = el('button', 'interruptor'); sw.type = 'button'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(guardaHist())); sw.setAttribute('aria-label', 'Guardar mi historial');
    sw.addEventListener('click', () => {
      const on = !guardaHist(); AX.guardar(cl('guardar'), on); AX.vibrar(10);
      if (!on && historial().length && confirm('El historial queda apagado. ¿Borrar también lo que ya estaba guardado?')) AX.guardar(cl('hist'), []);
      mostrarPagina();
    }); aj.append(tx, sw); p.append(aj);
    const hs = historial();
    if (hs.length) {
      const f = el('div', 'nv-botones'); f.append(boton('Borrar la última hora', 'btn-vidrio chico', () => { AX.guardar(cl('hist'), hs.filter((x) => x.t < Date.now() - 36e5)); AX.toast('Última hora borrada'); mostrarPagina(); }), boton('Borrar todo', 'btn-vidrio chico peligro', () => { if (confirm('¿Borrar todo tu historial de navegación?')) { AX.guardar(cl('hist'), []); AX.toast('Historial borrado'); mostrarPagina(); } })); p.append(f);
    }
    c.append(p); if (!hs.length) { c.append(el('p', 'vacio', guardaHist() ? 'Tu historial está vacío.' : 'No hay nada guardado.')); return; }
    const q = el('input', 'campo nv-filtro'); q.type = 'search'; q.placeholder = 'Buscar en el historial'; q.setAttribute('aria-label', 'Buscar en el historial'); c.append(q);
    const l = el('div'); c.append(l); const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const lista = () => {
      l.replaceChildren(); const b = norm(q.value.trim()), hoy = new Date().toDateString(), ayer = new Date(Date.now() - 864e5).toDateString(); let dia = '', sec = null;
      for (const x of historial().filter((y) => !b || norm(y.n + ' ' + y.u).includes(b))) {
        const d = new Date(x.t).toDateString(); if (d !== dia) { dia = d; sec = el('section', 'panel'); sec.append(el('h4', 'subtit', d === hoy ? 'Hoy' : d === ayer ? 'Ayer' : new Date(x.t).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }))); l.append(sec); }
        sec.append(filaSitio(x, () => { AX.guardar(cl('hist'), historial().filter((y) => !(y.u === x.u && y.t === x.t))); lista(); }));
      } if (!l.firstChild) l.append(el('p', 'vacio', 'Nada coincide con esa búsqueda.'));
    }; q.addEventListener('input', lista); lista();
  }

  // ----- Búsqueda -----
  async function pintarBusqueda(c, p, v) {
    if (p.donde === 'web') { const s = selectorDonde(p); s.classList.add('nv-arriba'); c.append(s); ponerMarco(c, p.url, v, false); return; }
    const w = WIKIS[p.donde] || WIKIS.minecraft; c.append(selectorDonde(p)); cargando(true); let r;
    try { const x = await fetch(`${w.base}${w.api}?action=query&list=search&srlimit=20&format=json&origin=*&srsearch=${encodeURIComponent(p.q)}`, { credentials: 'omit' }); r = (await x.json()).query.search; } catch { if (v === turno) { cargando(false); c.append(el('p', 'vacio', 'No se pudo buscar. Revisa tu conexión.')); } return; }
    if (v !== turno) return; cargando(false);
    if (!r.length) { c.append(el('p', 'vacio', `No hay artículos sobre «${p.q}» en ${w.nombre}. Prueba con «Toda la web».`)); return; }
    const l = el('section', 'panel nv-res'); for (const x of r) { const d = new DOMParser().parseFromString(x.snippet, 'text/html').body.textContent, b = boton('', 'nv-resultado', () => abrir(w.base + w.pag + encodeURIComponent(x.title.replace(/ /g, '_')))); b.append(el('b', '', x.title), el('span', '', d + '…')); l.append(b); } c.append(l);
  }

  // ----- Lector: artículos de las wikis con el diseño de la app. Sin guiones ni rastreadores. -----
  const CSS_LECTOR = `:root{color-scheme:dark}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;padding:6px 18px 90px;background:#181026;color:#f3e9dc;font:17px/1.62 Figtree,system-ui,sans-serif;overflow-wrap:anywhere}
h1,h2,h3,h4{font-family:Grenze,Georgia,serif;font-weight:600;line-height:1.12;color:#fff4e2;margin:1.5em 0 .5em}h1{font-size:36px;margin:.4em 0 .5em}h2{font-size:28px;border-bottom:1px solid #ffffff24;padding-bottom:6px}h3{font-size:22px}a{color:#ffc873;text-underline-offset:3px;text-decoration-color:#ffc87366}a.new{color:#e58f86}
img,video{max-width:100%;height:auto}img.pixel-image,.pixel-image img,.invslot img,.sprite{image-rendering:pixelated}figure{margin:16px 0}figcaption,.thumbcaption,.gallerytext{font-size:14px;color:#cdbfd6}
table{display:block;max-width:100%;overflow-x:auto;border-collapse:collapse;margin:16px 0;font-size:15px;background:#ffffff08!important;color:inherit!important;border-radius:12px;width:auto!important;float:none!important}th,td{border:1px solid #ffffff1f!important;padding:7px 10px;text-align:left;background:none!important;color:inherit!important}th{background:#ffffff12!important}td,th{overflow-wrap:normal;word-break:normal}html,body{overflow-x:hidden;max-width:100%}.history-json,.load-page,.hidden-alt-text{display:none!important}caption{padding:8px;font-weight:600}
.infobox,.notaninfobox,aside{float:none!important;width:100%!important;max-width:100%!important;margin:12px 0!important;padding:12px;background:#ffffff0b!important;border:1px solid #ffffff1f!important;border-radius:16px;color:inherit!important}.infobox-imagearea,.infobox-image{text-align:center}
ul.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;padding:0;list-style:none}ul.gallery li,ul.gallery li div{width:auto!important;height:auto!important;margin:0!important}
.navbox,.mw-editsection,.noprint,.mbox-small,#toc,.toc,.mw-empty-elt,.hatnote.searchaux,.navigation-not-searchable img,script,noscript,.mw-indicators,.portalbox,.sistersitebox{display:none!important}.collapsible-block,.mf-section-0,section{display:block!important}
[style*="background"]{background:none!important}blockquote{margin:16px 0;padding:2px 16px;border-left:3px solid #ffb347}pre,code{white-space:pre-wrap;background:#0b0617;border-radius:8px;padding:2px 6px;font-size:14px}hr{border:0;border-top:1px solid #ffffff24}.fte{margin-top:36px;padding-top:14px;border-top:1px solid #ffffff24;font-size:14px;color:#cdbfd6}`;
  async function pintarLector(c, p, v) {
    const w = WIKIS[p.wiki]; cargando(true); let d;
    try { const r = await fetch(`${w.base}${w.api}?action=parse&prop=text%7Cdisplaytitle&redirects=1&disableeditsection=1&disabletoc=1&mobileformat=1&format=json&origin=*&page=${encodeURIComponent(p.pagina)}`, { credentials: 'omit' }); d = await r.json(); } catch { if (v === turno) { cargando(false); c.append(tarjetaFuera(p, 'No se pudo abrir el artículo aquí. Revisa tu conexión o ábrelo en una pestaña.')); } return; }
    if (v !== turno) return; cargando(false);
    if (!d.parse) { c.append(tarjetaFuera(p, 'Ese artículo no existe o no se puede leer aquí.')); return; }
    p.titulo = d.parse.title; barra(); anotar(p);
    const doc = new DOMParser().parseFromString(d.parse.text['*'], 'text/html');
    doc.querySelectorAll('script,style,link,meta,base,iframe,object,embed,form').forEach((n) => n.remove());
    for (const n of doc.querySelectorAll('[href],[src],[srcset],[data-src]')) {
      const h = n.getAttribute('href'); if (h && h[0] !== '#') try { n.setAttribute('href', new URL(h, w.base + w.pag).href); } catch { n.removeAttribute('href'); }
      const s = n.getAttribute('data-src') || n.getAttribute('src'); if (s) try { n.setAttribute('src', new URL(s, w.base).href); n.removeAttribute('srcset'); if (n.tagName === 'IMG') n.loading = 'lazy'; } catch { n.remove(); }
    }
    for (const n of doc.querySelectorAll('*')) for (const at of [...n.attributes]) if (/^on/i.test(at.name)) n.removeAttribute(at.name);
    const tit = document.createElement('i'); tit.textContent = d.parse.title;
    const fuentes = ['grenze', 'figtree'].map((f) => `@font-face{font-family:${f[0].toUpperCase() + f.slice(1)};src:url(${new URL(`fonts/${f}.woff2`, location.href).href}) format('woff2');font-weight:300 900}`).join('');
    marco = nuevoMarco(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none';img-src https: data:;media-src https:;style-src 'unsafe-inline';font-src ${location.origin}"><meta name="referrer" content="no-referrer"><style>${fuentes}${CSS_LECTOR}</style></head><body><h1>${tit.innerHTML}</h1>${doc.body.innerHTML}<p class="fte">Texto de ${w.nombre}, con licencia Creative Commons (${p.wiki === 'minecraft' ? 'BY-NC-SA' : 'BY-SA'}). <a href="${new URL(p.url).href.replace(/"/g, '%22')}" data-fuera>Ver el artículo original</a></p></body></html>`, { lector: true });
    marco.addEventListener('load', () => {
      const dc = marco && marco.contentDocument; if (!dc) return;
      dc.addEventListener('click', (e) => {
        const a = e.target.closest && e.target.closest('a[href]'); if (!a) return; e.preventDefault(); const h = a.getAttribute('href');
        if (h[0] === '#') { const t = dc.getElementById(decodeURIComponent(h.slice(1))); if (t) t.scrollIntoView({ block: 'start' }); return; }
        if (a.hasAttribute('data-fuera') || /\/(File|Archivo|Special|Especial):/i.test(h)) abrirFuera(a.href); else if (/^https?:/.test(a.href)) abrir(a.href);
      });
      if (p.ancla) { const t = dc.getElementById(p.ancla); if (t) t.scrollIntoView(); }
    });
    c.append(marco);
  }

  // ---------- Barras ----------
  function montar() {
    montado = true; const r = $('navegador-contenido'); r.id = 'nv-raiz';
    const cab = el('div', 'nv-cab'), dir = boton('', 'nv-dir', editarDir, 'Buscar o escribir una dirección'); dir.id = 'nv-dir';
    const x = boton('', 'icono-btn', () => { AX.vibrar(6); Nav.cerrarNavegador(base); }, 'Cerrar el navegador'), m = boton('', 'icono-btn', menu, 'Opciones del navegador'); x.append(icono('cerrar', 20)); m.append(icono('mas', 22)); cab.append(x, dir, m);
    const carga = el('div', 'nv-carga'); carga.id = 'nv-carga'; carga.hidden = true; const cu = el('div', 'nv-cuerpo'); cu.id = 'nv-cuerpo';
    const pie = el('div', 'nv-pie'); for (const [id, ic, et, f] of [['atras', 'volver', 'Atrás', () => history.back()], ['ade', 'adelante', 'Adelante', () => history.forward()], ['casa', 'inicio', 'Página de inicio', () => { if ((actual() || {}).tipo !== 'inicio') irA('inicio'); }], ['fav', 'novedad', 'Guardar en favoritos', alternarFav], ['his', 'historial', 'Historial', () => { if ((actual() || {}).tipo !== 'historial') irA('historial'); }]]) { const b = boton('', 'nv-btn', () => { AX.vibrar(5); f(); }, et); b.id = 'nv-' + id; b.append(icono(ic, 23)); pie.append(b); }
    r.append(cab, carga, cu, pie);
  }
  function barra() {
    const p = actual() || {}, d = $('nv-dir'); d.replaceChildren(icono(privado ? 'privado' : p.url ? 'bloqueo' : 'lupa', 16), el('span', '', p.tipo === 'buscar' ? p.q : p.url ? dominio(p.url) + (p.titulo && p.titulo !== dominio(p.url) ? '  ' + p.titulo : '') : privado ? 'Ventana privada' : 'Busca o escribe una dirección'));
    $('nv-raiz').classList.toggle('privado', privado); $('nv-raiz').classList.toggle('con-pagina', ['marco', 'lector', 'video'].includes(p.tipo) || (p.tipo === 'buscar' && p.donde === 'web'));
    $('nv-fav').classList.toggle('si', !!p.url && esFav(p.url)); $('nv-fav').setAttribute('aria-pressed', String(!!p.url && esFav(p.url))); $('nv-fav').disabled = !p.url; $('nv-ade').disabled = pos >= pila.length - 1 && p.tipo !== 'marco' && p.tipo !== 'buscar';
  }
  function editarDir() {
    const p = actual() || {}, f = campoBuscar(p.tipo === 'buscar' ? p.q : p.url || ''), h = AX.hoja('Buscar o ir a', [f, selectorDonde()]), i = f.querySelector('input'); f.addEventListener('submit', () => h.cerrar());
    const s = el('div'); h.caja.append(s); i.addEventListener('input', () => { s.replaceChildren(); const q = i.value.trim().toLowerCase(); if (q.length < 2 || privado) return; const ya = new Set(); for (const x of [...favoritos().map((y) => ({ u: y.u, n: y.t })), ...historial()]) { if (ya.has(x.u) || !(x.n + ' ' + x.u).toLowerCase().includes(q)) continue; ya.add(x.u); const n = filaSitio(x); n.addEventListener('click', () => h.cerrar()); s.append(n); if (ya.size > 4) break; } });
    setTimeout(() => { i.focus(); i.select(); }, 60);
  }
  function cambiarPrivado(si) {
    privado = si; quitarMarco(); AX.vibrar(12); empezar(); const s = history.state || {}; history.replaceState({ ...s, nav: 0 }, ''); mostrarPagina(); AX.toast(si ? 'Ventana privada: no se guarda el historial' : 'Volviste a la ventana normal');
  }
  function menu() {
    const p = actual() || {}, ops = [], op = (ic, t, f) => { const b = boton('', 'op-hoja', () => { h.cerrar(); f(); }); b.append(icono(ic, 21), el('span', '', t)); ops.push(b); };
    if (p.url) {
      op('fuera', 'Abrir en una pestaña del celular', () => abrirFuera(p.url)); op('copiar', 'Copiar enlace', async () => { try { await navigator.clipboard.writeText(p.url); AX.toast('Enlace copiado'); } catch { AX.toast(p.url); } });
      if (window.Social && Social.sesion()) op('mensajes', 'Enviar a un contacto o grupo', () => Social.compartir(p.url)); op('refrescar', 'Volver a cargar', mostrarPagina);
    }
    op('historial', 'Historial', () => irA('historial')); op('privado', privado ? 'Salir de la ventana privada' : 'Ventana privada', () => cambiarPrivado(!privado));
    const h = AX.hoja('Navegador', ops);
  }

  // Botón Atrás del celular o gesto: la app recibe la entrada y aquí se muestra esa página.
  window.addEventListener('popstate', (e) => {
    const s = e.state; if (!s || s.app !== 'navegador' || Nav.actual() !== 'navegador') return;
    const n = Number(s.nav) || 0; if (!pila[n]) { empezar(); mostrarPagina(); return; } if (n !== pos) { pos = n; mostrarPagina(); } else barra();
  });
  function alMostrar(nombre) {
    if (nombre !== 'navegador') { if (marco || turno) { turno++; quitarMarco(); if (montado) $('nv-cuerpo').replaceChildren(); } if (privado) { privado = false; pila = []; pos = -1; } return; }
    if (pos < 0) empezar(); const s = history.state || {};
    if (s.app === 'navegador' && s.nav === undefined) { pila = [llega || pila[pos]]; pos = 0; base = Math.max(0, (s.d || 1) - 1); history.replaceState({ ...s, nav: 0 }, ''); } else if (s.app === 'navegador' && pila[s.nav]) pos = s.nav;
    llega = null;
    mostrarPagina();
  }
  window.Navegador = { abrir, soltar() { turno++; quitarMarco(); }, alMostrar, interpretar, esPrivado: () => privado, _estado: () => ({ pila, pos }) };
})();
