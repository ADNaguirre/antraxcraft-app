// Reglas de la Defensa de la Taberna, sin dibujo: mapas, torres, enemigos, poderes, taller y rondas.
// Las distancias van en casillas y el tiempo en segundos. Funciona igual en el navegador y en Node (para simular partidas).
((raiz) => {
  'use strict';
  const COLS = 6, FILAS = 8;

  const MAPAS = [
    { id: 'pradera', nombre: 'Pradera', meta: 15, hp: 1, oro: 140, rutas: [[[0, 0], [5, 0], [5, 2], [0, 2], [0, 4], [5, 4], [5, 6], [0, 6]]], bloq: [],
      txt: 'Un camino largo y tranquilo. Ideal para aprender.', mezcla: [[1, 'zombi'], [3, 'arana'], [5, 'esqueleto'], [8, 'creeper'], [11, 'slime']], jefes: ['creeperon', 'golem'] },
    { id: 'bosque', nombre: 'Bosque Oscuro', meta: 20, hp: 1.05, oro: 160, rutas: [[[2, 0], [2, 2], [0, 2], [0, 5], [3, 5], [3, 3], [5, 3], [5, 7], [1, 7]]], bloq: [],
      txt: 'Arañas rápidas y fantasmas que vuelan en línea recta.', mezcla: [[1, 'arana'], [2, 'zombi'], [4, 'slime'], [6, 'fantasma'], [9, 'creeper'], [12, 'bruja']], jefes: ['reyslime', 'reina'] },
    { id: 'desierto', nombre: 'Desierto', meta: 25, hp: 1.05, oro: 190, rutas: [[[0, 0], [0, 3], [2, 3], [2, 5], [0, 5], [0, 7], [5, 7]], [[5, 0], [5, 3], [2, 3], [2, 5], [0, 5], [0, 7], [5, 7]]], bloq: [],
      txt: 'Entran por dos lados a la vez.', mezcla: [[1, 'momia'], [2, 'esqueleto'], [4, 'arana'], [7, 'caballero'], [10, 'creeper'], [14, 'bruja']], jefes: ['reyhueso', 'reina', 'faraon'] },
    { id: 'mina', nombre: 'Mina Profunda', meta: 25, hp: 1.35, oro: 200, rutas: [[[0, 0], [5, 0], [5, 7], [0, 7], [0, 2], [3, 2], [3, 5], [2, 5]]], bloq: [],
      txt: 'Una espiral con caballeros de armadura gruesa.', mezcla: [[1, 'esqueleto'], [2, 'slime'], [4, 'caballero'], [6, 'creeper'], [9, 'bruja'], [13, 'ender']], jefes: ['golem', 'reyslime', 'guardian'] },
    { id: 'infierno', nombre: 'Nether', meta: 30, hp: 1.25, oro: 220, rutas: [[[3, 0], [3, 1], [0, 1], [0, 3], [5, 3], [5, 5], [2, 5], [2, 7], [5, 7]]], bloq: [[1, 2], [3, 4], [0, 5], [4, 6]],
      txt: 'La lava ocupa casillas y a los blaze no les afecta el fuego.', mezcla: [[1, 'momia'], [2, 'blaze'], [4, 'slime'], [6, 'caballero'], [9, 'fantasma'], [13, 'ender'], [16, 'bruja']], jefes: ['hechicera', 'reyhueso', 'senor'] },
    { id: 'fin', nombre: 'El Fin', meta: 35, hp: 1.12, oro: 260, rutas: [[[0, 0], [0, 2], [2, 2], [2, 4], [0, 4], [0, 6], [3, 6], [3, 7]], [[3, 0], [5, 0], [5, 2], [4, 2], [4, 4], [5, 4], [5, 6], [3, 6], [3, 7]]], bloq: [[0, 7], [5, 7], [3, 3]],
      txt: 'Dos caminos, enemigos que se teletransportan y el dragón.', mezcla: [[1, 'ender'], [2, 'esqueleto'], [4, 'fantasma'], [6, 'caballero'], [8, 'blaze'], [12, 'bruja'], [16, 'creeper']], jefes: ['espectro', 'guardian', 'coloso', 'dragon'] }
  ];

  // desde: mapas que hay que haber ganado para usarla.
  const TORRES = [
    { id: 'arquero', nombre: 'Arquero', corto: 'Arquero', costo: 40, desde: 0, color: '#b7d96a', dano: 9, ritmo: 0.65, alcance: 1.75, vel: 6, txt: 'Rápido y barato.',
      esp: [{ id: 'rafaga', nombre: 'Ráfaga', txt: 'Dispara el doble de rápido' }, { id: 'franco', nombre: 'Francotirador', txt: 'Mucho daño y alcance' }] },
    { id: 'hielo', nombre: 'Mago de hielo', corto: 'Hielo', costo: 60, desde: 0, color: '#7fe3ff', dano: 4, ritmo: 0.95, alcance: 1.7, vel: 5, txt: 'Frena a los enemigos.',
      esp: [{ id: 'ventisca', nombre: 'Ventisca', txt: 'Frena a todo el grupo' }, { id: 'escarcha', nombre: 'Escarcha', txt: 'El helado recibe +35% de daño' }] },
    { id: 'tnt', nombre: 'Cañón TNT', corto: 'TNT', costo: 85, desde: 0, color: '#ff6b5e', dano: 26, ritmo: 1.7, alcance: 1.7, vel: 3.6, area: 0.7, tierra: true, txt: 'Daño en área. No alcanza a los que vuelan.',
      esp: [{ id: 'bombardeo', nombre: 'Bombardeo', txt: 'Explosión enorme' }, { id: 'pesada', nombre: 'Carga pesada', txt: 'Doble daño y aturde' }] },
    { id: 'rayo', nombre: 'Pararrayos', corto: 'Rayo', costo: 110, desde: 0, color: '#ffe066', dano: 14, ritmo: 1.25, alcance: 1.7, cadena: 3, txt: 'Salta entre varios enemigos.',
      esp: [{ id: 'tormenta', nombre: 'Tormenta', txt: 'Salta a 8 enemigos' }, { id: 'sobrecarga', nombre: 'Sobrecarga', txt: 'Más del doble de daño' }] },
    { id: 'veneno', nombre: 'Alquimista', corto: 'Veneno', costo: 95, desde: 1, color: '#9be05a', dano: 5, ritmo: 1.1, alcance: 1.8, vel: 4.5, veneno: 11, txt: 'Envenena e ignora la armadura.',
      esp: [{ id: 'plaga', nombre: 'Plaga', txt: 'Envenena a todo el grupo' }, { id: 'acido', nombre: 'Ácido', txt: 'Doble veneno y rompe armaduras' }] },
    { id: 'ballesta', nombre: 'Ballesta gigante', corto: 'Ballesta', costo: 150, desde: 2, color: '#d9a066', dano: 78, ritmo: 2.4, alcance: 2.9, vel: 10, perfora: true, txt: 'Muy lejos, muy fuerte. Atraviesa armaduras.',
      esp: [{ id: 'lanza', nombre: 'Perforante', txt: 'Golpea a 4 enemigos' }, { id: 'cazajefes', nombre: 'Cazajefes', txt: 'Triple daño a jefes' }] },
    { id: 'mina', nombre: 'Mina de oro', corto: 'Mina', costo: 120, desde: 2, color: '#ffd36a', oro: 16, txt: 'Da oro al terminar cada ronda.',
      esp: [{ id: 'filon', nombre: 'Filón', txt: 'Produce el doble' }, { id: 'banco', nombre: 'Banco', txt: '+6% del oro que guardes' }] },
    { id: 'fuego', nombre: 'Lanzallamas', corto: 'Fuego', costo: 130, desde: 3, color: '#ff8a3c', dano: 7, ritmo: 0.22, alcance: 1.3, area: 0.5, fuego: true, txt: 'Quema sin parar a corta distancia.',
      esp: [{ id: 'infierno', nombre: 'Infierno', txt: 'Más alcance y más grande' }, { id: 'azul', nombre: 'Fuego azul', txt: 'Doble daño, quema hasta a los blaze' }] },
    { id: 'faro', nombre: 'Faro', corto: 'Faro', costo: 160, desde: 4, color: '#b69bff', apoyo: 0.2, alcance: 1.5, txt: 'Las torres vecinas pegan más fuerte.',
      esp: [{ id: 'estandarte', nombre: 'Estandarte', txt: 'Mucho más daño a las vecinas' }, { id: 'reloj', nombre: 'Reloj', txt: 'Las vecinas disparan 25% más rápido' }] }
  ];
  const TORRE = Object.fromEntries(TORRES.map((t) => [t.id, t]));
  const MODOS = [['primero', 'Al primero'], ['fuerte', 'Al más fuerte'], ['cerca', 'Al más cercano']];

  const ENEMIGOS = {
    zombi: { nombre: 'Zombi', hp: 30, vel: 0.6, oro: 5, tam: 10 },
    momia: { nombre: 'Momia', hp: 38, vel: 0.55, oro: 6, tam: 10 },
    arana: { nombre: 'Araña', hp: 20, vel: 1.12, oro: 5, tam: 9 },
    esqueleto: { nombre: 'Esqueleto', hp: 36, vel: 0.8, oro: 7, tam: 10 },
    creeper: { nombre: 'Creeper', hp: 48, vel: 0.68, oro: 9, tam: 11, vidas: 2 },
    slime: { nombre: 'Slime', hp: 44, vel: 0.55, oro: 4, tam: 11, parte: 'slimito', txt: 'se divide en dos' },
    slimito: { nombre: 'Slime chico', hp: 14, vel: 0.85, oro: 2, tam: 6 },
    fantasma: { nombre: 'Fantasma', hp: 26, vel: 0.34, oro: 8, tam: 10, vuela: true, txt: 'vuela en línea recta' },
    caballero: { nombre: 'Caballero', hp: 60, vel: 0.5, oro: 11, tam: 11, vidas: 2, armadura: 0.5, txt: 'su armadura para la mitad del daño' },
    bruja: { nombre: 'Bruja', hp: 55, vel: 0.52, oro: 13, tam: 10, cura: 0.035, txt: 'cura a los que van cerca' },
    ender: { nombre: 'Ender', hp: 52, vel: 0.62, oro: 11, tam: 12, salta: true, txt: 'se teletransporta hacia adelante' },
    blaze: { nombre: 'Blaze', hp: 50, vel: 0.72, oro: 10, tam: 10, ignifugo: true, txt: 'no le hace nada el fuego; el hielo le duele el triple' },
    creeperon: { nombre: 'Creeper gigante', hp: 480, vel: 0.46, oro: 90, tam: 17, vidas: 5, jefe: true, explota: true, txt: 'al morir aturde a las torres cercanas' },
    reyslime: { nombre: 'Rey slime', hp: 420, vel: 0.42, oro: 90, tam: 18, vidas: 5, jefe: true, parte: 'slime', partes: 5, txt: 'al morir se divide en cinco' },
    reyhueso: { nombre: 'Rey esqueleto', hp: 500, vel: 0.44, oro: 100, tam: 16, vidas: 5, jefe: true, cria: 'esqueleto', txt: 'llama esqueletos' },
    hechicera: { nombre: 'Gran hechicera', hp: 520, vel: 0.42, oro: 110, tam: 15, vidas: 5, jefe: true, cura: 0.012, txt: 'cura a su grupo y a ella misma' },
    espectro: { nombre: 'Espectro', hp: 380, vel: 0.24, oro: 110, tam: 17, vidas: 5, jefe: true, vuela: true, txt: 'vuela directo a la taberna' },
    coloso: { nombre: 'Coloso ender', hp: 600, vel: 0.4, oro: 130, tam: 17, vidas: 6, jefe: true, salta: true, txt: 'se teletransporta hacia adelante' },
    golem: { nombre: 'Gólem de hierro', hp: 520, vel: 0.44, oro: 90, tam: 16, vidas: 5, jefe: true },
    reina: { nombre: 'Reina araña', hp: 460, vel: 0.6, oro: 100, tam: 16, vidas: 5, jefe: true, cria: 'arana', txt: 'suelta arañas' },
    faraon: { nombre: 'Faraón', hp: 520, vel: 0.42, oro: 110, tam: 16, vidas: 5, jefe: true, armadura: 0.35, txt: 'lleva armadura' },
    guardian: { nombre: 'Guardián de la mina', hp: 640, vel: 0.4, oro: 120, tam: 17, vidas: 6, jefe: true, armadura: 0.45, furia: true, txt: 'acelera cuando está herido' },
    senor: { nombre: 'Señor de las llamas', hp: 700, vel: 0.44, oro: 130, tam: 17, vidas: 6, jefe: true, ignifugo: true, cria: 'blaze', txt: 'suelta blazes' },
    dragon: { nombre: 'Dragón del vacío', hp: 520, vel: 0.2, oro: 150, tam: 20, vidas: 8, jefe: true, vuela: true, cura: 0.01, txt: 'vuela directo a la taberna' }
  };

  const PODERES = [
    { id: 'meteoro', nombre: 'Meteoro', costo: 90, sube: 1.35, txt: 'Toca dónde cae', punto: true },
    { id: 'helada', nombre: 'Helada', costo: 80, sube: 1.35, txt: 'Congela todo 3 s' },
    { id: 'fiebre', nombre: 'Fiebre', costo: 100, sube: 1.35, txt: 'Disparan doble 10 s' },
    { id: 'reparar', nombre: 'Reparar', costo: 120, sube: 1.6, txt: 'Recupera 5 vidas' }
  ];
  const TALLER = [
    { id: 'oro', nombre: 'Cofre lleno', max: 5, txt: (n) => `+${n * 25} de oro al empezar` },
    { id: 'dano', nombre: 'Armas afiladas', max: 5, txt: (n) => `+${n * 5}% de daño` },
    { id: 'alcance', nombre: 'Vista de águila', max: 3, txt: (n) => `+${n * 5}% de alcance` },
    { id: 'vidas', nombre: 'Puerta reforzada', max: 4, txt: (n) => `+${n * 3} vidas` },
    { id: 'botin', nombre: 'Bolsa grande', max: 4, txt: (n) => `+${n * 6}% de oro por monstruo` },
    { id: 'rebaja', nombre: 'Buen precio', max: 3, txt: (n) => `-${n * 5}% en torres y mejoras` }
  ];
  const DIF = [{ nombre: 'Normal', hp: 1 }, { nombre: 'Difícil', hp: 1.6 }];
  const costoTaller = (nivel) => nivel + 1;                    // estrellas para pasar de nivel a nivel + 1
  const gastado = (taller) => TALLER.reduce((s, x) => { let t = 0; for (let i = 0; i < (taller[x.id] || 0); i++) t += costoTaller(i); return s + t; }, 0);

  // ---------- Rutas ----------
  const medirRuta = (pts) => { const tr = []; let largo = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); tr.push(d); largo += d; } return { pts, tr, largo }; };
  const geo = MAPAS.map((m) => {
    const camino = new Set(), rutas = m.rutas.map((r) => {
      for (let i = 1; i < r.length; i++) { let [x, y] = r[i - 1]; const [a, b] = r[i], dx = Math.sign(a - x), dy = Math.sign(b - y); camino.add(y * COLS + x); while (x !== a || y !== b) { x += dx; y += dy; camino.add(y * COLS + x); } }
      const c = r.map(([x, y]) => [x + 0.5, y + 0.5]); return medirRuta([[c[0][0], -0.5], ...c]);
    });
    const fin = rutas[0].pts[rutas[0].pts.length - 1], aire = m.rutas.map((r) => medirRuta([[r[0][0] + 0.5, -0.5], fin]));
    const bloq = new Set(m.bloq.map(([c, f]) => f * COLS + c)), libres = [];
    for (let i = 0; i < COLS * FILAS; i++) if (!camino.has(i) && !bloq.has(i)) libres.push(i);
    return { camino, bloq, libres, rutas, aire, fin };
  });
  function en(ruta, s) {
    let i = 0; const { tr, pts } = ruta; while (i < tr.length - 1 && s > tr[i]) { s -= tr[i]; i++; }
    const k = Math.max(0, Math.min(1, s / tr[i])); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
  }

  // ---------- Rondas ----------
  // Un jefe distinto en cada ronda 10, 20, 30 y en la final. En modo infinito van rotando todos.
  const JEFES = Object.keys(ENEMIGOS).filter((k) => ENEMIGOS[k].jefe);
  function jefeDe(mapa, n) {
    const m = MAPAS[mapa]; if (n === m.meta) return m.jefes[m.jefes.length - 1];
    if (n < m.meta) return n % 10 ? null : m.jefes[n / 10 - 1];
    if (n % 5) return null; const otros = JEFES.filter((j) => j !== m.jefes[m.jefes.length - 1]); return otros[((n - m.meta) / 5 - 1 + mapa * 2) % otros.length];
  }
  function oleada(mapa, n, dif) {
    const m = MAPAS[mapa], tipos = m.mezcla.filter(([d]) => n >= d).map(([, t]) => t), lista = [], horda = n % 5 === 3 && n > 5;
    const k = Math.min(48, 6 + Math.floor(n * 1.45) + (horda ? 6 : 0));
    for (let i = 0; i < k; i++) { let t = tipos[(i * 7 + n * 3 + Math.floor(i / 3)) % tipos.length]; if ((t === 'bruja' && i % 4) || (t === 'fantasma' && i % 3)) t = tipos[i % 2]; lista.push(t); }
    const jefe = jefeDe(mapa, n);
    if (jefe) { lista.splice(Math.floor(lista.length / 2), 0, jefe); if (n > m.meta && n % 10 === 0) lista.push(JEFES[(JEFES.indexOf(jefe) + 5) % JEFES.length]); }
    let mult = (1 + 0.16 * n + 0.012 * n * n) * m.hp * DIF[dif || 0].hp; if (n > m.meta) mult *= Math.pow(1.055, n - m.meta);
    return { n, lista, mult, jefe, horda, intervalo: Math.max(0.36, (horda ? 0.7 : 1.05) - n * 0.02) };
  }
  // Resumen de lo que viene: [[id, cantidad], …]
  function proxima(mapa, n) { const c = new Map(); for (const t of oleada(mapa, n, 0).lista) c.set(t, (c.get(t) || 0) + 1); return [...c].sort((a, b) => (ENEMIGOS[b[0]].jefe ? 1 : 0) - (ENEMIGOS[a[0]].jefe ? 1 : 0) || b[1] - a[1]); }

  // ---------- Partida ----------
  function nueva({ mapa = 0, dif = 0, taller = {}, semilla = 1, guardado = null } = {}) {
    let s = semilla >>> 0 || 1; const rr = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const T = (k) => taller[k] || 0, max = 20 + T('vidas') * 3;
    const G = { mapa, dif, rr, oro: MAPAS[mapa].oro + T('oro') * 25, vidas: max, max, oleada: 0, enOleada: false, cola: [], espera: 0, enemigos: [], torres: [], balas: [], ev: [], t: 0, bajas: 0, fiebre: 0, usos: {}, infinito: false, fin: null, def: null, num: 0,
      mDano: 1 + T('dano') * 0.05, mAlc: 1 + T('alcance') * 0.05, mBotin: 1 + T('botin') * 0.06, mCosto: 1 - T('rebaja') * 0.05 };
    if (guardado) {
      Object.assign(G, { oro: guardado.oro, vidas: Math.min(guardado.vidas, G.max), oleada: guardado.oleada, bajas: guardado.bajas || 0, usos: guardado.usos || {}, infinito: !!guardado.infinito });
      for (const [id, cas, nv, esp, modo, inv] of guardado.torres) if (TORRE[id] && geo[mapa].libres.includes(cas)) G.torres.push({ id, cas, x: cas % COLS + 0.5, y: Math.floor(cas / COLS) + 0.5, nv, esp: esp || null, modo: modo || 'primero', inv, frio: 0, ang: 0 });
      recalcular(G);
    }
    return G;
  }
  const guardar = (G) => ({ mapa: G.mapa, dif: G.dif, oro: Math.floor(G.oro), vidas: G.vidas, oleada: G.oleada, bajas: G.bajas, usos: G.usos, infinito: G.infinito, torres: G.torres.map((t) => [t.id, t.cas, t.nv, t.esp, t.modo, t.inv]) });

  // Calcula una vez los números finales de cada torre (nivel, especialidad, maestría, faros y taller).
  function recalcular(G) {
    for (const t of G.torres) {
      const d = TORRE[t.id], n = Math.min(t.nv, 4) - 1, m = Math.max(0, t.nv - 5), alta = t.nv >= 5 ? 1.35 : 1, sube = (1 + 0.55 * n) * alta * Math.pow(1.17, m), e = t.esp;
      const s = { dano: (d.dano || 0) * sube * G.mDano, ritmo: (d.ritmo || 0) * Math.pow(0.9, n), alcance: d.alcance ? d.alcance * (d.apoyo ? 1 : 1 + 0.08 * n) * G.mAlc : 0, area: d.area ? d.area * (1 + 0.12 * n) : 0, cadena: (d.cadena || 0) + (n >= 2 ? 1 : 0), lento: d.id === 'hielo' ? 0.52 - 0.04 * n : 0, dura: 1.4 + 0.4 * n, veneno: (d.veneno || 0) * sube * G.mDano, perfora: !!d.perfora, golpes: 1 };
      if (e === 'rafaga') s.ritmo *= 0.5; if (e === 'franco') { s.dano *= 2.1; s.alcance *= 1.45; }
      if (e === 'ventisca') s.area = 0.95; if (e === 'escarcha') { s.fragil = true; s.dano *= 2; }
      if (e === 'bombardeo') { s.area *= 1.6; s.dano *= 1.25; } if (e === 'pesada') { s.dano *= 2; s.aturde = 0.45; }
      if (e === 'tormenta') { s.cadena = 8; s.dano *= 1.2; } if (e === 'sobrecarga') s.dano *= 2.3;
      if (e === 'plaga') { s.area = 0.9; s.veneno *= 1.15; } if (e === 'acido') { s.veneno *= 2; s.acido = true; }
      if (e === 'lanza') s.golpes = 4; if (e === 'cazajefes') s.jefes = 3;
      if (e === 'infierno') { s.alcance *= 1.35; s.area *= 1.6; } if (e === 'azul') { s.dano *= 2; s.quemaTodo = true; }
      if (d.oro) s.oro = Math.round(d.oro * (1 + 0.6 * n) * alta * Math.pow(1.12, m) * (e === 'filon' ? 2 : 1));
      if (d.apoyo) { s.apoyo = d.apoyo + 0.07 * n + (t.nv >= 5 ? 0.07 : 0) + 0.03 * m + (e === 'estandarte' ? 0.3 : 0); s.prisa = e === 'reloj' ? 0.8 : 1; }
      t.s = s;
    }
    for (const t of G.torres) if (!t.s.apoyo && t.s.ritmo) {      // los faros no se suman entre sí: vale el mejor
      let a = 0, p = 1; for (const f of G.torres) if (f.s.apoyo && Math.hypot(f.x - t.x, f.y - t.y) <= f.s.alcance + 0.01) { a = Math.max(a, f.s.apoyo); p = Math.min(p, f.s.prisa); }
      t.s.dano *= 1 + a; t.s.veneno *= 1 + a; t.s.ritmo *= p; t.apoyada = a > 0;
    }
  }
  const costoTorre = (G, id) => Math.round(TORRE[id].costo * G.mCosto);
  function costoMejora(G, t) {
    const b = TORRE[t.id].costo * G.mCosto;
    return Math.round(t.nv < 4 ? b * 0.85 * t.nv : t.nv === 4 ? b * 4.5 : b * 3.6 * Math.pow(1.3, t.nv - 5));
  }
  const valorVenta = (t) => (t.rec ? t.inv : Math.round(t.inv * 0.65));      // recién puesta se devuelve completa
  function colocar(G, cas, id) {
    if (!geo[G.mapa].libres.includes(cas) || G.torres.some((t) => t.cas === cas) || !TORRE[id]) return null;
    const c = costoTorre(G, id); if (G.oro < c) return null;
    G.oro -= c; const t = { id, cas, x: cas % COLS + 0.5, y: Math.floor(cas / COLS) + 0.5, nv: 1, esp: null, modo: 'primero', inv: c, rec: true, frio: 0, ang: -1.57 }; G.torres.push(t); recalcular(G); return t;
  }
  function mejorar(G, t, esp) {
    if (!G.torres.includes(t)) return false; const c = costoMejora(G, t); if (G.oro < c) return false;
    if (t.nv === 4) { if (!TORRE[t.id].esp.some((e) => e.id === esp)) return false; t.esp = esp; }
    G.oro -= c; t.inv += c; t.nv++; recalcular(G); return true;
  }
  function vender(G, t) { if (!G.torres.includes(t)) return 0; const v = valorVenta(t); G.oro += v; G.torres = G.torres.filter((x) => x !== t); recalcular(G); return v; }

  const costoPoder = (G, id) => { const p = PODERES.find((x) => x.id === id); return Math.round(p.costo * Math.pow(p.sube, G.usos[id] || 0)); };
  function poder(G, id, x, y) {
    const c = costoPoder(G, id); if (G.fin || G.oro < c) return false;
    if (id === 'reparar') { if (G.vidas >= G.max) return false; G.vidas = Math.min(G.max, G.vidas + 5); }
    else if (!G.enOleada) return false;
    else if (id === 'helada') { for (const e of G.enemigos) e.aturdido = Math.max(e.aturdido, ENEMIGOS[e.id].jefe ? 1.5 : 3); }
    else if (id === 'fiebre') G.fiebre = 10;
    else { const d = 90 * G.def.mult; for (const e of G.enemigos.slice()) if (Math.hypot(e.x - x, e.y - y) <= 1.35) danar(G, e, d, { perfora: true }); }
    G.oro -= c; G.usos[id] = (G.usos[id] || 0) + 1; G.ev.push({ t: 'poder', id, x, y }); return true;
  }

  function lanzar(G) {
    if (G.enOleada || G.fin) return false;
    G.oleada++; G.def = oleada(G.mapa, G.oleada, G.dif); G.cola = G.def.lista.slice(); G.espera = 0; G.enOleada = true; G.num = 0; for (const t of G.torres) t.rec = false;
    G.ev.push({ t: 'ronda', n: G.oleada, jefe: G.def.jefe, horda: G.def.horda }); return true;
  }
  // Los jefes de las rondas 10, 20, 30... aguantan menos y quitan 2 vidas menos que el jefe final de un mapa.
  const cadaDiez = (n) => n % 10 === 0, fuerzaJefe = (n) => (cadaDiez(n) ? (1 + n * 0.022) * 0.8 : 1 + n * 0.045);
  function nacer(G, id, ruta, s, frac) {
    const d = ENEMIGOS[id], hp = Math.max(1, Math.round(d.hp * G.def.mult * (d.jefe ? fuerzaJefe(G.oleada) : 1) * (frac || 1)));
    const e = { id, hp, max: hp, r: ruta, s: s || 0, vel: d.vel, lento: 0, f: 1, aturdido: 0, ven: 0, venD: 0, fragil: 0, arm: d.armadura || 0, andar: G.rr() * 6, destello: 0, rel: 2 + G.rr() * 2, dx: (G.rr() - 0.5) * 0.24, x: 0, y: 0 };
    ubicar(G, e); G.enemigos.push(e); return e;
  }
  const via = (G, e) => (ENEMIGOS[e.id].vuela ? geo[G.mapa].aire : geo[G.mapa].rutas)[e.r];
  function ubicar(G, e) { const p = en(via(G, e), e.s); e.x = p[0] + e.dx; e.y = p[1]; }
  function danar(G, e, d, o) {
    if (e.muerto) return; const def = ENEMIGOS[e.id];
    if (o.fuego && def.ignifugo && !o.quemaTodo) { G.ev.push({ t: 'inmune', x: e.x, y: e.y }); return; }
    if (e.arm && !o.perfora) d *= 1 - e.arm; if (e.fragil > 0) d *= 1.35; if (o.hielo && def.ignifugo) d *= 3; if (o.jefes && def.jefe) d *= o.jefes;
    e.hp -= d; e.destello = 0.1; if (e.hp > 0) return;
    e.muerto = true; const oro = Math.max(1, Math.round(def.oro * G.mBotin)); G.oro += oro; G.bajas++; G.ev.push({ t: 'muere', id: e.id, x: e.x, y: e.y, oro });
    if (def.explota) { for (const t of G.torres) if (Math.hypot(t.x - e.x, t.y - e.y) <= 1.6) t.frio = Math.max(t.frio, 0) + 2.5; G.ev.push({ t: 'boom', id: 'tnt', x: e.x, y: e.y, r: 1.6 }); }
    if (def.parte) for (let i = 0; i < (def.partes || 2); i++) nacer(G, def.parte, e.r, Math.max(0, e.s - i * 0.35));
  }
  const cerca = (G, x, y, r) => G.enemigos.filter((e) => !e.muerto && Math.hypot(e.x - x, e.y - y) <= r);
  function impacto(G, b, e) {
    const s = b.s, d = TORRE[b.id], x = e.x, y = e.y;
    const uno = (o) => {
      if (s.lento) { const j = ENEMIGOS[o.id].jefe; o.lento = Math.max(o.lento, s.dura); o.f = j ? 0.75 : s.lento; if (s.fragil) o.fragil = s.dura; }
      if (s.veneno) { o.ven = 4; o.venD = Math.max(o.venD, s.veneno); if (s.acido) o.arm = 0; }
      if (s.aturde) o.aturdido = Math.max(o.aturdido, ENEMIGOS[o.id].jefe ? s.aturde / 3 : s.aturde);
      danar(G, o, s.dano, { perfora: s.perfora, jefes: s.jefes, hielo: !!s.lento });
    };
    if (s.area) { for (const o of cerca(G, x, y, s.area)) if (!(d.tierra && ENEMIGOS[o.id].vuela)) uno(o); G.ev.push({ t: 'boom', id: b.id, x, y, r: s.area }); }
    else if (s.golpes > 1) { uno(e); cerca(G, x, y, 1.3).filter((o) => o !== e).slice(0, s.golpes - 1).forEach(uno); G.ev.push({ t: 'boom', id: b.id, x, y, r: 0.5 }); }
    else uno(e);
  }
  function disparar(G, t, e) {
    const d = TORRE[t.id], s = t.s; t.ang = Math.atan2(e.y - t.y, e.x - t.x);
    if (d.fuego) { for (const o of cerca(G, e.x, e.y, s.area)) danar(G, o, s.dano, { fuego: true, quemaTodo: s.quemaTodo }); G.ev.push({ t: 'llama', x: t.x, y: t.y, a: t.ang, r: s.alcance, azul: s.quemaTodo }); return; }
    if (d.cadena) {
      const g = [e]; let a = e;
      while (g.length < s.cadena) { let m = null, md = 1.3; for (const o of G.enemigos) { if (o.muerto || g.includes(o)) continue; const q = Math.hypot(o.x - a.x, o.y - a.y); if (q < md) { md = q; m = o; } } if (!m) break; g.push(m); a = m; }
      G.ev.push({ t: 'rayo', pts: [[t.x, t.y], ...g.map((o) => [o.x, o.y])] }); for (const o of g) danar(G, o, s.dano, {}); return;
    }
    G.balas.push({ id: t.id, x: t.x, y: t.y - 0.2, obj: e, s, vel: d.vel, ang: t.ang }); G.ev.push({ t: 'tiro', id: t.id });
  }
  function elegir(G, t) {
    const d = TORRE[t.id]; let m = null, mv = -Infinity;
    for (const e of G.enemigos) {
      if (e.muerto || (d.tierra && ENEMIGOS[e.id].vuela) || (d.fuego && ENEMIGOS[e.id].ignifugo && !t.s.quemaTodo)) continue;
      const q = Math.hypot(e.x - t.x, e.y - t.y); if (q > t.s.alcance + 0.12) continue;
      const v = t.modo === 'fuerte' ? e.hp : t.modo === 'cerca' ? -q : e.s - via(G, e).largo; if (v > mv) { mv = v; m = e; }
    }
    return m;
  }
  function paso(G, dt) {
    if (G.fin) return; G.t += dt; if (G.fiebre > 0) G.fiebre -= dt; if (!G.enOleada) return;
    G.espera -= dt;
    if (G.cola.length && G.espera <= 0) { const id = G.cola.shift(); nacer(G, id, G.num++ % geo[G.mapa].rutas.length); G.espera = G.def.intervalo; }
    for (const e of G.enemigos.slice()) {
      if (e.muerto) continue; const d = ENEMIGOS[e.id];
      e.destello -= dt; e.lento -= dt; e.fragil -= dt; e.rel -= dt;
      if (e.ven > 0) { e.ven -= dt; danar(G, e, e.venD * dt, { perfora: true }); if (e.muerto) continue; e.destello = Math.min(e.destello, 0); if (e.ven <= 0) e.venD = 0; }
      if (d.cura) for (const o of cerca(G, e.x, e.y, 1.4)) if (o.hp < o.max) o.hp = Math.min(o.max, o.hp + o.max * (o === e || !ENEMIGOS[o.id].jefe ? d.cura : 0.004) * dt);
      if (e.aturdido > 0) { e.aturdido -= dt; continue; }
      e.andar += dt * 8;
      if (e.rel <= 0) { if (d.salta) { G.ev.push({ t: 'salto', x: e.x, y: e.y }); e.s += 1.2; e.rel = 3.6; } else if (d.cria) { nacer(G, d.cria, e.r, Math.max(0, e.s - 0.3), 0.6); e.rel = 3; } else e.rel = 9; }
      e.s += e.vel * (e.lento > 0 ? e.f : 1) * (d.furia && e.hp < e.max / 2 ? 1.6 : 1) * dt; ubicar(G, e);
      if (e.s >= via(G, e).largo) { e.muerto = true; G.vidas -= (d.vidas || 1) - (d.jefe && cadaDiez(G.oleada) ? 2 : 0); G.ev.push({ t: 'entra', x: e.x, y: e.y }); }
    }
    if (G.vidas <= 0) { G.vidas = 0; G.fin = 'perdio'; G.enOleada = false; return; }
    for (const t of G.torres) {
      if (!t.s.ritmo) continue; t.frio -= dt * (G.fiebre > 0 ? 2 : 1); if (t.frio > 0) continue;
      const e = elegir(G, t); if (e) { t.frio = Math.max(-dt, t.frio) + t.s.ritmo; disparar(G, t, e); } else t.frio = 0;
    }
    for (const b of G.balas) {
      const e = b.obj; if (e.muerto && !b.s.area) { b.listo = true; continue; }
      const dx = e.x - b.x, dy = e.y - b.y, q = Math.hypot(dx, dy), v = b.vel * dt;
      if (q <= v + 0.08) { b.listo = true; impacto(G, b, e); } else { b.x += dx / q * v; b.y += dy / q * v; b.ang = Math.atan2(dy, dx); }
    }
    G.balas = G.balas.filter((b) => !b.listo); G.enemigos = G.enemigos.filter((e) => !e.muerto);
    if (!G.cola.length && !G.enemigos.length) {
      G.enOleada = false; G.balas = []; let oro = 25 + G.oleada * 4, prod = 0;
      for (const t of G.torres) if (t.s.oro) { prod += t.s.oro; G.ev.push({ t: 'oro', x: t.x, y: t.y, oro: t.s.oro }); }
      if (G.torres.some((t) => t.esp === 'banco')) prod += Math.min(60 + G.oleada * 6, Math.round(G.oro * 0.06));
      G.oro += oro + prod; G.ev.push({ t: 'fin', oro: oro + prod });
      if (!G.infinito && G.oleada >= MAPAS[G.mapa].meta) G.fin = 'gano';
    }
  }
  const estrellas = (G) => (G.vidas >= G.max * 0.85 ? 3 : G.vidas >= G.max * 0.45 ? 2 : 1);

  raiz.MotorDefensa = { COLS, FILAS, MAPAS, TORRES, TORRE, MODOS, ENEMIGOS, PODERES, TALLER, DIF, geo, en, oleada, jefeDe, JEFES, proxima, nueva, guardar, recalcular, costoTorre, costoMejora, valorVenta, colocar, mejorar, vender, costoPoder, poder, lanzar, paso, estrellas, costoTaller, gastado };
})(typeof window !== 'undefined' ? window : globalThis);
