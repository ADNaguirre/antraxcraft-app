// Escena de fondo: un pueblo de taberna de noche con tres portales, luciérnagas y brasas.
// Si existe fondo.jpg se usa esa imagen y aquí solo se dibujan las partículas.
(() => {
  'use strict';
  const PASO = 1000 / 30;
  let cv, cx, W = 0, H = 0, dpr = 1;
  let raf = 0, ultimo = 0, corriendo = false, congelada = false, soloParticulas = false;
  let cielo, lejos, medio, cerca;
  let ventanas = [], portales = [];
  const estrellas = [], luciernagas = [], brasas = [];
  let semilla = 20261225;

  function lienzo(ancho, alto) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(ancho * dpr); c.height = Math.ceil(alto * dpr);
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    return [c, g];
  }

  function montanas(g, base, amp, color, paso, sem) {
    const r = AX.rng(sem); paso = Math.max(4, paso || 0);   // con paso 0 el dibujo no terminaría nunca
    g.fillStyle = color; g.beginPath(); g.moveTo(-24, H);
    let x = -24; g.lineTo(x, base - r() * amp);
    while (x < W + 24) { x += paso * (0.6 + r() * 0.8); g.lineTo(x, base - r() * amp); }
    g.lineTo(W + 24, H); g.closePath(); g.fill();
  }

  function preparar() {
    const r = AX.rng(semilla);
    ventanas = []; portales = [];

    // Cielo con luna
    let g;
    [cielo, g] = lienzo(W, H);
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#0b0818'); gr.addColorStop(0.45, '#1f1233'); gr.addColorStop(0.66, '#4a2a3c'); gr.addColorStop(0.78, '#2a1a24'); gr.addColorStop(1, '#0a070c');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const luna = g.createRadialGradient(W * 0.8, H * 0.14, 2, W * 0.8, H * 0.14, W * 0.32);
    luna.addColorStop(0, 'rgba(255,240,214,.55)'); luna.addColorStop(0.08, 'rgba(255,226,180,.22)'); luna.addColorStop(1, 'rgba(255,226,180,0)');
    g.fillStyle = luna; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff1d6'; g.beginPath(); g.arc(W * 0.8, H * 0.14, Math.max(7, W * 0.024), 0, 7); g.fill();

    // Montañas lejanas
    [lejos, g] = lienzo(W + 48, H); g.translate(24, 0);
    montanas(g, H * 0.58, H * 0.16, '#241a3a', W / 7, 11);
    montanas(g, H * 0.64, H * 0.12, '#1b1230', W / 9, 23);

    // Pueblo: casas, torre del castillo y portales
    [medio, g] = lienzo(W + 48, H); g.translate(24, 0);
    const suelo = H * 0.76;
    g.fillStyle = '#150e1f'; g.fillRect(-24, suelo, W + 48, H - suelo);
    let x = -12;
    while (x < W + 12) {
      const w = 22 + r() * 30, h = 26 + r() * 52, tipo = r();
      g.fillStyle = tipo < 0.5 ? '#1c1328' : '#211630';
      g.fillRect(x, suelo - h, w, h);
      if (tipo < 0.7) { g.beginPath(); g.moveTo(x - 3, suelo - h); g.lineTo(x + w / 2, suelo - h - 14 - r() * 12); g.lineTo(x + w + 3, suelo - h); g.closePath(); g.fillStyle = '#120c1b'; g.fill(); }
      else { g.fillStyle = '#120c1b'; for (let k = 0; k < w; k += 8) g.fillRect(x + k, suelo - h - 5, 5, 5); }
      for (let wy = suelo - h + 9; wy < suelo - 8; wy += 15) for (let wx = x + 5; wx < x + w - 5; wx += 11) {
        if (r() < 0.38) ventanas.push({ x: wx, y: wy, f: r() * 6, c: r() < 0.8 ? '255,176,71' : '255,214,140' });
      }
      x += w + 2 + r() * 8;
    }
    // Torre del castillo
    const tx = W * 0.62, th = H * 0.26;
    g.fillStyle = '#1a1226'; g.fillRect(tx, suelo - th, 30, th);
    g.fillStyle = '#120c1b'; for (let k = 0; k < 30; k += 8) g.fillRect(tx + k, suelo - th - 7, 5, 7);
    g.fillStyle = '#120c1b'; g.beginPath(); g.moveTo(tx - 4, suelo - th - 7); g.lineTo(tx + 15, suelo - th - 34); g.lineTo(tx + 34, suelo - th - 7); g.closePath(); g.fill();
    ventanas.push({ x: tx + 12, y: suelo - th + 14, f: 1.3, c: '255,200,120' }, { x: tx + 12, y: suelo - th + 44, f: 2.7, c: '255,176,71' });

    // Portales: arco de piedra (el brillo se dibuja en cada cuadro)
    const defs = [
      { fx: 0.5, color: '138,92,255', gr: 1.15 },
      { fx: 0.2, color: '255,150,60', gr: 0.85 },
      { fx: 0.84, color: '75,224,138', gr: 0.95 }
    ];
    for (const d of defs) {
      const pw = 30 * d.gr, ph = 50 * d.gr, px = W * d.fx - pw / 2, py = suelo - ph + 4;
      g.fillStyle = '#3a3044'; g.fillRect(px - 5, py - 5, pw + 10, ph + 5);
      g.fillStyle = '#0a0612'; g.fillRect(px, py, pw, ph);
      g.fillStyle = '#4a3f56'; g.fillRect(px - 5, py - 5, pw + 10, 3);
      portales.push({ x: px, y: py, w: pw, h: ph, color: d.color });
    }

    // Pinos del primer plano
    [cerca, g] = lienzo(W + 48, H); g.translate(24, 0);
    g.fillStyle = '#07040b';
    g.fillRect(-24, H * 0.93, W + 48, H);
    for (let px = -20; px < W + 24; px += 26 + r() * 30) {
      const ph = 50 + r() * 90, base = H * 0.94;
      for (let n = 0; n < 4; n++) {
        const ww = (ph * 0.34) * (1 - n * 0.2), yy = base - ph + n * ph * 0.24;
        g.beginPath(); g.moveTo(px - ww, yy + ph * 0.3); g.lineTo(px, yy); g.lineTo(px + ww, yy + ph * 0.3); g.closePath(); g.fill();
      }
      g.fillRect(px - 2, base - 6, 4, 8);
    }

    // Partículas
    estrellas.length = 0;
    for (let i = 0; i < 70; i++) estrellas.push({ x: r() * W, y: r() * H * 0.55, f: r() * 6, t: 0.6 + r() * 1.6 });
    luciernagas.length = 0;
    for (let i = 0; i < 26; i++) luciernagas.push({ x: r() * W, y: H * (0.5 + r() * 0.45), f: r() * 6, v: 6 + r() * 14, a: 10 + r() * 22 });
    brasas.length = 0;
    for (let i = 0; i < 22; i++) brasas.push({ x: r() * W, y: H * (0.7 + r() * 0.3), v: 10 + r() * 22, f: r() * 6, s: 1 + r() * 1.6 });
  }

  function dibujar(t, dt) {
    cx.clearRect(0, 0, W, H);
    const s = Math.sin(t / 5000) * 9 + Math.max(-12, Math.min(12, -((document.getElementById('vistas') || {}).scrollTop || 0) * 0.03));

    if (!soloParticulas) {
      cx.drawImage(cielo, 0, 0, W, H);
      cx.fillStyle = '#fff';
      for (const e of estrellas) { cx.globalAlpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t / 700 * e.t + e.f)); cx.fillRect(e.x, e.y, 1.6, 1.6); }
      cx.globalAlpha = 1;

      // Auroras suaves
      cx.globalCompositeOperation = 'lighter';
      const a1 = cx.createRadialGradient(W * (0.3 + 0.1 * Math.sin(t / 9000)), H * 0.2, 0, W * 0.3, H * 0.2, W * 0.7);
      a1.addColorStop(0, 'rgba(110,70,255,.16)'); a1.addColorStop(1, 'rgba(110,70,255,0)');
      cx.fillStyle = a1; cx.fillRect(0, 0, W, H * 0.7);
      const a2 = cx.createRadialGradient(W * (0.75 - 0.1 * Math.sin(t / 7000)), H * 0.3, 0, W * 0.75, H * 0.3, W * 0.6);
      a2.addColorStop(0, 'rgba(60,220,170,.11)'); a2.addColorStop(1, 'rgba(60,220,170,0)');
      cx.fillStyle = a2; cx.fillRect(0, 0, W, H * 0.7);
      cx.globalCompositeOperation = 'source-over';

      cx.drawImage(lejos, -24 + s * 0.3, 0, W + 48, H);
      cx.drawImage(medio, -24 + s * 0.6, 0, W + 48, H);

      // Ventanas encendidas con parpadeo de vela
      for (const v of ventanas) {
        const a = 0.55 + 0.35 * Math.sin(t / 380 + v.f) * Math.sin(t / 1100 + v.f * 2);
        cx.fillStyle = `rgba(${v.c},${Math.max(0.2, a)})`;
        cx.fillRect(v.x + s * 0.6, v.y, 4, 5);
      }

      // Portales
      cx.globalCompositeOperation = 'lighter';
      for (const p of portales) {
        const px = p.x + s * 0.6, cxp = px + p.w / 2, cyp = p.y + p.h / 2;
        const pulso = 0.75 + 0.25 * Math.sin(t / 600 + p.x);
        const glow = cx.createRadialGradient(cxp, cyp, 2, cxp, cyp, p.h * 1.5);
        glow.addColorStop(0, `rgba(${p.color},${0.75 * pulso})`); glow.addColorStop(1, `rgba(${p.color},0)`);
        cx.fillStyle = glow; cx.fillRect(cxp - p.h * 1.5, cyp - p.h * 1.5, p.h * 3, p.h * 3);
        cx.fillStyle = `rgba(${p.color},${0.8 * pulso})`; cx.fillRect(px, p.y, p.w, p.h);
        for (let k = 0; k < 7; k++) {
          const ang = t / 900 + k * 0.9, rx = p.w * 0.36, ry = p.h * 0.4;
          cx.fillStyle = `rgba(255,255,255,${0.35 + 0.3 * Math.sin(t / 300 + k)})`;
          cx.fillRect(cxp + Math.cos(ang) * rx - 1, cyp + Math.sin(ang * 1.3) * ry - 1, 2.2, 2.2);
        }
      }
      cx.globalCompositeOperation = 'source-over';
      cx.drawImage(cerca, -24 + s, 0, W + 48, H);
    }

    // Luciérnagas y brasas
    cx.globalCompositeOperation = 'lighter';
    for (const l of luciernagas) {
      l.x += Math.sin(t / 1600 + l.f) * l.v * dt; l.y += Math.cos(t / 2100 + l.f) * l.v * 0.5 * dt;
      if (l.x < -10) l.x = W + 10; if (l.x > W + 10) l.x = -10;
      const a = 0.35 + 0.5 * Math.sin(t / 500 + l.f * 3);
      const g = cx.createRadialGradient(l.x, l.y, 0, l.x, l.y, 9);
      g.addColorStop(0, `rgba(210,255,120,${Math.max(0, a)})`); g.addColorStop(1, 'rgba(210,255,120,0)');
      cx.fillStyle = g; cx.fillRect(l.x - 9, l.y - 9, 18, 18);
    }
    for (const b of brasas) {
      b.y -= b.v * dt; b.x += Math.sin(t / 900 + b.f) * 8 * dt;
      if (b.y < H * 0.45) { b.y = H + 6; b.x = Math.random() * W; }
      cx.fillStyle = `rgba(255,${130 + (b.f * 20 | 0)},50,${0.55 * Math.max(0, (b.y - H * 0.45) / (H * 0.55))})`;
      cx.fillRect(b.x, b.y, b.s, b.s);
    }
    cx.globalCompositeOperation = 'source-over';
  }

  function cuadro(ahora) {
    if (!corriendo) return;
    raf = requestAnimationFrame(cuadro);
    if (document.hidden) return; if (!W) { medir(); if (!W) return; }
    const dtMs = ahora - ultimo;
    if (dtMs < PASO) return;
    ultimo = ahora;
    dibujar(ahora, Math.min(dtMs, 100) / 1000);
  }

  function medir() {
    const nw = cv.clientWidth, nh = cv.clientHeight;
    // Oculta detrás del fondo vivo mide 0: no hay nada que dibujar. Se mide de nuevo cuando vuelve a verse.
    if (nw < 2 || nh < 2) return;
    // El teclado encoge la pantalla: no se rehace el paisaje mientras se escribe.
    const a = document.activeElement; if (W && nw === W && a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return;
    if (nw === W && Math.abs(nh - H) < 120) return;
    W = nw; H = nh;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.ceil(W * dpr); cv.height = Math.ceil(H * dpr);
    cx = cv.getContext('2d'); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    preparar();
    if (congelada || !corriendo) dibujar(0, 0);
  }

  const Escena = {
    iniciar(canvas) {
      cv = canvas; cx = cv.getContext('2d');
      medir();
      let tm; window.addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(medir, 150); });
      Escena.animar(!AX.reducido());
    },
    // true: animación continua. false: un solo cuadro quieto (ahorra batería).
    animar(si) {
      if (cv) medir(); congelada = !si;
      if (si && !corriendo) { corriendo = true; ultimo = 0; raf = requestAnimationFrame(cuadro); }
      if (!si) { corriendo = false; cancelAnimationFrame(raf); if (cx && W) dibujar(0, 0); }
    },
    soloParticulas(si) { soloParticulas = si; if (cv) medir(); if (cx && W && !corriendo) dibujar(0, 0); }
  };
  window.Escena = Escena;
})();
