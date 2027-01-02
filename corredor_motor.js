// Carrera de Antrax: reglas del juego, sin pantalla (se prueba en Node). Un metro es un bloque.
// El camino sale solo de la semilla y de la distancia, así dos personas en un duelo corren exactamente lo mismo.
(() => {
  'use strict';
  const azar = (s) => { let a = (s | 0) || 1; return () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return (a >>> 0) / 4294967296; }; };
  const GRAV = 31, SALTO = 10.6, TIRA = .62, JEFE1 = 700, JEFE_CADA = 1300, ZONA_JEFE = 330;
  const velDe = (z) => 10.5 + 16.5 * (1 - Math.exp(-z / 2100));
  const reaccion = (z) => 1.16 - .5 * (1 - Math.exp(-z / 2600));
  // ancho en z, alturas que tocan al jugador
  const OBS = { valla: [.5, 0, .95], alta: [.5, 1.02, 3.2], muro: [1, 0, 3.4], charco: [3, -1, .12], plat: [0, 0, 1.25], vagon: [1.7, 0, 1.25], zombi: [.5, 0, 1.8], esqueleto: [.5, 0, 1.8], creeper: [.6, 0, 1.7], arana: [1, 0, .85], fantasma: [1, 1.05, 2.1], flecha: [.6, .7, 1.05], bola: [.8, .2, 1.7] };
  const ENEMIGO = { zombi: 20, esqueleto: 30, creeper: 40, arana: 30, fantasma: 30 };
  const BIOMAS = ['Pradera', 'Mina', 'Desierto', 'Nieve', 'Nether', 'End'], POR_BIOMA = 450;
  const JEFES = [{ id: 'ghast', n: 'Ghast' }, { id: 'wither', n: 'Calavera de tres cabezas' }, { id: 'dragon', n: 'Dragón del End' }];

  // Mejoras de la tienda: nombre, qué hace por nivel, precio base
  const MEJORAS = [
    { id: 'vida', n: 'Corazones', d: (k) => `Empiezas con ${2 + k} corazones`, max: 3, p: 400, r: 4 },
    { id: 'espada', n: 'Espada', d: (k) => `Golpeas a ${(4.2 + k * .7).toFixed(1)} bloques`, max: 5, p: 150, r: 2.1 },
    { id: 'iman', n: 'Imán', d: (k) => `Dura ${7 + k * 2} segundos`, max: 6, p: 90, r: 1.9 },
    { id: 'escudo', n: 'Escudo', d: (k) => `Dura ${8 + k * 3} segundos`, max: 6, p: 90, r: 1.9 },
    { id: 'doble', n: 'Monedas dobles', d: (k) => `Duran ${8 + k * 3} segundos`, max: 6, p: 120, r: 1.9 },
    { id: 'elitro', n: 'Élitro', d: (k) => `Vuelas ${5 + k} segundos`, max: 6, p: 140, r: 1.9 },
    { id: 'suerte', n: 'Suerte', d: (k) => `Poderes ${k * 12}% más seguidos`, max: 5, p: 200, r: 2 },
    { id: 'valor', n: 'Bolsa grande', d: (k) => `Cada moneda vale ${(1 + k * .25).toFixed(2).replace(/\.?0+$/, '')}`, max: 6, p: 250, r: 2.1 }
  ];
  const precio = (m, k) => Math.round(m.p * Math.pow(m.r, k) / 10) * 10;
  const MISIONES = [['metros', 'Corre {n} metros en una carrera', [400, 700, 1000, 1500, 2000, 2600, 3200, 4000, 5000, 6500]], ['monedas', 'Junta {n} monedas en una carrera', [80, 150, 220, 320, 450, 600, 750, 900, 1100, 1400]], ['enemigos', 'Derrota {n} enemigos', [5, 12, 20, 30, 45, 60, 80, 100, 130, 160]], ['tiradas', 'Agáchate bajo {n} obstáculos', [6, 12, 20, 30, 45, 60, 75, 90, 110, 140]], ['saltos', 'Salta {n} obstáculos', [10, 20, 30, 45, 60, 80, 100, 120, 150, 180]], ['jefes', 'Jefes vencidos: {n}', [1, 1, 2, 2, 3, 3, 4, 5, 6, 8]], ['limpio', 'Corre {n} metros sin que te golpeen', [200, 350, 500, 700, 900, 1200, 1500, 1800, 2200, 2800]], ['poderes', 'Recoge {n} poderes', [3, 5, 8, 10, 14, 18, 22, 26, 32, 40]]];
  const mision = (serie, i) => { const q = (serie * 3 + i) % MISIONES.length, m = MISIONES[q], n = m[2][Math.min(9, Math.floor(serie * .75))]; return { id: m[0], n, t: m[1].replace('{n}', n.toLocaleString('es-MX')) }; };

  function crear(o = {}) {
    const rr = azar(o.semilla || 1), duelo = !!o.duelo, mj = duelo ? {} : (o.mejoras || {}), k = (id) => mj[id] || 0, ev = [];
    const J = { z: 0, v: velDe(0), car: 0, x: 0, y: 0, vy: 0, suelo: true, tira: 0, vidas: (duelo ? 3 : 2 + k('vida')), inv: 0, monedas: 0, puntos: 0, mult: 1 + (duelo ? 0 : (o.mult || 0)), racha: 0, t: 0, obj: [], ef: { iman: 0, escudo: 0, doble: 0, elitro: 0 }, esp: 0, espCd: 0, jefe: null, jefes: 0, nj: 0, fin: false, quieto: 1.1, freno: 1, cuenta: { metros: 0, monedas: 0, enemigos: 0, tiradas: 0, saltos: 0, jefes: 0, limpio: 0, poderes: 0 }, desdeGolpe: 0, caza: 0 }; J.vidasMax = J.vidas;
    let prox = 34, ultPoder = 120, pat = -1, idj = azar((o.semilla || 1) ^ 77777), id = 0;
    const pon = (t, c, z, x = {}) => { const q = Object.assign({ t, c, z, id: ++id }, x); J.obj.push(q); return q; };
    const otro = (c) => { const a = [-1, 0, 1].filter((x) => x !== c); return a[Math.floor(rr() * 2)]; }, car = () => Math.floor(rr() * 3) - 1;
    const fila = (c, z, n, arco = 0) => { for (let i = 0; i < n; i++) pon('moneda', c, z + i * 1.7, { y: .7 + (arco ? Math.sin((i + .5) / n * Math.PI) * arco : 0) }); };
    const enJefe = (z) => z >= JEFE1 && (z - JEFE1) % JEFE_CADA < ZONA_JEFE;
    // cada patrón devuelve cuántos metros ocupa
    const PAT = [
      [0, (z) => { const l = car(); for (const c of [-1, 0, 1]) if (c !== l) pon('valla', c, z); fila(l, z - 3, 5); return 2; }],
      [0, (z) => { const c = car(); pon('muro', c, z); pon(rr() < .5 ? 'valla' : 'alta', otro(c), z); return 2; }],
      [0, (z) => { for (const c of [-1, 0, 1]) pon('valla', c, z); fila(car(), z - 4, 6, 1.5); return 2; }],
      [60, (z) => { for (const c of [-1, 0, 1]) pon('alta', c, z); fila(car(), z - 3, 5); return 2; }],
      [90, (z) => { pon('zombi', car(), z); const c = car(); fila(c, z + 1, 4); return 3; }],
      [130, (z) => { const l = car(); for (const c of [-1, 0, 1]) if (c !== l) pon('muro', c, z); const r = rr(); pon(r < .4 ? 'valla' : r < .8 ? 'alta' : 'zombi', l, z); return 2; }],
      [200, (z) => { const c = car(), n = 9 + Math.floor(rr() * 8); pon('plat', c, z, { l: n }); const d = otro(c); pon('muro', d, z + 3); fila(c, z + 3, Math.floor((n - 3) / 1.7)); for (const m of J.obj) if (m.t === 'moneda' && m.c === c && m.z >= z + 2 && m.z < z + n) m.y = 1.95; return n; }],
      [220, (z) => { for (const c of [-1, 0, 1]) pon('charco', c, z); fila(car(), z - 2.5, 5, 1.6); return 4; }],
      [260, (z) => { const c = car(); pon('vagon', c, z + 14, { z0: z + 14 }); pon('valla', otro(c), z + 4); return 9; }],
      [300, (z) => { const c = car(); pon('esqueleto', c, z + 6); fila(otro(c), z, 6); return 7; }],
      [380, (z) => { pon('arana', car(), z, { d: rr() < .5 ? -1 : 1 }); return 3; }],
      [450, (z) => { const c = rr() < .5 ? -1 : 1; pon('creeper', c, z); pon('valla', -c, z - 7); return 4; }],
      [520, (z) => { const c = car(); pon('fantasma', c, z); pon('fantasma', otro(c), z + 2); return 4; }],
      [650, (z) => { for (const c of [-1, 0, 1]) pon('alta', c, z); const s = 2.5 + velDe(z) * .62; for (const c of [-1, 0, 1]) pon('valla', c, z + s); return s + 2; }],
      [800, (z) => { const a = car(), b = otro(a), l = 12 + Math.floor(rr() * 8); pon('plat', a, z, { l }); pon('plat', b, z + 4, { l }); pon('zombi', 0 - a - b, z + 6); fila(a, z + 4, 5); for (const m of J.obj) if (m.t === 'moneda' && m.c === a && m.z >= z + 3 && m.z < z + l) m.y = 1.95; return l + 4; }],
      [950, (z) => { const c = car(); for (const d of [-1, 0, 1]) pon(d === c ? 'zombi' : 'muro', d, z); return 2; }],
      [1150, (z) => { const c = car(); pon('esqueleto', c, z + 8); pon('creeper', c === 0 ? 1 : -c, z); return 9; }],
      [1400, (z) => { for (const c of [-1, 0, 1]) pon('charco', c, z); const s = 4 + velDe(z) * .68; for (const c of [-1, 0, 1]) pon(c === 0 ? 'fantasma' : 'alta', c, z + s); return s + 2; }]
    ];
    function generar() {
      while (prox < J.z + 110) {
        const z = prox, h = reaccion(z) * velDe(z) * (duelo ? .96 : 1);
        if (enJefe(z) && !duelo) { if (rr() < .55) { const c = car(); pon(rr() < .5 ? 'valla' : 'alta', c, z); } fila(car(), z + 3, 3); prox += h * 1.5 + 9; continue; }
        let p; do { p = Math.floor(rr() * PAT.length); } while (PAT[p][0] > z || p === pat); pat = p; const l = PAT[p][1](z);
        if (z - ultPoder > 150 / (1 + k('suerte') * .12)) { const r = rr(), t = r < .3 ? 'iman' : r < .55 ? 'escudo' : r < .8 ? 'doble' : r < .93 || duelo ? (duelo ? 'escudo' : 'elitro') : 'corazon'; pon(t, car(), z + l + h * .5, { y: .8 }); ultPoder = z; }
        prox += l + h * (.86 + rr() * .3);
      }
    }
    const avisa = (e, d) => ev.push(Object.assign({ e }, d));
    function golpe(q) {
      if (J.inv > 0 || J.ef.elitro > 0 || J.fin) return false;
      if (J.ef.escudo > 0) { J.ef.escudo = 0; J.inv = 1.3; avisa('escudo', { x: J.x }); return false; }
      J.vidas--; J.inv = 1.9; J.freno = .5; J.racha = 0; J.desdeGolpe = J.z; J.caza = 1; avisa('golpe', { q: q && q.t });
      if (J.vidas <= 0) { if (o.totem && !J.usoTotem) { J.usoTotem = true; J.vidas = 2; J.inv = 3; avisa('totem'); } else { J.fin = true; avisa('fin', { q: q && q.t }); } } return true;
    }
    function mata(q, como) { q.ido = true; J.cuenta.enemigos++; J.racha++; const p = (ENEMIGO[q.t] || 10) * J.mult; J.puntos += p; avisa('mata', { t: q.t, c: q.c, z: q.z, p, como }); }
    Object.assign(J, {
      _gen: generar, ev: () => ev.splice(0), BIOMAS, bioma: () => Math.floor(J.z / POR_BIOMA) % BIOMAS.length,
      mover(d) { if (J.fin || J.quieto > 0) return false; const c = Math.max(-1, Math.min(1, J.car + d)); if (c === J.car) return false;
        const b = J.obj.find((q) => !q.ido && q.c === c && (q.t === 'plat' && J.z > q.z + 2.2 && J.z < q.z + q.l && J.y < .85 || q.t === 'muro' && Math.abs(q.z - J.z) < .9)); if (b && J.ef.elitro <= 0) { avisa('choca', { d }); J.x += d * .25; golpe(b); return false; } J.car = c; avisa('mueve', { d }); return true; },
      saltar() { if (J.fin || J.quieto > 0 || J.ef.elitro > 0) return false; if (!J.suelo) { J.pide = .16; return false; } J.vy = SALTO; J.suelo = false; J.tira = 0; avisa('salta'); return true; },
      tirar() { if (J.fin || J.quieto > 0 || J.ef.elitro > 0) return false; if (!J.suelo) J.vy = -19; J.tira = TIRA; avisa('tira'); return true; },
      golpear() { if (J.fin || J.quieto > 0 || J.espCd > 0) return false; J.esp = .2; J.espCd = .36; avisa('espada'); return true; },
      alto() { return J.tira > 0 ? .78 : 1.75; },
      paso(dt) {
        if (J.fin) return; J.t += dt; if (J.quieto > 0) { J.quieto -= dt; generar(); if (J.quieto <= 0) avisa('ya'); return; }
        J.freno = Math.min(1, J.freno + dt * .55); J.v = velDe(J.z) * J.freno * (J.ef.elitro > 0 ? 1.45 : 1); const dz = J.v * dt, z0 = J.z; J.z += dz; J.cuenta.metros = Math.floor(J.z); J.cuenta.limpio = Math.max(J.cuenta.limpio, Math.floor(J.z - J.desdeGolpe)); J.puntos += dz * J.mult;
        J.x += (J.car - J.x) * Math.min(1, dt * 15); J.inv = Math.max(0, J.inv - dt); J.tira = Math.max(0, J.tira - dt); J.esp = Math.max(0, J.esp - dt); J.espCd = Math.max(0, J.espCd - dt); J.caza = Math.max(0, J.caza - dt * .16); if (J.pide) J.pide = Math.max(0, J.pide - dt); for (const e in J.ef) if (J.ef[e] > 0) { J.ef[e] = Math.max(0, J.ef[e] - dt); if (!J.ef[e]) { avisa('acaba', { q: e }); if (e === 'elitro') J.inv = Math.max(J.inv, 1.2); } }
        generar();
        // altura del piso bajo los pies (plataformas con escalón)
        let piso = 0; for (const q of J.obj) if (q.t === 'plat' && !q.ido && Math.abs(q.c - J.x) < .55 && J.z > q.z && J.z < q.z + q.l) { const s = Math.min(1, (J.z - q.z) / 2.2) * 1.25; if (J.y >= s - .6) piso = Math.max(piso, s); }
        if (J.ef.elitro > 0) { J.y += (4.4 - J.y) * Math.min(1, dt * 4); J.vy = 0; J.suelo = false; if (!J._cielo || J._cielo < J.z + 12) { const c = J._cc = J._cc === undefined ? 0 : Math.max(-1, Math.min(1, J._cc + (Math.floor(idj() * 3) - 1))), a = Math.max(J.z + 12, J._cielo || 0); for (let i = 0; i < 6; i++) pon('moneda', c, a + i * 1.8, { y: 5.1, aire: 1 }); J._cielo = a + 14; } }
        else if (J.suelo) { if (piso < J.y - .05) { J.suelo = false; J.vy = 0; } else J.y = piso; } else { J.vy -= GRAV * dt; J.y += J.vy * dt; if (J.y <= piso && J.vy <= 0) { J.y = piso; J.vy = 0; J.suelo = true; avisa('cae'); if (J.pide > 0) { J.pide = 0; J.saltar(); } } }
        // objetos
        const alcance = 4.2 + k('espada') * .7, a0 = J.y, a1 = J.y + J.alto();
        for (const q of J.obj) {
          if (q.ido) continue; const g = q.z - J.z;
          if (q.t === 'moneda') { if (J.ef.iman > 0 && g < 9 && g > -1 && !q.va) q.va = .01; if (q.va) q.va += dt * 5; if (q.va > 1 || g < .7 && g > -dz - .5 && Math.abs(q.c - J.x) < .5 && Math.abs(q.y - (J.y + .9)) < 1.15) { q.ido = true; const n = J.ef.doble > 0 ? 2 : 1; J.monedas += n; J.cuenta.monedas += n; J.puntos += 2 * J.mult; avisa('moneda', { c: q.c, z: q.z, y: q.y }); } continue; }
          if (q.y !== undefined && !OBS[q.t]) { if (g < .9 && g > -dz - .4 && Math.abs(q.c - J.x) < .55 && J.y < 2.2) { q.ido = true; J.cuenta.poderes++; if (q.t === 'corazon') J.vidas = Math.min(J.vidasMax + 1, J.vidas + 1); else J.ef[q.t] = { iman: 7 + k('iman') * 2, escudo: 8 + k('escudo') * 3, doble: 8 + k('doble') * 3, elitro: 5 + k('elitro') }[q.t]; avisa('poder', { q: q.t }); } continue; }
          // comportamiento, siempre según la distancia recorrida
          if (q.t === 'vagon' && g < 46) q.z -= dz * .55; else if (q.t === 'zombi' && g < 26) q.z -= dz * .12; else if (q.t === 'arana' && g < 20) { const m = Math.min(1, (20 - g) / 11), c0 = q.c0 === undefined ? (q.c0 = q.c) : q.c0; let c1 = c0 + q.d; if (c1 > 1 || c1 < -1) c1 = c0 - q.d; q.c = c0 + (c1 - c0) * m; } else if (q.t === 'esqueleto' && g < 32 && !q.tiro && g > 9) { q.tiro = true; pon('flecha', q.c, q.z - 1, { mia: q.id }); avisa('flecha', { c: q.c, z: q.z }); } else if (q.t === 'flecha') { q.z -= dz * .75; if (q.z < J.z - 4) q.ido = true; }
          else if (q.t === 'creeper') { if (g < 9.5 && !q.mecha) { q.mecha = true; avisa('mecha', { c: q.c, z: q.z }); } if (g < 1.3) { q.ido = true; avisa('explota', { c: q.c, z: q.z }); if (Math.abs(q.c - J.x) < 1.35 && J.y < 2.4) golpe(q); continue; } }
          else if (q.t === 'bola') { if (q.vuelve) { q.z += (J.v + 26) * dt; if (J.jefe && q.z > J.z + 17) { q.ido = true; dano(); } } else { q.z -= 9 * dt; if (q.z < J.z - 3) q.ido = true; } }
          if (J.esp > 0 && g < alcance && g > -.6 && Math.abs(q.c - J.x) < (q.t === 'creeper' ? 1.25 : .8)) { if (ENEMIGO[q.t]) { mata(q, 'espada'); continue; } if (q.t === 'bola' && !q.roja && !q.vuelve) { q.vuelve = true; avisa('devuelve', { c: q.c, z: q.z }); continue; } if (q.t === 'flecha') { q.ido = true; avisa('corta', { c: q.c, z: q.z }); continue; } }
          const b = OBS[q.t]; if (!b || q.vuelve) continue;
          if (q.t === 'plat') { if (g < 0 && g > -q.l && Math.abs(q.c - J.x) < .5 && J.y < .5 && J.z > q.z + 2.2) golpe(q); continue; }
          const cerca = q.t === 'charco' ? (J.z > q.z && J.z < q.z + b[0]) : g <= b[0] && g > -b[0] - dz;
          if (cerca && Math.abs(q.c - J.x) < .62) { if (a0 < b[2] && a1 > b[1]) { if (!q.dio) { q.dio = true; if (J.inv > 0 && ENEMIGO[q.t] && J.ef.elitro <= 0) { /* pasa a través mientras parpadea */ } golpe(q); if (q.t === 'bola' || q.t === 'flecha') q.ido = true; } } }
          else if (!q.libre && g < -b[0] && Math.abs(q.c - J.x) < .6 && !q.dio) { q.libre = true; if (b[1] > .9) J.cuenta.tiradas++; else if (J.ef.elitro <= 0) { J.cuenta.saltos++; if (q.t === 'arana' || q.t === 'zombi') { mata(q, 'salto'); } } }
        }
        J.obj = J.obj.filter((q) => !q.ido && q.z + (q.l || 0) > J.z - 12);
        if (!duelo) jefe(dt); if (!enJefe(J.z) && J.jefe) { avisa('huye', { j: J.jefe.id }); J.jefe = null; }
      }
    });
    function jefe(dt) {
      if (!J.jefe) { if (enJefe(J.z) && (J.z - JEFE1) % JEFE_CADA < 30 && J._uj !== Math.floor((J.z - JEFE1) / JEFE_CADA)) { J._uj = Math.floor((J.z - JEFE1) / JEFE_CADA); const d = JEFES[J._uj % 3], h = Math.min(8, 3 + J._uj); J.jefe = { id: d.id, n: d.n, hp: h, max: h, t: 2.4, x: 0, in: 0, daño: 0 }; avisa('jefe', { n: d.n, id: d.id }); } return; }
      const B = J.jefe; B.in = Math.min(1, B.in + dt * .8); B.daño = Math.max(0, B.daño - dt); if (B.va) { B.va -= dt; if (B.va <= 0) J.jefe = null; return; } B.x += (Math.sin(J.t * .9) - B.x) * dt * 2; B.t -= dt;
      if (B.t <= 0) { const n = J._uj || 0; B.t = Math.max(.85, 1.75 - n * .14); const c = idj() < .7 ? J.car : Math.floor(idj() * 3) - 1, roja = n > 0 && idj() < Math.min(.45, .16 + n * .07); pon('bola', c, J.z + 15, { roja }); if (n > 1 && idj() < .35) pon('bola', c === 0 ? 1 : 0, J.z + 16.5, { roja: true }); avisa('tira_bola', { c }); }
    }
    function dano() { const B = J.jefe; if (!B || B.va) return; B.hp--; B.daño = .35; J.puntos += 60 * J.mult; avisa('dano', { hp: B.hp }); if (B.hp <= 0) { B.va = 1.6; J.jefes++; J.cuenta.jefes++; const p = 60 + 40 * (J._uj || 0), q = 500 * J.mult; J.monedas += p; J.cuenta.monedas += p; J.puntos += q; for (const b of J.obj) if (b.t === 'bola') b.ido = true; avisa('vence', { n: B.n, id: B.id, m: p, p: q }); } }
    if (o.impulso && !duelo) { J.ef.elitro = 9; J.y = 1; J.suelo = false; }
    generar(); return J;
  }
  const M = { crear, MEJORAS, MISIONES, mision, precio, JEFES, BIOMAS, POR_BIOMA, OBS, ENEMIGO, velDe, reaccion, enJefe: (z) => z >= JEFE1 && (z - JEFE1) % JEFE_CADA < ZONA_JEFE };
  if (typeof window !== 'undefined') window.MotorCarrera = M; if (typeof module !== 'undefined') module.exports = M;
})();
