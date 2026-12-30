// Tierras del Norte: todos los dibujos, hechos en píxeles por código. Cada uno se pinta una vez y se guarda.
(() => {
  'use strict';
  const { pincel, mez, cla, osc, llama } = window.ArteCartas;
  const hechos = {};
  function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(pincel(c.getContext('2d')), c.getContext('2d')); return c; }
  const una = (k, w, h, f) => hechos[k] || (hechos[k] = lienzo(w, h, f));

  // ---------- Personaje: mira a la derecha. La ropa cambia; las armas van aparte para poder moverlas ----------
  const PIEL = '#e6b48c', PELO = '#c8702e';
  const heroe = (ropa, magia) => una('h' + ropa + (magia ? 1 : 0), 48, 60, (p) => {
    const c = { tela: '#5a7a9a', cuero: '#8a5a32', tunica: '#5a4ac0' }[ropa] || '#5a7a9a', capa = { tela: '#7a3a34', cuero: '#6a7a3a', tunica: '#2e2a6a' }[ropa];
    p.poli([[11, 26], [22, 23], [24, 52], [6, 54]], capa);
    if (ropa === 'tunica') p.poli([[15, 26], [33, 26], [37, 56], [11, 56]], c); else { p.rect(16, 46, 7, 12, '#4a3526'); p.rect(26, 46, 7, 12, '#4a3526'); p.rect(15, 54, 9, 5, '#2e2018'); p.rect(26, 54, 10, 5, '#2e2018'); p.rect(14, 26, 20, 22, c); }
    p.px(14, 42, '#3a2618', 20, 3); p.px(22, 42, '#ffd36a', 4, 3);
    if (ropa === 'cuero') { p.elip(15, 29, 6, 5, '#a8713e'); p.elip(33, 29, 6, 5, '#a8713e'); p.px(18, 33, '#c99a5e', 12, 1); p.px(18, 37, '#c99a5e', 12, 1); }
    if (ropa === 'tunica') { for (const [x, y] of [[18, 34], [28, 38], [21, 48], [31, 50]]) { p.px(x, y, '#7ff2ff', 3, 1); p.px(x + 1, y - 1, '#7ff2ff', 1, 3); } p.px(12, 54, '#ffd36a', 24, 2); }
    if (ropa === 'tela') { p.px(14, 27, '#d8c8a8', 20, 4); p.px(17, 31, '#d8c8a8', 3, 2); p.px(25, 31, '#d8c8a8', 4, 2); }
    p.elip(24, 15, 11, 11, PIEL); p.poli([[14, 17], [35, 18], [32, 28], [25, 33], [17, 28]], PELO); p.px(24, 20, '#8a4a1e', 7, 2);
    p.px(21, 13, '#ffffff', 4, 4); p.px(30, 13, '#ffffff', 4, 4); p.px(23, 13, '#2a3a5a', 2, 4); p.px(32, 13, '#2a3a5a', 2, 4); p.px(20, 11, osc(PELO, .2), 6, 2); p.px(29, 11, osc(PELO, .2), 6, 2); p.px(27, 17, osc(PIEL, .2), 3, 2);
    if (ropa === 'tunica') { p.poli([[11, 14], [14, 3], [24, -1], [34, 3], [37, 14], [32, 9], [16, 9]], '#4336a0'); p.px(23, 5, '#7ff2ff', 3, 3); }
    else { p.elip(24, 8, 12, 7, ropa === 'cuero' ? '#8f98a8' : '#7a5230'); p.rect(12, 9, 25, 4, ropa === 'cuero' ? '#c9a24a' : '#a8713e'); p.px(23, 9, '#e8d8a8', 3, 6); }
  });
  // Armas: la mano está en (24, 38), apuntando hacia arriba.
  // n = nivel: el metal, el brillo y las runas cambian al mejorar.
  const FILO = ['#7a4a28', '#8f98a8', '#d3dcec', '#8ff4ff'];
  const cosa = (id, n = 1) => una('c' + id + n, 48, 56, (p, g) => {
    const x = 24, y = 40, her = id === 'hachuela' || id === 'pico', f = FILO[Math.min(4, n) - 1];
    ({
      garrote() { p.linea(x, y + 6, x, y - 14, 3.4, '#8a5a32'); p.elip(x, y - 20, 6, 10, '#7a4a28'); for (const [a, b] of [[-5, -24], [4, -20], [-4, -15], [4, -27]]) p.px(x + a, y + b, '#d8dce8', 2, 2); },
      hacha() { p.linea(x, y + 8, x, y - 24, 3.4, '#8a5a32'); p.poli([[x + 1, y - 26], [x + 11, y - 31], [x + 15, y - 21], [x + 11, y - 10], [x + 1, y - 15]], '#aab4c8'); p.poli([[x - 1, y - 24], [x - 7, y - 21], [x - 1, y - 16]], '#7f8aa0'); p.px(x + 4, y - 21, '#ff9d4d', 4, 1); },
      lanza() { p.linea(x, y + 14, x, y - 26, 2.8, '#a8713e'); p.poli([[x - 5, y - 24], [x, y - 39], [x + 5, y - 24], [x, y - 20]], '#c9d2e0'); p.px(x - 2, y - 19, '#d23a4a', 5, 4); },
      brasas() { p.linea(x, y + 12, x, y - 18, 3.2, '#6a3a22'); p.curva([[x, y - 16], [x - 6, y - 21], [x - 5, y - 28]], 3, '#6a3a22'); p.curva([[x, y - 16], [x + 6, y - 21], [x + 5, y - 28]], 3, '#6a3a22'); llama(p, x, y - 20, 5, 13); },
      escarcha() { p.linea(x, y + 12, x, y - 16, 3.2, '#5a7a9a'); p.luz(x, y - 24, 15, '#7fd8ff', .9); p.poli([[x, y - 37], [x + 6, y - 25], [x, y - 14], [x - 6, y - 25]], '#a8e8ff'); p.px(x - 2, y - 29, '#ffffff', 2, 6); },
      escudo() { p.elip(x, y - 4, 13, 13, '#9a6a3a'); p.px(x - 1, y - 16, '#6d4524', 2, 24); p.px(x - 7, y - 14, '#6d4524', 1, 20); p.px(x + 6, y - 14, '#6d4524', 1, 20); p.elip(x, y - 4, 4, 4, '#c9d2e0'); },
      roble() { p.elip(x, y - 4, 15, 15, '#b9c2d2'); p.elip(x, y - 4, 12, 12, '#3f6a4a'); for (const a of [0, 1, 2, 3]) { const q = a * Math.PI / 2 + .78; p.linea(x, y - 4, x + Math.cos(q) * 10, y - 4 + Math.sin(q) * 10, 2, '#e8d8a8', { liso: 1 }); } p.elip(x, y - 4, 4.4, 4.4, '#ffd36a'); },
      vara() { p.linea(x, y + 10, x, y - 14, 2.8, '#8a7a5a'); p.luz(x, y - 18, 13, '#6ff0c8', .9); p.elip(x, y - 18, 6, 6, '#6ff0c8'); p.elip(x, y - 18, 2.6, 2.6, '#e8fff8', { liso: 1 }); },
      cuerno() { p.curva([[x - 8, y - 14], [x - 3, y - 3], [x + 6, y], [x + 12, y - 8]], 6, '#e8dcc0', { afila: 1 }); p.px(x - 9, y - 11, '#ffd36a', 6, 3); p.px(x + 1, y - 4, '#7ff2ff', 2, 3); },
      arco() { p.curva([[x - 4, y - 28], [x + 11, y - 17], [x + 11, y + 1], [x - 4, y + 12]], 3.4, '#a8713e'); p.linea(x - 4, y - 28, x - 4, y + 12, 1, '#efe4cc', { liso: 1 }); p.linea(x - 8, y - 8, x + 17, y - 8, 1.6, '#d8c8a8', { liso: 1 }); p.poli([[x + 15, y - 12], [x + 22, y - 8], [x + 15, y - 4]], '#c9d2e0'); },
      tormenta() { p.linea(x, y + 12, x, y - 16, 3.2, '#4a3a6a'); p.luz(x, y - 24, 16, '#b98cff', .9); p.poli([[x + 4, y - 38], [x - 7, y - 23], [x - 1, y - 23], [x - 4, y - 11], [x + 7, y - 27], [x + 1, y - 27]], '#ffe88a'); },
      hachuela() { p.linea(x, y + 8, x, y - 22, 3.2, '#8a5a32'); p.poli([[x + 1, y - 25], [x + 12, y - 28], [x + 14, y - 13], [x + 1, y - 16]], f); p.px(x - 4, y - 23, f, 5, 6); },
      pico() { p.linea(x, y + 8, x, y - 22, 3.2, '#8a5a32'); p.curva([[x - 15, y - 16], [x - 8, y - 22], [x, y - 24], [x + 8, y - 22], [x + 15, y - 16]], 5, f); p.px(x - 3, y - 25, '#6a3a22', 6, 6); }
    }[id] || (() => {}))();
    if (!her && n > 1) { p.px(x - 2, y - 4, '#ffd36a', 4, 2); if (n > 2) p.px(x - 2, y, '#ffd36a', 4, 2); }
    if (n >= 3) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = her || n > 3 ? 'rgba(190,240,255,.2)' : 'rgba(255,255,255,.14)'; g.fillRect(0, 0, 48, 56); g.globalCompositeOperation = 'destination-over'; { const q = g.createRadialGradient(x + 2, y - 18, 0, x + 2, y - 18, n > 4 ? 21 : n > 3 ? 18 : 14), k = n > 4 && !her ? '255,176,61,' : '127,242,255,'; q.addColorStop(0, `rgba(${k}${n > 3 ? .85 : .4})`); q.addColorStop(1, `rgba(${k}0)`); g.fillStyle = q; g.fillRect(0, 0, 48, 56); } g.globalCompositeOperation = 'source-over'; if (n > 4 && !her) for (const [a, b] of [[-1, -8], [0, -13], [-1, 4]]) p.px(x + a, y + b, '#fff0a8', 2, 3); }
  });

  // ---------- Enemigos: miran a la izquierda ----------
  const grande = (id) => id === 'oso' || id === 'cuervo';
  const bicho = (id, enojo) => una('b' + id + (enojo ? 1 : 0), grande(id) ? 96 : 56, grande(id) ? 84 : 56, (p) => {
    ({
      jabato() {
        p.rect(14, 42, 6, 12, '#4a2e22'); p.rect(38, 42, 6, 12, '#4a2e22'); p.rect(24, 44, 5, 10, '#38221a'); p.rect(33, 44, 5, 10, '#38221a'); p.elip(31, 34, 19, 13, '#8a5a3e'); p.poli([[18, 24], [24, 14], [28, 22], [33, 13], [37, 22], [42, 15], [46, 27]], '#4e2f22'); p.elip(14, 33, 11, 10, '#9a6848'); p.rect(2, 33, 9, 8, '#c98a70'); p.px(4, 35, '#4a2620', 2, 3); p.px(8, 35, '#4a2620', 2, 3);
        p.poli([[8, 40], [4, 31], [11, 38]], '#fff4dc'); p.poli([[16, 42], [13, 32], [20, 38]], '#fff4dc'); p.poli([[18, 24], [22, 16], [25, 26]], '#6a4030'); p.px(12, 28, enojo ? '#ff3d3d' : '#1a1020', 4, 3); p.px(11, 26, '#3a2018', 6, 2); p.linea(49, 32, 53, 27, 2.4, '#6a4030');
      },
      raizudo() {
        p.linea(24, 42, 19, 54, 5, '#5a4030'); p.linea(33, 42, 38, 54, 5, '#5a4030'); p.linea(18, 28, 6, 40, 4.4, '#6a4c36'); p.linea(39, 28, 48, 40, 4.4, '#6a4c36'); for (const [x, y] of [[4, 43], [7, 45], [2, 40]]) p.linea(7, 40, x, y, 2, '#8a6a4a'); p.poli([[17, 22], [40, 22], [37, 46], [20, 46]], '#6e503a');
        p.elip(28, 16, 12, 11, '#7e5e44'); p.linea(20, 8, 14, 0, 3, '#5a4030'); p.linea(35, 8, 43, 1, 3, '#5a4030'); p.linea(14, 3, 9, 4, 2, '#5a4030'); p.elip(12, 1, 4, 3, '#5ea04a'); p.elip(44, 2, 4, 3, '#5ea04a'); p.px(18, 6, '#5ea04a', 18, 3); p.px(21, 9, '#4a8a3c', 4, 3);
        const c = enojo ? '#ff5a3d' : '#b8ff6a'; p.luz(23, 16, 9, c, .6); p.px(19, 14, c, 5, 4); p.px(28, 14, c, 5, 4); p.px(20, 22, '#2a1810', 11, 3); p.px(22, 22, '#e8dcc0', 2, 1); p.px(27, 22, '#e8dcc0', 2, 1); p.px(23, 30, '#4a3424', 2, 10); p.px(32, 28, '#4a3424', 2, 12);
      },
      bruto() {
        p.linea(22, 44, 17, 54, 7, '#4a4438'); p.linea(35, 44, 40, 54, 7, '#4a4438'); p.poli([[10, 20], [46, 20], [42, 48], [16, 48]], '#5e5a48'); p.linea(12, 26, 5, 44, 8, '#6a664e'); p.linea(45, 26, 52, 42, 8, '#6a664e'); p.elip(5, 46, 5.5, 5.5, '#8a8f9a'); p.elip(28, 15, 13, 11, '#6e6a52'); p.poli([[14, 12], [12, 3], [20, 8], [25, 0], [30, 7], [38, 0], [43, 11]], '#3f7a3a'); p.elip(16, 22, 7, 4, '#4a8a3c'); p.elip(42, 22, 7, 4, '#4a8a3c'); p.poli([[17, 24], [38, 24], [33, 38], [28, 34], [22, 40]], '#a8b088');
        const c = enojo ? '#ff4a2e' : '#ffd34a'; p.luz(24, 15, 11, c, .7); p.px(18, 13, c, 6, 4); p.px(29, 13, c, 6, 4); p.px(20, 20, '#20180e', 13, 3);
      },
      chispa() { p.luz(28, 26, 27, enojo ? '#ff7a5a' : '#7ab8ff', .75); const c = enojo ? '#ff9a6a' : '#8ac8ff'; p.poli([[28, 6], [38, 18], [42, 30], [35, 41], [38, 51], [28, 44], [19, 52], [21, 41], [14, 30], [18, 18]], c); p.elip(28, 27, 8, 9, cla(c, .55), { liso: 1 }); p.px(21, 24, '#1a2050', 4, 6); p.px(30, 24, '#1a2050', 4, 6); p.px(25, 33, '#1a2050', 5, 2); },
      lobo() { const c = '#8ae8ff'; p.luz(28, 34, 26, '#4ac8ff', .5); p.linea(16, 40, 14, 53, 4, c); p.linea(38, 40, 42, 53, 4, c); p.linea(22, 41, 21, 53, 3.4, '#5ab8e0'); p.linea(34, 41, 35, 53, 3.4, '#5ab8e0'); p.elip(29, 35, 15, 8, c); p.poli([[2, 32], [12, 22], [22, 25], [21, 36], [10, 38]], c); p.poli([[13, 24], [15, 12], [21, 25]], c); p.poli([[18, 25], [23, 14], [25, 28]], '#5ab8e0'); p.px(11, 27, '#ffffff', 3, 3); p.px(2, 32, '#1a4a6a', 3, 3); p.curva([[43, 33], [49, 27], [54, 26]], 5, c); },
      cuervo() {
        const c = '#38406a', o = '#232848', v = enojo ? '#ff6a4a' : '#ffe88a'; p.luz(44, 40, 40, enojo ? '#ff6a4a' : '#8a7aff', .35);
        p.linea(42, 66, 40, 80, 3.4, '#c99a4a'); p.linea(54, 66, 56, 80, 3.4, '#c99a4a'); for (const x of [36, 40, 52, 56]) p.px(x, 80, '#e8c878', 4, 3);
        p.poli([[62, 50], [94, 62], [88, 68], [92, 74], [80, 73], [58, 66]], o); p.elip(50, 52, 21, 18, c);
        p.poli([[44, 44], [54, 6], [60, 20], [70, 2], [72, 20], [84, 8], [80, 28], [94, 24], [82, 46], [62, 60]], o); p.poli([[50, 44], [60, 22], [66, 32], [74, 24], [72, 40], [62, 52]], c); for (const [x, y] of [[58, 30], [68, 34], [62, 44]]) { p.px(x, y, v, 2, 6); p.px(x + 2, y + 3, v, 2, 5); }
        p.elip(28, 28, 14, 13, c); p.poli([[30, 16], [40, 4], [38, 18], [47, 12], [40, 26]], o); p.poli([[18, 21], [6, 25], [0, 33], [3, 41], [7, 35], [19, 37]], '#7d86a0'); p.px(6, 33, '#2a2f45', 13, 1);
        p.luz(24, 26, 10, v, .8); p.px(21, 24, v, 6, 5); p.px(22, 25, '#1a1020', 2, 3); p.poli([[16, 21], [30, 25], [30, 20], [18, 17]], o); for (const [x, y] of [[36, 50], [43, 57], [40, 45], [49, 61]]) p.poli([[x, y], [x + 7, y + 1], [x + 3, y + 7]], '#58629a'); p.px(26, 40, '#ffd36a', 14, 3); p.px(32, 43, '#7ff2ff', 4, 5);
      },
      oso() {
        const c = '#6a5a52', cl = '#8a7768'; p.rect(26, 58, 13, 24, osc(c, .2)); p.rect(62, 58, 13, 24, osc(c, .2)); p.rect(14, 60, 14, 22, c); p.rect(74, 58, 14, 24, c); for (const x of [14, 74]) for (let i = 0; i < 3; i++) p.px(x + 1 + i * 5, 80, '#f0e8d8', 2, 3); p.elip(54, 44, 37, 24, c); p.elip(48, 56, 24, 9, cl, { liso: 1 });
        p.poli([[34, 24], [46, 12], [58, 20], [70, 11], [80, 24], [88, 34], [60, 32]], '#7f8896'); p.poli([[44, 22], [54, 16], [62, 26], [50, 28]], '#a5adba'); p.elip(66, 20, 8, 4, '#4f8a3e'); p.elip(42, 23, 6, 3, '#5ea04a'); p.elip(22, 38, 20, 18, c); p.elip(13, 21, 6, 6, c); p.elip(33, 20, 6, 6, c); p.elip(13, 21, 2.6, 2.6, '#c98a70'); p.elip(33, 20, 2.6, 2.6, '#c98a70'); p.elip(11, 45, 11, 8, cl); p.elip(3, 41, 4, 3.4, '#1d1420'); p.px(3, 49, '#38181c', 14, 4); p.px(5, 49, '#fff4dc', 2, 4); p.px(12, 49, '#fff4dc', 2, 4);
        const r = enojo ? '#ff4a2e' : '#7ff2ff'; p.luz(19, 32, 14, r, .7); p.px(9, 32, r, 5, 4); p.px(24, 32, r, 6, 4); for (const [x, y] of [[50, 40], [60, 46], [70, 38], [22, 24]]) { p.luz(x + 2, y + 3, 9, r, .6); p.px(x, y, r, 2, 9); p.px(x + 2, y + 1, r, 3, 2); p.px(x + 2, y + 5, r, 3, 2); }
      }
    }[id] || (() => {}))();
  });

  // ---------- Casillas del mapa ----------
  const pino = (p, x, y, e, c) => { p.rect(x - 1.5 * e, y - 5 * e, 3 * e, 6 * e, '#6a4428', { r: 0 }); for (let i = 0; i < 3; i++) p.poli([[x - (9 - i * 2) * e, y - (4 + i * 6) * e], [x, y - (15 + i * 6) * e], [x + (9 - i * 2) * e, y - (4 + i * 6) * e]], mez(c, '#a8e08a', i * .12)); };
  const piedra = (p, x, y, r, c = '#8a93a5') => p.poli([[x - r, y], [x - r * .8, y - r * .7], [x - r * .2, y - r * 1.15], [x + r * .6, y - r * .9], [x + r, y - r * .2], [x + r * .8, y]], c);
  function pasto(p, s, c = '#5c9a4a') { p.px(0, 0, c, 48, 48); const r = AX.rng(s); for (let i = 0; i < 26; i++) p.px(r() * 46, r() * 46, r() > .5 ? cla(c, .14) : osc(c, .14), 2 + r() * 2 | 0, 1); }
  const casilla = (t, n = 0) => una('m' + t + n, 48, 48, (p) => {
    pasto(p, 31 + n * 17 + t.length, { roca: '#6f8f5a', ruina: '#5d8658', guarida: '#4a6a44', altar: '#5a9a7a' }[t]);
    ({
      bosque() { pino(p, 12 + n, 30, 1, '#2f6a44'); pino(p, 37 - n, 27, .95, '#2a6040'); pino(p, 25 + n * 2, 44, 1.2, '#357a4c'); },
      roca() { piedra(p, 15, 28, 10); piedra(p, 34, 24, 8, '#7a8396'); piedra(p, 28 + n, 43, 14, '#99a2b4'); p.px(26, 34, '#ffb36a', 3, 2); p.px(33, 38, '#ffb36a', 2, 2); },
      caza() { p.rect(17, 32, 3, 11, '#6a4a34', { r: 0 }); p.rect(31, 32, 3, 11, '#6a4a34', { r: 0 }); p.elip(26, 28, 12, 7, '#b0835a'); p.elip(12, 20, 6, 5, '#c09468'); p.linea(15, 25, 18, 27, 5, '#b0835a'); p.curva([[13, 15], [17, 9], [22, 11]], 2.6, '#efe4cc'); p.px(9, 19, '#1a1020', 2, 2); p.px(36, 24, '#fff4dc', 3, 3); },
      ruina() { p.rect(8, 14, 7, 28, '#8f97a8'); p.rect(33, 20, 7, 22, '#8f97a8'); p.rect(6, 11, 25, 6, '#a5adba'); p.rect(16, 24, 16, 18, '#2a2438'); p.luz(24, 33, 13, '#b98cff', .7); p.px(22, 29, '#d8b8ff', 2, 8); p.px(24, 30, '#d8b8ff', 3, 2); p.px(24, 34, '#d8b8ff', 3, 2); p.elip(11, 15, 4, 2, '#4f8a3e'); },
      guarida() { p.poli([[4, 44], [10, 20], [24, 9], [38, 18], [45, 44]], '#5a5148'); p.poli([[13, 44], [17, 29], [24, 24], [32, 29], [35, 44]], '#140e18'); p.px(19, 34, '#ff5a3d', 3, 2); p.px(27, 34, '#ff5a3d', 3, 2); p.linea(6, 44, 2, 30, 2.4, '#efe4cc'); p.linea(42, 44, 46, 31, 2.4, '#efe4cc'); p.elip(24, 11, 6, 3, '#4f8a3e'); },
      altar() { p.elip(24, 40, 18, 5, '#8f97a8'); for (const [x, h] of [[9, 20], [39, 20], [24, 30]]) { p.rect(x - 4, 38 - h, 8, h, '#99a2b4'); p.luz(x, 38 - h * .6, 9, '#6ff0c8', .8); p.px(x - 1, 38 - h * .75, '#c8fff0', 2, 8); p.px(x + 1, 38 - h * .6, '#c8fff0', 2, 2); } },
      claro() { for (const [x, y, c] of [[10, 14, '#ffd36a'], [33, 11, '#ff8aa0'], [20, 30, '#ffffff'], [38, 34, '#ffd36a'], [9, 38, '#b8a0ff'], [27, 20, '#ff8aa0']]) { p.px(x + 1, y + 2, '#3f7a3a', 1, 4); p.px(x, y, c, 3, 3); p.px(x + 1, y + 1, '#fff4bf', 1, 1); } },
      casa() { p.elip(24, 40, 20, 6, '#8a6a44', { liso: 1 }); p.rect(10, 22, 28, 20, '#8a5a32'); p.poli([[5, 24], [24, 6], [43, 24]], '#6a3a2a'); p.rect(20, 29, 8, 13, '#3a2416'); p.px(13, 27, '#ffd36a', 4, 4); p.px(31, 27, '#ffd36a', 4, 4); p.luz(24, 32, 22, '#ffb347', .5); }
    }[t] || (() => {}))();
  });
  // ---------- Íconos: materiales y comidas ----------
  const icono = (id) => una('i' + id, 32, 32, (p) => {
    const plato = () => p.elip(16, 25, 13, 4.5, '#d8dce8');
    ({
      salto() { p.curva([[4, 25], [6, 8], [20, 5], [26, 16]], 4, '#9ff0ff'); p.poli([[19, 14], [31, 14], [25, 25]], '#9ff0ff'); p.px(5, 28, '#ffffff', 10, 2); p.px(18, 28, '#c9d2e0', 5, 2); },
      madera() { p.linea(6, 22, 25, 14, 7, '#9a6638'); p.elip(6, 22, 4, 4.4, '#e0b27a'); p.linea(8, 13, 25, 24, 6, '#7a4e2a'); p.elip(8, 13, 3.4, 4, '#e0b27a'); }, piedra() { piedra(p, 12, 26, 9); piedra(p, 21, 27, 8, '#a5adba'); piedra(p, 17, 16, 6, '#7a8396'); },
      cuero() { p.poli([[6, 6], [12, 9], [20, 9], [26, 6], [25, 15], [28, 26], [19, 24], [13, 24], [4, 26], [7, 15]], '#b0793f'); p.px(12, 13, '#8a5a2e', 8, 1); p.px(13, 18, '#8a5a2e', 6, 1); }, runa() { p.luz(16, 16, 16, '#b98cff', .7); p.poli([[16, 3], [25, 12], [22, 27], [10, 27], [7, 12]], '#7a52d0'); p.px(15, 9, '#efe0ff', 2, 14); p.px(17, 11, '#efe0ff', 4, 2); p.px(17, 16, '#efe0ff', 4, 2); }, hierro() { p.poli([[4, 21], [9, 13], [27, 13], [29, 21], [25, 26], [7, 26]], '#aeb9cc'); p.px(10, 15, '#eef4ff', 14, 2); p.poli([[9, 13], [13, 7], [25, 7], [27, 13]], '#8b96aa'); p.px(8, 22, '#6a7488', 18, 2); }, garra() { p.luz(16, 16, 15, '#7ff2ff', .5); p.curva([[8, 27], [10, 15], [16, 7], [27, 4]], 8, '#efe4cc', { afila: 1 }); p.px(6, 23, '#6a5a52', 9, 5); p.px(12, 13, '#7ff2ff', 2, 5); }, pluma() { p.luz(16, 16, 15, '#8a7aff', .6); p.poli([[27, 3], [28, 13], [18, 24], [9, 26], [10, 16], [18, 6]], '#4a5490'); p.linea(5, 29, 25, 6, 1.6, '#ffe88a', { liso: 1 }); p.px(13, 17, '#232848', 4, 2); }, cuerno() { p.luz(16, 16, 15, '#ffd36a', .6); p.curva([[6, 25], [15, 25], [23, 18], [25, 6]], 8, '#efe4cc', { afila: 1 }); p.px(10, 22, '#ff9d4d', 2, 6); p.px(16, 19, '#ff9d4d', 2, 6); },
      carne() { p.elip(14, 14, 10, 8, '#c9683c'); p.elip(12, 12, 4, 2.6, '#f0a070', { liso: 1 }); p.linea(21, 20, 27, 26, 3.4, '#f7ecd8'); p.elip(27, 27, 3, 3, '#f7ecd8'); }, bayas() { p.linea(16, 12, 20, 4, 2, '#4f8a3e'); p.elip(22, 5, 5, 3, '#5ea04a'); for (const [x, y] of [[10, 16], [20, 15], [15, 23], [24, 23]]) { p.elip(x, y, 5, 5, '#e0405a'); p.px(x - 2, y - 3, '#ffc0cc', 2, 2); } }, seta() { p.rect(12, 16, 8, 12, '#efe8d8'); p.luz(16, 12, 14, '#5c8cff', .6); p.elip(16, 13, 12, 8, '#5c8cff'); p.px(10, 10, '#dce8ff', 3, 3); p.px(18, 8, '#dce8ff', 4, 3); p.px(22, 13, '#dce8ff', 2, 2); },
      pan() { p.elip(16, 18, 13, 9, '#d8a860'); for (const x of [9, 15, 21]) p.linea(x, 13, x + 3, 19, 2, '#a8743a'); }, raiz() { p.poli([[4, 15], [28, 15], [24, 27], [8, 27]], '#8a5a3a'); p.elip(16, 15, 12, 4, '#a878d8'); p.px(11, 13, '#ffd36a', 3, 2); p.px(18, 15, '#ffd36a', 3, 2); for (const x of [11, 19]) p.linea(x, 9, x + 2, 3, 1.6, '#c8c0d8', { liso: 1 }); },
      pescado() { p.elip(14, 17, 11, 6.4, '#e8a070'); p.poli([[23, 17], [30, 10], [30, 24]], '#d08050'); p.px(8, 15, '#1a1020', 2, 2); for (const x of [13, 17]) p.px(x, 13, '#b86a40', 1, 8); }, miel() { p.rect(7, 10, 18, 18, '#ffc23d'); p.rect(9, 5, 14, 6, '#a8713e'); p.px(10, 15, '#fff0b0', 3, 8); p.px(15, 18, '#c98a1e', 7, 4); }, luna() { plato(); p.poli([[4, 22], [16, 8], [28, 22]], '#d8a860'); p.poli([[7, 19], [16, 8], [25, 19]], '#b8c8ff'); p.px(14, 13, '#ffffff', 3, 3); },
      estofado() { p.poli([[3, 14], [29, 14], [25, 28], [7, 28]], '#4a4452'); p.elip(16, 14, 13, 4.6, '#b0522e'); p.px(9, 12, '#ffb36a', 4, 3); p.px(17, 14, '#e8d8a8', 4, 2); p.px(20, 11, '#5ea04a', 3, 2); }, trueno() { p.poli([[4, 15], [28, 15], [23, 28], [9, 28]], '#3a5a8a'); p.elip(16, 15, 12, 4, '#ffe07a'); p.luz(16, 9, 12, '#ffe07a', .7); p.poli([[17, 1], [11, 10], [15, 10], [13, 17], [21, 7], [17, 7]], '#fff4bf'); }, aurora() { p.luz(16, 17, 16, '#6ff0c8', .8); p.elip(16, 18, 10, 10, '#6ff0c8'); p.elip(19, 21, 6, 6, '#b98cff', { liso: 1 }); p.px(11, 13, '#ffffff', 3, 3); p.elip(18, 6, 5, 3, '#5ea04a'); }
    }[id] || (() => {}))();
  });
  // Solo la parte dibujada, para que los íconos llenen su espacio.
  function corta(c) {
    if (c._c) return c._c; const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data; let a = w, b = h, x = 0, y = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 200) { a = Math.min(a, i); x = Math.max(x, i); b = Math.min(b, j); y = Math.max(y, j); }
    return (c._c = lienzo(x - a + 3, y - b + 3, (p, g) => g.drawImage(c, 1 - a, 1 - b)));
  }
  const img = (c, k, alt) => { const i = document.createElement('img'); i.src = c._u || (c._u = c.toDataURL()); i.alt = alt || ''; i.className = k || ''; i.draggable = false; return i; };

  // ---------- Paisaje: cielo con aurora, montañas, bosque y refugio según sus obras ----------
  // hora: 'manana' | 'tarde' | 'noche'. Lo quieto se guarda; aurora, estrellas y fuego se animan encima.
  const CIELO = { manana: ['#6fb4e0', '#b8e0ea', '#ffe8c0'], tarde: ['#3a2a68', '#b0507a', '#ffa868'], noche: ['#070b26', '#142250', '#2c4a78'] };
  function fondo(w, h, hora, suelo) {
    return una(['f', w, h, hora, suelo].join(), w, h, (p, g) => {
      const c = CIELO[hora], r = AX.rng(77), n = 26, noche = hora === 'noche';
      for (let i = 0; i < n; i++) { const k = i / (n - 1) * 2, a = Math.min(1, Math.floor(k)); g.fillStyle = mez(c[a], c[a + 1], k - a); g.fillRect(0, Math.floor(suelo * i / n), w, Math.ceil(suelo / n) + 1); }
      if (noche) for (let i = 0; i < 60; i++) p.px(r() * w, r() * suelo * .6, r() > .7 ? '#ffffff' : '#8a9ad8', 1, 1); else p.luz(w * .78, suelo * (hora === 'tarde' ? .62 : .28), 34, hora === 'tarde' ? '#ffb070' : '#fff6c8', .3); if (noche) { p.luz(w * .8, suelo * .46, 26, '#b8c8ff', .5); p.elip(w * .8, suelo * .46, 8, 8, '#e8eeff', { liso: 1, plano: 1 }); p.px(w * .8 - 4, suelo * .46 - 3, '#c4cfee', 3, 2); p.px(w * .8 + 1, suelo * .46 + 2, '#c4cfee', 3, 2); } else p.elip(w * .78, suelo * (hora === 'tarde' ? .62 : .28), 9, 9, hora === 'tarde' ? '#ffd08a' : '#fff6c8', { liso: 1, plano: 1 });
      const m1 = noche ? '#2c4080' : hora === 'tarde' ? '#6a3a6a' : '#7a9ac0', m2 = noche ? '#223468' : hora === 'tarde' ? '#4e2c5a' : '#5a86a0', nieve = noche ? '#8aa4dc' : '#f4f8ff';
      for (const [q, base, c2, alto] of [[.12, 0, m1, .5], [.5, 0, m1, .62], [.86, 0, m1, .46], [.3, 0, m2, .34], [.7, 0, m2, .4]]) { const x = q * w, H = suelo * alto * 1.12; g.fillStyle = c2; for (let y = 0; y < H; y++) { const l = y * .85 + Math.sin(y * .7) * 2; g.fillRect(Math.round(x - l), Math.round(suelo - H + y), Math.round(l * 2), 1); if (y < H * .24) { g.fillStyle = nieve; g.fillRect(Math.round(x - l), Math.round(suelo - H + y), Math.round(l * 1.5 - (y % 3) * 2), 1); g.fillStyle = c2; } g.fillStyle = 'rgba(8,8,40,.2)'; g.fillRect(Math.round(x + Math.sin(y * .45) * 3), Math.round(suelo - H + y), Math.max(0, Math.round(l - Math.sin(y * .45) * 3)), 1); g.fillStyle = c2; } } { const q = g.createLinearGradient(0, suelo * .55, 0, suelo); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, noche ? 'rgba(120,150,220,.34)' : hora === 'tarde' ? 'rgba(255,180,140,.4)' : 'rgba(235,248,255,.5)'); g.fillStyle = q; g.fillRect(0, suelo * .55, w, suelo * .45); }
      const v = noche ? '#0e2a30' : hora === 'tarde' ? '#38304e' : '#2f6a50'; for (let x = -4; x < w + 8; x += 9) { const e = .8 + r() * .7; for (let i = 0; i < 3; i++) { g.fillStyle = mez(v, '#000008', i * .12 + r() * .08); g.beginPath(); g.moveTo(x - (8 - i * 2) * e, suelo - i * 6 * e); g.lineTo(x, suelo - (12 + i * 6) * e); g.lineTo(x + (8 - i * 2) * e, suelo - i * 6 * e); g.fill(); } }
      const t = noche ? ['#2a4a44', '#1a3036'] : hora === 'tarde' ? ['#7a6a4a', '#4a4038'] : ['#6aa84e', '#4a7a3c']; for (let y = suelo; y < h; y++) { g.fillStyle = mez(t[0], t[1], (y - suelo) / (h - suelo)); g.fillRect(0, y, w, 1); } for (let i = 0; i < w * (h - suelo) / 90; i++) p.px(r() * w, suelo + 2 + r() * (h - suelo), r() > .5 ? cla(t[0], .12) : osc(t[1], .1), 2 + r() * 3 | 0, 1);
    });
  }
  function aurora(g, w, h, t, fuerza = 1) { g.save(); g.globalCompositeOperation = 'lighter'; for (let b = 0; b < 2; b++) for (let x = 0; x < w; x += 4) { const y = h * (.2 + b * .13) + Math.sin(x * .021 + t * .32 + b * 2) * h * .07 + Math.sin(x * .053 - t * .21) * h * .03, a = (.1 + .08 * Math.sin(x * .034 + t * .7 + b)) * fuerza, l = h * (.17 + .05 * Math.sin(x * .06 + t)); g.fillStyle = b ? `rgba(150,110,255,${a * .8})` : `rgba(90,255,190,${a})`; g.fillRect(x, y - l * .6, 4, l * .6); g.fillStyle = b ? `rgba(150,110,255,${a * .4})` : `rgba(90,255,190,${a * .45})`; g.fillRect(x, y, 4, l * .5); } g.restore(); }
  // ---------- Clima: nieve, lluvia o luciérnagas, y niebla baja ----------
  function clima(g, w, h, suelo, q, t) {
    for (let i = 0; i < 3; i++) { const x = ((t * (5 + i * 3) + i * 120) % (w + 200)) - 100, y = suelo + 6 + i * 13, n = g.createRadialGradient(x, y, 0, x, y, 80); n.addColorStop(0, 'rgba(170,195,235,.16)'); n.addColorStop(1, 'rgba(170,195,235,0)'); g.fillStyle = n; g.save(); g.translate(0, y * .72); g.scale(1, .28); g.fillRect(x - 80, y - 80, 160, 160); g.restore(); }
    if (q === 'nieve') { g.fillStyle = '#eef4ff'; for (let i = 0; i < 46; i++) { const v = 16 + i % 5 * 6, y = (i * 47.3 + t * v) % h, x = (i * 71.7 + Math.sin(t * .8 + i) * 9 + t * 5) % w, s = i % 4 ? 1.4 : 2.2; g.globalAlpha = .45 + i % 3 * .2; g.fillRect(x, y, s, s); } }
    else if (q === 'lluvia') { g.fillStyle = '#a8c4f0'; for (let i = 0; i < 54; i++) { const y = (i * 53.1 + t * 330) % h, x = (i * 37.9 - y * .18 + w * 2) % w; g.globalAlpha = .2 + i % 3 * .1; g.fillRect(x, y, 1, 9); } }
    else for (let i = 0; i < 12; i++) { const x = w * ((i * .137 + .05 * Math.sin(t * .5 + i)) % 1), y = suelo - 14 + (i * 23 % 70) + Math.sin(t * .9 + i * 2) * 8; g.globalAlpha = Math.max(0, Math.sin(t * 1.7 + i * 1.9)) * .9; g.fillStyle = '#e8ff9a'; g.fillRect(x, y, 2, 2); g.globalAlpha *= .25; g.fillRect(x - 2, y - 2, 6, 6); }
    g.globalAlpha = 1;
  }
  // ---------- Trabajo: el árbol que se tala y la roca que se pica ----------
  const arbol = una('arbolG', 110, 150, (p) => { p.rect(47, 84, 16, 64, '#7a4e2c'); for (const [x, y] of [[50, 90], [56, 104], [51, 118], [58, 130]]) p.px(x, y, '#5a381e', 2, 9); p.poli([[40, 149], [47, 134], [63, 134], [71, 149]], '#6a4226'); for (let i = 0; i < 5; i++) { const a = 50 - i * 9, y = 108 - i * 19; p.poli([[55 - a, y], [55 - a * .45, y - 17], [55, y - 36], [55 + a * .45, y - 17], [55 + a, y], [55 + a * .4, y - 4], [55, y + 3], [55 - a * .4, y - 4]], mez('#1f5a3a', '#7ac06a', i * .15)); } });
  const veta = una('vetaG', 100, 84, (p) => { p.poli([[4, 82], [10, 46], [28, 20], [52, 8], [74, 20], [92, 48], [97, 82]], '#7f8898'); p.poli([[14, 80], [22, 48], [42, 28], [50, 52], [40, 80]], '#9aa4b6'); p.poli([[60, 26], [74, 24], [86, 50], [70, 58]], '#6a7384'); for (const [x, y] of [[30, 44], [56, 36], [46, 64], [74, 66], [24, 68], [66, 48]]) { p.poli([[x, y], [x + 8, y - 3], [x + 10, y + 4], [x + 3, y + 6]], '#e0a070'); p.px(x + 3, y, '#ffe0c0', 3, 1); } p.elip(52, 11, 14, 4, '#5ea04a'); });
  // q: { acc, falta 0..1 (vida que queda), golpe s desde el último, sube 0..1 (cuánto lleva levantada la herramienta), cae s, ropa, nivel }
  function trabajo(g, w, h, t, q) {
    const s = Math.round(h * .8), talar = q.acc === 'talar', bx = Math.round(w * .66), ang0 = q.golpe < .1 ? 1.25 : -1.15 * q.sube + .35, tiembla = q.golpe < .16 && !q.quieto ? Math.sin(q.golpe * 90) * 2 : 0;
    g.imageSmoothingEnabled = false; g.drawImage(fondo(w, h, 'manana', Math.round(h * .62)), 0, 0); g.fillStyle = 'rgba(0,0,10,.25)'; g.beginPath(); g.ellipse(bx, s + 3, talar ? 26 : 50, 6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(w * .32, s + 3, 17, 5, 0, 0, 7); g.fill();
    if (talar) { const k = Math.min(1, q.cae / .7); g.fillStyle = '#6a4226'; g.fillRect(bx - 8, s - 14, 16, 16); g.fillStyle = '#e0b27a'; g.fillRect(bx - 8, s - 15, 16, 3); g.save(); g.translate(bx + 7, s - 12); g.rotate(k * k * 1.5 + tiembla * .006); g.globalAlpha = q.cae > .7 ? Math.max(0, 1 - (q.cae - .7) * 3) : 1; g.drawImage(arbol, 0, 0, 110, 138, -62, -136, 110, 138); const d = (1 - q.falta) * 13; g.fillStyle = '#e0b27a'; g.beginPath(); g.moveTo(-15, -9 - d * .5); g.lineTo(-15 + d, -4); g.lineTo(-15, 1); g.fill(); g.restore(); g.globalAlpha = 1; }
    else { const k = Math.min(1, q.cae / .5); if (k < 1) { g.globalAlpha = 1 - k; g.drawImage(veta, bx - 42 + tiembla, s - 80 + k * 26, 100, 84 * (1 - k * .35)); g.globalAlpha = 1; } if (q.cae <= 0) { g.strokeStyle = '#2e3444'; g.lineWidth = 2; const n = Math.ceil((1 - q.falta) * 6); for (let i = 0; i < n; i++) { let x = bx - 26 + tiembla, y = s - 34; g.beginPath(); g.moveTo(x, y); for (let j = 1; j < 4; j++) { x += 7 + (i * 5 + j * 3) % 7; y += ((i * 7 + j * 5) % 15) - 7 + (i - 2.5) * 2.4; g.lineTo(x, y); } g.stroke(); } } else for (let i = 0; i < 6; i++) g.drawImage(icono(i % 3 ? 'piedra' : q.nivel > 1 ? 'hierro' : 'piedra'), bx - 40 + i * 13, s - 22 + (i % 2) * 8 - Math.sin(Math.min(1, q.cae * 2) * 3.14) * 22, 20, 20); }
    const px = w * .32 + (q.golpe < .12 ? 5 : 0), S = 1.35; g.save(); g.translate(px, s + Math.sin(t * 3)); g.drawImage(heroe(q.ropa), -24 * S, -58 * S, 48 * S, 60 * S); g.translate(12 * S, -20 * S); g.rotate(q.cae > 0 ? .3 : ang0); g.drawImage(cosa(talar ? 'hachuela' : 'pico', q.nivel), -24 * S, -40 * S, 48 * S, 56 * S); g.restore();
    return { x: bx - (talar ? 8 : 26), y: s - (talar ? 18 : 34) };
  }
  const choza = una('choza', 74, 60, (p) => { p.rect(9, 26, 56, 32, '#7a4e2c'); for (let y = 30; y < 57; y += 5) p.px(10, y, '#5a381e', 54, 1); p.poli([[1, 29], [37, 3], [73, 29], [66, 31], [37, 11], [8, 31]], '#4f8a3e'); p.poli([[8, 29], [37, 9], [66, 29]], '#6a4226'); p.linea(37, 6, 29, -4, 3, '#a8713e'); p.linea(37, 6, 45, -4, 3, '#a8713e'); p.rect(29, 35, 16, 23, '#33200f'); p.px(31, 37, '#ffb347', 12, 20); p.px(33, 40, '#ffe08a', 8, 17); p.rect(14, 36, 9, 8, '#ffd36a'); p.rect(51, 36, 9, 8, '#ffd36a'); p.px(18, 36, '#5a381e', 1, 8); p.px(55, 36, '#5a381e', 1, 8); });
  const estaca = (n) => una('e' + n, 26, 38, (p) => { if (n >= 3) { p.rect(1, 10, 24, 27, '#8a93a5'); for (let y = 13; y < 36; y += 6) for (let x = (y % 4) * 2 + 2; x < 24; x += 8) p.px(x, y, '#626b7e', 6, 1); p.rect(0, 5, 7, 7, '#a5adba'); p.rect(10, 5, 7, 7, '#a5adba'); p.rect(19, 5, 7, 7, '#a5adba'); } else { for (const x of [1, 9, 17]) p.poli([[x, 37], [x, 10], [x + 4, 2], [x + 8, 10], [x + 8, 37]], x === 9 ? '#9a6638' : '#865630'); p.px(0, 17, '#5a381e', 26, 3); if (n >= 2) { p.px(0, 28, '#8a93a5', 26, 3); p.px(0, 16, '#8a93a5', 26, 3); } } });
  const mesa = (n) => una('t' + n, 38, 30, (p) => { p.rect(2, 13, 34, 6, '#a8713e'); p.rect(5, 18, 5, 11, '#7a4e2a'); p.rect(28, 18, 5, 11, '#7a4e2a'); p.linea(12, 12, 20, 6, 2.6, '#8a5a32'); p.rect(18, 2, 8, 6, '#a5abba'); if (n > 1) { p.rect(27, 6, 8, 7, '#5a6478'); p.px(25, 6, '#7f8aa0', 11, 3); } if (n > 2) { p.luz(7, 8, 10, '#b98cff', .8); p.poli([[7, 2], [11, 8], [7, 13], [3, 8]], '#b98cff'); } });
  function fuego(g, x, y, n, t) {   // x, y = la base de la fogata, en píxeles de la escena
    const k = [.75, 1, 1.25, 1.5][n]; const q = g.createRadialGradient(x, y - 8, 2, x, y - 8, 70 * k); q.addColorStop(0, 'rgba(255,170,70,.55)'); q.addColorStop(1, 'rgba(255,120,40,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .85 + Math.sin(t * 9) * .1; g.fillStyle = q; g.fillRect(x - 110, y - 118, 220, 200); g.restore();
    if (n) { g.fillStyle = '#626b7e'; for (let i = -2; i < 3; i++) g.fillRect(Math.round(x + i * 6 * k - 2), y - 2, 5, 4); } g.fillStyle = '#5a381e'; g.fillRect(x - 9 * k, y - 4, 18 * k, 4); g.fillStyle = '#7a4e2a'; g.fillRect(x - 6 * k, y - 7, 12 * k, 3);
    for (const [c, a, b] of [['#ff6a1e', 7, 20], ['#ffb03d', 5, 14], ['#fff0a8', 2.6, 8]]) { g.fillStyle = c; const H = b * k; for (let i = 0; i < H; i++) { const l = a * k * (1 - i / H) * (1 + .25 * Math.sin(i * .5 + t * 9)), dx = Math.sin(t * 7 + i * .35) * i * .1; g.fillRect(Math.round(x - l + dx), Math.round(y - 5 - i), Math.max(1, Math.round(l * 2)), 1); } }
  }
  // Escena del refugio para la pantalla de preparar.
  function refugio(cv, E, hora, t) {
    const w = 180, h = 108, s = 74, g = cv.getContext('2d'); if (cv.width !== w) { cv.width = w; cv.height = h; } g.imageSmoothingEnabled = false; g.drawImage(fondo(w, h, hora, s), 0, 0); if (hora !== 'manana') aurora(g, w, h, t, hora === 'tarde' ? .7 : 1);
    if (E.obras.muro) for (const x of [0, 20, 142, 162]) g.drawImage(estaca(E.obras.muro), x, s - 18); g.drawImage(choza, 53, s - 46); if (E.obras.mesa) g.drawImage(mesa(E.obras.mesa), 22, s - 2);
    fuego(g, 124, s + 24, E.obras.fogata, t); const b = Math.sin(t * 2.4) * .8; g.drawImage(heroe(E.usa.ropa), 82, s - 28 + b); g.drawImage(cosa(E.usa.arma, E.tengo[E.usa.arma]), 92, s - 24 + b); g.drawImage(cosa(E.usa.mano, E.tengo[E.usa.mano]), 0, 0, 48, 56, 72, s - 17 + b, 36, 42);
    if (E.jefes) { g.drawImage(bicho('oso'), 0, 14, 44, 44, 80, s - 47, 18, 18); if (E.vence && E.vence.cuervo) g.drawImage(bicho('cuervo'), 0, 2, 50, 44, 62, s - 40, 16, 15); }
  }
  window.ArteNorte = { heroe, cosa, bicho, casilla, icono, img, corta, fondo, aurora, fuego, choza, estaca, mesa, refugio, clima, trabajo, lienzo, llama };
})();
