// Defensa de la Taberna: pantalla y dibujo. Las reglas están en defensa_motor.js.
// Progreso en localStorage "antrax.defensa2".
(() => {
  'use strict';
  const { el } = AX, M = window.MotorDefensa;
  const LW = 300, TOPE = 46, FRANJA = 34, BARRA = 98, U = 50, SANS = 'Figtree, system-ui, sans-serif', SERIF = 'Grenze, Georgia, serif';
  const base = () => ({ mejor: 0, bajas: 0, partidas: 0 });
  function leer() {
    const d = Object.assign(base(), AX.leer('defensa2', null) || {});
    if (!d.est) d.est = d.mejor >= 15 ? { '0-0': 1 } : {};      // quien ya aguantaba 15 rondas entra con la Pradera ganada
    d.inf = d.inf || {}; d.taller = d.taller || {}; d.vistos = d.vistos || []; return d;
  }
  const guardar = (d) => AX.guardar('defensa2', d);
  function resumen() { const d = leer(); return { oleadaDefensa: d.mejor, bajasDefensa: d.bajas }; }
  const extra = (d, m) => Math.max(0, Math.min(3, Math.floor(((d.inf[m] || 0) - M.MAPAS[m].meta) / 10)));
  const totalEst = (d) => Object.values(d.est).reduce((a, b) => a + b, 0) + M.MAPAS.reduce((a, _, m) => a + extra(d, m), 0);
  const libresEst = (d) => totalEst(d) - M.gastado(d.taller);
  const abierto = (d, m) => m === 0 || !!d.est[`${m - 1}-0`];
  const ganados = (d) => M.MAPAS.filter((_, m) => d.est[`${m}-0`]).length;
  const estr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

  // Colores de cada mapa: suelo, camino, detalle y sombra.
  const TEMA = {
    pradera: { V: ['#3c7a3c', '#418443', '#377038', '#468c47'], T: ['#a57f54', '#9b764c', '#b08a5e', '#94704a'], brizna: '#5fae58', piedra: '#c9a77b', fondo: '#2c5531', luz: 'rgba(255,190,110,.12)', noche: 'rgba(18,6,44,.6)' },
    bosque: { V: ['#23452f', '#284d34', '#1f3e2a', '#2c5439'], T: ['#6b5a44', '#62523e', '#74624b', '#5a4b39'], brizna: '#3d7a4e', piedra: '#8d7a5e', fondo: '#182f22', luz: 'rgba(120,220,190,.10)', noche: 'rgba(8,8,38,.68)' },
    desierto: { V: ['#d8b873', '#cfae68', '#dfc07d', '#c9a661'], T: ['#a8834e', '#9e7a47', '#b18c57', '#947141'], brizna: '#b8954f', piedra: '#d9bd86', fondo: '#b08f52', luz: 'rgba(255,235,170,.18)', noche: 'rgba(74,26,10,.5)' },
    mina: { V: ['#4a4d59', '#50535f', '#444752', '#565a67'], T: ['#7a6a58', '#716150', '#837361', '#675848'], brizna: '#6a6e7c', piedra: '#9a8a74', fondo: '#30323b', luz: 'rgba(255,180,90,.14)', noche: 'rgba(6,6,18,.72)' },
    infierno: { V: ['#6b2626', '#742b2a', '#612121', '#7c3030'], T: ['#3a2a30', '#33252b', '#423138', '#2d2026'], brizna: '#9a3d34', piedra: '#5b444c', fondo: '#421616', luz: 'rgba(255,120,40,.2)', noche: 'rgba(24,2,8,.62)' },
    fin: { V: ['#d9d6a0', '#d2cf98', '#e0ddaa', '#cac78f'], T: ['#6e5a86', '#66527d', '#776291', '#5d4a73'], brizna: '#b7b47c', piedra: '#8f7aa8', fondo: '#1a1228', luz: 'rgba(200,150,255,.14)', noche: 'rgba(16,4,38,.62)' }
  };
  const PINTA = { zombi: ['#4f9a4a', '#2f8f97', '#34406f', '#1f3a1d'], momia: ['#cdb98a', '#b9a373', '#a08c60', '#3a2a10'], esqueleto: ['#d8d8cf', '#c9c9c0', '#bdbdb4', '#222'], creeper: ['#58b84a', '#58b84a', '#3f8f36', '#0e300c'], caballero: ['#b8c2cf', '#8e9aab', '#6b7688', '#ff5a4a'],
    bruja: ['#c9a58a', '#5a3a78', '#43295c', '#3f1d5e'], ender: ['#231a30', '#1c1527', '#1c1527', '#d58bff'], golem: ['#cfd3d6', '#cfd3d6', '#a9aeb3', '#e25a4a'], faraon: ['#d9a93c', '#2f6f9f', '#b98a2c', '#101a3a'], guardian: ['#6d7f86', '#54646b', '#454f55', '#5cf0ff'], senor: ['#3b2026', '#5b2222', '#2d1519', '#ffb03c'],
    creeperon: ['#3fae8f', '#3fae8f', '#2a7d66', '#06231b'], reyhueso: ['#efe9d2', '#7a3040', '#cfc9b4', '#ff4a3a'], hechicera: ['#b9d19a', '#8a2f5a', '#5e1f3e', '#5a0f2a'], coloso: ['#2c1a48', '#3a2260', '#22143a', '#ff7bf0'], reyslime: ['#b06be0'], espectro: ['#e06a7a'] };
  // Jefes que comparten silueta con un enemigo común, con sus propios colores y corona.
  const FORMA = { creeperon: 'creeper', reyslime: 'slime', reyhueso: 'esqueleto', hechicera: 'bruja', coloso: 'ender', espectro: 'fantasma' };

  // Suelo de un mapa, pintado una sola vez. Mide 6 × 8 casillas de 50.
  const suelos = {};
  function suelo(m) {
    if (suelos[m]) return suelos[m];
    const W = M.COLS * U, H = M.FILAS * U, P = 5, te = TEMA[M.MAPAS[m].id], ge = M.geo[m], r = AX.rng(4711 + m * 97);
    const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; const k = c.getContext('2d'); k.scale(2, 2);
    const cam = (f, q) => q >= 0 && q < M.COLS && f >= 0 && f < M.FILAS && ge.camino.has(f * M.COLS + q), blo = (f, q) => ge.bloq.has(f * M.COLS + q), al = (L) => L[Math.floor(r() * 4)];
    for (let y = 0; y < H; y += P) for (let x = 0; x < W; x += P) { k.fillStyle = al(cam(Math.floor(y / U), Math.floor(x / U)) ? te.T : te.V); k.fillRect(x, y, P, P); }
    for (let f = 0; f < M.FILAS; f++) for (let q = 0; q < M.COLS; q++) {
      const x = q * U, y = f * U;
      if (blo(f, q)) {
        const lava = M.MAPAS[m].id === 'infierno';
        for (let b = 0; b < U; b += P) for (let a = 0; a < U; a += P) { k.fillStyle = al(lava ? ['#ff7a1c', '#ff9a2e', '#f25c12', '#ffb84a'] : ['#140c22', '#1a1030', '#100919', '#221640']); k.fillRect(x + a, y + b, P, P); }
        k.fillStyle = 'rgba(0,0,0,.4)'; k.fillRect(x, y, U, 6); k.fillRect(x, y, 4, U);
        if (!lava) for (let i = 0; i < 7; i++) { k.fillStyle = i % 2 ? '#c9b3ff' : '#fff'; k.fillRect(x + 6 + r() * 38, y + 8 + r() * 36, 2, 2); }
      } else if (cam(f, q)) {
        if (!cam(f - 1, q)) { k.fillStyle = 'rgba(20,8,6,.42)'; k.fillRect(x, y, U, 7); k.fillStyle = 'rgba(20,8,6,.18)'; k.fillRect(x, y + 7, U, 5); }
        if (!cam(f, q - 1)) { k.fillStyle = 'rgba(20,8,6,.3)'; k.fillRect(x, y, 5, U); }
        for (const [df, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (!cam(f + df, q + dc) && !blo(f + df, q + dc)) for (let z = 0; z < U; z += P) if (r() < 0.5) { k.fillStyle = al(te.V); k.fillRect(dc < 0 ? x : dc > 0 ? x + U - P : x + z, df < 0 ? y : df > 0 ? y + U - P : y + z, P, P); }
        for (let z = 0; z < 3; z++) { const a = x + 8 + r() * 32, b = y + 14 + r() * 26; k.fillStyle = 'rgba(30,14,10,.35)'; k.fillRect(a, b + 2, 7, 4); k.fillStyle = te.piedra; k.fillRect(a, b, 7, 4); }
      } else { k.strokeStyle = 'rgba(255,255,255,.12)'; k.lineWidth = 1; k.strokeRect(x + 5.5, y + 5.5, U - 11, U - 11); for (let z = 0; z < 4; z++) { const a = x + 5 + r() * 38, b = y + 6 + r() * 34; k.fillStyle = te.brizna; k.fillRect(a, b, 2, 5); k.fillRect(a + 3, b + 2, 2, 3); } }
    }
    const v = k.createRadialGradient(W / 2, H * 0.45, W * 0.35, W / 2, H * 0.45, H * 0.68); v.addColorStop(0, te.luz); v.addColorStop(1, te.noche); k.fillStyle = v; k.fillRect(0, 0, W, H);
    return (suelos[m] = c);
  }

  function crear(cuerpo, marco) {
    const LH = Math.max(440, Math.min(760, AX.alturaLogica ? AX.alturaLogica(cuerpo, LW) : 470));
    const alto = LH - TOPE - FRANJA - BARRA, CEL = Math.min(U, Math.floor(alto / M.FILAS)), K = CEL / U, GX = Math.round((LW - CEL * M.COLS) / 2), GY = TOPE + Math.round((alto - CEL * M.FILAS) / 2);
    const Son = window.Atrapagemas ? window.Atrapagemas.Son : null, ultSon = {};
    const sfx = (f, d, t, v, f2) => { if (Son && Son.tono && !Son.mudo()) { const a = performance.now(); if (a - (ultSon[f2] || 0) < 55) return; ultSon[f2] = a; Son.abrir(); Son.tono(f, d, t, v, f2); } };
    const cv = el('canvas', 'atrapa-cv'); cv.width = LW * 2; cv.height = LH * 2;
    const g = cv.getContext('2d'); g.scale(2, 2);
    const caja = el('div', 'atrapa'); caja.append(cv); cuerpo.append(caja);
    if (AX.ajustarCaja) AX.ajustarCaja(caja, cv, cuerpo, LW, LH);
    const velo = el('div', 'atrapa-velo ag-velo'); caja.append(velo);
    const rr = AX.rng(Date.now() | 1);

    let vivo = true, raf = 0, ultimo = 0, G = null, datos = leer(), adorno = [];
    // Lo que solo importa en pantalla.
    let V = null; const vista = () => ({ sel: 0, torre: null, vel: 1, auto: false, pausa: false, espera: 0, poderes: false, apunta: null, fantasma: null, fx: [], textos: [], sacudida: 0, aviso: null, destello: 0 });
    const boton = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; b.addEventListener('click', f); return b; };
    const permitidas = () => M.TORRES.map((t) => t.desde <= Math.max(G ? G.mapa : 0, ganados(datos)));
    const limpiarVelo = () => { g.fillStyle = '#160e26'; g.fillRect(0, 0, LW, LH); velo.replaceChildren(); velo.hidden = false; velo.scrollTop = 0; };
    const avisar = (txt, color, v) => { V.aviso = { txt, color: color || '#fff', v: v || 2.4 }; };

    function empezar(mapa = 0, dif = 0, guardado = null) {
      datos = leer(); G = M.nueva({ mapa, dif, taller: datos.taller, semilla: Date.now(), guardado }); V = vista();
      adorno = M.geo[mapa].libres.map((cas) => ({ cas, t: Math.floor(rr() * 6) })); velo.hidden = true; cabecera(); sfx(420, 0.1, 'triangle', 0.05, 640);
    }
    const cabecera = () => marco.info(G ? (G.infinito ? `Ronda ${G.oleada}` : `Ronda ${G.oleada} de ${M.MAPAS[G.mapa].meta}`) : '');
    function guardarPartida() { if (G && !G.fin && !G.enOleada && (G.oleada || G.torres.length)) { datos.partida = M.guardar(G); guardar(datos); } }
    function lanzar() {
      if (!G || G.enOleada || G.fin) return false;
      guardarPartida(); M.lanzar(G); V.torre = V.torre && G.torres.includes(V.torre) ? V.torre : null; cabecera();
      if (G.oleada > datos.mejor) { datos.mejor = G.oleada; guardar(datos); window.dispatchEvent(new Event('trofeos-cambio')); }
      const nuevo = M.proxima(G.mapa, G.oleada).map(([t]) => t).find((t) => M.ENEMIGOS[t].txt && !datos.vistos.includes(t));
      if (nuevo) { datos.vistos.push(nuevo); guardar(datos); avisar(`${M.ENEMIGOS[nuevo].nombre}: ${M.ENEMIGOS[nuevo].txt}`, '#ffd97a', 4.5); }
      return true;
    }
    // Convierte lo que pasó en las reglas en chispas, textos y sonidos.
    function efectos() {
      for (const e of G.ev) {
        const x = (e.x || 0) * U, y = (e.y || 0) * U;
        if (e.t === 'muere') { datos.bajas++; V.textos.push({ x, y: y - 8, txt: `+${e.oro}`, v: 0.8 }); if (V.fx.length < 90) for (let i = 0; i < 5; i++) V.fx.push({ x, y, vx: (rr() - 0.5) * 90, vy: (rr() - 0.8) * 70, v: 0.5, tipo: 'p', color: (PINTA[e.id] || ({ arana: ['#4a3b52'], reina: ['#7a2f4a'], slime: ['#6fd36a'], slimito: ['#6fd36a'], fantasma: ['#cfe6ff'], blaze: ['#ffb03c'], dragon: ['#8a4bd6'] })[e.id] || ['#fff'])[0] }); sfx(180 + rr() * 60, 0.06, 'square', 0.03, 90); if (M.ENEMIGOS[e.id].jefe) { V.fx.push({ x, y, v: 0.35, tipo: 'boom', r: 70 }); V.sacudida = 0.4; } }
        else if (e.t === 'boom') { V.fx.push({ x, y, v: 0.35, tipo: 'boom', r: e.r * U, frio: e.id === 'hielo', ven: e.id === 'veneno' }); if (e.id === 'tnt') sfx(90, 0.2, 'sawtooth', 0.06, 40); }
        else if (e.t === 'rayo') { V.fx.push({ tipo: 'rayo', pts: e.pts.map(([a, b]) => [a * U, b * U]), v: 0.18 }); sfx(900, 0.1, 'sawtooth', 0.03, 300); }
        else if (e.t === 'llama') { V.fx.push({ tipo: 'llama', x, y, a: e.a, r: e.r * U, azul: e.azul, v: 0.2 }); }
        else if (e.t === 'tiro') { if (e.id === 'tnt') sfx(120, 0.05, 'sawtooth', 0.03, 70); else sfx(e.id === 'ballesta' ? 300 : 640, 0.05, 'square', 0.02, e.id === 'ballesta' ? 160 : 480); }
        else if (e.t === 'inmune') { if (rr() < 0.2) V.textos.push({ x, y: y - 14, txt: 'Inmune', v: 0.6 }); }
        else if (e.t === 'salto') V.fx.push({ x, y, v: 0.4, tipo: 'sube', c: '#d58bff' });
        else if (e.t === 'entra') { V.sacudida = 0.3; sfx(120, 0.2, 'sawtooth', 0.06, 60); if (AX.vibrar) AX.vibrar(30); }
        else if (e.t === 'oro') V.textos.push({ x, y: y - 16, txt: `+${e.oro}`, v: 1.3 });
        else if (e.t === 'ronda') { sfx(220, 0.18, 'sawtooth', 0.05, 140); if (e.jefe) avisar(`¡Llega: ${M.ENEMIGOS[e.jefe].nombre}!`, '#ff8a7a', 3); else if (e.horda) avisar('¡Viene una horda!', '#ffb47a', 2); }
        else if (e.t === 'poder') { if (e.id === 'meteoro') { V.fx.push({ x, y, v: 0.35, tipo: 'boom', r: 78 }); V.sacudida = 0.4; sfx(70, 0.4, 'sawtooth', 0.09, 30); } else { V.destello = 0.5; V.color = { helada: '#9fe8ff', fiebre: '#ff9a3c', reparar: '#7af0a0' }[e.id]; sfx(520, 0.25, 'triangle', 0.06, 1040); } }
        else if (e.t === 'fin') { V.textos.push({ x: 150, y: 190, txt: `Ronda superada +${e.oro}`, v: 1.6, grande: true }); sfx(660, 0.12, 'triangle', 0.06, 990); V.espera = 1.6; }
      }
      G.ev.length = 0;
    }
    function paso(dt) {
      if (!G || !V || G.fin) return;
      if (!V.pausa) {
        const era = G.enOleada; let q = dt * V.vel; while (q > 1e-6 && !G.fin) { const p = Math.min(0.05, q); M.paso(G, p); q -= p; }
        efectos();
        if (era && !G.enOleada) { if (G.infinito) hito(); guardarPartida(); guardar(datos); window.dispatchEvent(new Event('trofeos-cambio')); }
        if (G.fin) { terminar(); return; }
        if (!G.enOleada && V.auto && G.oleada > 0) { V.espera -= dt; if (V.espera <= 0) lanzar(); }
      }
      for (const f of V.fx) { f.v -= dt; if (f.tipo === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 180 * dt; } } V.fx = V.fx.filter((f) => f.v > 0);
      for (const t of V.textos) { t.y -= 22 * dt; t.v -= dt; } V.textos = V.textos.filter((t) => t.v > 0).slice(-24);
      V.sacudida = Math.max(0, V.sacudida - dt); V.destello = Math.max(0, V.destello - dt); if (V.aviso && (V.aviso.v -= dt) <= 0) V.aviso = null;
    }
    function hito() { const a = extra(datos, G.mapa); if (G.oleada > (datos.inf[G.mapa] || 0)) datos.inf[G.mapa] = G.oleada; if (extra(datos, G.mapa) > a) avisar('¡Ganaste una estrella para el Taller!', '#ffd36a', 3.5); }

    // ---------- Pantallas ----------
    function mini(m, w, h) { const c = el('canvas', 'td-mini'); c.width = w * 2; c.height = h * 2; c.getContext('2d').drawImage(suelo(m), 0, 0, w * 2, h * 2); return c; }
    function terminar() {
      const gano = G.fin === 'gano', m = G.mapa, info = M.MAPAS[m]; datos.partidas++; datos.partida = null; limpiarVelo(); marco.info('');
      const caj = el('div', 'ag-menu ag-fin' + (gano ? ' td' : ''));
      if (gano) {
        const antes = ganados(datos), e = M.estrellas(G), k = `${m}-${G.dif}`, previo = datos.est[k] || 0; datos.est[k] = Math.max(previo, e); guardar(datos);
        sfx(520, 0.4, 'triangle', 0.08, 1300); if (window.FX && FX.desde) setTimeout(() => caj.isConnected && FX.desde(caj.querySelector('h3'), { n: 34, fuerza: 330, arriba: true, vida: 1.1 }), 180);
        caj.append(el('h3', '', `¡${info.nombre} a salvo!`), el('div', 'cd-estrellas', estr(e)));
        const ul = el('ul', 'ag-res'); ul.append(el('li', '', `Aguantaste ${info.meta} rondas con ${G.vidas} de ${G.max} vidas`), el('li', '', `Monstruos derrotados: ${G.bajas}`));
        if (e > previo) ul.append(el('li', 'ag-gana', `+${e - previo} ${e - previo === 1 ? 'estrella' : 'estrellas'} para el Taller`));
        if (ganados(datos) > antes) { if (M.MAPAS[m + 1]) ul.append(el('li', 'ag-gana', `Mapa nuevo: ${M.MAPAS[m + 1].nombre}`)); for (const t of M.TORRES) if (t.desde === m + 1) ul.append(el('li', 'ag-gana', `Torre nueva: ${t.nombre}`)); ul.append(el('li', 'ag-gana', 'Dificultad difícil abierta en este mapa')); }
        caj.append(ul); if (e < 3) caj.append(el('p', 'ag-sub', 'Termina con más vidas para ganar las tres estrellas.'));
        if (M.MAPAS[m + 1]) caj.append(boton('Siguiente mapa', 'btn-madera', () => ficha(m + 1)));
        caj.append(boton('Seguir en modo infinito', M.MAPAS[m + 1] ? 'btn-vidrio' : 'btn-madera', () => { G.fin = null; G.infinito = true; velo.hidden = true; cabecera(); guardarPartida(); avisar('Modo infinito: aguanta lo que puedas', '#ffd36a', 3); }));
        if (libresEst(datos) > 0) caj.append(boton(`Taller: ${libresEst(datos)} estrellas`, 'btn-vidrio', taller));
      } else {
        guardar(datos); sfx(200, 0.4, 'sawtooth', 0.07, 50);
        caj.append(el('h3', '', 'La taberna cayó'), el('div', 'ag-puntos', String(G.oleada)), el('p', 'ag-sub', G.infinito ? 'rondas en modo infinito' : `de ${info.meta} rondas en ${info.nombre}`));
        const ul = el('ul', 'ag-res'); ul.append(el('li', '', `Monstruos derrotados: ${G.bajas}`), el('li', '', `Tu mejor marca: ronda ${datos.mejor}`)); caj.append(ul, el('p', 'td-consejo', consejo()));
        const { mapa, dif } = G; caj.append(boton('Intentar otra vez', 'btn-madera', () => empezar(mapa, dif)));
        if (libresEst(datos) > 0) caj.append(boton(`Taller: ${libresEst(datos)} estrellas`, 'btn-vidrio', taller));
      }
      caj.append(boton('Mapas', 'btn-vidrio', menu)); velo.append(caj); window.dispatchEvent(new Event('trofeos-cambio'));
    }
    function consejo() {
      const n = (id) => G.torres.filter((t) => t.id === id).length;
      if (G.oro > 250) return `Te sobraron $${Math.floor(G.oro)}. Gástalos en mejoras o en poderes antes de cada ronda.`;
      if (!n('hielo')) return 'Consejo: un Mago de hielo junto a tus torres fuertes les da mucho más tiempo para disparar.';
      if (!G.torres.some((t) => t.nv >= 5)) return 'Consejo: lleva una torre al nivel 5 y elige su especialidad. Cambia mucho la partida.';
      if (G.torres.length < 9) return 'Consejo: pon más torres donde el camino da vueltas, así disparan varias veces al mismo enemigo.';
      return 'Consejo: usa tus estrellas en el Taller. Esas mejoras valen para todas las partidas.';
    }
    function menu() {
      G = null; V = null; datos = leer(); limpiarVelo(); marco.info('');
      const caj = el('div', 'ag-menu'), cab = el('div', 'ag-cab'); cab.append(el('h3', '', 'Elige un mapa'), el('span', 'td-est', `★ ${totalEst(datos)}`));
      caj.append(cab); const p = datos.partida;
      if (p && M.MAPAS[p.mapa]) caj.append(boton(`Continuar: ${M.MAPAS[p.mapa].nombre}, ronda ${p.oleada + 1}`, 'btn-madera', () => empezar(p.mapa, p.dif, p)));
      M.MAPAS.forEach((x, m) => {
        const ok = abierto(datos, m), b = boton('', 'ag-mundo td-mapa' + (ok ? '' : ' bloq'), () => (ok ? ficha(m) : AX.toast(`Primero gana en ${M.MAPAS[m - 1].nombre}.`))), i = el('span', 'ag-m-info');
        i.append(el('strong', '', x.nombre), el('span', '', ok ? `Aguanta ${x.meta} rondas` : `Gana en ${M.MAPAS[m - 1].nombre} para abrirlo`));
        if (ok) { const n = datos.est[`${m}-0`] || 0, h = datos.est[`${m}-1`] || 0; i.append(el('em', '', n ? estr(n) + (h ? `  Difícil ${estr(h)}` : '') : 'Sin ganar')); if (datos.inf[m]) i.append(el('span', '', `Infinito: ronda ${datos.inf[m]}`)); }
        b.append(mini(m, 48, 64), i); caj.append(b);
      });
      const f = el('div', 'ag-fila'); f.append(boton(libresEst(datos) > 0 ? `Taller (${libresEst(datos)} ★)` : 'Taller', 'btn-vidrio', taller), boton('Cómo se juega', 'btn-vidrio', ayuda)); caj.append(f);
      caj.append(el('p', 'ag-tot', datos.mejor ? `Mejor: ronda ${datos.mejor}. ${AX.formato ? AX.formato(datos.bajas) : datos.bajas} monstruos derrotados` : 'Todavía sin partidas')); velo.append(caj);
    }
    function ficha(m) {
      G = null; V = null; limpiarVelo(); marco.info(''); const x = M.MAPAS[m], caj = el('div', 'ag-menu td'); let dif = 0;
      caj.append(el('h3', '', x.nombre)); const im = mini(m, 120, 160), fi = el('div', 'td-ficha'); im.classList.add('grande'); const ul = el('ul', 'ag-ayuda'); ul.append(el('li', '', `${x.txt} Aguanta ${x.meta} rondas para ganar.`), el('li', '', `Jefes: ${x.jefes.map((q) => M.ENEMIGOS[q].nombre).join(', ')}.`));      const raros = x.mezcla.map(([, t]) => M.ENEMIGOS[t]).filter((e) => e.txt).slice(0, 3); for (const e of raros) ul.append(el('li', '', `${e.nombre}: ${e.txt}.`)); fi.append(im, ul); caj.append(fi);
      const dificil = !!datos.est[`${m}-0`], fila = el('div', 'ag-fila'), bs = M.DIF.map((d, i) => { const b = boton(d.nombre, 'btn-vidrio td-dif', () => { if (i && !dificil) { AX.toast('Primero gana este mapa en normal.'); return; } dif = i; marcar(); }); if (i && !dificil) b.classList.add('bloq'); return b; });
      const nota = el('p', 'ag-sub', ''), marcar = () => { bs.forEach((b, i) => { b.classList.toggle('on', i === dif); b.setAttribute('aria-pressed', String(i === dif)); }); nota.textContent = dif ? 'Difícil: enemigos con 60% más vida. Da hasta 3 estrellas más.' : 'Normal: da hasta 3 estrellas, según las vidas que te queden.'; }; marcar();
      fila.append(...bs); caj.append(fila, nota); if (datos.partida) caj.append(el('p', 'td-consejo', 'Tienes una partida guardada. Si empiezas esta, se borra la otra.'));
      caj.append(boton('Jugar', 'btn-madera', () => { datos.partida = null; guardar(datos); empezar(m, dif); }), boton('Volver a los mapas', 'btn-vidrio', menu)); velo.append(caj);
    }
    function taller() {
      G = null; V = null; limpiarVelo(); marco.info(''); const L = libresEst(datos), caj = el('div', 'ag-menu'), cab = el('div', 'ag-cab'); cab.append(el('h3', '', 'Taller'), el('span', 'td-est', `★ ${L}`));
      caj.append(cab, el('p', 'ag-sub', 'Mejoras para siempre, en todos los mapas. Se pagan con las estrellas que ganas.'));
      for (const t of M.TALLER) {
        const n = datos.taller[t.id] || 0, f = el('div', 'ag-mejora'), i = el('div', 'ag-m-info'), pips = el('div', 'ag-pips'); for (let k = 0; k < t.max; k++) pips.append(el('i', k < n ? 'on' : ''));
        i.append(el('strong', '', t.nombre), el('span', '', n ? t.txt(n) : `Siguiente: ${t.txt(1)}`), pips); const c = M.costoTaller(n), b = boton(n >= t.max ? 'Listo' : `${c} ★`, 'btn-madera ag-precio', () => { datos.taller[t.id] = n + 1; guardar(datos); sfx(520, 0.1, 'triangle', 0.06, 880); const y = velo.scrollTop; taller(); velo.scrollTop = y; });
        b.disabled = n >= t.max || L < c; b.setAttribute('aria-label', n >= t.max ? `${t.nombre}, completa` : `Mejorar ${t.nombre} por ${c} estrellas`); f.append(i, b); caj.append(f);
      }
      if (M.gastado(datos.taller)) caj.append(boton('Recuperar todas las estrellas', 'btn-vidrio', () => { datos.taller = {}; guardar(datos); taller(); }));
      caj.append(boton('Volver a los mapas', 'btn-vidrio', menu)); velo.append(caj);
    }
    function ayuda() {
      G = null; V = null; limpiarVelo(); const caj = el('div', 'ag-menu td'), a = el('ul', 'ag-ayuda'), b = el('ul', 'ag-ayuda'); caj.append(el('h3', '', 'Cómo se juega'));
      for (const t of ['Elige una torre abajo y toca un espacio libre. Si dejas el dedo puesto ves su alcance.', 'Toca una torre para mejorarla. En el nivel 5 eliges una de dos especialidades y después sigue subiendo sin límite.', 'Con el botón Modo decides a quién dispara: al primero, al más fuerte o al más cercano.', 'En Poderes gastas oro para salir de un apuro.', 'Una torre recién puesta se vende por lo mismo que costó.', 'La partida se guarda sola al terminar cada ronda.']) a.append(el('li', '', t));
      const tiene = ganados(datos); for (const t of M.TORRES) b.append(el('li', '', `${t.nombre} ($${t.costo}): ${t.txt}${t.desde > tiene ? ` Se abre al ganar en ${M.MAPAS[t.desde - 1].nombre}.` : ''}`));
      caj.append(a, el('h3', 'td-h', 'Torres'), b, boton('Volver a los mapas', 'btn-vidrio', menu)); velo.append(caj);
    }

    // ---------- Dibujo ----------
    function brillo(x, y, r, c, a) { const h = g.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, c); h.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = h; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    const caja3 = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x, y, w, Math.max(1.5, h * 0.14)); g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(x + w * 0.8, y, w * 0.2, h); };
    function detalle(a) {
      const x = (a.cas % 6 + 0.5) * U, y = (Math.floor(a.cas / 6) + 0.5) * U, id = M.MAPAS[G.mapa].id; g.fillStyle = 'rgba(0,0,0,.25)';
      if (a.t > 2) return;
      if (id === 'pradera') { if (a.t === 0) { g.fillRect(x - 11, y + 5, 24, 5); caja3(x - 11, y - 7, 22, 14, '#2f7a3b'); g.fillStyle = '#ff7a9c'; g.fillRect(x - 6, y - 3, 3, 3); g.fillRect(x + 3, y + 1, 3, 3); } else if (a.t === 1) { g.fillRect(x - 9, y + 6, 21, 4); caja3(x - 9, y - 4, 18, 11, '#8b8f99'); } else for (const [q, w, c] of [[-9, 3, '#ffd84f'], [0, -4, '#ff8bb3'], [8, 4, '#9fd2ff']]) { g.fillStyle = '#2f7a3b'; g.fillRect(x + q, y + w, 2, 8); g.fillStyle = c; g.fillRect(x + q - 2, y + w - 4, 6, 5); } }
      else if (id === 'bosque') { if (a.t === 0) { g.fillRect(x - 13, y + 11, 30, 5); caja3(x - 3, y + 2, 7, 13, '#5b3d26'); caja3(x - 13, y - 12, 26, 16, '#1c4a2c'); caja3(x - 8, y - 19, 16, 9, '#235a36'); } else { caja3(x - 2, y, 5, 9, '#e8dcc6'); caja3(x - 7, y - 6, 15, 7, a.t === 1 ? '#c23b34' : '#8a5a3a'); } }
      else if (id === 'desierto') { if (a.t < 2) { g.fillRect(x - 6, y + 12, 18, 4); caja3(x - 4, y - 13, 8, 27, '#4f9148'); caja3(x - 12, y - 5, 6, 10, '#4f9148'); g.fillStyle = '#4f9148'; g.fillRect(x - 8, y + 1, 6, 4); } else { g.fillStyle = '#efe6cf'; g.fillRect(x - 9, y, 16, 3); g.fillRect(x - 9, y - 4, 4, 10); g.fillRect(x + 4, y - 3, 3, 9); } }
      else if (id === 'mina') { const c = ['#5ce0e6', '#ff5a5a', '#ffd36a'][a.t]; g.fillRect(x - 11, y + 8, 25, 4); caja3(x - 11, y - 9, 22, 18, '#636775'); g.fillStyle = c; for (const [q, w] of [[-7, -5], [1, -2], [-3, 3], [5, 4]]) g.fillRect(x + q, y + w, 4, 4); }
      else if (id === 'infierno') { if (a.t === 0) { caja3(x - 2, y + 1, 5, 11, '#d8b28a'); caja3(x - 9, y - 7, 19, 9, '#a8322c'); g.fillStyle = '#ffcf5a'; g.fillRect(x - 5, y - 5, 3, 3); g.fillRect(x + 3, y - 3, 3, 3); } else caja3(x - 9, y - 3, 18, 12, '#3a2026'); }
      else { if (a.t === 0) { g.fillRect(x - 7, y + 11, 19, 4); caja3(x - 7, y - 16, 14, 28, '#1f1530'); g.fillStyle = '#b07bff'; g.fillRect(x - 3, y - 20, 6, 5); } else { g.fillStyle = '#8f62b5'; g.fillRect(x - 1, y - 6, 3, 16); g.fillRect(x - 7, y - 2, 6, 3); g.fillStyle = '#d3a8ff'; g.fillRect(x - 3, y - 11, 7, 6); g.fillRect(x - 10, y - 5, 5, 5); } }
    }
    function cuerpoEnemigo(real, t, and, f, herido) {
      const id = FORMA[real] || real, z = Math.sin(and), Q = (c) => (f ? '#fff' : c), E = M.ENEMIGOS[real];
      if (id === 'arana' || id === 'reina') {
        const R = id === 'reina'; g.strokeStyle = Q(R ? '#4a1a2c' : '#2b2130'); g.lineWidth = R ? 3.2 : 2.2; for (const i of [-1, 1]) for (let k = 0; k < 4; k++) { const m = Math.sin(and + k * 1.6) * 3; g.beginPath(); g.moveTo(i * t * 0.4, 1); g.lineTo(i * t * 1.0, -7 + k * 3 + m); g.lineTo(i * t * 1.35, 5 + k * 3 + m); g.stroke(); }
        caja3(-t * 0.6, -t * 0.55, t * 1.2, t * 0.95, Q(R ? '#7a2f4a' : '#4a3b52')); caja3(-t * 0.42, t * 0.05, t * 0.84, t * 0.6, Q(R ? '#93405e' : '#5d4b67')); g.fillStyle = '#ff4a4a'; for (const q of [-0.3, -0.1, 0.12, 0.3]) g.fillRect(q * t - 1, t * 0.25, 2.4, 2.4); if (R) { g.fillStyle = '#ffd36a'; for (const q of [-0.35, -0.05, 0.25]) g.fillRect(q * t, -t * 0.8, t * 0.14, t * 0.28); g.fillRect(-t * 0.38, -t * 0.62, t * 0.8, t * 0.12); }
      } else if (id === 'slime' || id === 'slimito') { const a = 1 + z * 0.12; g.globalAlpha = 0.86; caja3(-t * 0.85, t * 0.85 - t * 1.6 / a, t * 1.7, t * 1.6 / a, Q(real === 'reyslime' ? '#b06be0' : '#6fd36a')); g.globalAlpha = 1; g.fillStyle = Q(real === 'reyslime' ? '#7a3fae' : '#3f9a45'); g.fillRect(-t * 0.42, -t * 0.25, t * 0.84, t * 0.8); g.fillStyle = '#163d1a'; g.fillRect(-t * 0.5, -t * 0.35, t * 0.26, t * 0.26); g.fillRect(t * 0.26, -t * 0.35, t * 0.26, t * 0.26); g.fillRect(t * 0.02, t * 0.1, t * 0.18, t * 0.16); }
      else if (id === 'fantasma') { const w = Math.sin(and * 0.7) * 4; g.globalAlpha = 0.92; caja3(-t * 0.45, -t * 0.4, t * 0.9, t * 0.8, Q(real === 'espectro' ? '#a83a4c' : '#5f7fc4')); g.fillStyle = Q(real === 'espectro' ? '#e06a7a' : '#7d9bd9'); g.beginPath(); g.moveTo(-t * 0.4, -t * 0.2); g.lineTo(-t * 1.6, -t * 0.4 + w); g.lineTo(-t * 0.4, t * 0.35); g.moveTo(t * 0.4, -t * 0.2); g.lineTo(t * 1.6, -t * 0.4 + w); g.lineTo(t * 0.4, t * 0.35); g.fill(); g.globalAlpha = 1; g.fillStyle = '#8dff9a'; g.fillRect(-t * 0.3, 0, t * 0.18, t * 0.16); g.fillRect(t * 0.12, 0, t * 0.18, t * 0.16); }
      else if (id === 'blaze') { if (!f) brillo(0, 0, t * 2, '#ffb03c', 0.5); g.fillStyle = Q('#ffd36a'); for (let k = 0; k < 6; k++) { const a = and * 0.35 + k * 1.05; g.fillRect(Math.cos(a) * t * 0.95 - 2, Math.sin(a) * t * 0.35 + (k % 2 ? t * 0.55 : 0) - 4, 4, 10); } caja3(-t * 0.45, -t * 0.95, t * 0.9, t * 0.8, Q('#ffb03c')); g.fillStyle = '#5b2a08'; g.fillRect(-t * 0.28, -t * 0.62, t * 0.2, t * 0.14); g.fillRect(t * 0.1, -t * 0.62, t * 0.2, t * 0.14); }
      else if (id === 'dragon') { const w = Math.sin(and * 0.6) * 9; if (!f) brillo(0, 0, t * 2.4, '#9a4bff', 0.45); g.fillStyle = Q('#3a2458'); g.beginPath(); g.moveTo(-t * 0.3, -t * 0.4); g.lineTo(-t * 2, -t * 0.7 + w); g.lineTo(-t * 1.4, t * 0.3 + w * 0.4); g.lineTo(-t * 0.3, t * 0.4); g.moveTo(t * 0.3, -t * 0.4); g.lineTo(t * 2, -t * 0.7 + w); g.lineTo(t * 1.4, t * 0.3 + w * 0.4); g.lineTo(t * 0.3, t * 0.4); g.fill(); caja3(-t * 0.38, -t * 0.9, t * 0.76, t * 1.4, Q('#22162f')); caja3(-t * 0.34, t * 0.35, t * 0.68, t * 0.6, Q('#2d1d40')); g.fillStyle = '#e58bff'; g.fillRect(-t * 0.26, t * 0.55, t * 0.16, t * 0.13); g.fillRect(t * 0.1, t * 0.55, t * 0.16, t * 0.13); }
      else {
        const [piel, ropa, pierna, ojo] = PINTA[real] || PINTA.zombi, J = E.jefe, alto2 = id === 'ender', W = t * (J ? 1.15 : alto2 ? 0.7 : 0.95), pz = id === 'zombi' || id === 'momia' ? 4 : 0, y0 = alto2 ? -t * 0.45 : 0;
        if (id === 'senor' && !f) brillo(0, 0, t * 2, '#ff7a2c', 0.5);
        g.fillStyle = Q(pierna); const lp = t * (alto2 ? 1.05 : 0.6); g.fillRect(-W * 0.42, t * 0.3 + y0, W * 0.36, lp - Math.max(0, z) * 3); g.fillRect(W * 0.06, t * 0.3 + y0, W * 0.36, lp - Math.max(0, -z) * 3);
        caja3(-W / 2, -t * 0.35 + y0, W, t * 0.75, Q(ropa));
        if (id === 'esqueleto') { g.fillStyle = Q('#7f7f78'); for (let k = 0; k < 3; k++) g.fillRect(-W * 0.32, -t * 0.2 + k * t * 0.2, W * 0.64, 1.6); }
        if (id === 'momia' || id === 'faraon') { g.fillStyle = Q(id === 'momia' ? '#8f7a4c' : '#ffe08a'); for (let k = 0; k < 3; k++) g.fillRect(-W / 2, -t * 0.22 + k * t * 0.22, W, 1.5); }
        if (id !== 'creeper') { g.fillStyle = Q(piel); const h = t * (J ? 0.95 : alto2 ? 1.05 : 0.62) - pz, a = t * (alto2 ? 0.16 : 0.26); g.fillRect(-W / 2 - a, -t * 0.3 + y0 + z * 2, a, h); g.fillRect(W / 2, -t * 0.3 + y0 - z * 2, a, h); }
        caja3(-t * 0.46, -t * 1.15 + y0, t * 0.92, t * 0.82, Q(piel)); g.fillStyle = ojo;
        if (id === 'creeper') { g.fillRect(-t * 0.3, -t * 0.9, t * 0.2, t * 0.2); g.fillRect(t * 0.1, -t * 0.9, t * 0.2, t * 0.2); g.fillRect(-t * 0.1, -t * 0.72, t * 0.2, t * 0.28); g.fillRect(-t * 0.2, -t * 0.62, t * 0.4, t * 0.15); }
        else if (id === 'caballero') { g.fillStyle = '#2b3038'; g.fillRect(-t * 0.36, -t * 0.86, t * 0.72, t * 0.18); g.fillStyle = ojo; g.fillRect(-t * 0.24, -t * 0.83, t * 0.14, t * 0.1); g.fillRect(t * 0.1, -t * 0.83, t * 0.14, t * 0.1); g.fillStyle = '#c23b34'; g.fillRect(-t * 0.08, -t * 1.45, t * 0.16, t * 0.32); caja3(-W / 2 - t * 0.5, -t * 0.3, t * 0.42, t * 0.7, Q('#5b6f9a')); }
        else { g.fillRect(-t * 0.28, -t * 0.82 + y0, t * 0.18, t * 0.14); g.fillRect(t * 0.1, -t * 0.82 + y0, t * 0.18, t * 0.14); }
        if (id === 'bruja') { g.fillStyle = Q('#2d1a40'); g.fillRect(-t * 0.68, -t * 1.24, t * 1.36, t * 0.16); g.fillRect(-t * 0.36, -t * 1.62, t * 0.72, t * 0.4); g.fillRect(-t * 0.14, -t * 1.9, t * 0.4, t * 0.3); g.fillStyle = '#8fe07a'; g.fillRect(-t * 0.36, -t * 1.32, t * 0.72, t * 0.08); g.fillStyle = Q('#b38a70'); g.fillRect(-t * 0.06, -t * 0.7, t * 0.14, t * 0.3); }
        if (id === 'golem') { g.fillStyle = '#7a8a5a'; g.fillRect(-W * 0.3, -t * 0.2, 3, t * 0.45); g.fillStyle = '#c99a80'; g.fillRect(-2, -t * 0.74, 4, t * 0.3); }
        if (id === 'faraon') { g.fillStyle = Q('#2f6f9f'); g.fillRect(-t * 0.6, -t * 1.22, t * 1.2, t * 0.2); g.fillRect(-t * 0.6, -t * 1.1, t * 0.14, t * 0.75); g.fillRect(t * 0.46, -t * 1.1, t * 0.14, t * 0.75); g.fillStyle = '#ff5a4a'; g.fillRect(-t * 0.08, -t * 1.32, t * 0.16, t * 0.2); }
        if (id === 'guardian') { g.fillStyle = '#ffd36a'; g.fillRect(-t * 0.52, -t * 1.28, t * 1.04, t * 0.24); g.fillStyle = '#fff6c4'; g.fillRect(-t * 0.13, -t * 1.24, t * 0.26, t * 0.18); if (herido) brillo(0, -t * 0.4, t * 1.8, '#ff4a3a', 0.5); }
        if (id === 'senor') { g.fillStyle = '#ffb03c'; for (const q of [-0.4, -0.1, 0.2]) g.fillRect(q * t, -t * 1.45 + Math.abs(Math.sin(and + q * 9)) * 4, t * 0.2, t * 0.36); g.fillStyle = '#ff7a2c'; g.fillRect(-W * 0.3, -t * 0.15, W * 0.6, 2.4); g.fillRect(-W * 0.2, t * 0.1, W * 0.4, 2.4); }
      }
      if (FORMA[real] && real !== 'hechicera') { const y = real === 'espectro' ? -t * 0.4 : real === 'reyslime' ? -t * 0.75 : real === 'coloso' ? -t * 1.6 : -t * 1.15; g.fillStyle = '#ffd36a'; g.fillRect(-t * 0.42, y - t * 0.16, t * 0.84, t * 0.18); for (const q of [-0.42, -0.09, 0.24]) g.fillRect(q * t, y - t * 0.4, t * 0.18, t * 0.26); g.fillStyle = '#ff4a5a'; g.fillRect(-t * 0.06, y - t * 0.13, t * 0.12, t * 0.12); }
    }
    function enemigo(e) {
      const d = M.ENEMIGOS[e.id], x = e.x * U, y = e.y * U, t = d.tam * 1.25, sube = d.vuela ? 16 + Math.sin(e.andar * 0.5) * 3 : Math.abs(Math.sin(e.andar)) * 1.6;
      g.fillStyle = d.vuela ? 'rgba(0,0,0,.24)' : 'rgba(0,0,0,.38)'; g.beginPath(); g.ellipse(x, y + t * 0.95, t * 0.95, t * 0.32, 0, 0, 7); g.fill();
      if (e.lento > 0) brillo(x, y, t * 2, '#7fe3ff', 0.55);
      g.save(); g.translate(x, y - sube); cuerpoEnemigo(e.id, t, e.andar, e.destello > 0, e.hp < e.max / 2);
      if (e.lento > 0 || e.aturdido > 0) { g.fillStyle = e.aturdido > 0 ? 'rgba(210,245,255,.6)' : 'rgba(150,230,255,.42)'; g.fillRect(-t * 0.6, -t * 1.15, t * 1.2, t * 2.05); }
      if (e.ven > 0) { g.fillStyle = '#9be05a'; for (let k = 0; k < 3; k++) { const q = (G.t * 1.6 + k * 0.33) % 1; g.globalAlpha = 1 - q; g.fillRect(-t * 0.5 + k * t * 0.42, -t * 0.6 - q * 16, 4, 4); } g.globalAlpha = 1; }
      g.restore();
      const w = Math.max(18, t * 1.5), p = Math.max(0, e.hp) / e.max, by = y - sube - t * (e.id === 'coloso' ? 2 : e.id === 'bruja' || e.id === 'hechicera' ? 1.9 : FORMA[e.id] || e.id === 'ender' ? 1.6 : 1.15) - 9; g.fillStyle = 'rgba(10,5,24,.8)'; g.fillRect(x - w / 2 - 1, by - 1, w + 2, 5); g.fillStyle = p > 0.5 ? '#6ff09a' : p > 0.25 ? '#ffc04d' : '#ff6b5e'; g.fillRect(x - w / 2, by, w * p, 3);
      if (e.arm) { g.fillStyle = '#c9d4e2'; g.fillRect(x - w / 2 - 7, by - 2, 5, 6); }
    }
    function figura(id, nv, ang, T0, esp) {
      const L = nv >= 5 ? '#6f5aa0' : nv >= 3 ? '#8f95a3' : '#8d6b4a';
      if (id !== 'demo') { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-17, 8, 40, 9); caja3(-17, -5, 34, 20, L); g.fillStyle = 'rgba(0,0,0,.2)'; for (const [a, b] of [[-13, 3], [-2, 7], [7, 2]]) g.fillRect(a, b, 7, 2); g.fillStyle = L; for (const a of [-17, -5, 8]) g.fillRect(a, -10, 9, 6); g.fillStyle = 'rgba(255,255,255,.3)'; for (const a of [-17, -5, 8]) g.fillRect(a, -10, 9, 2); }
      g.save(); g.translate(0, -12);
      if (id === 'arquero') { g.rotate(ang); g.fillStyle = '#6d4424'; g.fillRect(-9, -3, 22, 6); g.strokeStyle = '#b7d96a'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(2, -13); g.quadraticCurveTo(14, 0, 2, 13); g.stroke(); g.strokeStyle = '#f3ecd8'; g.lineWidth = 1; g.beginPath(); g.moveTo(2, -13); g.lineTo(-6, 0); g.lineTo(2, 13); g.stroke(); g.fillStyle = '#f3ecd8'; g.fillRect(-6, -1, 24, 2); }
      else if (id === 'tnt') { g.rotate(ang); g.fillStyle = '#2c2a35'; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.fillStyle = '#4b4858'; g.fillRect(-2, -7, 22, 14); g.fillStyle = '#6d697d'; g.fillRect(-2, -7, 22, 3); g.fillStyle = '#ff6b5e'; g.fillRect(15, -8, 5, 16); g.fillStyle = '#ff6b5e'; g.fillRect(-7, -4, 6, 8); }
      else if (id === 'hielo') { const s = Math.sin(T0 * 2.4) * 2; brillo(0, -4 + s, 24, '#59cfff', 0.6); g.fillStyle = '#7fe3ff'; g.beginPath(); g.moveTo(0, -20 + s); g.lineTo(9, -5 + s); g.lineTo(0, 9 + s); g.lineTo(-9, -5 + s); g.closePath(); g.fill(); g.fillStyle = '#d9f8ff'; g.beginPath(); g.moveTo(0, -20 + s); g.lineTo(-9, -5 + s); g.lineTo(-1, -4 + s); g.closePath(); g.fill(); g.fillStyle = '#3fa8d8'; g.beginPath(); g.moveTo(0, 9 + s); g.lineTo(9, -5 + s); g.lineTo(0, -4 + s); g.closePath(); g.fill(); }
      else if (id === 'veneno') { const s = Math.sin(T0 * 3); brillo(0, -4, 22, '#8fe04a', 0.45); caja3(-12, -8, 24, 18, '#3a3346'); caja3(-14, -11, 28, 5, '#544b66'); g.fillStyle = '#9be05a'; g.fillRect(-10, -10, 20, 4); g.fillStyle = '#c9ff8a'; g.fillRect(-6, -15 - s * 2, 4, 4); g.fillRect(3, -18 + s * 2, 5, 5); }
      else if (id === 'ballesta') { g.rotate(ang); g.fillStyle = '#5b3820'; g.fillRect(-15, -4, 32, 8); g.strokeStyle = '#c9cfd8'; g.lineWidth = 4; g.beginPath(); g.moveTo(3, -18); g.quadraticCurveTo(17, 0, 3, 18); g.stroke(); g.strokeStyle = '#f3ecd8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(3, -18); g.lineTo(-10, 0); g.lineTo(3, 18); g.stroke(); g.fillStyle = '#eef2f6'; g.fillRect(-8, -1.5, 30, 3); g.fillRect(20, -4, 6, 8); }
      else if (id === 'mina') { caja3(-15, -8, 30, 17, '#6b6e7a'); g.fillStyle = '#171019'; g.fillRect(-8, -3, 16, 12); caja3(-10, -7, 20, 4, '#8d6b4a'); g.fillStyle = '#ffd36a'; for (const [a, b] of [[-6, 4], [0, 2], [4, 5], [-2, 6]]) g.fillRect(a, b, 5, 4); brillo(0, 4, 18, '#ffd36a', 0.35 + Math.sin(T0 * 4) * 0.12); }
      else if (id === 'fuego') { const az = esp === 'azul'; g.rotate(ang); caja3(-12, -8, 18, 16, '#5a2f2a'); g.fillStyle = '#c23b2c'; g.fillRect(-9, -11, 9, 5); g.fillStyle = '#4b4858'; g.fillRect(4, -5, 14, 10); g.fillStyle = az ? '#5ce0ff' : '#ff9a3c'; g.fillRect(17, -4 + Math.sin(T0 * 20), 6, 7); brillo(20, 0, 16, az ? '#5ce0ff' : '#ff8a3c', 0.6); }
      else if (id === 'faro') { brillo(0, -12, 30, '#b69bff', 0.5 + Math.sin(T0 * 3) * 0.15); caja3(-7, -10, 14, 20, '#e9e2f5'); g.fillStyle = '#8a5ad0'; g.fillRect(-7, -4, 14, 4); g.fillRect(-7, 4, 14, 4); caja3(-9, -20, 18, 10, '#3a2a58'); g.fillStyle = '#fff3a8'; g.fillRect(-6, -18, 12, 7); g.fillStyle = '#8a5ad0'; g.fillRect(-10, -23, 20, 4); }
      else { g.fillStyle = '#b8742f'; g.fillRect(-3, -12, 6, 20); g.fillStyle = '#e29a4c'; for (const a of [-1, -6, -11]) g.fillRect(-7, a, 14, 3); brillo(0, -17, 20, '#ffe066', 0.5 + Math.sin(T0 * 9) * 0.22); g.fillStyle = '#fff3a8'; g.fillRect(-5, -22, 10, 10); if (Math.sin(T0 * 13) > 0.72) { g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(4, -18); g.lineTo(11, -23); g.lineTo(9, -14); g.lineTo(17, -17); g.stroke(); } }
      g.restore();
    }
    function anillo(x, y, R, c) { const h = g.createRadialGradient(x, y, R * 0.3, x, y, R); h.addColorStop(0, `rgba(${c},.04)`); h.addColorStop(1, `rgba(${c},.26)`); g.fillStyle = h; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.strokeStyle = `rgb(${c})`; g.lineWidth = 1.6; g.stroke(); }
    function torre(t) {
      const x = t.x * U, y = t.y * U; if (t.apoyada) brillo(x, y + 6, 26, '#b69bff', 0.4); if (G.fiebre > 0 && t.s.ritmo) brillo(x, y, 30, '#ff8a3c', 0.5);
      g.save(); g.translate(x, y + 3); figura(t.id, t.nv, t.ang, G.t, t.esp); g.restore();
      if (t.nv < 5) for (let i = 0; i < t.nv; i++) { g.fillStyle = 'rgba(30,14,6,.7)'; g.fillRect(x - 15 + i * 8, y + 12, 6, 5); g.fillStyle = '#ffd36a'; g.fillRect(x - 14 + i * 8, y + 13, 4, 3); }
      else { g.fillStyle = 'rgba(30,10,46,.88)'; g.fillRect(x - 15, y + 10, 30, 11); g.fillStyle = '#ffd36a'; g.font = `700 10.5px ${SANS}`; g.textAlign = 'center'; g.fillText(`★${t.nv}`, x, y + 19); }
    }
    function taberna() {
      const [fx, fy] = M.geo[G ? G.mapa : 0].fin, mx = fx * U, my = fy * U, T0 = G ? G.t : 0; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(mx - 21, my + 15, 48, 6);
      caja3(mx - 20, my - 10, 40, 28, '#8a5a34'); g.fillStyle = '#5b3820'; g.fillRect(mx - 20, my + 2, 40, 2.5); g.fillRect(mx - 20, my - 10, 3, 28); g.fillRect(mx + 17, my - 10, 3, 28);
      for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? '#a83232' : '#c74038'; g.fillRect(mx - 26 + k * 5, my - 14 - k * 5, 52 - k * 10, 5.5); }
      g.fillStyle = '#3a2216'; g.fillRect(mx - 5, my + 4, 10, 14); g.fillStyle = '#ffdf8c'; g.fillRect(mx - 15, my - 6, 7, 7); g.fillRect(mx + 8, my - 6, 7, 7); brillo(mx, my, 46, '#ff9a3c', 0.42 + Math.sin(T0 * 7) * 0.05);
    }
    function flechas() {                                          // por dónde entran, solo antes de cada ronda
      const a = 0.55 + Math.sin(performance.now() / 260) * 0.35; g.globalAlpha = Math.max(0.15, a); g.fillStyle = '#ffe08a'; for (const r of M.geo[G.mapa].rutas) { const x = r.pts[0][0] * U; g.beginPath(); g.moveTo(x - 9, 6); g.lineTo(x + 9, 6); g.lineTo(x, 20); g.fill(); } g.globalAlpha = 1;
    }
    function dibujar() {
      const te = TEMA[M.MAPAS[G ? G.mapa : 0].id]; g.fillStyle = te.fondo; g.fillRect(0, 0, LW, LH); if (!G) return;
      const sx = V.sacudida > 0 && !AX.reducido() ? (Math.random() - 0.5) * 5 : 0; g.save(); g.translate(GX + sx, GY); g.scale(K, K); g.beginPath(); g.rect(-GX / K, -(GY - TOPE) / K, LW / K, (LH - TOPE - FRANJA - BARRA) / K); g.clip();
      g.drawImage(suelo(G.mapa), 0, 0, M.COLS * U, M.FILAS * U);
      const ocup = new Set(G.torres.map((t) => t.cas)); for (const a of adorno) if (!ocup.has(a.cas)) detalle(a);
      if (!G.enOleada) flechas(); taberna();
      if (!V.torre && !V.poderes && !G.enOleada) { g.fillStyle = `rgba(255,255,255,${0.06 + Math.sin(performance.now() / 330) * 0.035})`; for (const a of adorno) if (!ocup.has(a.cas)) g.fillRect(a.cas % 6 * U + 5, Math.floor(a.cas / 6) * U + 5, U - 10, U - 10); }
      if (V.torre && V.torre.s.alcance) anillo(V.torre.x * U, V.torre.y * U, V.torre.s.alcance * U, '255,211,106');
      for (const t of G.torres.slice().sort((a, b) => a.cas - b.cas)) torre(t);
      if (V.fantasma) { const f = V.fantasma, x = f.x * U, y = f.y * U; if (V.apunta) anillo(x, y, 1.35 * U, '255,120,60'); else { const d = M.TORRES[V.sel]; if (d.alcance) anillo(x, y, d.alcance * G.mAlc * U, f.ok ? '255,211,106' : '255,90,80'); g.globalAlpha = f.ok ? 0.75 : 0.3; g.save(); g.translate(x, y + 3); figura(d.id, 1, -0.8, G.t); g.restore(); g.globalAlpha = 1; } }
      const pocos = G.enemigos.length < 34; for (const e of G.enemigos.slice().sort((a, b) => a.y - b.y)) enemigo(e);
      for (const b of G.balas) {
        const x = b.x * U, y = b.y * U, c = M.TORRE[b.id].color;
        if (b.id === 'tnt') { if (pocos) brillo(x, y, 13, '#ff8a3c', 0.6); caja3(x - 5, y - 5, 10, 10, '#e8503e'); g.fillStyle = '#fff'; g.fillRect(x - 5, y - 1.5, 10, 3); }
        else if (b.id === 'ballesta' || b.id === 'arquero') { const l = b.id === 'ballesta' ? 13 : 7; g.save(); g.translate(x, y); g.rotate(b.ang); g.fillStyle = '#8a5a34'; g.fillRect(-l, -1.2, l * 2, 2.4); g.fillStyle = '#eef2f6'; g.fillRect(l - 3, -2.6, 6, 5.2); g.fillStyle = c; g.fillRect(-l - 1, -2.4, 4, 4.8); g.restore(); }
        else { if (pocos) brillo(x, y, 14, c, 0.75); g.fillStyle = b.id === 'veneno' ? '#c9ff8a' : '#fff'; g.fillRect(x - 3, y - 3, 6, 6); }
      }
      for (const ef of V.fx) {
        if (ef.tipo === 'boom') { const p = 1 - ef.v / 0.35, [c1, c2, c3] = ef.frio ? ['#59cfff', '#d9f8ff', '#9fe8ff'] : ef.ven ? ['#7ad03a', '#dcffb0', '#9be05a'] : ['#ff9a3c', '#ffe3a8', '#ff6b3c']; brillo(ef.x, ef.y, ef.r * (1 + p * 0.5), c1, 1 - p); g.globalAlpha = 1 - p; g.strokeStyle = c2; g.lineWidth = 4 * (1 - p) + 0.5; g.beginPath(); g.arc(ef.x, ef.y, ef.r * (0.35 + p * 0.65), 0, 7); g.stroke(); for (let k = 0; k < 9; k++) { const a = k * 0.7, q = ef.r * p; g.fillStyle = k % 2 ? c2 : c3; g.fillRect(ef.x + Math.cos(a) * q - 3, ef.y + Math.sin(a) * q - 3, 6, 6); } g.globalAlpha = 1; }
        else if (ef.tipo === 'llama') { const p = 1 - ef.v / 0.2, cs = ef.azul ? ['#5ce0ff', '#a8f0ff', '#3a7bff'] : ['#ffd36a', '#ff9a3c', '#ff5a2c']; for (let k = 0; k < 6; k++) { const q = ef.r * (0.25 + k * 0.14 + p * 0.12), a = ef.a + (Math.random() - 0.5) * 0.45, z = 4 + k * 1.7; g.globalAlpha = (1 - p) * 0.9; g.fillStyle = cs[k % 3]; g.fillRect(ef.x + Math.cos(a) * q - z / 2, ef.y - 10 + Math.sin(a) * q - z / 2 + k * 2, z, z); } g.globalAlpha = 1; }
        else if (ef.tipo === 'rayo') { g.lineJoin = 'round'; for (const [w, c, a] of [[8, '#ffe066', 0.28], [3.6, '#fff0a0', 0.8], [1.4, '#fff', 1]]) { g.globalAlpha = Math.min(1, ef.v * 6) * a; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); ef.pts.forEach(([x, y], i) => { if (!i) { g.moveTo(x, y - 14); return; } const [x0, y0] = ef.pts[i - 1]; for (let k = 1; k < 4; k++) g.lineTo(x0 + (x - x0) * k / 4 + (Math.random() - 0.5) * 11, y0 + (y - y0) * k / 4 + (Math.random() - 0.5) * 11); g.lineTo(x, y); }); g.stroke(); } g.globalAlpha = 1; }
        else if (ef.tipo === 'sube') { const p = 1 - ef.v / 0.4, c = ef.c || '#ffd36a'; brillo(ef.x, ef.y, 34, c, 1 - p); g.globalAlpha = Math.max(0, 1 - p); g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); g.arc(ef.x, ef.y, 12 + p * 24, 0, 7); g.stroke(); g.globalAlpha = 1; }
        else { g.globalAlpha = Math.max(0, Math.min(1, ef.v * 2)); g.fillStyle = ef.color; g.fillRect(ef.x - 2.5, ef.y - 2.5, 5, 5); g.globalAlpha = 1; }
      }
      g.textAlign = 'center'; for (const t of V.textos) { g.globalAlpha = Math.max(0, Math.min(1, t.v * 2)); g.font = `600 ${t.grande ? 22 : 16}px ${SERIF}`; g.lineWidth = 3; g.strokeStyle = 'rgba(20,8,30,.75)'; g.strokeText(t.txt, t.x, t.y); g.fillStyle = '#ffd97a'; g.fillText(t.txt, t.x, t.y); } g.globalAlpha = 1;
      g.restore();
      if (V.destello > 0) { g.globalAlpha = V.destello * 0.7; g.fillStyle = V.color; g.fillRect(0, TOPE, LW, LH - TOPE - FRANJA - BARRA); g.globalAlpha = 1; }
      zonas.length = 0; hud(); franja(); barra();
    }
    const redondo = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); };
    const tecla = (b, c) => { redondo(b.x, b.y, b.w, b.h, 11, c || 'rgba(255,255,255,.13)'); redondo(b.x + 1, b.y + 1, b.w - 2, b.h * 0.46, [10, 10, 4, 4], c ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.1)'); };
    const txt = (s, x, y, c, f, al) => { g.textAlign = al || 'left'; g.fillStyle = c; g.font = f; g.fillText(s, x, y); };
    function partir(s, ancho, f) { g.font = f; const L = ['']; for (const p of s.split(' ')) { const t = L[L.length - 1] ? `${L[L.length - 1]} ${p}` : p; if (g.measureText(t).width > ancho && L[L.length - 1]) L.push(p); else L[L.length - 1] = t; } return L; }
    const zonas = [];
    const zona = (id, x, y, w, h, c, mas) => { const b = { id, x, y, w, h, ...mas }; zonas.push(b); tecla(b, c); return b; };
    function hud() {
      g.fillStyle = '#120c1e'; g.fillRect(0, 0, LW, TOPE);
      txt(`$ ${Math.floor(G.oro)}`, 10, 19, '#ffd36a', `600 17px ${SERIF}`); txt(`♥ ${G.vidas}`, 10, 39, G.vidas <= 5 ? '#ff5a5a' : '#ff8a98', `600 16px ${SERIF}`);
      const meta = M.MAPAS[G.mapa].meta; txt('Ronda', 98, 17, '#cdbb9c', `11px ${SANS}`, 'center'); txt(G.infinito ? String(G.oleada) : `${G.oleada}/${meta}`, 98, 37, '#fff', `600 19px ${SERIF}`, 'center');
      const mudo = !Son || !Son.mudo || Son.mudo();
      for (const [id, x, w, t, c] of [['vel', 134, 38, `×${V.vel}`, V.vel > 1 ? '#e0862c' : null], ['auto', 175, 46, 'Auto', V.auto ? '#3fae6b' : null], ['pausa', 224, 34, '', V.pausa ? '#e0862c' : null], ['son', 261, 34, '♪', null]]) {
        zona(id, x, 5, w, 36, c); if (t) txt(t, x + w / 2, 28, id === 'son' && mudo ? '#8d7f98' : '#fff', `700 13px ${SANS}`, 'center');
        g.fillStyle = '#fff'; if (id === 'pausa') { if (V.pausa) { g.beginPath(); g.moveTo(x + 13, 15); g.lineTo(x + 24, 23); g.lineTo(x + 13, 31); g.fill(); } else { g.fillRect(x + 11, 16, 4, 14); g.fillRect(x + 19, 16, 4, 14); } }
        if (id === 'son' && mudo) { g.strokeStyle = '#ff8a7a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 9, 32); g.lineTo(x + 25, 14); g.stroke(); }
      }
    }
    function franja() {
      const y = LH - BARRA - FRANJA; g.fillStyle = 'rgba(16,10,28,.96)'; g.fillRect(0, y, LW, FRANJA);
      if (V.apunta) { txt('Toca dónde cae el meteoro', 10, y + 22, '#ffb47a', `700 12.5px ${SANS}`); const b = zona('noapunta', 222, y + 3, 72, 28, null); txt('Cancelar', b.x + 36, y + 21, '#fff', `700 12px ${SANS}`, 'center'); return; }
      if (G.enOleada) {
        const q = G.cola.length + G.enemigos.length, tot = Math.max(q, G.def.lista.length), p = 1 - q / tot; txt(`Quedan ${q}`, 10, y + 22, '#fff', `700 12.5px ${SANS}`); redondo(84, y + 13, 150, 9, 4.5, 'rgba(255,255,255,.14)'); if (p > 0.03) redondo(84, y + 13, 150 * p, 9, 4.5, '#ffb347');
        if (G.fiebre > 0) txt(`Fiebre ${Math.ceil(G.fiebre)}`, 292, y + 22, '#ff9a5c', `700 11.5px ${SANS}`, 'right');
      } else {
        const L = M.proxima(G.mapa, G.oleada + 1); let x = 14; for (const [id, n] of L.slice(0, 4)) { g.save(); g.translate(x + 4, y + (M.ENEMIGOS[id].jefe ? 19 : 18)); const s = M.ENEMIGOS[id].jefe ? 0.5 : 0.72; g.scale(s, s); cuerpoEnemigo(id, M.ENEMIGOS[id].tam * 1.25, 0, false); g.restore(); txt(String(n), x + 15, y + 22, '#fff', `700 12px ${SANS}`); x += n > 9 ? 42 : 36; }
        const b = { id: 'oleada', x: 186, y: y + 2, w: 108, h: 30 }; zonas.push(b); redondo(b.x, b.y, b.w, b.h, 15, '#ffb347'); tecla(b, '#ffa733'); txt(G.oleada ? `Ronda ${G.oleada + 1}` : 'Empezar', b.x + 54, b.y + 20, '#24160b', `600 15px ${SERIF}`, 'center');
      }
      if (V.aviso) { const f = `600 16px ${SERIF}`, L = partir(V.aviso.txt, 260, f); g.globalAlpha = Math.min(1, V.aviso.v * 2); redondo(12, TOPE + 6, LW - 24, 14 + L.length * 18, 12, 'rgba(16,8,30,.88)'); L.forEach((s, i) => txt(s, LW / 2, TOPE + 25 + i * 18, V.aviso.color, f, 'center')); g.globalAlpha = 1; }
      if (V.pausa) { redondo(LW / 2 - 52, GY + 130 * K, 104, 34, 14, 'rgba(16,8,30,.88)'); txt('En pausa', LW / 2, GY + 130 * K + 23, '#fff', `600 18px ${SERIF}`, 'center'); }
    }
    function barra() {
      const y = LH - BARRA; g.fillStyle = 'rgba(10,7,18,.96)'; g.fillRect(0, y, LW, BARRA);
      if (V.torre) { panelTorre(V.torre, y); return; }
      if (V.poderes) {
        M.PODERES.forEach((p, i) => {
          const c = M.costoPoder(G, p.id), ok = G.oro >= c && (p.id === 'reparar' ? G.vidas < G.max : G.enOleada), x = 5 + (i % 2) * 124, yy = y + 4 + Math.floor(i / 2) * 47; zona('poder', x, yy, 120, 43, ok ? '#7a4bb8' : null, { p: p.id });
          txt(p.nombre, x + 9, yy + 18, ok ? '#fff' : '#a094ac', `700 12.5px ${SANS}`); txt(`$${c}`, x + 112, yy + 18, ok ? '#ffd36a' : '#a094ac', `700 12px ${SANS}`, 'right'); txt(p.txt, x + 9, yy + 34, ok ? '#e9dcff' : '#8d8199', `10.5px ${SANS}`);
        });
        zona('torres', 253, y + 4, 42, 90, null); txt('Torres', 274, y + 53, '#fff', `700 11px ${SANS}`, 'center'); return;
      }
      const perm = permitidas();
      for (let i = 0; i < 10; i++) {
        const t = M.TORRES[i], x = 4 + (i % 5) * 58.6, yy = y + 3 + Math.floor(i / 5) * 47, w = 56, h = 44;
        if (!t) { zona('poderes', x, yy, w, h, '#7a4bb8'); g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(x + 31, yy + 5); g.lineTo(x + 21, yy + 17); g.lineTo(x + 27, yy + 17); g.lineTo(x + 24, yy + 27); g.lineTo(x + 36, yy + 13); g.lineTo(x + 29, yy + 13); g.fill(); txt('Poderes', x + w / 2, yy + 38, '#fff', `700 11px ${SANS}`, 'center'); continue; }
        const c = M.costoTorre(G, t.id), ok = perm[i] && G.oro >= c, s = V.sel === i && perm[i]; zona('torre', x, yy, w, h, s ? '#a8662a' : null, { i });
        if (s) { g.strokeStyle = '#ffb347'; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(x, yy, w, h, 11); else g.rect(x, yy, w, h); g.stroke(); }
        if (!perm[i]) { g.fillStyle = '#8d8199'; g.fillRect(x + 23, yy + 12, 10, 8); g.strokeStyle = '#8d8199'; g.lineWidth = 2; g.beginPath(); g.arc(x + 28, yy + 12, 3.6, Math.PI, 0); g.stroke(); txt(t.corto, x + 28, yy + 30, '#a094ac', `600 10px ${SANS}`, 'center'); txt(`Mapa ${t.desde}`, x + 28, yy + 41, '#a094ac', `600 10px ${SANS}`, 'center'); continue; }
        g.save(); g.globalAlpha = ok ? 1 : 0.45; g.translate(x + w / 2, yy + 14); g.scale(0.4, 0.4); figura(t.id, 1, -0.5, G.t); g.restore();
        txt(t.corto, x + w / 2, yy + 31, ok ? '#fff' : '#a094ac', `700 10px ${SANS}`, 'center'); txt(`$${c}`, x + w / 2, yy + 41.5, ok ? '#ffd36a' : '#a094ac', `700 10.5px ${SANS}`, 'center');
      }
    }
    const numeros = (t) => { const s = t.s, r = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : n < 20 ? n.toFixed(1).replace('.0', '') : String(Math.round(n))); return s.oro ? [`Da $${s.oro} por ronda`] : s.apoyo ? [`+${Math.round(s.apoyo * 100)}% de daño a las vecinas`] : [`Daño ${r(s.veneno ? s.veneno * 4 : s.dano)}${s.veneno ? ' de veneno' : ''}`, `Cada ${s.ritmo.toFixed(2)} s, alcance ${s.alcance.toFixed(1)}`]; };
    function panelTorre(t, y) {
      const d = M.TORRE[t.id], e = d.esp.find((q) => q.id === t.esp), c = M.costoMejora(G, t), ok = G.oro >= c;
      txt(e ? e.nombre : d.nombre, 8, y + 18, '#ffd38a', `600 14.5px ${SERIF}`); txt(t.nv > 5 ? `Nivel ${t.nv}, maestría` : `Nivel ${t.nv}`, 8, y + 32, '#cdbb9c', `11px ${SANS}`);
      if (t.s.ritmo) { zona('modo', 112, y + 4, 78, 30, null); txt(M.MODOS.find((q) => q[0] === t.modo)[1], 151, y + 23, '#fff', `600 ${t.modo === 'cerca' ? 10 : 11}px ${SANS}`, 'center'); }
      zona('vender', 193, y + 4, 70, 30, null); txt(`Vender $${M.valorVenta(t)}`, 228, y + 23, '#fff', `600 ${M.valorVenta(t) > 999 ? 9.5 : 10.5}px ${SANS}`, 'center'); zona('cerrar', 266, y + 4, 30, 30, null); txt('✕', 281, y + 24, '#fff', `700 13px ${SANS}`, 'center');
      if (t.nv === 4) {
        d.esp.forEach((q, i) => { const x = 5 + i * 147; zona('esp', x, y + 38, 143, 56, ok ? '#7a4bb8' : null, { e: q.id }); txt(q.nombre, x + 9, y + 54, ok ? '#fff' : '#a094ac', `700 12.5px ${SANS}`); txt(`$${c}`, x + 135, y + 54, ok ? '#ffd36a' : '#a094ac', `700 12px ${SANS}`, 'right'); partir(q.txt, 127, `10.5px ${SANS}`).slice(0, 2).forEach((s, k) => txt(s, x + 9, y + 69 + k * 13, ok ? '#e9dcff' : '#8d8199', `10.5px ${SANS}`)); });
        return;
      }
      numeros(t).forEach((s, i) => txt(s, 8, y + 58 + i * 16, '#efe6d2', `11.5px ${SANS}`)); if (t.apoyada) txt('Con ayuda de un Faro', 8, y + 90, '#c9b3ff', `10.5px ${SANS}`);
      zona('mejorar', 164, y + 40, 131, 52, ok ? '#d9822b' : null); txt(t.nv < 5 ? 'Mejorar' : 'Más maestría', 229.5, y + 62, ok ? '#fff' : '#a094ac', `700 13px ${SANS}`, 'center'); txt(`$${c}`, 229.5, y + 80, ok ? '#fff3c4' : '#a094ac', `700 13px ${SANS}`, 'center');
    }
    function bucle(ahora) {
      if (!vivo) return; raf = requestAnimationFrame(bucle);
      const dt = Math.min(0.05, ultimo ? (ahora - ultimo) / 1000 : 0.016); ultimo = ahora;
      if (document.hidden || !velo.hidden) return;
      paso(dt); if (G && velo.hidden) dibujar();
    }

    // ---------- Entrada ----------
    const aCasilla = (x, y) => { const a = (x - GX) / CEL, b = (y - GY) / CEL; return { a, b, dentro: a >= 0 && a < M.COLS && b >= 0 && b < M.FILAS, cas: Math.floor(b) * M.COLS + Math.floor(a) }; };
    const libre = (cas) => M.geo[G.mapa].libres.includes(cas) && !G.torres.some((t) => t.cas === cas);
    function pulsar(z) {
      const t = V.torre;
      if (z.id === 'vel') V.vel = V.vel % 3 + 1; else if (z.id === 'auto') { V.auto = !V.auto; V.espera = 1; } else if (z.id === 'pausa') V.pausa = !V.pausa; else if (z.id === 'son') { if (Son) Son.alternar(); }
      else if (z.id === 'oleada') lanzar(); else if (z.id === 'cerrar') V.torre = null; else if (z.id === 'noapunta') V.apunta = null;
      else if (z.id === 'poderes') V.poderes = true; else if (z.id === 'torres') { V.poderes = false; V.apunta = null; }
      else if (z.id === 'modo') { const i = M.MODOS.findIndex((q) => q[0] === t.modo); t.modo = M.MODOS[(i + 1) % 3][0]; }
      else if (z.id === 'vender') { const v = M.vender(G, t); V.textos.push({ x: t.x * U, y: t.y * U, txt: `+${v}`, v: 0.9 }); V.torre = null; sfx(300, 0.08, 'square', 0.04, 200); guardarPartida(); }
      else if (z.id === 'mejorar' || z.id === 'esp') { if (M.mejorar(G, t, z.e)) { sfx(520, 0.1, 'triangle', 0.06, 880); V.fx.push({ x: t.x * U, y: t.y * U, v: 0.4, tipo: 'sube' }); guardarPartida(); } else avisar(`Te faltan $${Math.ceil(M.costoMejora(G, t) - G.oro)}.`); }
      else if (z.id === 'poder') {
        const p = M.PODERES.find((q) => q.id === z.p), c = M.costoPoder(G, z.p); if (G.oro < c) avisar(`Te faltan $${Math.ceil(c - G.oro)}.`); else if (z.p === 'reparar' && G.vidas >= G.max) avisar('Ya tienes todas las vidas.'); else if (z.p !== 'reparar' && !G.enOleada) avisar('Úsalo durante una ronda.'); else if (p.punto) V.apunta = z.p; else { M.poder(G, z.p); efectos(); guardarPartida(); }
      } else if (z.id === 'torre') { if (!permitidas()[z.i]) avisar(`Gana en ${M.MAPAS[M.TORRES[z.i].desde - 1].nombre} para usar ${M.TORRES[z.i].nombre}.`); else { V.sel = z.i; V.torre = null; sfx(500, 0.04, 'square', 0.03, 501); } }
    }
    function bajar(x, y) {
      if (!G || G.fin || !velo.hidden) return;
      const z = zonas.find((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (z) { pulsar(z); return; }
      const c = aCasilla(x, y); if (!c.dentro) { V.torre = null; return; }
      if (V.apunta) { V.fantasma = { x: c.a, y: c.b }; return; }
      const t = G.torres.find((q) => q.cas === c.cas); if (t) { V.torre = V.torre === t ? null : t; V.fantasma = null; return; }
      if (V.torre) { V.torre = null; return; }
      if (libre(c.cas) && !V.poderes) V.fantasma = { x: c.cas % 6 + 0.5, y: Math.floor(c.cas / 6) + 0.5, cas: c.cas, ok: G.oro >= M.costoTorre(G, M.TORRES[V.sel].id) };
    }
    function mover(x, y) {
      if (!V || !V.fantasma || !G) return; const c = aCasilla(x, y); if (!c.dentro) { V.fantasma.fuera = true; V.fantasma.ok = false; return; }
      if (V.apunta) { V.fantasma = { x: c.a, y: c.b }; return; } V.fantasma = { x: c.cas % 6 + 0.5, y: Math.floor(c.cas / 6) + 0.5, cas: c.cas, ok: libre(c.cas) && G.oro >= M.costoTorre(G, M.TORRES[V.sel].id) };
    }
    function soltar() {
      if (!V || !V.fantasma || !G) return; const f = V.fantasma; V.fantasma = null; if (f.fuera || G.fin) return;
      if (V.apunta) { if (M.poder(G, V.apunta, f.x, f.y)) efectos(); V.apunta = null; return; }
      const d = M.TORRES[V.sel], t = M.colocar(G, f.cas, d.id); if (t) { sfx(330, 0.07, 'square', 0.05, 520); V.fx.push({ x: t.x * U, y: t.y * U, v: 0.4, tipo: 'sube' }); guardarPartida(); } else if (libre(f.cas)) avisar(`Te faltan $${Math.ceil(M.costoTorre(G, d.id) - G.oro)}.`);
    }
    const punto = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (LW / r.width), (e.clientY - r.top) * (LH / r.height)]; };
    cv.addEventListener('pointerdown', (e) => { if (Son && Son.abrir) Son.abrir(); try { cv.setPointerCapture(e.pointerId); } catch { /* sin captura */ } bajar(...punto(e)); });
    cv.addEventListener('pointermove', (e) => mover(...punto(e))); cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', () => { if (V) V.fantasma = null; });

    menu(); raf = requestAnimationFrame(bucle);
    return {
      destruir() { vivo = false; cancelAnimationFrame(raf); if (G) { guardarPartida(); guardar(datos); } },
      _estado: () => G, _vista: () => V, _empezar: empezar, _oleada: lanzar, _paso: paso, _menu: menu, _dibujar: dibujar, _datos: () => datos, _zonas: () => zonas.slice(), _geo: { LH, CEL, GX, GY }, _efectos: efectos
    };
  }

  window.DefensaTaberna = { crear, resumen, oleadaDef: (n) => M.oleada(0, n, 0), mejor: () => { const d = leer(), n = ganados(d); return d.mejor ? `${n} de ${M.MAPAS.length} mapas, ronda ${d.mejor}` : 'Sin jugar'; } };
})();
