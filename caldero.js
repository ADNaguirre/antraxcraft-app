// Caldero de Antrax: deja caer cosas de Minecraft y junta dos iguales. Reglas y física en caldero_motor.js.
// Los dibujos son propios y se generan aquí. Récord y partida a medias en localStorage "antrax.caldero".
(() => {
  'use strict';
  const { el } = AX, M = window.MotorCaldero, LW = 300, X0 = 14, X1 = 286, LIN = 120;
  const COSAS = ['Semilla', 'Baya dulce', 'Bola de slime', 'Perla de ender', 'Manzana dorada', 'Crema de magma', 'Diamante', 'Calabaza', 'Ojo de ender', 'Sandía', 'Huevo de dragón'];
  const base = () => ({ mejor: 0, mayor: -1, partidas: 0, huevos: 0, curso: null });
  const leer = () => Object.assign(base(), AX.leer('caldero', null) || {}), guardar = (d) => AX.guardar('caldero', d);

  // ---------- Dibujos: cada cosa es una función (u, v de -1 a 1; x, y en píxeles) que da un color o nada ----------
  const ruido = (x, y, s) => { let h = Math.imul(x + 57, 374761393) ^ Math.imul(y + 91, 668265263) ^ Math.imul(s, 97531); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const tono = (c, luz) => { const i = luz > .5 ? 0 : luz > .12 ? 1 : luz > -.32 ? 2 : 3; return c[i]; };
  const L = (u, v) => -(u * .55 + v * .8);                     // luz desde arriba a la izquierda
  const disco = (u, v, k = 1) => u * u + v * v <= k * k;
  const caja = (u, v, x0, y0, x1, y1) => u >= x0 && u <= x1 && v >= y0 && v <= y1;
  const DIB = [
    (u, v) => disco(u * 1.08, v) && tono(['#f0e6a0', '#c9d463', '#94ac3c', '#5e7a28'], L(u, v)),
    (u, v) => { if (v < -.5 && Math.abs(u) < .62 + (v + .5) && disco(u, v)) return u < 0 ? '#6cc24a' : '#3f8a35'; return disco(u, v) && (caja(u, v, -.55, -.38, -.2, -.05) ? '#ffc2c8' : tono(['#ff7a80', '#ec3b4c', '#bd2038', '#7d1029'], L(u, v))); },
    (u, v) => { if (!disco(u, v)) return; if (disco(u, v, .58)) { if (caja(u, v, -.42, -.28, -.14, .02) || caja(u, v, .14, -.28, .42, .02)) return '#1d4a22'; if (caja(u, v, -.12, .16, .14, .32)) return '#1d4a22'; return tono(['#a6ec8c', '#7fd468', '#62b94f', '#4c9a41'], L(u, v) * 1.3); } return tono(['#d8ffc4', '#a4ec8c', '#7fd06c', '#57a34c'], L(u, v)); },
    (u, v, x, y) => { if (!disco(u, v)) return; const d = Math.hypot(u + .08, v + .08); if (d < .24) return '#eafff6'; if (d < .42) return '#7be8d0'; if (d > .55 && d < .72 && ruido(x, y, 4) > .35) return '#2fa394'; return tono(['#3fb8a6', '#1f8478', '#145f5a', '#0b3f42'], L(u, v)); },
    (u, v) => { if (v < -.56 && Math.abs(u) < .09) return '#6b4322'; if (caja(u, v, .08, -.98, .5, -.68) && u - v < 1.36) return '#5fbf45'; const w = 1 - Math.max(0, .34 - Math.abs(u)) * (v < 0 ? .75 : .28); if (!disco(u, (v - .06) / Math.max(.6, w) * .98)) return; if (caja(u, v, -.6, -.42, -.36, -.08)) return '#fffbe0'; return tono(['#fff3a0', '#ffd84a', '#eeb01f', '#b97a10'], L(u, v)); },
    (u, v, x, y) => { if (!disco(u, v)) return; const n = ruido(x >> 1, y >> 1, 9), g = Math.sin(u * 5 + v * 3) + Math.sin(v * 6 - u * 2); if (g > .95) return tono(['#fff0a0', '#ffc845', '#ff9b24', '#e0701a'], L(u, v)); if (g > .55) return '#ffb032'; return tono(['#a8623c', '#80402a', '#5c2a20', '#3a1816'], L(u, v) + (n - .5) * .5); },
    (u, v) => { const a = Math.abs(u), b = Math.abs(v); if (a > .94 || b > .94 || a + b > 1.32) return; if (caja(u, v, -.46, -.62, -.2, -.36)) return '#ffffff'; if (a < .5 && b < .5) return u + v < -.25 ? '#c9fff8' : u + v < .4 ? '#7df0e8' : '#4fd8d6'; return v < -.5 ? (u < 0 ? '#d8fffb' : '#9df6ee') : v > .5 ? (u < 0 ? '#2fb0b8' : '#1c8791') : u < 0 ? '#8cf4ec' : '#33bcc2'; },
    (u, v) => { if (v < -.8 && Math.abs(u) < .16) return u < 0 ? '#7a9a3a' : '#55702a'; if (!disco(u, v)) return; const cara = (Math.abs(Math.abs(u) - .4) < .2 && v > -.36 && v < -.02 && Math.abs(Math.abs(u) - .4) < (v + .4) * .62) || (v > .22 && v < .52 && Math.abs(u) < .58 && !(v < .34 && Math.abs(Math.abs(u) - .2) < .1)); if (cara) return v > .22 && v > .42 || v > -.12 && v < 0 ? '#ffd24a' : '#5a2408'; const s = Math.abs(Math.sin(Math.asin(Math.max(-1, Math.min(1, u / Math.sqrt(1.02 - v * v)))) * 3.5)); return s < .2 ? tono(['#d9731a', '#c25d12', '#9c460d', '#6f2f0a'], L(u, v)) : tono(['#ffb545', '#f6932a', '#dd741a', '#a94f10'], L(u, v)); },
    (u, v, x, y) => { if (!disco(u, v)) return; if (Math.abs(u) < .17 && Math.abs(v) < .56 - Math.abs(u)) return '#08241c'; const d = Math.hypot(u, v * 1.15); if (d < .58) return tono(['#e4ff9a', '#a9ea5c', '#6cc447', '#3f963c'], L(u, v) * 1.5); if (d < .7) return '#0d4a3c'; return ruido(x >> 1, y >> 1, 3) > .82 ? '#5fd8a0' : tono(['#52b894', '#2f8a70', '#1d6455', '#113f3a'], L(u, v)); },
    (u, v) => { if (!disco(u, v)) return; const q = u / Math.sqrt(1.03 - v * v), z = Math.sin(v * 17) * .05, s = Math.abs(((q + z + 1.02) * 3.5) % 1 - .5); if (caja(u, v, -.09, -1, .09, -.9)) return '#8a6a32'; return s < .19 ? tono(['#4f8f34', '#356f28', '#25531f', '#173816'], L(u, v)) : tono(['#c4ea6c', '#93cc48', '#6aa838', '#477a28'], L(u, v)); },
    (u, v) => { const w = v < 0 ? .72 + .28 * (1 - v * v) : 1; if (!disco(u / w, v)) return; const n = ruido(Math.floor((u + 1) * 7), Math.floor((v + 1) * 7), 21), n2 = ruido(Math.floor((u + 1) * 13), Math.floor((v + 1) * 13), 5); if (n > .84) return n2 > .45 ? '#e58bff' : '#a94fe0'; return tono(['#80589f', '#573680', '#3a2258', '#25143a'], L(u, v) + (n2 - .5) * .3); }
  ];
  const COL = ['#c9d463', '#ec3b4c', '#7fd468', '#2fa394', '#ffd84a', '#ff9b24', '#7df0e8', '#f6932a', '#a9ea5c', '#93cc48', '#c66bff'];
  // Al dejar la app, el celular puede vaciar los lienzos guardados. Por eso se guardan en memoria normal y se vuelven a hacer si aparecen en blanco.
  let hechos = {};
  const enMemoria = (c) => c.getContext('2d', { willReadFrequently: true });
  const blanco = (c) => { try { return !c.width || enMemoria(c).getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3] === 0; } catch { return true; } };
  const revisar = () => { for (const k in hechos) if (blanco(hechos[k])) delete hechos[k]; };
  // Pinta la cosa n con radio r. El píxel mide 2 unidades del juego, igual para todas, como en un mismo dibujo.
  function sprite(n, r) {
    const k = n + '|' + Math.round(r); if (hechos[k]) return hechos[k];
    const N = Math.max(9, Math.round(r)) | 1, c = document.createElement('canvas'), e = 8; c.width = c.height = (N + 2) * e; const g = enMemoria(c), m = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) m[y * N + x] = DIB[n]((x + .5) / N * 2 - 1, (y + .5) / N * 2 - 1, x, y) || null;
    const hay = (x, y) => x >= 0 && y >= 0 && x < N && y < N && m[y * N + x];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (hay(x, y)) { const b = !hay(x - 1, y) || !hay(x + 1, y) || !hay(x, y - 1) || !hay(x, y + 1); g.fillStyle = m[y * N + x]; g.fillRect((x + 1) * e, (y + 1) * e, e, e); if (b && N > 11) { g.fillStyle = 'rgba(16,6,22,.5)'; g.fillRect((x + 1) * e, (y + 1) * e, e, e); } }
    c._k = (N + 2) / N; return (hechos[k] = c);
  }
  const foto = (n, r = 24) => { const s = sprite(n, r), c = el('canvas', 'cal-foto'); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); return c; };

  function crear(cuerpo, marco) {
    const LH = Math.min(680, AX.alturaLogica(cuerpo, LW)), Y1 = LH - 40;
    const Son = window.Atrapagemas ? window.Atrapagemas.Son : null, sfx = (...a) => { if (Son && !Son.mudo()) { Son.abrir(); Son.tono(...a); } };
    const cv = el('canvas', 'atrapa-cv'), E = Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio || 1))); cv.width = LW * E; cv.height = LH * E; const g = cv.getContext('2d'); g.scale(E, E);
    const cj = el('div', 'atrapa caldero'); cj.append(cv); cuerpo.append(cj); AX.ajustarCaja(cj, cv, cuerpo, LW, LH);
    const velo = el('div', 'atrapa-velo ag-velo'); cj.append(velo);
    const bSon = el('button', 'ag-mini cd-son', Son && Son.mudo() ? '♪̸' : '♪'); bSon.type = 'button'; bSon.setAttribute('aria-label', 'Sonido'); bSon.hidden = true; cj.append(bSon);
    const boton = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; b.addEventListener('click', f); return b; };
    let vivo = true, raf = 0, ult = 0, J = null, datos = leer(), chis = [], tex = [], sac = 0, dedo = false, marcado = 0, golpeT = 0, repaso = 0;

    // fondo fijo: cueva, brasas y caldero de hierro
    let fondo;
    const hacerFondo = () => {
      fondo = document.createElement('canvas'); fondo.width = LW / 2; fondo.height = Math.ceil(LH / 2);
      const f = enMemoria(fondo), H = fondo.height, W = fondo.width, r = (x, y, w, h, c) => { f.fillStyle = c; f.fillRect(x, y, w, h); };
      const P = ['#1c1830', '#211c38', '#262040', '#2c2549']; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) r(x, y, 2, 2, P[Math.min(3, Math.floor(ruido(x >> 3, y >> 3, 2) * 2 + ruido(x, y, 5) * 2))]);
      for (let k = 0; k < 5; k++) { const x = 50 + ruido(k, 1, 7) * 42 | 0, y = 6 + ruido(k, 2, 7) * 34 | 0, c = ['#46d6e0', '#ffcf4a', '#4be08a'][k % 3]; r(x, y, 3, 2, c); r(x + 2, y + 2, 3, 2, c); }
      const a = X0 / 2, b = X1 / 2, l = LIN / 2 - 4, s = Y1 / 2; r(a, l, b - a, s - l, 'rgba(8,5,16,.74)');
      const M1 = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) r(x + i, y + j, 1, 1, ['#4a4e5e', '#434756', '#3b3f4d'][Math.floor(ruido(x + i >> 1, y + j >> 1, 8) * 3)]); };
      M1(a - 5, l, 5, s - l + 6); M1(b, l, 5, s - l + 6); M1(a - 5, s, b - a + 10, 6); r(a - 7, l - 4, 9, 5, '#6a7084'); r(b - 2, l - 4, 9, 5, '#6a7084'); r(a - 7, l - 4, 9, 1, '#99a0b6'); r(b - 2, l - 4, 9, 1, '#99a0b6'); r(a - 1, l + 1, 1, s - l, '#20222c'); r(b, l + 1, 1, s - l, '#20222c'); r(a, s, b - a, 1, '#6a7084');
    };
    hacerFondo(); hechos = {};
    const alVolver = () => { ult = 0; if (document.hidden) { salvar(); return; } revisar(); hacerFondo(); };
    document.addEventListener('visibilitychange', alVolver); window.addEventListener('pageshow', alVolver);

    const pon = (n, x, y, r, a = 0) => {
      g.save(); g.translate(x, y); g.fillStyle = COL[n]; g.beginPath(); g.arc(0, 0, r * .6, 0, 6.3); g.fill();   // debajo va un círculo: una pieza nunca queda invisible
      try { const s = sprite(n, J ? J.R[n] : M.RADIO[n]), t = r * 2 * s._k; g.rotate(a || 0); g.drawImage(s, -t / 2, -t / 2, t, t); } catch { hechos = {}; } g.restore();
    };
    function letrero(t, x, y, tam, c, al = 'center') { g.font = `700 ${tam}px Figtree, sans-serif`; g.textAlign = al; g.lineWidth = 3.5; g.strokeStyle = 'rgba(10,4,20,.85)'; g.lineJoin = 'round'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); }
    function dibujar() {
      g.setTransform(E, 0, 0, E, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.save(); if (sac > 0) g.translate((Math.random() - .5) * sac * 9, (Math.random() - .5) * sac * 9); g.drawImage(fondo, 0, 0, LW, fondo.height * 2); g.imageSmoothingEnabled = true;
      if (J) {
        const alto = J.arriba > .25, late = alto && Math.floor(J.t * 6) % 2;
        g.strokeStyle = alto ? (late ? '#ff5a5a' : '#ffb0a0') : 'rgba(255,255,255,.34)'; g.lineWidth = alto ? 2.5 : 1.5; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(X0, LIN); g.lineTo(X1, LIN); g.stroke(); g.setLineDash([]);
        if (!J.fin) {
          const r = J.R[J.toca], y = LIN - r - 12; g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2; g.setLineDash([3, 7]); g.beginPath(); g.moveTo(J.x, y + r); g.lineTo(J.x, Y1); g.stroke(); g.setLineDash([]);
          const k = 1 - J.espera / M.ESPERA; if (k > .35) pon(J.toca, J.x, y, r * Math.min(1, (k - .35) / .4));
        }
        for (const p of J.P) pon(p.n, p.x, p.y, p.r, p.a);
        letrero(String(J.puntos), 14, 32, 28, '#ffffff', 'left'); letrero(`Récord ${Math.max(datos.mejor, J.puntos)}`, 15, 47, 12.5, '#ffd98a', 'left');
        letrero('Sigue', LW - 80, 25, 13, '#ffd98a', 'right'); pon(J.sigue, LW - 60, 21, Math.min(15, J.R[J.sigue] * .62));
        if (alto) letrero(`¡Muy lleno! ${Math.max(0, M.LIMITE - J.arriba).toFixed(1)}`, LW / 2, LIN + 22, 15, '#ff9a8a');
        const paso = (LW - 24) / 11; for (let n = 0; n < 11; n++) { const s = sprite(n, 14), x = 12 + paso * (n + .5); g.globalAlpha = n <= Math.max(J.mayor, 4) ? 1 : .3; g.drawImage(s, x - 10, LH - 25, 20, 20); } g.globalAlpha = 1;
      }
      for (const c of chis) { g.globalAlpha = Math.min(1, c.v * 2.4); g.fillStyle = c.c; g.fillRect(c.x - 2, c.y - 2, 4, 4); } g.globalAlpha = 1;
      for (const t of tex) { g.globalAlpha = Math.min(1, t.v * 2); letrero(t.t, t.x, t.y, t.s, t.c); } g.globalAlpha = 1; g.restore();
    }
    function sucesos() {
      for (const e of J.sacar()) {
        if (e.e === 'junta') {
          const q = Math.min(10, e.n + 1); if (!AX.reducido()) for (let i = 0; i < 8 + e.n * 2; i++) { const a = Math.random() * 6.28, v = 40 + Math.random() * (70 + e.n * 14); chis.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, v: .5 + Math.random() * .2, c: i % 3 ? COL[q] : '#ffffff' }); }
          tex.push({ t: '+' + e.pts, x: e.x, y: e.y, v: .9, s: 14 + e.n, c: '#ffffff' }); if (e.cadena > 2) tex.push({ t: `¡Cadena de ${e.cadena}!`, x: LW / 2, y: LIN + 46, v: 1.1, s: 19, c: '#ffd36a' });
          const f = 300 * Math.pow(1.09, e.n + Math.min(8, e.cadena)); sfx(f, .12, 'triangle', .07, f * 1.5); if (e.n > 5) { sac = Math.min(.5, e.n * .04); sfx(110, .22, 'sine', .08, 60); } AX.vibrar(8 + e.n * 3);
          if (e.n >= 9) { tex.push({ t: e.n === 9 ? '¡Huevo de dragón!' : '¡Dos huevos! +132', x: LW / 2, y: LIN + 78, v: 2, s: 23, c: '#f0b8ff' }); if (Son) Son.victoria(); if (e.n === 9) { datos.huevos++; guardar(datos); } }
        } else if (e.e === 'cae') sfx(240, .07, 'sine', .05, 170); else if (e.e === 'golpe') { if (J.t - golpeT > .05) { golpeT = J.t; sfx(150 - e.n * 8, .05, 'sine', .035, 80); } } else if (e.e === 'fin') terminar();
      }
      if (J && !J.fin && marcado !== J.puntos) { marcado = J.puntos; marco.info(`${J.puntos} puntos`); }
    }
    function bucle(t) {
      if (!vivo) return; raf = requestAnimationFrame(bucle); const dt = Math.min(.034, ult ? (t - ult) / 1000 : .016); ult = t; if (document.hidden) return;
      if (J && velo.hidden) { if (!J.fin) { J.paso(dt); sucesos(); } }
      sac = Math.max(0, sac - dt); for (const c of chis) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 260 * dt; c.v -= dt; } chis = chis.filter((c) => c.v > 0); for (const x of tex) { x.y -= 26 * dt; x.v -= dt; } tex = tex.filter((x) => x.v > 0); if ((repaso += dt) > 1) { repaso = 0; revisar(); if (blanco(fondo)) hacerFondo(); } dibujar();
    }
    function salvar() { if (J && !J.fin && J.P.length) datos.curso = J.copia(); guardar(datos); }
    function empezar(c) { J = M.crear({ x0: X0, x1: X1, suelo: Y1, linea: LIN }); if (c) J.volver(c); else { datos.curso = null; guardar(datos); } chis = []; tex = []; marcado = -1; velo.hidden = true; bSon.hidden = false; if (Son) Son.abrir(); }
    function terminar() {
      const p = J.puntos, nuevo = p > datos.mejor; datos.partidas++; datos.curso = null; if (nuevo) datos.mejor = p; if (J.mayor > datos.mayor) datos.mayor = J.mayor; guardar(datos); if (Son) Son.fin(); AX.vibrar(60); sac = .5; if (window.Trofeos) setTimeout(() => Trofeos.revisar(), 0);
      setTimeout(() => {
        if (!vivo) return; velo.replaceChildren(); const m = el('div', 'ag-menu ag-fin cal-fin'), i = el('div', 'cal-gran'); i.append(foto(J.mayor, 46)); bSon.hidden = true;
        m.append(el('h3', '', nuevo ? '¡Nuevo récord!' : 'Se llenó el caldero'), i, el('div', 'ag-puntos', String(p)), el('p', 'ag-sub', `Lo más grande: ${COSAS[J.mayor]}. Tu récord: ${datos.mejor} puntos.`), boton('Jugar otra vez', 'btn-madera', () => empezar()), boton('Menú', 'btn-vidrio', menu)); velo.append(m); velo.hidden = false; if (nuevo) { const r = cv.getBoundingClientRect(); AX.confeti(r.left + r.width / 2, r.top + 90); }
      }, 900);
    }
    function menu() {
      J = null; datos = leer(); marco.info(''); bSon.hidden = true; velo.replaceChildren(); velo.hidden = false; const m = el('div', 'ag-menu'), tira = el('div', 'cal-tira'), c = datos.curso && datos.curso.v === 1 ? datos.curso : null;
      COSAS.forEach((n, i) => { const f = el('figure'); f.append(foto(i, 16 + i * 2), el('figcaption', '', n)); tira.append(f); });
      m.append(el('h3', '', 'Caldero de Antrax'), el('p', 'ag-sub', 'Mueve el dedo para apuntar y suéltalo para dejar caer. Dos cosas iguales se juntan en la siguiente. Pierdes si algo se queda encima de la línea.'));
      if (c) m.append(boton(`Seguir con ${c.puntos} puntos`, 'btn-madera', () => empezar(c)), boton('Empezar de nuevo', 'btn-vidrio', () => empezar())); else m.append(boton('Jugar', 'btn-madera', () => empezar()));
      m.append(tira, el('p', 'ag-tot', datos.mejor ? `Récord: ${datos.mejor} puntos. Lo más grande: ${COSAS[datos.mayor] || COSAS[0]}.` : '¿Llegarás al huevo de dragón?')); velo.append(m);
    }

    const apunta = (e) => { const r = cv.getBoundingClientRect(); if (J && !J.fin) J.apuntar((e.clientX - r.left) * LW / r.width); };
    cv.addEventListener('pointerdown', (e) => { dedo = true; try { cv.setPointerCapture(e.pointerId); } catch { /* sin captura */ } apunta(e); });
    cv.addEventListener('pointermove', (e) => { if (dedo || e.pointerType === 'mouse') apunta(e); });
    cv.addEventListener('pointerup', (e) => { if (!dedo) return; dedo = false; apunta(e); if (J && J.soltar()) salvar(); });
    cv.addEventListener('pointercancel', () => { dedo = false; });
    const tecla = (e) => { if (!J || J.fin || !velo.hidden) return; if (e.key === 'ArrowLeft') J.apuntar(J.x - 12); else if (e.key === 'ArrowRight') J.apuntar(J.x + 12); else if (e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); if (J.soltar()) salvar(); } };
    window.addEventListener('keydown', tecla);
    bSon.addEventListener('click', () => { if (Son) bSon.textContent = Son.alternar() ? '♪̸' : '♪'; });
    menu(); raf = requestAnimationFrame(bucle);
    return { destruir() { vivo = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', tecla); document.removeEventListener('visibilitychange', alVolver); window.removeEventListener('pageshow', alVolver); salvar(); }, _J: () => J, _empezar: empezar, _menu: menu };
  }
  window.CalderoAntrax = { crear, sprite, COSAS, resumen: () => { const d = leer(); return { puntosCaldero: d.mejor, huevosCaldero: d.huevos, mayorCaldero: Math.max(d.mayor, d.huevos ? 10 : -1) + 1 }; }, mejor: () => { const d = leer(); return d.mejor ? `Récord: ${d.mejor} puntos` : 'Sin jugar'; } };
})();
