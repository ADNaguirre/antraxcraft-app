// Defensa de la Taberna: juego de torres. Los monstruos bajan por el camino; coloca y mejora torres para detenerlos.
// Progreso en localStorage "antrax.defensa2".
(() => {
  'use strict';
  const { el } = AX;
  const LW = 300, CEL = 50, COLS = 6, TOPE = 58, BARRA = 92;
  const base = () => ({ mejor: 0, bajas: 0, partidas: 0 });
  const leer = () => Object.assign(base(), AX.leer('defensa2', null) || {});
  const guardar = (d) => AX.guardar('defensa2', d);
  function resumen() { const d = leer(); return { oleadaDefensa: d.mejor, bajasDefensa: d.bajas }; }

  const TORRES = [
    { id: 'arquero', nombre: 'Arquero', corto: 'Arquero', costo: 40, color: '#b7d96a', dano: 9, ritmo: 0.65, alcance: 88, vel: 260, txt: 'Rápido y barato' },
    { id: 'tnt', nombre: 'Cañón TNT', corto: 'TNT', costo: 85, color: '#ff6b5e', dano: 26, ritmo: 1.7, alcance: 82, vel: 170, area: 34, txt: 'Daño en área' },
    { id: 'hielo', nombre: 'Mago de hielo', corto: 'Hielo', costo: 60, color: '#7fe3ff', dano: 4, ritmo: 0.95, alcance: 86, vel: 220, lento: 0.5, txt: 'Frena enemigos' },
    { id: 'rayo', nombre: 'Rayo', corto: 'Rayo', costo: 110, color: '#ffe066', dano: 14, ritmo: 1.25, alcance: 84, cadena: 3, txt: 'Salta entre enemigos' }
  ];
  const ENEMIGOS = {
    zombi: { nombre: 'Zombi', hp: 30, vel: 30, oro: 5, color: '#4f9a4a', ojo: '#1f3a1d', tam: 10 },
    arana: { nombre: 'Araña', hp: 20, vel: 58, oro: 5, color: '#4a3b52', ojo: '#ff4a4a', tam: 9 },
    esqueleto: { nombre: 'Esqueleto', hp: 36, vel: 40, oro: 7, color: '#d8d8cf', ojo: '#222', tam: 10 },
    creeper: { nombre: 'Creeper', hp: 48, vel: 34, oro: 9, color: '#58b84a', ojo: '#0e300c', tam: 11, vidas: 2 },
    golem: { nombre: 'Gólem de hierro', hp: 520, vel: 22, oro: 90, color: '#cfd3d6', ojo: '#e25a4a', tam: 16, vidas: 5, jefe: true }
  };

  // Camino en serpiente: filas pares recorridas de izquierda a derecha y de derecha a izquierda, unidas en los extremos.
  function trazar(filas) {
    const celdas = [];
    for (let f = 0; f < filas; f += 2) {
      const ida = (f / 2) % 2 === 0;
      for (let k = 0; k < COLS; k++) celdas.push([f, ida ? k : COLS - 1 - k]);
      if (f + 1 < filas) celdas.push([f + 1, ida ? COLS - 1 : 0]);
    }
    return celdas;
  }
  // Composición de cada oleada: crece de forma suave y cada 10 llega un gólem.
  function oleadaDef(n) {
    const lista = [];
    const k = 6 + Math.floor(n * 1.6);
    const tipos = ['zombi'];
    if (n >= 3) tipos.push('arana'); if (n >= 5) tipos.push('esqueleto'); if (n >= 8) tipos.push('creeper');
    for (let i = 0; i < k; i++) lista.push(tipos[(i * 7 + n * 3) % tipos.length]);
    if (n % 10 === 0) lista.splice(Math.floor(lista.length / 2), 0, 'golem');
    const mult = 1 + 0.16 * n + 0.011 * n * n;
    return { n, lista, mult, intervalo: Math.max(0.42, 1.1 - n * 0.02) };
  }

  function crear(cuerpo, marco) {
    const LH = Math.max(470, Math.min(760, AX.alturaLogica ? AX.alturaLogica(cuerpo, LW) : 470));
    let FILAS = Math.floor((LH - TOPE - BARRA) / CEL); FILAS = Math.max(7, Math.min(9, FILAS % 2 ? FILAS : FILAS - 1));
    const GY = TOPE + Math.round((LH - TOPE - BARRA - FILAS * CEL) / 2);
    const Son = window.Atrapagemas ? window.Atrapagemas.Son : null;
    const sfx = (f, d, t, v, f2) => { if (Son && Son.tono && !Son.mudo()) { Son.abrir(); Son.tono(f, d, t, v, f2); } };
    const cv = el('canvas', 'atrapa-cv'); cv.width = LW * 2; cv.height = LH * 2;
    const g = cv.getContext('2d'); g.scale(2, 2);
    const caja = el('div', 'atrapa'); caja.append(cv); cuerpo.append(caja);
    if (AX.ajustarCaja) AX.ajustarCaja(caja, cv, cuerpo, LW, LH);
    const velo = el('div', 'atrapa-velo ag-velo'); caja.append(velo);
    const bSon = el('button', 'ag-mini cd-son', Son && Son.mudo() ? '♪̸' : '♪'); bSon.type = 'button'; bSon.hidden = true; caja.append(bSon);

    const camino = trazar(FILAS), centro = (f, c) => [c * CEL + CEL / 2, GY + f * CEL + CEL / 2];
    const ruta = camino.map(([f, c]) => centro(f, c));
    ruta.unshift([ruta[0][0], GY - CEL / 2]);            // entran por arriba
    const finRuta = ruta[ruta.length - 1]; ruta.push([finRuta[0], GY + FILAS * CEL + 10]);
    const tramos = []; let largo = 0;
    for (let i = 1; i < ruta.length; i++) { const d = Math.hypot(ruta[i][0] - ruta[i - 1][0], ruta[i][1] - ruta[i - 1][1]); tramos.push(d); largo += d; }
    const esCamino = new Set(camino.map(([f, c]) => f * COLS + c));
    const rr = AX.rng(Date.now() | 1);
    const adorno = []; for (let f = 0; f < FILAS; f++) for (let c = 0; c < COLS; c++) if (!esCamino.has(f * COLS + c)) adorno.push({ f, c, t: Math.floor(rr() * 5), r: rr() });
    function posEn(s) {
      let i = 0; while (i < tramos.length - 1 && s > tramos[i]) { s -= tramos[i]; i++; }
      const k = Math.min(1, s / tramos[i]); return [ruta[i][0] + (ruta[i + 1][0] - ruta[i][0]) * k, ruta[i][1] + (ruta[i + 1][1] - ruta[i][1]) * k];
    }

    let vivo = true, raf = 0, ultimo = 0, G = null, datos = leer();
    const limpiarVelo = () => { velo.replaceChildren(); velo.hidden = false; };
    const boton = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; b.addEventListener('click', f); return b; };

    function empezar() {
      G = { oro: 130, vidas: 20, oleada: 0, enOleada: false, cola: [], espera: 0, enemigos: [], torres: [], balas: [], efectos: [], textos: [], t: 0, bajas: 0, sel: 0, torre: null, vel: 1, auto: false, fin: false, def: null, jefeAviso: 0 };
      velo.hidden = true; bSon.hidden = false; marco.info('Oleada 0'); sfx(420, 0.1, 'triangle', 0.05, 640);
    }
    function lanzarOleada() {
      if (!G || G.enOleada || G.fin) return;
      G.oleada++; const d = oleadaDef(G.oleada); G.def = d; G.cola = d.lista.slice(); G.espera = 0; G.enOleada = true; G.jefeAviso = d.lista.includes('golem') ? 2.2 : 0;
      marco.info(`Oleada ${G.oleada}`); sfx(220, 0.18, 'sawtooth', 0.05, 140);
      if (G.oleada > datos.mejor) { datos.mejor = G.oleada; guardar(datos); window.dispatchEvent(new Event('trofeos-cambio')); }
    }
    function crearEnemigo(id) {
      const e = ENEMIGOS[id], hp = Math.round(e.hp * G.def.mult * (e.jefe ? 1 + G.oleada / 10 * 0.6 : 1));
      G.enemigos.push({ id, hp, max: hp, s: 0, vel: e.vel, lento: 0, andar: rr() * 6, destello: 0 });
    }
    const alcance = (t) => TORRES.find((x) => x.id === t.id).alcance * (1 + 0.1 * (t.nv - 1));
    const costoMejora = (t) => Math.round(TORRES.find((x) => x.id === t.id).costo * 0.85 * t.nv);
    const valorVenta = (t) => Math.round((TORRES.find((x) => x.id === t.id).costo + (t.nv > 1 ? costoMejora({ id: t.id, nv: t.nv - 1 }) * (t.nv - 1) / 2 : 0)) * 0.6);
    function colocar(f, c, idx) {
      if (!G || f < 0 || f >= FILAS || c < 0 || c >= COLS || esCamino.has(f * COLS + c) || G.torres.some((t) => t.f === f && t.c === c)) return false;
      const def = TORRES[idx]; if (!def || G.oro < def.costo) return false;
      G.oro -= def.costo; const [x, y] = centro(f, c);
      G.torres.push({ id: def.id, f, c, x, y, nv: 1, frio: 0, ang: 0 }); sfx(330, 0.07, 'square', 0.05, 520); return true;
    }
    function mejorar(t) { const costo = costoMejora(t); if (!t || t.nv >= 4 || G.oro < costo) return false; G.oro -= costo; t.nv++; sfx(520, 0.1, 'triangle', 0.06, 880); G.efectos.push({ x: t.x, y: t.y, v: 0.4, tipo: 'sube' }); return true; }
    function vender(t) { G.oro += valorVenta(t); G.torres = G.torres.filter((x) => x !== t); G.torre = null; sfx(300, 0.08, 'square', 0.04, 200); }
    function danar(e, d) {
      e.hp -= d; e.destello = 0.1;
      if (e.hp <= 0 && !e.muerto) {
        e.muerto = true; const def = ENEMIGOS[e.id]; G.oro += def.oro; G.bajas++; datos.bajas++;
        G.textos.push({ x: posEn(e.s)[0], y: posEn(e.s)[1] - 8, txt: `+${def.oro}`, v: 0.8 });
        for (let i = 0; i < 6; i++) G.efectos.push({ x: posEn(e.s)[0], y: posEn(e.s)[1], vx: (rr() - 0.5) * 90, vy: (rr() - 0.8) * 70, v: 0.5, tipo: 'p', color: def.color });
        sfx(180 + rr() * 60, 0.06, 'square', 0.03, 90);
      }
    }
    function disparar(t, objetivo) {
      const def = TORRES.find((x) => x.id === t.id), dano = def.dano * (1 + 0.55 * (t.nv - 1));
      t.ang = Math.atan2(objetivo.y - t.y, objetivo.x - t.x);
      if (def.id === 'rayo') {
        const golpeados = [objetivo]; let a = objetivo;
        for (let i = 1; i < def.cadena + (t.nv >= 3 ? 1 : 0); i++) { const sig = G.enemigos.filter((e) => !e.muerto && !golpeados.includes(e)).map((e) => ({ e, p: posEn(e.s) })).filter(({ p }) => Math.hypot(p[0] - posEn(a.s)[0], p[1] - posEn(a.s)[1]) < 62).sort((u, v) => Math.hypot(u.p[0] - posEn(a.s)[0], u.p[1] - posEn(a.s)[1]) - Math.hypot(v.p[0] - posEn(a.s)[0], v.p[1] - posEn(a.s)[1]))[0]; if (!sig) break; golpeados.push(sig.e); a = sig.e; }
        let px = t.x, py = t.y; const pts = [[t.x, t.y]];
        for (const e of golpeados) { const p = posEn(e.s); pts.push(p); danar(e, dano); px = p[0]; py = p[1]; }
        G.efectos.push({ tipo: 'rayo', pts, v: 0.18 }); sfx(900, 0.1, 'sawtooth', 0.04, 300);
      } else { G.balas.push({ x: t.x, y: t.y, obj: objetivo, def, dano, nv: t.nv }); sfx(def.id === 'tnt' ? 120 : 640, 0.05, def.id === 'tnt' ? 'sawtooth' : 'square', 0.03, def.id === 'tnt' ? 70 : 480); }
    }
    function paso(dt) {
      if (!G || G.fin) return;
      dt *= G.vel; G.t += dt;
      if (G.jefeAviso > 0) G.jefeAviso -= dt;
      if (G.enOleada) {
        G.espera -= dt;
        if (G.cola.length && G.espera <= 0) { crearEnemigo(G.cola.shift()); G.espera = G.def.intervalo; }
        if (!G.cola.length && !G.enemigos.length) {
          G.enOleada = false; const bono = 25 + G.oleada * 4; G.oro += bono; G.textos.push({ x: LW / 2, y: GY + FILAS * CEL / 2, txt: `Oleada superada +${bono}`, v: 1.6, grande: true });
          guardar(datos); sfx(660, 0.12, 'triangle', 0.06, 990); window.dispatchEvent(new Event('trofeos-cambio'));
          if (G.auto) G.espera = 1.5;
        }
      } else if (G.auto && G.oleada > 0) { G.espera -= dt; if (G.espera <= 0) lanzarOleada(); }
      for (const e of G.enemigos) {
        if (e.muerto) continue;
        e.lento = Math.max(0, e.lento - dt); e.destello = Math.max(0, e.destello - dt); e.andar += dt * 8;
        e.s += e.vel * (e.lento > 0 ? 0.5 : 1) * dt;
        if (e.s >= largo) { e.muerto = true; e.llego = true; G.vidas -= ENEMIGOS[e.id].vidas || 1; G.sacudida = 0.3; sfx(120, 0.2, 'sawtooth', 0.06, 60); }
      }
      if (G.vidas <= 0) { G.vidas = 0; terminar(); return; }
      for (const t of G.torres) {
        t.frio -= dt; if (t.frio > 0) continue;
        const def = TORRES.find((x) => x.id === t.id), r = alcance(t);
        let mejor = null, mejorS = -1;
        for (const e of G.enemigos) { if (e.muerto) continue; const p = posEn(e.s); if (Math.hypot(p[0] - t.x, p[1] - t.y) <= r && e.s > mejorS) { mejor = e; mejorS = e.s; } }
        if (mejor) { const p = posEn(mejor.s); mejor.x = p[0]; mejor.y = p[1]; t.frio = def.ritmo * Math.pow(0.9, t.nv - 1); disparar(t, mejor); }
      }
      for (const b of G.balas) {
        const e = b.obj; if (e.muerto && !b.def.area) { b.listo = true; continue; }
        const p = posEn(e.s), dx = p[0] - b.x, dy = p[1] - b.y, d = Math.hypot(dx, dy), v = b.def.vel * dt;
        if (d <= v + 4) {
          b.listo = true;
          if (b.def.area) { const R = b.def.area * (1 + 0.15 * (b.nv - 1)); for (const o of G.enemigos) { if (o.muerto) continue; const q = posEn(o.s); if (Math.hypot(q[0] - p[0], q[1] - p[1]) <= R) danar(o, b.dano); } G.efectos.push({ x: p[0], y: p[1], v: 0.35, tipo: 'boom', r: R }); sfx(90, 0.2, 'sawtooth', 0.07, 40); }
          else { danar(e, b.dano); if (b.def.lento) e.lento = 1.4 + 0.5 * b.nv; }
        } else { b.x += dx / d * v; b.y += dy / d * v; }
      }
      G.balas = G.balas.filter((b) => !b.listo); G.enemigos = G.enemigos.filter((e) => !e.muerto);
      for (const ef of G.efectos) { ef.v -= dt; if (ef.tipo === 'p') { ef.x += ef.vx * dt; ef.y += ef.vy * dt; ef.vy += 180 * dt; } }
      G.efectos = G.efectos.filter((e) => e.v > 0);
      for (const t of G.textos) { t.y -= 22 * dt; t.v -= dt; } G.textos = G.textos.filter((t) => t.v > 0);
      G.sacudida = Math.max(0, (G.sacudida || 0) - dt);
    }
    function terminar() {
      G.fin = true; datos.partidas++; guardar(datos); window.dispatchEvent(new Event('trofeos-cambio'));
      sfx(200, 0.4, 'sawtooth', 0.07, 50);
      limpiarVelo(); marco.info(`Oleada ${G.oleada}`); bSon.hidden = true;
      const caj = el('div', 'ag-menu ag-fin');
      caj.append(el('h3', '', 'La taberna cayó'), el('div', 'ag-puntos', String(G.oleada)), el('p', 'ag-sub', 'oleadas alcanzadas'),
        el('ul', 'ag-res'));
      const ul = caj.querySelector('.ag-res'); ul.append(el('li', '', `Monstruos derrotados: ${G.bajas}`), el('li', '', `Tu mejor marca: oleada ${datos.mejor}`), el('li', '', `Monstruos derrotados en total: ${datos.bajas}`));
      caj.append(boton('Jugar otra vez', 'btn-madera', empezar), boton('Menú', 'btn-vidrio', menu));
      velo.append(caj);
    }
    function menu() {
      G = null; limpiarVelo(); marco.info(''); datos = leer(); bSon.hidden = true;
      const caj = el('div', 'ag-menu');
      caj.append(el('h3', '', 'Defensa de la Taberna'), el('p', 'ag-sub', 'Los monstruos bajan por el camino hacia la taberna. Coloca torres en los espacios verdes y mejóralas. Cada 10 oleadas llega un gólem.'));
      const ul = el('ul', 'ag-ayuda');
      for (const t of TORRES) ul.append(el('li', '', `${t.nombre} ($${t.costo}): ${t.txt}.`));
      caj.append(ul, boton('Defender la taberna', 'btn-madera', empezar));
      const r = resumen(); caj.append(el('p', 'ag-tot', r.oleadaDefensa ? `Mejor: oleada ${r.oleadaDefensa} · ${r.bajasDefensa} monstruos derrotados` : 'Todavía sin partidas'));
      velo.append(caj);
    }

    // ---------- Dibujo ----------
    // El terreno no cambia durante la partida, así que se pinta una sola vez con todo su detalle.
    const terreno = (() => {
      const c = document.createElement('canvas'); c.width = LW * 2; c.height = LH * 2; const k = c.getContext('2d'); k.scale(2, 2); const r = AX.rng(4711), P = 5;
      const cam = (f, c2) => c2 >= 0 && c2 < COLS && f >= 0 && f < FILAS && esCamino.has(f * COLS + c2);
      k.fillStyle = '#2c5531'; k.fillRect(0, 0, LW, LH);
      const V = ['#3c7a3c', '#418443', '#377038', '#468c47'], T = ['#a57f54', '#9b764c', '#b08a5e', '#94704a'];
      for (let y = 0; y < LH; y += P) for (let x = 0; x < LW; x += P) { const f = Math.floor((y - GY) / CEL), c2 = Math.floor(x / CEL), t = cam(f, c2); k.fillStyle = (t ? T : V)[Math.floor(r() * 4)]; k.fillRect(x, y, P, P); }
      for (let f = 0; f < FILAS; f++) for (let c2 = 0; c2 < COLS; c2++) {
        const x = c2 * CEL, y = GY + f * CEL;
        if (cam(f, c2)) {                                                     // camino hundido: sombra arriba, borde de pasto irregular
          if (!cam(f - 1, c2)) { k.fillStyle = 'rgba(30,14,6,.42)'; k.fillRect(x, y, CEL, 7); k.fillStyle = 'rgba(30,14,6,.18)'; k.fillRect(x, y + 7, CEL, 5); }
          if (!cam(f, c2 - 1)) { k.fillStyle = 'rgba(30,14,6,.3)'; k.fillRect(x, y, 5, CEL); }
          for (const [df, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (!cam(f + df, c2 + dc)) for (let q = 0; q < CEL; q += P) if (r() < 0.5) { k.fillStyle = V[Math.floor(r() * 4)]; k.fillRect(dc < 0 ? x : dc > 0 ? x + CEL - P : x + q, df < 0 ? y : df > 0 ? y + CEL - P : y + q, P, P); }
          for (let q = 0; q < 3; q++) { const a = x + 8 + r() * 32, b = y + 14 + r() * 26; k.fillStyle = 'rgba(40,22,10,.35)'; k.fillRect(a, b + 2, 7, 4); k.fillStyle = '#c9a77b'; k.fillRect(a, b, 7, 4); }
        } else { k.strokeStyle = 'rgba(255,255,255,.09)'; k.lineWidth = 1; k.strokeRect(x + 5.5, y + 5.5, CEL - 11, CEL - 11); for (let q = 0; q < 4; q++) { const a = x + 5 + r() * 38, b = y + 6 + r() * 34; k.fillStyle = '#5fae58'; k.fillRect(a, b, 2, 5); k.fillRect(a + 3, b + 2, 2, 3); } }
      }
      const v = k.createRadialGradient(LW / 2, LH * 0.45, LW * 0.35, LW / 2, LH * 0.45, LH * 0.66); v.addColorStop(0, 'rgba(255,190,110,.12)'); v.addColorStop(1, 'rgba(18,6,44,.6)'); k.fillStyle = v; k.fillRect(0, 0, LW, LH);
      return c;
    })();
    function brillo(x, y, r, c, a) { const h = g.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, c); h.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = h; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    const caja3 = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x, y, w, Math.max(1.5, h * 0.14)); g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(x + w * 0.8, y, w * 0.2, h); };
    function detalle(a) {
      const x = a.c * CEL + CEL / 2, y = GY + a.f * CEL + CEL / 2; g.fillStyle = 'rgba(0,0,0,.25)';
      if (a.t === 0) { g.fillRect(x - 11, y + 5, 24, 5); caja3(x - 11, y - 7, 22, 14, '#2f7a3b'); g.fillStyle = '#ff7a9c'; g.fillRect(x - 6, y - 3, 3, 3); g.fillRect(x + 3, y + 1, 3, 3); }
      else if (a.t === 1) { g.fillRect(x - 9, y + 6, 21, 4); caja3(x - 9, y - 4, 18, 11, '#8b8f99'); }
      else if (a.t === 2) for (const [q, w, c] of [[-9, 3, '#ffd84f'], [0, -4, '#ff8bb3'], [8, 4, '#9fd2ff']]) { g.fillStyle = '#2f7a3b'; g.fillRect(x + q, y + w, 2, 8); g.fillStyle = c; g.fillRect(x + q - 2, y + w - 4, 6, 5); }
    }
    function enemigo(e) {
      const d = ENEMIGOS[e.id], [x, y] = posEn(e.s), t = d.tam * 1.25, z = Math.sin(e.andar), f = e.destello > 0, K = (c) => (f ? '#fff' : c);
      g.fillStyle = 'rgba(0,0,0,.38)'; g.beginPath(); g.ellipse(x, y + t * 0.95, t * 0.95, t * 0.32, 0, 0, 7); g.fill();
      if (e.lento > 0) brillo(x, y, t * 2, '#7fe3ff', 0.55);
      g.save(); g.translate(x, y - Math.abs(z) * 1.6);
      if (e.id === 'arana') {
        g.strokeStyle = K('#2b2130'); g.lineWidth = 2.2; for (const i of [-1, 1]) for (let k = 0; k < 4; k++) { const m = Math.sin(e.andar + k * 1.6) * 3; g.beginPath(); g.moveTo(i * t * 0.4, 1); g.lineTo(i * t * 1.0, -7 + k * 3 + m); g.lineTo(i * t * 1.35, 5 + k * 3 + m); g.stroke(); }
        caja3(-t * 0.6, -t * 0.55, t * 1.2, t * 0.95, K('#4a3b52')); caja3(-t * 0.42, t * 0.05, t * 0.84, t * 0.6, K('#5d4b67')); g.fillStyle = '#ff4a4a'; for (const q of [-0.3, -0.1, 0.12, 0.3]) g.fillRect(q * t - 1, t * 0.25, 2.4, 2.4);
      } else {
        const J = e.id === 'golem', W = t * (J ? 1.15 : 0.95);
        g.fillStyle = K(e.id === 'zombi' ? '#34406f' : e.id === 'creeper' ? '#3f8f36' : e.id === 'golem' ? '#a9aeb3' : '#bdbdb4'); g.fillRect(-W * 0.42, t * 0.3, W * 0.36, t * 0.6 - Math.max(0, z) * 3); g.fillRect(W * 0.06, t * 0.3, W * 0.36, t * 0.6 - Math.max(0, -z) * 3);
        caja3(-W / 2, -t * 0.35, W, t * 0.75, K(e.id === 'zombi' ? '#2f8f97' : e.id === 'esqueleto' ? '#c9c9c0' : d.color));
        if (e.id === 'esqueleto') { g.fillStyle = K('#7f7f78'); for (let k = 0; k < 3; k++) g.fillRect(-W * 0.32, -t * 0.2 + k * t * 0.2, W * 0.64, 1.6); }
        if (e.id !== 'creeper') { g.fillStyle = K(e.id === 'zombi' ? '#4f9a4a' : d.color); const bz = e.id === 'zombi' ? 4 : 0; g.fillRect(-W / 2 - t * 0.26, -t * 0.3 + z * 2, t * 0.26, t * (J ? 0.95 : 0.62) - bz); g.fillRect(W / 2, -t * 0.3 - z * 2, t * 0.26, t * (J ? 0.95 : 0.62) - bz); }
        caja3(-t * 0.46, -t * 1.15, t * 0.92, t * 0.82, K(d.color)); g.fillStyle = d.ojo;
        if (e.id === 'creeper') { g.fillRect(-t * 0.3, -t * 0.9, t * 0.2, t * 0.2); g.fillRect(t * 0.1, -t * 0.9, t * 0.2, t * 0.2); g.fillRect(-t * 0.1, -t * 0.72, t * 0.2, t * 0.28); g.fillRect(-t * 0.2, -t * 0.62, t * 0.4, t * 0.15); }
        else { g.fillRect(-t * 0.28, -t * 0.82, t * 0.18, t * 0.14); g.fillRect(t * 0.1, -t * 0.82, t * 0.18, t * 0.14); }
        if (J) { g.fillStyle = '#7a8a5a'; g.fillRect(-W * 0.3, -t * 0.2, 3, t * 0.45); g.fillStyle = '#c99a80'; g.fillRect(-2, -t * 0.74, 4, t * 0.3); }
      }
      if (e.lento > 0) { g.fillStyle = 'rgba(150,230,255,.42)'; g.fillRect(-t * 0.6, -t * 1.15, t * 1.2, t * 2.05); }
      g.restore();
      const w = Math.max(18, t * 1.5), p = Math.max(0, e.hp) / e.max, by = y - t * 1.15 - 9; g.fillStyle = 'rgba(10,5,24,.8)'; g.fillRect(x - w / 2 - 1, by - 1, w + 2, 5); g.fillStyle = p > 0.5 ? '#6ff09a' : p > 0.25 ? '#ffc04d' : '#ff6b5e'; g.fillRect(x - w / 2, by, w * p, 3);
    }
    // Cada torre es distinta: ballesta, cañón, cristal de hielo y pararrayos.
    function figura(id, nv, ang, T0) {
      const L = nv >= 3 ? '#8f95a3' : '#8d6b4a';
      if (id !== 'demo') { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-17, 8, 40, 9); caja3(-17, -5, 34, 20, L); g.fillStyle = 'rgba(0,0,0,.2)'; for (const [a, b] of [[-13, 3], [-2, 7], [7, 2]]) g.fillRect(a, b, 7, 2); g.fillStyle = L; for (const a of [-17, -5, 8]) g.fillRect(a, -10, 9, 6); g.fillStyle = 'rgba(255,255,255,.3)'; for (const a of [-17, -5, 8]) g.fillRect(a, -10, 9, 2); }
      g.save(); g.translate(0, -12);
      if (id === 'arquero') { g.rotate(ang); g.fillStyle = '#6d4424'; g.fillRect(-9, -3, 22, 6); g.strokeStyle = '#b7d96a'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(2, -13); g.quadraticCurveTo(14, 0, 2, 13); g.stroke(); g.strokeStyle = '#f3ecd8'; g.lineWidth = 1; g.beginPath(); g.moveTo(2, -13); g.lineTo(-6, 0); g.lineTo(2, 13); g.stroke(); g.fillStyle = '#f3ecd8'; g.fillRect(-6, -1, 24, 2); }
      else if (id === 'tnt') { g.rotate(ang); g.fillStyle = '#2c2a35'; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.fillStyle = '#4b4858'; g.fillRect(-2, -7, 22, 14); g.fillStyle = '#6d697d'; g.fillRect(-2, -7, 22, 3); g.fillStyle = '#ff6b5e'; g.fillRect(15, -8, 5, 16); g.fillStyle = '#ff6b5e'; g.fillRect(-7, -4, 6, 8); }
      else if (id === 'hielo') { const s = Math.sin(T0 * 2.4) * 2; brillo(0, -4 + s, 24, '#59cfff', 0.6); g.fillStyle = '#7fe3ff'; g.beginPath(); g.moveTo(0, -20 + s); g.lineTo(9, -5 + s); g.lineTo(0, 9 + s); g.lineTo(-9, -5 + s); g.closePath(); g.fill(); g.fillStyle = '#d9f8ff'; g.beginPath(); g.moveTo(0, -20 + s); g.lineTo(-9, -5 + s); g.lineTo(-1, -4 + s); g.closePath(); g.fill(); g.fillStyle = '#3fa8d8'; g.beginPath(); g.moveTo(0, 9 + s); g.lineTo(9, -5 + s); g.lineTo(0, -4 + s); g.closePath(); g.fill(); }
      else { g.fillStyle = '#b8742f'; g.fillRect(-3, -12, 6, 20); g.fillStyle = '#e29a4c'; for (const a of [-1, -6, -11]) g.fillRect(-7, a, 14, 3); brillo(0, -17, 20, '#ffe066', 0.5 + Math.sin(T0 * 9) * 0.22); g.fillStyle = '#fff3a8'; g.fillRect(-5, -22, 10, 10); if (Math.sin(T0 * 13) > 0.72) { g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(4, -18); g.lineTo(11, -23); g.lineTo(9, -14); g.lineTo(17, -17); g.stroke(); } }
      g.restore();
    }
    function torre(t, sel) {
      if (sel) { const R = alcance(t), h = g.createRadialGradient(t.x, t.y, R * 0.3, t.x, t.y, R); h.addColorStop(0, 'rgba(255,211,106,.04)'); h.addColorStop(1, 'rgba(255,211,106,.26)'); g.fillStyle = h; g.beginPath(); g.arc(t.x, t.y, R, 0, 7); g.fill(); g.strokeStyle = '#ffd36a'; g.lineWidth = 1.6; g.stroke(); }
      g.save(); g.translate(t.x, t.y + 3); figura(t.id, t.nv, t.ang, G.t); g.restore();
      for (let i = 0; i < t.nv; i++) { g.fillStyle = 'rgba(30,14,6,.7)'; g.fillRect(t.x - 15 + i * 8, t.y + 12, 6, 5); g.fillStyle = '#ffd36a'; g.fillRect(t.x - 14 + i * 8, t.y + 13, 4, 3); }
    }
    function dibujar() {
      const T0 = G ? G.t : 0; g.fillStyle = '#1b2a1c'; g.fillRect(0, 0, LW, LH);
      const sx = G && G.sacudida > 0 && !AX.reducido() ? (Math.random() - 0.5) * 5 : 0; g.save(); g.translate(sx, 0);
      g.drawImage(terreno, 0, 0, LW, LH);
      for (const a of adorno) if (!G || !G.torres.some((t) => t.f === a.f && t.c === a.c)) detalle(a);
      // Taberna (meta), con las ventanas encendidas
      const [mx, my] = ruta[ruta.length - 2], my2 = my + 4; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(mx - 21, my2 + 15, 48, 6);
      caja3(mx - 20, my2 - 10, 40, 28, '#8a5a34'); g.fillStyle = '#5b3820'; g.fillRect(mx - 20, my2 + 2, 40, 2.5); g.fillRect(mx - 20, my2 - 10, 3, 28); g.fillRect(mx + 17, my2 - 10, 3, 28);
      for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? '#a83232' : '#c74038'; g.fillRect(mx - 26 + k * 5, my2 - 14 - k * 5, 52 - k * 10, 5.5); }
      g.fillStyle = '#3a2216'; g.fillRect(mx - 5, my2 + 4, 10, 14); g.fillStyle = '#ffdf8c'; g.fillRect(mx - 15, my2 - 6, 7, 7); g.fillRect(mx + 8, my2 - 6, 7, 7); brillo(mx, my2, 46, '#ff9a3c', 0.42 + Math.sin(T0 * 7) * 0.05);
      if (G) {
        const pone = G.sel != null && !G.torre && !G.enOleada; if (pone) { g.fillStyle = `rgba(255,255,255,${0.06 + Math.sin(T0 * 3) * 0.035})`; for (const a of adorno) if (!G.torres.some((t) => t.f === a.f && t.c === a.c)) g.fillRect(a.c * CEL + 5, GY + a.f * CEL + 5, CEL - 10, CEL - 10); }
        for (const t of G.torres) torre(t, t === G.torre);
        for (const e of G.enemigos.slice().sort((a, b) => posEn(a.s)[1] - posEn(b.s)[1])) enemigo(e);
        for (const b of G.balas) {
          if (b.def.id === 'tnt') { brillo(b.x, b.y, 13, '#ff8a3c', 0.6); caja3(b.x - 5, b.y - 5, 10, 10, '#e8503e'); g.fillStyle = '#fff'; g.fillRect(b.x - 5, b.y - 1.5, 10, 3); }
          else { brillo(b.x, b.y, b.def.id === 'hielo' ? 14 : 9, b.def.color, 0.75); g.fillStyle = '#fff'; g.fillRect(b.x - 2, b.y - 2, 4, 4); }
        }
        for (const ef of G.efectos) {
          if (ef.tipo === 'boom') { const p = 1 - ef.v / 0.35; brillo(ef.x, ef.y, ef.r * (1 + p * 0.5), '#ff9a3c', 1 - p); g.globalAlpha = 1 - p; g.strokeStyle = '#ffe3a8'; g.lineWidth = 4 * (1 - p) + 0.5; g.beginPath(); g.arc(ef.x, ef.y, ef.r * (0.35 + p * 0.75), 0, 7); g.stroke(); for (let k = 0; k < 9; k++) { const a = k * 0.7, q = ef.r * p * 1.15; g.fillStyle = k % 2 ? '#ffd36a' : '#ff6b3c'; g.fillRect(ef.x + Math.cos(a) * q - 3, ef.y + Math.sin(a) * q - 3, 6, 6); } g.globalAlpha = 1; }
          else if (ef.tipo === 'rayo') { g.lineJoin = 'round'; for (const [w, c, a] of [[8, '#ffe066', 0.28], [3.6, '#fff0a0', 0.8], [1.4, '#fff', 1]]) { g.globalAlpha = Math.min(1, ef.v * 6) * a; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); ef.pts.forEach(([x, y], i) => { if (!i) { g.moveTo(x, y - 14); return; } const [x0, y0] = ef.pts[i - 1]; for (let k = 1; k < 4; k++) g.lineTo(x0 + (x - x0) * k / 4 + (Math.random() - 0.5) * 11, y0 + (y - y0) * k / 4 + (Math.random() - 0.5) * 11); g.lineTo(x, y); }); g.stroke(); } g.globalAlpha = 1; const u = ef.pts[ef.pts.length - 1]; brillo(u[0], u[1], 22, '#ffe066', Math.min(1, ef.v * 5)); }
          else if (ef.tipo === 'sube') { const p = 1 - ef.v / 0.4; brillo(ef.x, ef.y, 34, '#ffd36a', 1 - p); g.globalAlpha = Math.max(0, 1 - p); g.strokeStyle = '#ffd36a'; g.lineWidth = 2.5; g.beginPath(); g.arc(ef.x, ef.y, 12 + p * 24, 0, 7); g.stroke(); g.globalAlpha = 1; }
          else { g.globalAlpha = Math.max(0, Math.min(1, ef.v * 2)); g.fillStyle = ef.color; g.fillRect(ef.x - 2.5, ef.y - 2.5, 5, 5); g.globalAlpha = 1; }
        }
        g.textAlign = 'center'; for (const t of G.textos) { g.globalAlpha = Math.max(0, Math.min(1, t.v * 2)); g.font = `600 ${t.grande ? 18 : 14}px Grenze, Georgia, serif`; g.lineWidth = 3; g.strokeStyle = 'rgba(20,8,30,.75)'; g.strokeText(t.txt, t.x, t.y); g.fillStyle = '#ffd97a'; g.fillText(t.txt, t.x, t.y); } g.globalAlpha = 1;
      }
      g.restore();
      hud(); if (G) barra();
    }
    const redondo = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); };
    const tecla = (b, c) => { redondo(b.x, b.y, b.w, b.h, 11, c || 'rgba(255,255,255,.13)'); redondo(b.x + 1, b.y + 1, b.w - 2, b.h * 0.46, [10, 10, 4, 4], c ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.1)'); };
    function hud() {
      g.fillStyle = '#120c1e'; g.fillRect(0, 0, LW, TOPE - 6);
      g.textAlign = 'left'; g.font = '600 17px Grenze, Georgia, serif'; g.fillStyle = '#ffd36a'; g.fillText(G ? `$ ${G.oro}` : '$ 0', 10, 24);
      g.fillStyle = '#ff7a8a'; g.fillText(G ? `♥ ${G.vidas}` : '♥ 20', 10, 46);
      g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '600 15px Grenze, Georgia, serif'; g.fillText(G ? `Oleada ${G.oleada}` : '', 108, 24);
      g.fillStyle = '#cdbb9c'; g.font = '11px Figtree, system-ui, sans-serif'; if (G) g.fillText(G.enOleada ? `Quedan ${G.cola.length + G.enemigos.length}` : (G.oleada ? 'Oleada superada' : 'Prepara tus torres'), 108, 42);
      if (G) {
        zonas.splice(0, zonas.length);
        const b1 = { x: 154, y: 8, w: 44, h: 36, tx: G.vel === 1 ? '×1' : '×2', id: 'vel' }, b2 = { x: 202, y: 8, w: 52, h: 36, tx: G.auto ? 'Auto ✓' : 'Auto', id: 'auto' };
        for (const b of [b1, b2]) { zonas.push(b); tecla(b, b.id === 'auto' && G.auto ? '#3fae6b' : b.id === 'vel' && G.vel > 1 ? '#e0862c' : null); g.fillStyle = '#fff'; g.font = '700 13px Figtree, system-ui, sans-serif'; g.fillText(b.tx, b.x + b.w / 2, b.y + 23); }
      }
    }
    const zonas = [];
    function barra() {
      const y = LH - BARRA; g.fillStyle = 'rgba(10,7,18,.92)'; g.fillRect(0, y, LW, BARRA);
      if (G.torre) {
        const t = G.torre, def = TORRES.find((x) => x.id === t.id);
        g.textAlign = 'left'; g.fillStyle = '#ffd38a'; g.font = '600 14px Grenze, Georgia, serif'; g.fillText(`${def.nombre} · nivel ${t.nv}`, 10, y + 20);
        g.fillStyle = '#cdbb9c'; g.font = '11.5px Figtree, system-ui, sans-serif'; g.fillText(`Daño ${(def.dano * (1 + 0.55 * (t.nv - 1))).toFixed(0)} · Alcance ${alcance(t).toFixed(0)}`, 10, y + 36);
        const ok = t.nv < 4 && G.oro >= costoMejora(t);
        const bm = { x: 10, y: y + 46, w: 130, h: 38, id: 'mejorar', tx: t.nv >= 4 ? 'Nivel máximo' : `Mejorar $${costoMejora(t)}`, on: ok }, bv = { x: 148, y: y + 46, w: 90, h: 38, id: 'vender', tx: `Vender $${valorVenta(t)}`, on: true }, bc = { x: 246, y: y + 46, w: 46, h: 38, id: 'cerrar', tx: '✕', on: true };
        for (const b of [bm, bv, bc]) { zonas.push(b); tecla(b, b.on && b.id === 'mejorar' ? '#d9822b' : null); g.fillStyle = b.on ? '#fff' : '#8d7f68'; g.textAlign = 'center'; g.font = '700 12.5px Figtree, system-ui, sans-serif'; g.fillText(b.tx, b.x + b.w / 2, b.y + 24); }
      } else {
        g.textAlign = 'left'; g.fillStyle = '#cdbb9c'; g.font = '11.5px Figtree, system-ui, sans-serif'; g.fillText(G.oleada === 0 || !G.enOleada ? 'Elige una torre y toca un espacio libre.' : 'Toca una torre para mejorarla.', 10, y + 14);
        TORRES.forEach((t, i) => {
          const b = { x: 6 + i * 72, y: y + 20, w: 68, h: 66, id: 'torre' + i, i }; zonas.push(b);
          tecla(b, G.sel === i ? '#a8662a' : null);
          if (G.sel === i) { g.strokeStyle = '#ffb347'; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(b.x, b.y, b.w, b.h, 11); else g.rect(b.x, b.y, b.w, b.h); g.stroke(); }
          g.save(); g.globalAlpha = G.oro >= t.costo ? 1 : 0.45; g.translate(b.x + 34, b.y + 25); g.scale(0.62, 0.62); figura(t.id, 1, -0.5, G.t); g.restore();
          g.textAlign = 'center'; g.fillStyle = G.oro >= t.costo ? '#fff' : '#8d7f68'; g.font = '700 11px Figtree, system-ui, sans-serif'; g.fillText(t.corto, b.x + 34, b.y + 47); g.fillStyle = G.oro >= t.costo ? '#ffd36a' : '#8d7f68'; g.fillText(`$${t.costo}`, b.x + 34, b.y + 60);
        });
      }
      if (!G.enOleada && !G.fin) {
        const bt = { x: 70, y: GY + FILAS * CEL - 40, w: 160, h: 34, id: 'oleada' }; zonas.push(bt);
        g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 14; g.shadowOffsetY = 4; redondo(bt.x, bt.y, bt.w, bt.h, 17, '#ffb347'); g.restore(); tecla(bt, '#ffa733'); g.fillStyle = '#24160b'; g.textAlign = 'center'; g.font = '600 14px Grenze, Georgia, serif'; g.fillText(G.oleada === 0 ? '¡Primera oleada!' : `Oleada ${G.oleada + 1}`, bt.x + bt.w / 2, bt.y + 22);
      }
      if (G.jefeAviso > 0) { g.globalAlpha = Math.min(1, G.jefeAviso); g.fillStyle = '#ff6b5e'; g.font = '600 22px Grenze, Georgia, serif'; g.textAlign = 'center'; g.fillText('¡Llega un gólem!', LW / 2, GY + 30); g.globalAlpha = 1; }
    }
    function bucle(ahora) {
      if (!vivo) return; raf = requestAnimationFrame(bucle);
      const dt = Math.min(0.05, ultimo ? (ahora - ultimo) / 1000 : 0.016); ultimo = ahora;
      if (document.hidden) return;
      paso(dt); dibujar();
    }

    // ---------- Entrada ----------
    function tocar(x, y) {
      if (!G || G.fin) return;
      for (const z of zonas) {
        if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
          if (z.id === 'vel') G.vel = G.vel === 1 ? 2 : 1; else if (z.id === 'auto') G.auto = !G.auto;
          else if (z.id === 'oleada') lanzarOleada();
          else if (z.id === 'mejorar') mejorar(G.torre); else if (z.id === 'vender') vender(G.torre); else if (z.id === 'cerrar') G.torre = null;
          else if (z.i !== undefined) { G.sel = z.i; G.torre = null; sfx(500, 0.04, 'square', 0.03); }
          return;
        }
      }
      const c = Math.floor(x / CEL), f = Math.floor((y - GY) / CEL);
      if (f < 0 || f >= FILAS || c < 0 || c >= COLS) { G.torre = null; return; }
      const t = G.torres.find((q) => q.f === f && q.c === c);
      if (t) { G.torre = G.torre === t ? null : t; return; }
      G.torre = null; if (!colocar(f, c, G.sel)) { if (!esCamino.has(f * COLS + c) && G.oro < TORRES[G.sel].costo) AX.toast('No te alcanza el oro.'); }
    }
    cv.addEventListener('pointerdown', (e) => { Son && Son.abrir && Son.abrir(); const r = cv.getBoundingClientRect(); tocar((e.clientX - r.left) * (LW / r.width), (e.clientY - r.top) * (LH / r.height)); });
    bSon.addEventListener('click', () => { if (Son) { const m = Son.alternar(); bSon.textContent = m ? '♪̸' : '♪'; } });

    menu(); raf = requestAnimationFrame(bucle);
    return {
      destruir() { vivo = false; cancelAnimationFrame(raf); if (G && G.oleada) { guardar(datos); } },
      _estado: () => G, _empezar: empezar, _colocar: colocar, _oleada: lanzarOleada, _paso: paso, _tocar: tocar, _menu: menu, _mejorar: (i) => mejorar(G.torres[i]), _vender: (i) => vender(G.torres[i]),
      _camino: () => camino.slice(), _datos: () => datos, _filas: FILAS, _largo: largo, _dibujar: dibujar
    };
  }

  window.DefensaTaberna = { crear, resumen, oleadaDef, trazar, mejor: () => { const r = resumen(); return r.oleadaDefensa ? `Oleada ${r.oleadaDefensa} · ${r.bajasDefensa} monstruos` : 'Sin jugar'; } };
})();
