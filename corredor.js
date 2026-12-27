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

    function dibujar() {
      const dia = G ? Math.floor(G.dist / 400) % 3 : 0, paleta = [['#4a8f4a', '#36703a', '#b69a6c'], ['#8c5c34', '#6e4526', '#a98458'], ['#6f8fb5', '#53708f', '#c9d6e4']][dia];
      g.fillStyle = paleta[1]; g.fillRect(0, 0, LW, LH);
      const sx = G && G.sacudida > 0 ? (rr() - 0.5) * 6 : 0; g.save(); g.translate(sx, 0);
      // lados con árboles
      const off = G ? G.arbol : 0;
      for (let y = -120; y < LH + 120; y += 120) for (const lado of [0, 1]) { const px = lado ? LW - 14 : 14, py = y + off; g.fillStyle = '#4b3220'; g.fillRect(px - 3, py, 6, 14); g.fillStyle = dia === 2 ? '#e8f0f5' : (dia === 1 ? '#8f6a2a' : '#2f6b2c'); g.fillRect(px - 12, py - 16, 24, 18); g.fillRect(px - 8, py - 26, 16, 12); }
      g.fillStyle = paleta[0]; g.fillRect(0, 0, X0 - 10, LH); g.fillRect(LW - X0 + 10, 0, X0 - 10, LH);
      // camino
      g.fillStyle = paleta[2]; g.fillRect(X0 - 8, 0, ANCHO * CARR + 16, LH);
      g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(X0 - 8, 0, 4, LH); g.fillRect(X0 + ANCHO * CARR + 4, 0, 4, LH);
      g.fillStyle = 'rgba(255,255,255,.28)'; const dash = G ? (G.dist * 18) % 40 : 0;
      for (let k = 1; k < CARR; k++) for (let y = -40; y < LH + 40; y += 40) g.fillRect(X0 + ANCHO * k - 1.5, y + dash, 3, 22);
      if (G) {
        const ord = G.obj.slice().sort((a, b) => a.y - b.y);
        for (const o of ord) {
          const x = o.x ?? xc(o.c), y = o.y;
          if (o.tipo === 'roca') { g.fillStyle = '#777'; g.fillRect(x - 16, y - 12, 32, 22); g.fillStyle = '#9a9a9a'; g.fillRect(x - 16, y - 12, 32, 6); g.fillStyle = '#555'; g.fillRect(x - 4, y - 2, 10, 8); }
          else if (o.tipo === 'tronco') { g.fillStyle = '#5c3a1e'; g.fillRect(x - 24, y - 10, 48, 20); g.fillStyle = '#7a5230'; g.fillRect(x - 24, y - 10, 48, 5); g.fillStyle = '#c9a66b'; g.fillRect(x - 24, y - 10, 6, 20); }
          else if (o.tipo === 'valla') { g.fillStyle = '#8a5a2b'; g.fillRect(x - 30, y - 22, 60, 6); g.fillRect(x - 30, y - 8, 60, 6); g.fillRect(x - 28, y - 24, 6, 28); g.fillRect(x + 22, y - 24, 6, 28); }
          else if (o.tipo === 'moneda') { const w = Math.abs(Math.cos((G.t * 5) + o.y * 0.02)) * 8 + 2; g.fillStyle = '#c98d1e'; g.fillRect(x - w / 2 - 1, y - 9, w + 2, 18); g.fillStyle = '#ffd36a'; g.fillRect(x - w / 2, y - 8, w, 16); }
          else if (o.tipo === 'iman') { g.fillStyle = '#e25a4a'; g.fillRect(x - 12, y - 10, 8, 20); g.fillRect(x + 4, y - 10, 8, 20); g.fillRect(x - 12, y + 6, 24, 6); g.fillStyle = '#fff'; g.fillRect(x - 12, y - 10, 8, 5); g.fillRect(x + 4, y - 10, 8, 5); }
          else if (o.tipo === 'escudo') { g.fillStyle = '#7fe3ff'; g.beginPath(); g.moveTo(x - 13, y - 12); g.lineTo(x + 13, y - 12); g.lineTo(x + 11, y + 5); g.lineTo(x, y + 14); g.lineTo(x - 11, y + 5); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 2, y - 8, 4, 12); }
        }
        // jugador (caballero cuadrado)
        const px = G.xv, py = YJ - G.sy, paso = Math.sin(G.pasos) * 4;
        g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(px, YJ + 16, 13 - G.sy * 0.1, 5, 0, 0, 7); g.fill();
        g.fillStyle = '#3a4a7a'; g.fillRect(px - 8, py + 6 + (G.sy ? 0 : paso * 0.3), 6, 12); g.fillRect(px + 2, py + 6 - (G.sy ? 0 : paso * 0.3), 6, 12);
        g.fillStyle = '#ffb347'; g.fillRect(px - 10, py - 12, 20, 20);
        g.fillStyle = '#f0c9a0'; g.fillRect(px - 8, py - 26, 16, 14); g.fillStyle = '#2a1c14'; g.fillRect(px - 5, py - 21, 3, 3); g.fillRect(px + 2, py - 21, 3, 3);
        g.fillStyle = '#7a4a22'; g.fillRect(px - 9, py - 28, 18, 5);
        if (G.escudo > 0) { g.strokeStyle = '#7fe3ff'; g.lineWidth = 2.5; g.beginPath(); g.arc(px, py - 6, 26, 0, 7); g.stroke(); }
        if (G.imán > 0) { g.strokeStyle = 'rgba(255,99,99,.55)'; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.arc(px, py - 6, 30 + Math.sin(G.t * 6) * 3, 0, 7); g.stroke(); g.setLineDash([]); }
        for (const p of G.parts) { g.globalAlpha = Math.max(0, p.v * 2.5); g.fillStyle = p.c; g.fillRect(p.x - 2, p.y - 2, 4, 4); } g.globalAlpha = 1;
      }
      g.restore();
      g.textAlign = 'left'; g.fillStyle = 'rgba(10,7,18,.55)'; g.fillRect(0, 0, LW, 40);
      g.fillStyle = '#fff'; g.font = '700 20px Georgia, serif'; g.fillText(G ? `${Math.floor(G.dist)} m` : '0 m', 12, 28);
      g.textAlign = 'right'; g.fillStyle = '#ffd36a'; g.fillText(G ? `● ${G.monedas}` : '● 0', LW - 44, 28);
      if (G && G.imán > 0) { g.textAlign = 'center'; g.fillStyle = '#ff9a9a'; g.font = '700 12px sans-serif'; g.fillText(`Imán ${Math.ceil(G.imán)}s`, LW / 2, 28); }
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
