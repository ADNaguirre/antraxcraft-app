// Atrapagemas: juego de progreso con 4 mundos, jefes, mejoras permanentes, combos y sonido.
// Estado guardado en localStorage "antrax.atrapa2". El récord general sigue en "mejor.atrapa" (lo usan los trofeos).
(() => {
  'use strict';
  const { el } = AX;
  const LW = 300;

  // ---------- Datos del juego ----------
  const MUNDOS = [
    { id: 'pradera', nombre: 'Pradera de Antrax', jefe: 'Golem de piedra', vel: 1, jefeT: 70, jefeHp: 10, meta: [150, 400, 800],
      cielo: ['#5aa8f0', '#cfeaff'], lejos: '#6f9fc4', medio: '#4d8f5a', cerca: '#2e6a3c', acento: '#ffd36a', ojos: '#ffb347', piedra: ['#8a8fa6', '#5d6279', '#aab0c6'] },
    { id: 'mina', nombre: 'Mina de cristal', jefe: 'Guardián de cristal', vel: 1.12, jefeT: 70, jefeHp: 14, meta: [250, 650, 1300],
      cielo: ['#14101f', '#2a2036'], lejos: '#2b2340', medio: '#3a2c4f', cerca: '#1c1428', acento: '#46d6e0', ojos: '#46d6e0', piedra: ['#6c5b8a', '#463a60', '#9a86c0'] },
    { id: 'brasas', nombre: 'Tierra de brasas', jefe: 'Coloso de basalto', vel: 1.24, jefeT: 70, jefeHp: 18, meta: [400, 1000, 2000],
      cielo: ['#2a0d12', '#7a2a1c'], lejos: '#4a1a1a', medio: '#2f1114', cerca: '#1a0a0c', acento: '#ff8a2b', ojos: '#ffd23f', piedra: ['#4a3f44', '#2b2428', '#7a6a70'] },
    { id: 'vacio', nombre: 'Vacío de Antrax', jefe: 'Centinela del vacío', vel: 1.36, jefeT: 70, jefeHp: 24, meta: [600, 1500, 3000],
      cielo: ['#07041a', '#241047'], lejos: '#2b1a55', medio: '#1d1040', cerca: '#110828', acento: '#c79bff', ojos: '#ff6bd5', piedra: ['#3d2f6e', '#241a46', '#7c63c4'] }
  ];
  const MEJORAS = [
    { id: 'vidas', nombre: 'Corazones', desc: '+1 vida al empezar cada partida.', costos: [50, 110, 200], f: (n) => `${3 + n} vidas` },
    { id: 'ancho', nombre: 'Carreta ancha', desc: 'La carreta crece y atrapa más.', costos: [40, 90, 160, 260, 400], f: (n) => `+${n * 8}% de ancho` },
    { id: 'iman', nombre: 'Imán', desc: 'Atrae las gemas cercanas.', costos: [60, 120, 210, 330, 480], f: (n) => `Alcance ${n * 24}` },
    { id: 'escudo', nombre: 'Escudo', desc: 'Empieza con un escudo que se recarga solo.', costos: [80, 160, 280, 420, 600], f: (n) => n ? `Recarga ${Math.max(15, 50 - n * 7)} s` : 'Sin escudo' },
    { id: 'combo', nombre: 'Combo', desc: 'El combo dura más y sube más alto.', costos: [70, 140, 240, 380, 540], f: (n) => `Hasta x${4 + n}` },
    { id: 'suerte', nombre: 'Suerte', desc: 'Salen más gemas raras, diamantes y bonus.', costos: [60, 120, 210, 330, 480], f: (n) => `Nivel ${n}` },
    { id: 'botin', nombre: 'Botín', desc: 'Ganas más gemas al terminar la partida.', costos: [90, 170, 290, 440, 640], f: (n) => `+${n * 12}%` }
  ];
  const GANAR = 15;     // gemas por cada estrella nueva
  const PODER_NOMBRE = { iman: 'Imán', doble: 'Puntos x2', lento: 'Cámara lenta', escudo: 'Escudo', corazon: 'Vida' };

  // ---------- Progreso guardado ----------
  function datosBase() { return { gemas: 0, mej: {}, est: {}, jef: {}, niv: {}, tot: { gemas: 0, partidas: 0, combo: 0, jefes: 0 }, sin: 0 }; }
  function leer() {
    const d = AX.leer('atrapa2', null) || datosBase();
    d.mej = d.mej || {}; d.est = d.est || {}; d.jef = d.jef || {}; d.niv = d.niv || {}; d.tot = { ...datosBase().tot, ...(d.tot || {}) };
    return d;
  }
  const guardarDatos = (d) => AX.guardar('atrapa2', d);
  const desbloqueado = (d, i) => i === 0 || (d.jef[MUNDOS[i - 1].id] || 0) > 0;
  function resumen() {
    const d = leer();
    return { gemasAtrapa: d.tot.gemas, comboAtrapa: d.tot.combo, jefesAtrapa: d.tot.jefes, mundosAtrapa: MUNDOS.filter((m, i) => desbloqueado(d, i)).length };
  }

  // ---------- Sonido (se genera al vuelo, sin archivos) ----------
  const Son = (() => {
    let ctx = null, volumen = Number(AX.leer('volumen', 1)) || 1, mudo = !!AX.leer('atrapa.mudo', false);
    function asegurar() {
      if (mudo) return null;
      if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
      if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
      return ctx;
    }
    function tono(f, dur, tipo = 'square', vol = 0.05, f2 = 0, retraso = 0) {
      const c = asegurar(); if (!c) return;
      const t0 = c.currentTime + retraso, o = c.createOscillator(), g = c.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
      g.gain.setValueAtTime(vol * volumen, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
    }
    return {
      tono, mudo: () => mudo, volumen(v) { if (v) { volumen = v; AX.guardar('volumen', v); } return volumen; }, alternar() { mudo = !mudo; AX.guardar('atrapa.mudo', mudo); return mudo; }, abrir: asegurar,
      gema(m) { tono(520 * Math.pow(1.06, Math.min(m, 12)), 0.09, 'triangle', 0.06); },
      rara() { tono(880, 0.1, 'triangle', 0.06); tono(1320, 0.14, 'triangle', 0.05, 0, 0.07); },
      diamante() { [1046, 1318, 1568, 2093].forEach((f, i) => tono(f, 0.16, 'triangle', 0.05, 0, i * 0.06)); },
      bonus() { tono(440, 0.1, 'square', 0.04, 880); tono(880, 0.18, 'square', 0.04, 1320, 0.09); },
      dano() { tono(180, 0.28, 'sawtooth', 0.08, 50); },
      boom() { tono(120, 0.45, 'sawtooth', 0.1, 30); tono(70, 0.5, 'square', 0.06, 25); },
      escudo() { tono(300, 0.2, 'triangle', 0.07, 900); },
      cristal() { tono(660, 0.12, 'sine', 0.08, 1320); tono(990, 0.2, 'sine', 0.07, 1980, 0.08); },
      jefe() { tono(90, 0.6, 'sawtooth', 0.09, 60); tono(120, 0.6, 'square', 0.05, 80, 0.15); },
      victoria() { [523, 659, 784, 1046, 1318].forEach((f, i) => tono(f, 0.22, 'triangle', 0.07, 0, i * 0.11)); },
      fin() { [392, 330, 262, 196].forEach((f, i) => tono(f, 0.22, 'triangle', 0.06, 0, i * 0.13)); },
      clic() { tono(700, 0.05, 'square', 0.03); },
      comprar() { tono(660, 0.08, 'square', 0.05); tono(990, 0.14, 'square', 0.05, 0, 0.08); }
    };
  })();

  // ---------- Sprites (se dibujan una vez) ----------
  const SPR = {};
  function sprite(nombre, tam, f) {
    if (SPR[nombre]) return SPR[nombre];
    const c = document.createElement('canvas'); c.width = c.height = tam * 4;      // cubre -tam..tam en unidades lógicas, al doble de resolución
    const x = c.getContext('2d'); x.translate(tam * 2, tam * 2); x.scale(2, 2); f(x);
    return (SPR[nombre] = c);
  }
  function facetas(x, pts, claro, medio, oscuro) {
    const gr = x.createLinearGradient(0, -14, 0, 14); gr.addColorStop(0, claro); gr.addColorStop(0.5, medio); gr.addColorStop(1, oscuro);
    x.fillStyle = gr; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 1; x.stroke();
  }
  function brillo(color, r = 20) {
    return sprite('b' + color + r, r, (x) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.globalAlpha = 0.55; x.fillRect(-r, -r, r * 2, r * 2); });
  }
  const dibujos = {
    gema: (x) => { facetas(x, [[0, -13], [11, -3], [0, 13], [-11, -3]], '#b8f6ff', '#46d6e0', '#1e8ea6'); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.moveTo(-3, -8); x.lineTo(0, -10); x.lineTo(2, -4); x.lineTo(-4, -2); x.fill(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(-11, -3); x.lineTo(11, -3); x.moveTo(0, -13); x.lineTo(0, 13); x.stroke(); },
    rara: (x) => { facetas(x, [[-6, -12], [6, -12], [12, -4], [12, 5], [6, 12], [-6, 12], [-12, 5], [-12, -4]], '#c8ffd6', '#35d070', '#12703a'); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(-6, -9, 5, 3); x.fillRect(-9, -5, 3, 5); x.strokeStyle = 'rgba(255,255,255,.3)'; x.strokeRect(-6, -6, 12, 12); },
    diamante: (x) => { facetas(x, [[-8, -12], [8, -12], [14, -2], [0, 14], [-14, -2]], '#ffffff', '#bfe8ff', '#6aa6ff'); x.strokeStyle = 'rgba(80,130,220,.6)'; x.beginPath(); x.moveTo(-14, -2); x.lineTo(14, -2); x.moveTo(-8, -12); x.lineTo(-3, -2); x.lineTo(0, 14); x.moveTo(8, -12); x.lineTo(3, -2); x.lineTo(0, 14); x.stroke(); x.fillStyle = '#fff'; x.fillRect(-1, -17, 2, 6); x.fillRect(-4, -14, 8, 2); },
    roca: (x) => { facetas(x, [[-10, -4], [-6, -11], [4, -12], [11, -5], [11, 6], [4, 11], [-8, 10], [-11, 4]], '#a2a8c0', '#7b8099', '#4a4f66'); x.strokeStyle = 'rgba(20,20,30,.55)'; x.beginPath(); x.moveTo(-2, -11); x.lineTo(1, -3); x.lineTo(-4, 3); x.lineTo(-2, 9); x.stroke(); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(-8, -7, 6, 3); },
    dinamita: (x) => { x.fillStyle = '#c0392b'; for (const dx of [-8, -2, 4]) { x.fillRect(dx, -9, 6, 19); } x.fillStyle = '#e65a48'; for (const dx of [-8, -2, 4]) x.fillRect(dx, -9, 2, 19); x.fillStyle = '#f2e2b8'; x.fillRect(-9, -2, 20, 5); x.fillStyle = '#2a2a33'; x.fillRect(-9, 3, 20, 2); x.strokeStyle = '#d8c28a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -9); x.quadraticCurveTo(2, -14, 6, -15); x.stroke(); },
    estalactita: (x) => { facetas(x, [[-6, -14], [6, -14], [3, 2], [0, 15], [-3, 2]], '#b8a8d8', '#7b6aa0', '#3e3258'); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(-4, -12, 2, 10); },
    fuego: (x) => { const g = x.createRadialGradient(0, 2, 1, 0, 2, 12); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.45, '#ff9a2b'); g.addColorStop(1, '#c4281a'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -15); x.quadraticCurveTo(12, -2, 9, 6); x.quadraticCurveTo(5, 14, 0, 14); x.quadraticCurveTo(-5, 14, -9, 6); x.quadraticCurveTo(-12, -2, 0, -15); x.fill(); },
    orbe: (x) => { const g = x.createRadialGradient(-3, -3, 1, 0, 0, 13); g.addColorStop(0, '#ff9ae8'); g.addColorStop(0.5, '#7a2fb8'); g.addColorStop(1, '#1a0a33'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 13, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,120,230,.8)'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, 13, 0, 7); x.stroke(); },
    cristal: (x) => { facetas(x, [[0, -15], [8, -6], [6, 10], [0, 15], [-6, 10], [-8, -6]], '#ffd0ff', '#d86bff', '#7a2fb8'); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(-3, -9, 2, 10); x.strokeStyle = '#fff'; x.lineWidth = 1; x.beginPath(); x.arc(0, 0, 14, 0, 7); x.globalAlpha = 0.3; x.stroke(); },
    corazon: (x) => { x.fillStyle = '#ff5468'; x.beginPath(); x.moveTo(0, 12); x.bezierCurveTo(-18, -2, -9, -14, 0, -5); x.bezierCurveTo(9, -14, 18, -2, 0, 12); x.fill(); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(-8, -7, 4, 3); },
    iman: (x) => { x.lineWidth = 6; x.strokeStyle = '#d8403a'; x.beginPath(); x.arc(0, 1, 8, Math.PI, 0); x.lineTo(8, 10); x.moveTo(-8, 1); x.lineTo(-8, 10); x.stroke(); x.fillStyle = '#e8e8f0'; x.fillRect(-11, 7, 6, 6); x.fillRect(5, 7, 6, 6); },
    escudo: (x) => { facetas(x, [[-11, -10], [11, -10], [11, 2], [0, 14], [-11, 2]], '#bfe3ff', '#4d9be8', '#1f4f9a'); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -9); x.lineTo(0, 10); x.moveTo(-8, -3); x.lineTo(8, -3); x.stroke(); },
    doble: (x) => { const g = x.createRadialGradient(-3, -3, 1, 0, 0, 14); g.addColorStop(0, '#fff2b0'); g.addColorStop(1, '#d99a1a'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 13, 0, 7); x.fill(); x.strokeStyle = '#8a5a08'; x.lineWidth = 1.5; x.stroke(); x.fillStyle = '#6b4208'; x.font = '700 14px Figtree, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('x2', 0, 1); },
    lento: (x) => { const g = x.createRadialGradient(-3, -3, 1, 0, 0, 14); g.addColorStop(0, '#e6d4ff'); g.addColorStop(1, '#7a52c8'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 13, 0, 7); x.fill(); x.strokeStyle = '#3b2478'; x.lineWidth = 1.5; x.stroke(); x.lineWidth = 2; x.beginPath(); x.moveTo(0, -8); x.lineTo(0, 0); x.lineTo(6, 4); x.stroke(); }
  };
  const spr = (n) => sprite('s' + n, 20, dibujos[n]);
  const GLOW = { gema: '#46d6e0', rara: '#35d070', diamante: '#bfe8ff', cristal: '#d86bff', fuego: '#ff8a2b', orbe: '#ff6bd5', corazon: '#ff5468', iman: '#ff6b5e', escudo: '#4d9be8', doble: '#ffd36a', lento: '#a58bff' };

  // ---------- Fondos con capas ----------
  function capa(w, h, f) { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.scale(2, 2); f(x); return c; }
  function crearFondos(LH, rr) {
    const W = LW + 80, out = {};
    out.pradera = [
      capa(W, LH, (x) => { x.fillStyle = MUNDOS[0].lejos; x.beginPath(); x.moveTo(0, LH * 0.62); for (let i = 0; i <= W; i += 8) x.lineTo(i, LH * 0.62 - 26 - Math.abs(Math.sin(i * 0.021) * 34) - Math.sin(i * 0.07) * 6); x.lineTo(W, LH); x.lineTo(0, LH); x.fill(); }),
      capa(W, LH, (x) => { x.fillStyle = MUNDOS[0].medio; x.beginPath(); x.moveTo(0, LH * 0.74); for (let i = 0; i <= W; i += 6) x.lineTo(i, LH * 0.74 - 14 - Math.sin(i * 0.03 + 1) * 16); x.lineTo(W, LH); x.lineTo(0, LH); x.fill(); for (let i = 0; i < 7; i++) { const tx = 10 + i * 52 + rr() * 20, ty = LH * 0.74 - 8 - Math.sin(tx * 0.03 + 1) * 16; x.fillStyle = '#5a3a22'; x.fillRect(tx, ty - 12, 5, 16); x.fillStyle = '#2f8f4a'; x.fillRect(tx - 9, ty - 34, 23, 14); x.fillStyle = '#3fa85a'; x.fillRect(tx - 5, ty - 42, 15, 10); } }),
      capa(W, LH, (x) => { x.fillStyle = MUNDOS[0].cerca; x.fillRect(0, LH - 56, W, 56); x.fillStyle = '#3f8a4c'; for (let i = 0; i < W; i += 6) x.fillRect(i, LH - 58 - (Math.sin(i * 0.9) + 1) * 3, 4, 8); })
    ];
    out.mina = [
      capa(W, LH, (x) => { x.fillStyle = MUNDOS[1].lejos; for (let i = 0; i < 9; i++) { const px = i * 38 + rr() * 14, hh = 40 + rr() * 90; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + 22, 0); x.lineTo(px + 11, hh); x.fill(); } }),
      capa(W, LH, (x) => { x.fillStyle = MUNDOS[1].medio; for (let i = 0; i < 6; i++) { const px = i * 62 + rr() * 20, hh = 30 + rr() * 60; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + 30, 0); x.lineTo(px + 15, hh); x.fill(); } for (let i = 0; i < 9; i++) { const cx = rr() * W, cy = LH * 0.45 + rr() * LH * 0.4; x.fillStyle = 'rgba(70,214,224,.55)'; x.beginPath(); x.moveTo(cx, cy - 11); x.lineTo(cx + 5, cy); x.lineTo(cx, cy + 6); x.lineTo(cx - 5, cy); x.fill(); } }),
      capa(W, LH, (x) => { x.fillStyle = MUNDOS[1].cerca; x.fillRect(0, LH - 60, W, 60); x.fillStyle = '#3d2f56'; for (let i = 0; i < W; i += 14) x.fillRect(i, LH - 62 - rr() * 6, 10, 8); })
    ];
    out.brasas = [
      capa(W, LH, (x) => { x.fillStyle = MUNDOS[2].lejos; for (let i = 0; i < 10; i++) { const px = i * 34 + rr() * 8, hh = 50 + rr() * 110; x.fillRect(px, LH * 0.78 - hh, 22, hh + LH); } }),
      capa(W, LH, (x) => { x.fillStyle = MUNDOS[2].medio; for (let i = 0; i < 7; i++) { const px = i * 52 + rr() * 14, hh = 30 + rr() * 70; x.beginPath(); x.moveTo(px, LH); x.lineTo(px + 6, LH * 0.8 - hh); x.lineTo(px + 26, LH * 0.8 - hh + 10); x.lineTo(px + 34, LH); x.fill(); } }),
      capa(W, LH, (x) => { x.fillStyle = MUNDOS[2].cerca; x.fillRect(0, LH - 56, W, 56); x.fillStyle = '#ff8a2b'; for (let i = 0; i < W; i += 18) x.fillRect(i + rr() * 8, LH - 56 + rr() * 30, 4, 1.5); })
    ];
    out.vacio = [
      capa(W, LH, (x) => { for (let i = 0; i < 3; i++) { const cx = rr() * W, cy = LH * (0.15 + rr() * 0.5), g = x.createRadialGradient(cx, cy, 0, cx, cy, 90); g.addColorStop(0, ['rgba(160,80,255,.35)', 'rgba(255,90,200,.28)', 'rgba(80,120,255,.3)'][i]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, LH); } }),
      capa(W, LH, (x) => { x.fillStyle = MUNDOS[3].medio; for (let i = 0; i < 4; i++) { const px = 10 + i * 80 + rr() * 20, py = LH * (0.25 + rr() * 0.4), w = 40 + rr() * 30; x.fillRect(px, py, w, 8); x.fillRect(px + 6, py + 8, w - 12, 8); x.fillRect(px + 12, py + 16, w - 24, 6); } }),
      capa(W, LH, (x) => { x.fillStyle = MUNDOS[3].cerca; x.fillRect(0, LH - 56, W, 56); x.fillStyle = '#7c63c4'; for (let i = 0; i < W; i += 20) x.fillRect(i, LH - 56, 12, 3); })
    ];
    return out;
  }

  // ---------- Juego ----------
  function crear(cuerpo, marco) {
    return montar(cuerpo, marco, AX.alturaLogica ? AX.alturaLogica(cuerpo, LW) : 440);
  }
  function montar(cuerpo, marco, LH) {
    const K = Math.sqrt(LH / 440), CY = LH - 50;
    const cv = el('canvas', 'atrapa-cv'); cv.width = LW * 2; cv.height = LH * 2;
    const g = cv.getContext('2d'); g.scale(2, 2);
    const caja = el('div', 'atrapa'); caja.append(cv); cuerpo.append(caja);
    if (AX.ajustarCaja) AX.ajustarCaja(caja, cv, cuerpo, LW, LH);
    const velo = el('div', 'atrapa-velo ag-velo'); caja.append(velo);
    const ctrl = el('div', 'ag-ctrl'); ctrl.hidden = true;
    const bPausa = el('button', 'ag-mini', 'Ⅱ'); bPausa.type = 'button'; bPausa.setAttribute('aria-label', 'Pausa');
    const bSon = el('button', 'ag-mini', Son.mudo() ? '♪̸' : '♪'); bSon.type = 'button'; bSon.setAttribute('aria-label', 'Sonido');
    ctrl.append(bSon, bPausa); caja.append(ctrl);

    const rr = AX.rng(Date.now() | 1);
    const FONDOS = crearFondos(LH, AX.rng(77));
    let datos = leer(), vivo = true, raf = 0, ultimo = 0, reloj = 0;
    let est = nuevoEstado(0);
    const estrellas = Array.from({ length: 50 }, () => ({ x: rr() * LW, y: rr() * LH, v: 4 + rr() * 14, f: rr() * 6 }));
    const ambiente = Array.from({ length: 26 }, () => ({ x: rr() * LW, y: rr() * LH, v: 8 + rr() * 22, s: 1 + rr() * 2, f: rr() * 6 }));

    function nuevoEstado(mi) {
      const niv = datos.niv;
      const vmax = 3 + (niv.vidas || 0);
      return {
        mi, m: MUNDOS[mi], x: LW / 2, objetivo: LW / 2, puntos: 0, base: 0, gemas: 0, vidas: vmax, vmax, items: [], parts: [], textos: [],
        t: 0, spawn: 0.8, patron: 12 + rr() * 6, jugando: false, pausa: false, sacudida: 0, flash: 0, flashC: '#ff3b3b',
        combo: 0, comboT: 0, mejorCombo: 0, pod: { iman: 0, doble: 0, lento: 0 }, escudo: (niv.escudo || 0) > 0, escCd: 0,
        jefe: null, proxJefe: MUNDOS[mi].jefeT, jefesRun: 0, jefeBonus: 0, banner: null, rueda: 0, aviso: ''
      };
    }
    const ancho = () => 60 * (1 + 0.08 * (datos.niv.ancho || 0));
    const multMax = () => 4 + (datos.niv.combo || 0);
    const mult = () => Math.min(multMax(), 1 + Math.floor(est.combo / 10));

    // ----- Pantallas -----
    function limpiarVelo() { velo.replaceChildren(); velo.hidden = false; ctrl.hidden = true; velo.scrollTop = 0; }
    function boton(txt, clase, f) { const b = el('button', clase, txt); b.type = 'button'; b.addEventListener('click', () => { Son.abrir(); Son.clic(); f(); }); return b; }
    function cabeceraGemas() { const f = el('div', 'ag-gemas'); f.append(el('i', 'ag-rombo'), el('b', '', AX.formato ? AX.formato(datos.gemas) : String(datos.gemas))); return f; }
    function estrellasTxt(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }

    function pantallaMenu() {
      est.jugando = false; limpiarVelo(); marco.info('');
      datos = leer();
      const caj = el('div', 'ag-menu');
      const cab = el('div', 'ag-cab'); cab.append(el('h3', '', 'Atrapagemas'), cabeceraGemas());
      caj.append(cab, el('p', 'ag-sub', 'Atrapa gemas, esquiva rocas y vence al jefe de cada mundo para abrir el siguiente.'));
      MUNDOS.forEach((m, i) => {
        const ok = desbloqueado(datos, i), mej = datos.mej[m.id] || 0, es = datos.est[m.id] || 0;
        const t = el('div', 'ag-mundo' + (ok ? '' : ' bloq')); t.style.setProperty('--ac', m.acento);
        const info = el('div', 'ag-m-info');
        info.append(el('strong', '', m.nombre), el('span', '', ok ? `Mejor: ${mej} · ${estrellasTxt(es)}` : `Vence al ${MUNDOS[i - 1].jefe} para abrirlo`));
        if (ok) info.append(el('em', '', (datos.jef[m.id] || 0) ? `Jefe vencido ×${datos.jef[m.id]}` : `Jefe: ${m.jefe}`));
        t.append(info);
        if (ok) t.append(boton('Jugar', 'btn-madera chico', () => empezar(i))); else t.append(el('span', 'ag-candado', 'Bloqueado'));
        caj.append(t);
      });
      const fila = el('div', 'ag-fila');
      fila.append(boton('Mejoras', 'btn-vidrio', pantallaTienda), boton('Cómo jugar', 'btn-vidrio', pantallaAyuda));
      caj.append(fila);
      const t = datos.tot; caj.append(el('p', 'ag-tot', `${t.gemas} gemas atrapadas · ${t.partidas} partidas · jefes vencidos: ${t.jefes}`));
      velo.append(caj);
    }
    function pantallaAyuda() {
      limpiarVelo();
      const caj = el('div', 'ag-menu'); caj.append(el('h3', '', 'Cómo jugar'));
      const ul = el('ul', 'ag-ayuda');
      for (const s of ['Arrastra el dedo para mover la carreta.', 'Las gemas dan puntos. Atrapa varias seguidas para subir el combo (hasta x4 o más con mejoras).', 'Las rocas, la dinamita y los peligros del mundo te quitan una vida y rompen el combo.', 'Los bonus (imán, escudo, x2, cámara lenta, corazón) caen mezclados con las gemas.', 'A los 70 segundos llega el jefe: atrapa sus cristales morados para herirlo y esquiva sus rocas.', 'Al terminar ganas gemas para comprar mejoras permanentes. Vencer al jefe abre el siguiente mundo.']) ul.append(el('li', '', s));
      caj.append(ul, boton('Volver', 'btn-madera chico', pantallaMenu)); velo.append(caj);
    }
    function pantallaTienda() {
      limpiarVelo(); datos = leer();
      const caj = el('div', 'ag-menu');
      const cab = el('div', 'ag-cab'); cab.append(el('h3', '', 'Mejoras'), cabeceraGemas()); caj.append(cab);
      for (const m of MEJORAS) {
        const n = datos.niv[m.id] || 0, max = m.costos.length, costo = m.costos[n];
        const f = el('div', 'ag-mejora');
        const info = el('div', 'ag-m-info'); info.append(el('strong', '', m.nombre), el('span', '', m.desc), el('em', '', m.f(n) + (n < max ? '  →  ' + m.f(n + 1) : '  (máximo)')));
        const pips = el('div', 'ag-pips'); for (let i = 0; i < max; i++) pips.append(el('i', i < n ? 'on' : ''));
        info.append(pips); f.append(info);
        if (n >= max) f.append(el('span', 'ag-candado', 'Máximo'));
        else { const b = boton(String(costo), 'btn-madera chico ag-precio', () => comprar(m, costo)); b.disabled = datos.gemas < costo; f.append(b); }
        caj.append(f);
      }
      caj.append(boton('Volver', 'btn-vidrio', pantallaMenu)); velo.append(caj);
    }
    function comprar(m, costo) {
      datos = leer(); const n = datos.niv[m.id] || 0;
      if (n >= m.costos.length || datos.gemas < costo) return;
      datos.gemas -= costo; datos.niv[m.id] = n + 1; guardarDatos(datos); Son.comprar(); AX.vibrar(12);
      const y = velo.scrollTop; pantallaTienda(); velo.scrollTop = y;
    }

    // ----- Partida -----
    function empezar(mi) {
      datos = leer(); est = nuevoEstado(mi); est.jugando = true; velo.hidden = true; ctrl.hidden = false;
      Son.abrir(); marco.info(`${est.m.nombre}`);
      anuncio(est.m.nombre, 2);
    }
    function anuncio(txt, dur = 1.8, color) { est.banner = { txt, t: dur, dur, color }; }
    function texto(x, y, txt, color = '#fff', tam = 12) { est.textos.push({ x, y, txt, color, tam, v: 0.9 }); }
    function chispas(x, y, color, n = 9, fuerza = 140) { for (let i = 0; i < n; i++) est.parts.push({ x, y, vx: (rr() - 0.5) * fuerza, vy: -rr() * fuerza * 0.9, v: 0.5 + rr() * 0.3, color, s: 2 + rr() * 2 }); }

    function nuevo(tipo, x, y, vy, extra = {}) {
      const r = { gema: 10, rara: 11, diamante: 12, roca: 11, dinamita: 12, estalactita: 8, fuego: 11, orbe: 13, cristal: 12, corazon: 11, iman: 11, escudo: 11, doble: 11, lento: 11 }[tipo] || 10;
      est.items.push({ tipo, x, x0: x, y, vy, r, fase: rr() * 6, ...extra });
    }
    const pesoSuerte = () => (datos.niv.suerte || 0);
    function elegir() {
      const t = est.t, s = pesoSuerte(), m = est.mi;
      const o = [['gema', 50], ['rara', 7 + s * 1.5], ['roca', 22 + Math.min(18, t * 0.18)]];
      if (t > 20) o.push(['diamante', 1.2 + s * 0.5]);
      if (t > 25) o.push(['dinamita', 3 + Math.min(5, t * 0.04)]);
      if (m === 1) o.push(['estalactita', 9 + Math.min(10, t * 0.1)]);
      if (m === 2) o.push(['fuego', 9 + Math.min(10, t * 0.1)]);
      if (m === 3) o.push(['orbe', 7 + Math.min(8, t * 0.08)]);
      o.push(['iman', 0.9 + s * 0.2], ['escudo', 0.7 + s * 0.2], ['doble', 1 + s * 0.2], ['lento', 0.7 + s * 0.15]);
      if (est.vidas < est.vmax) o.push(['corazon', 0.8 + s * 0.15]);
      let q = rr() * o.reduce((a, b) => a + b[1], 0);
      for (const [n, p] of o) { q -= p; if (q <= 0) return n; }
      return 'gema';
    }
    const velBase = () => (105 + Math.min(165, est.t * 2.1)) * est.m.vel * K;
    function crearItem() {
      const tipo = elegir(), vy = velBase() * (0.85 + rr() * 0.4), x = 18 + rr() * (LW - 36);
      if (tipo === 'estalactita') nuevo(tipo, x, -16, vy * 1.55);
      else if (tipo === 'fuego') nuevo(tipo, x, -16, vy * 0.95, { amp: 26 + rr() * 22 });
      else if (tipo === 'orbe') nuevo(tipo, x, -16, vy * 0.6, { sigue: 1 });
      else if (tipo === 'dinamita') nuevo(tipo, x, -16, vy, { mecha: 0 });
      else nuevo(tipo, x, -14, vy);
    }
    function crearPatron() {
      const vy = velBase() * 0.9, q = rr(), n = 6 + Math.floor(rr() * 3);
      const cx = 50 + rr() * (LW - 100);
      if (q < 0.3) { anuncio('Arco de gemas', 1.4, '#46d6e0'); for (let i = 0; i < n; i++) { const a = -1 + 2 * i / (n - 1); nuevo(i === Math.floor(n / 2) ? 'rara' : 'gema', Math.max(16, Math.min(LW - 16, cx + a * 70)), -14 - (1 - a * a) * 46, vy); } }
      else if (q < 0.55) { anuncio('Zigzag', 1.4, '#46d6e0'); for (let i = 0; i < n; i++) nuevo('gema', Math.max(16, Math.min(LW - 16, cx + (i % 2 ? 40 : -40))), -14 - i * 34, vy); }
      else if (q < 0.8) { anuncio('Lluvia de gemas', 1.4, '#ffd36a'); for (let i = 0; i < n + 3; i++) nuevo(i % 5 === 2 ? 'rara' : 'gema', 16 + rr() * (LW - 32), -14 - rr() * 150, vy * (0.9 + rr() * 0.25)); }
      else { anuncio('¡Tormenta de rocas!', 1.6, '#ff6b5e'); for (let i = 0; i < 7; i++) nuevo('roca', 16 + (i + rr() * 0.7) * ((LW - 32) / 7), -14 - rr() * 90, vy * 1.05); for (let i = 0; i < 4; i++) nuevo('gema', 24 + rr() * (LW - 48), -170 - i * 28, vy); }
    }

    function dano(it) {
      if (est.escudo) { est.escudo = false; est.escCd = Math.max(15, 50 - 7 * (datos.niv.escudo || 0)); Son.escudo(); AX.vibrar(15); chispas(est.x, CY, '#4d9be8', 14, 170); texto(est.x, CY - 20, 'Escudo roto', '#9ccbff'); est.flash = 0.2; est.flashC = '#4d9be8'; return; }
      est.vidas--; est.combo = 0; est.sacudida = it.tipo === 'dinamita' ? 0.45 : 0.25; est.flash = 0.3; est.flashC = '#ff3b3b';
      AX.vibrar(it.tipo === 'dinamita' ? [60, 30, 60] : 40);
      chispas(it.x, CY, it.tipo === 'dinamita' ? '#ff8a2b' : '#8a8fa6', it.tipo === 'dinamita' ? 26 : 12, it.tipo === 'dinamita' ? 240 : 150);
      if (it.tipo === 'dinamita') Son.boom(); else Son.dano();
      if (est.vidas <= 0) terminar();
    }
    function recoger(it) {
      const t = it.tipo;
      if (t === 'roca' || t === 'dinamita' || t === 'estalactita' || t === 'fuego' || t === 'orbe') { dano(it); return; }
      if (t === 'cristal') {
        est.puntos += 5 * mult(); est.base += 5; Son.cristal(); AX.vibrar(15); chispas(it.x, CY, '#d86bff', 14, 180);
        if (est.jefe && !est.jefe.muerte) { est.jefe.hp--; est.jefe.golpe = 0.35; texto(est.jefe.x, 120, '-1', '#ff9ae8', 16); if (est.jefe.hp <= 0) vencerJefe(); }
        return;
      }
      if (t === 'gema' || t === 'rara' || t === 'diamante') {
        const v = t === 'diamante' ? 15 : t === 'rara' ? 5 : 1;
        est.combo++; est.comboT = 2.4 + 0.45 * (datos.niv.combo || 0); est.mejorCombo = Math.max(est.mejorCombo, est.combo);
        const m = mult(), gan = v * m * (est.pod.doble > 0 ? 2 : 1);
        est.puntos += gan; est.base += v; est.gemas++;
        texto(it.x, CY - 14, '+' + gan, t === 'diamante' ? '#bfe8ff' : t === 'rara' ? '#7dffa8' : '#8ff3ff', t === 'gema' ? 11 : 14);
        chispas(it.x, CY, GLOW[t], t === 'diamante' ? 18 : 8); AX.vibrar(t === 'gema' ? 6 : 14);
        if (t === 'gema') Son.gema(est.combo / 10 | 0); else if (t === 'rara') Son.rara(); else Son.diamante();
        if (est.combo > 0 && est.combo % 10 === 0 && m < multMax()) { texto(est.x, CY - 34, `COMBO x${m}`, '#ffd36a', 15); Son.bonus(); }
        marco.info(`${est.puntos} puntos`);
        return;
      }
      Son.bonus(); AX.vibrar(12); chispas(it.x, CY, GLOW[t], 12); texto(it.x, CY - 20, PODER_NOMBRE[t], GLOW[t], 12);
      if (t === 'iman') est.pod.iman = 9; else if (t === 'doble') est.pod.doble = 12; else if (t === 'lento') est.pod.lento = 7;
      else if (t === 'escudo') est.escudo = true; else if (t === 'corazon') est.vidas = Math.min(est.vmax + 1, est.vidas + 1);
    }

    // ----- Jefe -----
    function sacarJefe() {
      const m = est.m, n = est.jefesRun;
      est.jefe = { x: LW / 2, vx: 50, hp: Math.round(m.jefeHp * (1 + 0.5 * n)), hpMax: Math.round(m.jefeHp * (1 + 0.5 * n)), tAtq: 2, tCris: 1.6, entrada: 1.6, golpe: 0, muerte: 0, y: -80 };
      est.proxJefe = Infinity; anuncio(`¡Jefe! ${m.jefe}`, 2.4, '#ff6b5e'); Son.jefe(); est.sacudida = 0.4;
    }
    function vencerJefe() {
      const j = est.jefe; j.muerte = 1.8; Son.victoria(); AX.vibrar([50, 40, 80]); est.sacudida = 0.6;
      est.jefesRun++; est.jefeBonus += 40 * (est.mi + 1); est.puntos += 100 * (est.mi + 1);
      for (const it of est.items) if (it.tipo !== 'gema' && it.tipo !== 'rara' && it.tipo !== 'diamante') it.hecho = true;
      const primera = !(datos.jef[est.m.id] > 0); if (primera) est.desbloqueo = true;
      anuncio(primera && est.mi < MUNDOS.length - 1 ? `¡Jefe vencido! Mundo nuevo: ${MUNDOS[est.mi + 1].nombre}` : '¡Jefe vencido!', 3, '#ffd36a');
      for (let i = 0; i < 26; i++) nuevo(i % 6 === 0 ? 'rara' : 'gema', 16 + rr() * (LW - 32), -14 - rr() * 260, 150 * K);
      datos.jef[est.m.id] = (datos.jef[est.m.id] || 0) + 1; datos.tot.jefes++; guardarDatos(datos);
      if (window.Trofeos) setTimeout(() => Trofeos.revisar(), 0);
    }
    function pasoJefe(dt) {
      const j = est.jefe; if (!j) return;
      j.golpe = Math.max(0, j.golpe - dt);
      if (j.muerte > 0) { j.muerte -= dt; if (rr() < 0.4) chispas(j.x + (rr() - 0.5) * 70, 84 + rr() * 50, est.m.acento, 6, 220); if (j.muerte <= 0) { est.jefe = null; est.proxJefe = est.t + 85; } return; }
      if (j.entrada > 0) { j.entrada -= dt; j.y = -80 + (1 - j.entrada / 1.6) * 164; return; }
      j.y = 84; const rabia = j.hp < j.hpMax * 0.5 ? 1 : 0;
      j.x += j.vx * (1 + rabia * 0.6) * dt; if (j.x < 52 || j.x > LW - 52) { j.vx = -j.vx; j.x = Math.max(52, Math.min(LW - 52, j.x)); }
      j.tAtq -= dt; j.tCris -= dt;
      if (j.tAtq <= 0) {
        j.tAtq = (1.55 - rabia * 0.5) * (0.85 + rr() * 0.3); const n = 1 + rabia + (rr() < 0.3 ? 1 : 0);
        for (let i = 0; i < n; i++) nuevo(est.mi === 2 ? 'fuego' : est.mi === 3 ? 'orbe' : 'roca', Math.max(16, Math.min(LW - 16, j.x + (i - (n - 1) / 2) * 34 + (rr() - 0.5) * 20)), j.y + 34, (150 + est.mi * 14) * K * (0.9 + rr() * 0.3), est.mi === 2 ? { amp: 14 } : est.mi === 3 ? { sigue: 1 } : {});
        chispas(j.x, j.y + 30, '#ff6b5e', 5, 100);
      }
      if (j.tCris <= 0) { j.tCris = (3.1 - rabia * 0.8) * (0.9 + rr() * 0.3); nuevo('cristal', 30 + rr() * (LW - 60), j.y + 36, 92 * K, { vx: (rr() - 0.5) * 24 }); }
    }

    // ----- Simulación -----
    function paso(dt) {
      for (const e of estrellas) { e.y += e.v * dt; if (e.y > LH) { e.y = 0; e.x = rr() * LW; } }
      for (const a of ambiente) { a.f += dt; if (est.mi === 2) { a.y -= a.v * dt; a.x += Math.sin(a.f * 2) * 8 * dt; if (a.y < -4) { a.y = LH + 4; a.x = rr() * LW; } } else if (est.mi === 0) { a.x += a.v * 0.4 * dt; if (a.x > LW + 4) { a.x = -4; a.y = rr() * LH * 0.5; } } else { a.y += a.v * 0.3 * dt; a.x += Math.sin(a.f) * 6 * dt; if (a.y > LH) { a.y = 0; a.x = rr() * LW; } } }
      for (const c of est.parts) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 320 * dt; c.v -= dt; }
      est.parts = est.parts.filter((c) => c.v > 0);
      for (const tx of est.textos) { tx.y -= 28 * dt; tx.v -= dt; }
      est.textos = est.textos.filter((tx) => tx.v > 0);
      est.sacudida = Math.max(0, est.sacudida - dt); est.flash = Math.max(0, est.flash - dt);
      if (est.banner) { est.banner.t -= dt; if (est.banner.t <= 0) est.banner = null; }
      if (!est.jugando || est.pausa) return;
      est.t += dt; est.rueda += dt * 2;
      est.x += (est.objetivo - est.x) * Math.min(1, dt * 16);
      for (const k of ['iman', 'doble', 'lento']) est.pod[k] = Math.max(0, est.pod[k] - dt);
      if (est.comboT > 0) { est.comboT -= dt; if (est.comboT <= 0) est.combo = 0; }
      if (!est.escudo && (datos.niv.escudo || 0) > 0) { est.escCd -= dt; if (est.escCd <= 0) { est.escudo = true; texto(est.x, CY - 20, 'Escudo listo', '#9ccbff'); Son.escudo(); } }
      if (!est.jefe && est.t >= est.proxJefe) sacarJefe();
      pasoJefe(dt);
      const dti = dt * (est.pod.lento > 0 ? 0.55 : 1);
      est.spawn -= dt;
      if (est.spawn <= 0) {
        crearItem();
        const base = Math.max(0.22, 0.8 - est.t * 0.006) * (0.75 + rr() * 0.5) / (est.m.vel * 0.9 + 0.1);
        est.spawn = est.jefe ? base * 2.2 : base;
      }
      est.patron -= dt;
      if (est.patron <= 0 && !est.jefe) { crearPatron(); est.patron = 15 + rr() * 8; }
      const w = ancho(), radioIman = est.pod.iman > 0 ? 130 : (datos.niv.iman || 0) * 24;
      for (const it of est.items) {
        it.y += it.vy * dti; it.fase += dti * 3;
        if (it.amp) it.x = it.x0 + Math.sin(it.fase * 0.9) * it.amp;
        if (it.vx) it.x += it.vx * dti;
        if (it.sigue) it.x += Math.max(-1, Math.min(1, (est.x - it.x) / 30)) * 34 * K * dti;
        if (it.tipo === 'dinamita') it.mecha += dt;
        if (radioIman > 0 && (it.tipo === 'gema' || it.tipo === 'rara' || it.tipo === 'diamante') && it.y > 10) {
          const dx = est.x - it.x, dy = CY - it.y, d = Math.hypot(dx, dy);
          if (d < radioIman) { const f = (1 - d / radioIman) * 260 * dt; it.x += dx / (d || 1) * f; it.y += dy / (d || 1) * f * 0.4; }
        }
        if (!it.hecho && it.y + it.r >= CY && it.y - it.r <= CY + 22 && Math.abs(it.x - est.x) < w / 2 + it.r * 0.4) { it.hecho = true; recoger(it); }
      }
      est.items = est.items.filter((it) => !it.hecho && it.y < LH + 24);
    }
    function terminar() {
      est.jugando = false; ctrl.hidden = true; Son.fin();
      const m = est.m, rec = est.puntos > (datos.mej[m.id] || 0), antes = datos.est[m.id] || 0;
      const estrellas = m.meta.filter((v) => est.puntos >= v).length, nuevas = Math.max(0, estrellas - antes);
      const botin = 1 + 0.12 * (datos.niv.botin || 0);
      const ganancia = Math.floor(est.base * 0.6 * botin) + est.jefeBonus + nuevas * GANAR;
      datos = leer();
      if (rec) datos.mej[m.id] = est.puntos;
      datos.est[m.id] = Math.max(antes, estrellas);
      datos.gemas += ganancia; datos.tot.gemas += est.gemas; datos.tot.partidas++; datos.tot.combo = Math.max(datos.tot.combo, est.mejorCombo);
      guardarDatos(datos);
      const recGlobal = est.puntos > AX.leer('mejor.atrapa', 0);
      if (recGlobal) AX.guardar('mejor.atrapa', est.puntos);
      if (window.Trofeos) setTimeout(() => Trofeos.revisar(), 0);
      if (rec) { const r = cv.getBoundingClientRect(); AX.confeti(r.left + r.width / 2, r.top + 90); }
      marco.info(`${est.puntos} puntos`);
      limpiarVelo(); ctrl.hidden = true;
      const caj = el('div', 'ag-menu ag-fin');
      caj.append(el('h3', '', rec ? 'Nuevo récord' : 'Se acabó'));
      caj.append(el('div', 'ag-puntos', String(est.puntos)), el('p', 'ag-sub', `${m.nombre}${rec ? '' : ` · Récord ${datos.mej[m.id]}`}`));
      const lista = el('ul', 'ag-res');
      lista.append(el('li', '', `Gemas atrapadas: ${est.gemas}`), el('li', '', `Mejor combo: ${est.mejorCombo}`), el('li', '', `Estrellas: ${estrellasTxt(estrellas)}${nuevas ? `  (+${nuevas * GANAR} gemas)` : ''}`));
      if (est.jefesRun) lista.append(el('li', '', `Jefes vencidos: ${est.jefesRun}`));
      lista.append(el('li', 'ag-gana', `Ganaste ${ganancia} gemas para mejoras`));
      if (est.desbloqueo && est.mi < MUNDOS.length - 1) lista.append(el('li', 'ag-gana', `Mundo desbloqueado: ${MUNDOS[est.mi + 1].nombre}`));
      caj.append(lista);
      const fila = el('div', 'ag-fila'); fila.append(boton('Jugar de nuevo', 'btn-madera chico', () => empezar(est.mi)), boton('Mejoras', 'btn-vidrio', pantallaTienda));
      caj.append(fila, boton('Menú', 'btn-vidrio', pantallaMenu)); velo.append(caj);
    }

    // ----- Dibujo -----
    function dibujarFondo() {
      const m = est.m, f = g.createLinearGradient(0, 0, 0, LH); f.addColorStop(0, m.cielo[0]); f.addColorStop(1, m.cielo[1]);
      g.fillStyle = f; g.fillRect(-10, 0, LW + 20, LH);
      const T = performance.now() / 1000, dx = (LW / 2 - est.x);
      if (est.mi === 3) { for (const e of estrellas) { g.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(T * 1.5 + e.f)); g.fillStyle = '#fff'; g.fillRect(e.x, e.y, 1.6, 1.6); } g.globalAlpha = 1; }
      if (est.mi === 0) { g.fillStyle = '#fff6c9'; g.beginPath(); g.arc(LW - 62, 62, 20, 0, 7); g.fill(); g.globalAlpha = 0.25; g.beginPath(); g.arc(LW - 62, 62, 32, 0, 7); g.fill(); g.globalAlpha = 1; }
      if (est.mi === 2) { const gl = g.createLinearGradient(0, LH * 0.5, 0, LH); gl.addColorStop(0, 'rgba(255,90,30,0)'); gl.addColorStop(1, `rgba(255,${100 + 40 * Math.sin(T * 2) | 0},30,.55)`); g.fillStyle = gl; g.fillRect(0, LH * 0.5, LW, LH * 0.5); }
      const capas = FONDOS[m.id], fac = [0.06, 0.14, 0.3];
      capas.forEach((c, i) => g.drawImage(c, -40 + dx * fac[i], 0, LW + 80, LH));
      g.fillStyle = m.acento;
      for (const a of ambiente) { g.globalAlpha = est.mi === 0 ? 0.55 : 0.45 + 0.4 * Math.sin(T * 3 + a.f); if (est.mi === 0) { g.fillStyle = '#fff'; g.fillRect(a.x, a.y * 0.5, 18 * a.s, 5); g.fillRect(a.x + 4, a.y * 0.5 - 3, 10 * a.s, 4); } else { g.fillStyle = m.acento; g.fillRect(a.x, a.y, a.s, a.s); } }
      g.globalAlpha = 1;
    }
    function dibujarCarreta() {
      const w = ancho(), x = est.x;
      // riel
      g.fillStyle = '#2a1c14'; g.fillRect(0, CY + 36, LW, 6); g.fillStyle = '#8d7f68'; g.fillRect(0, CY + 36, LW, 2);
      g.fillStyle = '#4a3322'; for (let i = -20 + ((-x * 0.6) % 22 + 22) % 22; i < LW; i += 22) g.fillRect(i, CY + 40, 12, 4);
      if (est.pod.iman > 0 || (datos.niv.iman || 0) > 0) { const r = est.pod.iman > 0 ? 130 : datos.niv.iman * 24; g.strokeStyle = `rgba(255,107,94,${est.pod.iman > 0 ? 0.35 : 0.14})`; g.lineWidth = 1; g.beginPath(); g.arc(x, CY, r, Math.PI, 0); g.stroke(); }
      g.fillStyle = '#5a3a22'; g.fillRect(x - w / 2, CY, w, 24);
      g.fillStyle = '#7a5232'; g.fillRect(x - w / 2, CY, w, 6);
      g.fillStyle = '#3a2414'; g.fillRect(x - w / 2, CY + 15, w, 3);
      g.fillStyle = '#b89968'; g.fillRect(x - w / 2 - 2, CY - 2, 4, 26); g.fillRect(x + w / 2 - 2, CY - 2, 4, 26);
      g.fillStyle = '#d6b27a'; g.fillRect(x - w / 2 - 2, CY - 2, 4, 3); g.fillRect(x + w / 2 - 2, CY - 2, 4, 3);
      g.fillStyle = est.m.acento; g.globalAlpha = 0.9; g.fillRect(x - 6, CY + 8, 12, 5); g.globalAlpha = 1;
      for (const dx of [-w / 2 + 12, w / 2 - 12]) { g.save(); g.translate(x + dx, CY + 30); g.rotate(est.rueda * (dx < 0 ? 1 : 1)); g.fillStyle = '#1c1c24'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.fillStyle = '#8d7f68'; g.fillRect(-1, -6, 2, 12); g.fillRect(-6, -1, 12, 2); g.restore(); }
      if (est.escudo) { const T = performance.now() / 1000; g.strokeStyle = `rgba(120,190,255,${0.55 + 0.25 * Math.sin(T * 6)})`; g.lineWidth = 2; g.fillStyle = 'rgba(77,155,232,.13)'; g.beginPath(); g.ellipse(x, CY + 10, w / 2 + 12, 30, 0, 0, 7); g.fill(); g.stroke(); }
    }
    function dibujarJefe() {
      const j = est.jefe; if (!j) return; const m = est.m, [c1, c2, c3] = m.piedra;
      g.save(); g.translate(j.x + (j.golpe > 0 ? (rr() - 0.5) * 6 : 0), j.y);
      if (j.muerte > 0) g.globalAlpha = Math.max(0.2, j.muerte / 1.8);
      g.fillStyle = c2; g.fillRect(-40, -34, 80, 68); g.fillStyle = c1; g.fillRect(-40, -34, 80, 14); g.fillRect(-52, -14, 14, 40); g.fillRect(38, -14, 14, 40);
      g.fillStyle = c3; g.fillRect(-40, -34, 20, 5); g.fillRect(-52, -14, 14, 5); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(-40, 24, 80, 10);
      g.fillStyle = '#12101a'; g.fillRect(-26, -16, 16, 14); g.fillRect(10, -16, 16, 14);
      g.fillStyle = j.golpe > 0 ? '#fff' : m.ojos; g.shadowColor = m.ojos; g.shadowBlur = 10; g.fillRect(-23, -13, 10, 8); g.fillRect(13, -13, 10, 8); g.shadowBlur = 0;
      g.fillStyle = '#12101a'; g.fillRect(-20, 10, 40, 8); g.fillStyle = c3; for (let i = -16; i < 18; i += 8) g.fillRect(i, 10, 4, 4);
      g.restore(); g.globalAlpha = 1;
      if (j.muerte <= 0) { const w = 140, x = (LW - w) / 2, y = 40; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x - 2, y - 2, w + 4, 11); g.fillStyle = '#ff6b5e'; g.fillRect(x, y, w * Math.max(0, j.hp / j.hpMax), 7); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y, w * Math.max(0, j.hp / j.hpMax), 2); g.fillStyle = '#fff'; g.font = '700 9px Figtree, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(m.jefe, LW / 2, y - 4); }
    }
    function dibujarItem(it) {
      g.save(); g.translate(it.x, it.y);
      const gl = GLOW[it.tipo];
      if (gl) { g.globalCompositeOperation = 'lighter'; g.drawImage(brillo(gl, 24), -24, -24, 48, 48); g.globalCompositeOperation = 'source-over'; }
      if (it.tipo === 'fuego') { g.globalAlpha = 0.5; g.fillStyle = '#ff8a2b'; g.fillRect(-4, -26, 8, 18); g.globalAlpha = 1; }
      if (it.tipo === 'gema' || it.tipo === 'rara' || it.tipo === 'diamante' || it.tipo === 'cristal') g.rotate(Math.sin(it.fase) * 0.22);
      else if (it.tipo === 'roca') g.rotate(it.fase * 0.5);
      const s = it.tipo === 'orbe' ? 1.1 : it.tipo === 'diamante' ? 1.1 : 1;
      g.drawImage(spr(it.tipo), -20 * s, -20 * s, 40 * s, 40 * s);
      if (it.tipo === 'dinamita' && Math.sin(it.mecha * 14) > 0) { g.fillStyle = '#ffd23f'; g.fillRect(3, -22, 4, 4); }
      g.restore();
    }
    function hud() {
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(LW / 2 - 52, 5, 104, 22);
      g.fillStyle = '#fff'; g.font = '600 18px Grenze, Georgia, serif'; g.fillText(String(est.puntos), LW / 2, 22);
      for (let i = 0; i < est.vmax + 1; i++) { if (i >= est.vidas && i >= est.vmax) break; g.fillStyle = i < est.vidas ? '#ff5468' : 'rgba(255,255,255,.2)'; g.fillRect(8 + i * 15, 9, 10, 8); g.fillRect(10 + i * 15, 17, 6, 3); }
      const m = mult();
      if (est.combo > 0) {
        g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(8, 34, 70, 16);
        g.fillStyle = '#ffd36a'; g.font = '700 11px Figtree, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(`Combo ${est.combo}  x${m}`, 12, 46);
        const dur = 2.4 + 0.45 * (datos.niv.combo || 0); g.fillStyle = '#ffb347'; g.fillRect(8, 50, 70 * Math.max(0, est.comboT / dur), 3);
      }
      let y = 58; g.font = '700 10px Figtree, system-ui, sans-serif';
      for (const [k, c, n] of [['iman', '#ff6b5e', 'Imán'], ['doble', '#ffd36a', 'x2'], ['lento', '#a58bff', 'Lento']]) if (est.pod[k] > 0) { g.textAlign = 'left'; g.fillStyle = c; g.fillRect(8, y, 5 + 40 * Math.min(1, est.pod[k] / 8), 4); g.fillText(n, 56, y + 5); y += 11; }
      if (est.banner) { const b = est.banner, a = Math.min(1, b.t / 0.4, (b.dur - b.t) / 0.25 + 0.01); g.globalAlpha = Math.max(0, Math.min(1, a)); g.textAlign = 'center'; g.font = '600 19px Grenze, Georgia, serif'; const w = g.measureText(b.txt).width + 24; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(LW / 2 - w / 2, LH * 0.32 - 22, w, 32); g.fillStyle = b.color || '#ffd38a'; g.fillText(b.txt, LW / 2, LH * 0.32); g.globalAlpha = 1; }
    }
    function dibujar() {
      const sx = est.sacudida > 0 ? (rr() - 0.5) * 9 * Math.min(1, est.sacudida * 3) : 0, sy = est.sacudida > 0 ? (rr() - 0.5) * 6 * Math.min(1, est.sacudida * 3) : 0;
      g.save(); g.translate(sx, sy);
      dibujarFondo(); dibujarJefe();
      for (const it of est.items) dibujarItem(it);
      dibujarCarreta();
      for (const c of est.parts) { g.globalAlpha = Math.max(0, Math.min(1, c.v * 2)); g.fillStyle = c.color; g.fillRect(c.x, c.y, c.s, c.s); }
      g.globalAlpha = 1;
      g.textAlign = 'center'; for (const tx of est.textos) { g.globalAlpha = Math.max(0, Math.min(1, tx.v * 2)); g.font = `600 ${tx.tam}px Grenze, Georgia, serif`; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(tx.txt, tx.x + 1, tx.y + 1); g.fillStyle = tx.color; g.fillText(tx.txt, tx.x, tx.y); }
      g.globalAlpha = 1; g.restore();
      if (est.flash > 0) { g.globalAlpha = est.flash * 1.3; g.fillStyle = est.flashC; g.fillRect(0, 0, LW, LH); g.globalAlpha = 1; }
      if (est.jugando || est.t > 0) hud();
      if (est.jugando && !est.pausa) { /* nada */ }
    }

    // ----- Bucle y entrada -----
    function bucle(ahora) {
      if (!vivo) return;
      raf = requestAnimationFrame(bucle);
      const dt = Math.min(0.05, ultimo ? (ahora - ultimo) / 1000 : 0.016); ultimo = ahora;
      if (document.hidden) { if (est.jugando && !est.pausa) pausar(); return; }
      paso(dt); dibujar();
    }
    function mover(e) {
      const r = cv.getBoundingClientRect();
      est.objetivo = Math.max(ancho() / 2, Math.min(LW - ancho() / 2, (e.clientX - r.left) * (LW / r.width)));
    }
    cv.addEventListener('pointerdown', (e) => { try { cv.setPointerCapture(e.pointerId); } catch { /* sin captura */ } mover(e); });
    cv.addEventListener('pointermove', mover);
    function pausar() {
      if (!est.jugando || est.pausa) return;
      est.pausa = true; limpiarVelo(); ctrl.hidden = true;
      const caj = el('div', 'ag-menu'); caj.append(el('h3', '', 'Pausa'), el('p', 'ag-sub', `${est.puntos} puntos`));
      caj.append(boton('Continuar', 'btn-madera chico', () => { est.pausa = false; velo.hidden = true; ctrl.hidden = false; }), boton('Salir al menú', 'btn-vidrio', () => { est.pausa = false; abandonar(); }));
      velo.append(caj);
    }
    function abandonar() {   // salir a mitad de partida guarda lo ganado hasta ahora
      est.vidas = 0; terminar();
    }
    bPausa.addEventListener('click', () => { Son.clic(); pausar(); });
    bSon.addEventListener('click', () => { const m = Son.alternar(); bSon.textContent = m ? '♪̸' : '♪'; Son.clic(); });

    pantallaMenu();
    raf = requestAnimationFrame(bucle);
    return {
      destruir() { vivo = false; cancelAnimationFrame(raf); clearInterval(reloj); if (est.jugando && est.puntos > 0) { const d = leer(); d.tot.gemas += est.gemas; d.gemas += Math.floor(est.base * 0.6); guardarDatos(d); if (est.puntos > AX.leer('mejor.atrapa', 0)) AX.guardar('mejor.atrapa', est.puntos); } },
      _estado: () => est, _paso: paso, _empezar: empezar, _datos: () => datos, _recoger: recoger, _nuevo: nuevo, _jefe: sacarJefe, _terminar: terminar, _menu: pantallaMenu, _tienda: pantallaTienda, _cv: cv
    };
  }

  window.Atrapagemas = { crear, resumen, Son, MUNDOS, MEJORAS, mejor: () => { const m = AX.leer('mejor.atrapa', 0); const r = resumen(); return m ? `Récord: ${m} · ${r.mundosAtrapa} de 4 mundos` : 'Sin récord'; } };
})();
