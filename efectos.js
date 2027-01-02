// Efectos (0.30): portadas de los juegos en pixel art, chispas, ambiente, agua de la pesca e inclinación de tarjetas.
(() => {
  'use strict';
  const { el } = AX;
  const W = 96, H = 60;

  // ---------- Portadas: cada juego tiene su escena, dibujada una vez y guardada como imagen ----------
  const TONO = { mina: '#46d6e0', memoria: '#a07bff', atrapa: '#4be08a', candy: '#ff5a76', trivia: '#ffb347', ninja: '#ff6b5e', defensa: '#ff9d4d', corredor: '#5cd6ff', forja: '#ff7a3d', pesca: '#46a0ff', norte: '#6ff0c8', caldero: '#c66bff', montacargas: '#ff8a4a', torre: '#ffcf4a', cartas: '#8f6bff' };
  const GEMA = ['..XXXX..', '.XabbcX.', 'XabbbbcX', 'XaabbccX', '.XaabcX.', '..XacX..', '...XX...'];
  function pintor(g) {
    const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const degr = (y0, y1, cs) => { const n = 12; for (let i = 0; i < n; i++) { const k = i / (n - 1) * (cs.length - 1), a = Math.min(cs.length - 2, Math.floor(k)); r(0, y0 + (y1 - y0) * i / n, W, (y1 - y0) / n + 1, mez(cs[a], cs[a + 1], k - a)); } };
    const mapa = (m, x, y, p, e = 1) => m.forEach((f, j) => [...f].forEach((c, i) => { if (p[c]) { const X = Math.round(x + i * e), Y = Math.round(y + j * e); r(X, Y, Math.round(x + (i + 1) * e) - X, Math.round(y + (j + 1) * e) - Y, p[c]); } }));
    const gema = (x, y, c, e = 1) => mapa(GEMA, x, y, { X: mez(c, '#0a0414', .65), a: mez(c, '#ffffff', .6), b: c, c: mez(c, '#0a0414', .3) }, e);
    const luz = (x, y, R, c, a = .5) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, c + Math.round(a * 255).toString(16).padStart(2, '0')); q.addColorStop(1, c + '00'); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); g.globalCompositeOperation = 'source-over'; };
    const bloque = (x, y, s, c, sem) => { const z = AX.rng(sem); for (let j = 0; j < s; j += 2) for (let i = 0; i < s; i += 2) r(x + i, y + j, 2, 2, mez(c, z() > .5 ? '#ffffff' : '#05020c', z() * .16)); r(x, y, s, 1, mez(c, '#ffffff', .35)); r(x, y + s - 1, s, 1, mez(c, '#05020c', .5)); };
    const cara = (x, y, s, c, o) => { r(x, y, s, s, c); r(x, y, s, 1, mez(c, '#ffffff', .3)); r(x + s * .18, y + s * .38, s * .22, s * .2, o); r(x + s * .6, y + s * .38, s * .22, s * .2, o); r(x + s * .32, y + s * .7, s * .36, s * .14, o); };
    return { r, degr, mapa, gema, luz, bloque, cara };
  }
  const mez = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
  const PICO = ['..XXXXX...', '.XaaaaaX..', '..XXXXbaX.', '.....hXbaX', '....hH.XaX', '...hH..XaX', '..hH...XaX', '.hH.....X.', 'hH........'];
  const ESCENAS = {
    mina(p) { p.degr(0, H, ['#1a2136', '#0b0d1c']); const z = AX.rng(7), C = ['#46d6e0', '#ffcf4a', '#ff5a4a', '#4be08a']; for (let y = 0; y < H; y += 10) for (let x = 0; x < W; x += 10) { const d = Math.hypot(x + 5 - 52, (y + 5 - 32) * 1.3); if (d < 27) continue; p.bloque(x, y, 10, mez('#5a6078', '#151a2e', Math.min(.8, d / 70)), x * 31 + y); if (z() > .66) { const c = C[Math.floor(z() * 4)]; p.r(x + 2, y + 3, 2, 2, c); p.r(x + 6, y + 2, 2, 3, c); p.r(x + 4, y + 6, 3, 2, c); p.luz(x + 5, y + 5, 11, c, .35); } } p.luz(52, 32, 34, '#ffb04a', .55); p.r(42, 44, 22, 3, '#6b4a2c'); p.mapa(PICO, 41, 17, { X: '#0c4a58', a: '#a6f6ff', b: '#46d6e0', h: '#a8713e', H: '#6d4524' }, 2.4); },
    memoria(p) { p.degr(0, H, ['#2b1a5e', '#120a2c']); p.luz(48, 30, 46, '#a07bff', .5); [[8, 14, 0], [28, 9, 1], [50, 9, 1], [71, 14, 0]].forEach(([x, y, v], i) => { p.r(x + 1, y + 2, 18, 38, '#05020c'); p.r(x, y, 18, 38, v ? '#f0e4ff' : '#5a3fb8'); p.r(x + 2, y + 2, 14, 34, v ? '#2a1a52' : '#7a5ae0'); if (v) p.gema(x + 5, y + 15, '#4be08a'); else { p.r(x + 6, y + 14, 6, 2, '#ffd36a'); p.r(x + 5, y + 16, 2, 8, '#ffd36a'); p.r(x + 11, y + 16, 2, 8, '#ffd36a'); p.r(x + 7, y + 19, 4, 2, '#ffd36a'); } void i; }); },
    atrapa(p) { p.degr(0, 42, ['#3a8ee8', '#a7e2ff']); p.r(8, 9, 18, 4, '#ffffff'); p.r(13, 6, 9, 3, '#ffffff'); p.r(64, 15, 22, 4, '#ffffff'); p.r(0, 40, 96, 4, '#63c24e'); p.r(0, 44, 96, 16, '#7d5434'); for (let x = 0; x < 96; x += 8) p.r(x, 49, 5, 3, '#5d3d25'); p.r(0, 46, 96, 2, '#c9cfdd'); p.gema(18, 20, '#46d6e0'); p.gema(43, 4, '#ff5a76', 1.4); p.gema(72, 24, '#ffcf4a'); p.r(36, 32, 26, 12, '#5b3a22'); p.r(36, 32, 26, 2, '#b98a52'); p.r(38, 35, 22, 7, '#7d5230'); p.r(46, 36, 5, 4, '#ffcf4a'); p.gema(39, 27, '#4be08a'); p.gema(50, 26, '#a07bff'); p.r(39, 43, 5, 5, '#20222c'); p.r(54, 43, 5, 5, '#20222c'); },
    candy(p) { p.degr(0, H, ['#5a1638', '#1e0818']); const C = ['#ff5a76', '#46d6e0', '#ffcf4a', '#4be08a', '#a07bff']; const z = AX.rng(23); for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) { const X = 3 + x * 11.5, Y = 2 + y * 11.8; p.r(X, Y, 10.5, 10.5, (x + y) % 2 ? '#3a1230' : '#471639'); const m = y === 2 && x > 1 && x < 6; p.gema(X + 1, Y + 1, m ? '#ff5a76' : C[Math.floor(z() * 5)]); } p.luz(48, 31, 32, '#ff8a9a', .75); p.r(18, 30, 60, 1, '#ffffff'); },
    trivia(p) { p.degr(0, H, ['#4a2a12', '#1c0f08']); for (let y = 0; y < 60; y += 20) { p.r(0, y + 17, 96, 3, '#7a4c26'); const z = AX.rng(y + 3); let x = 1; while (x < 95) { const w = 3 + Math.floor(z() * 3), h = 11 + z() * 5; p.r(x, y + 17 - h, w, h, ['#a03a3a', '#3a6aa8', '#3f8a55', '#b8862e', '#6d4aa8'][Math.floor(z() * 5)]); p.r(x, y + 19 - h, w, 1, '#ffd98a'); x += w + 1; } } p.luz(48, 28, 42, '#ffb347', .75); p.mapa(['.XXXX.', 'XX..XX', '....XX', '...XX.', '..XX..', '..XX..', '......', '..XX..', '..XX..'], 36, 7, { X: '#3a1a04' }, 4.4); p.mapa(['.XXXX.', 'XX..XX', '....XX', '...XX.', '..XX..', '..XX..', '......', '..XX..', '..XX..'], 34.6, 5.6, { X: '#ffe9b8' }, 4.4); },
    ninja(p) { p.degr(0, H, ['#12384a', '#071420']); p.cara(8, 27, 20, '#5cb85c', '#0c2a12'); p.cara(66, 6, 18, '#e8e8ee', '#22242c'); p.cara(42, 34, 15, '#ff9d3c', '#5a2408'); for (let i = 0; i < 74; i++) { const t = i / 73, y = 52 - 44 * t + Math.sin(t * 3.1) * -7, a = Math.sin(t * 3.14); p.r(8 + i * 1.1, y - a * 3, 2, a * 6 + 1, '#7ff2ff'); p.r(8 + i * 1.1, y - a * 1.2, 2, a * 2.4 + 1, '#ffffff'); } p.luz(48, 28, 40, '#46d6e0', .45); p.r(28, 41, 3, 3, '#a8ff9a'); p.r(33, 46, 2, 2, '#a8ff9a'); p.r(62, 24, 3, 2, '#ffffff'); },
    defensa(p) { p.degr(0, 34, ['#1b1440', '#6a3358', '#ff9a5a']); p.r(0, 34, 96, 26, '#33552f'); p.r(0, 43, 96, 9, '#a5844f'); for (let x = 2; x < 96; x += 9) p.r(x, 46, 4, 2, '#8a6b3c'); const t = (x, y, h, c) => { p.r(x, y, 15, h, c); for (let j = 0; j < h; j += 5) p.r(x + (j % 2 ? 0 : 6), y + j, 6, 1, mez(c, '#05020c', .35)); for (let i = 0; i < 15; i += 6) p.r(x + i, y - 4, 4, 4, c); p.r(x + 5, y + 7, 4, 6, '#ffcf6a'); p.luz(x + 7, y + 10, 13, '#ffb347', .7); }; t(68, 13, 28, '#8a8fa6'); t(48, 22, 20, '#737890'); p.cara(8, 36, 11, '#5fae5f', '#0c2a12'); p.r(9, 47, 9, 4, '#3a5aa0'); p.cara(27, 38, 9, '#4be08a', '#0a2010'); p.r(56, 15, 2, 2, '#fff3b0'); for (let i = 0; i < 20; i++) p.r(50 - i, 24 + i * .75, 2, 1, i % 3 ? '#ffd36a' : '#ffffff'); p.luz(31, 39, 13, '#ff9d4d', .7); },
    forja(p) { p.degr(0, H, ['#3a1410', '#120608']); for (let y = 0; y < 44; y += 6) for (let x = (y / 6 % 2) * 5 - 5; x < 96; x += 10) p.r(x, y, 9, 5, mez('#5c2c22', '#1c0a0a', AX.rng(x * 9 + y + 50)() * .8)); p.r(0, 46, 96, 14, '#2a1414'); p.r(5, 12, 26, 34, '#4a4652'); p.r(9, 20, 18, 22, '#ff6a1e'); p.r(12, 27, 12, 15, '#ffc24a'); p.r(15, 33, 6, 9, '#fff2b0'); p.luz(18, 32, 42, '#ff7a2a', .85); p.r(45, 32, 42, 7, '#a5abba'); p.r(41, 32, 5, 4, '#8a909f'); p.r(45, 32, 42, 2, '#dfe4ee'); p.r(56, 39, 19, 7, '#6c7282'); p.r(50, 46, 31, 5, '#7e8494'); p.r(55, 27, 21, 5, '#ff8a2e'); p.r(56, 27, 19, 2, '#fff0b0'); p.luz(65, 28, 24, '#ff9a3a', 1); p.r(75, 9, 12, 9, '#c3c9d8'); p.r(75, 9, 12, 2, '#ffffff'); for (let i = 0; i < 11; i++) p.r(83 + i, 18 + i, 3, 3, '#8a5a32'); for (const [x, y] of [[50, 20], [57, 15], [66, 13], [47, 27], [72, 21], [61, 21]]) p.r(x, y, 2, 2, '#ffe08a'); },
    norte(p) { p.degr(0, 40, ['#081030', '#16305e', '#2f6a72']); const z = AX.rng(5); for (let i = 0; i < 34; i++) p.r(z() * W, z() * 26, 1, 1, '#ffffff'); for (let x = 0; x < W; x++) { const y = 11 + Math.sin(x * .09) * 5; p.r(x, y, 1, 7, '#2f8a78'); p.r(x, y + 1, 1, 3, '#6ff0c8'); } p.luz(48, 14, 40, '#6ff0c8', .35); for (const [x, h] of [[12, 17], [38, 23], [74, 20]]) for (let y = 0; y < h; y++) { p.r(x - y, 41 - h + y, y * 2 + 1, 1, y < h * .3 ? '#dfeaff' : '#22366a'); } p.r(0, 40, W, 20, '#1d3a3a'); for (let x = 2; x < W; x += 7) for (let i = 0; i < 3; i++) p.r(x - 3 + i, 38 - i * 4, 7 - i * 2, 4, '#0f2a2c'); p.r(30, 30, 36, 18, '#7a4e2c'); for (let y = 33; y < 48; y += 4) p.r(30, y, 36, 1, '#5a381e'); for (let y = 0; y < 14; y++) p.r(48 - y * 1.7, 17 + y, y * 3.4 + 1, 1, y < 3 ? '#4f8a3e' : '#6a4226'); p.r(44, 36, 9, 12, '#ffb347'); p.r(34, 36, 5, 5, '#ffd36a'); p.r(57, 36, 5, 5, '#ffd36a'); p.luz(48, 42, 28, '#ffb347', .7); p.r(76, 48, 10, 2, '#5a381e'); p.r(78, 42, 6, 6, '#ff6a1e'); p.r(79, 40, 3, 6, '#ffc23d'); p.luz(81, 45, 18, '#ff8a3a', .9); },
    caldero(p, g) { p.degr(0, H, ['#3a1f5e', '#1a0f30']); const z = AX.rng(9); for (let i = 0; i < 40; i++) p.r(z() * W, z() * H, 2, 2, '#ffffff10'); p.luz(48, 34, 46, '#c66bff', .6); const s = (n, x, y, r) => { const c = window.CalderoAntrax.sprite(n, 24 + n * 3), t = r * 2 * c._k; g.drawImage(c, x - t / 2, y - t / 2, t, t); }; p.r(17, 24, 62, 36, '#0e0918'); s(9, 35, 45, 14); s(7, 61, 47, 12); s(6, 49, 28, 7.5); s(4, 66, 30, 6); s(2, 26, 28, 4.5); s(1, 73, 39, 3.5); s(8, 48, 58, 6); s(3, 74, 54, 5); s(10, 48, 10, 8.5); p.r(11, 21, 7, 39, '#4a4e5e'); p.r(78, 21, 7, 39, '#4a4e5e'); p.r(9, 18, 11, 5, '#6a7084'); p.r(76, 18, 11, 5, '#6a7084'); p.r(9, 18, 11, 1, '#aab1c8'); p.r(76, 18, 11, 1, '#aab1c8'); },
    montacargas(p) {   // la reja abierta: alguien espera y algo mira desde atrás
      p.degr(0, H, ['#2a2430', '#0c0910']); for (const [x, y, w, h, c] of [[14, 0, 68, 60, '#3c3640'], [22, 5, 52, 49, '#2c2731'], [31, 11, 34, 36, '#1d1922'], [38, 16, 20, 25, '#0a070d']]) { p.r(x, y, w, h, c); p.r(x, y, 2, h, '#8a5a34'); p.r(x + w - 2, y, 2, h, '#6a4226'); p.r(x, y, w, 2, '#9a6a40'); }
      for (let y = 40; y < H; y++) { const k = (y - 40) / 20; p.r(43 - k * 14, y, 1 + k * 2, 1, '#9a98a8'); p.r(52 + k * 14, y, 1 + k * 2, 1, '#9a98a8'); } p.r(41, 20, 4, 3, '#ff4a24'); p.r(51, 20, 4, 3, '#ff4a24'); p.r(42, 26, 12, 1, '#c8bca8'); p.luz(66, 16, 26, '#ffa24a', .8); p.r(64, 13, 5, 7, '#ffe6a0');
      p.r(40, 23, 16, 4, '#e8b52e'); p.r(46, 22, 4, 4, '#fff6cc'); p.r(41, 27, 14, 11, '#dca077'); p.r(43, 31, 3, 3, '#ffffff'); p.r(50, 31, 3, 3, '#ffffff'); p.r(45, 31, 1, 3, '#2c4a78'); p.r(50, 31, 1, 3, '#2c4a78'); p.r(38, 38, 20, 15, '#3f6ea8'); p.r(34, 38, 4, 14, '#e8d9b8'); p.r(58, 38, 4, 14, '#c8b898'); p.r(41, 53, 6, 7, '#33475f'); p.r(49, 53, 6, 7, '#2a3a50'); p.r(31, 50, 7, 7, '#ffb04a'); p.r(33, 51, 3, 5, '#fff2b8'); p.luz(34, 53, 18, '#ff9a34', .7);
      for (const s of [0, 1]) for (let i = 0; i < 4; i++) { const x = s ? 95 - i * 5 : i * 5; p.r(x, 0, 1.500, H, '#a08c74'); for (let y = 0; y < H; y += 1) { const d = (y + i * 6) % 12; p.r(x + (s ? -1 : 1) * Math.abs(d - 6) * .8, y, 1, 1, '#6e5e4e'); } }
    },
    cartas(p, g) {
      p.degr(0, H, ['#2c1f6e', '#140a30']); const z = AX.rng(31); for (let i = 0; i < 36; i++) p.r(z() * W, z() * H, 1, 1, '#ffffff30'); p.luz(48, 30, 44, '#8f6bff', .6);
      const carta = (x, y, a, c, f) => { g.save(); g.translate(x, y); g.rotate(a); p.r(-11, -16, 24, 34, '#05020c'); p.r(-12, -17, 24, 34, mez(c, '#0a0414', .55)); p.r(-11, -16, 22, 32, '#ead9b0'); p.r(-9, -11, 18, 15, mez(c, '#0a0414', .35)); p.r(-9, 7, 18, 2, '#a5895a'); p.r(-9, 11, 12, 2, '#a5895a'); p.r(-11, -16, 6, 6, c); p.r(-9, -14, 2, 2, '#ffffff'); f(); g.restore(); };
      carta(24, 25, -.26, '#4be08a', () => p.cara(-5, -9, 10, '#5cb85c', '#0c2a12')); carta(72, 25, .26, '#ff6b5e', () => { p.r(-3, -7, 6, 10, '#ff7a3d'); p.r(-1, -10, 3, 5, '#ffb347'); p.r(-1, -3, 3, 6, '#ffe08a'); }); carta(48, 21, 0, '#46d6e0', () => p.gema(-5, -9, '#46d6e0', 1.3));
      for (let y = 26; y < H; y++) p.r(0, y, W, 1, '#120a2c' + Math.min(235, (y - 26) * 14).toString(16).padStart(2, '0'));
    }
  };
  // Los juegos en 3D usan una foto real del propio juego
  const FOTO = ['corredor', 'pesca', 'torre'], hechas = {};
  function portada(id) {
    if (FOTO.includes(id)) return new URL(`img/portada-${id}.webp`, document.baseURI).href;
    if (hechas[id]) return hechas[id]; const c = document.createElement('canvas'); c.width = W * 4; c.height = H * 4; const g = c.getContext('2d'); g.scale(4, 4); g.imageSmoothingEnabled = false;
    try { (ESCENAS[id] || ESCENAS.mina)(pintor(g), g); } catch (e) { console.warn('portada', id, e); } return (hechas[id] = c.toDataURL('image/webp', .92));
  }

  // ---------- Chispas: una capa encima de todo que solo trabaja cuando hay algo que dibujar ----------
  let cv = null, cx = null, vivas = [], raf = 0, ult = 0;
  function lienzo() {
    if (!cv) { cv = el('canvas', 'fx-capa'); cv.setAttribute('aria-hidden', 'true'); document.getElementById('telefono').append(cv); cx = cv.getContext('2d'); }
    const t = cv.parentNode, d = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(t.clientWidth * d)) { cv.width = Math.round(t.clientWidth * d); cv.height = Math.round(t.clientHeight * d); } cx.setTransform(d, 0, 0, d, 0, 0);
  }
  function mover(a) {
    const dt = Math.min(.04, (a - ult) / 1000 || .016); ult = a; cx.clearRect(0, 0, cv.width, cv.height); cx.globalCompositeOperation = 'lighter';
    vivas = vivas.filter((p) => (p.v -= dt) > 0); for (const p of vivas) { p.vy += p.g * dt; p.vx *= 1 - p.f * dt; p.vy *= 1 - p.f * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = p.v / p.V, s = p.s * (.35 + .65 * k); cx.globalAlpha = Math.min(1, k * 1.7); cx.fillStyle = p.c; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r += p.w * dt); cx.fillRect(-s / 2, -s / 2, s, s); cx.restore(); if (p.h) { cx.globalAlpha *= .22; cx.fillRect(p.x - s * 1.6, p.y - s * 1.6, s * 3.2, s * 3.2); } }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; if (vivas.length) raf = requestAnimationFrame(mover); else { raf = 0; cx.clearRect(0, 0, cv.width, cv.height); }
  }
  // x, y en píxeles de la ventana
  function chispas(x, y, o = {}) {
    if (AX.reducido()) return; lienzo(); const r = cv.parentNode.getBoundingClientRect(), cs = o.colores || ['#ffd36a', '#ff9a3c', '#ffffff'], n = Math.min(90, o.n || 18), f = window.Aero && Aero.nivel() === 1 ? .5 : 1;
    for (let i = 0; i < n * f; i++) { const a = o.arriba ? -Math.PI / 2 + (Math.random() - .5) * 1.7 : Math.random() * 6.283, v = (o.fuerza || 260) * (.3 + Math.random() * .9), V = (o.vida || .7) * (.6 + Math.random() * .7); vivas.push({ x: x - r.left, y: y - r.top, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g ?? 620, f: 1.3, s: (o.tam || 6) * (.5 + Math.random()), c: cs[i % cs.length], v: V, V, r: Math.random() * 6, w: (Math.random() - .5) * 14, h: o.halo !== false }); }
    if (vivas.length > 320) vivas.splice(0, vivas.length - 320); if (!raf) { ult = performance.now(); raf = requestAnimationFrame(mover); }
  }
  const desde = (n, o) => { const r = n.getBoundingClientRect(); chispas(r.left + r.width / 2, r.top + r.height / 2, o); };

  // ---------- Ambiente de los juegos: partículas lentas con el color de cada uno ----------
  const AMB = { mina: ['#46d6e0', 1, .2], memoria: ['#a07bff', -1, .3], atrapa: ['#a8f0c4', 1, .3], candy: ['#ff8aa0', -1, .3], trivia: ['#ffcf8a', -1, .22], ninja: ['#7ff2ff', 1, .4], defensa: ['#ff9d4d', -1, .4], corredor: ['#c4f0ff', 1, .7], forja: ['#ff8a3a', -1, .8], pesca: ['#a8d8ff', -1, .5], norte: ['#dff6ff', 1, .35], caldero: ['#d9a0ff', -1, .5], montacargas: ['#ffb070', -1, .25], torre: ['#ffe08a', -1, .3], cartas: ['#c2b0ff', -1, .3] };
  function ambiente(cont, id) {
    cont.style.setProperty('--portada', `url("${portada(id)}")`); cont.style.setProperty('--tv', TONO[id]); if (AX.reducido() || (window.Aero && Aero.nivel() === 1)) return;
    const c = el('canvas', 'fx-ambiente'); c.setAttribute('aria-hidden', 'true'); cont.prepend(c); const g = c.getContext('2d'), [col, dir, vel] = AMB[id] || AMB.mina; const ps = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), s: 2 + Math.random() * 5, f: Math.random() * 6 })); let a0 = 0;
    const paso = (a) => { if (!c.isConnected) return; requestAnimationFrame(paso); if (document.hidden || a - a0 < 45) return; const dt = Math.min(.1, (a - a0) / 1000); a0 = a; const w = c.clientWidth, h = c.clientHeight; if (c.width !== w) { c.width = w; c.height = h; } g.clearRect(0, 0, w, h); g.fillStyle = col; for (const p of ps) { p.y += dir * vel * dt * (.04 + p.s * .014); if (p.y > 1.03) p.y = -.03; if (p.y < -.03) p.y = 1.03; g.globalAlpha = .12 + .2 * (.5 + .5 * Math.sin(a / 700 + p.f)); g.fillRect((p.x + Math.sin(a / 2600 + p.f) * .02) * w, p.y * h, p.s, p.s); } };
    requestAnimationFrame(paso);
  }
  // Entrada al juego: su portada llena la pantalla y se abre.
  function entrada(cont, id, nombre) {
    if (AX.reducido()) return; const p = el('div', 'fx-entrada'); p.style.backgroundImage = `url("${portada(id)}")`; p.append(el('b', '', nombre)); cont.append(p); setTimeout(() => p.remove(), 760);
  }

  // ---------- Agua de la pesca ----------
  function agua(c, estado) {
    const g = c.getContext('2d'); let vivo = true, a0 = 0; const peces = Array.from({ length: 5 }, (_, i) => ({ x: Math.random(), y: .52 + i * .1, v: (.03 + Math.random() * .05) * (i % 2 ? 1 : -1), s: 10 + Math.random() * 14 })), gotas = [];
    const paso = (a) => {
      if (!vivo) return; requestAnimationFrame(paso); if (document.hidden || a - a0 < 30) return; const dt = Math.min(.1, (a - a0) / 1000), t = AX.reducido() ? 0 : a / 1000; a0 = a; const d = Math.min(2, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) return; if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } g.setTransform(d, 0, 0, d, 0, 0); const f = estado(), hz = h * .36;
      let q = g.createLinearGradient(0, 0, 0, hz); q.addColorStop(0, '#5a3a8a'); q.addColorStop(.6, '#ff8a6a'); q.addColorStop(1, '#ffd9a0'); g.fillStyle = q; g.fillRect(0, 0, w, hz); g.fillStyle = '#fff3c4'; g.fillRect(w * .7, hz - 40, 30, 30); q = g.createRadialGradient(w * .7 + 15, hz - 25, 5, w * .7 + 15, hz - 25, 110); q.addColorStop(0, 'rgba(255,230,150,.6)'); q.addColorStop(1, 'rgba(255,230,150,0)'); g.fillStyle = q; g.fillRect(0, 0, w, hz);
      g.fillStyle = '#3a2558'; for (let x = 0; x < w; x += 16) { const k = 8 + ((x * 37) % 23); g.fillRect(x, hz - k, 16, k); }
      q = g.createLinearGradient(0, hz, 0, h); q.addColorStop(0, '#4aa8d8'); q.addColorStop(.35, '#1c5fa8'); q.addColorStop(1, '#081c44'); g.fillStyle = q; g.fillRect(0, hz, w, h - hz);
      g.fillStyle = '#ffe6b0'; for (let i = 0; i < 16; i++) { const y = hz + 3 + i * i * .62; if (y > h) break; const l = (34 - i) * (.7 + .3 * Math.sin(t * 2 + i * 1.7)); g.globalAlpha = .5 - i * .028; g.fillRect(w * .7 + 15 - l / 2 + Math.sin(t * 1.4 + i) * 5, y, l, 2 + i * .12); } g.globalAlpha = 1;
      for (let i = 0; i < 7; i++) { g.strokeStyle = `rgba(200,240,255,${.22 - i * .024})`; g.lineWidth = 1.6; g.beginPath(); const y = hz + 8 + i * i * 4; for (let x = 0; x <= w; x += 9) g.lineTo(x, y + Math.sin(x * .035 / (1 + i * .16) + t * (1.6 - i * .1) + i * 2) * (1.5 + i * .55)); g.stroke(); }
      const fx = w / 2, fy = hz + (h - hz) * .3 + (f === 'pica' ? 9 + Math.sin(t * 34) * 5 : Math.sin(t * 2.2) * 3);
      for (const p of peces) { p.x += p.v * dt * (f === 'pica' ? 2.4 : 1); if (p.x > 1.15) p.x = -.15; if (p.x < -.15) p.x = 1.15; const X = p.x * w, Y = hz + (p.y - .3) * (h - hz), s = p.s, k = Math.sign(p.v); g.fillStyle = 'rgba(4,14,40,.42)'; g.beginPath(); g.ellipse(X, Y, s, s * .42, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(X - k * s * .8, Y); g.lineTo(X - k * s * 1.6, Y - s * .45 + Math.sin(t * 7 + p.s) * 3); g.lineTo(X - k * s * 1.6, Y + s * .45 + Math.sin(t * 7 + p.s) * 3); g.fill(); }
      if (f !== 'reposo' && f !== 'fin') {
        for (let i = 0; i < 3; i++) { const k = (t * (f === 'pica' ? 1.6 : .5) + i / 3) % 1; g.strokeStyle = `rgba(255,255,255,${(1 - k) * .55})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(fx, fy + 5, 8 + k * 46, 3 + k * 14, 0, 0, 7); g.stroke(); }
        g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(w * .06, 0); g.quadraticCurveTo(w * .3, f === 'tension' ? hz * .4 : hz * 1.1, fx, fy - 8); g.stroke();
        g.fillStyle = '#fff'; g.fillRect(fx - 6, fy, 12, 6); g.fillStyle = '#ff4a4a'; g.fillRect(fx - 6, fy - 8, 12, 8); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(fx - 6, fy - 8, 12, 2); if (f === 'pica' && Math.random() < .5) gotas.push({ x: fx, y: fy, vx: (Math.random() - .5) * 120, vy: -90 - Math.random() * 90, v: .6 });
      }
      g.fillStyle = '#d8f4ff'; for (let i = gotas.length - 1; i >= 0; i--) { const p = gotas[i]; p.v -= dt; if (p.v < 0) { gotas.splice(i, 1); continue; } p.vy += 380 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.fillRect(p.x, p.y, 3, 3); }
      if (f === 'pica') { g.fillStyle = '#ffd36a'; g.font = '600 44px Grenze,serif'; g.textAlign = 'center'; g.fillText('!', fx, fy - 22 + Math.sin(t * 20) * 3); }
      g.strokeStyle = '#8a5a32'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-6, h * .72); g.lineTo(w * .06, 0); g.stroke();
    };
    requestAnimationFrame(paso); return () => { vivo = false; };
  }

  // ---------- Tarjetas que se inclinan y reflejan la luz ----------
  function inclinar(n, max = 13) {
    if (AX.reducido() || n.dataset.inc) return n; n.dataset.inc = '1'; n.classList.add('holo');
    const m = (e) => { const r = n.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)); n.style.setProperty('--hx', (x * 100).toFixed(1) + '%'); n.style.setProperty('--hy', (y * 100).toFixed(1) + '%'); n.style.transform = `perspective(900px) rotateX(${((.5 - y) * max).toFixed(2)}deg) rotateY(${((x - .5) * max).toFixed(2)}deg)`; n.style.setProperty('--ho', '1'); };
    const f = () => { n.style.transform = ''; n.style.setProperty('--ho', '0'); }; n.addEventListener('pointermove', m, { passive: true }); n.addEventListener('pointerdown', m, { passive: true }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) n.addEventListener(e, f); return n;
  }
  window.FX = { portada, chispas, desde, ambiente, entrada, agua, inclinar, TONO };
})();
