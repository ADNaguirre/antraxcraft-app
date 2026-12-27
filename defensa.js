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
    function enemigo(e) {
      const d = ENEMIGOS[e.id], [x, y] = posEn(e.s), t = d.tam, bal = Math.sin(e.andar) * 1.5;
      g.save(); g.translate(x, y + bal);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, t * 0.9, t * 0.9, t * 0.3, 0, 0, 7); g.fill();
      g.fillStyle = e.destello > 0 ? '#fff' : d.color; g.fillRect(-t / 2, -t / 2, t, t * 1.3);
      g.fillStyle = e.destello > 0 ? '#fff' : (e.id === 'esqueleto' ? '#aaa' : d.color); g.fillRect(-t / 2 - 1, -t * 0.9, t + 2, t * 0.55);
      g.fillStyle = d.ojo; g.fillRect(-t / 3, -t * 0.75, 2, 2); g.fillRect(t / 3 - 2, -t * 0.75, 2, 2);
      if (e.id === 'arana') { g.strokeStyle = d.color; g.lineWidth = 1.5; for (let i = -1; i <= 1; i += 2) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(i * t / 2, 0); g.lineTo(i * (t + 5), -3 + k * 4 + bal); g.stroke(); } }
      if (e.id === 'creeper') { g.fillStyle = '#0e300c'; g.fillRect(-2, -t * 0.5, 4, 5); }
      if (e.lento > 0) { g.strokeStyle = '#7fe3ff'; g.lineWidth = 2; g.strokeRect(-t / 2 - 2, -t - 1, t + 4, t * 1.9); }
      g.restore();
      const w = Math.max(14, t * 1.6); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x - w / 2, y - t - 7, w, 3); g.fillStyle = e.hp / e.max > 0.4 ? '#7dffa8' : '#ff6b5e'; g.fillRect(x - w / 2, y - t - 7, w * Math.max(0, e.hp) / e.max, 3);
    }
    function torre(t, sel) {
      const def = TORRES.find((x) => x.id === t.id);
      g.save(); g.translate(t.x, t.y);
      g.fillStyle = '#5b4a38'; g.fillRect(-15, -4, 30, 18); g.fillStyle = '#7a6550'; g.fillRect(-15, -4, 30, 4);
      g.fillStyle = def.color; g.fillRect(-9, -15, 18, 14); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-9, -15, 18, 3);
      g.rotate(t.ang); g.fillStyle = '#2a1c14'; g.fillRect(2, -2, 12, 4); g.restore();
      for (let i = 0; i < t.nv; i++) { g.fillStyle = '#ffd36a'; g.fillRect(t.x - 12 + i * 7, t.y + 11, 5, 3); }
      if (sel) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.beginPath(); g.arc(t.x, t.y, alcance(t), 0, 7); g.stroke(); g.setLineDash([]); g.strokeStyle = '#ffd36a'; g.strokeRect(t.x - 20, t.y - 20, 40, 40); }
    }
    function dibujar() {
      g.fillStyle = '#1b2a1c'; g.fillRect(0, 0, LW, LH);
      const sx = G && G.sacudida > 0 ? (rr() - 0.5) * 5 : 0; g.save(); g.translate(sx, 0);
      for (let f = 0; f < FILAS; f++) for (let c = 0; c < COLS; c++) {
        const x = c * CEL, y = GY + f * CEL, cam = esCamino.has(f * COLS + c);
        g.fillStyle = cam ? '#7a6244' : ((f + c) % 2 ? '#2a4a2b' : '#305331'); g.fillRect(x, y, CEL, CEL);
        if (cam) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + 4, y + 4, 8, 6); g.fillRect(x + 30, y + 28, 10, 6); }
      }
      for (const a of adorno) { const x = a.c * CEL + CEL / 2, y = GY + a.f * CEL + CEL / 2; if (G && G.torres.some((t) => t.f === a.f && t.c === a.c)) continue; if (a.t === 0) { g.fillStyle = '#1f3a20'; g.fillRect(x - 6, y - 4, 12, 9); g.fillStyle = '#3f7a40'; g.fillRect(x - 5, y - 6, 4, 4); } else if (a.t === 1) { g.fillStyle = '#6b6b6b'; g.fillRect(x - 5, y, 10, 6); } else if (a.t === 2 && a.r > 0.5) { g.fillStyle = '#ff6b8a'; g.fillRect(x - 1, y - 2, 3, 3); g.fillStyle = '#3f7a40'; g.fillRect(x, y + 1, 1, 5); } }
      // taberna (meta)
      const [mx, my] = ruta[ruta.length - 2]; g.fillStyle = '#4a2f1f'; g.fillRect(mx - 20, my - 8, 40, 26); g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(mx - 24, my - 8); g.lineTo(mx, my - 26); g.lineTo(mx + 24, my - 8); g.fill(); g.fillStyle = '#ffd36a'; g.fillRect(mx - 4, my + 2, 8, 16);
      if (G) {
        const sel = G.torre;
        for (const t of G.torres) torre(t, t === sel);
        for (const e of G.enemigos) enemigo(e);
        for (const b of G.balas) { g.fillStyle = b.def.color; if (b.def.id === 'tnt') { g.fillStyle = '#ff6b5e'; g.fillRect(b.x - 4, b.y - 4, 8, 8); g.fillStyle = '#fff'; g.fillRect(b.x - 1, b.y - 6, 2, 2); } else { g.beginPath(); g.arc(b.x, b.y, b.def.id === 'hielo' ? 4 : 2.5, 0, 7); g.fill(); } }
        for (const ef of G.efectos) {
          if (ef.tipo === 'boom') { g.globalAlpha = ef.v / 0.35; g.fillStyle = '#ffb347'; g.beginPath(); g.arc(ef.x, ef.y, ef.r * (1.2 - ef.v), 0, 7); g.fill(); g.globalAlpha = 1; }
          else if (ef.tipo === 'rayo') { g.globalAlpha = Math.min(1, ef.v * 6); g.strokeStyle = '#fff6b0'; g.lineWidth = 3; g.beginPath(); ef.pts.forEach(([x, y], i) => { if (i) g.lineTo(x + (rr() - 0.5) * 6, y + (rr() - 0.5) * 6); else g.moveTo(x, y); }); g.stroke(); g.globalAlpha = 1; }
          else if (ef.tipo === 'sube') { g.globalAlpha = ef.v / 0.4; g.strokeStyle = '#ffd36a'; g.lineWidth = 2; g.beginPath(); g.arc(ef.x, ef.y, 12 + (0.4 - ef.v) * 40, 0, 7); g.stroke(); g.globalAlpha = 1; }
          else { g.globalAlpha = Math.max(0, ef.v * 2); g.fillStyle = ef.color; g.fillRect(ef.x - 2, ef.y - 2, 4, 4); g.globalAlpha = 1; }
        }
        g.textAlign = 'center'; for (const t of G.textos) { g.globalAlpha = Math.min(1, t.v * 2); g.fillStyle = '#ffd38a'; g.font = `700 ${t.grande ? 15 : 12}px Georgia, serif`; g.fillText(t.txt, t.x, t.y); } g.globalAlpha = 1;
      }
      g.restore();
      hud(); if (G) barra();
    }
    function hud() {
      g.fillStyle = 'rgba(10,7,18,.85)'; g.fillRect(0, 0, LW, TOPE - 6);
      g.textAlign = 'left'; g.font = '700 17px Georgia, serif'; g.fillStyle = '#ffd36a'; g.fillText(G ? `$ ${G.oro}` : '$ 0', 10, 24);
      g.fillStyle = '#ff7a8a'; g.fillText(G ? `♥ ${G.vidas}` : '♥ 20', 10, 46);
      g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '700 15px Georgia, serif'; g.fillText(G ? `Oleada ${G.oleada}` : '', 108, 24);
      g.fillStyle = '#cdbb9c'; g.font = '11px sans-serif'; if (G) g.fillText(G.enOleada ? `Quedan ${G.cola.length + G.enemigos.length}` : (G.oleada ? 'Oleada superada' : 'Prepara tus torres'), 108, 42);
      if (G) {
        zonas.splice(0, zonas.length);
        const b1 = { x: 154, y: 8, w: 44, h: 36, tx: G.vel === 1 ? '×1' : '×2', id: 'vel' }, b2 = { x: 202, y: 8, w: 52, h: 36, tx: G.auto ? 'Auto ✓' : 'Auto', id: 'auto' };
        for (const b of [b1, b2]) { zonas.push(b); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(b.x, b.y, b.w, b.h); g.fillStyle = '#fff'; g.font = '700 13px sans-serif'; g.fillText(b.tx, b.x + b.w / 2, b.y + 23); }
      }
    }
    const zonas = [];
    function barra() {
      const y = LH - BARRA; g.fillStyle = 'rgba(10,7,18,.92)'; g.fillRect(0, y, LW, BARRA);
      if (G.torre) {
        const t = G.torre, def = TORRES.find((x) => x.id === t.id);
        g.textAlign = 'left'; g.fillStyle = '#ffd38a'; g.font = '700 14px Georgia, serif'; g.fillText(`${def.nombre} · nivel ${t.nv}`, 10, y + 20);
        g.fillStyle = '#cdbb9c'; g.font = '11.5px sans-serif'; g.fillText(`Daño ${(def.dano * (1 + 0.55 * (t.nv - 1))).toFixed(0)} · Alcance ${alcance(t).toFixed(0)}`, 10, y + 36);
        const ok = t.nv < 4 && G.oro >= costoMejora(t);
        const bm = { x: 10, y: y + 46, w: 130, h: 38, id: 'mejorar', tx: t.nv >= 4 ? 'Nivel máximo' : `Mejorar $${costoMejora(t)}`, on: ok }, bv = { x: 148, y: y + 46, w: 90, h: 38, id: 'vender', tx: `Vender $${valorVenta(t)}`, on: true }, bc = { x: 246, y: y + 46, w: 46, h: 38, id: 'cerrar', tx: 'X', on: true };
        for (const b of [bm, bv, bc]) { zonas.push(b); g.fillStyle = b.on ? 'rgba(255,179,71,.28)' : 'rgba(255,255,255,.08)'; g.fillRect(b.x, b.y, b.w, b.h); g.fillStyle = b.on ? '#fff' : '#8d7f68'; g.textAlign = 'center'; g.font = '700 12.5px sans-serif'; g.fillText(b.tx, b.x + b.w / 2, b.y + 24); }
      } else {
        g.textAlign = 'left'; g.fillStyle = '#cdbb9c'; g.font = '11.5px sans-serif'; g.fillText(G.oleada === 0 || !G.enOleada ? 'Elige una torre y toca un espacio libre.' : 'Toca una torre para mejorarla.', 10, y + 14);
        TORRES.forEach((t, i) => {
          const b = { x: 6 + i * 72, y: y + 20, w: 68, h: 66, id: 'torre' + i, i }; zonas.push(b);
          g.fillStyle = G.sel === i ? 'rgba(255,179,71,.3)' : 'rgba(255,255,255,.08)'; g.fillRect(b.x, b.y, b.w, b.h);
          if (G.sel === i) { g.strokeStyle = '#ffb347'; g.lineWidth = 2; g.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); }
          g.fillStyle = t.color; g.fillRect(b.x + 24, b.y + 7, 20, 18); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(b.x + 24, b.y + 7, 20, 3);
          g.textAlign = 'center'; g.fillStyle = G.oro >= t.costo ? '#fff' : '#8d7f68'; g.font = '700 11px sans-serif'; g.fillText(t.corto, b.x + 34, b.y + 42); g.fillStyle = G.oro >= t.costo ? '#ffd36a' : '#8d7f68'; g.fillText(`$${t.costo}`, b.x + 34, b.y + 58);
        });
      }
      if (!G.enOleada && !G.fin) {
        const bt = { x: 70, y: GY + FILAS * CEL - 40, w: 160, h: 34, id: 'oleada' }; zonas.push(bt);
        g.fillStyle = 'rgba(255,179,71,.92)'; g.fillRect(bt.x, bt.y, bt.w, bt.h); g.fillStyle = '#24160b'; g.textAlign = 'center'; g.font = '700 14px Georgia, serif'; g.fillText(G.oleada === 0 ? '¡Primera oleada!' : `Oleada ${G.oleada + 1}`, bt.x + bt.w / 2, bt.y + 22);
      }
      if (G.jefeAviso > 0) { g.globalAlpha = Math.min(1, G.jefeAviso); g.fillStyle = '#ff6b5e'; g.font = '700 22px Georgia, serif'; g.textAlign = 'center'; g.fillText('¡Llega un gólem!', LW / 2, GY + 30); g.globalAlpha = 1; }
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
