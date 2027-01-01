// Navegador (0.31.1): todo se lee dentro de la app. Las páginas se traen por el servicio y se muestran con un lector propio,
// sin guiones ni marcos de otros sitios: es ligero, no puede congelar el celular y nunca abre otra app por su cuenta.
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
  const OFICIAL = 'https://antraxcraft.com/', esOficial = (u) => /^https:\/\/(www\.)?antraxcraft\.com(\/|$)/i.test(u || '');
  const FAV_OFICIAL = { t: 'AntraxCraft', u: OFICIAL, c: '#5b3a86', i: 'inicio' };
  const FAV_INICIAL = [
    { t: 'Minecraft', u: 'https://es.minecraft.wiki/w/Minecraft_Wiki', c: '#4fa84a', i: 'pico' }, { t: 'Videos', u: 'antrax:videos', c: '#ff4d4d', i: 'jugar' },
    { t: 'Mods', u: 'antrax:mods', c: '#1bb866', i: 'capas' }, { t: 'Wikipedia', u: 'https://es.wikipedia.org/wiki/Wikipedia:Portada', c: '#7f8ba0', i: 'guia' }
  ];
  // Piden iniciar sesión o su propia app: ningún lector puede mostrarlos.
  const CERRADOS = /(^|\.)(facebook\.com|instagram\.com|x\.com|twitter\.com|tiktok\.com|discord\.(com|gg)|whatsapp\.com|netflix\.com|spotify\.com|roblox\.com|chatgpt\.com|live\.com|mail\.google\.com|accounts\.google\.com)$/i;
  const DONDE = [['web', 'Todo'], ['videos', 'Videos'], ['minecraft', 'Minecraft'], ['mods', 'Mods'], ['wikipedia', 'Wikipedia']];

  let llega = null, base = 0, pila = [], pos = -1, privado = false, marco = null, turno = 0, montado = false;
  const actual = () => pila[pos] || null;
  const dominio = (u) => { if (/^antrax:/.test(u || '')) return 'Búsqueda'; try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  const colorDe = (u) => `hsl(${AX.hash(dominio(u)) % 360} 48% 44%)`;

  // ---------- Direcciones ----------
  function interpretar(t) {
    t = String(t || '').trim(); if (!t) return null; if (/^antrax:/.test(t)) return { url: t };
    if (/^https?:\/\//i.test(t)) { try { const u = new URL(t); u.protocol = 'https:'; return { url: u.href }; } catch { return { q: t }; } }
    if (!/\s/.test(t) && /^([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?([/?#].*)?$/i.test(t)) { try { return { url: new URL('https://' + t).href }; } catch { /* se busca */ } }
    return { q: t };
  }
  const urlWeb = (q, d) => `antrax:buscar?en=${d || 'web'}&q=${encodeURIComponent(q)}`;
  const deBuscar = (u) => { const m = /^antrax:buscar\?en=(\w+)&q=(.*)$/.exec(u); return m ? { donde: m[1], q: decodeURIComponent(m[2]) } : null; };
  // Buscadores escritos como dirección: se usa la búsqueda propia.
  function esBuscador(u) { try { const x = new URL(u); const q = x.searchParams.get('q') || x.searchParams.get('search_query'); if (/(^|\.)youtube\.com$/.test(x.hostname) && (x.pathname === '/results' || x.pathname === '/')) return { donde: 'videos', q: q || '' }; if (/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|yahoo\.com|ecosia\.org)$/.test(x.hostname) && /^\/(search|html\/?|webhp)?$/.test(x.pathname)) return { donde: 'web', q: q || '' }; } catch { /* no lo es */ } return null; }
  function esWiki(u) {
    try { const x = new URL(u); for (const [id, w] of Object.entries(WIKIS)) { const b = new URL(w.base); if ((x.hostname === b.hostname || x.hostname === b.hostname.replace('.wikipedia', '.m.wikipedia')) && x.pathname.startsWith(w.pag) && x.pathname.length > w.pag.length) return { wiki: id, pagina: decodeURIComponent(x.pathname.slice(w.pag.length)), ancla: decodeURIComponent(x.hash.slice(1)) }; } } catch { /* no lo es */ }
    return null;
  }
  function video(u) { try { const x = new URL(u), h = x.hostname.replace(/^(www|m)\./, ''); let id = ''; if (h === 'youtu.be') id = x.pathname.slice(1); else if (h === 'youtube.com') id = x.pathname === '/watch' ? x.searchParams.get('v') : (/^\/(shorts|live|embed)\/([\w-]+)/.exec(x.pathname) || [])[2]; return /^[\w-]{11}$/.test(id || '') ? id : ''; } catch { return ''; } }

  // ---------- Historial ----------
  const historial = () => { const h = AX.leer(cl('hist'), []); return Array.isArray(h) ? h.filter((x) => x && typeof x.u === 'string') : []; };
  function anotar(p) {
    if (privado || !guardaHist() || !p.url) return;
    const h = historial(); if (h[0] && h[0].u === p.url) { h[0].t = Date.now(); h[0].n = p.titulo || h[0].n; } else h.unshift({ u: p.url, n: p.titulo || dominio(p.url), t: Date.now() });
    AX.guardar(cl('hist'), h.slice(0, MAX_HIST));
  }
  const favoritos = () => { const f = AX.leer(cl('fav'), null); return Array.isArray(f) ? f.map((x) => (/^https:\/\/(www\.youtube\.com|modrinth\.com)\/$/.test(x.u) ? FAV_INICIAL[/youtube/.test(x.u) ? 1 : 2] : x)) : FAV_INICIAL; };
  const favVista = () => { const f = favoritos(); return f.some((x) => esOficial(x.u) && new URL(x.u).pathname === '/') ? f : [FAV_OFICIAL, ...f]; };
  const esFav = (u) => favoritos().some((f) => f.u === u);
  function alternarFav() { const p = actual(); if (!p || !p.url) { AX.toast('Abre una página para guardarla en favoritos.'); return; } const f = favoritos(); AX.guardar(cl('fav'), esFav(p.url) ? f.filter((x) => x.u !== p.url) : [...f, { t: (p.titulo || dominio(p.url)).slice(0, 40), u: p.url }].slice(-24)); AX.vibrar(10); AX.toast(esFav(p.url) ? 'Guardada en favoritos' : 'Quitada de favoritos'); barra(); }

  // ---------- Ir a una página. Cada una es una entrada del historial del celular: Atrás regresa a la anterior. ----------
  function abrir(texto, { desde, titulo } = {}) {
    const d = interpretar(texto); if (!d) return;
    const p = d.q ? busqueda(d.q, desde || AX.leer('nav.donde', 'web')) : pagina(d.url); if (!p) return; if (titulo && p.tipo === 'video') p.titulo = titulo;
    if (Nav.actual() !== 'navegador') {      // desde un chat o el buscador: Atrás y cerrar regresan justo ahí
      privado = false; pila = [p]; pos = 0; llega = p; Nav.ir('navegador'); return;
    }
    pila = pila.slice(0, pos + 1); pila.push(p); pos = pila.length - 1;
    const s = history.state || {}; history.pushState({ app: 'navegador', d: (s.d || 0) + 1, nav: pos }, '');
    mostrarPagina();
  }
  function busqueda(q, donde) { if (!DONDE.some((x) => x[0] === donde)) donde = 'web'; return { tipo: 'buscar', q, donde, url: q ? urlWeb(q, donde) : '', titulo: q || DONDE.find((x) => x[0] === donde)[1] }; }
  function pagina(url) {
    if (url === 'antrax:videos') return busqueda('', 'videos'); if (url === 'antrax:mods') return busqueda('', 'mods');
    const g = deBuscar(url) || esBuscador(url); if (g) return busqueda(g.q, g.donde);
    if (new URL(url).origin === location.origin) { AX.toast('Ya estás en la app de AntraxCraft.'); return null; }
    if (esOficial(url)) { const x = new URL(url); return { tipo: 'web', ruta: x.pathname.replace(/(.)\/$/, '$1') + x.search, ancla: x.hash.slice(1), url: OFICIAL.slice(0, -1) + x.pathname + x.search, titulo: 'AntraxCraft' }; }
    const w = esWiki(url); if (w) return { tipo: 'lector', ...w, url, titulo: w.pagina.replace(/_/g, ' ') };
    const v = video(url); if (v) return { tipo: 'video', id: v, url, titulo: 'Video' };
    const m = /^https:\/\/modrinth\.com\/(?:mod|modpack|resourcepack|shader|datapack|plugin)\/([\w!@$()`.+,"\-']+)/.exec(url); if (m) return { tipo: 'mod', id: m[1], url, titulo: m[1] };
    return { tipo: CERRADOS.test(new URL(url).hostname) ? 'cerrado' : 'pagina', url, titulo: dominio(url) };
  }
  // Al entrar al navegador lo primero es la página oficial. La ventana privada empieza en el buscador.
  function empezar() { pila = [privado ? { tipo: 'inicio', titulo: 'Inicio' } : pagina(OFICIAL)]; pos = 0; }
  // Solo se usa si la persona lo pide en el menú; la app nunca sale por su cuenta.
  function abrirFuera(u) { if (confirm('Esto sale de AntraxCraft y abre el navegador de tu celular. ¿Continuar?')) window.open(u, '_blank', 'noopener,noreferrer'); }

  // ---------- Pantallas ----------
  function quitarMarco() { if (marco) { marco.remove(); marco = null; } }
  function cargando(si) { $('nv-carga').hidden = !si; }
  async function pedir(url, op, ms = 13000) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { return await fetch(url, { ...op, signal: c.signal, credentials: 'omit' }); } finally { clearTimeout(t); } }
  const conCuenta = () => !!(window.Social && Social.sesion());
  function mostrarPagina() {
    if (!montado) montar(); const p = actual(); if (!p) { empezar(); return mostrarPagina(); }
    const v = ++turno, c = $('nv-cuerpo'); quitarMarco(); c.replaceChildren(); c.scrollTop = 0; cargando(false); barra();
    if (p.tipo === 'inicio') return pintarInicio(c);
    if (p.tipo === 'historial') return pintarHistorial(c);
    if (p.tipo === 'buscar') { if (p.q) anotar(p); return pintarBusqueda(c, p, v); }
    if (p.tipo === 'web') return pintarOficial(c, p, v);
    if (p.tipo === 'lector') return pintarWiki(c, p, v);
    if (p.tipo === 'mod') return pintarMod(c, p, v);
    if (p.tipo === 'video') return pintarVideo(c, p, v);
    if (p.tipo === 'cerrado') { anotar(p); c.append(tarjeta(p, 'Este sitio pide su propia app o iniciar sesión, así que no se puede leer aquí.', true)); return; }
    pintarPagina(c, p, v);
  }
  // Aviso cuando algo no se puede mostrar. Siempre deja seguir dentro de la app.
  function tarjeta(p, texto, cerrado) {
    const k = el('section', 'panel nv-fuera'), i = el('span', 'nv-letra', (dominio(p.url)[0] || '?').toUpperCase()); i.style.background = colorDe(p.url);
    k.append(i, el('h3', '', dominio(p.url)), el('p', 'panel-sub', texto)); if (!cerrado) k.append(boton('Intentar otra vez', 'btn-madera', mostrarPagina));
    k.append(boton('Volver', cerrado ? 'btn-madera' : 'btn-vidrio', () => history.back())); return k;
  }
  function pintarVideo(c, p, v) {
    anotar(p); marco = el('iframe', 'nv-marco video'); marco.title = 'Video'; marco.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation'); marco.referrerPolicy = 'strict-origin-when-cross-origin'; marco.allow = 'fullscreen; encrypted-media; picture-in-picture; autoplay'; marco.allowFullscreen = true; if (privado) marco.credentialless = true;
    marco.src = `https://www.youtube-nocookie.com/embed/${p.id}?rel=0&playsinline=1&modestbranding=1`; const t = el('h3', 'nv-vtit', p.titulo === 'Video' ? '' : p.titulo); c.append(marco, t, boton('Buscar más videos', 'btn-vidrio', () => abrir('antrax:videos')));
  }

  // ----- Cualquier página: el servicio la trae y aquí se limpia -----
  async function pintarPagina(c, p, v) {
    if (!conCuenta()) { const k = el('section', 'panel nv-fuera'); k.append(el('h3', '', 'Inicia sesión para abrir páginas'), el('p', 'panel-sub', 'Con tu cuenta de AntraxCraft puedes leer cualquier página aquí. Minecraft Wiki, Wikipedia y los mods funcionan sin cuenta.'), boton('Iniciar sesión o crear cuenta', 'btn-madera', () => Nav.ir('cuenta'))); c.append(k); return; }
    cargando(true); const esp = el('p', 'vacio', `Abriendo ${dominio(p.url)}…`); c.append(esp); let d = null, motivo = 'red';
    try {
      const r = await pedir(ANTRAX.apiPremios.replace(/\/+$/, '') + '/nav/leer', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: p.url, token: Social.sesion().token }) });
      if ((r.headers.get('content-type') || '').startsWith('application/json')) { const j = await r.json(); if (v !== turno) return; motivo = j.motivo || (r.status === 404 ? 'servicio' : j.error ? 'error' : 'red'); if (j.error) motivo = r.status === 404 ? 'servicio' : 'texto:' + j.error; if (j.imagen) { p.url = j.url; esp.remove(); cargando(false); anotar(p); const im = el('img', 'nv-imagen'); im.src = j.url; im.alt = ''; im.referrerPolicy = 'no-referrer'; c.append(im); return; } }
      else if (r.ok) { const url = decodeURI(r.headers.get('x-pagina') || p.url), html = decodificar(await leerTope(r, 3500000), r.headers.get('x-tipo') || ''); if (v !== turno) return; const q = pagina(url); if (q && q.tipo !== 'pagina') { pila[pos] = q; mostrarPagina(); return; } p.url = url; d = preparar(html, url, /^text\/plain/.test(r.headers.get('x-tipo') || '')); if (!d) motivo = 'vacia'; }
    } catch { motivo = navigator.onLine ? 'lenta' : 'sinred'; }
    if (v !== turno) return;
    if (!d && ['negada', 'vacia', 'red', 'lenta', 'grande'].includes(motivo)) {      // hay sitios que solo funcionan con programas: se pide el texto ya extraído
      esp.textContent = 'Preparando la página…';
      try { const e = await Social.api('/nav/extraer', { url: p.url }); if (v !== turno) return; if (e.hay) d = { doc: limpiar(new DOMParser().parseFromString(deMarkdown(e.texto), 'text/html'), p.url), titulo: (/^#\s+(.+)$/m.exec(e.texto) || [])[1] || dominio(p.url) }; } catch { /* se avisa abajo */ }
      if (v !== turno) return;
    }
    esp.remove(); cargando(false);
    if (!d) { const T = { no_existe: 'Esa página ya no existe.', archivo: 'Es un archivo para descargar, no una página que se pueda leer.', sinred: 'No tienes conexión a internet.', servicio: 'El servicio del navegador aún no está actualizado. Avisa al equipo.', negada: 'El sitio no permite leer esta página.', lenta: 'La página tardó demasiado en responder.', vacia: 'Esta página solo funciona en su propio sitio.' }; c.append(tarjeta(p, motivo.startsWith('texto:') ? motivo.slice(6) : T[motivo] || 'No se pudo abrir esta página.', ['archivo', 'no_existe'].includes(motivo))); return; }
    p.titulo = d.titulo; barra(); anotar(p); ponerLector(c, d.titulo, d.doc.body.innerHTML, dominio(p.url), 'generico');
  }
  async function leerTope(r, max) { const l = r.body.getReader(), t = []; let n = 0; for (;;) { const { done, value } = await l.read(); if (done) break; t.push(value); n += value.length; if (n > max) { l.cancel().catch(() => undefined); break; } } const u = new Uint8Array(n); let o = 0; for (const x of t) { u.set(x, o); o += x.length; } return u; }
  function decodificar(u8, tipo) { const cab = new TextDecoder('latin1').decode(u8.subarray(0, 3000)), m = /charset=["']?([\w-]+)/i.exec(tipo) || /<meta[^>]+charset=["']?([\w-]+)/i.exec(cab); try { return new TextDecoder(m ? m[1] : 'utf-8').decode(u8); } catch { return new TextDecoder().decode(u8); } }
  const largo = (n) => n.textContent.replace(/\s+/g, ' ').trim().length;
  function preparar(html, url, plano) {
    if (plano) { const d = document.implementation.createHTMLDocument(''), q = d.createElement('pre'); q.textContent = html.slice(0, 400000); d.body.append(q); return { doc: d, titulo: dominio(url) }; }
    const doc = new DOMParser().parseFromString(html, 'text/html'), meta = (n) => (doc.querySelector(`meta[property="${n}"],meta[name="${n}"]`) || { content: '' }).content || '';
    const titulo = (meta('og:title') || doc.title || dominio(url)).replace(/\s+/g, ' ').trim().slice(0, 140), portada = meta('og:image'), base = doc.querySelector('base[href]'); let raiz = url; if (base) try { raiz = new URL(base.getAttribute('href'), url).href; } catch { /* se usa la dirección */ }
    // Videos incrustados: se convierten en un botón que los abre en el reproductor de la app
    for (const f of doc.querySelectorAll('iframe[src],iframe[data-src]')) { const id = video((f.getAttribute('data-src') || f.getAttribute('src') || '').replace('youtube-nocookie', 'youtube').replace(/^\/\//, 'https://')); if (id) { const a = doc.createElement('a'), im = doc.createElement('img'); a.href = 'https://www.youtube.com/watch?v=' + id; a.setAttribute('data-video', '1'); im.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; im.alt = 'Ver video'; a.append(im); f.replaceWith(a); } }
    doc.querySelectorAll('nav,footer,aside,form,dialog,template,noscript,[hidden],[role=navigation],[role=banner],[role=contentinfo],[role=dialog],[class*="cookie" i],[id*="cookie" i],[class*="consent" i],[class*="newsletter" i],[class*="advert" i],[class*="breadcrumb" i],[class*="social-share" i],.sr-only,.visually-hidden').forEach((n) => { if (n !== doc.body && n !== doc.documentElement) n.remove(); });
    doc.querySelectorAll('header').forEach((n) => { if (!n.closest('article,main')) n.remove(); });
    limpiar(doc, raiz); const total = largo(doc.body); let mejor = null, m = 0; for (const n of doc.querySelectorAll('article,main,[data-principal]')) { const t = largo(n); if (t > m) { m = t; mejor = n; } }
    if (mejor && (m > 700 || m > total * .45)) doc.body.replaceChildren(mejor);
    const h1 = doc.querySelector('h1'); if (h1 && largo(h1) && titulo.toLowerCase().includes(h1.textContent.trim().toLowerCase().slice(0, 40))) h1.remove();
    const fotos = doc.images.length; if (largo(doc.body) < 120 && fotos < 3) return null;
    if (!fotos && /^https?:/.test(portada)) { const im = doc.createElement('img'); im.src = portada.replace(/^http:/, 'https:'); doc.body.prepend(im); }
    return { doc, titulo };
  }
  // Deja solo contenido: fuera programas, estilos, formularios y cualquier atributo que no haga falta.
  const FUERA = 'script,style,link,meta,base,iframe,object,embed,form,input,button,select,textarea,svg,canvas,audio,video,source,track,map,noscript,template,dialog,math annotation';
  const DEJA = new Set(['href', 'src', 'alt', 'title', 'colspan', 'rowspan', 'id', 'start', 'data-video', 'loading']);
  function limpiar(doc, base, conClases) {
    for (const n of doc.querySelectorAll('main,[role=main],#content,#main-content,.entry-content,.post-content,.article-body')) n.setAttribute('data-principal', '');
    for (const n of doc.querySelectorAll('img')) { const g = n.getAttribute('data-src') || n.getAttribute('data-lazy-src') || n.getAttribute('data-original') || ((n.getAttribute('srcset') || n.getAttribute('data-srcset') || '').split(',')[0] || '').trim().split(/\s+/)[0], s = n.getAttribute('src') || ''; if (g && (!s || /^data:/.test(s) || /blank|placeholder|spacer|lazy/i.test(s))) n.setAttribute('src', g); }
    doc.querySelectorAll(FUERA).forEach((n) => n.remove());
    for (const n of doc.querySelectorAll('*')) {
      for (const at of [...n.attributes]) if (!DEJA.has(at.name) && at.name !== 'data-principal' && !(conClases && (at.name === 'class' || (at.name === 'style' && !/url|position|expression/i.test(at.value))))) n.removeAttribute(at.name);
      const h = n.getAttribute('href'); if (h !== null && h[0] !== '#') try { const u = new URL(h, base); if (/^https?:$/.test(u.protocol)) n.setAttribute('href', u.href); else n.removeAttribute('href'); } catch { n.removeAttribute('href'); }
      const s = n.getAttribute('src'); if (s !== null) try { const u = new URL(s, base); if (u.protocol === 'http:') u.protocol = 'https:'; if (u.protocol === 'https:' || /^data:image\/(png|jpe?g|gif|webp);/.test(s)) { n.setAttribute('src', u.href); n.setAttribute('loading', 'lazy'); } else n.remove(); } catch { n.remove(); }
    }
    return doc;
  }
  function deMarkdown(t) {
    const esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;'), linea = (x) => x.replace(/!\[([^\]]*)\]\((https?:[^\s)]+)[^)]*\)/g, '<img alt="$1" src="$2">').replace(/\[([^\]]+)\]\((https?:[^\s)]+)[^)]*\)/g, '<a href="$2">$1</a>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/__([^_]+)__/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<i>$2</i>').replace(/`([^`]+)`/g, '<code>$1</code>');
    const out = []; let lista = '', tabla = false, cod = false; const cierra = () => { if (lista) { out.push(`</${lista}>`); lista = ''; } if (tabla) { out.push('</table>'); tabla = false; } };
    for (const l of String(t).split(/\r?\n/)) {
      if (/^\s*```/.test(l)) { cierra(); out.push(cod ? '</pre>' : '<pre>'); cod = !cod; continue; } if (cod) { out.push(esc(l)); out.push('\n'); continue; }
      let m; if (!l.trim()) { cierra(); continue; }
      if ((m = /^\s*(#{1,6})\s+(.*)$/.exec(l))) { cierra(); out.push(`<h${Math.max(2, m[1].length)}>${linea(m[2])}</h${Math.max(2, m[1].length)}>`); }
      else if ((m = /^\s*([-*+]|\d+[.)])\s+(.*)$/.exec(l))) { const q = /\d/.test(m[1]) ? 'ol' : 'ul'; if (lista !== q) { cierra(); lista = q; out.push(`<${q}>`); } out.push(`<li>${linea(m[2])}</li>`); }
      else if (/^\s*\|.*\|\s*$/.test(l)) { if (!tabla) { cierra(); tabla = true; out.push('<table>'); } if (!/^[\s|:-]+$/.test(l)) out.push('<tr>' + l.trim().slice(1, -1).split('|').map((x) => `<td>${linea(x.trim())}</td>`).join('') + '</tr>'); }
      else if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l)) { cierra(); out.push('<hr>'); }
      else if ((m = /^\s*>\s?(.*)$/.exec(l))) { cierra(); out.push(`<blockquote>${linea(m[1])}</blockquote>`); }
      else { cierra(); out.push(/^\s*<\/?[a-z]/i.test(l) ? linea(l) : `<p>${linea(l)}</p>`); }
    } cierra(); if (cod) out.push('</pre>'); return out.join('');
  }

  // ----- Página oficial (antraxcraft.com): se ve con su propio diseño, sin programas, y no pide cuenta -----
  // El servicio la trae con sus estilos. La última copia queda guardada: se ve al instante y también sin conexión.
  const COPIAS = 'antraxcraft-web', memWeb = new Map(), llaveWeb = (r) => new URL('web-oficial/' + encodeURIComponent(r), location.href).href;
  async function copia(k, d) {
    if (d !== undefined) memWeb.set(k, d); else if (memWeb.has(k)) return memWeb.get(k);
    try { const c = await caches.open(COPIAS); if (d !== undefined) { await c.put(llaveWeb(k), new Response(JSON.stringify(d))); return d; } const r = await c.match(llaveWeb(k)); return r ? await r.json() : null; } catch { return null; }
  }
  async function bajarOficial(ruta) {
    const est = await copia('css'), r = await pedir(ANTRAX.apiPremios.replace(/\/+$/, '') + '/web', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ruta, css: est ? est.id : '' }) });
    const j = await r.json(); if (!j.ok) return { motivo: j.motivo || 'red' };
    const estilos = j.estilos || (est && est.id === j.css ? est.css : ''); if (j.estilos) await copia('css', { id: j.css, css: j.estilos });
    const d = { html: j.html, css: estilos }; await copia('p' + ruta, { html: j.html }); return d;
  }
  async function pintarOficial(c, p, v) {
    if (/^\/(soporte|admin)/.test(p.ruta)) { const s = p.ruta[1] === 's', k = tarjeta(p, s ? 'Para pedir ayuda usa Soporte, aquí mismo en la app.' : 'Esta parte es solo para el equipo y se abre en el navegador de tu celular o computadora.', true); if (s) k.insertBefore(boton('Ir a Soporte', 'btn-madera', () => Nav.ir('soporte')), k.lastChild); c.append(k); return; }
    const vieja = await copia('p' + p.ruta), est = vieja && await copia('css'); if (v !== turno) return; let puesta = '';
    if (vieja && est) { puesta = vieja.html + est.id; ponerOficial(c, p, vieja.html, est.css, v); }
    else { c.append(el('p', 'vacio', 'Abriendo antraxcraft.com…')); cargando(true); }
    let d; try { d = await bajarOficial(p.ruta); } catch { d = { motivo: navigator.onLine ? 'red' : 'sinred' }; }
    if (v !== turno) return; cargando(false);
    if (d.html) { const e = await copia('css'); if (v !== turno || puesta === d.html + (e || {}).id) return; if (!puesta || !marco || !marco.contentWindow || marco.contentWindow.scrollY < 40) ponerOficial(c, p, d.html, d.css, v); return; }
    if (puesta) return;
    c.replaceChildren(); const k = tarjeta(p, { no_existe: 'Esa página ya no existe.', sinred: 'No tienes conexión a internet.' }[d.motivo] || 'La página de AntraxCraft no respondió.'); k.append(boton('Ir al buscador', 'btn-vidrio', () => irA('inicio'))); c.append(k);
  }
  const CSS_OFICIAL = 'html{scroll-behavior:auto!important;scrollbar-width:none}html::-webkit-scrollbar{display:none}.skip-link,.beam [aria-haspopup=dialog],.warp,dialog{display:none!important}@media(max-height:690px){.gate-view,.hero-still{min-height:690px!important}}';
  function ponerOficial(c, p, html, css, v) {
    const doc = new DOMParser().parseFromString(html, 'text/html'); p.titulo = (doc.title || 'AntraxCraft').replace(/^ANTRAXCRAFT\s*\|\s*/i, '').replace(/\s*\|\s*ANTRAXCRAFT.*$/i, '').slice(0, 90); barra(); anotar(p);
    doc.querySelectorAll('script,style,link,meta,base,iframe,object,embed,noscript,template,title').forEach((n) => n.remove());
    for (const n of doc.querySelectorAll('*')) for (const a of [...n.attributes]) if (/^on|^(action|formaction|target|ping|nonce|srcdoc)$/i.test(a.name) || (/^(href|src|xlink:href)$/i.test(a.name) && /^\s*(javascript|data|vbscript):/i.test(a.value))) n.removeAttribute(a.name);
    estadoOficial(doc);
    const sube = marco ? 0 : null; quitarMarco(); c.replaceChildren(); marco = el('iframe', 'nv-marco'); marco.title = 'Página de AntraxCraft'; marco.setAttribute('sandbox', 'allow-same-origin'); marco.referrerPolicy = 'no-referrer'; const m = marco;
    m.srcdoc = `<!doctype html><html lang="es-MX" class="${doc.documentElement.className.replace(/[^\w -]/g, '')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';img-src https: data:;style-src 'unsafe-inline';font-src data:"><base href="${OFICIAL}"><style>${css.replace(/<\/style/gi, '')}</style><style>${CSS_OFICIAL}</style></head>${doc.body.outerHTML}</html>`;
    m.addEventListener('load', () => {
      const dc = m.contentDocument; if (!dc || v !== turno) return; const ir = (id) => { const t = id && dc.getElementById(id); if (t) t.scrollIntoView({ block: 'start', behavior: AX.reducido() ? 'auto' : 'smooth' }); return !!t; };
      dc.addEventListener('click', (e) => {
        const b = e.target.closest && e.target.closest('button'), a = e.target.closest && e.target.closest('a[href]');
        if (b) { const g = b.hasAttribute('aria-pressed') && b.parentElement; if (b.getAttribute('aria-haspopup')) { AX.vibrar(5); ir('mundo'); } else if (g) { const n = b.textContent.trim(); AX.vibrar(5); abrir(OFICIAL + 'noticias' + (/^tod[ao]s/i.test(n) ? '' : '?categoria=' + encodeURIComponent(n))); } return; }
        if (!a) return; e.preventDefault(); AX.vibrar(5); let u; try { u = new URL(a.getAttribute('href'), OFICIAL.slice(0, -1) + p.ruta); } catch { return; }
        if (esOficial(u.href) && u.hash && u.pathname + u.search === p.ruta && ir(decodeURIComponent(u.hash.slice(1)))) return;
        if (/\.(exe|msi|zip|jar)$/i.test(u.pathname)) { AX.toast('El launcher es para Windows. Descárgalo desde tu computadora en antraxcraft.com.'); return; }
        if (CERRADOS.test(u.hostname)) { abrirFuera(u.href); return; }
        abrir(u.href);
      });
      if (p.ancla && sube === null) { const t = dc.getElementById(p.ancla); if (t) t.scrollIntoView(); }
    });
    c.append(m);
  }
  // La página consulta el servidor con un programa; aquí se llena con lo que la app ya sabe. Si no hay dato, se quita el cartel.
  function estadoOficial(doc) {
    const caja = doc.querySelector('.status-strip'); if (!caja) return; const e = AX.servidor; if (!e) { (caja.closest('.status-shell') || caja).remove(); return; }
    for (const d of caja.children) { const s = d.querySelector('small'), b = d.querySelector('strong'); if (!s || !b) continue; const k = s.textContent.toUpperCase(); let x = null; if (k.includes('ESTADO')) x = e.enLinea ? 'En línea' : 'Apagado'; else if (k.includes('JUGADORES')) x = e.enLinea ? `${e.jugadores} / ${e.max}` : '0'; else if (k.includes('CONSULTA')) x = new Date(e.t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }); if (x === null) continue; const i = b.querySelector('i'); if (i) i.className = 'status-dot ' + (e.enLinea ? 'online' : 'offline'); b.replaceChildren(...(i ? [i] : []), x); }
  }

  // ----- Página de inicio -----
  function campoBuscar(valor, donde) {
    const f = el('form', 'nv-buscar'); const i = el('input', 'campo'); i.type = 'search'; i.enterKeyHint = 'go'; i.placeholder = 'Busca o escribe una dirección'; i.setAttribute('aria-label', 'Buscar o escribir una dirección'); i.value = valor || ''; i.autocapitalize = 'off'; i.spellcheck = false;
    const b = el('button', 'nv-ir'); b.type = 'submit'; b.setAttribute('aria-label', 'Ir'); b.append(icono('flecha', 20)); f.append(icono('lupa', 20), i, b);
    f.addEventListener('submit', (e) => { e.preventDefault(); if (i.value.trim()) { i.blur(); abrir(i.value, { desde: donde }); } }); return f;
  }
  function selectorDonde(p) {
    const s = el('div', 'filtros'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Dónde buscar'); const de = p ? p.donde : AX.leer('nav.donde', 'web');
    for (const [id, n] of DONDE) { const b = boton(n, 'chip', () => { AX.guardar('nav.donde', id); AX.vibrar(5); if (p) { Object.assign(p, busqueda(p.q, id)); mostrarPagina(); } else s.replaceWith(selectorDonde()); }); b.setAttribute('aria-pressed', String(id === de)); s.append(b); }
    return s;
  }
  function filaSitio(x, alQuitar) {
    const f = el('div', 'nv-fila'), b = boton('', 'nv-sitio', () => abrir(x.u)), l = el('span', 'nv-letra', (dominio(x.u)[0] || '?').toUpperCase()), t = el('span', 'nv-tx');
    l.style.background = x.c || colorDe(x.u); t.append(el('b', '', x.n || x.t), el('small', '', dominio(x.u) + (x.t && !x.c && typeof x.t === 'number' ? ', ' + new Date(x.t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }) : ''))); b.append(l, t); f.append(b);
    if (alQuitar) { const q = boton('', 'nv-x', alQuitar, 'Quitar ' + (x.n || x.t)); q.append(icono('cerrar', 18)); f.append(q); } return f;
  }
  function pintarInicio(c) {
    const h = el('div', 'nv-hero'); h.append(el('h2', '', privado ? 'Ventana privada' : 'Navegador'), el('p', '', privado ? 'Lo que veas aquí no se guarda en tu historial. Al salir de la ventana privada se olvida todo.' : 'Busca y lee páginas, videos y mods sin salir de AntraxCraft.'), campoBuscar(), selectorDonde()); c.append(h);
    if (privado) { c.append(boton('Salir de la ventana privada', 'btn-vidrio', () => cambiarPrivado(false))); return; }
    const fav = el('section', 'panel'); fav.append(el('h3', '', 'Favoritos')); const g = el('div', 'nv-favs');
    for (const x of favVista()) { const b = boton('', 'nv-fav', () => abrir(x.u)), l = el('span', 'nv-letra', x.i ? '' : (x.t[0] || '?').toUpperCase()); if (x.i) l.append(icono(x.i, 26)); l.style.background = x.c || colorDe(x.u); b.append(l, el('span', '', x.t)); g.append(b); }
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
  function resultado(x) {
    const b = boton('', 'nv-resultado' + (x.img ? ' con-img' : ''), () => abrir(x.u, { titulo: x.t })); if (x.img) { const im = el('img'); im.src = x.img; im.alt = ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.addEventListener('error', () => im.remove()); b.append(im); }
    const t = el('span', 'nv-rt'); if (x.sitio !== '') t.append(el('small', '', x.sitio || dominio(x.u))); t.append(el('b', '', x.t)); if (x.d) t.append(el('span', '', x.d)); b.append(t); return b;
  }
  async function enWiki(q, id, n) { const w = WIKIS[id], x = await pedir(`${w.base}${w.api}?action=query&list=search&srlimit=${n}&format=json&origin=*&srsearch=${encodeURIComponent(q)}`, {}); return (await x.json()).query.search.map((y) => ({ u: w.base + w.pag + encodeURIComponent(y.title.replace(/ /g, '_')), t: y.title, d: new DOMParser().parseFromString(y.snippet, 'text/html').body.textContent + '…', sitio: w.nombre })); }
  async function pintarBusqueda(c, p, v) {
    c.append(campoBuscar(p.q, p.donde), selectorDonde(p)); if (!p.q) { if (p.donde === 'mods') c.append(el('p', 'nota', 'Los más descargados')); else { c.append(el('p', 'vacio', p.donde === 'videos' ? 'Escribe qué video quieres ver.' : 'Escribe qué quieres buscar.')); return; } }
    cargando(true); const l = el('section', 'panel nv-res'), nota = el('p', 'nota'); let r = [], imgs = [], aviso = '';
    try {
      if (p.donde === 'minecraft' || p.donde === 'wikipedia') r = (await enWiki(p.q, p.donde, 20)).map((x) => ({ ...x, sitio: '' }));
      else if (p.donde === 'mods') { const j = await (await pedir(`https://api.modrinth.com/v2/search?limit=20&index=${p.q ? 'relevance' : 'downloads'}&query=${encodeURIComponent(p.q)}`, {})).json(); r = j.hits.map((m) => ({ u: `https://modrinth.com/${m.project_type}/${m.slug}`, t: m.title, d: m.description, img: m.icon_url, sitio: `${AX.formato(m.downloads)} descargas` })); }
      else {
        let d = null; if (conCuenta()) try { d = await Social.api('/nav/buscar', { q: p.q, donde: p.donde }); } catch (e) { aviso = e.message; } if (v !== turno) return;
        if (d && d.hay) { r = d.resultados; imgs = d.imagenes || []; if (p.donde === 'videos') r = r.map((x) => ({ ...x, id: video(x.u) })).filter((x) => x.id).map((x) => ({ u: x.u, t: x.t.replace(/ - YouTube$/, ''), d: x.d, img: `https://i.ytimg.com/vi/${x.id}/mqdefault.jpg`, sitio: 'YouTube' })); }
        else if (p.donde === 'videos') aviso = conCuenta() ? 'La búsqueda de videos no está disponible ahora mismo. Inténtalo más tarde o pega el enlace de un video arriba.' : 'Inicia sesión para buscar videos, o pega el enlace de uno arriba.';
        else { const [a, b] = await Promise.all([enWiki(p.q, 'minecraft', 8).catch(() => []), enWiki(p.q, 'wikipedia', 8).catch(() => [])]); for (let i = 0; i < 8; i++) { if (a[i]) r.push(a[i]); if (b[i]) r.push(b[i]); } aviso = conCuenta() ? 'La búsqueda en toda la web no está disponible ahora mismo. Estos son los resultados de las wikis.' : 'Inicia sesión para buscar en toda la web. Estos son los resultados de las wikis.'; }
      }
    } catch { aviso = 'No se pudo buscar. Revisa tu conexión e inténtalo de nuevo.'; }
    if (v !== turno) return; cargando(false); if (aviso) { nota.textContent = aviso; c.append(nota); }
    if (imgs.length) { const f = el('div', 'nv-fotos'); for (const u of imgs) { const b = boton('', '', () => { const g = el('div', 'visor'), im2 = el('img'); im2.src = u; im2.referrerPolicy = 'no-referrer'; im2.alt = ''; g.append(im2); const cw = window.Aero && Aero.atras(() => g.remove()); g.addEventListener('click', () => { g.remove(); if (cw) cw.destroy(); }); $('telefono').append(g); }, 'Ver imagen'), im = el('img'); im.src = u; im.alt = ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.addEventListener('error', () => b.remove()); b.append(im); f.append(b); } c.append(f); }
    if (r.length) { for (const x of r) l.append(resultado(x)); c.append(l); } else if (!aviso) c.append(el('p', 'vacio', `No encontré nada sobre «${p.q}». Prueba con otras palabras.`));
  }
  async function pintarMod(c, p, v) {
    cargando(true); let d; try { d = await (await pedir('https://api.modrinth.com/v2/project/' + encodeURIComponent(p.id), {})).json(); } catch { if (v === turno) { cargando(false); c.append(tarjeta(p, 'No se pudo abrir. Revisa tu conexión.')); } return; }
    if (v !== turno) return; cargando(false); if (!d.title) { c.append(tarjeta(p, 'Ese mod no existe.', true)); return; } p.titulo = d.title; barra(); anotar(p); const e = (x) => String(x || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const doc = limpiar(new DOMParser().parseFromString(`${d.icon_url ? `<p><img src="${e(d.icon_url).replace(/"/g, '')}" width="96"></p>` : ''}<p><b>${e(d.description)}</b></p><table><tr><th>Versiones</th><td>${e((d.game_versions || []).slice(-6).reverse().join(', '))}</td></tr><tr><th>Cargadores</th><td>${e((d.loaders || []).join(', '))}</td></tr><tr><th>Descargas</th><td>${AX.formato(d.downloads || 0)}</td></tr></table>${deMarkdown(d.body || '')}`, 'text/html'), p.url);
    ponerLector(c, d.title, doc.body.innerHTML, 'Modrinth', 'generico');
  }

  // ----- Lector: artículos de las wikis con el diseño de la app. Sin guiones ni rastreadores. -----
  const CSS_LECTOR = `:root{color-scheme:dark}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;padding:6px 18px 90px;background:#181026;color:#f3e9dc;font:17px/1.62 Figtree,system-ui,sans-serif;overflow-wrap:anywhere}
h1,h2,h3,h4{font-family:Grenze,Georgia,serif;font-weight:600;line-height:1.12;color:#fff4e2;margin:1.5em 0 .5em}h1{font-size:36px;margin:.4em 0 .5em}h2{font-size:28px;border-bottom:1px solid #ffffff24;padding-bottom:6px}h3{font-size:22px}a{color:#ffc873;text-underline-offset:3px;text-decoration-color:#ffc87366}a.new{color:#e58f86}
img,video{max-width:100%;height:auto}img.pixel-image,.pixel-image img,.invslot img,.sprite{image-rendering:pixelated}figure{margin:16px 0}figcaption,.thumbcaption,.gallerytext{font-size:14px;color:#cdbfd6}
table{display:block;max-width:100%;overflow-x:auto;border-collapse:collapse;margin:16px 0;font-size:15px;background:#ffffff08!important;color:inherit!important;border-radius:12px;width:auto!important;float:none!important}th,td{border:1px solid #ffffff1f!important;padding:7px 10px;text-align:left;background:none!important;color:inherit!important}th{background:#ffffff12!important}td,th{overflow-wrap:normal;word-break:normal}html,body{overflow-x:hidden;max-width:100%}.history-json,.load-page,.hidden-alt-text{display:none!important}caption{padding:8px;font-weight:600}
.infobox,.notaninfobox,aside{float:none!important;width:100%!important;max-width:100%!important;margin:12px 0!important;padding:12px;background:#ffffff0b!important;border:1px solid #ffffff1f!important;border-radius:16px;color:inherit!important}.infobox-imagearea,.infobox-image{text-align:center}
ul.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;padding:0;list-style:none}ul.gallery li,ul.gallery li div{width:auto!important;height:auto!important;margin:0!important}
.navbox,.mw-editsection,.noprint,.mbox-small,#toc,.toc,.mw-empty-elt,.hatnote.searchaux,.navigation-not-searchable img,script,noscript,.mw-indicators,.portalbox,.sistersitebox{display:none!important}.collapsible-block,.mf-section-0,section{display:block!important}
[style*="background"]{background:none!important}blockquote{margin:16px 0;padding:2px 16px;border-left:3px solid #ffb347}pre,code{white-space:pre-wrap;background:#0b0617;border-radius:8px;padding:2px 6px;font-size:14px}hr{border:0;border-top:1px solid #ffffff24}.fte{clear:both;margin-top:36px;padding-top:14px;border-top:1px solid #ffffff24;font-size:14px;color:#cdbfd6}
body.generico{padding-top:12px}body.generico img{display:block;margin:16px auto;border-radius:14px}body.generico p img,body.generico li img,body.generico td img,body.generico a img{display:inline-block;margin:4px 0}body.generico h1{font-size:32px}a[data-video]{position:relative;display:block;margin:18px 0}a[data-video] img{width:100%;margin:0!important}a[data-video]::after{content:'▶';position:absolute;inset:0;margin:auto;width:68px;height:68px;border-radius:50%;display:grid;place-items:center;font-size:28px;color:#fff;background:#d92c2ce6}`;
  async function pintarWiki(c, p, v) {
    const w = WIKIS[p.wiki]; cargando(true); let d;
    try { const r = await pedir(`${w.base}${w.api}?action=parse&prop=text%7Cdisplaytitle&redirects=1&disableeditsection=1&disabletoc=1&mobileformat=1&format=json&origin=*&page=${encodeURIComponent(p.pagina)}`, {}, 20000); d = await r.json(); } catch { if (v === turno) { cargando(false); c.append(tarjeta(p, 'No se pudo abrir el artículo. Revisa tu conexión.')); } return; }
    if (v !== turno) return; cargando(false);
    if (!d.parse) { c.append(tarjeta(p, 'Ese artículo no existe.', true)); return; }
    p.titulo = d.parse.title; barra(); anotar(p);
    const doc = limpiar(new DOMParser().parseFromString(d.parse.text['*'], 'text/html'), w.base + w.pag, true);
    ponerLector(c, d.parse.title, doc.body.innerHTML, `${w.nombre}, con licencia Creative Commons (${p.wiki === 'minecraft' ? 'BY-NC-SA' : 'BY-SA'})`, 'wiki', p.ancla);
  }
  // El contenido ya limpio se muestra en un cuadro sin permiso para ejecutar nada.
  function ponerLector(c, titulo, html, fuente, clase, ancla) {
    const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'), v = turno;
    const fuentes = ['grenze', 'figtree'].map((f) => `@font-face{font-family:${f[0].toUpperCase() + f.slice(1)};src:url(${new URL(`fonts/${f}.woff2`, location.href).href}) format('woff2');font-weight:300 900}`).join('');
    marco = el('iframe', 'nv-marco'); marco.title = 'Página'; marco.setAttribute('sandbox', 'allow-same-origin'); marco.referrerPolicy = 'no-referrer'; const m = marco;
    m.srcdoc = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src 'none';img-src https: data:;style-src 'unsafe-inline';font-src ${location.origin}"><meta name="referrer" content="no-referrer"><style>${fuentes}${CSS_LECTOR}</style></head><body class="${clase}"><h1>${esc(titulo)}</h1>${html}<p class="fte">Fuente: ${esc(fuente)}</p></body></html>`;
    m.addEventListener('load', () => {
      const dc = m.contentDocument; if (!dc || v !== turno) return;
      dc.addEventListener('click', (e) => {
        const a = e.target.closest && e.target.closest('a[href]'); if (!a) return; e.preventDefault(); const h = a.getAttribute('href');
        if (h[0] === '#') { let id = h.slice(1); try { id = decodeURIComponent(id); } catch { /* tal cual */ } const t = dc.getElementById(id); if (t) t.scrollIntoView({ block: 'start' }); return; }
        if (/\/(File|Archivo|Special|Especial):/i.test(h)) return; AX.vibrar(5); abrir(a.href);
      });
      dc.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);
      if (ancla) { const t = dc.getElementById(ancla); if (t) t.scrollIntoView(); }
    });
    c.append(m);
  }

  // ---------- Barras ----------
  function montar() {
    montado = true; const r = $('navegador-contenido'); r.id = 'nv-raiz';
    const cab = el('div', 'nv-cab'), dir = boton('', 'nv-dir', editarDir, 'Buscar o escribir una dirección'); dir.id = 'nv-dir';
    const x = boton('', 'icono-btn', () => { AX.vibrar(6); Nav.cerrarNavegador(base); }, 'Cerrar el navegador'), m = boton('', 'icono-btn', menu, 'Opciones del navegador'); x.append(icono('cerrar', 20)); m.append(icono('mas', 22)); cab.append(x, dir, m);
    const carga = el('div', 'nv-carga'); carga.id = 'nv-carga'; carga.hidden = true; const cu = el('div', 'nv-cuerpo'); cu.id = 'nv-cuerpo';
    const pie = el('div', 'nv-pie'); for (const [id, ic, et, f] of [['atras', 'volver', 'Atrás', () => history.back()], ['ade', 'adelante', 'Adelante', () => history.forward()], ['casa', 'inicio', 'Buscador y favoritos', () => { if ((actual() || {}).tipo !== 'inicio') irA('inicio'); }], ['fav', 'novedad', 'Guardar en favoritos', alternarFav], ['his', 'historial', 'Historial', () => { if ((actual() || {}).tipo !== 'historial') irA('historial'); }]]) { const b = boton('', 'nv-btn', () => { AX.vibrar(5); f(); }, et); b.id = 'nv-' + id; b.append(icono(ic, 23)); pie.append(b); }
    r.append(cab, carga, cu, pie);
  }
  function barra() {
    const p = actual() || {}, d = $('nv-dir'); d.replaceChildren(icono(privado ? 'privado' : p.url ? 'bloqueo' : 'lupa', 16), el('span', '', p.tipo === 'buscar' ? p.q || p.titulo : p.url ? dominio(p.url) + (p.titulo && p.titulo !== dominio(p.url) ? '  ' + p.titulo : '') : privado ? 'Ventana privada' : 'Busca o escribe una dirección'));
    $('nv-raiz').classList.toggle('privado', privado); $('nv-raiz').classList.toggle('con-pagina', ['lector', 'mod', 'pagina', 'web'].includes(p.tipo));
    $('nv-fav').classList.toggle('si', !!p.url && esFav(p.url)); $('nv-fav').setAttribute('aria-pressed', String(!!p.url && esFav(p.url))); $('nv-fav').disabled = !p.url; $('nv-ade').disabled = pos >= pila.length - 1;
  }
  function editarDir() {
    const p = actual() || {}, f = campoBuscar(p.tipo === 'buscar' ? p.q : /^http/.test(p.url || '') ? p.url : ''), h = AX.hoja('Buscar o ir a', [f, selectorDonde()]), i = f.querySelector('input'); f.addEventListener('submit', () => h.cerrar());
    const s = el('div'); h.caja.append(s); i.addEventListener('input', () => { s.replaceChildren(); const q = i.value.trim().toLowerCase(); if (q.length < 2 || privado) return; const ya = new Set(); for (const x of [...favoritos().map((y) => ({ u: y.u, n: y.t })), ...historial()]) { if (ya.has(x.u) || !(x.n + ' ' + x.u).toLowerCase().includes(q)) continue; ya.add(x.u); const n = filaSitio(x); n.addEventListener('click', () => h.cerrar()); s.append(n); if (ya.size > 4) break; } });
    setTimeout(() => { i.focus(); i.select(); }, 60);
  }
  function cambiarPrivado(si) {
    privado = si; quitarMarco(); AX.vibrar(12); empezar(); const s = history.state || {}; history.replaceState({ ...s, nav: 0 }, ''); mostrarPagina(); AX.toast(si ? 'Ventana privada: no se guarda el historial' : 'Volviste a la ventana normal');
  }
  function menu() {
    const p = actual() || {}, ops = [], op = (ic, t, f) => { const b = boton('', 'op-hoja', () => { h.cerrar(); f(); }); b.append(icono(ic, 21), el('span', '', t)); ops.push(b); };
    if (/^http/.test(p.url || '')) {
      op('refrescar', 'Volver a cargar', mostrarPagina); if (conCuenta()) op('mensajes', 'Enviar a un contacto o grupo', () => Social.compartir(p.url));
      op('copiar', 'Copiar enlace', async () => { try { await navigator.clipboard.writeText(p.url); AX.toast('Enlace copiado'); } catch { AX.toast(p.url); } });
    }
    op('historial', 'Historial', () => irA('historial')); op('privado', privado ? 'Salir de la ventana privada' : 'Ventana privada', () => cambiarPrivado(!privado)); if (/^http/.test(p.url || '')) op('fuera', 'Abrir fuera de AntraxCraft', () => abrirFuera(p.url));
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
    if (s.app === 'navegador' && s.nav === undefined) { if (llega) { pila = [llega]; pos = 0; } else empezar(); base = Math.max(0, (s.d || 1) - 1); history.replaceState({ ...s, nav: 0 }, ''); } else if (s.app === 'navegador' && pila[s.nav]) pos = s.nav;
    llega = null;
    mostrarPagina();
  }
  window.Navegador = { abrir, soltar() { turno++; quitarMarco(); }, alMostrar, interpretar, esPrivado: () => privado, _estado: () => ({ pila, pos }) };
})();
