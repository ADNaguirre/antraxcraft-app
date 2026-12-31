// El Montacargas: dibujo. Un pequeño motor propio pinta cada píxel del túnel con su luz (farol del elevador, lámparas y antorchas).
// Personas, impostores y criaturas se dibujan aquí con bloques; no se usa ninguna textura del juego.
(() => {
  'use strict';
  const GW = 84, GH = 124, PIE = 118, U = 1.85 / 98;                       // cuadrícula de un personaje y tamaño en metros de cada celda
  const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const ruido = (x, y, s) => { let h = Math.imul(x + 57, 374761393) ^ Math.imul(y + 91, 668265263) ^ Math.imul(s + 11, 97531); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const PIELES = ['#f0c39a', '#dca077', '#b87a50', '#8a5636', '#f5d3b4', '#6d4229'], PELOS = ['#2a1a12', '#6b3d1c', '#c9862f', '#8f8b88', '#9c3a1c', '#17151c'];
  const ROPAS = [['#3f6ea8', '#e8d9b8', '#33475f'], ['#a8432f', '#f0e4d0', '#4a3020'], ['#4f7d3a', '#c9b48a', '#3d2c1c'], ['#7a4f9c', '#e6d0f0', '#2f2440'], ['#c08a2e', '#5a3a1e', '#2e2a34'], ['#3a8c88', '#f2e8c8', '#574030'], ['#8a8f9c', '#d0483a', '#30343f']];
  const TEL = ['#c8453a', '#3a78c0', '#e0b040', '#4b9a55', '#8a5ac0', '#d8d0c4'];

  // ---------- Pintor de personajes ----------
  function hoja() { return { c: new Uint8Array(GW * GH * 3), a: new Uint8Array(GW * GH), s: new Uint8Array(GW * GH) }; }   // a: 0 nada, 1 normal, 2 brilla; s: sombra
  function limpiar(h) { h.a.fill(0); h.s.fill(0); }
  function pintor(h, sem) {
    const r = (x, y, w, H, col, o = {}) => {
      x = Math.round(x); y = Math.round(y); w = Math.round(w); H = Math.round(H); const [R, G, B] = typeof col === 'string' ? hex(col) : col;
      for (let j = Math.max(0, y); j < Math.min(GH, y + H); j++) for (let i = Math.max(0, x); i < Math.min(GW, x + w); i++) {
        const k = j * GW + i; let m = o.plano ? 1 : (.9 + ruido(i >> 1, j >> 1, sem) * .16) * (1.1 - .3 * ((i - x) / Math.max(1, w - 1))) * (j === y ? 1.14 : j === y + H - 1 && H > 3 ? .8 : 1);
        if (o.k) m *= o.k; h.c[k * 3] = Math.min(255, R * m); h.c[k * 3 + 1] = Math.min(255, G * m); h.c[k * 3 + 2] = Math.min(255, B * m); h.a[k] = o.luz ? 2 : 1; if (!o.sinS) h.s[k] = 1;
      }
    };
    return { r, s: (x, y, w, H) => { for (let j = Math.max(0, Math.round(y)); j < Math.min(GH, y + H); j++) for (let i = Math.max(0, Math.round(x)); i < Math.min(GW, x + w); i++) h.s[j * GW + i] = 1; } };
  }
  // q: aspecto; d: defecto; f: fase del paso; o.mira: a dónde mira; o.habla
  function persona(h, q, d, f, o = {}) {
    limpiar(h); const p = pintor(h, 3 + q.ropa * 7 + q.pelo), C = 42, [ro, ca, pa] = ROPAS[q.ropa];
    let piel = PIELES[q.piel]; if (d === 'piel') piel = ['#7fa85e', '#6f9a63', '#8aa84a'][q.pelo % 3];
    const pelo = PELOS[q.pelo], an = Math.sin(f * 4.2), quieto = o.quieto, a = quieto ? 0 : an, bot = quieto ? Math.sin((o.t || 0) * 2.4) * .5 : Math.abs(Math.cos(f * 4.2)) * 1.6, aire = d === 'flota' ? 13 + Math.sin((o.t || 0) * 2.2) * 2 : 0;
    const Y = PIE - aire - bot, cad = Y - 37, hom = cad - 36, cue = d === 'cuello' ? 13 : 1, cab = hom - 24 - cue;
    // piernas
    if (d === 'patas') for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1, k = i % 4, sube = Math.max(0, Math.sin(f * 7 + i * 1.7)) * (quieto ? 1 : 5), x1 = C + s * (4 + k * 3), x2 = C + s * (13 + k * 6), y1 = cad - 4 + k * 2, y2 = cad + 6 - (3 - k) * 2; for (let j = 0; j <= 10; j++) { const t = j / 10; p.r(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 3, 3, '#2c2230'); } for (let j = 0; j <= 14; j++) { const t = j / 14; p.r(x2 + s * t * 2, y2 + (PIE - sube - y2) * t, 2.4, 3, t > .8 ? '#120c16' : '#3a2e40'); } }
    else {
      const flo = d === 'flota' ? 5 : 0, l1 = 35 - Math.max(0, a) * 5, l2 = 35 - Math.max(0, -a) * 5;
      p.r(C - 12, cad, 12, l1, pa); p.r(C, cad, 12, l2, pa, { k: .84 }); p.r(C - 13, cad + l1 - 7 + flo * .4, 13, 8, '#2b1c14'); p.r(C, cad + l2 - 7 + flo * .4, 13, 8, '#22160f');
      if (q.ropa === 1 || q.ropa === 3) { p.r(C - 13, cad - 2, 26, 21, ro); p.r(C - 13, cad + 17, 26, 2, ca); }
    }
    // brazos
    const brazo = (s, y, giro, obj) => { const x = s < 0 ? C - 20 : C + 12, L = 33, dx = giro * 2, col = s < 0 ? 1 : .8; p.r(x + dx * .3, y, 8, L * .6, q.ropa === 0 || q.ropa === 5 ? ca : ro, { k: col }); p.r(x + dx, y + L * .6, 8, L * .28, q.sena === 4 ? piel : q.ropa === 0 || q.ropa === 5 ? ca : ro, { k: col * .92 }); p.r(x + dx, y + L * .86, 8, 6, piel, { k: col }); if (q.sena === 1 && s > 0) p.r(x + dx - .5, y + L * .45, 9, 8, '#e9e2d2'); if (d === 'garras') for (let i = 0; i < 3; i++) { p.r(x + dx + i * 3 - .5, y + L * .86 + 5, 2, 13 - i % 2 * 2, '#16101a'); p.r(x + dx + i * 3 - .5, y + L * .86 + 16 - i % 2 * 2, 1, 3, '#d8c8b0'); } return [x + dx + 4, y + L * .86 + 4, obj]; };
    const farol = q.cosa === 1, mI = brazo(-1, hom + 1, a), mD = brazo(1, hom + 1, -a);
    if (d === 'brazo') { const c2 = q.ropa === 0 || q.ropa === 5 ? ca : ro; for (let i = 0; i < 16; i++) p.r(C + 12 + i, hom + 19 - i * .7 + a, 3, 8, c2, { k: .9 }); p.r(C + 27, hom + 2 + a, 7, 15, c2, { k: .85 }); p.r(C + 27, hom - 4 + a, 7, 7, piel); }
    // cuerpo
    p.r(C - 12, hom, 24, 38, q.ropa === 0 || q.ropa === 5 ? ca : ro); p.s(C - 12, hom, 24, 38);
    if (q.ropa === 0 || q.ropa === 5) { p.r(C - 9, hom + 12, 18, 26, ro); p.r(C - 9, hom, 4, 13, ro); p.r(C + 5, hom, 4, 13, ro, { k: .85 }); p.r(C - 8, hom + 11, 2, 2, '#ffd86a'); p.r(C + 6, hom + 11, 2, 2, '#ffd86a'); p.r(C - 4, hom + 19, 8, 6, ro, { k: .78 }); }
    else if (q.ropa === 1) { p.r(C - 8, hom + 9, 16, 29, ca); p.r(C - 12, hom + 22, 24, 3, pa); } else if (q.ropa === 2) { p.r(C - 12, hom + 28, 24, 4, '#2a1c12'); p.r(C - 2, hom + 28, 4, 4, '#e0c060'); p.r(C - 2, hom, 4, 27, ca); }
    else if (q.ropa === 3) { p.r(C - 12, hom, 24, 6, ca); p.r(C - 1, hom + 6, 2, 30, ca); } else if (q.ropa === 4) { for (let i = 0; i < 6; i++) p.r(C - 11 + i * 4, hom + 9, 2, 22, ca); p.r(C - 12, hom + 30, 24, 4, pa); }
    else { p.r(C - 7, hom + 4, 14, 30, ca); for (let i = 0; i < 6; i++) { p.r(C - 1 - i, hom + 11 + i, 2 + i * 2, 1, '#f3e6c0'); p.r(C - 1 - i, hom + 22 - i, 2 + i * 2, 1, '#d8c89a'); } }
    // objetos en la mano
    const fuego = d === 'azul' ? ['#bff4ff', '#46b8ff'] : ['#fff0b0', '#ff9a34']; let luz = null;
    if (farol) { const [x, y] = mI; p.r(x - 1, y, 2, 5, '#20222a'); p.r(x - 6, y + 5, 12, 2, '#3a3d48'); p.r(x - 5, y + 7, 10, 11, fuego[1], { luz: 1, plano: 1 }); p.r(x - 3, y + 9, 6, 8, fuego[0], { luz: 1, plano: 1 }); p.r(x - 6, y + 18, 12, 3, '#3a3d48'); luz = { x: (x - C) * U, y: (PIE - y - 12) * U, c: d === 'azul' ? [.35, .75, 1.3] : [1.3, .72, .3] }; }
    if (q.cosa === 2) { const [x, y] = mD; for (let i = 0; i < 34; i++) p.r(x - 1 + i * .16, y + 4 - i, 3, 2, '#7a5230'); p.r(x - 6, y - 32, 22, 4, '#a9b2c4'); p.r(x - 9, y - 29, 5, 4, '#8a93a6'); p.r(x + 14, y - 29, 5, 4, '#707a8e'); }
    if (q.cosa === 3) { const [x, y] = mD; p.r(x - 8, y + 5, 16, 11, '#a87838'); for (let i = 0; i < 4; i++) p.r(x - 7 + i * 4, y + 5, 1, 11, '#7a5222'); p.r(x - 6, y + 2, 5, 4, '#d8483a'); p.r(x, y + 1, 5, 5, '#e8b83a'); }
    if (q.cosa === 4) { p.r(C - 10, hom - 1, 5, 34, '#6b4a2c'); p.r(C + 13, hom + 16, 10, 17, '#7a5432'); p.r(C + 13, hom + 20, 10, 2, '#d8b060'); }
    // cuello y cabeza
    p.r(C - 4, hom - cue - 3, 8, cue + 5, piel, { k: .78 }); if (d === 'cuello') for (let i = 0; i < 4; i++) p.r(C - 4, hom - cue + i * 4, 8, 1, piel, { k: .55 });
    const X = C - 12, W = 24, H = 25; p.r(X, cab, W, H, piel); p.r(X - 1, cab + 11, 2, 6, piel, { k: .9 }); p.r(X + W - 1, cab + 11, 2, 6, piel, { k: .7 });
    const mx = (o.mira || 0) * 1.4, cierra = (o.t || 0) % 3.7 < .13, fl = d === 'reves', yy = (y, hh) => cab + (fl ? H - y - hh : y);
    if (d !== 'sincara') {
      if (q.sena === 2) { p.r(X + 3, yy(17, 4), 5, 3, '#4a3a34', { k: 1.1 }); p.r(X + 16, yy(5, 3), 5, 2, '#4a3a34'); }
      for (const s of [0, 1]) {
        const x = X + (s ? 14 : 5), parche = q.sena === 3 && s === 1 && d !== 'blancos';
        if (parche) { p.r(X, cab + 8, W, 2, '#1c1620'); p.r(x - 1, yy(9, 6), 7, 6, '#1c1620'); continue; }
        if (cierra && d !== 'blancos') { p.r(x, yy(12, 1), 5, 1, '#3a2018', { plano: 1 }); continue; }
        if (d === 'blancos') { p.r(x - .5, yy(9, 5), 6, 5, '#f4fbff', { luz: 1, plano: 1 }); continue; }
        p.r(x, yy(10, 4), 5, 4, '#fbf7ee', { plano: 1 }); p.r(x + 1.500 + mx, yy(10, 4), 2.4, 4, ['#2c4a78', '#3a2412', '#2f5a34'][q.pelo % 3], { plano: 1 }); p.r(x - .5, yy(7, 2), 6, 1.6, pelo, { k: .8 });
      }
      if (d === 'tresojos') { p.r(C - 4, cab + 1, 8, 6, '#f8f2e4', { plano: 1 }); p.r(C - 1.500, cab + 2, 3.4, 4.6, '#7a1420', { plano: 1 }); p.r(C - .5, cab + 3, 1.4, 2.6, '#120406', { plano: 1 }); }
      p.r(C - 2, yy(13, 4), 4, 4, piel, { k: .82 });
      if (d === 'sonrisa') { p.r(X + 1, yy(16, 7), 22, 7, '#1a0608', { plano: 1 }); for (let i = 0; i < 7; i++) { p.r(X + 2 + i * 3, yy(17, 2), 2, 2, '#f6eed8', { plano: 1 }); p.r(X + 2 + i * 3, yy(20, 2), 2, 2, '#e8dcc0', { plano: 1 }); } p.r(X, yy(14, 3), 2, 3, '#1a0608'); p.r(X + W - 2, yy(14, 3), 2, 3, '#1a0608'); }
      else { if (q.barba) { p.r(X, yy(16, 9), W, 9, pelo); p.r(X + 5, yy(19, 2), 14, 2, '#6b2a22', { plano: 1 }); } else p.r(X + 7, yy(19, o.habla ? 3 : 1.6), 10, o.habla ? 3 : 1.6, '#7a2e26', { plano: 1 }); }
      if (q.sena === 5) { for (const s of [0, 1]) { const x = X + (s ? 13 : 4); p.r(x, yy(9, 1), 7, 1, '#d8b860'); p.r(x, yy(15, 1), 7, 1, '#d8b860'); p.r(x, yy(9, 7), 1, 7, '#d8b860'); p.r(x + 6, yy(9, 7), 1, 7, '#d8b860'); } p.r(X + 11, yy(11, 1), 2, 1, '#d8b860'); }
    } else { p.r(X + 4, cab + 10, 6, 4, piel, { k: .9 }); p.r(X + 14, cab + 10, 6, 4, piel, { k: .86 }); }
    // pelo y sombrero (dejan libre la frente si hay un tercer ojo)
    const alto = d === 'tresojos' ? 5 : 0, T = cab - alto, t = TEL[(q.pelo + q.ropa) % 6];
    if (alto) p.r(X, T, W, alto + 1, piel);
    if (q.cabeza === 0) { p.r(X - 2, T - 6, W + 4, 9, '#e8b52e'); p.r(X - 4, T + 1, W + 8, 3, '#b8861a'); p.r(C - 5, T - 7, 10, 8, '#55586a'); p.r(C - 3, T - 5, 6, 5, '#fff6cc', { luz: 1, plano: 1 }); }
    else if (q.cabeza === 1) { p.r(X - 1, T - 4, W + 2, 8, t); p.r(X - 1, T + 2, W + 2, 2, t, { k: .7 }); p.r(X - 2, T + 2, 3, 20, t); p.r(X + W - 1, T + 2, 3, 20, t, { k: .75 }); }
    else if (q.cabeza === 2) { p.r(X - 7, T, W + 14, 3, '#d8b45a'); p.r(X, T - 8, W, 9, '#e6c878'); p.r(X, T - 2, W, 2, t); }
    else if (q.cabeza === 3) { p.r(X - 1, T - 3, W + 2, 6, pelo); p.r(X - 1, T, 4, 11, pelo); p.r(X + W - 3, T, 4, 11, pelo, { k: .8 }); }
    else if (q.cabeza === 4) { p.r(X - 2, T - 4, W + 4, 7, pelo); p.r(X - 3, T, 4, 34, pelo); p.r(X + W - 1, T, 4, 34, pelo, { k: .8 }); p.r(X + 3, T - 5, 6, 3, t); }
    else { p.r(X - 1, T - 3, W + 2, 5, '#5b606e'); p.r(X - 1, T, 3, 14, '#5b606e'); p.r(X + W - 2, T, 3, 14, '#474b58'); p.r(C - 2, T - 3, 4, 8, '#767c8c'); }
    if (d === 'sombra') { for (let i = 0; i < 18; i++) { p.s(X - 3 - i * .35, T - 4 - i, 6 - i * .27, 2); p.s(X + W - 3 + i * .62, T - 4 - i, 6 - i * .27, 2); } for (let i = 0; i < 30; i++) p.s(C + 14 + i * .8, cad + 14 + Math.sin(i * .2) * 9 - i * .5, 4, 4); }
    if (d === 'sinsombra') h.s.fill(0);
    return { luz, cab, aire };
  }
  // El Hondo: lo que viene detrás. Con "gracioso" es una bola de pelo morada.
  function hondo(h, f, gracioso) {
    limpiar(h); const p = pintor(h, 77), C = 42, s = Math.sin(f * 9);
    if (gracioso) {
      for (let j = 0; j < 62; j++) { const w = Math.sqrt(Math.max(0, 1 - ((j - 31) / 31) ** 2)) * 33 + ruido(j, 2, 5) * 3; p.r(C - w, 52 + j + s * 2, w * 2, 1, j % 5 < 3 ? '#8a58d8' : '#7a48c8'); }
      p.r(C - 21, 58 + s * 2, 17, 17, '#ffffff', { plano: 1 }); p.r(C + 4, 56 + s * 2, 19, 19, '#ffffff', { plano: 1 }); p.r(C - 13, 64 + s * 2, 7, 8, '#22103a', { plano: 1 }); p.r(C + 9, 64 + s * 2, 7, 8, '#22103a', { plano: 1 }); p.r(C - 16, 86 + s * 2, 32, 9, '#3a1048', { plano: 1 }); p.r(C - 8, 91 + s * 2, 15, 12, '#ff7a9a'); p.r(C - 12, 86 + s * 2, 5, 5, '#fff6e0'); p.r(C + 8, 86 + s * 2, 5, 5, '#fff6e0');
      p.r(C - 38, 74 - s * 9, 9, 20, '#8a58d8'); p.r(C + 29, 74 + s * 9, 9, 20, '#6a3ab8'); p.r(C - 18, 111, 12, 8, '#ffb04a'); p.r(C + 7, 111, 12, 8, '#ffb04a'); return;
    }
    const N = '#1d1622', N2 = '#120d17';
    for (let j = 0; j < 74; j++) { const w = 9 + Math.sin(j * .09 + .4) * 6 + ruido(j >> 1, 4, 9) * 5; p.r(C - w, 40 + j, w * 2, 1, j % 9 < 2 ? '#2d2233' : N); }
    for (const k of [-1, 1]) { const g = s * k * 9; for (let j = 0; j < 58; j++) { const x = C + k * (12 + Math.sin(j * .055) * 17), y = 46 + j * 1.05 + g * j / 58; p.r(x - 2.5, y, 5 - j * .03, 2, j % 7 < 2 ? '#2d2233' : N2); } for (let i = 0; i < 4; i++) p.r(C + k * 13 - 6 + i * 4, 104 + g, 1.6, 13, '#cbbfae'); p.r(C + k * 8 - 4, 100, 7, 18 - Math.max(0, s * k) * 6, N2); }
    p.r(C - 13, 16 + s, 26, 32, N); p.r(C - 16, 21 + s, 32, 18, N); for (let i = 0; i < 16; i++) { p.r(C - 15 - i * .7, 20 - i + s, 4 - i * .2, 2, '#4a3b46'); p.r(C + 12 + i * .7, 20 - i + s, 4 - i * .2, 2, '#4a3b46'); }
    for (const k of [-1, 1]) { p.r(C + k * 7 - 4, 24 + s, 8, 7, '#060308', { plano: 1 }); p.r(C + k * 7 - 2, 26 + s, 4, 4, '#ff5a2a', { luz: 1, plano: 1 }); p.r(C + k * 7 - 1, 27 + s, 2, 2, '#fff2b0', { luz: 1, plano: 1 }); }
    p.r(C - 10, 35 + s, 20, 15 + s * 2, '#3a0a0c', { plano: 1 }); for (let i = 0; i < 6; i++) { p.r(C - 10 + i * 3.6, 35 + s, 2, 5 + i % 2 * 2, '#d8ccb0'); p.r(C - 9 + i * 3.6, 46 + s * 2, 1.6, 4, '#d8ccb0'); }
  }

  // ---------- Túneles: se calculan una vez por parada ----------
  // Un piso por mineral, de lo más hondo a la superficie. p: roca; s: suelo; m: madera; o: mineral (claro, medio, oscuro); vk: cuántas vetas; e: cuánto brilla solo.
  const HONDA = [[70, 72, 84], [56, 58, 70], [86, 88, 102]], PIEDRA = [[122, 120, 120], [102, 100, 102], [142, 140, 138]];
  const ZONAS = [
    { n: 'Cuarzo', c: '#fff0e4', p: [[116, 48, 48], [92, 36, 38], [138, 62, 58]], s: [98, 46, 44], m: [92, 58, 42], o: [[255, 252, 246], [236, 222, 212], [176, 146, 138]], vk: .22, e: .16, brasa: 1, luz: [1.25, .74, .46], amb: [.07, .036, .036] },
    { n: 'Diamante', c: '#7df0e8', p: HONDA, s: [58, 60, 72], m: [98, 70, 46], o: [[214, 255, 250], [92, 226, 222], [34, 142, 152]], vk: .2, e: .3, luz: [.95, .86, .68], amb: [.035, .06, .075] },
    { n: 'Redstone', c: '#ff6a58', p: HONDA, s: [62, 54, 60], m: [96, 60, 44], o: [[255, 130, 110], [226, 32, 28], [120, 8, 12]], vk: .22, e: .5, polvo: 1, luz: [1.2, .62, .48], amb: [.075, .032, .04] },
    { n: 'Amatista', c: '#d9a0ff', p: [[92, 72, 128], [74, 58, 106], [116, 90, 156]], s: [66, 58, 84], m: [108, 78, 66], o: [[246, 214, 255], [190, 122, 238], [108, 62, 164]], vk: .2, e: .32, cristal: 1, luz: [.95, .66, 1.1], amb: [.055, .038, .085] },
    { n: 'Oro', c: '#ffd84a', p: HONDA, s: [68, 62, 62], m: [120, 80, 44], o: [[255, 246, 170], [246, 200, 52], [168, 112, 18]], vk: .19, e: .2, luz: [1.25, .92, .42], amb: [.06, .05, .035] },
    { n: 'Lapislázuli', c: '#7aa2ff', p: HONDA, s: [56, 60, 82], m: [100, 74, 54], o: [[122, 164, 255], [38, 82, 212], [18, 38, 124]], vk: .24, e: .3, polvo: 1, luz: [.86, .8, .95], amb: [.032, .045, .1] },
    { n: 'Hierro', c: '#f0c4a0', p: PIEDRA, s: [96, 92, 92], m: [126, 92, 60], o: [[255, 226, 200], [222, 172, 138], [146, 100, 76]], vk: .22, e: .04, luz: [1.15, .84, .56], amb: [.05, .05, .06] },
    { n: 'Cobre', c: '#ff9a68', p: PIEDRA, s: [100, 90, 82], m: [128, 86, 58], o: [[255, 178, 134], [214, 110, 70], [70, 160, 132]], vk: .24, e: .07, verdin: 1, luz: [1.18, .8, .52], amb: [.055, .05, .048] },
    { n: 'Carbón', c: '#c4c8d4', p: PIEDRA, s: [74, 72, 74], m: [112, 80, 52], o: [[92, 92, 102], [36, 35, 42], [14, 13, 18]], vk: .3, e: 0, polvo: 1, luz: [1.12, .84, .56], amb: [.05, .05, .058] },
    { n: 'Esmeralda', c: '#5cf09a', p: [[132, 134, 130], [112, 114, 112], [152, 154, 148]], s: [104, 104, 94], m: [140, 100, 62], o: [[200, 255, 218], [44, 214, 112], [12, 124, 66]], vk: .14, e: .3, gema: 1, luz: [1.12, .92, .6], amb: [.06, .07, .066] }
  ];
  // Dibujo de una veta dentro de su bloque de 10 x 10: devuelve 0 (nada), 1 claro, 2 medio, 3 oscuro o 4 borde.
  function veta(x, y, h, gema) {
    let r = 0; for (let k = 0; k < (gema ? 2 : 5); k++) { const cx = gema ? 3 + k * 4 : 1.500 + Math.floor(ruido(k, h, 21) * 8), cy = gema ? 3.5 + ruido(k, h, 23) * 3 : 1.500 + Math.floor(ruido(k, h, 22) * 8), dx = x + .5 - cx, dy = y + .5 - cy, d = gema ? Math.abs(dx) * 1.25 + Math.abs(dy) * .62 : Math.max(Math.abs(dx), Math.abs(dy)) + (Math.abs(dx) > .9 && Math.abs(dy) > .9 && ruido(x + k, y, h) > .45 ? 1 : 0); if (d < (gema ? 1.7 : 1.1)) return dx + dy < -.6 ? 1 : dx + dy > .7 ? 3 : 2; if (d < (gema ? 2.5 : 2.1)) r = 4; } return r;
  }
  const rica = (bu, bv, s, vk) => ruido(bu, bv, s + 40) < vk * (ruido(bu >> 1, bv >> 1, s + 41) > .5 ? 1.9 : .5);
  // Vagoneta cargada y montón del mineral del piso, que se quedan dentro del túnel.
  function adorno(h, Z, sem, vagon) {
    limpiar(h); const p = pintor(h, sem), C = 42, O = Z.o, bul = (cx, y, w, n) => { for (let i = 0; i < n; i++) { const a = ruido(i, 1, sem) * 2 - 1, b = ruido(i, 2, sem), s = 5 + ruido(i, 3, sem) * 5, x = cx + a * w * (1 - b * .55), Y = y - b * w * .55; p.r(x - s / 2, Y - s, s, s, O[1], { k: .95 }); p.r(x - s / 2, Y - s, s * .55, s * .45, O[0]); p.r(x + s * .1, Y - s * .4, s * .4, s * .4, O[2]); } };
    if (vagon) { bul(C, PIE - 25, 17, 22); p.r(C - 23, PIE - 29, 46, 5, '#9aa0b0'); p.r(C - 21, PIE - 24, 42, 17, '#666c7c'); p.r(C - 21, PIE - 14, 42, 3, '#474c5a'); for (const x of [-16, 0, 14]) p.r(C + x, PIE - 23, 3, 15, '#828898'); for (const x of [-15, 7]) { p.r(C + x, PIE - 9, 10, 9, '#2a2c34'); p.r(C + x + 3, PIE - 6, 4, 4, '#8a90a0'); } }
    else if (Z.cristal) for (let i = 0; i < 9; i++) { const x = C - 20 + i * 4.6, H = 12 + ruido(i, 5, sem) * 30, w = 5; for (let j = 0; j < H; j++) { const k = Math.min(w, (j + 1) * 1.1), q = x + (i - 4) * (1 - j / H) * .9; p.r(q - k / 2, PIE - H + j, k, 1, O[1]); p.r(q - k / 2, PIE - H + j, k * .4, 1, O[0]); } }
    else bul(C, PIE, 17, 26);
  }
  function tunel(W, H, F, zona, sem) {
    const Z = ZONAS[zona], n = W * H, alb = new Float32Array(n * 3), emi = new Float32Array(n * 3), X = new Float32Array(n), Y = new Float32Array(n), P = new Float32Array(n), B = new Float32Array(n), S = new Uint8Array(n), chi = [], cx = W / 2, cy = H * .47, PZ = [];
    for (let k = 0; k < 6; k++) PZ.push(2.9 + k * 2.4);
    const lam = PZ.map((z, k) => ({ z: z - .16, x: ruido(k, 3, sem) > .5 ? .62 : -.62, y: .7, on: k === 0 ? 1 : ruido(k, 7, sem) > .34 ? 1 : 0 }));
    const FONDO = 16;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, dx = (x + .5 - cx) / F, dy = (cy - y - .5) / F; let z = Math.min(FONDO, 1.05 / Math.max(1e-6, Math.abs(dx)), dy > 0 ? 1.12 / Math.max(1e-6, dy) : 1.5 / Math.max(1e-6, -dy)), poste = -1;
      for (let k = 0; k < 6 && PZ[k] < z; k++) if (Math.abs(dx * PZ[k]) > .84 || dy * PZ[k] > .93) { z = PZ[k]; poste = k; break; }
      const wx = dx * z, wy = dy * z, pared = Math.abs(wx) > 1.04, suelo = wy < -1.49, techo = wy > 1.11; let c, e = null, b = 1;
      if (poste >= 0) { const viga = wy > .93, a = Math.floor((viga ? wx : wy) * 22), q = Math.floor((viga ? wy : wx) * 40); b = .8 + ruido(q, a >> 3, sem + 5) * .35; if (ruido(a, q, sem + 9) > .93) b *= .7; if (viga && wy < .955 || !viga && Math.abs(wx) < .865) b *= 1.25; c = Z.m; }
      else if (z >= FONDO) { c = [0, 0, 0]; }
      else {
        const u = suelo || techo ? wx + 8 : z, v = suelo || techo ? z : wy + 8, tu = Math.floor(u * 24), tv = Math.floor(v * 24), bu = Math.floor(u * 2.4), bv = Math.floor(v * 2.4), cara = suelo ? 1 : techo ? 2 : wx > 0 ? 3 : 4, h = ruido(bu, bv, sem + cara), t = ruido(tu, tv, sem + cara * 3), t2 = ruido(tu >> 1, tv >> 1, sem + cara * 5);
        c = suelo ? Z.s : Z.p[h < .5 ? 0 : h < .78 ? 1 : 2]; b = .72 + t * .28 + t2 * .28; const fu = u * 2.4 - bu, fv = v * 2.4 - bv; if (fu < .06 || fv < .06) b *= .62; else if (fu < .14 || fv < .14) b *= 1.12;
        if (!suelo && rica(bu, bv, sem + cara, Z.vk)) { const q = veta(Math.floor(fu * 10), Math.floor(fv * 10), Math.floor(h * 9999), Z.gema); if (q === 4) b *= .68; else if (q) { c = Z.o[q - 1]; b = 1; e = Z.e; if (q === 1 && z < 8 && ruido(tu, tv, sem + 90) > .6) chi.push(i); } }
        if (suelo) { const ax = Math.abs(wx); if (ax < .62 && (z * 2.2) % 1 < .4) { c = Z.m; b = .62 + t * .3; } if (Math.abs(ax - .42) < .032) { c = [150, 152, 166]; b = .85 + (ax < .42 ? .3 : 0); } if (ax > .86) b *= .75; }
        if (techo) b *= .72; if (pared) { b *= wx > 0 ? .86 : .96; if (wy < -1.36) b *= .7; }
        if (Z.polvo && suelo && Math.abs(wx) > .55 && ruido(tu >> 1, tv >> 1, sem + 71) > .72 + Math.max(0, .95 - Math.abs(wx)) * .55) { c = Z.o[t > .7 ? 0 : 1]; b = .9; e = Z.e * .5; }
        if (Z.brasa && suelo && Math.abs(wx) > .6 && ruido(tu >> 1, tv >> 2, sem + 74) > .9) { c = [255, 116, 36]; b = .9; e = .5; }
        if (Z.verdin && !suelo && ruido(tu >> 2, tv >> 3, sem + 72) > .86) { c = [84, 150, 128]; b *= .9; }
        if (Z.cristal && techo) { const H = ruido(Math.floor(u * 9), bv, sem + 73); if (H > .72) { c = Z.o[t > .5 ? 0 : 1]; b = .8; e = Z.e * .8; } }
      }
      for (const l of lam) { if (l.z > z + .3) break; const g = Math.abs(dy * l.z - l.y), a2 = Math.abs(dx * l.z - l.x); if (l.z <= z && a2 < .085 && g < .12) { const v = a2 < .055 && g < .08; c = v ? [255, 226, 150] : [50, 46, 50]; e = v ? (l.on ? 1.2 : 0) : null; b = v && !l.on ? .3 : 1; z = l.z; break; } if (l.z <= z && a2 < .012 && dy * l.z > l.y && dy * l.z < .95) { c = [40, 36, 40]; b = 1; z = l.z; break; } }
      X[i] = dx * z; Y[i] = dy * z; P[i] = z; S[i] = suelo && poste < 0 ? 1 : 0; let s = 0; for (const l of lam) if (l.on) { const a = X[i] - l.x, q = Y[i] - l.y, w = z - l.z; s += .5 / (.28 + a * a + q * q + w * w * (w > .1 ? 1.4 : 1)); } B[i] = s;
      for (let k = 0; k < 3; k++) { alb[i * 3 + k] = c[k] * b; emi[i * 3 + k] = e ? c[k] * e : 0; }
    }
    // vagoneta y montones: se meten al túnel ya dibujado para que suban y bajen con él
    const ho = hoja(), la = ruido(1, 1, sem) > .5 ? 1 : -1, lista = [[1, la * .74, 3.5 + ruido(2, 1, sem) * 1.6], [0, -la * .82, 2.5 + ruido(3, 1, sem) * .9], [0, la * .86, 6.6]];
    for (const [vag, x0, z0] of lista) { adorno(ho, Z, sem + vag, vag); const es = F * U / z0 * (vag ? 1.08 : .72), a = cx + x0 / z0 * F - GW / 2 * es, d = cy + 1.5 / z0 * F - PIE * es; let s = 0; for (const l of lam) if (l.on) { const w = z0 - l.z, q = x0 - l.x; s += .5 / (.5 + q * q + 1.2 + w * w); }
      for (let y = Math.max(0, Math.floor(d)); y < Math.min(H, d + GH * es); y++) for (let x = Math.max(0, Math.floor(a)); x < Math.min(W, a + GW * es); x++) { const u = Math.floor((x + .5 - a) / es), v = Math.floor((y + .5 - d) / es); if (u < 0 || v < 0 || u >= GW || v >= GH) continue; const k = v * GW + u, i = y * W + x; if (!ho.a[k] || P[i] < z0) continue; P[i] = z0; X[i] = (x + .5 - cx) / F * z0; Y[i] = (cy - y - .5) / F * z0; S[i] = 0; B[i] = s; const mi = vag ? v < PIE - 28 : true; for (let c = 0; c < 3; c++) { alb[i * 3 + c] = ho.c[k * 3 + c]; emi[i * 3 + c] = mi ? ho.c[k * 3 + c] * Z.e * .55 : 0; } } }
    return { W, H, F, cx, cy, Z, alb, emi, X, Y, P, B, S, lam, chi: chi.filter((i) => P[i] < 8 && emi[i * 3 + 1] + Z.e >= 0) };
  }
  // Roca del tiro, que se ve pasar mientras sube.
  function roca(W, H, zona) {
    const Z = ZONAS[zona], h = 256, a = new Float32Array(W * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) { const f = y >> 5, bx = Math.floor((x + (f % 2) * 20) / 40), bh = ruido(bx, f % 8, zona * 9 + 3), c = Z.p[bh < .5 ? 0 : bh < .8 ? 1 : 2]; let b = .55 + ruido(x >> 1, y >> 1, 4) * .25 + ruido(x >> 2, y >> 2, 8) * .25; if (y % 32 < 2 || (x + (f % 2) * 20) % 40 < 2) b *= .5; if (rica(bx, f % 8, zona, Math.max(.12, Z.vk))) { const q = veta(Math.floor(((x + (f % 2) * 20) % 40) / 4), Math.floor((y % 32) / 3.2), bx * 7 + f % 8, Z.gema); if (q === 4) b *= .7; else if (q) { for (let k = 0; k < 3; k++) a[(y * W + x) * 3 + k] = Z.o[q - 1][k] * .95; continue; } } for (let k = 0; k < 3; k++) a[(y * W + x) * 3 + k] = c[k] * b; } return { a, h };
  }

  // ---------- Escena ----------
  function escena(LW, LH, W) {
    const E = LW / W, H = Math.round(LH / E), F = W * .74, lz = document.createElement('canvas'); lz.width = W; lz.height = H; const g = lz.getContext('2d', { willReadFrequently: true }), img = g.createImageData(W, H), D = img.data, h1 = hoja(), h2 = hoja(), vin = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) vin[y * W + x] = 1 - .5 * Math.min(1, Math.hypot((x / W - .5) * 1.25, (y / H - .5) * 1.12) ** 2 * 2.2);
    let T = null, R = null, RZ = -1, gr = 0;
    const tm = [0, 0, 0];
    function pega(h, z, px, luzP, F2, mira, o = {}) {                 // coloca un personaje en el mundo, con la luz de donde está
      const e = T.F * U / z, x0 = T.cx + px / z * T.F - GW / 2 * e, yp = T.cy + 1.5 / z * T.F, y0 = yp - PIE * e, x1 = Math.min(W, Math.ceil(x0 + GW * e)), y1 = Math.min(H, Math.ceil(y0 + GH * e)); let lb = 0; for (const l of T.lam) if (l.on) { const w = z - l.z; lb += .42 / (.5 + w * w); }
      const la = F2.farol / (.55 + z * z * .3), nz = Math.max(0, 1 - z / 15); const L3 = T.Z.luz, me = (L3[0] + L3[1] + L3[2]) / 3; tm[0] = T.Z.amb[0] * F2.amb + la * 1.02 + lb * (L3[0] * .35 + me * .65) * F2.lam; tm[1] = T.Z.amb[1] * F2.amb + la * .94 + lb * (L3[1] * .35 + me * .65) * F2.lam; tm[2] = T.Z.amb[2] * F2.amb + la * .82 + lb * (L3[2] * .35 + me * .65) * F2.lam;
      for (let y = Math.max(0, Math.floor(y0)); y < y1; y++) { const v = Math.floor((y + .5 - y0) / e); if (v < 0 || v >= GH) continue; for (let x = Math.max(0, Math.floor(x0)); x < x1; x++) { const u = Math.floor((x + .5 - x0) / e); if (u < 0 || u >= GW) continue; const k = v * GW + u, a = h.a[k]; if (!a) continue; const i = y * W + x; if (T.P[i] < z - .02) continue; const q = i * 4; if (a === 2 && !o.negro) { const m = Math.min(1, .35 + nz); D[q] = h.c[k * 3] * m; D[q + 1] = h.c[k * 3 + 1] * m; D[q + 2] = h.c[k * 3 + 2] * m; continue; } let l0 = tm[0], l1 = tm[1], l2 = tm[2]; if (luzP) { const dx = (u - GW / 2) * U - luzP.x, dy = (PIE - v) * U - luzP.y, m = .16 / (.09 + dx * dx + dy * dy); l0 += luzP.c[0] * m; l1 += luzP.c[1] * m; l2 += luzP.c[2] * m; } const m = (o.negro ? .06 : 1) * vin[i]; D[q] = h.c[k * 3] * l0 * m; D[q + 1] = h.c[k * 3 + 1] * l1 * m; D[q + 2] = h.c[k * 3 + 2] * l2 * m; } }
    }
    // o: {llega 0..1, reja 0 cerrada..1 abierta, tiro, zona, farol, lam, amb, persona:{q,d,f,z,x,...}, hondo:{z,f,gracioso}, cielo}
    function pintar(o) {
      gr++; if (RZ !== o.zona) { R = roca(W, H, o.zona); RZ = o.zona; }
      const des = T && o.sale > 0 ? Math.round(o.sale * (H + 26)) : T && o.llega > 0 ? Math.round((1 - o.llega) * -(H + 26)) : -9999, q = o.persona, far = o.farol, lam = o.lam, A = T ? T.Z.amb : [0, 0, 0], LZ = T ? T.Z.luz : [1, 1, 1]; let lp = null, sz = 0, sx = 0, info = null;
      if (T && q && des === 0) { info = persona(h1, q.q, q.d, q.f, q); if (info.luz) lp = { x: q.x + info.luz.x, y: info.luz.y - 1.5, z: q.z - .15, c: info.luz.c }; sz = q.z; sx = q.x; }
      const largo = Math.max(1.5, 2.3 / Math.max(.5, sz - 1.4)), tiro = Math.floor(o.tiro) % 256, gx = gr * 7919 % 9973;
      for (let y = 0; y < H; y++) {
        const sy = y - des; let i = y * W, k = i * 4;
        if (!T || sy < 0 || sy >= H) {                                  // roca del tiro
          const borde = T && (sy >= H && sy < H + 26 || sy < 0 && sy > -26), ry = ((y - tiro) % 256 + 256) % 256;
          for (let x = 0; x < W; x++, i++, k += 4) { const j = (ry * W + x) * 3, f = far * vin[i] * (.62 - Math.abs(x / W - .5) * .5) * (borde ? 1.5 : 1); D[k] = R.a[j] * f * 1.1; D[k + 1] = R.a[j + 1] * f * .9; D[k + 2] = R.a[j + 2] * f * .68; D[k + 3] = 255; } continue;
        }
        let s = sy * W;
        for (let x = 0; x < W; x++, i++, k += 4, s++) {
          const z = T.P[s], X = T.X[s], Y = T.Y[s], b = T.B[s] * lam, la = far / (.55 + z * z * .3) * (1 - Math.min(.5, X * X * .3)); let l0 = A[0] * o.amb + la * 1.12 + b * LZ[0], l1 = A[1] * o.amb + la * .92 + b * LZ[1], l2 = A[2] * o.amb + la * .68 + b * LZ[2];
          if (lp) { const a = X - lp.x, c = Y - lp.y, w = z - lp.z, m = .42 / (.12 + a * a + c * c + w * w); l0 += lp.c[0] * m; l1 += lp.c[1] * m; l2 += lp.c[2] * m; }
          if (q && des === 0 && T.S[s] && z < sz + .16) {           // sombra en el suelo, hacia el elevador
            const dz = sz - z, u = Math.round((X - sx) / (U * (1 + Math.max(0, dz) * .3)) + GW / 2), v = Math.round(PIE - (dz * largo + .02) / U - (info.aire ? info.aire * .2 : 0)); let en = 0;
            if (dz > 0 && u >= 0 && u < GW && v >= 0 && v < GH) en = h1.s[v * GW + u]; if (q.d !== 'sinsombra' && q.d !== 'flota' && Math.abs(X - sx) < .3 && Math.abs(dz) < .1) en = 1;
            if (en) { const m = .3; l0 *= m; l1 *= m; l2 *= m; }
          }
          const gra = 1 + (((s * 73 + gx * 131) & 31) - 15) * .0035 * (1.4 - far), m = vin[i] * gra, j = s * 3; D[k] = T.alb[j] * l0 * m + T.emi[j] * vin[i]; D[k + 1] = T.alb[j + 1] * l1 * m + T.emi[j + 1] * vin[i]; D[k + 2] = T.alb[j + 2] * l2 * m + T.emi[j + 2] * vin[i]; D[k + 3] = 255;
        }
      }
      // destellos del mineral
      if (T && des > -H && des < H) for (let n = 0; n < T.chi.length; n++) { const s = T.chi[n], f = Math.sin(gr * .055 + n * 2.399); if (f < .86) continue; const y = Math.floor(s / W) + des; if (y < 0 || y >= H) continue; const k = (y * W + s % W) * 4, m = (f - .86) * 6 * vin[s]; D[k] += (255 - D[k]) * m; D[k + 1] += (255 - D[k + 1]) * m; D[k + 2] += (250 - D[k + 2]) * m; }
      if (T && des === 0) {
        const M = o.hondo, F2 = { farol: far, lam, amb: o.amb }, ojos = () => { if (M.gracioso || M.z < 4) return; const e = T.F * U / M.z, w = Math.max(2, Math.round(4 * e)), y = Math.round(T.cy + 1.5 / M.z * T.F - (PIE - 27) * e); for (const s of [-1, 1]) for (let b = 0; b < w; b++) for (let a = 0; a < w; a++) px(Math.round(T.cx + (M.x || 0) / M.z * T.F + s * Math.max(2.5, 7 * e)) + a - 1, y + b, 255, 96, 40); }; if (M && (!q || M.z > q.z)) { hondo(h2, M.f, M.gracioso); pega(h2, M.z, M.x || 0, null, F2); ojos(); }
        if (q) pega(h1, q.z, q.x, info.luz, F2, 0, { negro: q.negro }); if (q && q.negro) for (const s of [-1, 1]) { const e = T.F * U / q.z, x = Math.round(T.cx + q.x / q.z * T.F + s * 5 * e), y = Math.round(T.cy + 1.5 / q.z * T.F - (PIE - info.cab - 12) * e); for (let b = 0; b < Math.max(2, 4 * e); b++) for (let a = 0; a < Math.max(2, 3 * e); a++) { const p = ((y + b) * W + x + a) * 4; D[p] = 255; D[p + 1] = 50; D[p + 2] = 30; } }
        if (M && q && M.z <= q.z) { hondo(h2, M.f, M.gracioso); pega(h2, M.z, M.x || 0, null, F2); }
      }
      if (o.reja < 1) reja(o.reja, far);
      marco(far); if (o.cara) cara(o.cara); g.putImageData(img, 0, 0); return lz;
    }
    const px = (x, y, r, gg, b) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const k = (y * W + x) * 4; D[k] = r; D[k + 1] = gg; D[k + 2] = b; };
    function reja(ab, far) {                                                 // reja de tijera, dos hojas
      const w = W / 2, an = Math.max(5, w * (1 - ab)), l = .35 + far * .75;
      for (const s of [0, 1]) for (let x = 0; x < an; x++) { const X = s ? W - 1 - x : x, paso = 15 * an / w, m = x % Math.max(2, paso), barra = m < 2.2 || x >= an - 4; for (let y = 0; y < H; y++) { const d1 = Math.abs((y + x * 26 / Math.max(2, paso)) % 52 - 26), cruz = d1 < 1.6 || Math.abs((y - x * 26 / Math.max(2, paso) + 5200) % 52 - 26) < 1.6; if (barra) { const c = m < 1 || x >= an - 1 ? 150 : 92; const o = ruido(X, y >> 2, 6) > .82 ? .7 : 1; px(X, y, c * l * o * 1.05, c * l * o * .9, c * l * o * .74); } else if (cruz) px(X, y, 104 * l, 84 * l, 66 * l); } }
    }
    const bo = Math.round(W * .055), te = Math.round(W * .15);
    function marco(far) { const l = .4 + far * .7; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const lat = x < bo || x >= W - bo, ar = y < te; if (!lat && !ar) { if (y === te) x = W - bo - 1; if (y > te) x = Math.max(x, W - bo - 1); continue; } const d = lat && !ar ? (x < bo ? bo - 1 - x : x - W + bo) : te - 1 - y; let c = 58 + ruido(x >> 1, y >> 1, 14) * 16; if (d === 0) c = 128; else if (d === 1) c = 88; if (ruido(x >> 2, y >> 2, 15) > .88) c *= .72; const tor = lat && !ar && y % 34 > 14 && y % 34 < 18 && d > 2 && d < 6; if (tor) c = 150; px(x, y, c * l * 1.06, c * l * .92, c * l * .8); } }
    // Cara del susto, dibujada con distancias: se acerca de golpe. t de 0 a 1.
    function cara(o) {
      const k = Math.min(1, o.t * 5), s = W * (.12 + .5 * k * k + o.t * .07), cx = W / 2 + (o.sx || 0), cy = H * .42 + (o.sy || 0), ab = .35 + .65 * Math.min(1, o.t * 4), osc = 1 - k * .75;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const q = (y * W + x) * 4, u = (x - cx) / s, v = (y - cy) / s; D[q] *= osc; D[q + 1] *= osc; D[q + 2] *= osc; const an = v < 0 ? .72 : .72 - v * .2; const d = Math.hypot(u / an, (v - .12) / (1.02 + ab * .22)); if (d > 1) continue;
        const n = ruido(x >> 1, y >> 1, 3) * .16 + ruido(x >> 3, y >> 3, 5) * .2, som = Math.max(0, 1 - d * d * .8) * (.72 + n) * (1 - Math.max(0, u) * .25); let r = 178 * som, gg = 168 * som, b = 156 * som; const ve = Math.abs(Math.sin(u * 9 + Math.sin(v * 7) * 1.6)); if (ve < .07 && v < .1) { r *= .62; gg *= .5; b *= .56; }
        const eu = (Math.abs(u) - .31), e = Math.hypot(eu / .225, (v + .2 + Math.abs(eu) * .2) / .27); if (e < 1) { const w = Math.max(0, e - .55) * 1.4; r = 34 * w; gg = 14 * w; b = 16 * w; const pu = Math.hypot(eu + .01, v + .19); if (pu < .062) { r = 255; gg = 236; b = 190; } else if (pu < .11) { r = 210 * (1 - pu * 5); gg = 60 * (1 - pu * 5); b = 20; } } else if (e < 1.22) { r *= .55; gg *= .45; b *= .5; }
        const mv = (v - .66) / (.16 + .36 * ab), mu = u / (.36 - Math.abs(mv) * .06), m = Math.hypot(mu, mv); if (m < 1) { r = 46 * (1 - m) * .6 + 12; gg = 2; b = 6; const di = Math.abs(((u * 13) % 1 + 1) % 1 - .5), la = (.22 + .28 * ruido(Math.floor(u * 13), 2, 8)) * (1 - di * 1.2); if (1 - Math.abs(mv) / Math.sqrt(Math.max(.02, 1 - mu * mu)) < la) { r = 206 - di * 130; gg = 190 - di * 130; b = 148 - di * 110; } } else if (m < 1.13) { r *= .6; gg *= .36; b *= .4; }
        if (Math.abs(u) < .055 + v * .1 && v > .08 && v < .24) { r *= .3; gg *= .22; b *= .24; }
        D[q] = r; D[q + 1] = gg * .95; D[q + 2] = b * .9;
      }
    }
    return { W, H, pintar, tunel(zona, sem) { T = tunel(W, H, F, zona, sem); }, sinTunel() { T = null; }, lienzo: lz, te: te * E, bo: bo * E, centro: () => (T ? { cx: T.cx * E, cy: T.cy * E, F: T.F * E } : { cx: LW / 2, cy: LH * .47, F: F * E }) };
  }
  // Retrato pequeño para el tablero de a bordo, el menú y el álbum.
  function retrato(q, d, cuerpo) { const h = hoja(); persona(h, q, d, .37, { quieto: 1, t: 1 }); const x0 = cuerpo ? 0 : 24, w = cuerpo ? GW : 36, y0 = cuerpo ? 4 : d === 'cuello' ? 12 : 7, hh = cuerpo ? GH - 4 : 40, c = document.createElement('canvas'); c.width = w * 3; c.height = hh * 3; const g = c.getContext('2d'); for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const k = (y + y0) * GW + x + x0; if (h.a[k]) { g.fillStyle = `rgb(${h.c[k * 3]},${h.c[k * 3 + 1]},${h.c[k * 3 + 2]})`; g.fillRect(x * 3, y * 3, 3, 3); } } return c; }
  function bicho(gracioso) { const h = hoja(); hondo(h, 0, gracioso); const c = document.createElement('canvas'); c.width = GW * 3; c.height = GH * 3; const g = c.getContext('2d'); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const k = y * GW + x; if (h.a[k]) { g.fillStyle = `rgb(${h.c[k * 3]},${h.c[k * 3 + 1]},${h.c[k * 3 + 2]})`; g.fillRect(x * 3, y * 3, 3, 3); } } return c; }
  window.ArteMontacargas = { escena, retrato, bicho, ZONAS };
})();
