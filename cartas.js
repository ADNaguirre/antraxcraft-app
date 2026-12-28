// Cartas de Antrax: 150 cartas coleccionables. Sobres con puntos, álbum, mazos, campaña contra la IA y duelos de mazos.
// El servidor guarda la colección, abre los sobres y comprueba las partidas; esta pantalla solo las muestra y las juega.
// Todo lo que escriben las personas se pinta con textContent.
(() => {
  'use strict';
  const { el, icono } = AX;
  const M = window.MotorCartas;
  const $ = (id) => document.getElementById(id);
  const api = (ruta, cuerpo) => window.Social.api(ruta, cuerpo || {});
  const sesion = () => (window.Social ? Social.sesion() : null);
  const estadoSoc = () => (window.Social ? Social.estado() : { verificada: false });
  const boton = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; if (f) b.addEventListener('click', f); return b; };
  const panel = (t, s) => { const p = el('section', 'panel'); if (t) p.append(el('h3', '', t)); if (s) p.append(el('p', 'panel-sub', s)); return p; };
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const reducido = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ELEM = { T: 'Tierra', F: 'Fuego', A: 'Agua', R: 'Redstone', E: 'Ender', N: 'Neutral' };
  const RAREZA = { C: 'Común', U: 'Poco común', R: 'Rara', E: 'Épica', L: 'Legendaria' };
  const ORDEN_R = { C: 0, U: 1, R: 2, E: 3, L: 4 };
  const PAL = {
    T: { fondo: ['#2f4a2a', '#6b4a2b'], cuerpo: ['#8a6a3f', '#5ec06a', '#b98a52'], luz: '#d9f5a5' },
    F: { fondo: ['#4a1d12', '#a3361a'], cuerpo: ['#ff7a3d', '#ffd36a', '#d6401f'], luz: '#fff2b0' },
    A: { fondo: ['#10304f', '#1f6fa8'], cuerpo: ['#3da0ff', '#9fe3ff', '#2468c9'], luz: '#e6faff' },
    R: { fondo: ['#4a1220', '#8e1f33'], cuerpo: ['#ff4d5e', '#ffb3ab', '#b3283a'], luz: '#ffe3de' },
    E: { fondo: ['#25153f', '#5a3aa6'], cuerpo: ['#9d7dff', '#e8d6ff', '#6a48d1'], luz: '#f6ecff' },
    N: { fondo: ['#2d2a33', '#5b5663'], cuerpo: ['#b9b3a8', '#f3e6cf', '#8a8478'], luz: '#ffffff' }
  };
  const HAB = { provocar: ['P', 'Provocar'], veloz: ['V', 'Veloz'], escudo: ['E', 'Escudo'], vampirismo: ['♥', 'Vampirismo'], entrada_dano: ['⚔', 'Al entrar: daño'], entrada_cura: ['+', 'Al entrar: cura'], entrada_robar: ['R', 'Al entrar: roba'], entrada_buff: ['↑', 'Al entrar: mejora'], muerte_robar: ['†', 'Al morir: roba'], muerte_dano: ['†', 'Al morir: daño'] };

  let CAT = [], MAPA = {}, cargadoCat = null, E = null, vivo = true;

  async function catalogo() {
    if (CAT.length) return;
    if (!cargadoCat) cargadoCat = fetch('cartas.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('No se pudo cargar el catálogo de cartas.'); return r.json(); });
    CAT = await cargadoCat; MAPA = {}; for (const c of CAT) MAPA[c.i] = c; M.usar(CAT);
  }

  // ---------------------------------------------------------------- arte por código
  const artes = {};
  function arte(c) {
    if (artes[c.i]) return artes[c.i];
    const r = AX.rng(AX.hash('antrax-carta-' + c.i)), p = PAL[c.e] || PAL.N, L = 16, cv = document.createElement('canvas'); cv.width = cv.height = L;
    const g = cv.getContext('2d'), px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    const fondo = g.createRadialGradient(8, 8, 1, 8, 8, 12); fondo.addColorStop(0, p.fondo[1]); fondo.addColorStop(1, p.fondo[0]); g.fillStyle = fondo; g.fillRect(0, 0, L, L);
    for (let i = 0; i < 9; i++) px(Math.floor(r() * L), Math.floor(r() * L), 'rgba(255,255,255,.18)');   // motitas del fondo
    const m = Array.from({ length: 12 }, () => Array(12).fill(0));
    if (c.t === 'c') {
      // criatura: mitad izquierda al azar, espejada; más densa en el centro
      for (let y = 0; y < 12; y++) for (let x = 0; x < 6; x++) { const cx = 5.5 - x, cy = Math.abs(5.5 - y), d = Math.sqrt(cx * cx * 0.8 + cy * cy), pr = 0.88 - d * 0.13 + (y > 8 ? -0.12 : 0); if (r() < pr) { m[y][x] = 1 + (r() < 0.35 ? 1 : 0) + (r() < 0.12 ? 1 : 0); m[y][11 - x] = m[y][x]; } }
      m[3][3] = 4; m[3][8] = 4; m[4][3] = 3; m[4][8] = 3;   // ojos
    } else {
      // hechizo: runa con simetría en cuatro partes
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { const d = Math.sqrt((5.5 - x) ** 2 + (5.5 - y) ** 2), pr = 0.78 - d * 0.1 + (Math.abs(x - y) < 1 ? 0.2 : 0); if (r() < pr) { const v = 1 + (r() < 0.4 ? 1 : 0) + (d < 2 ? 2 : 0); m[y][x] = m[y][11 - x] = m[11 - y][x] = m[11 - y][11 - x] = v; } }
      m[5][5] = m[5][6] = m[6][5] = m[6][6] = 4;
    }
    const col = (v) => (v === 4 ? '#ffffff' : v === 3 ? p.luz : p.cuerpo[(v - 1) % 3]);
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (!m[y][x]) {   // contorno
      if ((y && m[y - 1][x]) || (y < 11 && m[y + 1][x]) || (x && m[y][x - 1]) || (x < 11 && m[y][x + 1])) px(x + 2, y + 2, 'rgba(10,6,16,.85)');
    }
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (m[y][x]) px(x + 2, y + 2, col(m[y][x]));
    return (artes[c.i] = cv.toDataURL());
  }
  function imgArte(c) { const i = el('img', 'c-img'); i.src = arte(c); i.alt = ''; i.draggable = false; return i; }

  // ---------------------------------------------------------------- cartas
  function textoHab(c) { return c.x || ''; }
  function cartaEl(c, o) {
    o = o || {};
    const d = el('div', `carta e-${c.e} r-${c.r}` + (o.peq ? ' peq' : '') + (o.hueco ? ' hueco' : '')); d.dataset.id = c.i;
    d.setAttribute('role', 'img');
    d.setAttribute('aria-label', `${c.n}. ${c.t === 'c' ? 'Criatura' : 'Hechizo'} de ${ELEM[c.e]}, ${RAREZA[c.r].toLowerCase()}. Cuesta ${c.c}. ${c.t === 'c' ? `Ataque ${c.a}, vida ${c.v}. ` : ''}${c.x || ''}`);
    const coste = el('span', 'c-coste', String(c.c)), nom = el('b', 'c-nombre', c.n), art = el('div', 'c-arte'); art.append(imgArte(c));
    const tipo = el('span', 'c-tipo', `${c.t === 'c' ? 'Criatura' : 'Hechizo'} · ${ELEM[c.e]}`);
    const tx = el('p', 'c-texto', textoHab(c) || ''); const lore = el('p', 'c-lore', c.d || '');
    d.append(coste, nom, art, tipo, tx, lore);
    if (c.t === 'c') d.append(el('span', 'c-a', String(c.a)), el('span', 'c-v', String(c.v)));
    const gema = el('span', 'c-gema'); gema.title = RAREZA[c.r]; d.append(gema);
    if (o.cant) d.append(el('span', 'c-cant', '×' + o.cant));
    if (o.nueva) d.append(el('span', 'c-nueva', 'Nueva'));
    return d;
  }
  // criatura o carta pequeña para el campo y la mano
  function miniEl(c, o) {
    o = o || {};
    const d = el('div', `mini e-${c.e} r-${c.r}` + (o.cl ? ' ' + o.cl : '')); d.dataset.id = c.i;
    const art = el('div', 'm-arte'); art.append(imgArte(c)); d.append(art);
    if (o.mano) d.append(el('span', 'm-coste', String(c.c)));
    if (c.t === 'c') {
      d.append(el('span', 'm-a', String(o.atq != null ? o.atq : c.a)), el('span', 'm-v' + (o.vida != null && o.vida < o.max ? ' herida' : ''), String(o.vida != null ? o.vida : c.v)));
      const hs = el('span', 'm-hab'); for (const h of (o.hab || c.h || [])) { const k = h.split(':')[0]; if (HAB[k]) hs.append(el('i', 'h-' + k, HAB[k][0])); } if (hs.childNodes.length) d.append(hs);
    } else d.append(el('span', 'm-hech', '✦'));
    return d;
  }

  // ---------------------------------------------------------------- estado y vista
  async function cargarEstado() { E = await api('/cartas/estado'); return E; }
  let tab = 'sobres', filtro = { e: '', r: '', v: 'todas' }, edicion = null;
  const TABS = [['sobres', 'Sobres'], ['album', 'Álbum'], ['mazos', 'Mazos'], ['jugar', 'Jugar']];

  async function alMostrar(n) { if (n === 'cartas') { vivo = true; await pintar(); } else vivo = false; }
  async function pintar() {
    const raiz = $('cartas-contenido'); if (!raiz) return;
    raiz.replaceChildren();
    if (!sesion()) { const p = panel('Inicia sesión', 'Tu colección se guarda en tu cuenta.'); p.append(boton('Iniciar sesión o crear cuenta', 'btn-madera', () => Nav.ir('cuenta'))); raiz.append(p); return; }
    if (!estadoSoc().verificada) { const p = panel('Verifica tu nombre', 'Se hace una sola vez, con /celular en el juego.'); p.append(boton('Ir a Perfil', 'btn-vidrio chico', () => Nav.ir('cuenta'))); raiz.append(p); return; }
    raiz.append(el('p', 'vacio', 'Cargando…'));
    try { await Promise.all([catalogo(), cargarEstado()]); } catch (e) { raiz.replaceChildren(el('p', 'form-msg mal', e.message)); return; }
    marco();
  }
  function marco() {
    const raiz = $('cartas-contenido'); raiz.replaceChildren(); if (!E) return;
    const cab = el('div', 'ct-cab');
    const mk = (v, t, cl) => { const s = el('span', 'ct-dato ' + (cl || '')); s.append(el('b', '', typeof v === 'number' ? AX.formato(v) : v), el('small', '', t)); return s; };
    cab.append(mk(E.puntos, 'puntos'), mk(E.polvo, 'polvo', 'polvo'), mk(Object.keys(E.col).length + '/150', 'cartas', ''));
    const tabs = el('div', 'filtros ct-tabs'); tabs.setAttribute('role', 'tablist');
    for (const [id, n] of TABS) { const b = boton(n, 'chip', () => { tab = id; marco(); }); b.setAttribute('role', 'tab'); b.setAttribute('aria-pressed', String(id === tab)); b.setAttribute('aria-selected', String(id === tab)); tabs.append(b); }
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
    for (const t of ['Gana partidas contra la IA: el primer triunfo del día da 8 puntos y cada rival nuevo, un premio extra.', 'Vence a los rivales 2, 4, 6, 8 y 10 de la campaña para ganar sobres gratis.', 'Gana duelos de mazos contra tus contactos (hasta 3 al día con puntos).', 'Y como siempre: trofeos, misiones semanales y la liga.']) ul.append(el('li', '', t));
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
  function filtros(cont, repintar, conTengo) {
    const f = el('div', 'ct-filtros');
    const g1 = el('div', 'filtros'); for (const [id, n] of [['', 'Todos'], ...Object.entries(ELEM)]) { const b = boton(n, 'chip', () => { filtro.e = id; repintar(); }); b.setAttribute('aria-pressed', String(filtro.e === id)); g1.append(b); }
    const g2 = el('div', 'filtros'); for (const [id, n] of [['', 'Toda rareza'], ...Object.entries(RAREZA)]) { const b = boton(n, 'chip', () => { filtro.r = id; repintar(); }); b.setAttribute('aria-pressed', String(filtro.r === id)); g2.append(b); }
    f.append(g1, g2);
    if (conTengo) { const g3 = el('div', 'filtros'); for (const [id, n] of [['todas', 'Todas'], ['tengo', 'Las que tengo'], ['faltan', 'Me faltan']]) { const b = boton(n, 'chip', () => { filtro.v = id; repintar(); }); b.setAttribute('aria-pressed', String(filtro.v === id)); g3.append(b); } f.append(g3); }
    cont.append(f);
  }
  const ordenar = (a, b) => (a.e === b.e ? (ORDEN_R[a.r] - ORDEN_R[b.r]) || (a.c - b.c) || (a.i < b.i ? -1 : 1) : a.e < b.e ? -1 : 1);
  function pintarAlbum(cont) {
    const unicas = Object.keys(E.col).length;
    const p = panel('Álbum', `${unicas} de ${CAT.length} cartas distintas. Toca una carta para verla, reciclar copias o fabricarla con polvo.`);
    const barra = el('div', 'ct-barra'), rel = el('i'); rel.style.width = (unicas / CAT.length * 100) + '%'; barra.append(rel); p.append(barra);
    const por = {}; for (const c of CAT) { por[c.r] = por[c.r] || [0, 0]; por[c.r][1]++; if (E.col[c.i]) por[c.r][0]++; }
    p.append(el('p', 'nota', Object.keys(RAREZA).map((r) => `${RAREZA[r]} ${por[r][0]}/${por[r][1]}`).join(' · ')));
    cont.append(p);
    const rej = el('div', 'ct-rejilla');
    const dibujar = () => {
      cont.querySelectorAll('.ct-filtros').forEach((x) => x.remove()); rej.replaceChildren();
      const f = el('div'); cont.insertBefore(f, rej); filtros(f, dibujar, true); f.replaceWith(...f.childNodes);
      for (const c of CAT.slice().sort(ordenar)) {
        const n = E.col[c.i] || 0;
        if (filtro.e && c.e !== filtro.e) continue; if (filtro.r && c.r !== filtro.r) continue;
        if (filtro.v === 'tengo' && !n) continue; if (filtro.v === 'faltan' && n) continue;
        const b = el('button', 'ct-hueco'); b.type = 'button'; b.setAttribute('aria-label', n ? `${c.n}, tienes ${n}` : `${c.n}, aún no la tienes`);
        b.append(cartaEl(c, { peq: true, cant: n > 1 ? n : 0, hueco: !n })); b.addEventListener('click', () => detalle(c));
        rej.append(b);
      }
      if (!rej.childNodes.length) rej.append(el('p', 'vacio', 'No hay cartas con ese filtro.'));
    };
    cont.append(rej); dibujar();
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
    acc.append(rec, fab);
    const cer = boton('Cerrar', 'btn-vidrio chico', cerrar);
    caja.append(grande, msg, el('p', 'nota', `Guardamos ${guardar} ${guardar === 1 ? 'copia' : 'copias'} de cada carta y las que usan tus mazos; el resto se puede reciclar. Tu polvo: ${E.polvo}.`), acc, cer);
    velo.append(caja); document.body.append(velo);
  }

  // ---------------------------------------------------------------- mazos
  function mazoVacioDe(slot) { return { slot, nombre: 'Mazo ' + slot, cartas: [] }; }
  function conteo(arr) { const c = {}; for (const id of arr) c[id] = (c[id] || 0) + 1; return c; }
  function pintarMazos(cont) {
    if (edicion) { pintarEditor(cont); return; }
    const p = panel('Tus mazos', 'Un mazo tiene 20 cartas: hasta 2 copias de cada una y solo 1 de cada legendaria. Tienes 3 espacios.');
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
    const cs = ids.map((i) => MAPA[i]).filter(Boolean), cr = cs.filter((c) => c.t === 'c').length, el_ = {}; for (const c of cs) el_[c.e] = (el_[c.e] || 0) + 1;
    const prin = Object.entries(el_).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([e, n]) => `${ELEM[e]} ${n}`).join(', ');
    return `${cr} criaturas · ${cs.length - cr} hechizos · ${prin}`;
  }
  function pintarEditor(cont) {
    const ed = edicion, total = () => Object.values(ed.cuenta).reduce((a, b) => a + b, 0);
    const p = panel('Editar mazo'); const nombre = el('input', 'campo'); nombre.value = ed.nombre; nombre.maxLength = 20; nombre.setAttribute('aria-label', 'Nombre del mazo'); nombre.addEventListener('input', () => { ed.nombre = nombre.value; });
    const cuenta = el('div', 'ct-total'); const curva = el('div', 'ct-curva');
    const lista = el('div', 'ct-edlista');
    const pintarLista = () => {
      const n = total(); cuenta.textContent = `${n} de 20 cartas`; cuenta.classList.toggle('ok', n === 20);
      curva.replaceChildren(); const cs = {}; for (const [id, k] of Object.entries(ed.cuenta)) { const c = MAPA[id]; const b = Math.min(7, c.c); cs[b] = (cs[b] || 0) + k; }
      for (let i = 0; i <= 7; i++) { const col = el('span', 'cv'); const barra = el('i'); barra.style.height = (cs[i] || 0) * 9 + 'px'; col.append(barra, el('small', '', i === 7 ? '7+' : String(i))); curva.append(col); }
      lista.replaceChildren();
      for (const c of CAT.slice().sort(ordenar)) {
        const tiene = E.col[c.i] || 0; if (!tiene) continue; if (filtro.e && c.e !== filtro.e) continue; if (filtro.r && c.r !== filtro.r) continue;
        const usa = ed.cuenta[c.i] || 0, max = Math.min(tiene, c.r === 'L' ? 1 : 2);
        const f = el('div', 'ct-edfila' + (usa ? ' usa' : '')); const mini = miniEl(c); mini.classList.add('chiquita');
        const txt = el('button', 'ct-edtxt'); txt.type = 'button'; txt.append(el('b', '', c.n), el('small', '', `${c.c} de coste · ${c.t === 'c' ? `${c.a}/${c.v}` : 'Hechizo'} · ${ELEM[c.e]}${c.x ? ' · ' + c.x : ''}`)); txt.addEventListener('click', () => detalle(c));
        const menos = boton('−', 'btn-vidrio mas', () => { if (ed.cuenta[c.i] > 0) { ed.cuenta[c.i]--; if (!ed.cuenta[c.i]) delete ed.cuenta[c.i]; pintarLista(); } }); menos.setAttribute('aria-label', 'Quitar una ' + c.n); menos.disabled = !usa;
        const mas = boton('+', 'btn-madera mas', () => { if (total() < 20 && (ed.cuenta[c.i] || 0) < max) { ed.cuenta[c.i] = (ed.cuenta[c.i] || 0) + 1; pintarLista(); } }); mas.setAttribute('aria-label', 'Agregar una ' + c.n); mas.disabled = total() >= 20 || usa >= max;
        f.append(mini, txt, menos, el('span', 'ct-usa', `${usa}/${max}`), mas); lista.append(f);
      }
    };
    const auto = boton('Completar solo', 'btn-vidrio chico', () => {
      const cand = CAT.filter((c) => E.col[c.i]).sort((a, b) => (ORDEN_R[b.r] - ORDEN_R[a.r]) || (a.c - b.c));
      for (const c of cand) { while (total() < 20 && (ed.cuenta[c.i] || 0) < Math.min(E.col[c.i], c.r === 'L' ? 1 : 2)) ed.cuenta[c.i] = (ed.cuenta[c.i] || 0) + 1; }
      pintarLista();
    });
    const vaciar = boton('Vaciar', 'btn-vidrio chico', () => { ed.cuenta = {}; pintarLista(); });
    const gu = boton('Guardar mazo', 'btn-madera', async (e) => {
      if (total() !== 20) { AX.toast('El mazo necesita exactamente 20 cartas.'); return; }
      const cartas = []; for (const [id, k] of Object.entries(ed.cuenta)) for (let i = 0; i < k; i++) cartas.push(id);
      e.currentTarget.disabled = true; try { const r = await api('/cartas/mazo', { slot: ed.slot, nombre: ed.nombre, cartas }); E = r.estado; edicion = null; AX.toast('Mazo guardado'); marco(); } catch (er) { AX.toast(er.message); e.currentTarget.disabled = false; }
    });
    const can = boton('Volver', 'btn-vidrio chico', () => { edicion = null; marco(); });
    p.append(nombre, cuenta, curva, el('div', 'ct-acc-fila')); p.lastChild.append(auto, vaciar);
    cont.append(p); filtros(cont, () => { marco(); }, false); cont.append(lista); const pie = el('div', 'ct-acc-fila ct-pie'); pie.append(can, gu); cont.append(pie);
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
  function pintarJugar(cont) {
    const sel = selectorMazo();
    const p = panel('Campaña contra la IA', 'Vence a los 10 rivales en orden. Cada uno es más difícil que el anterior. Sin trampas: el servidor repite tu partida para comprobar que ganaste.');
    const elegir = el('label', 'ct-elegir'); elegir.append(el('span', '', 'Mazo:'), sel); p.append(elegir);
    const hecho = new Set(E.campana), tope = Math.min(10, (E.campana.length ? Math.max(...E.campana) : 0) + 1);
    M.RIVALES.forEach((rv, i) => {
      const n = i + 1, abierto = n <= tope, f = el('div', 'ct-rival' + (hecho.has(n) ? ' vencido' : '') + (abierto ? '' : ' cerrado'));
      const av = el('span', 'rv-av e-' + rv.e); av.append(el('b', '', String(n)));
      const info = el('div'); info.append(el('b', '', rv.n), el('small', '', `${ELEM[rv.e]} · IA ${rv.ia}${hecho.has(n) ? ' · vencido' : ` · premio ${PREMIO[i]} pts${GRATIS[n] ? ` + ${GRATIS[n]} sobre${GRATIS[n] > 1 ? 's' : ''}` : ''}`}`));
      const b = boton(hecho.has(n) ? 'Repetir' : abierto ? 'Jugar' : 'Bloqueado', hecho.has(n) ? 'btn-vidrio chico' : 'btn-madera chico', (e) => empezarIA(n, Number(sel.value), e.currentTarget)); b.disabled = !abierto;
      f.append(av, info, b); p.append(f);
    });
    p.append(el('p', 'nota', E.bonoIaHoy ? 'Ya cobraste el bono de hoy por ganar a la IA.' : 'Hoy aún puedes ganar 8 puntos extra con tu primera victoria contra la IA.'));
    cont.append(p); pintarDuelos(cont);
  }

  // ---------------------------------------------------------------- tablero (compartido por la partida y la repetición)
  function tablero(raiz, o) {
    raiz.replaceChildren(); raiz.classList.add('bt');
    const arriba = el('button', 'bt-base rival'), campoR = el('div', 'bt-campo'), centro = el('p', 'bt-centro', ''), campoY = el('div', 'bt-campo mio'), abajo = el('button', 'bt-base yo'), mano = el('div', 'bt-mano'), insp = el('div', 'bt-insp'), acc = el('div', 'bt-acc');
    arriba.type = abajo.type = 'button'; arriba.dataset.j = '1'; abajo.dataset.j = '0'; arriba.dataset.c = abajo.dataset.c = '-1';
    raiz.append(arriba, campoR, centro, campoY, abajo, mano, insp, acc);
    let prev = {};
    function base(b, S, j, nombre) {
      const P = S.J[j]; b.replaceChildren(el('b', 'bt-nombre', nombre), el('span', 'bt-vida', '♥ ' + Math.max(0, P.vida)), el('span', 'bt-en', '⚡ ' + P.energia + '/' + P.max), el('small', '', `mazo ${P.mazo.length} · mano ${P.mano.length}`));
    }
    function slot(S, j, c, objetivos, selc) {
      const cr = S.J[j].campo[c], d = el('button', 'bt-slot' + (cr ? '' : ' vacio')); d.type = 'button'; d.dataset.j = String(j); d.dataset.c = String(c);
      if (!cr) { d.setAttribute('aria-label', 'Espacio libre'); return d; }
      const dat = MAPA[cr.id] || { i: 'TOKEN', e: cr.el, r: 'C', c: 0, t: 'c', n: 'Criatura invocada', a: cr.atq, v: cr.vida, h: [] };
      const m = cr.id === 'TOKEN' ? miniEl({ i: 'TOKEN', e: cr.el, r: 'C', c: 0, t: 'c', a: cr.atq, v: cr.vida, h: [] }, { atq: cr.atq, vida: cr.vida, max: cr.max }) : miniEl(dat, { atq: cr.atq, vida: cr.vida, max: cr.max, hab: cr.hab });
      d.append(m);
      d.setAttribute('aria-label', `${dat.n}, ataque ${cr.atq}, vida ${cr.vida}${cr.escudo ? ', con escudo' : ''}${cr.cong ? ', congelada' : ''}${cr.listo && j === 0 ? ', lista para atacar' : ''}`);
      if (cr.escudo) d.classList.add('escudo'); if (cr.cong) d.classList.add('cong'); if (cr.listo && j === S.activo) d.classList.add('lista');
      if (objetivos && objetivos.has(j + ':' + c)) d.classList.add('objetivo');
      if (selc === c && j === 0) d.classList.add('sel');
      if (prev[cr.uid] == null) d.classList.add('nuevo'); else if (cr.vida < prev[cr.uid]) d.classList.add('golpe');
      return d;
    }
    return {
      pintar(S, e) {
        e = e || {}; const objetivos = e.objetivos || new Set();
        base(arriba, S, 1, o.nombres[1]); base(abajo, S, 0, o.nombres[0]);
        arriba.classList.toggle('objetivo', objetivos.has('1:-1')); abajo.classList.toggle('objetivo', objetivos.has('0:-1'));
        arriba.classList.toggle('turno', S.activo === 1 && !S.fin); abajo.classList.toggle('turno', S.activo === 0 && !S.fin);
        campoR.replaceChildren(); campoY.replaceChildren();
        for (let c = 0; c < 5; c++) { campoR.append(slot(S, 1, c, objetivos, e.selCampo)); campoY.append(slot(S, 0, c, objetivos, e.selCampo)); }
        prev = {}; for (const j of [0, 1]) for (const cr of S.J[j].campo) prev[cr.uid] = cr.vida;
        mano.replaceChildren();
        if (o.verMano !== false) S.J[0].mano.forEach((id, i) => { const c = MAPA[id], b = el('button', 'bt-carta' + (c.c > S.J[0].energia || S.activo !== 0 ? ' caro' : '') + (e.selMano === i ? ' sel' : '')); b.type = 'button'; b.dataset.i = String(i); b.setAttribute('aria-label', `${c.n}, cuesta ${c.c}`); b.append(miniEl(c, { mano: true })); mano.append(b); });
        centro.textContent = e.texto || '';
        return { arriba, abajo, campoR, campoY, mano, insp, acc };
      }, insp, acc, mano, arriba, abajo, campoR, campoY
    };
  }
  function inspector(cont, c, extra) {
    cont.replaceChildren(); if (!c) { cont.append(el('p', 'nota', 'Toca una carta para ver sus detalles.')); return; }
    const t = el('div', 'bt-info'); t.append(el('b', '', c.n), el('small', '', `${c.t === 'c' ? 'Criatura' : 'Hechizo'} de ${ELEM[c.e]} · ${RAREZA[c.r]} · cuesta ${c.c}`));
    if (c.t === 'c') t.append(el('small', '', `Ataque ${extra && extra.atq != null ? extra.atq : c.a} · Vida ${extra && extra.vida != null ? extra.vida : c.v}`));
    if (c.x) t.append(el('p', '', c.x)); cont.append(t);
  }

  // ---------------------------------------------------------------- partida contra la IA
  async function empezarIA(nivel, slot, btn) {
    if (btn) btn.disabled = true;
    try { const r = await api('/cartas/ia/iniciar', { nivel, slot }); jugarIA(r, nivel); } catch (e) { AX.toast(e.message); if (btn) btn.disabled = false; }
  }
  function jugarIA(r, nivel) {
    const rv = M.RIVALES[nivel - 1], rr = M.rngDe(r.semilla, 0x7f4a7c15), S = M.nuevo(r.mazo, r.rival, r.semilla, {});
    const raiz = $('cartas-contenido'); raiz.replaceChildren();
    const cab = el('div', 'bt-cab'); cab.append(el('b', '', `Rival ${nivel}: ${rv.n}`), boton('Rendirse', 'btn-vidrio chico', () => { if (confirm('¿Rendirte? La partida se pierde.')) { vivo = true; marco(); } }));
    const zona = el('div'); raiz.append(cab, zona);
    const T = tablero(zona, { nombres: ['Tú', rv.n] });
    const acciones = []; let sel = null, modo = null, ocupado = false, texto = 'Es tu turno.', fin = false;
    const objetivosDe = (lista) => { const s = new Set(); for (const a of lista) { if (a.t === 'a') s.add('1:' + a.o); else if (a.o) s.add(a.o.j + ':' + a.o.c); } return s; };
    function refrescar() {
      if (!vivo || Nav.actual() !== 'cartas') return;
      const legales = M.acciones(S); let objetivos = new Set(), selMano = null, selCampo = null;
      if (sel && sel.t === 'mano') { selMano = sel.i; const op = legales.filter((a) => a.t === 'j' && a.i === sel.i && a.o); if (modo === 'objetivo') objetivos = objetivosDe(op); }
      if (sel && sel.t === 'campo') { selCampo = sel.c; objetivos = objetivosDe(legales.filter((a) => a.t === 'a' && a.c === sel.c)); }
      const P = T.pintar(S, { objetivos, selMano, selCampo, texto: S.fin ? '' : (S.activo === 0 ? texto : 'Turno del rival…') });
      P.acc.replaceChildren(); P.insp.replaceChildren();
      if (sel && sel.t === 'mano') { const id = S.J[0].mano[sel.i]; const c = id && MAPA[id]; inspector(P.insp, c); if (c && !S.fin && S.activo === 0) { const op = legales.filter((a) => a.t === 'j' && a.i === sel.i); if (!op.length) P.insp.append(el('p', 'nota', c.c > S.J[0].energia ? 'No te alcanza la energía.' : 'No se puede jugar ahora.')); else if (!op[0].o) P.insp.append(boton(c.t === 'c' ? 'Invocar' : 'Lanzar', 'btn-madera chico', () => hacer(op[0]))); else if (modo !== 'objetivo') P.insp.append(boton('Elegir objetivo', 'btn-madera chico', () => { modo = 'objetivo'; texto = 'Toca un objetivo resaltado.'; refrescar(); })); else P.insp.append(el('p', 'nota', 'Toca un objetivo resaltado.')); } }
      else if (sel && sel.t === 'campo') { const cr = S.J[sel.j].campo[sel.c]; if (cr) { inspector(P.insp, cr.id === 'TOKEN' ? { n: 'Criatura invocada', t: 'c', e: cr.el, r: 'C', c: 0, a: cr.atq, v: cr.vida, x: '' } : MAPA[cr.id], { atq: cr.atq, vida: cr.vida }); if (sel.j === 0 && S.activo === 0) P.insp.append(el('p', 'nota', cr.listo ? (objetivos.size ? 'Toca un objetivo resaltado para atacar.' : 'No tiene objetivos válidos.') : cr.cong ? 'Está congelada este turno.' : 'Aún no puede atacar.')); } }
      else inspector(P.insp, null);
      if (!S.fin) { P.acc.append(boton('Terminar turno', 'btn-madera', terminar)); P.acc.lastChild.disabled = S.activo !== 0 || ocupado; }
    }
    function toast(m) { texto = m; refrescar(); }
    function hacer(a) {
      if (ocupado || S.fin) return; const res = M.aplicar(S, a);
      if (!res.ok) { toast(res.error); AX.vibrar(30); return; }
      acciones.push(a); sel = null; modo = null; texto = 'Es tu turno.'; AX.vibrar(a.t === 'a' ? 14 : 8);
      if (S.fin) { refrescar(); terminarPartida(); return; }
      refrescar();
    }
    async function terminar() {
      if (ocupado || S.activo !== 0 || S.fin) return; ocupado = true; sel = null; modo = null;
      acciones.push({ t: 'f' }); M.aplicar(S, { t: 'f' }); refrescar();
      let g = 0;
      while (S.activo === 1 && !S.fin && g++ < 60 && vivo) {
        await espera(reducido() ? 120 : 650); if (!vivo || Nav.actual() !== 'cartas') return;
        const b = M.ia(S, rv.ia, rr), rb = M.aplicar(S, b); if (!rb.ok) M.aplicar(S, { t: 'f' });
        refrescar();
      }
      ocupado = false; if (S.fin) { terminarPartida(); return; } texto = 'Es tu turno.'; refrescar();
    }
    async function terminarPartida() {
      if (fin) return; fin = true; ocupado = true;
      const gane = S.fin.ganador === 0; await espera(500);
      if (!gane) { resultadoModal(false, null, nivel, S.fin.limite ? 'Se acabó el tiempo y tu base tenía menos vida.' : S.fin.ganador === -1 ? 'Empate: cuenta como derrota.' : 'Tu base cayó.'); return; }
      try { const rs = await api('/cartas/ia/resultado', { id: r.id, acciones }); if (rs.estado) E = rs.estado; refrescarTrofeos(); resultadoModal(rs.gano, rs.premio, nivel, rs.gano ? '' : 'El servidor no pudo confirmar la partida.'); }
      catch (e) { resultadoModal(false, null, nivel, e.message); }
    }
    zona.addEventListener('click', (ev) => {
      if (S.fin || ocupado || S.activo !== 0) { const sl = ev.target.closest('.bt-slot'); if (sl && !S.fin) { const cr = S.J[+sl.dataset.j].campo[+sl.dataset.c]; if (cr) { sel = { t: 'campo', j: +sl.dataset.j, c: +sl.dataset.c }; refrescar(); } } return; }
      const carta = ev.target.closest('.bt-carta'), sl = ev.target.closest('.bt-slot'), bs = ev.target.closest('.bt-base');
      if (carta) { const i = +carta.dataset.i; sel = (sel && sel.t === 'mano' && sel.i === i) ? null : { t: 'mano', i }; modo = null; texto = 'Es tu turno.'; refrescar(); return; }
      const j = sl ? +sl.dataset.j : bs ? +bs.dataset.j : null, c = sl ? +sl.dataset.c : bs ? -1 : null;
      if (j === null) return;
      if (sel && sel.t === 'mano' && modo === 'objetivo') { const a = M.acciones(S).find((x) => x.t === 'j' && x.i === sel.i && x.o && x.o.j === j && x.o.c === c); if (a) { hacer(a); return; } }
      if (sel && sel.t === 'campo' && sel.j === 0 && j === 1) { const a = M.acciones(S).find((x) => x.t === 'a' && x.c === sel.c && x.o === c); if (a) { hacer(a); return; } toast('Ese objetivo no es válido ahora.'); return; }
      if (sl && S.J[j].campo[c]) { sel = { t: 'campo', j, c }; modo = null; refrescar(); } else { sel = null; modo = null; refrescar(); }
    });
    refrescar();
  }
  function resultadoModal(gano, premio, nivel, motivo) {
    document.querySelectorAll('.com-modal').forEach((m) => m.remove());
    const velo = el('div', 'modal-velo com-modal'), caja = el('div', 'modal bloque com-caja ct-resultado'); caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true');
    caja.append(el('h3', '', gano ? '¡Victoria!' : 'Derrota'));
    if (gano && premio) {
      const l = el('ul', 'ct-lista'); if (premio.primera) l.append(el('li', '', `Primer triunfo contra este rival: ${premio.puntos - premio.diario} puntos${premio.gratis ? ` y ${premio.gratis} sobre${premio.gratis > 1 ? 's' : ''} gratis` : ''}.`)); if (premio.diario) l.append(el('li', '', `Bono de hoy: ${premio.diario} puntos.`)); if (!l.childNodes.length) l.append(el('li', '', 'Ya habías vencido a este rival: esta vez sin premio.'));
      caja.append(l);
    } else caja.append(el('p', 'nota', motivo || 'Ajusta tu mazo y vuelve a intentarlo.'));
    const cerrar = () => { velo.remove(); vivo = true; cargarEstado().catch(() => {}).then(() => marco()); };
    const f = el('div', 'ct-acc-fila'); f.append(boton('Volver a Cartas', 'btn-madera', cerrar)); caja.append(f); velo.append(caja); document.body.append(velo);
  }

  // ---------------------------------------------------------------- duelos de mazos entre contactos
  async function pintarDuelos(cont) {
    const p = panel('Duelos con tus contactos', 'Reta a un contacto: tú eliges tu mazo, y cuando acepte con el suyo se juega solo. Podrás ver la repetición.'); cont.append(p);
    const cuerpo = el('div'); p.append(cuerpo); cuerpo.append(el('p', 'vacio', 'Cargando…'));
    try {
      const [lista, cts] = await Promise.all([api('/cartas/pvp/lista'), api('/contactos')]);
      if (!cuerpo.isConnected) return; cuerpo.replaceChildren();
      const yo = (sesion().usuario || sesion().nombre || '').toLowerCase();
      const mazoSel = selectorMazo(); const l1 = el('label', 'ct-elegir'); l1.append(el('span', '', 'Tu mazo:'), mazoSel); cuerpo.append(l1);
      const quien = el('select', 'campo'); quien.setAttribute('aria-label', 'Contacto a retar'); for (const a of cts.amigos) { const o = el('option', '', a.usuario); o.value = a.usuario; quien.append(o); }
      if (cts.amigos.length) { const l2 = el('label', 'ct-elegir'); l2.append(el('span', '', 'Retar a:'), quien, boton('Retar', 'btn-madera chico', async (e) => { e.currentTarget.disabled = true; try { await api('/cartas/pvp/retar', { con: quien.value, slot: Number(mazoSel.value) }); AX.toast('Reto enviado'); marco(); } catch (er) { AX.toast(er.message); e.currentTarget.disabled = false; } })); cuerpo.append(l2); }
      else cuerpo.append(el('p', 'nota', 'Agrega contactos para retarlos a un duelo.'));
      if (!lista.duelos.length) cuerpo.append(el('p', 'vacio', 'Todavía no hay duelos.'));
      for (const d of lista.duelos) {
        const mio = d.de.toLowerCase() === yo, otro = mio ? d.a : d.de, f = el('div', 'ct-duelo');
        const info = el('div'); let est = '';
        if (d.estado === 'esperando') est = mio ? 'Esperando respuesta' : 'Te retó'; else if (d.estado === 'terminado') est = d.ganador === -1 ? 'Empate' : ((d.ganador === 0) === mio ? 'Ganaste' : 'Perdiste'); else est = d.estado === 'rechazado' ? 'Rechazado' : 'Vencido';
        info.append(el('b', '', otro), el('small', '', est)); f.append(info);
        if (d.estado === 'esperando' && !mio) { f.append(boton('Aceptar', 'btn-madera chico', async (e) => { e.currentTarget.disabled = true; try { const r = await api('/cartas/pvp/aceptar', { id: d.id, slot: Number(mazoSel.value) }); refrescarTrofeos(); await verDuelo(d.id); } catch (er) { AX.toast(er.message); e.currentTarget.disabled = false; } }), boton('Rechazar', 'btn-vidrio chico', async () => { try { await api('/cartas/pvp/rechazar', { id: d.id }); marco(); } catch (er) { AX.toast(er.message); } })); }
        else if (d.estado === 'terminado') f.append(boton('Ver', 'btn-vidrio chico', () => verDuelo(d.id)));
        cuerpo.append(f);
      }
    } catch (e) { cuerpo.replaceChildren(el('p', 'form-msg mal', e.message)); }
  }
  async function verDuelo(id) {
    try {
      const d = await api('/cartas/pvp/ver', { id }); await catalogo();
      const sim = M.simular(d.mazoDe, d.mazoA, d.semilla, 7, 7, {}), S = M.nuevo(d.mazoDe, d.mazoA, d.semilla, {});
      const raiz = $('cartas-contenido'); raiz.replaceChildren();
      const cab = el('div', 'bt-cab'); cab.append(el('b', '', `${d.de} contra ${d.a}`), boton('Cerrar', 'btn-vidrio chico', () => { vivo = true; marco(); })); const zona = el('div'); raiz.append(cab, zona);
      const T = tablero(zona, { nombres: [d.de, d.a], verMano: false });
      let i = 0, auto = true, texto = '';
      const nom = (j) => (j === 0 ? d.de : d.a);
      function pasar() { if (i >= sim.acciones.length || S.fin) return false; const { a } = sim.acciones[i++]; M.aplicar(S, a); texto = S.fin ? '' : `Turno ${S.turno}: ${nom(S.activo)}`; return true; }
      function pintarV() {
        const P = T.pintar(S, { texto }); P.acc.replaceChildren(); P.insp.replaceChildren();
        const ult = S.log && S.log.length ? S.log[S.log.length - 1] : ''; P.insp.append(el('p', 'nota', ult.replace(/J1/g, d.de).replace(/J2/g, d.a)));
        if (S.fin) { P.acc.append(el('p', 'bt-fin', S.fin.ganador === -1 ? 'Empate' : `Ganó ${nom(S.fin.ganador)}`)); }
        else { P.acc.append(boton(auto ? 'Pausar' : 'Reanudar', 'btn-vidrio chico', () => { auto = !auto; pintarV(); if (auto) bucle(); }), boton('Paso', 'btn-vidrio chico', () => { auto = false; pasar(); pintarV(); }), boton('Saltar al final', 'btn-vidrio chico', () => { auto = false; while (pasar()); pintarV(); }));
        }
      }
      async function bucle() { while (auto && vivo && Nav.actual() === 'cartas' && pasar()) { pintarV(); await espera(reducido() ? 100 : 700); } pintarV(); }
      pintarV(); bucle();
    } catch (e) { AX.toast(e.message); }
  }

  window.Cartas = { alMostrar, arte, cartaEl };
})();
