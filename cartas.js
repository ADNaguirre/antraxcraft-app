// Cartas de Antrax: cartas coleccionables (dibujos en arte_cartas.js, la mesa en duelo.js). Sobres con puntos, álbum, mazos, campaña contra la IA y duelos de mazos.
// El servidor guarda la colección, abre los sobres y comprueba las partidas; esta pantalla solo las muestra y las juega.
// Todo lo que escriben las personas se pinta con textContent.
(() => {
  'use strict';
  const { el, icono } = AX;
  const M = window.MotorCartas;
  const $ = (id) => document.getElementById(id);
  const api = (ruta, cuerpo) => window.Social.api(ruta, { v: M.REGLAS, ...(cuerpo || {}) });   // v: esta app conoce las reglas 2 y las cartas de bonificación
  const sesion = () => (window.Social ? Social.sesion() : null);
  const estadoSoc = () => (window.Social ? Social.estado() : { verificada: false });
  const boton = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; if (f) b.addEventListener('click', f); return b; };
  const panel = (t, s) => { const p = el('section', 'panel'); if (t) p.append(el('h3', '', t)); if (s) p.append(el('p', 'panel-sub', s)); return p; };
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  const ELEM = { T: 'Tierra', F: 'Fuego', A: 'Agua', R: 'Redstone', E: 'Ender', N: 'Neutral' };
  const RAREZA = { C: 'Común', U: 'Poco común', R: 'Rara', E: 'Épica', L: 'Legendaria' };
  const ORDEN_R = { C: 0, U: 1, R: 2, E: 3, L: 4 };
  const TIPO = { c: 'Criatura', h: 'Hechizo', e: 'Equipo', t: 'Terreno', x: 'Trampa' };
  const svg = (d, t, color) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('fill', color || 'currentColor'); if (t) { s.setAttribute('width', t); s.setAttribute('height', t); } s.innerHTML = d; return s; };
  // Dibujos de los elementos, de los tipos y de las habilidades
  const DE = { T: ['#7ad66a', '<path d="M20 3C9 3 4 8 4 15c0 1 .2 2 .5 3L3 21l1.5 1 2-3c7 2 14-3 13.500-16zM8 16c2-4 5-7 8-8-3 2-5 5-6 8z"/>'], F: ['#ff8a3d', '<path d="M13 2c1 4-3 5-4 9-1-1-1.500-2-1.500-3C5 10 4 13 4 15a8 8 0 0 0 16 0c0-5-5-7-7-13zm-1 19a3.500 3.500 0 0 1-3.500-3.500c0-2 2-3 3-5 2 2 4 3 4 5A3.500 3.500 0 0 1 12 21z"/>'], A: ['#5cc8ff', '<path d="M12 2s7 8 7 13a7 7 0 0 1-14 0c0-5 7-13 7-13zM8 15a4 4 0 0 0 4 4v-2a2 2 0 0 1-2-2z"/>'], R: ['#ff5a66', '<path d="M14 2L4 14h6l-2 8 12-13h-7z"/>'], E: ['#b98cff', '<path d="M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm0-6.500c-.7 0-1 1.100-1 2.500s.3 2.500 1 2.500 1-1.100 1-2.500-.3-2.500-1-2.500z"/>'], N: ['#ffd36a', '<path d="M12 2l3 7 7 .6-5.300 4.700L18.300 22 12 18l-6.300 4 1.600-7.700L2 9.600 9 9z"/>'] };
  const DT = { h: '<path d="M12 1l2.500 7.500L22 11l-7.500 2.500L12 21l-2.500-7.500L2 11l7.500-2.500z"/>', e: '<path d="M4 3l9 9 2-2 2 2-2.500 2.500L20 20l-2 2-5.500-5.500L10 19l-2-2 2-2-7-9z"/>', t: '<path d="M1 20L9 6l5 8 3-4 6 10z"/>', x: '<path d="M2 14h20v3H2zM3 13l2-6 2 6zm5 0l2-6 2 6zm5 0l2-6 2 6zm4 0l2-6 2 6z"/>' };
  const HAB = {
    provocar: ['Provocar', 'El rival tiene que vencerla antes de atacar lo demás.', '#8ae6ff', '<path d="M12 2l9 3v6c0 6-4 9-9 11-5-2-9-5-9-11V5z"/>'], veloz: ['Veloz', 'Puede atacar en cuanto llega.', '#ffe45c', '<path d="M3 6l8 6-8 6zm9 0l9 6-9 6z"/>'],
    escudo: ['Escudo', 'Detiene el primer golpe que reciba.', '#bfe9ff', '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3.500a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13z"/>'], vampirismo: ['Vampirismo', 'El daño que hace cura a tu base.', '#ff7f9a', '<path d="M12 21S2 14 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 6-10 13-10 13z"/>'],
    entrada: ['Al entrar', 'Hace algo en cuanto la juegas; su texto dice qué.', '#a8f0c4', '<path d="M10 2h4v10h5l-7 8-7-8h5z"/>'], muerte: ['Al morir', 'Hace algo cuando cae; su texto dice qué.', '#d9c8ff', '<path d="M12 2a9 9 0 0 0-5 16.500V22h3v-2h1v2h2v-2h1v2h3v-3.500A9 9 0 0 0 12 2zM8.500 13a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm7 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"/>']
  };
  const claveHab = (h) => { const k = h.split(':')[0]; return HAB[k] ? k : k.split('_')[0]; };
  const iconoElem = (e, t) => { const s = svg(DE[e][1], t, DE[e][0]); s.classList.add('ie'); return s; };
  function glosario(c) {   // de una carta, o todas
    const ks = c ? [...new Set([...(c.h || []).map(claveHab), ...(c.t === 'e' ? (c.f.split('/')[2] || '').split('+').filter(Boolean).map(claveHab) : [])])] : Object.keys(HAB), l = el('ul', 'ct-glos');
    for (const k of ks) if (HAB[k]) { const i = el('li'), t = el('span'); t.append(el('b', '', HAB[k][0] + ': '), HAB[k][1]); i.append(svg(HAB[k][3], 20, HAB[k][2]), t); l.append(i); } return l;
  }

  let CAT = [], MAPA = {}, cargadoCat = null, E = null, vivo = true;

  async function catalogo() {
    if (CAT.length) return;
    if (!cargadoCat) cargadoCat = fetch('cartas.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('No se pudo cargar el catálogo de cartas.'); return r.json(); });
    CAT = await cargadoCat; MAPA = {}; for (const c of CAT) MAPA[c.i] = c; M.usar(CAT);
  }

  // ---------------------------------------------------------------- arte
  const FICHA = { i: 'TOKEN', e: 'N', r: 'C', t: 'c' };
  const arte = (c) => window.ArteCartas.dibujar(c || FICHA);
  function imgArte(c) { const i = el('img', 'c-img'); i.src = arte(c); i.alt = ''; i.draggable = false; return i; }

  // ---------------------------------------------------------------- cartas
  function textoHab(c) { return c.x || ''; }
  function cartaEl(c, o) {
    o = o || {};
    const d = el('div', `carta t-${c.t} e-${c.e} r-${c.r}` + (o.peq ? ' peq' : '') + (o.hueco ? ' hueco' : '') + ((c.x || '').length > 78 ? ' larga' : '') + ((c.x || '').length > 150 ? ' muy' : '')); d.dataset.id = c.i;
    d.setAttribute('role', 'img');
    d.setAttribute('aria-label', `${c.n}. ${TIPO[c.t]} de ${ELEM[c.e]}, ${RAREZA[c.r].toLowerCase()}. Cuesta ${c.c}. ${c.t === 'c' ? `Ataque ${c.a}, vida ${c.v}. ` : ''}${c.x || ''}`);
    const coste = el('span', 'c-coste', String(c.c)), nom = el('b', 'c-nombre', c.n), art = el('div', 'c-arte'); art.append(imgArte(c));
    const tipo = el('span', 'c-tipo'); tipo.append(iconoElem(c.e), el('span', '', (c.h || []).length > 2 ? ELEM[c.e] : `${TIPO[c.t]} · ${ELEM[c.e]}`)); const hs = el('span', 'c-habs'); for (const k of new Set((c.h || []).map(claveHab))) hs.append(svg(HAB[k][3], 0, HAB[k][2])); if (DT[c.t]) hs.append(svg(DT[c.t], 0, '#ffe9a8')); tipo.append(hs);
    const tx = el('p', 'c-texto', textoHab(c) || ''); const lore = el('p', 'c-lore', c.d || '');
    d.append(coste, nom, art, tipo, tx, lore);
    if (c.t === 'c') art.append(el('span', 'c-a', String(c.a)), el('span', 'c-v', String(c.v)));
    const gema = el('span', 'c-gema'); gema.title = RAREZA[c.r]; d.append(gema);
    if (o.cant) d.append(el('span', 'c-cant', '×' + o.cant));
    if (o.nueva) d.append(el('span', 'c-nueva', 'Nueva'));
    return d;
  }
  // criatura o carta pequeña para el campo y la mano
  function miniEl(c, o) {
    o = o || {};
    const d = el('div', `mini t-${c.t} e-${c.e} r-${c.r}` + (o.cl ? ' ' + o.cl : '')); d.dataset.id = c.i;
    const art = el('div', 'm-arte'); art.append(imgArte(c)); d.append(art);
    if (o.mano) d.append(el('span', 'm-coste', String(c.c)));
    if (c.t === 'c') {
      d.append(el('span', 'm-a', String(o.atq != null ? o.atq : c.a)), el('span', 'm-v' + (o.vida != null && o.vida < o.max ? ' herida' : ''), String(o.vida != null ? o.vida : c.v)));
      habilidades(d, o.hab || c.h || []);
    } else { const t = el('span', 'm-hech'); t.append(svg(DT[c.t], 0)); d.append(t); }
    if (!o.mano) { const e = el('span', 'm-el'); e.append(iconoElem(c.e)); d.append(e); } else d.append(el('span', 'm-nom', c.n));
    return d;
  }

  function habilidades(d, hab) { let hs = d.querySelector('.m-hab'); if (!hs) { hs = el('span', 'm-hab'); d.append(hs); } hs.replaceChildren(...[...new Set(hab.map(claveHab))].filter((k) => HAB[k]).slice(0, 4).map((k) => { const i = el('i'); i.style.color = HAB[k][2]; i.append(svg(HAB[k][3], 0)); return i; })); }

  // ---------------------------------------------------------------- estado y vista
  let regalo = null;
  async function cargarEstado() { E = await api('/cartas/estado'); if (E.regalo) regalo = E.regalo; return E; }
  let tab = 'sobres', filtro = { e: '', r: '', v: 'todas', t: '', q: '', o: 'elemento' }, edicion = null;
  const TABS = [['sobres', 'Sobres'], ['album', 'Álbum'], ['mazos', 'Mazos'], ['jugar', 'Jugar']];

  let porAbrir = 0;   // batalla que pidió una notificación
  async function alMostrar(n) { if (n === 'cartas') { vivo = true; await pintar(); } else { vivo = false; dejarMesa(); } }
  function abrirBatalla(id) { document.querySelectorAll('.aviso-flota').forEach((x) => x.remove()); porAbrir = Number(id) || 0; if (!porAbrir) tab = 'jugar'; if (Nav.actual() === 'cartas') { if (mesaId && mesaId === porAbrir) return; vivo = true; pintar(); } else Nav.ir('cartas'); }
  async function pintar() {
    const raiz = $('cartas-contenido'); if (!raiz) return;
    dejarMesa(); raiz.replaceChildren();
    if (!sesion()) { const p = panel('Inicia sesión', 'Tu colección se guarda en tu cuenta.'); p.append(boton('Iniciar sesión o crear cuenta', 'btn-madera', () => Nav.ir('cuenta'))); raiz.append(p); return; }
    if (!estadoSoc().verificada) { const p = panel('Verifica tu nombre', 'Se hace una sola vez, con /celular en el juego.'); p.append(boton('Ir a Perfil', 'btn-vidrio chico', () => Nav.ir('cuenta'))); raiz.append(p); return; }
    raiz.append(el('p', 'vacio', 'Cargando…'));
    try { await Promise.all([catalogo(), cargarEstado()]); } catch (e) { raiz.replaceChildren(el('p', 'form-msg mal', e.message)); return; }
    if (porAbrir) { const id = porAbrir; porAbrir = 0; abrirMesa(id); return; }
    marco(); darRegalo();
  }
  function darRegalo() {
    if (!regalo) return; const g = regalo; regalo = null; const v = Duelo.ventana('¡Cartas nuevas para ti!'); v.caja.classList.add('ct-regalo');
    v.caja.append(el('p', 'nota', 'Llegaron el equipo, los terrenos y las trampas. Te regalamos estas para que las pruebes; ya están en tu álbum.')); const f = el('div', 'ct-reveal'); for (const [id, n] of Object.entries(g)) if (MAPA[id]) f.append(cartaEl(MAPA[id], { peq: true, cant: n })); v.caja.append(f);
    const b = el('div', 'ct-acc-fila'); b.append(boton('Ver cómo se juega', 'btn-vidrio', () => { v.cerrar(); Duelo.ayuda(); }), boton('Ir a mis mazos', 'btn-madera', () => { v.cerrar(); tab = 'mazos'; marco(); })); v.caja.append(b); if (AX.confeti) AX.confeti();
  }
  function marco() {
    dejarMesa();
    const raiz = $('cartas-contenido'); raiz.replaceChildren(); if (!E) return;
    const cab = el('div', 'ct-cab');
    const mk = (v, t, cl) => { const s = el('span', 'ct-dato ' + (cl || '')); s.append(el('b', '', typeof v === 'number' ? AX.formato(v) : v), el('small', '', t)); return s; };
    cab.append(mk(E.puntos, 'puntos'), mk(E.polvo, 'polvo', 'polvo'), mk(Object.keys(E.col).filter((i) => MAPA[i]).length + '/' + CAT.length, 'cartas', ''));
    const tabs = el('div', 'filtros ct-tabs'); tabs.setAttribute('role', 'tablist');
    for (const [id, n] of TABS) { const b = boton(n, 'chip', () => { tab = id; marco(); }); b.setAttribute('role', 'tab'); b.setAttribute('aria-pressed', String(id === tab)); b.setAttribute('aria-selected', String(id === tab)); if (id === 'jugar' && estadoSoc().cartas) b.append(el('span', 'chip-n', String(estadoSoc().cartas))); tabs.append(b); }
    const cont = el('div', 'ct-cont'); raiz.append(cab, tabs, cont);
    ({ sobres: pintarSobres, album: pintarAlbum, mazos: pintarMazos, jugar: pintarJugar })[tab](cont);
  }
  const refrescarTrofeos = () => { try { window.Trofeos && Trofeos.sincronizar && Trofeos.sincronizar(); } catch (e) { /* sin trofeos */ } };

  // ---------------------------------------------------------------- sobres
  function pintarSobres(cont) {
    const p = panel('Sobres de cartas', 'Cada sobre trae 5 cartas. Una caja trae 5 sobres y cuesta 10 % menos.');
    const fila = el('div', 'ct-compra');
    const item = (titulo, sub, precio, tipo, caja) => {
      const b = el('button', 'ct-sobre' + (caja ? ' caja' : '')); b.type = 'button';
      b.append(el('span', 'sb-arte'), el('b', '', titulo), el('small', '', sub), el('span', 'sb-precio', precio));
      b.addEventListener('click', () => comprar(tipo, b)); return b;
    };
    fila.append(item('Sobre', '5 cartas', E.precios.sobre + ' pts', 'sobre'), item('Caja', '5 sobres · 25 cartas', E.precios.caja + ' pts', 'caja', true));
    p.append(fila);
    if (E.gratis > 0) { const g = boton(`Abrir sobre gratis (${E.gratis})`, 'btn-madera ct-gratis', (e) => comprar('gratis', e.currentTarget)); p.append(g); }
    p.append(el('p', 'nota', `Garantía: una carta épica o mejor como máximo cada 12 sobres (te faltan ${Math.max(0, 12 - E.pityE)}) y una legendaria cada 40 (te faltan ${Math.max(0, 40 - E.pityL)}).`));
    cont.append(p);
    const g = panel('Cómo conseguir puntos para sobres');
    const ul = el('ul', 'ct-lista');
    for (const t of ['Gana partidas contra la IA: el primer triunfo del día da 8 puntos y cada rival nuevo, un premio extra.', 'Vence a los rivales 2, 4, 6, 8 y 10 de la campaña para ganar sobres gratis.', 'Gana batallas en vivo contra tus contactos (hasta 3 al día con puntos).', 'Y como siempre: trofeos, misiones semanales y la liga.']) ul.append(el('li', '', t));
    g.append(ul); cont.append(g);
  }
  async function comprar(tipo, btn) {
    if (btn) btn.disabled = true;
    try {
      if (tipo === 'sobre' && E.puntos < E.precios.sobre) throw new Error('Te faltan puntos. Gana más jugando contra la IA, con misiones o trofeos.');
      if (tipo === 'caja' && E.puntos < E.precios.caja) throw new Error('Te faltan puntos para la caja.');
      const r = await api('/cartas/comprar', { tipo }); E = r.estado; AX.vibrar(20); refrescarTrofeos();
      await abrirSobres(r.sobres, new Set(r.nuevas)); marco();
    } catch (e) { AX.toast(e.message); if (btn) btn.disabled = false; }
  }
  function abrirSobres(sobres, nuevas) {
    return new Promise((fin) => {
      let k = 0; const velo = el('div', 'modal-velo ct-velo'), caja = el('div', 'ct-apertura'); caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', 'Abriendo sobres'); velo.append(caja); document.body.append(velo);
      const cerrar = () => { velo.remove(); document.removeEventListener('keydown', tecla); fin(); };
      const tecla = (e) => { if (e.key === 'Escape') cerrar(); }; document.addEventListener('keydown', tecla);
      const yaVistas = new Set();
      function mostrar() {
        caja.replaceChildren();
        const cartas = sobres[k].map((id) => MAPA[id]);
        caja.append(el('h3', '', sobres.length > 1 ? `Sobre ${k + 1} de ${sobres.length}` : 'Tu sobre'));
        const sobre = el('button', 'ct-sobre-cerrado'); sobre.type = 'button'; sobre.setAttribute('aria-label', 'Romper el sobre'); sobre.append(el('span', 'sb-arte'), el('b', '', 'Toca para abrir'));
        caja.append(sobre);
        sobre.addEventListener('click', () => {
          AX.vibrar(25); if (window.FX) FX.desde(sobre, { n: 60, fuerza: 420, vida: 1, colores: ['#b9a7ff', '#ffd36a', '#ffffff', '#8f6bff'] }); sobre.remove();
          const fila = el('div', 'ct-reveal'); let giradas = 0;
          const info = el('p', 'nota', 'Toca cada carta para darle la vuelta.');
          const sig = boton(k < sobres.length - 1 ? 'Siguiente sobre' : 'Listo', 'btn-madera', () => { if (k < sobres.length - 1) { k++; mostrar(); } else cerrar(); }); sig.hidden = true;
          const todas = boton('Revelar todas', 'btn-vidrio chico', () => { fila.querySelectorAll('.ct-giro:not(.girada)').forEach((x) => x.click()); });
          cartas.forEach((c, i) => {
            const nueva = nuevas.has(c.i) && !yaVistas.has(c.i);
            const g = el('button', 'ct-giro'); g.type = 'button'; g.setAttribute('aria-label', `Carta ${i + 1} sin revelar`);
            const dorso = el('div', 'ct-dorso'), cara = cartaEl(c, { nueva, peq: true }); const dentro = el('div', 'ct-dentro'); dentro.append(dorso, cara); g.append(dentro);
            g.style.setProperty('--ret', (i * 70) + 'ms'); g.dataset.r = c.r;
            g.addEventListener('click', () => { if (g.classList.contains('girada')) return; g.classList.add('girada'); if (window.FX && 'REL'.includes(c.r)) setTimeout(() => FX.desde(g, { n: { R: 20, E: 44, L: 90 }[c.r], fuerza: { R: 240, E: 330, L: 460 }[c.r], vida: { R: .7, E: 1, L: 1.5 }[c.r], colores: { R: ['#5cb8ff', '#ffffff'], E: ['#c77dff', '#ff9aff', '#ffffff'], L: ['#ffd36a', '#fff2b0', '#ff9a3c'] }[c.r] }), 260); g.setAttribute('aria-label', `${c.n}, ${RAREZA[c.r].toLowerCase()}`); AX.vibrar(c.r === 'L' ? [30, 40, 60] : c.r === 'E' ? 30 : 8); yaVistas.add(c.i); if (++giradas === cartas.length) { sig.hidden = false; todas.hidden = true; info.textContent = cartas.some((x) => nuevas.has(x.i) && !x._v) ? 'Las marcadas como «Nueva» ya están en tu álbum.' : 'Estas cartas ya están en tu álbum.'; } });
            fila.append(g);
          });
          caja.append(fila, info, el('div', 'ct-acc-fila'));
          caja.lastChild.append(todas, sig);
        });
      }
      mostrar();
    });
  }

  // ---------------------------------------------------------------- álbum
  const ORDENES = { elemento: ['Por elemento', (a, b) => ordenar(a, b)], coste: ['Por coste', (a, b) => a.c - b.c || ordenar(a, b)], rareza: ['Por rareza', (a, b) => ORDEN_R[b.r] - ORDEN_R[a.r] || ordenar(a, b)], ataque: ['Por ataque', (a, b) => (b.a || 0) - (a.a || 0) || ordenar(a, b)], nombre: ['Por nombre', (a, b) => a.n.localeCompare(b.n, 'es')] };
  const llano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const pasa = (c) => (!filtro.e || c.e === filtro.e) && (!filtro.r || c.r === filtro.r) && (!filtro.t || c.t === filtro.t) && (!filtro.q || llano(`${c.n} ${c.x || ''}`).includes(llano(filtro.q)));
  const enOrden = () => CAT.slice().sort(ORDENES[filtro.o][1]);
  // La búsqueda no se vuelve a crear al escribir: solo cambia la lista de abajo.
  function filtros(repintar, conTengo) {
    const f = el('div', 'ct-filtros'), f1 = el('div', 'ct-busca'), q = el('input', 'campo'), o = el('select', 'campo'); q.type = 'search'; q.placeholder = 'Buscar carta'; q.value = filtro.q; q.maxLength = 30; q.setAttribute('aria-label', 'Buscar carta por nombre o efecto'); q.addEventListener('input', () => { filtro.q = q.value.trim(); repintar(); });
    o.setAttribute('aria-label', 'Ordenar cartas'); for (const [k, [n]] of Object.entries(ORDENES)) { const x = el('option', '', n); x.value = k; o.append(x); } o.value = filtro.o; o.addEventListener('change', () => { filtro.o = o.value; repintar(); }); f1.append(q, o); f.append(f1);
    const grupo = (k, ops) => { const g = el('div', 'filtros'); for (const [id, n] of ops) { const b = boton('', 'chip', () => { filtro[k] = id; g.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); repintar(); }); if (k === 'e' && id) b.append(iconoElem(id, 15)); b.append(n); b.setAttribute('aria-pressed', String(filtro[k] === id)); g.append(b); } f.append(g); };
    grupo('e', [['', 'Todos'], ...Object.entries(ELEM)]); const f2 = el('div', 'ct-elige' + (conTengo ? '' : ' dos'));
    const lista = (k, rotulo, ops) => { const s = el('select', 'campo'); s.setAttribute('aria-label', rotulo); for (const [id, n] of ops) { const x = el('option', '', n); x.value = id; s.append(x); } s.value = filtro[k]; s.classList.toggle('puesto', !!filtro[k] && filtro[k] !== 'todas'); s.addEventListener('change', () => { filtro[k] = s.value; s.classList.toggle('puesto', !!s.value && s.value !== 'todas'); repintar(); }); f2.append(s); };
    if (conTengo) lista('v', 'Cartas que tengo o me faltan', [['todas', 'Todas'], ['tengo', 'Las que tengo'], ['faltan', 'Me faltan']]);
    lista('t', 'Tipo de carta', [['', 'Todo tipo'], ...Object.entries(TIPO)]); lista('r', 'Rareza', [['', 'Toda rareza'], ...Object.entries(RAREZA)]); f.append(f2);
    return f;
  }
  const ordenar = (a, b) => (a.e === b.e ? (ORDEN_R[a.r] - ORDEN_R[b.r]) || (a.c - b.c) || (a.i < b.i ? -1 : 1) : a.e < b.e ? -1 : 1);
  function pintarAlbum(cont) {
    const unicas = Object.keys(E.col).filter((i) => MAPA[i]).length;
    const p = panel('Álbum', `${unicas} de ${CAT.length} cartas distintas. Toca una carta para verla, reciclar copias o fabricarla con polvo.`);
    const barra = el('div', 'ct-barra'), rel = el('i'); rel.style.width = (unicas / CAT.length * 100) + '%'; barra.append(rel); p.append(barra);
    const por = {}; for (const c of CAT) { por[c.r] = por[c.r] || [0, 0]; por[c.r][1]++; if (E.col[c.i]) por[c.r][0]++; }
    p.append(el('p', 'nota', Object.keys(RAREZA).map((r) => `${RAREZA[r]} ${por[r][0]}/${por[r][1]}`).join(' · ')));
    cont.append(p);
    const rej = el('div', 'ct-rejilla');
    const dibujar = () => {
      rej.replaceChildren();
      for (const c of enOrden()) {
        const n = E.col[c.i] || 0;
        if (!pasa(c)) continue;
        if (filtro.v === 'tengo' && !n) continue; if (filtro.v === 'faltan' && n) continue;
        const b = el('button', 'ct-hueco'); b.type = 'button'; b.setAttribute('aria-label', n ? `${c.n}, tienes ${n}` : `${c.n}, aún no la tienes`);
        b.append(cartaEl(c, { peq: true, cant: n > 1 ? n : 0, hueco: !n })); b.addEventListener('click', () => detalle(c));
        rej.append(b);
      }
      if (!rej.childNodes.length) rej.append(el('p', 'vacio', 'No hay cartas con ese filtro.'));
    };
    cont.append(filtros(dibujar, true), rej); dibujar();
  }
  function detalle(c) {
    document.querySelectorAll('.com-modal').forEach((m) => m.remove());
    const velo = el('div', 'modal-velo com-modal'), caja = el('div', 'modal bloque com-caja ct-detalle'); caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', c.n);
    const cerrar = () => { velo.remove(); document.removeEventListener('keydown', tecla); }; const tecla = (e) => { if (e.key === 'Escape') cerrar(); };
    velo.addEventListener('click', (e) => { if (e.target === velo) cerrar(); }); document.addEventListener('keydown', tecla);
    const n = E.col[c.i] || 0, guardar = c.r === 'L' ? 1 : 2, enMazo = Math.max(0, ...E.mazos.map((m) => m.cartas.filter((x) => x === c.i).length)), libres = Math.max(0, n - Math.max(guardar, enMazo));
    const grande = cartaEl(c, { cant: 0 }); grande.classList.add('grande'); if (!n) grande.classList.add('hueco'); else if (window.FX) FX.inclinar(grande, 24);
    const msg = el('p', 'nota', `${RAREZA[c.r]} · tienes ${n}.` + (n ? '' : ' Aún no la tienes.'));
    const acc = el('div', 'ct-acc-fila');
    const rec = boton(`Reciclar ${libres} sobrante${libres === 1 ? '' : 's'} (+${libres * E.polvoDar[c.r]} polvo)`, 'btn-vidrio chico', async (e) => { e.currentTarget.disabled = true; try { const r = await api('/cartas/reciclar', { carta: c.i, n: libres }); E = r.estado; AX.toast(`+${r.ganado} de polvo`); cerrar(); marco(); } catch (er) { AX.toast(er.message); e.currentTarget.disabled = false; } });
    rec.disabled = libres < 1;
    const coste = E.polvoCoste[c.r], fab = boton(`Fabricar (${coste} polvo)`, 'btn-madera chico', async (e) => { e.currentTarget.disabled = true; try { const r = await api('/cartas/fabricar', { carta: c.i }); E = r.estado; AX.toast('¡Carta fabricada!'); AX.vibrar(15); refrescarTrofeos(); cerrar(); marco(); } catch (er) { AX.toast(er.message); e.currentTarget.disabled = false; } });
    fab.disabled = E.polvo < coste || n >= (c.r === 'L' ? 1 : 3) + 2;
    if (libres) acc.append(rec); acc.append(fab);
    const cer = boton('Cerrar', 'btn-vidrio chico', cerrar);
    caja.append(grande, msg, glosario(c), el('p', 'nota', `Guardamos ${guardar} ${guardar === 1 ? 'copia' : 'copias'} de cada carta y las que usan tus mazos; el resto se puede reciclar. Tu polvo: ${E.polvo}.`), acc, cer);
    velo.append(caja); document.body.append(velo);
  }

  // ---------------------------------------------------------------- mazos
  function mazoVacioDe(slot) { return { slot, nombre: 'Mazo ' + slot, cartas: [] }; }
  function conteo(arr) { const c = {}; for (const id of arr) c[id] = (c[id] || 0) + 1; return c; }
  function pintarMazos(cont) {
    if (edicion) { pintarEditor(cont); return; }
    const p = panel('Tus mazos', 'Un mazo tiene 20 cartas: hasta 2 copias de cada una y solo 1 de cada legendaria. El elemento que más se repite decide el poder de tu base.');
    for (let s = 1; s <= E.max; s++) {
      const m = E.mazos.find((x) => x.slot === s), fila = el('div', 'ct-mazo');
      const v = M.validarMazo(m ? m.cartas : [], E.col);
      const info = el('div'); info.append(el('b', '', m ? m.nombre : `Espacio ${s} libre`), el('small', '', m ? (v ? '⚠ ' + v : resumenMazo(m.cartas)) : 'Crea un mazo para usarlo en partidas.'));
      fila.append(info, boton(m ? 'Editar' : 'Crear', 'btn-vidrio chico', () => { edicion = { slot: s, nombre: m ? m.nombre : 'Mazo ' + s, cuenta: conteo(m ? m.cartas : []) }; marco(); }));
      p.append(fila);
    }
    cont.append(p);
  }
  function resumenMazo(ids) {
    const cs = ids.map((i) => MAPA[i]).filter(Boolean), por = {}; for (const c of cs) por[c.t] = (por[c.t] || 0) + 1;
    const pl = { c: ['criatura', 'criaturas'], h: ['hechizo', 'hechizos'], e: ['equipo', 'equipos'], t: ['terreno', 'terrenos'], x: ['trampa', 'trampas'] };
    return Object.keys(pl).filter((t) => por[t]).map((t) => `${por[t]} ${pl[t][por[t] === 1 ? 0 : 1]}`).join(', ') + (cs.length ? ` · poder de ${ELEM[M.elementoDe(cs.map((c) => c.i))]}` : '');
  }
  function pintarEditor(cont) {
    const ed = edicion, total = () => Object.values(ed.cuenta).reduce((a, b) => a + b, 0);
    const p = panel('Editar mazo'); const nombre = el('input', 'campo'); nombre.value = ed.nombre; nombre.maxLength = 20; nombre.setAttribute('aria-label', 'Nombre del mazo'); nombre.addEventListener('input', () => { ed.nombre = nombre.value; });
    const cuenta = el('div', 'ct-total'); const curva = el('div', 'ct-curva');
    const lista = el('div', 'ct-edlista'), res = el('p', 'nota');
    const pintarLista = () => {
      const n = total(); cuenta.textContent = `${n} de 20 cartas`; cuenta.classList.toggle('ok', n === 20); { const ids = []; for (const [id, k] of Object.entries(ed.cuenta)) for (let i = 0; i < k; i++) ids.push(id); res.textContent = ids.length ? resumenMazo(ids) : 'Una buena mezcla: unas 13 criaturas y 7 cartas de apoyo (hechizos, equipo, terrenos o trampas).'; }
      curva.replaceChildren(); const cs = {}; for (const [id, k] of Object.entries(ed.cuenta)) { const c = MAPA[id]; const b = Math.min(7, c.c); cs[b] = (cs[b] || 0) + k; }
      for (let i = 0; i <= 7; i++) { const col = el('span', 'cv'); const barra = el('i'); barra.style.height = (cs[i] || 0) * 9 + 'px'; col.append(barra, el('small', '', i === 7 ? '7+' : String(i))); curva.append(col); }
      lista.replaceChildren();
      for (const c of enOrden()) {
        const tiene = E.col[c.i] || 0; if (!tiene || !pasa(c)) continue;
        const usa = ed.cuenta[c.i] || 0, max = Math.min(tiene, c.r === 'L' ? 1 : 2);
        const f = el('div', 'ct-edfila' + (usa ? ' usa' : '')); const mini = miniEl(c); mini.classList.add('chiquita');
        const txt = el('button', 'ct-edtxt'); txt.type = 'button'; txt.append(el('b', '', c.n), el('small', '', `${c.c} de coste · ${c.t === 'c' ? `${c.a}/${c.v}` : TIPO[c.t]} · ${ELEM[c.e]}${c.x ? ' · ' + c.x : ''}`)); txt.addEventListener('click', () => detalle(c));
        const menos = boton('−', 'btn-vidrio mas', () => { if (ed.cuenta[c.i] > 0) { ed.cuenta[c.i]--; if (!ed.cuenta[c.i]) delete ed.cuenta[c.i]; pintarLista(); } }); menos.setAttribute('aria-label', 'Quitar una ' + c.n); menos.disabled = !usa;
        const mas = boton('+', 'btn-madera mas', () => { if (total() < 20 && (ed.cuenta[c.i] || 0) < max) { ed.cuenta[c.i] = (ed.cuenta[c.i] || 0) + 1; pintarLista(); } }); mas.setAttribute('aria-label', 'Agregar una ' + c.n); mas.disabled = total() >= 20 || usa >= max;
        f.append(mini, txt, menos, el('span', 'ct-usa', `${usa}/${max}`), mas); lista.append(f);
      }
    };
    // Completa con lo mejor que tengas, cuidando que haya criaturas, apoyo y cartas baratas para empezar.
    const auto = boton('Completar solo', 'btn-vidrio chico', () => {
      const cuantas = (f) => Object.entries(ed.cuenta).reduce((n, [id, k]) => n + (f(MAPA[id]) ? k : 0), 0), por = {}; for (const [id, k] of Object.entries(ed.cuenta)) por[MAPA[id].e] = (por[MAPA[id].e] || 0) + k; if (!Object.keys(por).length) for (const c of CAT) if (E.col[c.i]) por[c.e] = (por[c.e] || 0) + Math.min(2, E.col[c.i]) * (1 + ORDEN_R[c.r]);
      const pref = Object.entries(por).filter(([e]) => e !== 'N').sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]), valor = (c) => ORDEN_R[c.r] * 1.5 + (pref[0] === c.e ? 3 : pref[1] === c.e ? 1.8 : 0) - Math.abs(c.c - 3) * 0.35;
      const cand = CAT.filter((c) => E.col[c.i]).sort((a, b) => valor(b) - valor(a)), meter = (f, tope) => { for (const c of cand) if (f(c)) while (total() < 20 && cuantas(f) < tope && (ed.cuenta[c.i] || 0) < Math.min(E.col[c.i], c.r === 'L' ? 1 : 2)) ed.cuenta[c.i] = (ed.cuenta[c.i] || 0) + 1; };
      meter((c) => c.t === 'c' && c.c <= 2, 5); meter((c) => c.t === 'c', 13); meter((c) => c.t === 'x', 2); meter((c) => c.t === 'e', 2); meter((c) => c.t !== 'c', 7); meter(() => true, 20); pintarLista();
    });
    const vaciar = boton('Vaciar', 'btn-vidrio chico', () => { ed.cuenta = {}; pintarLista(); });
    const gu = boton('Guardar mazo', 'btn-madera', async (e) => {
      if (total() !== 20) { AX.toast('El mazo necesita exactamente 20 cartas.'); return; }
      const cartas = []; for (const [id, k] of Object.entries(ed.cuenta)) for (let i = 0; i < k; i++) cartas.push(id);
      e.currentTarget.disabled = true; try { const r = await api('/cartas/mazo', { slot: ed.slot, nombre: ed.nombre, cartas }); E = r.estado; edicion = null; AX.toast('Mazo guardado'); marco(); } catch (er) { AX.toast(er.message); e.currentTarget.disabled = false; }
    });
    const can = boton('Volver', 'btn-vidrio chico', () => { edicion = null; marco(); });
    p.append(nombre, cuenta, res, curva, el('div', 'ct-acc-fila')); p.lastChild.append(auto, vaciar);
    cont.append(p); cont.append(filtros(pintarLista, false), lista); const pie = el('div', 'ct-acc-fila ct-pie'); pie.append(can, gu); cont.append(pie);
    pintarLista();
  }

  // ---------------------------------------------------------------- jugar
  function selectorMazo(p, validos) {
    const s = el('select', 'campo'); s.setAttribute('aria-label', 'Mazo para jugar');
    for (const m of E.mazos) { const o = el('option', '', m.nombre + (M.validarMazo(m.cartas, E.col) ? ' (no válido)' : '')); o.value = m.slot; o.disabled = !!M.validarMazo(m.cartas, E.col); s.append(o); }
    const ok = E.mazos.find((m) => !M.validarMazo(m.cartas, E.col)); if (ok) s.value = ok.slot;
    return s;
  }
  const PREMIO = [10, 10, 15, 15, 20, 25, 30, 40, 50, 80], GRATIS = { 2: 1, 4: 1, 6: 1, 8: 1, 10: 2 };
  const CARA_RIVAL = ['A03', 'A13', 'R24', 'T13', 'E13', 'F27', 'F15', 'T18', 'E26', 'N04'];
  function pintarJugar(cont) {
    const sel = selectorMazo(), g = leerPartida();
    if (g) {
      const q = panel('Tienes una partida a medias', `Contra ${M.RIVALES[g.nivel - 1].n}. Sigue donde la dejaste.`), f = el('div', 'ct-acc-fila'); f.append(boton('Continuar', 'btn-madera', () => jugarIA(g.r, g.nivel, g.acciones)), boton('Dejarla', 'btn-vidrio', async () => { if (await Duelo.preguntar('¿Dejar la partida?', 'Se pierde y puedes empezar otra. No te quita nada.', 'Dejarla', 'Conservarla')) { olvidarPartida(); marco(); } })); q.append(f); cont.append(q);
    }
    const ay = el('div', 'ct-acc-fila ct-ayudas'); ay.append(boton('Cómo se juega', 'btn-vidrio chico', () => Duelo.ayuda()), boton('Opciones de batalla', 'btn-vidrio chico', opcionesBatalla)); cont.append(ay);
    const p = panel('Campaña contra la IA', 'Vence a los 10 rivales en orden. Cada uno es más difícil que el anterior. Sin trampas: el servidor repite tu partida para comprobar que ganaste.');
    const elegir = el('label', 'ct-elegir'); elegir.append(el('span', '', 'Mazo:'), sel); p.append(elegir);
    const hecho = new Set(E.campana), tope = Math.min(10, (E.campana.length ? Math.max(...E.campana) : 0) + 1);
    M.RIVALES.forEach((rv, i) => {
      const n = i + 1, abierto = n <= tope, f = el('div', 'ct-rival' + (hecho.has(n) ? ' vencido' : '') + (abierto ? '' : ' cerrado'));
      const av = el('span', 'rv-av e-' + rv.e), im = imgArte(MAPA[CARA_RIVAL[i]]); av.append(im, el('b', '', String(n)));
      const info = el('div'); info.append(el('b', '', rv.n), el('small', '', `${ELEM[rv.e]} · nivel ${rv.ia}${hecho.has(n) ? ' · vencido' : ` · premio ${PREMIO[i]} pts${GRATIS[n] ? ` + ${GRATIS[n]} sobre${GRATIS[n] > 1 ? 's' : ''}` : ''}`}`));
      const b = boton(hecho.has(n) ? 'Repetir' : abierto ? 'Jugar' : 'Bloqueado', hecho.has(n) ? 'btn-vidrio chico' : 'btn-madera chico', (e) => empezarIA(n, Number(sel.value), e.currentTarget)); b.disabled = !abierto;
      f.append(av, info, b); p.append(f);
    });
    p.append(el('p', 'nota', E.bonoIaHoy ? 'Ya cobraste el bono de hoy por ganar a la IA.' : 'Hoy aún puedes ganar 8 puntos extra con tu primera victoria contra la IA.'));
    const d = el('div'); cont.append(d, p); pintarDuelos(d);
  }

  function opcionesBatalla() {
    const v = Duelo.ventana('Opciones de batalla'), op = (n, sub, val, f) => { const b = boton('', 'ms-op'), t = el('span'), i = el('i', 'interruptor'); t.append(el('b', '', n), el('small', '', sub)); b.setAttribute('role', 'switch'); const p = (x) => { b.setAttribute('aria-checked', String(x)); i.setAttribute('aria-checked', String(x)); }; p(val); b.append(t, i); b.addEventListener('click', () => { const x = b.getAttribute('aria-checked') !== 'true'; p(x); f(x); AX.vibrar(8); }); return b; };
    v.caja.append(...Duelo.opcionesDe(op), boton('Listo', 'btn-madera', v.cerrar));
  }

  // ---------------------------------------------------------------- partida contra la IA
  // La partida se guarda en el celular a cada jugada: si te llaman o cierras la app, sigue donde la dejaste.
  const claveP = () => 'cartas.partida.' + yoSoy(), olvidarPartida = () => AX.guardar(claveP(), null);
  function leerPartida() { const g = AX.leer(claveP(), null); return g && g.r && Array.isArray(g.acciones) && Date.now() - g.t < 3 * 86400000 && [...g.r.mazo, ...g.r.rival].every((i) => MAPA[i]) ? g : null; }
  async function empezarIA(nivel, slot, btn) {
    if (leerPartida() && !(await Duelo.preguntar('Tienes otra partida a medias', 'Si empiezas esta, la otra se pierde.', 'Empezar esta', 'Volver'))) return;
    if (btn) btn.disabled = true;
    ultimoMazo = slot; try { const r = await api('/cartas/ia/iniciar', { nivel, slot }), va = () => jugarIA(r, nivel, []); if (AX.leer('cartas.tutorial', 0)) va(); else Duelo.ayuda(va); } catch (e) { AX.toast(e.message); if (btn) btn.disabled = false; }
  }
  function jugarIA(r, nivel, hechas) {
    dejarMesa(); const ver = r.ver || 1, rv = M.RIVALES[nivel - 1], rr = M.rngDe(r.semilla, 0x7f4a7c15), S = M.nuevo(r.mazo, r.rival, r.semilla, { sinLog: true, v: ver }), acciones = [];
    const deIA = () => { S.ev = []; const b = M.ia(S, rv.ia, rr); if (!M.aplicar(S, b).ok) M.aplicar(S, { t: 'f' }); const e = S.ev; S.ev = null; return e; };
    for (const a of hechas) { if (!M.aplicar(S, a).ok) break; acciones.push(a); if (a.t === 'f') { let g = 0; while (S.activo === 1 && !S.fin && g++ < 60) deIA(); } }
    const guardar = () => AX.guardar(claveP(), { r, nivel, acciones, t: Date.now() }); guardar();
    let ocupado = false, fin = false, K = null;
    const salir = () => { AX.toast('Partida guardada: la sigues desde Jugar.'); tab = 'jugar'; marco(); };
    const T = Duelo.crear({ titulo: rv.n, sub: `Campaña · rival ${nivel} de 10`, nombres: ['Tú', rv.n], elem: [M.elementoDe(r.mazo), rv.e], caras: [null, CARA_RIVAL[nivel - 1]], salir, alInfo: (x) => K.info(x), avisoRendirse: 'La partida se pierde. No te quita puntos ni cartas.', rendirse: () => { olvidarPartida(); tab = 'jugar'; marco(); } });
    K = Duelo.manejar(T, { S: () => S, rival: rv.n, ocupado: () => ocupado, hacer, terminar });
    async function hacer(a) {
      if (ocupado || S.fin) return; S.ev = []; const res = M.aplicar(S, a), e = S.ev; S.ev = null; if (!res.ok) { K.decir(res.error); AX.vibrar(30); return; }
      acciones.push(a); guardar(); K.soltar(); AX.vibrar(a.t === 'a' ? 14 : 8); ocupado = true; await T.animar(e, S); ocupado = false; if (S.fin) terminarPartida(); else K.refrescar();
    }
    async function terminar() {
      if (ocupado || S.activo !== 0 || S.fin) return; ocupado = true; K.soltar(); acciones.push({ t: 'f' }); guardar();
      S.ev = []; M.aplicar(S, { t: 'f' }); const e = S.ev; S.ev = null; await T.animar(e, S); let g = 0;
      while (S.activo === 1 && !S.fin && g++ < 60 && T.viva()) { await Duelo.espera(260); if (!T.viva()) return; await T.animar(deIA(), S); }
      if (!T.viva()) return; ocupado = false; if (S.fin) terminarPartida(); else K.refrescar();
    }
    async function terminarPartida() {
      if (fin) return; fin = true; ocupado = true; K.refrescar(); const gane = S.fin.ganador === 0; await T.cartel(gane ? '¡Victoria!' : S.fin.ganador < 0 ? 'Empate' : 'Derrota', gane ? 'yo' : 'rival', 1300); if (!T.viva()) return;
      if (!gane) { olvidarPartida(); resultadoModal(false, null, nivel, S.fin.limite ? 'Se acabó el tiempo y tu base tenía menos vida.' : S.fin.ganador === -1 ? 'Empate: cuenta como derrota.' : consejoDerrota()); return; }
      const mandar = async () => {
        try { const rs = await api('/cartas/ia/resultado', { id: r.id, acciones, v: ver }); olvidarPartida(); if (rs.estado) E = rs.estado; refrescarTrofeos(); resultadoModal(rs.gano, rs.premio, nivel, rs.gano ? '' : 'El servidor no pudo confirmar la partida.'); }
        catch (e) { if (/ya terminó|no existe/i.test(e.message)) { olvidarPartida(); resultadoModal(false, null, nivel, e.message); return; } if (await Duelo.preguntar('No se pudo guardar tu victoria', e.message + ' La partida queda guardada en este celular.', 'Reintentar', 'Más tarde')) mandar(); else { tab = 'jugar'; marco(); } }
      }; mandar();
    }
    function consejoDerrota() { const cs = r.mazo.map((i) => MAPA[i]), ap = cs.filter((c) => c.t !== 'c').length, caras = cs.filter((c) => c.c >= 5).length; return 'Tu base cayó. ' + (ap < 3 ? 'Prueba a meter equipo, trampas o hechizos: tu mazo es casi todo criaturas.' : caras > 6 ? 'Tu mazo tiene muchas cartas caras: agrega algunas de coste 1 o 2 para no quedarte atrás al principio.' : 'Fíjate en los elementos: atacar con ventaja hace 2 de daño extra.'); }
    T.pintar(S, {}); if (S.fin) terminarPartida(); else if (acciones.length) K.refrescar(); else T.cartel('¡Empieza la batalla!', 'yo', 1000).then(() => K.refrescar());
  }
  let ultimoMazo = 0;
  function resultadoModal(gano, premio, nivel, motivo) {
    document.querySelectorAll('.com-modal').forEach((m) => m.remove()); const Sn = window.Atrapagemas && Atrapagemas.Son; if (Sn) try { Sn[gano ? 'victoria' : 'fin'](); } catch (e) { /* sin sonido */ } if (gano && AX.confeti) AX.confeti();
    const velo = el('div', 'modal-velo com-modal'), caja = el('div', 'modal bloque com-caja ct-resultado'); caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true');
    caja.append(el('h3', '', gano ? '¡Victoria!' : 'Derrota'));
    if (gano && premio) {
      const l = el('ul', 'ct-lista'); if (premio.primera) l.append(el('li', '', `Primer triunfo contra este rival: ${premio.puntos - premio.diario} puntos${premio.gratis ? ` y ${premio.gratis} sobre${premio.gratis > 1 ? 's' : ''} gratis` : ''}.`)); if (premio.diario) l.append(el('li', '', `Bono de hoy: ${premio.diario} puntos.`)); if (!l.childNodes.length) l.append(el('li', '', 'Ya habías vencido a este rival: esta vez sin premio.'));
      caja.append(l);
    } else caja.append(el('p', 'nota', motivo || 'Ajusta tu mazo y vuelve a intentarlo.'));
    const cerrar = () => { velo.remove(); vivo = true; cargarEstado().catch(() => {}).then(() => marco()); };
    const f = el('div', 'ct-acc-fila'), otra = Number((E.mazos.find((m) => !M.validarMazo(m.cartas, E.col)) || {}).slot); f.append(boton('Volver a Cartas', gano ? 'btn-madera' : 'btn-vidrio', cerrar)); if (!gano && nivel && otra) f.append(boton('Intentar otra vez', 'btn-madera', (e) => { velo.remove(); empezarIA(nivel, ultimoMazo || otra, null); })); caja.append(f); velo.append(caja); document.body.append(velo);
  }

  // ---------------------------------------------------------------- batallas en vivo entre contactos
  const yoSoy = () => ((sesion() || {}).usuario || '').toLowerCase();
  async function pintarDuelos(cont) {
    const p = panel('Batalla contra tus contactos', 'Cada quien juega con su mazo y decide sus jugadas en la misma mesa, por turnos de 75 segundos.'); cont.append(p);
    const cuerpo = el('div'); p.append(cuerpo); cuerpo.append(el('p', 'vacio', 'Cargando…'));
    try {
      const [lista, cts] = await Promise.all([api('/cartas/pvp/lista'), api('/contactos')]);
      if (!cuerpo.isConnected) return; cuerpo.replaceChildren(); const yo = yoSoy(), abiertas = lista.duelos.filter((d) => ['esperando', 'jugando'].includes(d.estado)), pasadas = lista.duelos.filter((d) => !abiertas.includes(d));
      for (const d of abiertas) {
        const mio = d.de.toLowerCase() === yo, otro = mio ? d.a : d.de, f = el('div', 'ct-duelo abierta'), info = el('div');
        info.append(el('b', '', otro), el('small', '', d.estado === 'esperando' ? (mio ? 'Esperando a que acepte' : 'Te retó a una batalla') : d.n > 0 ? 'Batalla en juego' : 'Aceptado: la mesa está lista'));
        f.append(info, boton(d.estado === 'esperando' ? (mio ? 'Ver' : 'Responder') : 'Entrar', (d.estado === 'esperando' && mio ? 'btn-vidrio' : 'btn-madera') + ' chico', () => abrirMesa(d.id))); cuerpo.append(f);
      }
      if (cts.amigos.length) {
        const mazoSel = selectorMazo(), quien = el('select', 'campo'); quien.setAttribute('aria-label', 'Contacto a retar'); for (const a of cts.amigos) { const o = el('option', '', a.usuario); o.value = a.usuario; quien.append(o); }
        const l1 = el('label', 'ct-elegir'), l2 = el('label', 'ct-elegir'); l1.append(el('span', '', 'Tu mazo:'), mazoSel);
        l2.append(el('span', '', 'Retar a:'), quien, boton('Retar', 'btn-madera chico', async (e) => { const b = e.currentTarget; b.disabled = true; try { const r = await api('/cartas/pvp/retar', { con: quien.value, slot: Number(mazoSel.value) }); abrirMesa(r.id); } catch (er) { AX.toast(er.message); b.disabled = false; } })); cuerpo.append(l1, l2);
      } else cuerpo.append(el('p', 'nota', 'Agrega contactos para retarlos a una batalla.'));
      if (pasadas.length) {
        const h = el('details', 'ct-pasadas'); h.append(el('summary', '', `Batallas anteriores (${pasadas.length})`));
        for (const d of pasadas) {
          const mio = d.de.toLowerCase() === yo, otro = mio ? d.a : d.de, f = el('div', 'ct-duelo'), info = el('div');
          info.append(el('b', '', otro), el('small', '', d.estado === 'terminado' ? (d.ganador === -1 ? 'Empate' : ((d.ganador === 0) === mio ? 'Ganaste' : 'Perdiste')) : d.estado === 'rechazado' ? 'Cancelada' : 'Venció sin jugarse')); f.append(info);
          if (d.estado === 'terminado') f.append(boton('Repetición', 'btn-vidrio chico', () => verDuelo(d.id))); h.append(f);
        }
        cuerpo.append(h);
      }
    } catch (e) { cuerpo.replaceChildren(el('p', 'form-msg mal', e.message)); }
  }

  // La mesa pasa por: reto sin responder, sala (falta uno), batalla y resultado. Una sola pantalla las lleva todas.
  let mesaId = 0, relojMesa = 0;
  function dejarMesa() { mesaId = 0; clearTimeout(relojMesa); document.querySelectorAll('.mesa,.ms-velo').forEach((m) => m.remove()); }
  async function abrirMesa(id) {
    dejarMesa(); mesaId = id; tab = 'jugar'; document.querySelectorAll('.com-modal').forEach((m) => m.remove());
    const raiz = $('cartas-contenido'); raiz.replaceChildren(el('p', 'vacio', 'Abriendo la mesa…'));
    const salir = () => { dejarMesa(); marco(); }, sigue = () => mesaId === id && vivo && Nav.actual() === 'cartas';
    let V = null, S = null, T = null, K = null, fase = '', ocupado = false, fallos = 0, finTurno = 0, barra = null, seg = null, cola = Promise.resolve();
    const cuadro = (titulo, sub) => { document.querySelectorAll('.mesa').forEach((m) => m.remove()); raiz.replaceChildren(); const p = panel(titulo, sub); p.classList.add('ct-sala'); raiz.append(p); return p; };
    // Del rival solo llegan cantidades: se rellenan con huecos para que el motor pueda calcular mis jugadas.
    const armar = (v) => { const huecos = (n) => Array(n).fill(null); return { rs: 1, uid: 1e6, log: null, ver: v.ver, turno: v.turno, activo: v.activo, fin: v.fin, J: v.J.map((P, j) => ({ ...P, mazo: huecos(P.mazo), mano: j ? huecos(P.mano) : P.mano, tram: Array.isArray(P.tram) ? P.tram : huecos(P.tram || 0) })) }; };
    // Las respuestas se atienden de una en una: primero se ve lo que pasó y después se puede tocar.
    function recibir(m, aviso) { cola = cola.then(() => recibirUna(m, aviso)).catch((e) => console.warn(e)); return cola; }
    async function recibirUna(m, aviso) {
      if (!sigue()) return;
      if (m.igual) { V.rivalAqui = m.rivalAqui; V.quedan = m.quedan; finTurno = Date.now() + m.quedan; pintarRival(); return; }
      if (V && m.n < V.n) return; const antes = V; V = m; const nueva = m.estado === 'jugando' ? (m.S ? 'mesa' : 'sala') : m.estado;
      const pasar = async () => { S = armar(m.S); K.soltar(); if (m.ev && m.ev.length && antes && antes.n < m.n) await T.animar(m.ev, S); };
      if (nueva === 'terminado') { if (fase === 'mesa') await pasar(); terminada(); return; }
      if (nueva !== fase) { fase = nueva; if (fase === 'mesa') montar(); else if (fase === 'sala') sala(); else if (fase === 'esperando') reto(); else { AX.toast(fase === 'rechazado' ? 'Esta batalla se canceló.' : 'Este reto ya venció.'); salir(); return; } }
      if (fase === 'mesa') { finTurno = Date.now() + m.quedan; if (!antes || antes.n !== m.n || !S) await pasar(); finTurno = Math.min(finTurno, Date.now() + m.quedan); if (!sigue()) return; if (aviso) K.decir(aviso); else K.refrescar(); pintarRival(); }
    }
    async function mirar(extra) {
      clearTimeout(relojMesa); let llamado = false; if (!sigue()) return llamado;
      if (document.hidden) { relojMesa = setTimeout(() => mirar(), 1500); return llamado; }
      try { if (!ocupado) { const d = await api('/cartas/pvp/mesa', { id, n: V ? V.n : 0, ...(extra || {}) }); if (!ocupado) await recibir(d.mesa); llamado = !!d.llamado; } fallos = 0; }
      catch (e) { if (++fallos >= 4 || !V) { if (sigue()) { const p = cuadro('No se pudo abrir la mesa', e.message); p.append(boton('Reintentar', 'btn-madera', () => abrirMesa(id)), boton('Volver', 'btn-vidrio', salir)); } return llamado; } }
      if (!sigue() || fase === 'fin') return llamado;
      relojMesa = setTimeout(() => mirar(), fase === 'mesa' ? (S.activo === 0 ? 5000 : 1200) : fase === 'sala' ? 2500 : 4000); return llamado;
    }
    async function mandar(ruta, cuerpo) {
      if (ocupado) return; ocupado = true; if (K) K.refrescar();
      try { const d = await api(ruta, { id, n: V.n, ...cuerpo }); if (d.mesa) await recibir(d.mesa, d.aviso); ocupado = false; if (K && fase === 'mesa') K.refrescar(); return true; }
      catch (e) { ocupado = false; AX.toast(e.message); if (K) K.refrescar(); return false; }
      finally { if (sigue() && fase !== 'fin') { clearTimeout(relojMesa); relojMesa = setTimeout(() => mirar(), 1200); } }
    }

    function reto() {
      if (V.de.toLowerCase() === yoSoy()) {
        const p = cuadro(`Reto enviado a ${V.rival}`, 'Cuando acepte se abre la mesa aquí mismo. Puedes salir: te avisamos.'); p.append(el('div', 'ct-espera'), boton('Volver a Cartas', 'btn-vidrio', salir), boton('Retirar el reto', 'btn-vidrio chico', async () => { try { await api('/cartas/pvp/rechazar', { id }); AX.toast('Reto retirado'); salir(); } catch (e) { AX.toast(e.message); } })); return;
      }
      const p = cuadro(`${V.rival} te retó a una batalla`, 'Elige tu mazo. Jugarán en la misma mesa, por turnos.'), m = selectorMazo(), l = el('label', 'ct-elegir'), f = el('div', 'ct-acc-fila'); l.append(el('span', '', 'Tu mazo:'), m);
      const ac = boton('Aceptar y jugar', 'btn-madera', async () => { ac.disabled = true; try { await api('/cartas/pvp/aceptar', { id, slot: Number(m.value) }); window.Social.refrescarYo(); fase = ''; mirar(); } catch (e) { AX.toast(e.message); ac.disabled = false; } });
      f.append(ac, boton('Rechazar', 'btn-vidrio', async () => { try { await api('/cartas/pvp/rechazar', { id }); window.Social.refrescarYo(); salir(); } catch (e) { AX.toast(e.message); } })); p.append(l, f, boton('Decidir después', 'btn-vidrio chico', salir));
    }
    function sala() {
      const p = cuadro('La mesa está lista', `Falta que entre ${V.rival}. La batalla empieza sola en cuanto los dos estén aquí.`); p.append(el('div', 'ct-espera'));
      p.append(boton(`Avisar otra vez a ${V.rival}`, 'btn-madera', (e) => { const b = e.currentTarget; b.disabled = true; setTimeout(() => { b.disabled = false; }, 8000); mirar({ llamar: true }).then((si) => { if (fase === 'sala') AX.toast(si ? `Le avisamos a ${V.rival}.` : 'Ya le avisamos hace poco. Dale unos minutos.'); }); }), boton('Volver a Cartas', 'btn-vidrio', salir), boton('Cancelar la batalla', 'btn-vidrio chico', async () => { try { await api('/cartas/pvp/rechazar', { id }); salir(); } catch (e) { AX.toast(e.message); } }), el('p', 'nota', 'Si sales, te llega un aviso cuando tu rival te esté esperando.'));
    }
    function montar() {
      raiz.replaceChildren();
      T = Duelo.crear({ titulo: 'Contra ' + V.rival, sub: '', nombres: ['Tú', V.rival], salir: () => { AX.toast('La batalla sigue: vuelve antes de que se acabe tu tiempo.'); salir(); }, alInfo: (x) => K.info(x), avisoRendirse: `${V.rival} gana la batalla.`, rendirse: () => mandar('/cartas/pvp/rendirse', {}) });
      K = Duelo.manejar(T, { S: () => S, rival: V.rival, ocupado: () => ocupado, hacer: (a) => { AX.vibrar(a.t === 'a' ? 14 : 8); K.soltar(); mandar('/cartas/pvp/jugar', { a }); }, terminar: () => mandar('/cartas/pvp/jugar', { a: { t: 'f' } }) });
      barra = T.barra; seg = el('b', 'ms-seg'); T.reloj.hidden = false; T.reloj.append(seg);
      const tic = () => { if (!sigue() || fase !== 'mesa') return; const q = Math.max(0, finTurno - Date.now()); barra.style.transform = `scaleX(${Math.min(1, q / 75000)})`; seg.textContent = Math.ceil(q / 1000) + ' s'; T.reloj.classList.toggle('mio', !!S && S.activo === 0); T.reloj.classList.toggle('poco', q < 15000); setTimeout(tic, 250); }; tic();
    }
    function pintarRival() { if (T && T.viva()) { T.sub.textContent = V.rivalAqui ? 'En la mesa' : 'Se desconectó: si no vuelve, pierde'; T.sub.classList.toggle('fuera', !V.rivalAqui); } }
    async function terminada() {
      const enVivo = fase === 'mesa'; fase = 'fin'; clearTimeout(relojMesa); window.Social.refrescarYo(); if (V.resultado === 'gane') refrescarTrofeos(); if (enVivo) await T.cartel(V.resultado === 'gane' ? '¡Victoria!' : V.resultado === 'empate' ? 'Empate' : 'Derrota', V.resultado === 'gane' ? 'yo' : 'rival', 1300); if (!sigue()) return;
      const g = V.resultado === 'gane', e = V.resultado === 'empate', p = cuadro(e ? 'Empate' : g ? '¡Victoria!' : 'Derrota', `Batalla contra ${V.rival}`); p.classList.add(g ? 'sala-gane' : 'sala-pierde');
      const por = { vida: e ? 'Las dos bases cayeron a la vez.' : g ? 'Destruiste su base.' : 'Tu base cayó.', limite: 'Se llegó al máximo de turnos y se comparó la vida.', rendicion: g ? `${V.rival} se rindió.` : 'Te rendiste.', ausente: g ? `${V.rival} no volvió a la mesa.` : 'Se te acabó el tiempo dos turnos seguidos.', abandono: 'Los dos dejaron la mesa.' }[V.motivo] || ''; p.append(el('p', '', por));
      if (g) { p.append(el('p', 'nota', !V.vale ? 'Fue muy corta: las batallas de menos de 6 turnos no dan puntos.' : V.bono ? `Ganaste ${V.bono} puntos.` : 'Ya cobraste los puntos de 3 batallas hoy.')); if (enVivo && AX.confeti) AX.confeti(); }
      p.append(boton('Volver a Cartas', 'btn-madera', () => { dejarMesa(); cargarEstado().catch(() => {}).then(marco); }), boton('Ver la repetición', 'btn-vidrio', () => verDuelo(id)));
    }
    await mirar();
  }
  async function verDuelo(id) {
    try {
      const d = await api('/cartas/pvp/ver', { id }); await catalogo();
      dejarMesa(); const pr = d.primero ? 1 : 0, mz = [d.mazoDe, d.mazoA], quienes = pr ? [d.a, d.de] : [d.de, d.a];   // las de antes de la 0.33 las jugaba la IA
      const ac = d.vivo ? d.acciones : M.simular(d.mazoDe, d.mazoA, d.semilla, 7, 7, { sinLog: true }).acciones.map((x) => x.a), S = M.nuevo(mz[pr], mz[1 - pr], d.semilla, { sinLog: true, v: d.ver || 1 });
      const T = Duelo.crear({ titulo: `${d.de} contra ${d.a}`, sub: 'Repetición', nombres: quienes, elem: [M.elementoDe(mz[pr]), M.elementoDe(mz[1 - pr])], repeticion: true, salir: () => { vivo = true; marco(); } });
      let i = 0, auto = true, moviendo = false;
      const paso = async (animado) => { if (i >= ac.length || S.fin) return false; S.ev = []; M.aplicar(S, ac[i++]); const e = S.ev; S.ev = null; if (animado) await T.animar(e, S); return true; };
      const bPausa = boton('Pausar', 'btn-vidrio chico', () => { auto = !auto; botones(); if (auto) bucle(); }), bPaso = boton('Paso', 'btn-vidrio chico', async () => { if (moviendo) return; moviendo = true; auto = false; botones(); await paso(true); moviendo = false; botones(); }), bFin = boton('Al final', 'btn-vidrio chico', async () => { auto = false; if (moviendo) return; while (await paso(false)); T.pintar(S, {}); botones(); });
      function botones() { if (S.fin) T.info.replaceChildren(el('p', 'bt-fin', S.fin.ganador === -1 ? 'Empate' : `Ganó ${quienes[S.fin.ganador]}`)); else { bPausa.textContent = auto ? 'Pausar' : 'Reanudar'; const f = el('div', 'ct-acc-fila'); f.append(bPausa, bPaso, bFin); T.info.replaceChildren(f); } }
      async function bucle() { if (moviendo) return; moviendo = true; while (auto && T.viva() && await paso(true)) await Duelo.espera(160); moviendo = false; if (T.viva()) botones(); }
      T.pintar(S, {}); botones(); bucle();
    } catch (e) { AX.toast(e.message); }
  }

  window.Cartas = { alMostrar, arte, cartaEl, abrirBatalla, ui: { cartaEl, miniEl, habilidades, arte, glosario, iconoElem, carta: (i) => MAPA[i], ELEM, TIPO, RAREZA } };
})();
