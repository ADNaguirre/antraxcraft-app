// Gemas de Antrax: juego de combinar gemas por niveles (tres en línea).
// Objetivos: sumar puntos, juntar gemas de un color o romper telarañas. Gemas especiales y combinaciones.
// Progreso en localStorage "antrax.candy2".
(() => {
  'use strict';
  const { el } = AX;
  const COLS = 7, FILAS = 8, LW = 300, CEL = LW / COLS;
  const TIPOS = [
    { n: 'Diamante', c: '#46d6e0', o: '#136a80', luz: '#c8fbff' },
    { n: 'Esmeralda', c: '#35d070', o: '#0f6a38', luz: '#c6ffd9' },
    { n: 'Redstone', c: '#ff4d5e', o: '#8a1626', luz: '#ffc2c8' },
    { n: 'Oro', c: '#ffc83d', o: '#8a5e08', luz: '#fff0b0' },
    { n: 'Lapislázuli', c: '#4d7cff', o: '#1a2f8a', luz: '#c5d4ff' },
    { n: 'Amatista', c: '#b36bff', o: '#58208a', luz: '#e6ccff' }
  ];
  const FONDOS = [['#1a1230', '#2e1c4a'], ['#10242e', '#1c3d4a'], ['#2e1414', '#4a2a1c'], ['#15142e', '#2a2058']];
  const MAX_NIVEL = 60;
  const ELOGIOS = ['', '', '¡Bien!', '¡Genial!', '¡Increíble!', '¡Espectacular!', '¡Leyenda!'];

  // ---------- Niveles ----------
  const META_PUNTOS = [600, 660, 750, 750, 870, 990, 1080, 1230, 1290, 1380, 1500, 1560, 1650, 1830, 1890, 2100, 2250, 2250, 2370, 2490], META_COLOR = [10, 10, 10, 10, 12, 12, 15, 15, 16, 18, 20, 21, 22, 24, 24, 27, 27, 29, 29, 32], SEMILLA_TELA = [0, 0, 5, 2, 39, 21, 37, 34, 24, 2, 10, 0, 0, 0, 6, 1, 2, 12, 13, 8];
  function nivelDef(n) {
    // Los movimientos suben con la dificultad. Metas y telarañas salen de simular cada nivel: un jugador normal
    // gana casi siempre los primeros y unas 2 de cada 3 veces los últimos, y le sobran unos 5 movimientos en los primeros.
    const colores = n < 4 ? 4 : n < 10 ? 5 : 6, i = Math.min(19, Math.floor((n - 1) / 3));
    const movs = Math.round(8 + 26 * Math.pow((n - 1) / 59, 0.7));
    const tipo = ['puntos', 'color', 'telas'][(n - 1) % 3];
    const d = { n, colores, movs, tipo, fondo: Math.floor((n - 1) / 5) % FONDOS.length };
    if (tipo === 'puntos') d.meta = META_PUNTOS[i];
    else if (tipo === 'color') { d.color = (n * 7) % colores; d.meta = META_COLOR[i]; }
    else {
      d.meta = 4 + Math.round(20 * (n - 3) / 57);
      const r = AX.rng(n * 7919 + 13 + SEMILLA_TELA[i] * 101), cel = new Set();   // nunca en la orilla: ahí casi no se pueden romper
      while (cel.size < d.meta) { const k = Math.floor(r() * COLS * FILAS), f = Math.floor(k / COLS), c = k % COLS; if (f > 0 && f < FILAS - 1 && c > 0 && c < COLS - 1) cel.add(k); }
      d.telas = [...cel];
    }
    return d;
  }
  const textoMeta = (d) => d.tipo === 'puntos' ? `Suma ${d.meta} puntos` : d.tipo === 'color' ? `Junta ${d.meta} gemas: ${TIPOS[d.color].n}` : `Rompe ${d.meta} telarañas`;

  // ---------- Progreso ----------
  const base = () => ({ ok: 0, est: {}, esp: 0, cas: 0, total: 0 });
  const leer = () => { const d = AX.leer('candy2', null) || base(); d.est = d.est || {}; return d; };
  const guardar = (d) => AX.guardar('candy2', d);
  function resumen() {
    const d = leer();
    return { nivelCandy: d.ok, estrellasCandy: Object.values(d.est).reduce((a, b) => a + b, 0), especialesCandy: d.esp, cascadaCandy: d.cas };
  }

  // ---------- Sprites ----------
  const SPR = {};
  function sprite(t, e) {
    const k = t + '|' + e; if (SPR[k]) return SPR[k];
    const S = 48, c = document.createElement('canvas'); c.width = c.height = S * 2; const x = c.getContext('2d'); x.scale(2, 2); x.translate(S / 2, S / 2);
    const ti = TIPOS[t] || TIPOS[0];
    if (e === 'c') {
      const gr = x.createRadialGradient(-4, -4, 2, 0, 0, 17); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, '#ffd36a'); gr.addColorStop(0.7, '#ff6bd5'); gr.addColorStop(1, '#4d7cff');
      x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 17, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); x.fillRect(-1, -17, 2, 7); x.restore(); }
      return (SPR[k] = c);
    }
    const g = x.createLinearGradient(0, -17, 0, 17); g.addColorStop(0, ti.luz); g.addColorStop(0.35, ti.c); g.addColorStop(1, ti.o);
    x.fillStyle = g; x.strokeStyle = ti.o; x.lineWidth = 2; x.lineJoin = 'round';
    x.beginPath();
    if (t === 0) { x.moveTo(0, -17); x.lineTo(15, -4); x.lineTo(0, 17); x.lineTo(-15, -4); }
    else if (t === 1) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; x.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); } }
    else if (t === 2) { x.arc(0, 1, 15, 0, 7); }
    else if (t === 3) { x.moveTo(-14, -14); x.lineTo(14, -14); x.lineTo(17, 0); x.lineTo(14, 14); x.lineTo(-14, 14); x.lineTo(-17, 0); }
    else if (t === 4) { x.moveTo(-15, -15); x.lineTo(15, -15); x.lineTo(15, 15); x.lineTo(-15, 15); }
    else { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 2; x.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); } }
    x.closePath(); x.fill(); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.moveTo(-9, -9); x.lineTo(-2, -12); x.lineTo(-5, -5); x.lineTo(-10, -2); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-8, 4); x.lineTo(0, -4); x.lineTo(8, 4); x.stroke();
    if (e === 'h' || e === 'v') {
      x.save(); if (e === 'v') x.rotate(Math.PI / 2); x.fillStyle = 'rgba(255,255,255,.92)'; x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 1;
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 5, -6); x.lineTo(s * 14, 0); x.lineTo(s * 5, 6); x.closePath(); x.fill(); x.stroke(); }
      x.fillRect(-3, -2, 6, 4); x.restore();
    } else if (e === 'b') {
      x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.arc(0, 0, 11, 0, 7); x.stroke();
      x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2); x.fillRect(-1.5, -17, 3, 7); x.restore(); }
    }
    return (SPR[k] = c);
  }

  // ---------- Juego ----------
  function crear(cuerpo, marco) {
    const LH = Math.max(470, Math.min(760, AX.alturaLogica ? AX.alturaLogica(cuerpo, LW) : 470)), TOP = 104 + Math.round((LH - 470) * 0.4);   // el campo usa todo el alto disponible
    const Son = window.Atrapagemas ? window.Atrapagemas.Son : null;
    const sfx = (f, d, t, v, f2, r) => { if (Son && Son.tono && !Son.mudo()) { Son.abrir(); Son.tono(f, d, t, v, f2, r); } };
    const cv = el('canvas', 'atrapa-cv'); cv.width = LW * 2; cv.height = LH * 2;
    const g = cv.getContext('2d'); g.scale(2, 2);
    const caja = el('div', 'atrapa'); caja.append(cv); cuerpo.append(caja);
    if (AX.ajustarCaja) AX.ajustarCaja(caja, cv, cuerpo, LW, LH);
    const velo = el('div', 'atrapa-velo ag-velo'); caja.append(velo);
    const bSon = el('button', 'ag-mini cd-son', Son && Son.mudo() ? '♪̸' : '♪'); bSon.type = 'button'; bSon.hidden = true; caja.append(bSon);

    const rr = AX.rng(Date.now() | 1);
    let vivo = true, raf = 0, ultimo = 0, G = null, tiempos = [], reloj = 0;
    let datos = leer();
    const estrellas = Array.from({ length: 36 }, () => ({ x: rr() * LW, y: rr() * LH, v: 3 + rr() * 9, f: rr() * 6 }));

    // --- utilidades de tablero
    const key = (r, c) => r * COLS + c;
    const pos = (r, c) => [c * CEL + CEL / 2, TOP + r * CEL + CEL / 2];
    function nuevaGema(r, c, t, desdeArriba = 0) {
      const [x, y] = pos(r, c);
      return { t, e: '', x, y: desdeArriba ? y - desdeArriba : y, tx: x, ty: y, vy: 0, esc: 1, muere: 0, flash: 0, r, c };
    }
    const tipoAzar = () => Math.floor(rr() * G.def.colores);
    function llenarSinCombos() {
      G.tab = Array.from({ length: FILAS }, () => Array(COLS).fill(null));
      for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLS; c++) {
        let t, n = 0;
        do { t = tipoAzar(); n++; } while (n < 30 && ((c >= 2 && G.tab[r][c - 1].t === t && G.tab[r][c - 2].t === t) || (r >= 2 && G.tab[r - 1][c].t === t && G.tab[r - 2][c].t === t)));
        G.tab[r][c] = nuevaGema(r, c, t);
      }
    }
    const celda = (r, c) => (r >= 0 && r < FILAS && c >= 0 && c < COLS ? G.tab[r][c] : null);
    function rachas() {
      const out = [];
      for (let r = 0; r < FILAS; r++) { let c = 0; while (c < COLS) { const a = G.tab[r][c]; if (!a || a.t < 0) { c++; continue; } let k = c + 1; while (k < COLS && G.tab[r][k] && G.tab[r][k].t === a.t) k++; if (k - c >= 3) out.push({ dir: 'h', cel: Array.from({ length: k - c }, (_, i) => [r, c + i]) }); c = k; } }
      for (let c = 0; c < COLS; c++) { let r = 0; while (r < FILAS) { const a = G.tab[r][c]; if (!a || a.t < 0) { r++; continue; } let k = r + 1; while (k < FILAS && G.tab[k][c] && G.tab[k][c].t === a.t) k++; if (k - r >= 3) out.push({ dir: 'v', cel: Array.from({ length: k - r }, (_, i) => [r + i, c]) }); r = k; } }
      return out;
    }
    function hayJugada() {
      for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLS; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
        const r2 = r + dr, c2 = c + dc; if (r2 >= FILAS || c2 >= COLS) continue;
        const a = G.tab[r][c], b = G.tab[r2][c2]; if (!a || !b) continue;
        if (a.e === 'c' || b.e === 'c' || (a.e && b.e)) return [[r, c], [r2, c2]];
        G.tab[r][c] = b; G.tab[r2][c2] = a; const ok = rachas().length > 0; G.tab[r][c] = a; G.tab[r2][c2] = b;
        if (ok) return [[r, c], [r2, c2]];
      }
      return null;
    }

    // --- espera basada en el reloj del juego
    const esperar = (s) => new Promise((res) => tiempos.push({ t: s, res }));
    const asentado = () => new Promise((res) => { const f = () => { if (!vivo) return res(); if (todoQuieto()) res(); else tiempos.push({ t: 0, res: f, poll: true }); }; f(); });
    function todoQuieto() { for (const fila of G.tab) for (const q of fila) if (q && (Math.abs(q.x - q.tx) > 0.6 || Math.abs(q.y - q.ty) > 0.6 || q.vy)) return false; return true; }

    // --- partículas y textos
    function chispas(x, y, color, n = 8, f = 120) { for (let i = 0; i < n; i++) G.parts.push({ x, y, vx: (rr() - 0.5) * f, vy: (rr() - 0.7) * f, v: 0.45 + rr() * 0.3, color, s: 2 + rr() * 2.5 }); }
    function texto(x, y, txt, color = '#fff', tam = 13) { G.textos.push({ x, y, txt, color, tam, v: 0.9 }); }
    function banner(txt, color) { G.banner = { txt, t: 1.3, dur: 1.3, color }; }

    // --- reglas
    function sumar(n) { G.puntos += n; }
    function metaCumplida() { const d = G.def; return d.tipo === 'puntos' ? G.puntos >= d.meta : G.cuenta >= d.meta; }
    function todasClaves() { const s = new Set(); for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLS; c++) if (G.tab[r][c]) s.add(key(r, c)); return s; }
    function expandir(inicio) {
      const set = new Set(inicio), cola = [...inicio], hecho = new Set();
      while (cola.length) {
        const k = cola.pop(); if (hecho.has(k)) continue; hecho.add(k);
        const r = Math.floor(k / COLS), c = k % COLS, q = G.tab[r][c]; if (!q || !q.e) continue;
        const sumaK = (kk) => { if (!set.has(kk)) { set.add(kk); cola.push(kk); } };
        if (q.e === 'h') for (let i = 0; i < COLS; i++) sumaK(key(r, i));
        else if (q.e === 'v') for (let i = 0; i < FILAS; i++) sumaK(key(i, c));
        else if (q.e === 'b') for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (celda(r + dr, c + dc)) sumaK(key(r + dr, c + dc));
        else if (q.e === 'c') { const cnt = {}; for (const fila of G.tab) for (const o of fila) if (o && o.t >= 0) cnt[o.t] = (cnt[o.t] || 0) + 1; const mejor = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; for (let i = 0; i < FILAS; i++) for (let j = 0; j < COLS; j++) { const o = G.tab[i][j]; if (o && String(o.t) === mejor) sumaK(key(i, j)); } }
      }
      return set;
    }
    async function limpiar(claves, crearMapa, cascada) {
      const todo = expandir(claves);
      for (const k of crearMapa.keys()) todo.delete(k);
      let n = 0, esp = 0;
      for (const k of todo) {
        const r = Math.floor(k / COLS), c = k % COLS, q = G.tab[r][c]; if (!q) continue;
        q.muere = 0.0001; n++; if (q.e) esp++;
        sumar(10 * Math.max(1, cascada)); if (q.t >= 0 && G.def.tipo === 'color' && q.t === G.def.color) G.cuenta++;
        if (G.tela[k]) { G.tela[k] = 0; if (G.def.tipo === 'telas') G.cuenta++; chispas(q.x, q.y, '#fff', 6, 90); }
        chispas(q.x, q.y, q.t >= 0 ? TIPOS[q.t].c : '#ffd36a', q.e ? 12 : 6);
      }
      if (esp) { sumar(30 * esp); G.sacudida = 0.25; sfx(120, 0.4, 'sawtooth', 0.07, 40); AX.vibrar(30); }
      for (const [k, v] of crearMapa) { const r = Math.floor(k / COLS), c = k % COLS, q = G.tab[r][c]; if (!q) continue; q.e = v.e; if (v.e === 'c') q.t = -1; q.flash = 0.5; G.datos.esp++; chispas(q.x, q.y, '#fff', 12, 160); sfx(880, 0.15, 'triangle', 0.06, 1320); }
      if (cascada >= 2) { const b = ELOGIOS[Math.min(cascada, 6)]; if (b) banner(b, '#ffd36a'); }
      G.datos.cas = Math.max(G.datos.cas, cascada);
      sfx(440 + cascada * 90, 0.12, 'triangle', 0.06, 0, 0); sfx(660 + cascada * 90, 0.14, 'triangle', 0.05, 0, 0.06); AX.vibrar(8);
      marco.info(`${G.puntos} pts`);
      await esperar(0.24);
      for (const k of todo) { const r = Math.floor(k / COLS), c = k % COLS; G.tab[r][c] = null; }
      caer(); await asentado();
      return n;
    }
    function caer() {
      for (let c = 0; c < COLS; c++) {
        let escribir = FILAS - 1;
        for (let r = FILAS - 1; r >= 0; r--) { const q = G.tab[r][c]; if (q) { if (r !== escribir) { G.tab[escribir][c] = q; G.tab[r][c] = null; } q.r = escribir; q.c = c; const [x, y] = pos(escribir, c); q.tx = x; q.ty = y; escribir--; } }
        let k = 0;
        for (let r = escribir; r >= 0; r--) { k++; const q = nuevaGema(r, c, tipoAzar(), (k + 1) * CEL * 1.05 + 4); G.tab[r][c] = q; }
      }
    }
    async function resolver(a, b, cascada0 = 0) {
      let cas = cascada0;
      for (;;) {
        const rs = rachas(); if (!rs.length) break;
        cas++;
        const marcadas = new Set(), crearMapa = new Map();
        const pivote = (run) => { for (const p of [b, a]) if (p && run.cel.some(([r, c]) => r === p[0] && c === p[1])) return p; return run.cel[Math.floor(run.cel.length / 2)]; };
        for (const run of rs) for (const [r, c] of run.cel) marcadas.add(key(r, c));
        for (const run of rs) { if (run.cel.length >= 5) { const p = pivote(run); crearMapa.set(key(p[0], p[1]), { e: 'c' }); } }
        const hs = rs.filter((x) => x.dir === 'h'), vs = rs.filter((x) => x.dir === 'v');
        for (const h of hs) for (const v of vs) for (const [r, c] of h.cel) if (v.cel.some(([r2, c2]) => r2 === r && c2 === c) && !crearMapa.has(key(r, c))) crearMapa.set(key(r, c), { e: 'b' });
        for (const run of rs) if (run.cel.length === 4) { const p = pivote(run); const kk = key(p[0], p[1]); if (!crearMapa.has(kk)) crearMapa.set(kk, { e: run.dir === 'h' ? 'h' : 'v' }); }
        for (const kk of crearMapa.keys()) marcadas.add(kk);
        await limpiar(marcadas, crearMapa, cas);
        a = b = null;
        if (!vivo) return cas;
      }
      return cas;
    }
    // Combinaciones con gemas especiales
    function combinacion(X, Y) {
      const kx = key(X.r, X.c), ky = key(Y.r, Y.c);
      if (X.e === 'c' || Y.e === 'c') {
        const cb = X.e === 'c' ? X : Y, otro = cb === X ? Y : X, set = new Set([kx, ky]);
        cb.e = '';
        if (otro.e === 'c') { otro.e = ''; return todasClaves(); }
        for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLS; c++) { const q = G.tab[r][c]; if (q && q.t === otro.t) { if (otro.e) q.e = otro.e; set.add(key(r, c)); } }
        return set;
      }
      if (X.e && Y.e) {
        const set = new Set([kx, ky]), cr = Y.r, cc = Y.c, ex = X.e, ey = Y.e; X.e = ''; Y.e = '';
        if (ex === 'b' && ey === 'b') { for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) if (celda(cr + dr, cc + dc)) set.add(key(cr + dr, cc + dc)); return set; }
        const ancho = (ex === 'b' || ey === 'b') ? 1 : 0;
        for (let d = -ancho; d <= ancho; d++) { for (let i = 0; i < COLS; i++) if (celda(cr + d, i)) set.add(key(cr + d, i)); for (let i = 0; i < FILAS; i++) if (celda(i, cc + d)) set.add(key(i, cc + d)); }
        return set;
      }
      return null;
    }
    function ponerPos(q, r, c) { q.r = r; q.c = c; const [x, y] = pos(r, c); q.tx = x; q.ty = y; }
    async function intentar(a, b) {
      if (!G || G.ocupado || G.fin || G.movs <= 0) return false;
      const [r1, c1] = a, [r2, c2] = b, A = celda(r1, c1), B = celda(r2, c2);
      if (!A || !B || Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return false;
      G.ocupado = true; G.sel = null; G.pista = 0; G.inactivo = 0;
      G.tab[r1][c1] = B; G.tab[r2][c2] = A; ponerPos(B, r1, c1); ponerPos(A, r2, c2);
      sfx(520, 0.06, 'square', 0.03);
      await asentado();
      const comb = combinacion(B, A);   // B está ahora en a, A (la que movió el jugador) en b
      const rs = comb ? [] : rachas();
      if (!comb && !rs.length) {   // jugada inválida: se regresa
        G.tab[r1][c1] = A; G.tab[r2][c2] = B; ponerPos(A, r1, c1); ponerPos(B, r2, c2); G.mal = 0.3; sfx(200, 0.15, 'sawtooth', 0.04, 140);
        await asentado(); G.ocupado = false; return false;
      }
      G.movs--; G.cuenta0 = G.cuenta;
      let cas = 0;
      if (comb) { cas = 1; await limpiar(comb, new Map(), 1); }
      cas = await resolver(b, a, cas);
      if (!vivo) return true;
      await despues(cas);
      return true;
    }
    async function despues(cas) {
      if (cas >= 4) { banner(ELOGIOS[Math.min(cas, 6)], '#ffd36a'); }
      if (metaCumplida()) { await ganar(); return; }
      if (G.movs <= 0) { perder(); return; }
      if (!hayJugada()) { banner('Sin jugadas: barajando', '#8ff3ff'); sfx(300, 0.3, 'triangle', 0.05, 600); await esperar(0.7); barajar(); await asentado(); let rs = rachas(); if (rs.length) { await resolver(null, null, 0); if (metaCumplida()) { await ganar(); return; } if (G.movs <= 0) { perder(); return; } } }
      G.ocupado = false;
    }
    function barajar() {
      const gemas = []; for (const fila of G.tab) for (const q of fila) if (q) gemas.push(q);
      let intentos = 0;
      do {
        for (let i = gemas.length - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); [gemas[i], gemas[j]] = [gemas[j], gemas[i]]; }
        let i = 0; for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLS; c++) { G.tab[r][c] = gemas[i++]; }
        intentos++;
      } while (intentos < 80 && (rachas().length || !hayJugada()));
      for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLS; c++) ponerPos(G.tab[r][c], r, c);
    }
    async function ganar() {
      G.fin = true; G.ocupado = true;
      // Movimientos que sobran: cada uno vuelve una gema especial y la activa
      const sobra = G.movs;
      banner('¡Nivel superado!', '#7dffa8'); sfx(523, 0.2, 'triangle', 0.07); sfx(784, 0.3, 'triangle', 0.07, 0, 0.15); AX.vibrar([30, 30, 60]);
      await esperar(0.5);
      // Todos a la vez, para no hacer esperar: hasta 8 gemas se vuelven especiales y estallan juntas; el resto solo da puntos.
      const cand = []; for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLS; c++) if (G.tab[r][c] && !G.tab[r][c].e && G.tab[r][c].t >= 0) cand.push([r, c]);
      const claves = new Set(); sumar(50 * G.movs);
      while (G.movs > 0 && vivo) {
        G.movs--; if (claves.size >= 8 || !cand.length) continue;
        const [r, c] = cand.splice(Math.floor(rr() * cand.length), 1)[0], q = G.tab[r][c]; q.e = rr() < 0.5 ? 'h' : 'v'; q.flash = 0.4; claves.add(key(r, c));
        sfx(620 + claves.size * 60, 0.06, 'triangle', 0.04); await esperar(0.07);
      }
      if (claves.size && vivo) { await esperar(0.15); await limpiar(claves, new Map(), 1); if (vivo) await resolver(null, null, 0); }
      const est = estrellasDe(sobra / G.def.movs);
      const d = leer(); d.ok = Math.max(d.ok, G.def.n); d.est[G.def.n] = Math.max(d.est[G.def.n] || 0, est); d.esp += G.datos.esp; d.cas = Math.max(d.cas, G.datos.cas); d.total++;
      guardar(d); datos = d;
      if (window.Trofeos) setTimeout(() => Trofeos.revisar(), 0);
      const r = cv.getBoundingClientRect(); AX.confeti(r.left + r.width / 2, r.top + 120);
      pantallaFin(true, est, sobra);
    }
    const estrellasDe = (ratio) => ratio >= 0.3 ? 3 : ratio >= 0.12 ? 2 : 1;
    function perder() {
      G.fin = true; G.ocupado = true; sfx(300, 0.5, 'sawtooth', 0.06, 100);
      const d = leer(); d.esp += G.datos.esp; d.cas = Math.max(d.cas, G.datos.cas); guardar(d); datos = d;
      if (window.Trofeos) setTimeout(() => Trofeos.revisar(), 0);
      pantallaFin(false, 0, 0);
    }

    // --- pantallas
    function limpiarVelo() { velo.replaceChildren(); velo.hidden = false; bSon.hidden = true; velo.scrollTop = 0; }
    const boton = (txt, clase, f) => { const b = el('button', clase, txt); b.type = 'button'; b.addEventListener('click', () => { sfx(700, 0.05, 'square', 0.03); f(); }); return b; };
    const estrellasTxt = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
    function pantallaMenu() {
      G = null; limpiarVelo(); marco.info(''); datos = leer();
      const caj = el('div', 'ag-menu');
      caj.append(el('h3', '', 'Gemas de Antrax'), el('p', 'ag-sub', 'Junta tres o más gemas iguales. Con cuatro o más creas gemas especiales. Cumple el objetivo antes de que se acaben tus movimientos.'));
      const sig = Math.min(MAX_NIVEL, datos.ok + 1);
      caj.append(boton(`Jugar nivel ${sig}`, 'btn-madera', () => preNivel(sig)));
      const rej = el('div', 'cd-niveles');
      for (let n = 1; n <= MAX_NIVEL; n++) {
        const ok = n <= datos.ok + 1, b = el('button', 'cd-nv' + (ok ? '' : ' bloq') + (n === sig ? ' sig' : ''));
        b.type = 'button'; b.disabled = !ok; b.append(el('b', '', String(n)), el('small', '', ok ? estrellasTxt(datos.est[n] || 0) : '···'));
        b.addEventListener('click', () => { sfx(700, 0.05, 'square', 0.03); preNivel(n); }); rej.append(b);
      }
      caj.append(rej);
      const r = resumen(); caj.append(el('p', 'ag-tot', `Nivel ${r.nivelCandy} superado · ${r.estrellasCandy} estrellas · ${r.especialesCandy} gemas especiales creadas`));
      velo.append(caj);
    }
    function preNivel(n) {
      const d = nivelDef(n); limpiarVelo();
      const caj = el('div', 'ag-menu ag-fin');
      caj.append(el('h3', '', `Nivel ${n}`), el('div', 'ag-puntos cd-meta', textoMeta(d)), el('p', 'ag-sub', `${d.movs} movimientos · ${d.colores} tipos de gema`));
      if (d.tipo === 'color') { const i = el('div', 'cd-ico'); i.append(sprite(d.color, '')); i.firstChild.style.width = '56px'; caj.append(i); }
      if (d.tipo === 'telas') caj.append(el('p', 'ag-sub', 'Combina las gemas que están sobre telarañas para romperlas.'));
      caj.append(boton('¡Jugar!', 'btn-madera', () => empezar(n)), boton('Menú', 'btn-vidrio', pantallaMenu));
      velo.append(caj);
    }
    function pantallaFin(gano, est, sobra) {
      limpiarVelo(); marco.info(`${G.puntos} pts`);
      const caj = el('div', 'ag-menu ag-fin');
      caj.append(el('h3', '', gano ? '¡Nivel superado!' : 'Sin movimientos'));
      if (gano) caj.append(el('div', 'cd-estrellas', estrellasTxt(est)));
      caj.append(el('div', 'ag-puntos', String(G.puntos)), el('p', 'ag-sub', textoMeta(G.def) + (gano ? '' : ` · llevabas ${G.def.tipo === 'puntos' ? G.puntos : G.cuenta}`)));
      if (gano && sobra) caj.append(el('p', 'ag-sub', `Movimientos sobrantes: ${sobra}`));
      const n = G.def.n;
      if (gano && n < MAX_NIVEL) caj.append(boton('Siguiente nivel', 'btn-madera', () => preNivel(n + 1)));
      const fila = el('div', 'ag-fila'); fila.append(boton(gano ? 'Repetir' : 'Reintentar', gano ? 'btn-vidrio' : 'btn-madera chico', () => empezar(n)), boton('Menú', 'btn-vidrio', pantallaMenu));
      caj.append(fila); velo.append(caj);
    }
    function empezar(n) {
      const def = nivelDef(n);
      G = { def, movs: def.movs, puntos: 0, cuenta: 0, tab: null, tela: {}, parts: [], textos: [], banner: null, ocupado: true, fin: false, sel: null, sacudida: 0, mal: 0, inactivo: 0, pista: 0, datos: { esp: 0, cas: 0 }, t: 0 };
      llenarSinCombos(); if (def.telas) for (const k of def.telas) G.tela[k] = 1;
      let t = 0; while (!hayJugada() && t++ < 50) llenarSinCombos();
      for (const fila of G.tab) for (const q of fila) { q.y -= 360 + rr() * 80; q.vy = 0; }
      velo.hidden = true; bSon.hidden = false; marco.info(`Nivel ${n}`);
      sfx(440, 0.1, 'triangle', 0.05, 660);
      asentado().then(() => { if (G && G.def === def) G.ocupado = false; });
    }

    // --- dibujo
    function dibujar() {
      const d = G ? G.def : { fondo: 0 }, [c1, c2] = FONDOS[d.fondo];
      const f = g.createLinearGradient(0, 0, 0, LH); f.addColorStop(0, c1); f.addColorStop(1, c2); g.fillStyle = f; g.fillRect(0, 0, LW, LH);
      const T = performance.now() / 1000; g.fillStyle = '#fff';
      for (const e of estrellas) { g.globalAlpha = 0.2 + 0.4 * Math.abs(Math.sin(T + e.f)); g.fillRect(e.x, e.y, 1.5, 1.5); } g.globalAlpha = 1;
      if (!G) return;
      const sx = G.sacudida > 0 ? (rr() - 0.5) * 7 : 0, sy = G.sacudida > 0 ? (rr() - 0.5) * 5 : 0;
      g.save(); g.translate(sx, sy);
      // tablero
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, TOP - 4, LW, CEL * FILAS + 8);
      for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLS; c++) { g.fillStyle = (r + c) % 2 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.02)'; g.fillRect(c * CEL, TOP + r * CEL, CEL, CEL); }
      g.save(); g.beginPath(); g.rect(0, TOP - 2, LW, CEL * FILAS + 4); g.clip();
      for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLS; c++) if (G.tela[key(r, c)]) {
        const x = c * CEL, y = TOP + r * CEL; g.fillStyle = 'rgba(220,235,255,.14)'; g.fillRect(x + 1, y + 1, CEL - 2, CEL - 2);
        g.strokeStyle = 'rgba(235,245,255,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(x + CEL - 2, y + CEL - 2); g.moveTo(x + CEL - 2, y + 2); g.lineTo(x + 2, y + CEL - 2); g.moveTo(x + CEL / 2, y + 2); g.lineTo(x + CEL / 2, y + CEL - 2); g.moveTo(x + 2, y + CEL / 2); g.lineTo(x + CEL - 2, y + CEL / 2); g.stroke();
        g.strokeRect(x + 3, y + 3, CEL - 6, CEL - 6);
      }
      const pistaKeys = G.pista > 0 && G.sugerida ? new Set(G.sugerida.map(([r, c]) => key(r, c))) : null;
      for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLS; c++) {
        const q = G.tab[r][c]; if (!q) continue;
        let s = q.esc; if (q.muere > 0) s = Math.max(0, 1 - q.muere / 0.22) * 1.15;
        const sel = G.sel && G.sel[0] === r && G.sel[1] === c, pul = pistaKeys && pistaKeys.has(key(r, c));
        const sc = s * (sel ? 1.12 : 1) * (pul ? 1 + 0.08 * Math.sin(T * 10) : 1), tam = CEL * 1.02 * sc;
        if (sel) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(c * CEL + 2, TOP + r * CEL + 2, CEL - 4, CEL - 4); }
        if (q.e) { g.globalCompositeOperation = 'lighter'; g.fillStyle = q.e === 'c' ? 'rgba(255,200,255,.35)' : 'rgba(255,255,255,.28)'; g.beginPath(); g.arc(q.x, q.y, CEL * 0.52 * (1 + 0.06 * Math.sin(T * 6)), 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }
        g.drawImage(sprite(q.t, q.e), q.x - tam / 2, q.y - tam / 2, tam, tam);
        if (q.flash > 0) { g.globalAlpha = q.flash; g.fillStyle = '#fff'; g.beginPath(); g.arc(q.x, q.y, CEL * 0.45, 0, 7); g.fill(); g.globalAlpha = 1; }
      }
      g.restore();
      for (const p of G.parts) { g.globalAlpha = Math.max(0, Math.min(1, p.v * 2)); g.fillStyle = p.color; g.fillRect(p.x, p.y, p.s, p.s); } g.globalAlpha = 1;
      g.textAlign = 'center';
      for (const tx of G.textos) { g.globalAlpha = Math.max(0, Math.min(1, tx.v * 2)); g.font = `600 ${tx.tam}px Grenze, Georgia, serif`; g.fillStyle = tx.color; g.fillText(tx.txt, tx.x, tx.y); } g.globalAlpha = 1;
      g.restore();
      hud();
      if (G.banner) { const b = G.banner, a = Math.min(1, b.t / 0.3, (b.dur - b.t) / 0.2 + 0.01); g.globalAlpha = Math.max(0, Math.min(1, a)); g.font = '600 22px Grenze, Georgia, serif'; g.textAlign = 'center'; const w = g.measureText(b.txt).width + 28; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(LW / 2 - w / 2, TOP + CEL * 3.2, w, 38); g.fillStyle = b.color || '#ffd38a'; g.fillText(b.txt, LW / 2, TOP + CEL * 3.2 + 27); g.globalAlpha = 1; }
    }
    function hud() {
      const d = G.def; g.textAlign = 'left'; g.fillStyle = '#ffd38a'; g.font = '600 15px Grenze, Georgia, serif'; g.fillText(`Nivel ${d.n}`, 10, 24);
      g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(LW / 2 - 40, 8, 80, 46);
      g.fillStyle = G.movs <= 3 ? '#ff6b5e' : '#fff'; g.font = '600 30px Grenze, Georgia, serif'; g.fillText(String(G.movs), LW / 2, 40);
      g.fillStyle = '#cdbb9c'; g.font = '11px Figtree, system-ui, sans-serif'; g.fillText('movimientos', LW / 2, 51);
      g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = '600 15px Grenze, Georgia, serif'; g.fillText(String(G.puntos), LW - 44, 24);
      // objetivo
      const prog = Math.min(1, (d.tipo === 'puntos' ? G.puntos : G.cuenta) / d.meta);
      g.textAlign = 'left'; g.fillStyle = '#cdbb9c'; g.font = '12px Figtree, system-ui, sans-serif';
      const etq = d.tipo === 'puntos' ? `Puntos: ${G.puntos} / ${d.meta}` : d.tipo === 'color' ? `${TIPOS[d.color].n}: ${Math.min(G.cuenta, d.meta)} / ${d.meta}` : `Telarañas: ${Math.min(G.cuenta, d.meta)} / ${d.meta}`;
      if (d.tipo === 'color') g.drawImage(sprite(d.color, ''), 8, 62, 22, 22);
      g.fillText(etq, d.tipo === 'color' ? 34 : 10, 78);
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(10, 86, LW - 20, 7); g.fillStyle = prog >= 1 ? '#7dffa8' : '#ffb347'; g.fillRect(10, 86, (LW - 20) * prog, 7);
      for (let i = 0; i < 3; i++) { g.fillStyle = prog >= [0.4, 0.7, 1][i] ? '#ffd36a' : 'rgba(255,255,255,.3)'; g.fillRect(10 + (LW - 20) * [0.4, 0.7, 1][i] - 1, 84, 2, 11); }
    }
    function actualizar(dt) {
      for (const e of estrellas) { e.y += e.v * dt; if (e.y > LH) { e.y = 0; e.x = rr() * LW; } }
      if (!G) return;
      G.t += dt; G.sacudida = Math.max(0, G.sacudida - dt);
      for (const p of G.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.v -= dt; } G.parts = G.parts.filter((p) => p.v > 0);
      for (const t of G.textos) { t.y -= 26 * dt; t.v -= dt; } G.textos = G.textos.filter((t) => t.v > 0);
      if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
      for (const fila of G.tab) for (const q of fila) {
        if (!q) continue;
        q.x += (q.tx - q.x) * Math.min(1, dt * 20);
        if (q.y < q.ty - 0.5) { q.vy += 1700 * dt; q.y += q.vy * dt; if (q.y >= q.ty) { q.y = q.ty; q.vy = 0; } } else { q.y += (q.ty - q.y) * Math.min(1, dt * 20); q.vy = 0; if (Math.abs(q.ty - q.y) < 0.6) q.y = q.ty; }
        if (Math.abs(q.tx - q.x) < 0.6) q.x = q.tx;
        if (q.muere > 0) q.muere += dt; if (q.flash > 0) q.flash = Math.max(0, q.flash - dt * 2);
      }
      if (!G.ocupado && !G.fin) { G.inactivo += dt; if (G.inactivo > 6 && !G.pista) { G.sugerida = hayJugada(); G.pista = G.sugerida ? 1 : 0; } }
    }
    function bucle(ahora) {
      if (!vivo) return; raf = requestAnimationFrame(bucle);
      const dt = Math.min(0.05, ultimo ? (ahora - ultimo) / 1000 : 0.016); ultimo = ahora;
      if (document.hidden) return;
      actualizar(dt);
      const lis = tiempos; tiempos = [];
      for (const t of lis) { if (t.poll) { t.res(); continue; } t.t -= dt; if (t.t <= 0) t.res(); else tiempos.push(t); }
      dibujar();
    }

    // --- entrada
    let arrastre = null;
    function celdaEn(e) { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * (LW / r.width), y = (e.clientY - r.top) * (LH / r.height) - TOP; const c = Math.floor(x / CEL), f = Math.floor(y / CEL); return f >= 0 && f < FILAS && c >= 0 && c < COLS ? [f, c] : null; }
    cv.addEventListener('pointerdown', (e) => {
      if (!G || G.ocupado || G.fin) return; try { cv.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
      Son && Son.abrir(); const ce = celdaEn(e); if (!ce) return; G.inactivo = 0; G.pista = 0;
      if (G.sel && Math.abs(G.sel[0] - ce[0]) + Math.abs(G.sel[1] - ce[1]) === 1) { const a = G.sel; G.sel = null; arrastre = null; intentar(a, ce); return; }
      G.sel = ce; arrastre = { x: e.clientX, y: e.clientY, ce };
    });
    cv.addEventListener('pointermove', (e) => {
      if (!arrastre || !G || G.ocupado) return; const r = cv.getBoundingClientRect(), k = LW / r.width, dx = (e.clientX - arrastre.x) * k, dy = (e.clientY - arrastre.y) * k;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 14) return;
      const [f, c] = arrastre.ce, d = Math.abs(dx) > Math.abs(dy) ? [0, Math.sign(dx)] : [Math.sign(dy), 0]; arrastre = null; G.sel = null;
      intentar([f, c], [f + d[0], c + d[1]]);
    });
    const soltar = () => { arrastre = null; }; cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar);
    bSon.addEventListener('click', () => { if (Son) { const m = Son.alternar(); bSon.textContent = m ? '♪̸' : '♪'; } });

    pantallaMenu();
    raf = requestAnimationFrame(bucle);
    return {
      destruir() { vivo = false; cancelAnimationFrame(raf); clearInterval(reloj); tiempos.forEach((t) => t.res()); },
      _cv: cv, _estado: () => G, _nivel: nivelDef, _empezar: empezar, _intentar: intentar, _menu: pantallaMenu,
      _cargar(filas) { // filas: 8 cadenas de 7 dígitos (tipo de gema), "." = al azar
        for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLS; c++) { const ch = filas[r][c]; G.tab[r][c] = nuevaGema(r, c, ch === '.' ? tipoAzar() : +ch); }
      },
      _especial(r, c, e) { G.tab[r][c].e = e; if (e === 'c') G.tab[r][c].t = -1; }, _rachas: () => (G ? rachas().length : 0), _hayJugada: () => hayJugada(), _liberar: () => { G.ocupado = false; }
    };
  }

  window.GemasAntrax = { crear, resumen, nivelDef, mejor: () => { const r = resumen(); return r.nivelCandy ? `Nivel ${r.nivelCandy} · ${r.estrellasCandy} estrellas` : 'Sin jugar'; } };
})();
