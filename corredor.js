// Carrera de Antrax: corredor sin fin en 3 carriles. Desliza o toca los lados para cambiar de carril, toca arriba para saltar.
// Progreso en localStorage "antrax.corredor2".
(() => {
  'use strict';
  const { el } = AX;
  const LW = 300, CARR = 3, ANCHO = 84, X0 = (LW - ANCHO * CARR) / 2;
  const base = () => ({ mejor: 0, monedas: 0, partidas: 0, mejorMonedas: 0 });
  const leer = () => Object.assign(base(), AX.leer('corredor2', null) || {});
  const guardar = (d) => AX.guardar('corredor2', d);
  function resumen() { const d = leer(); return { metrosCorredor: d.mejor, monedasCorredor: d.monedas }; }

  function crear(cuerpo, marco) {
    const LH = Math.max(470, Math.min(760, AX.alturaLogica ? AX.alturaLogica(cuerpo, LW) : 470));
    const YJ = LH - 120;                                   // línea del jugador
    const Son = window.Atrapagemas ? window.Atrapagemas.Son : null;
    const sfx = (f, d, t, v, f2) => { if (Son && Son.tono && !Son.mudo()) { Son.abrir(); Son.tono(f, d, t, v, f2); } };
    const cv = el('canvas', 'atrapa-cv'); cv.width = LW * 2; cv.height = LH * 2;
    const g = cv.getContext('2d'); g.scale(2, 2);
    const caja = el('div', 'atrapa'); caja.append(cv); cuerpo.append(caja);
    if (AX.ajustarCaja) AX.ajustarCaja(caja, cv, cuerpo, LW, LH);
    const velo = el('div', 'atrapa-velo ag-velo'); caja.append(velo);
    const bSon = el('button', 'ag-mini cd-son', Son && Son.mudo() ? '♪̸' : '♪'); bSon.type = 'button'; bSon.hidden = true; caja.append(bSon);
    const DU = window.AX_DUELO && window.AX_DUELO.juego === 'corredor' ? window.AX_DUELO : null;   // modo duelo: misma semilla para los dos, una sola carrera
    if (DU) window.AX_DUELO = null;
    const rr = AX.rng(DU ? DU.semilla : Date.now() | 1);

    let vivo = true, raf = 0, ultimo = 0, G = null, datos = leer();
    const limpiarVelo = () => { velo.replaceChildren(); velo.hidden = false; };
    const boton = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; b.addEventListener('click', f); return b; };
    const xc = (c) => X0 + ANCHO * c + ANCHO / 2;

    function empezar() {
      G = { carril: 1, xv: xc(1), salto: 0, sy: 0, agacha: 0, dist: 0, vel: 150, monedas: 0, obj: [], prox: 260, t: 0, fin: false, parts: [], imán: 0, escudo: 0, sacudida: 0, pasos: 0, arbol: 0 };
      velo.hidden = true; bSon.hidden = false; marco.info('0 m'); sfx(440, 0.1, 'triangle', 0.05, 700);
    }
    // Obstáculos: roca/cactus (saltar o esquivar), barrera alta (agacharse no existe: se salta o se cambia de carril), moneda, imán y escudo
    function generar(y) {
      const patron = Math.floor(rr() * 6), libre = Math.floor(rr() * CARR);
      if (patron <= 2) { for (let c = 0; c < CARR; c++) if (c !== libre) G.obj.push({ tipo: rr() < 0.5 ? 'roca' : 'tronco', c, y }); for (let k = 0; k < 4; k++) G.obj.push({ tipo: 'moneda', c: libre, y: y - 40 - k * 34 }); }
      else if (patron === 3) { G.obj.push({ tipo: 'valla', c: libre, y }); for (let k = 0; k < 3; k++) G.obj.push({ tipo: 'moneda', c: libre, y: y - 30 - k * 30, alta: true }); }
      else if (patron === 4) { const c = Math.floor(rr() * CARR); for (let k = 0; k < 6; k++) G.obj.push({ tipo: 'moneda', c, y: y - k * 32 }); }
      else { G.obj.push({ tipo: 'roca', c: libre, y }); G.obj.push({ tipo: 'roca', c: (libre + 1) % CARR, y: y - 90 }); for (let k = 0; k < 3; k++) G.obj.push({ tipo: 'moneda', c: (libre + 2) % CARR, y: y - k * 34 }); }
      const r = rr(); if (r < 0.06) G.obj.push({ tipo: 'iman', c: Math.floor(rr() * CARR), y: y - 150 }); else if (r < 0.1) G.obj.push({ tipo: 'escudo', c: Math.floor(rr() * CARR), y: y - 150 });
    }
    function cambiar(d) { if (!G || G.fin) return; const n = Math.max(0, Math.min(CARR - 1, G.carril + d)); if (n !== G.carril) { G.carril = n; sfx(520, 0.05, 'square', 0.03, 640); } }
    function saltar() { if (!G || G.fin || G.salto > 0) return; G.salto = 0.62; sfx(330, 0.14, 'triangle', 0.05, 700); }
    function chocar() {
      if (G.escudo > 0) { G.escudo = 0; G.sacudida = 0.25; sfx(200, 0.15, 'sawtooth', 0.05, 120); return false; }
      return true;
    }
    function paso(dt) {
      if (!G || G.fin) return;
      G.t += dt; G.vel = Math.min(420, 150 + G.dist * 0.06); G.dist += G.vel * dt / 18; // ~18 px por metro
      G.xv += (xc(G.carril) - G.xv) * Math.min(1, dt * 16);
      if (G.salto > 0) { G.salto -= dt; G.sy = Math.sin(Math.max(0, G.salto) / 0.62 * Math.PI) * 46; if (G.salto <= 0) { G.salto = 0; G.sy = 0; } }
      G.imán = Math.max(0, G.imán - dt); G.escudo = Math.max(0, G.escudo - dt * 0); G.sacudida = Math.max(0, G.sacudida - dt);
      G.pasos += G.vel * dt * 0.06; G.arbol = (G.arbol + G.vel * dt) % 120;
      G.prox -= G.vel * dt; if (G.prox <= 0) { generar(-30); G.prox = Math.max(190, 330 - G.dist * 0.08) + rr() * 80; }
      for (const o of G.obj) o.y += G.vel * dt;
      for (const o of G.obj) {
        if (o.tomado) continue;
        const px = G.xv, ox = xc(o.c), dy = o.y - YJ;
        if (o.tipo === 'moneda') {
          const atrae = G.imán > 0 && Math.abs(dy) < 130 && Math.abs(ox - px) < 150;
          if (atrae) { o.c2 = true; o.x = (o.x ?? ox) + (px - (o.x ?? ox)) * Math.min(1, dt * 9); o.y += (YJ - o.y) * Math.min(1, dt * 6); }
          const x = o.x ?? ox;
          if (Math.abs(x - px) < 20 && Math.abs(o.y - YJ) < 24) { o.tomado = true; G.monedas++; datos.monedas++; sfx(900 + Math.min(G.monedas, 20) * 15, 0.06, 'triangle', 0.04); for (let i = 0; i < 5; i++) G.parts.push({ x, y: o.y, vx: (rr() - 0.5) * 80, vy: -rr() * 70, v: 0.4, c: '#ffd36a' }); }
        } else if (o.tipo === 'iman' || o.tipo === 'escudo') {
          if (Math.abs(ox - px) < 22 && Math.abs(dy) < 24) { o.tomado = true; if (o.tipo === 'iman') G.imán = 8; else G.escudo = 1; sfx(660, 0.14, 'triangle', 0.06, 1100); }
        } else if (Math.abs(ox - px) < 24 && Math.abs(dy) < 16) {
          if (G.sy > (o.tipo === 'roca' ? 18 : o.tipo === 'valla' ? 22 : 26)) continue; // saltado
          o.tomado = true; if (chocar()) { terminar(); return; }
        }
      }
      G.obj = G.obj.filter((o) => !o.tomado && o.y < LH + 40);
      for (const p of G.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.v -= dt; } G.parts = G.parts.filter((p) => p.v > 0);
      marco.info(`${Math.floor(G.dist)} m`);
      const m = Math.floor(G.dist);
      if (m > datos.mejor) { datos.mejor = m; datos._sucio = true; }
      if (G.t - (G.ultGuardado || 0) > 3) { G.ultGuardado = G.t; const { _sucio, ...d } = datos; guardar(d); window.dispatchEvent(new Event('trofeos-cambio')); }
    }
    function terminar() {
      G.fin = true; const m = Math.floor(G.dist); datos.partidas++; if (m > datos.mejor) datos.mejor = m; if (G.monedas > datos.mejorMonedas) datos.mejorMonedas = G.monedas;
      const { _sucio, ...d } = datos; guardar(d); window.dispatchEvent(new Event('trofeos-cambio'));
      sfx(200, 0.4, 'sawtooth', 0.07, 50); G.sacudida = 0.4; bSon.hidden = true;
      setTimeout(() => {
        if (!vivo) return;
        limpiarVelo(); marco.info(`${m} m`);
        if (DU) { const c2 = el('div', 'ag-menu ag-fin'); c2.append(el('h3', '', 'Duelo enviado'), el('div', 'ag-puntos', `${m} m`), el('p', 'ag-sub', 'Tu resultado quedó guardado. Mira quién ganó en Comunidad › Duelos.'), boton('Listo', 'btn-madera', () => history.back())); velo.append(c2); DU.fin(Math.min(m, 20000)); return; }
        const caj = el('div', 'ag-menu ag-fin');
        const nuevo = m >= datos.mejor && m > 0;
        caj.append(el('h3', '', nuevo ? '¡Nueva marca!' : 'Te alcanzaron'), el('div', 'ag-puntos', `${m} m`), el('p', 'ag-sub', `Monedas esta carrera: ${G.monedas} · Mejor marca: ${datos.mejor} m`));
        caj.append(boton('Correr otra vez', 'btn-madera', empezar), boton('Menú', 'btn-vidrio', menu)); velo.append(caj);
      }, 650);
    }
    function menu() {
      G = null; limpiarVelo(); marco.info(''); datos = leer(); bSon.hidden = true;
      const caj = el('div', 'ag-menu');
      caj.append(el('h3', '', 'Carrera de Antrax'), el('p', 'ag-sub', 'Corre sin parar por el camino. Desliza a los lados para cambiar de carril y toca la parte de arriba para saltar.'));
      const ul = el('ul', 'ag-ayuda'); ul.append(el('li', '', 'Junta monedas para sumar al marcador de trofeos.'), el('li', '', 'El imán atrae monedas durante 8 segundos.'), el('li', '', 'El escudo te salva de un golpe.'), el('li', '', 'Pulsa las flechas del teclado o la barra espaciadora si juegas en la computadora.'));
      caj.append(ul, boton('¡A correr!', 'btn-madera', empezar));
      const r = resumen(); caj.append(el('p', 'ag-tot', r.metrosCorredor ? `Mejor: ${r.metrosCorredor} m · ${r.monedasCorredor} monedas en total` : 'Todavía sin carreras'));
      velo.append(caj);
    }

    // ---------- Dibujo: carrera vista desde atrás, en perspectiva. La lógica sigue siendo plana (x, y) y aquí se proyecta. ----------
    const HZ = Math.round(LH * 0.27), FOCO = 165, CX = LW / 2;
    const esc = (y) => FOCO / Math.max(26, FOCO + (YJ - y));               // 1 en la línea del jugador, chico a lo lejos
    const proy = (x, y) => { const s = esc(y), piv = G ? CX + (G.xv - CX) * 0.35 : CX; return [CX + (x - piv) * s, HZ + (YJ - HZ) * s, s]; };
    const BIOMAS = [
      { cielo: ['#2b2a63', '#c65f73', '#ffc079'], sol: '#ffe3a1', monte: '#5b3b69', monte2: '#3c2a52', a: '#4f9a49', b: '#438a41', cam: '#c39a68', cam2: '#b58c5b', borde: '#7b5836', copa: ['#2d6b34', '#3f8a42'], tronco: '#5a3a22', bruma: 'rgba(255,170,110,' },
      { cielo: ['#27103a', '#8e3240', '#ff9a4a'], sol: '#ffd08a', monte: '#6b2c33', monte2: '#451c2c', a: '#a8652f', b: '#985826', cam: '#8d6a52', cam2: '#815f49', borde: '#54382b', copa: ['#b8541f', '#e08a2c'], tronco: '#472b1c', bruma: 'rgba(255,120,70,' },
      { cielo: ['#0d1b40', '#3b6da3', '#cfe9f7'], sol: '#ffffff', monte: '#6f93b8', monte2: '#4c6d94', a: '#e6f1f7', b: '#d5e5ef', cam: '#a9b7c6', cam2: '#9cabbc', borde: '#6d7f94', copa: ['#d7e8f0', '#ffffff'], tronco: '#4a3a34', bruma: 'rgba(214,236,250,' }
    ];
    const cielos = BIOMAS.map((b, n) => {                                    // el fondo se dibuja una sola vez
      const c = document.createElement('canvas'); c.width = LW + 80; c.height = HZ + 8; const k = c.getContext('2d'), r = AX.rng(77 + n);
      const gr = k.createLinearGradient(0, 0, 0, HZ); b.cielo.forEach((x, i) => gr.addColorStop([0, 0.62, 1][i], x)); k.fillStyle = gr; k.fillRect(0, 0, c.width, c.height);
      if (n) { k.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 34; i++) k.fillRect(Math.floor(r() * c.width), Math.floor(r() * HZ * 0.45), 1, 1); }
      const sx = c.width * 0.66, sy = HZ * 0.66, h = k.createRadialGradient(sx, sy, 4, sx, sy, 74); h.addColorStop(0, b.sol); h.addColorStop(0.2, b.bruma + '.55)'); h.addColorStop(1, b.bruma + '0)'); k.fillStyle = h; k.fillRect(0, 0, c.width, c.height);
      k.fillStyle = b.sol; k.fillRect(sx - 11, sy - 11, 22, 22);
      k.fillStyle = 'rgba(255,255,255,.22)'; for (let i = 0; i < 6; i++) { const x = r() * c.width, y = HZ * (0.12 + r() * 0.42), w = 26 + r() * 40; k.fillRect(x, y, w, 5); k.fillRect(x + 8, y - 4, w * 0.5, 4); }
      for (const [col, alto, paso2] of [[b.monte, 52, 11], [b.monte2, 28, 8]]) { k.fillStyle = col; let a = alto * 0.6; for (let x = 0; x < c.width; x += paso2) { a = Math.max(8, Math.min(alto, a + (r() - 0.5) * alto * 0.5)); k.fillRect(x, HZ - a, paso2, a + 8); } }
      return c;
    });
    function cubo(x, y, s, w, h, frente, arriba, lado) {                       // bloque apoyado en el suelo, con cara superior
      const W = w * s, H = h * s, P = Math.min(9, W * 0.22);
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x - W / 2 - 2 * s, y - 2 * s, W + 6 * s, 6 * s);
      g.fillStyle = frente; g.fillRect(x - W / 2, y - H, W, H);
      g.fillStyle = arriba; g.beginPath(); g.moveTo(x - W / 2, y - H); g.lineTo(x - W / 2 + P, y - H - P); g.lineTo(x + W / 2 - P, y - H - P); g.lineTo(x + W / 2, y - H); g.closePath(); g.fill();
      g.fillStyle = lado || 'rgba(0,0,0,.18)'; g.fillRect(x + W / 2 - W * 0.16, y - H, W * 0.16, H);
      return [W, H];
    }
    function arbol(x, y, s, b, k) {
      const t = (k % 3) * 5; g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x, y, 26 * s, 6 * s, 0, 0, 7); g.fill();
      g.fillStyle = b.tronco; g.fillRect(x - 5 * s, y - 40 * s, 10 * s, 40 * s);
      g.fillStyle = b.copa[0]; g.fillRect(x - 27 * s, y - (74 + t) * s, 54 * s, 38 * s); g.fillRect(x - 17 * s, y - (94 + t) * s, 34 * s, 22 * s);
      g.fillStyle = b.copa[1]; g.fillRect(x - 27 * s, y - (74 + t) * s, 54 * s, 7 * s); g.fillRect(x - 17 * s, y - (94 + t) * s, 34 * s, 7 * s); g.fillRect(x - 14 * s, y - 56 * s, 9 * s, 7 * s); g.fillRect(x + 8 * s, y - 50 * s, 9 * s, 7 * s);
    }
    function farol(x, y, s) {
      g.fillStyle = '#3a2a20'; g.fillRect(x - 2.5 * s, y - 46 * s, 5 * s, 46 * s);
      const h = g.createRadialGradient(x, y - 52 * s, 0, x, y - 52 * s, 34 * s); h.addColorStop(0, 'rgba(255,205,110,.6)'); h.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = h; g.fillRect(x - 34 * s, y - 86 * s, 68 * s, 68 * s);
      g.fillStyle = '#2a1e18'; g.fillRect(x - 7 * s, y - 61 * s, 14 * s, 17 * s); g.fillStyle = '#ffdf8c'; g.fillRect(x - 5 * s, y - 58 * s, 10 * s, 11 * s);
    }
    function objeto(o) {
      const [x, y, s] = proy(o.x ?? xc(o.c), o.y); if (s > 2.6) return;
      g.globalAlpha = Math.max(0, Math.min(1, (o.y + 34) / 46));              // aparece suavemente a lo lejos
      if (o.tipo === 'roca') { const [W, H] = cubo(x, y, s, 46, 34, '#7d7f88', '#b4b7c0'); g.fillStyle = '#5f616a'; g.fillRect(x - W * 0.3, y - H * 0.7, W * 0.2, H * 0.2); g.fillRect(x + W * 0.02, y - H * 0.4, W * 0.24, H * 0.18); g.fillStyle = '#9a9ca6'; g.fillRect(x - W * 0.4, y - H * 0.35, W * 0.16, H * 0.14); }
      else if (o.tipo === 'tronco') { const [W, H] = cubo(x, y, s, 66, 25, '#6d4526', '#93623a'); g.fillStyle = '#53331b'; for (let k = 1; k < 4; k++) g.fillRect(x - W / 2, y - H + H * k / 4, W, 1.6 * s); g.fillStyle = '#d6b27a'; g.fillRect(x - W / 2, y - H, W * 0.15, H); g.fillStyle = '#a67c48'; g.fillRect(x - W / 2 + W * 0.045, y - H * 0.68, W * 0.06, H * 0.36); }
      else if (o.tipo === 'valla') { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x - 36 * s, y - 2 * s, 74 * s, 6 * s); g.fillStyle = '#7a4c26'; for (const k of [-34, -4, 26]) g.fillRect(x + k * s, y - 38 * s, 8 * s, 38 * s); g.fillStyle = '#b57a42'; g.fillRect(x - 37 * s, y - 32 * s, 74 * s, 7 * s); g.fillRect(x - 37 * s, y - 16 * s, 74 * s, 7 * s); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x - 37 * s, y - 32 * s, 74 * s, 2 * s); g.fillRect(x - 37 * s, y - 16 * s, 74 * s, 2 * s); }
      else if (o.tipo === 'moneda') {
        const c = Math.cos(G.t * 5 + o.y * 0.02), w = (Math.abs(c) * 17 + 3) * s, h = 20 * s, yy = y - (o.alta ? 40 : 15) * s;
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y, 9 * s, 3 * s, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,205,90,.22)'; g.beginPath(); g.arc(x, yy, 17 * s, 0, 7); g.fill();
        g.fillStyle = '#b0741a'; g.fillRect(x - w / 2, yy - h / 2, w, h); g.fillStyle = '#ffcf4f'; g.fillRect(x - w / 2 + 1.5 * s, yy - h / 2 + 1.5 * s, Math.max(1, w - 3 * s), h - 3 * s); g.fillStyle = '#fff3c0'; g.fillRect(x - w * 0.26, yy - h * 0.28, w * 0.18, h * 0.4);
      } else {
        const yy = y - (24 + Math.sin(G.t * 4) * 4) * s, im = o.tipo === 'iman', h = g.createRadialGradient(x, yy, 0, x, yy, 34 * s); h.addColorStop(0, im ? 'rgba(255,110,90,.7)' : 'rgba(120,225,255,.7)'); h.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = h; g.fillRect(x - 34 * s, yy - 34 * s, 68 * s, 68 * s);
        if (im) { g.fillStyle = '#e8503e'; g.fillRect(x - 14 * s, yy - 13 * s, 9 * s, 24 * s); g.fillRect(x + 5 * s, yy - 13 * s, 9 * s, 24 * s); g.fillRect(x - 14 * s, yy + 5 * s, 28 * s, 8 * s); g.fillStyle = '#fff'; g.fillRect(x - 14 * s, yy - 13 * s, 9 * s, 6 * s); g.fillRect(x + 5 * s, yy - 13 * s, 9 * s, 6 * s); }
        else { g.fillStyle = '#2f9fd0'; g.beginPath(); g.moveTo(x - 15 * s, yy - 15 * s); g.lineTo(x + 15 * s, yy - 15 * s); g.lineTo(x + 13 * s, yy + 5 * s); g.lineTo(x, yy + 17 * s); g.lineTo(x - 13 * s, yy + 5 * s); g.closePath(); g.fill(); g.fillStyle = '#d9f6ff'; g.fillRect(x - 2.5 * s, yy - 11 * s, 5 * s, 21 * s); g.fillRect(x - 10 * s, yy - 5 * s, 20 * s, 5 * s); }
      }
      g.globalAlpha = 1;
    }
    function corredorDe(px, py) {                                             // el héroe visto de espaldas, con capa
      const aire = G.sy > 0, z = Math.sin(G.pasos), r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(px + x, py + y, w, h); };
      g.fillStyle = `rgba(0,0,0,${0.36 - G.sy * 0.004})`; g.beginPath(); g.ellipse(px, YJ + 3, 19 - G.sy * 0.14, 6, 0, 0, 7); g.fill();
      const a = aire ? 6 : Math.max(0, z) * 9, b = aire ? 2 : Math.max(0, -z) * 9;
      r(-10, -20, 9, 20 - a, '#33406e'); r(1, -20, 9, 20 - b, '#2c385f'); r(-10, -3 - a, 9, 4, '#231a22'); r(1, -3 - b, 9, 4, '#231a22');
      const br = aire ? -9 : z * 5; r(-20, -45 + br, 8, 20, '#d58a2f'); r(12, -45 - br, 8, 20, '#c47c27'); r(-20, -27 + br, 8, 5, '#f0c9a0'); r(12, -27 - br, 8, 5, '#e3b98f');
      r(-13, -47, 26, 28, '#ffb347'); r(-13, -47, 26, 4, '#ffd08a');
      const v = Math.sin(G.t * 11) * 2.5 + (aire ? -6 : 0); g.fillStyle = '#b3283a'; g.beginPath(); g.moveTo(px - 13, py - 47); g.lineTo(px + 13, py - 47); g.lineTo(px + 16 + v * 0.6, py - 15 + v); g.lineTo(px - 16 + v * 0.6, py - 13 - v); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(px - 5, py - 42, 3, 26); g.fillRect(px + 5, py - 42, 3, 25);
      r(-12, -71, 24, 24, '#6d411f'); r(-12, -71, 24, 6, '#8d592e'); r(-12, -55, 24, 5, '#5a3418'); r(-15, -63, 3, 8, '#f0c9a0'); r(12, -63, 3, 8, '#e3b98f');
    }
    function dibujar() {
      const b = BIOMAS[G ? Math.floor(G.dist / 400) % 3 : 0], rec = G ? G.dist * 18 : 0, lat = G ? (G.xv - CX) * 0.12 : 0;
      const tem = G && G.sacudida > 0 && !AX.reducido() ? (Math.random() - 0.5) * 9 : 0; g.save(); g.translate(tem, tem * 0.5);
      g.imageSmoothingEnabled = false; g.drawImage(cielos[BIOMAS.indexOf(b)], -40 - lat, 0);
      g.fillStyle = b.b; g.fillRect(-10, HZ, LW + 20, LH - HZ);
      // Suelo por franjas: dos tonos que corren hacia la cámara
      const T = 46, m0 = Math.floor(rec / T), R = ANCHO * CARR / 2 + 10; let lejos = -430;
      const franjas = []; for (let k = Math.ceil((YJ + 430) / T) + 1; k >= -4; k--) { const y1 = YJ - k * T + (rec % T); franjas.push([y1 - T, y1, (m0 + k) & 1]); }
      for (const [y0, y1, par] of franjas) {
        if (y1 < lejos || y0 > LH + 40) continue; const A = proy(CX - R, Math.max(lejos, y0)), B = proy(CX + R, Math.max(lejos, y0)), C = proy(CX + R, y1), D = proy(CX - R, y1);
        if (par) { g.fillStyle = b.a; g.fillRect(-10, A[1], LW + 20, D[1] - A[1] + 0.6); }
        const tr = (i, d, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(A[0] + i * A[2], A[1]); g.lineTo(B[0] + d * A[2], A[1]); g.lineTo(C[0] + d * D[2], D[1] + 0.6); g.lineTo(D[0] + i * D[2], D[1] + 0.6); g.closePath(); g.fill(); };
        tr(-7, 7, b.borde); tr(0, 0, par ? b.cam : b.cam2);
        if (par) for (let k = 1; k < CARR; k++) { const q = X0 + ANCHO * k, a0 = proy(q, Math.max(lejos, y0)), a1 = proy(q, y1); g.fillStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.moveTo(a0[0] - 2 * a0[2], a0[1]); g.lineTo(a0[0] + 2 * a0[2], a0[1]); g.lineTo(a1[0] + 2 * a1[2], a1[1]); g.lineTo(a1[0] - 2 * a1[2], a1[1]); g.closePath(); g.fill(); }
      }
      { const A = proy(CX - R, lejos), B = proy(CX + R, lejos), q = proy(CX, -9000)[0]; g.fillStyle = b.borde; g.beginPath(); g.moveTo(q - 1.5, HZ); g.lineTo(q + 1.5, HZ); g.lineTo(B[0] + 7 * B[2], B[1]); g.lineTo(A[0] - 7 * A[2], A[1]); g.fill(); g.fillStyle = b.cam2; g.beginPath(); g.moveTo(q - 1, HZ); g.lineTo(q + 1, HZ); g.lineTo(B[0], B[1] + 0.5); g.lineTo(A[0], A[1] + 0.5); g.fill(); }
      const br = g.createLinearGradient(0, HZ - 4, 0, HZ + 70); br.addColorStop(0, b.bruma + '.85)'); br.addColorStop(1, b.bruma + '0)'); g.fillStyle = br; g.fillRect(-10, HZ - 4, LW + 20, 74);
      if (G) {
        // Orillas y objetos, del más lejano al más cercano
        const S = 105, n0 = Math.floor(rec / S), cosas = G.obj.map((o) => [o.y, 0, o]);
        for (let k = -1; k < 11; k++) { const y = YJ - k * S + (rec % S), n = n0 + k; if (y > -400 && y < YJ + 110) cosas.push([y, 1, n]); }
        cosas.sort((p, q) => p[0] - q[0]);
        const orilla = (y, n) => { for (const l of [-1, 1]) { const [x, yy, s] = proy(CX + l * (R + (n % 4 === 0 ? 22 : 48 + ((n * 7) % 5) * 12)), y); if (x < -60 || x > LW + 60) continue; g.globalAlpha = Math.min(1, (y + 400) / 90); if (n % 4 === 0) farol(x, yy, s); else arbol(x, yy, s, b, n + l + 3); g.globalAlpha = 1; } };
        let yo = false; const heroe = () => {
          yo = true; const [hx] = proy(G.xv, YJ), hy = YJ - G.sy * 1.15; corredorDe(hx, hy);
          if (G.escudo > 0) { const h = g.createRadialGradient(hx, hy - 36, 24, hx, hy - 36, 50); h.addColorStop(0, 'rgba(127,227,255,0)'); h.addColorStop(0.85, 'rgba(127,227,255,.38)'); h.addColorStop(1, 'rgba(210,248,255,.8)'); g.fillStyle = h; g.beginPath(); g.arc(hx, hy - 36, 50, 0, 7); g.fill(); }
          if (G.imán > 0) { g.strokeStyle = 'rgba(255,120,100,.7)'; g.lineWidth = 2.5; for (let k = 0; k < 2; k++) { const f = (G.t * 1.2 + k / 2) % 1; g.globalAlpha = f; g.beginPath(); g.ellipse(hx, YJ, 85 * (1 - f) + 14, 24 * (1 - f) + 4, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; }
        };
        for (const [y, t, o] of cosas) { if (!yo && y > YJ + 6) heroe(); if (t) orilla(y, o); else objeto(o); } if (!yo) heroe();
        for (const p of G.parts) { const [x, y, s] = proy(p.x, Math.min(p.y, YJ)); g.globalAlpha = Math.max(0, Math.min(1, p.v * 2.5)); g.fillStyle = p.c; g.fillRect(x - 3 * s, y - 16 * s - (0.4 - p.v) * 60, 5 * s, 5 * s); } g.globalAlpha = 1;
        const vr = AX.reducido() ? 0 : Math.max(0, (G.vel - 230) / 190); if (vr) { g.strokeStyle = `rgba(255,255,255,${0.4 * vr})`; g.lineWidth = 1.6; g.beginPath(); for (let k = 0; k < 9; k++) { const an = k * 0.7 + Math.floor(G.t * 22) * 1.9, d = 150 + (k * 37 + G.t * 900) % 120, q = 16 + vr * 26; g.moveTo(CX + Math.cos(an) * d, HZ + 60 + Math.sin(an) * d * 1.4); g.lineTo(CX + Math.cos(an) * (d + q), HZ + 60 + Math.sin(an) * (d + q) * 1.4); } g.stroke(); }
      }
      g.restore();
      const top = g.createLinearGradient(0, 0, 0, 54); top.addColorStop(0, 'rgba(10,5,24,.72)'); top.addColorStop(1, 'rgba(10,5,24,0)'); g.fillStyle = top; g.fillRect(0, 0, LW, 54);
      g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '600 25px Grenze, Georgia, serif'; g.fillText(G ? `${Math.floor(G.dist)} m` : '0 m', 14, 31);
      g.textAlign = 'right'; g.fillStyle = '#ffd36a'; g.fillText(G ? String(G.monedas) : '0', LW - 50, 31); const an = g.measureText(G ? String(G.monedas) : '0').width; g.fillStyle = '#b0741a'; g.fillRect(LW - 68 - an, 15, 13, 17); g.fillStyle = '#ffcf4f'; g.fillRect(LW - 66 - an, 17, 9, 13);
      if (G && G.imán > 0) { g.fillStyle = 'rgba(10,5,24,.5)'; g.fillRect(CX - 52, 42, 104, 7); g.fillStyle = '#ff7a66'; g.fillRect(CX - 51, 43, 102 * G.imán / 8, 5); }
    }
    function bucle(ahora) {
      if (!vivo) return; raf = requestAnimationFrame(bucle);
      const dt = Math.min(0.05, ultimo ? (ahora - ultimo) / 1000 : 0.016); ultimo = ahora;
      if (document.hidden) return;
      paso(dt); dibujar();
    }

    // Entrada: deslizar lateral = carril, toque arriba o deslizar hacia arriba = salto; toque en lados = carril
    let ini = null;
    cv.addEventListener('pointerdown', (e) => { Son && Son.abrir && Son.abrir(); try { cv.setPointerCapture(e.pointerId); } catch { /* sin captura */ } ini = { x: e.clientX, y: e.clientY, t: performance.now(), hecho: false }; });
    cv.addEventListener('pointermove', (e) => {
      if (!ini || ini.hecho || !G) return; const dx = e.clientX - ini.x, dy = e.clientY - ini.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return; ini.hecho = true;
      if (Math.abs(dx) > Math.abs(dy)) cambiar(Math.sign(dx)); else if (dy < 0) saltar();
    });
    cv.addEventListener('pointerup', (e) => {
      if (ini && !ini.hecho && G && !G.fin) {
        const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        if (y < 0.55) saltar(); else cambiar(x < 0.4 ? -1 : x > 0.6 ? 1 : 0);
      }
      ini = null;
    });
    cv.addEventListener('pointercancel', () => { ini = null; });
    const tecla = (e) => {
      if (!G || G.fin) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') cambiar(-1); else if (e.key === 'ArrowRight' || e.key === 'd') cambiar(1);
      else if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'w') { e.preventDefault(); saltar(); }
    };
    window.addEventListener('keydown', tecla);
    bSon.addEventListener('click', () => { if (Son) { const m = Son.alternar(); bSon.textContent = m ? '♪̸' : '♪'; } });

    if (DU) { menu(); empezar(); } else menu();
    raf = requestAnimationFrame(bucle);
    return {
      destruir() { vivo = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', tecla); if (G && !G.fin) { const m = Math.floor(G.dist); if (m > datos.mejor) datos.mejor = m; const { _sucio, ...d } = datos; guardar(d); } },
      _estado: () => G, _empezar: empezar, _paso: paso, _cambiar: cambiar, _saltar: saltar, _menu: menu, _datos: () => datos, _generar: generar, _dibujar: dibujar, _yj: YJ
    };
  }

  window.CarreraAntrax = { crear, resumen, mejor: () => { const r = resumen(); return r.metrosCorredor ? `${r.metrosCorredor} m · ${r.monedasCorredor} monedas` : 'Sin jugar'; } };
})();
