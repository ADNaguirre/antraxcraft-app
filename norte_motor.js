// Antraxheim: reglas del juego, sin dibujos. Todo sale de una semilla, así se puede probar y repetir igual.
// Un día completo: comer, explorar el mapa, mejorar el refugio y aguantar la noche. Con tres ofrendas se invoca al jefe.
// No hay clases: el estilo sale de la comida y del equipo, y se puede mezclar.
var MotorNorte = (function () {
  'use strict';
  // vida, aguante, magia · fog = nivel de fogata que la enseña
  var COMIDAS = [
    { id: 'carne', n: 'Carne asada', v: 32, a: 10, m: 0, fog: 0, c: '#c9683c' },
    { id: 'bayas', n: 'Bayas rojas', v: 12, a: 28, m: 0, fog: 0, c: '#e0405a' },
    { id: 'seta', n: 'Seta azul', v: 10, a: 6, m: 32, fog: 0, c: '#5c8cff' },
    { id: 'pan', n: 'Pan de bellota', v: 20, a: 18, m: 0, fog: 0, c: '#d8a860' },
    { id: 'raiz', n: 'Sopa de raíz', v: 18, a: 8, m: 16, fog: 0, c: '#a878d8' },
    { id: 'pescado', n: 'Pescado ahumado', v: 44, a: 16, m: 0, fog: 1, c: '#e8a070' },
    { id: 'miel', n: 'Miel dorada', v: 18, a: 40, m: 0, fog: 1, c: '#ffc23d' },
    { id: 'luna', n: 'Tarta de luna', v: 16, a: 10, m: 46, fog: 1, c: '#b8c8ff' },
    { id: 'estofado', n: 'Estofado del norte', v: 62, a: 20, m: 0, fog: 2, c: '#b0522e' },
    { id: 'trueno', n: 'Caldo del trueno', v: 26, a: 54, m: 8, fog: 2, c: '#ffe07a' },
    { id: 'aurora', n: 'Fruta de aurora', v: 24, a: 14, m: 64, fog: 2, c: '#6ff0c8' }
  ];
  var MATS = { madera: 'Madera', piedra: 'Piedra', cuero: 'Cuero', runa: 'Polvo rúnico', hierro: 'Hierro', cuerno: 'Cuerno rúnico', garra: 'Garra de Bjornak', pluma: 'Pluma de Hrafna' };
  var TROFEO = { garra: 1, pluma: 1, cuerno: 1 };   // no se pierden al caer
  // tipo: g = guerrero, m = magia. gasto = aguante o magia. golpe = daño. ritmo = segundos entre golpes.
  var ARMAS = {
    garrote: { n: 'Garrote', tipo: 'g', golpe: 10, ritmo: 0.44, gasto: 6, alcance: 74, esp: 'Golpe de tierra', espT: 'Daña y aturde a todos los que estén cerca.', espG: 26, mesa: 0, x: 'Lento pero firme. Es tu primera arma.' },
    hacha: { n: 'Hacha de pedernal', tipo: 'g', golpe: 15, ritmo: 0.46, gasto: 8, alcance: 74, esp: 'Torbellino', espT: 'Gira y corta dos veces a ambos lados.', espG: 28, mesa: 1, coste: { madera: 12, piedra: 8 }, x: 'La que más daño hace de cerca.' },
    lanza: { n: 'Lanza larga', tipo: 'g', golpe: 12, ritmo: 0.4, gasto: 6, alcance: 122, esp: 'Lanzamiento', espT: 'Atraviesa a todos los de un lado.', espG: 22, mesa: 1, coste: { madera: 14, cuero: 5 }, x: 'Alcanza antes de que se acerquen.' },
    brasas: { n: 'Bastón de brasas', tipo: 'm', golpe: 11, ritmo: 0.5, gasto: 5, alcance: 400, tiro: 'fuego', esp: 'Bola de fuego', espT: 'Explota y quema a todos los de un lado.', espG: 30, mesa: 0, x: 'Dispara de lejos. Es tu primer bastón.' },
    escarcha: { n: 'Bastón de escarcha', tipo: 'm', golpe: 8, ritmo: 0.27, gasto: 3.4, alcance: 400, tiro: 'hielo', esp: 'Nova de hielo', espT: 'Congela a todos durante 3 segundos.', espG: 34, mesa: 1, coste: { madera: 10, runa: 7 }, x: 'Dispara rápido y frena al enemigo.' },
    arco: { n: 'Arco de tejo', tipo: 'g', golpe: 11, ritmo: 0.5, gasto: 6.5, alcance: 400, tiro: 'flecha', esp: 'Lluvia de flechas', espT: 'Cae sobre todos los enemigos.', espG: 28, mesa: 1, coste: { madera: 14, cuero: 6 }, x: 'Guerrero de lejos: gasta aguante, no magia.' },
    tormenta: { n: 'Bastón de tormenta', tipo: 'm', golpe: 13, ritmo: 0.6, gasto: 7, alcance: 400, tiro: 'rayo', esp: 'Tormenta', espT: 'Un rayo cae sobre cada enemigo y lo aturde.', espG: 36, mesa: 2, coste: { madera: 12, runa: 10, hierro: 3 }, x: 'Cada rayo salta a otro enemigo.' }
  };
  // Herramientas: el nivel decide cuántos golpes hacen falta y qué tan seguido se dan.
  var HERR = {
    hachuela: { n: 'Hacha', acc: 'talar', x: 'Para talar. Mejor hacha, más madera en menos tiempo.', niv: ['de palo', 'de piedra', 'de hierro', 'rúnica'], coste: [null, { madera: 8, piedra: 6 }, { madera: 14, hierro: 4, cuero: 3 }, { hierro: 9, runa: 8 }] },
    pico: { n: 'Pico', acc: 'minar', x: 'Para picar piedra. Desde el nivel 2 también saca hierro.', niv: ['de palo', 'de piedra', 'de hierro', 'rúnico'], coste: [null, { madera: 8, piedra: 8 }, { madera: 12, hierro: 5, cuero: 3 }, { hierro: 10, runa: 8 }] }
  };
  var GOLPES = [9, 6, 4, 2], RITMO = [0.85, 0.7, 0.55, 0.42];
  function faena(E, acc) { var id = acc === 'talar' ? 'hachuela' : 'pico', n = E.tengo[id] || 1; return tarea(id, n); }
  function tarea(id, n) { return { id: id, nivel: n, golpes: GOLPES[n - 1], ritmo: RITMO[n - 1], seg: Math.round(GOLPES[n - 1] * RITMO[n - 1] * 10) / 10, nombre: HERR[id].n + ' ' + HERR[id].niv[n - 1] }; }
  function luzDe(E, acc, base) { return (acc === 'talar' || acc === 'minar') && faena(E, acc).nivel >= 4 ? base - 1 : base; }   // la herramienta rúnica ahorra luz
  var MANOS = {
    escudo: { n: 'Escudo de madera', tipo: 'g', guarda: 0.65, ventana: 0.27, acc: 'Embate', accT: 'Empuja y aturde al enemigo más cercano.', gasto: 18, esp: 7, mesa: 0, x: 'Bloquea bien y da más tiempo para la parada perfecta.' },
    roble: { n: 'Escudo de roble', tipo: 'g', guarda: 0.85, ventana: 0.31, acc: 'Embate', accT: 'Empuja y aturde al enemigo más cercano.', gasto: 18, esp: 6, mesa: 1, coste: { madera: 12, cuero: 6 }, x: 'Casi nada lo atraviesa.' },
    vara: { n: 'Vara protectora', tipo: 'm', guarda: 0.4, ventana: 0.22, acc: 'Burbuja', accT: 'Un escudo mágico absorbe daño durante 9 segundos.', gasto: 26, esp: 11, mesa: 1, coste: { cuero: 4, runa: 7 }, x: 'Protege a quien tiene poca vida.' },
    cuerno: { n: 'Silbato del lobo', tipo: 'm', guarda: 0.4, ventana: 0.22, acc: 'Llamar lobo', accT: 'Un lobo espíritu pelea contigo 14 segundos.', gasto: 30, esp: 16, mesa: 1, coste: { madera: 6, runa: 9 }, x: 'Nunca peleas a solas.' }
  };
  var ROPAS = {
    tela: { n: 'Ropa de viaje', tipo: '', vida: 0, magia: 0, def: 0, reg: 1, mesa: 0, x: 'Cómoda, y nada más.' },
    cuero: { n: 'Armadura de cuero', tipo: 'g', vida: 25, magia: 0, def: 0.15, reg: 1, mesa: 1, coste: { cuero: 12, madera: 4 }, x: '+25 de vida y 15 % menos daño.' },
    tunica: { n: 'Túnica rúnica', tipo: 'm', vida: 5, magia: 35, def: 0.05, reg: 1.6, mesa: 1, coste: { cuero: 6, runa: 8 }, x: '+35 de magia, y se recupera más rápido.' }
  };
  var OBRAS = {
    fogata: { n: 'Fogata', max: 3, coste: [{ madera: 10, piedra: 5 }, { madera: 18, piedra: 12, cuero: 4 }, { madera: 26, piedra: 22, runa: 6 }], x: ['Cura entre oleadas y enseña comidas.', 'Enseña 3 comidas y cura más.', 'Enseña otras 3 comidas y cura más.', 'Nadie pasa frío aquí.'] },
    muro: { n: 'Muro', max: 3, coste: [{ madera: 14 }, { madera: 20, piedra: 14 }, { madera: 18, piedra: 34 }], x: ['Recibe la mitad de cada golpe hasta que se rompe.', 'Aguanta más.', 'Aguanta mucho más.', 'De aquí no pasa nadie.'] },
    mesa: { n: 'Mesa de trabajo', max: 3, coste: [{ madera: 12, piedra: 4 }, { madera: 18, piedra: 14, cuero: 6 }, { madera: 24, piedra: 24, runa: 8 }], x: ['Abre armas, escudos, bastones y armaduras.', 'Permite subir tu equipo al nivel 2.', 'Permite subir tu equipo al nivel 3.', 'Tu taller está completo.'] }
  };
  var DONES = {
    furia: ['Furia', '+25 % de daño con cualquier arma.'], roble: ['Piel de roble', '+30 de vida.'], viento: ['Viento del norte', 'Recuperas aguante un 40 % más rápido.'],
    luna: ['Luz de luna', 'Recuperas magia un 60 % más rápido.'], eco: ['Eco', 'Cada parada perfecta daña a todos los enemigos.'], sangre: ['Fuerza vital', 'Cada enemigo vencido te cura 4.']
  };
  var MURO = [0, 70, 130, 210], CURA = [0.1, 0.18, 0.26, 0.34];

  function rng(s) { s = (s | 0) || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
  function hash(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h | 0; }
  function busca(id) { for (var i = 0; i < COMIDAS.length; i++) if (COMIDAS[i].id === id) return COMIDAS[i]; return null; }

  // ---------------------------------------------------------------- partida guardada
  function nueva() {
    return { v: 1, dia: 1, fase: 'manana', obras: { fogata: 0, muro: 0, mesa: 0 }, mats: { madera: 0, piedra: 0, cuero: 0, runa: 0, hierro: 0, cuerno: 0, garra: 0, pluma: 0 }, vence: {}, record: {}, bolsa: null, tengo: { hachuela: 1, pico: 1, garrote: 1, brasas: 1, escudo: 1, tela: 1 }, usa: { arma: 'garrote', mano: 'escudo', ropa: 'tela' },
      comida: [], dones: [], mapa: null, sem: 1, jefes: 0, noches: 0, seguidas: 0, bajas: 0, paradas: 0, caidas: 0, visto: {} };
  }
  function ficha(id) { return ARMAS[id] || MANOS[id] || ROPAS[id] || HERR[id]; }
  function tope(id) { return ARMAS[id] ? 5 : 4; }
  function fuerza(E, id) { return 1 + 0.28 * ((E.tengo[id] || 1) - 1); }
  // Daño y golpes por segundo de un arma según su nivel, para enseñar cuánto mejora.
  function potencia(id, n) { var a = ARMAS[id]; return { dano: Math.round(a.golpe * (1 + 0.28 * (n - 1))), vel: Math.round(10 / (a.ritmo * (1 - 0.05 * (n - 1)))) / 10 }; }
  // Lo que vale tu personaje con lo que comió y lo que lleva puesto.
  function cuerpo(E) {
    var r = ROPAS[E.usa.ropa], k = fuerza(E, E.usa.ropa), s = { vida: 60 + r.vida * k, aguante: 60, magia: 10 + r.magia * k, def: r.def * (0.7 + 0.3 * k), regA: 16, regM: 4.6 * (1 + (r.reg - 1) * k), dano: 1 };
    var g = 0, m = 0;
    E.comida.forEach(function (id) { var c = busca(id); if (!c) return; s.vida += c.v; s.aguante += c.a; s.magia += c.m; if (c.m >= 30) m++; else if (c.v >= 30 || c.a >= 28) g++; });
    s.banquete = g >= 3 ? 'g' : m >= 2 ? 'm' : ''; if (s.banquete === 'g') s.regA *= 1.15; if (s.banquete === 'm') s.regM *= 1.2;
    E.dones.forEach(function (d) { if (d === 'furia') s.dano *= 1.25; if (d === 'roble') s.vida += 30; if (d === 'viento') s.regA *= 1.4; if (d === 'luna') s.regM *= 1.6; });
    s.vida = Math.round(s.vida); s.aguante = Math.round(s.aguante); s.magia = Math.round(s.magia); return s;
  }
  function energia(E) { return 9 + Math.floor((cuerpo(E).aguante - 60) / 14); }
  function falta(E, c) { var r = []; for (var k in c) if ((E.mats[k] || 0) < c[k]) r.push(c[k] - (E.mats[k] || 0) + ' de ' + MATS[k].toLowerCase()); return r; }
  function pagar(E, c) { for (var k in c) E.mats[k] -= c[k]; }
  function costeMejora(E, id) {   // null = ya está al máximo
    var f = ficha(id), n = E.tengo[id] || 0; if (n >= tope(id)) return null; if (HERR[id]) return HERR[id].coste[n]; if (!n) return f.coste || {};
    var b = f.coste || (f.tipo === 'm' ? { madera: 8, runa: 5 } : { madera: 8, piedra: 6 }), r = {}; for (var k in b) r[k] = Math.round(b[k] * [0, 1.1, 1.8, 2, 2.4][n]); if (n < 3) r.cuero = (r.cuero || 0) + 2 * n; else if (ARMAS[id]) { r.hierro = (r.hierro || 0) + (n === 3 ? 6 : 10); if (n === 4) r.garra = 1; } else { r.hierro = (r.hierro || 0) + 6; r.pluma = 1; } return r;
  }
  function puede(E, id) {   // '' si se puede; si no, el motivo
    var f = ficha(id), n = E.tengo[id] || 0, c = costeMejora(E, id); if (!c) return 'Nivel máximo'; if (id === 'tela') return 'No se mejora';
    var pide = HERR[id] ? n : n ? Math.min(3, n + 1) : f.mesa; if (E.obras.mesa < pide) return 'Necesitas la mesa de trabajo de nivel ' + pide; var q = falta(E, c); return q.length ? 'Te falta ' + q.join(' y ') : '';
  }
  function fabricar(E, id) { if (puede(E, id)) return false; pagar(E, costeMejora(E, id)); E.tengo[id] = (E.tengo[id] || 0) + 1; return true; }
  function construir(E, id) { var n = E.obras[id], c = OBRAS[id].coste[n]; if (!c || falta(E, c).length) return false; pagar(E, c); E.obras[id]++; return true; }

  // ---------------------------------------------------------------- el mapa del día: 5 de ancho y 6 de alto, el refugio abajo en medio
  var AN = 5, AL = 6, CASA = 27;
  function mapa(sem) {
    var r = rng(sem), t = [], i, lista = ['bosque', 'bosque', 'bosque', 'bosque', 'bosque', 'bosque', 'roca', 'roca', 'roca', 'roca', 'caza', 'caza', 'caza', 'caza', 'ruina', 'ruina', 'ruina', 'guarida', 'guarida', 'altar', 'claro', 'claro', 'claro', 'claro', 'claro', 'bosque', 'roca', 'caza', 'claro'];
    for (var intento = 0; intento < 60; intento++) {
      var l = lista.slice(); for (i = l.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; }
      t = []; for (i = 0; i < AN * AL; i++) t.push(i === CASA ? { t: 'casa', v: 1, h: 1 } : { t: l.pop(), v: 0, h: 0, s: Math.floor(r() * 1e9) + 1 });
      var cerca = vecinos(CASA).map(function (k) { return t[k].t; });
      if (cerca.indexOf('bosque') >= 0 && cerca.indexOf('guarida') < 0 && cerca.indexOf('ruina') < 0 && t.every(function (c, k) { return (c.t !== 'altar' && c.t !== 'guarida') || k < 20; })) break;
    }
    vecinos(CASA).forEach(function (k) { t[k].v = 1; }); return t;
  }
  function vecinos(k) { var x = k % AN, y = Math.floor(k / AN), r = []; if (y) r.push(k - AN); if (x) r.push(k - 1); if (x < AN - 1) r.push(k + 1); if (y < AL - 1) r.push(k + AN); return r; }
  // Acciones de cada casilla: [id, texto, energía, detalle]
  var ACC = {
    bosque: [['talar', 'Talar', 2, 'Madera'], ['buscar', 'Buscar setas', 1, 'Un poco de polvo rúnico o madera']],
    roca: [['minar', 'Minar', 2, 'Piedra']],
    caza: [['cazar', 'Cazar', 2, 'Cuero']],
    ruina: [['cofre', 'Abrir el cofre', 2, 'Mucho polvo rúnico, pero puede ser una trampa'], ['leer', 'Copiar las runas', 1, 'Poco polvo rúnico, sin riesgo']],
    guarida: [['asaltar', 'Asaltar la guarida', 2, 'Pelea corta con buen botín']],
    altar: [['rezar', 'Pedir un don', 1, 'Eliges una ayuda para hoy']],
    claro: [['mirar', 'Revisar el claro', 1, 'Algo encontrarás']]
  };
  function empezarDia(E, sem) { E.sem = sem || hash('norte' + E.dia + '|' + E.caidas + '|' + (E.azar || 0)); E.mapa = mapa(E.sem); E.dones = []; E.energia = E.energiaMax = energia(E); E.bolsa = { madera: 0, piedra: 0, cuero: 0, runa: 0, cuerno: 0 }; E.fase = 'dia'; }
  // golpe: 0 fallo, 1 bien, 2 perfecto. Devuelve { gana, pelea, dones }
  function actuar(E, k, acc, golpe) {
    var c = E.mapa[k], a = (ACC[c.t] || []).filter(function (x) { return x[0] === acc; })[0]; if (!a || c.h || !c.v || E.energia < luzDe(E, acc, a[2])) return null;
    E.energia -= luzDe(E, acc, a[2]); var her = acc === 'talar' || acc === 'minar' ? faena(E, acc).nivel : 1, mh = 1 + 0.12 * (her - 1); c.h = 1; vecinos(k).forEach(function (q) { E.mapa[q].v = 1; });
    var r = rng(c.s), z = {}, m = golpe === 2 ? 1.6 : golpe === 1 ? 1.25 : 0.8, q = Math.min(1.5, 1 + 0.05 * (E.dia - 1)), res = { gana: z };
    if (acc === 'talar') z.madera = Math.round((6 + r() * 2) * m * q * mh);
    else if (acc === 'buscar') { if (r() < 0.6) z.runa = 1; z.madera = 2 + Math.floor(r() * 2); }
    else if (acc === 'minar') { z.piedra = Math.round((5 + r() * 2) * m * q * mh); if (her > 1) z.hierro = her - 1 + (r() < 0.5 ? 1 : 0) + (golpe === 2 ? 1 : 0); if (golpe === 2 && r() < 0.5) z.runa = 1; }
    else if (acc === 'cazar') z.cuero = Math.round((2.4 + r()) * m * q);
    else if (acc === 'cofre') { z.runa = Math.round((3 + r() * 2) * q); if (r() < 0.4) res.pelea = ['raizudo', 'raizudo', 'chispa']; }
    else if (acc === 'leer') z.runa = Math.round(1.6 * q);
    else if (acc === 'asaltar') { z.runa = 3; z.cuero = 3; z.madera = 4; res.pelea = ['jabato', 'raizudo', 'jabato', 'chispa']; }
    else if (acc === 'mirar') { var w = r(); if (w < 0.35) z.madera = 3; else if (w < 0.6) z.piedra = 3; else if (w < 0.8) z.cuero = 1; else z.runa = 1; if (r() < 0.25) { E.energia += 2; res.animo = 2; } }
    else if (acc === 'rezar') { var L = Object.keys(DONES); for (var i = L.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), y = L[i]; L[i] = L[j]; L[j] = y; } res.dones = L.slice(0, 3); }
    if (!res.pelea) meter(E, z); return res;
  }
  function meter(E, z) { for (var k in z) E.bolsa[k] = (E.bolsa[k] || 0) + z[k]; }
  function guardarBolsa(E, parte) { var p = {}; for (var k in E.bolsa) { p[k] = TROFEO[k] ? E.bolsa[k] : Math.floor(E.bolsa[k] * parte); E.mats[k] = (E.mats[k] || 0) + p[k]; } E.bolsa = null; return p; }
  function volver(E) { E.fase = 'tarde'; return guardarBolsa(E, 1); }
  // Al caer se pierde la mitad de lo que juntaste ese día; el refugio, el equipo y las ofrendas se quedan.
  function caer(E, deDia) { E.caidas++; E.seguidas = 0; var antes = {}, z = {}, k; if (deDia) { for (k in E.bolsa) antes[k] = E.bolsa[k]; var p = guardarBolsa(E, 0.5); for (k in antes) if (antes[k] - p[k] > 0) z[k] = antes[k] - p[k]; } else for (k in E.mats) if (!TROFEO[k]) { var q = Math.floor(E.mats[k] * 0.3); if (q) { z[k] = q; E.mats[k] -= q; } }
    E.dia++; E.fase = 'manana'; E.mapa = null; E.dones = []; return z; }
  function amanecer(E, botin) { for (var k in botin) E.mats[k] = (E.mats[k] || 0) + botin[k]; E.noches++; E.seguidas = (E.seguidas || 0) + 1; E.dia++; E.fase = 'manana'; E.mapa = null; E.dones = []; }

  // Vencer a un guardián: gasta los cuernos, da su trofeo y guarda el mejor tiempo.
  function vencer(E, id, seg) { var r = E.record[id], z = { runa: 10, hierro: 8, cuero: 6 }; z[BICHOS[id].premio] = 1; E.mats.cuerno -= 3; E.jefes++; E.vence[id] = (E.vence[id] || 0) + 1; for (var k in z) E.mats[k] = (E.mats[k] || 0) + z[k]; seg = Math.round(seg); if (!r || seg < r) E.record[id] = seg; return { gana: z, antes: r || 0, mejora: !!r && seg < r }; }
  // ---------------------------------------------------------------- pelea: el jugador en medio y los enemigos por los dos lados
  var BICHOS = {
    jabato: { n: 'Jabato', vida: 38, dano: 13, vel: 84, alcance: 44, prep: 0.7, cd: 1.3, tam: 1 },
    raizudo: { n: 'Raizudo', vida: 60, dano: 16, vel: 52, alcance: 48, prep: 0.85, cd: 1.5, tam: 1.05 },
    chispa: { n: 'Chispa errante', vida: 33, dano: 13, vel: 56, alcance: 138, prep: 0.95, cd: 2.2, tam: 0.8, lejos: 1 },
    bruto: { n: 'Raizudo viejo', vida: 170, dano: 32, vel: 36, alcance: 56, prep: 1.15, cd: 1.9, tam: 1.6, firme: 1 },
    oso: { n: 'Bjornak, el Oso Runa', vida: 1350, dano: 27, vel: 66, alcance: 74, prep: 0.8, cd: 1.15, tam: 2.7, firme: 1, jefe: 1, premio: 'garra', corto: 'Bjornak', ayuda: ['jabato', 'raizudo'] },
    cuervo: { n: 'Hrafna, Cuerva de Tormenta', vida: 1900, dano: 27, vel: 78, alcance: 74, prep: 0.72, cd: 1.2, tam: 2.4, firme: 1, jefe: 1, premio: 'pluma', corto: 'Hrafna', ayuda: ['chispa', 'chispa'] }
  };
  var ORILLA = 205, CARRERA = 190;   // CARRERA: hasta dónde corre el jugador para pegarle a un enemigo que se quedó lejos
  function oleadas(noche, r) {
    var n = Math.min(noche, 14), L = [];
    for (var w = 0; w < 3; w++) {
      var b = 2.6 + n * 0.55 + w * 1.2, o = []; if (w === 2) { o.push('bruto'); b -= 1.6; }
      while (b > 0.8 && o.length < 9) { var x = r(), id = x < 0.45 || n < 2 && x < 0.7 ? 'jabato' : x < 0.78 ? 'raizudo' : 'chispa'; if (n >= 6 && x > 0.93 && b > 3) id = 'bruto'; o.push(id); b -= { jabato: 0.9, raizudo: 1.15, chispa: 1.2, bruto: 3 }[id]; }
      if (w === 2) o.push(o.shift()); L.push(o);
    }
    return L;
  }
  // o: { E, tipo: 'noche' | 'jefe' | 'dia', noche, lista, sem }
  function Pelea(o) {
    var E = o.E, s = cuerpo(E), A = ARMAS[E.usa.arma], M = MANOS[E.usa.mano], r = rng(o.sem || 7), n = o.noche || 1, fA = fuerza(E, E.usa.arma) * s.dano, nA = E.tengo[E.usa.arma] || 1, ritmo = A.ritmo * (1 - 0.05 * (nA - 1)), quien = o.jefe || 'oso', veces = (E.vence && E.vence[quien]) || 0, fM = fuerza(E, E.usa.mano);
    var jefe = o.tipo === 'jefe', durezaV = 1 + 0.07 * (n - 1), durezaD = 1 + 0.045 * (n - 1);
    var P = { vida: s.vida, max: s.vida, ag: s.aguante, agMax: s.aguante, mg: s.magia, mgMax: s.magia, cd: 0, cdE: 0, cdM: 0, guardia: false, tG: 9, sueltaT: 9, uso: 9, burbuja: 0, tB: 0, lado: 1, golpeT: 9, dolor: 9, roto: 0, cdD: 0, inv: 0, contra: 0, combo: 0, comboT: 9, remate: 0, px: 0, pl: 1, tx: 0, va: null };
    var G = { P: P, s: s, A: A, M: M, E: [], tiros: [], lobo: null, t: 0, ola: -1, olas: o.tipo === 'noche' ? oleadas(n, r) : jefe ? [[quien]] : [o.lista], cola: [], sale: 0, pausa: 1.2, muro: o.tipo === 'dia' ? 0 : MURO[E.obras.muro], muroMax: o.tipo === 'dia' ? 0 : MURO[E.obras.muro], fin: null, ev: [], bajas: 0, paradas: 0, esquivas: 0, quien: jefe ? quien : '', nA: nA, ritmo: ritmo, botin: { runa: 0, cuero: 0, cuerno: 0 }, tipo: o.tipo, uid: 1, dano: 0 };
    var ev = function (k, d) { d = d || {}; d.k = k; G.ev.push(d); };
    function nace(id, lado, x) { var b = BICHOS[id], v = b.vida * (jefe ? (b.jefe ? 1 + 0.2 * veces : 1) : durezaV), e = { uid: G.uid++, id: id, b: b, x: x || ORILLA, l: lado, vida: v, max: v, est: 'camina', t: 0, tEst: 0, frio: 0, quema: 0, atu: 0, luz: 9, dano: b.dano * (jefe ? 1 + 0.08 * veces : durezaD), fase: 1, nro: 0, sem: r() * 9 }; G.E.push(e); ev('nace', { e: e }); return e; }
    function herir(e, d, q) {
      if (e.vida <= 0) return; if (e.atu > 0) d *= 1.6; d *= 0.92 + r() * 0.16; d = Math.max(1, Math.round(d)); e.vida -= d; e.luz = 0; G.dano += d; ev('herir', { e: e, d: d, q: q || '', cr: e.atu > 0 });
      if (!e.b.firme && q !== 'quema' && e.est !== 'prepara') e.x = Math.min(ORILLA, e.x + (q === 'hielo' ? 2 : 9));
      if (e.vida <= 0) { G.bajas++; if (E.dones.indexOf('sangre') >= 0) curar(4); if (e.id === 'bruto' && o.tipo === 'noche') G.botin.cuerno++; if (o.tipo === 'noche') { if (e.id === 'chispa') G.botin.runa++; if (e.id === 'jabato' && r() < 0.5) G.botin.cuero++; } ev('muere', { e: e }); }
      else if (e.b.jefe) { var f = e.vida < e.max * 0.33 ? 3 : e.vida < e.max * 0.66 ? 2 : 1; if (f > e.fase) { e.fase = f; e.est = 'ruge'; e.tEst = 1.1; e.atu = 0; ev('ruge', { e: e }); } }
    }
    function curar(v) { var a = P.vida; P.vida = Math.min(P.max, P.vida + v); if (P.vida > a) ev('cura', { d: Math.round(P.vida - a) }); }
    function aturdir(e, t) { if (e.vida <= 0 || e.est === 'ruge') return; e.atu = Math.max(e.atu, e.b.jefe ? t * 0.8 : t); e.est = 'camina'; ev('aturde', { e: e }); }
    // Un golpe llega al jugador. x: { d, e, tiro, dura } — dura: solo se bloquea a tiempo o a medias
    function recibir(x) {
      var d = x.d, e = x.e; if (P.inv > 0) { G.esquivas++; P.contra = 1.8; P.ag = Math.min(P.agMax, P.ag + 8); ev('esquiva', {}); return; }
      if (P.guardia && P.tG <= M.ventana && P.roto <= 0) {
        G.paradas++; P.ag = Math.min(P.agMax, P.ag + 14); P.mg = Math.min(P.mgMax, P.mg + 12); ev('parada', { e: e }); P.tG = -0.35;
        if (e && e.vida > 0 && !x.tiro) aturdir(e, 2.1); if (x.tiro) G.tiros.push({ x: 12, l: x.l, v: 330, d: d * 2.2, mio: 1, q: 'rebote' });
        if (E.dones.indexOf('eco') >= 0) G.E.slice().forEach(function (q) { herir(q, 14, 'eco'); }); return;
      }
      if (P.guardia && P.roto <= 0) { var c = d * 0.85; if (P.ag >= c * 0.6) { P.ag = Math.max(0, P.ag - c); d *= 1 - M.guarda * (x.dura ? 0.75 : 1); ev('bloqueo', {}); } else { P.ag = 0; P.roto = 1.1; P.guardia = false; ev('rompe', {}); } }
      if (G.muro > 0) { var m = Math.min(G.muro, d * 0.5); G.muro -= m; d -= m; if (G.muro <= 0) ev('muro', {}); }
      if (P.burbuja > 0) { var u = Math.min(P.burbuja, d); P.burbuja -= u; d -= u; ev('burbuja', {}); if (P.burbuja <= 0) ev('burbuja_fin', {}); }
      d = Math.round(d * (1 - s.def)); if (d <= 0) return; P.vida -= d; P.dolor = 0; ev('dano', { d: d }); if (P.vida <= 0) { P.vida = 0; G.fin = 'cae'; ev('fin', { gana: false }); }
    }
    function gasta(tipo, c) { if (tipo === 'm') { if (P.mg < c) { ev('falta', { q: 'magia' }); return false; } P.mg -= c; } else { if (P.ag < c) { ev('falta', { q: 'aguante' }); return false; } P.ag -= c; P.uso = 0; } return true; }
    function cercano(l, max) { var m = null; G.E.forEach(function (e) { if (e.vida > 0 && (!l || e.l === l) && e.x - e.b.tam * 9 <= max && (!m || e.x < m.x)) m = e; }); return m; }
    G.atacar = function (l) {
      if (G.fin || P.cd > 0 || P.guardia || P.roto > 0) return false; if (l) P.lado = l; if (!gasta(A.tipo, A.gasto)) { P.cd = 0.3; return false; }
      P.cd = ritmo; P.golpeT = 0; P.combo = P.comboT < 1.15 ? P.combo + 1 : 1; P.comboT = 0; var rem = P.combo % 3 === 0, k = (rem ? 1.6 : 1) * (P.contra > 0 ? 1.8 : 1); P.remate = rem ? 1 : 0; if (P.contra > 0) { P.contra = 0; ev('contra', {}); } ev('ataca', { l: P.lado, a: E.usa.arma, rem: rem });
      if (A.tiro) G.tiros.push({ x: 16, l: P.lado, v: { hielo: 380, fuego: 310, flecha: 430, rayo: 460 }[A.tiro], d: A.golpe * fA * k, mio: 1, q: A.tiro, rem: rem });
      else {
        var e = cercano(P.lado, A.alcance + P.px * (P.pl === P.lado ? 1 : 0)), da = A.golpe * fA * k; if (e) filo(e, da, rem);
        else if ((e = cercano(P.lado, CARRERA))) { P.cd = Math.max(ritmo, 0.5); correr(e, 0.17, function () { if (e.vida > 0) filo(e, da, rem); }); ev('corre_tu', {}); }
        else ev('aire', { lejos: !!cercano(P.lado, 999) });
      }
      return true;
    };
    function filo(e, d, rem) { herir(e, d, rem ? 'remate' : 'filo'); if (rem && e.vida > 0 && !e.b.firme) e.x = Math.min(ORILLA, e.x + 26); }
    // El jugador corre hasta el enemigo, pega y vuelve a su puesto junto a la choza
    function correr(e, t, f) { P.pl = e.l; P.tx = Math.max(0, e.x - e.b.tam * 9 - 34); P.va = { t: t, de: t, x0: P.px, f: f }; }
    G.especial = function () {
      if (G.fin || P.cdE > 0 || P.guardia || P.roto > 0) return false; var l = P.lado, id = E.usa.arma; if (!cercano(l, 999)) { l = -l; P.lado = l; } if ((id === 'garrote' || id === 'hacha') && !G.E.some(function (e) { return e.vida > 0 && e.x < 105; })) { ev('falta', { q: 'cerca' }); return false; } if (!gasta(A.tipo, A.espG)) return false;
      P.cdE = 5; P.cd = Math.max(P.cd, 0.35); P.golpeT = 0; ev('especial', { l: l, a: id }); var L = G.E.slice();
      if (id === 'garrote') L.forEach(function (e) { if (e.x < 105) { herir(e, 17 * fA, 'tierra'); aturdir(e, 1.5); } });
      else if (id === 'hacha') { L.forEach(function (e) { if (e.x < 100) { herir(e, 18 * fA, 'filo'); herir(e, 18 * fA, 'filo'); } }); }
      else if (id === 'lanza') L.forEach(function (e) { if (e.l === l) herir(e, 34 * fA, 'filo'); });
      else if (id === 'arco') L.forEach(function (e) { herir(e, 24 * fA, 'flecha'); });
      else if (id === 'tormenta') L.forEach(function (e) { ev('rayo', { x: e.x, l: e.l }); herir(e, 24 * fA, 'rayo'); if (e.vida > 0) aturdir(e, 1); });
      else if (id === 'brasas') G.tiros.push({ x: 16, l: l, v: 250, d: 34 * fA, mio: 1, q: 'bola' });
      else L.forEach(function (e) { herir(e, 12 * fA, 'hielo'); if (e.vida > 0) { e.frio = Math.max(e.frio, 3); if (!e.b.jefe) aturdir(e, 2.4); } });
      return true;
    };
    G.mano = function () {
      if (G.fin || P.cdM > 0 || P.roto > 0) return false; if (M.acc === 'Embate' && !cercano(0, CARRERA)) { ev('falta', { q: 'cerca' }); return false; } if (!gasta(M.tipo, M.gasto)) return false; P.cdM = M.esp; P.golpeT = 0; ev('mano', { a: E.usa.mano });
      if (M.acc === 'Embate') { var e = cercano(0, CARRERA), lejos = e.x - e.b.tam * 9 > 90, da = 9 * fM * s.dano; P.lado = e.l; var emb = function () { if (e.vida <= 0) return; herir(e, da, 'tierra'); if (e.vida > 0) { aturdir(e, 1.6); if (!e.b.firme && !lejos) e.x = Math.min(ORILLA, e.x + 40); } }; if (lejos) { P.cd = Math.max(P.cd, 0.35); correr(e, 0.17, emb); } else emb(); }
      else if (M.acc === 'Burbuja') { P.burbuja = 42 * fM; P.tB = 9; }
      else G.lobo = { x: 20, l: P.lado, t: 14, cd: 0.4, d: 11 * fM * s.dano, golpeT: 9 };
      return true;
    };
    // Esquivar: un instante en que nada te toca, ni los golpes pesados. Si evitas uno, tu siguiente ataque pega más.
    G.esquivar = function () { if (G.fin || P.cdD > 0 || P.roto > 0) return false; if (P.ag < 14) { ev('falta', { q: 'aguante' }); return false; } P.ag -= 14; P.uso = 0; P.cdD = 1; P.inv = 0.42; if (P.guardia) P.guardia = false; ev('salto', {}); return true; };
    G.bloquear = function (si) { if (si && !P.guardia && P.roto <= 0 && !G.fin) { P.guardia = true; P.tG = P.sueltaT < 0.45 ? M.ventana + 0.01 : 0; } else if (!si && P.guardia) { P.guardia = false; P.sueltaT = 0; } };
    function estallar(x, l, d) { ev('explota', { x: x, l: l }); G.E.slice().forEach(function (e) { if (e.l === l && Math.abs(e.x - x) < 62) { herir(e, d, 'fuego'); e.quema = 3; } }); }
    function preparando() { return G.E.reduce(function (q, e) { return q + (e.est === 'prepara' ? 1 : 0); }, 0); }
    function jefePaso(e, dt) {
      var vel = e.fase === 3 ? 1.28 : e.fase === 2 ? 1.12 : 1; e.tEst -= dt * vel;
      if (e.est === 'ruge') { if (e.tEst <= 0) { e.est = 'camina'; e.tEst = 0.4; nace(e.b.ayuda[0], e.l * -1); if (e.fase === 3) nace(e.b.ayuda[1], e.l * -1); } return; }
      if (e.est === 'prepara') { if (e.tEst <= 0) { var a = e.ata; ev('golpe', { e: e, a: a }); recibir({ d: e.dano * (a === 'embestida' ? 1.5 : a === 'onda' ? 1.25 : 1), e: e, dura: a !== 'zarpazo' });
        if (e.atu > 0) return; if (a === 'zarpazo' && e.doble) { e.doble = 0; e.est = 'prepara'; e.tEst = e.prep = 0.55; return; } e.est = 'descansa'; e.tEst = e.b.cd; if (a === 'embestida') { e.l = -e.l; e.x = 90; } } return; }
      if (e.est === 'corre') { e.x -= 235 * dt * vel; if (e.x <= 78) { e.x = 78; e.est = 'prepara'; e.ata = 'embestida'; e.tEst = e.prep = 0.26; } return; }
      if (e.est === 'retira') { e.x += 130 * dt; if (e.x >= 185) { e.x = 185; if (e.tEst <= 0 && e.id === 'cuervo' && !e.nT) { e.nT = e.fase === 3 ? 5 : e.fase === 2 ? 4 : 3; e.est = 'lanza'; e.tEst = 0.4; } else if (e.tEst <= 0) { e.nT = 0; e.est = 'corre'; ev('corre', { e: e }); } } return; }
      if (e.est === 'lanza') { if (e.tEst <= 0) { G.tiros.push({ x: e.x - 20, l: e.l, v: 205, d: e.dano * 0.6, mio: 0, e: e, pluma: 1 }); ev('pluma', { e: e }); e.tEst = 0.46; if (--e.nT <= 0) { e.nT = 0; e.est = 'corre'; ev('corre', { e: e }); } } return; }
      if (e.est === 'descansa') { if (e.tEst <= 0) e.est = 'camina'; return; }
      if (e.x > e.b.alcance) { e.x -= e.b.vel * dt * vel * (e.frio > 0 ? 0.6 : 1); return; }
      e.nro++; var q = e.nro % (e.fase === 1 ? 4 : 5);
      if (q === 3) { e.est = 'retira'; e.tEst = 1.1; ev('avisa', { e: e, txt: e.id === 'cuervo' ? 'Va a lanzar plumas' : 'Va a embestir' }); } else if (q === 0 && e.fase > 1 || e.fase === 3 && q === 2) { e.est = 'prepara'; e.ata = 'onda'; e.tEst = e.prep = 1.2; ev('avisa', { e: e, txt: e.id === 'cuervo' ? 'Va a llamar un rayo' : 'Va a golpear el suelo' }); } else { e.est = 'prepara'; e.ata = 'zarpazo'; e.doble = e.fase > 1 && q === 1 ? 1 : 0; e.tEst = e.prep = e.b.prep; }
    }
    G.paso = function (dt) {
      if (G.fin) return; G.t += dt; ['cd', 'cdE', 'cdM', 'cdD', 'inv', 'contra', 'roto', 'tB'].forEach(function (k) { P[k] = Math.max(0, P[k] - dt); }); ['tG', 'sueltaT', 'uso', 'golpeT', 'dolor', 'comboT'].forEach(function (k) { P[k] += dt; });
      if (P.va) { P.va.t -= dt; P.px = P.va.x0 + (P.tx - P.va.x0) * Math.min(1, 1 - P.va.t / P.va.de); if (P.va.t <= 0) { var llega = P.va.f; P.va = null; P.golpeT = 0; llega(); } } else if (P.px > 0 && P.golpeT > 0.16) P.px = Math.max(0, P.px - 520 * dt);
      if (P.tB <= 0 && P.burbuja > 0) { P.burbuja = 0; ev('burbuja_fin', {}); }
      P.ag = Math.min(P.agMax, P.ag + (P.uso > 0.55 ? s.regA : s.regA * 0.35) * (P.guardia ? 0.3 : 1) * dt); P.mg = Math.min(P.mgMax, P.mg + s.regM * dt);
      // salen los enemigos
      if (!G.E.length && !G.cola.length) {
        G.pausa -= dt; if (G.pausa <= 0) { G.ola++; if (G.ola >= G.olas.length) { G.fin = 'gana'; ev('fin', { gana: true }); return; } G.cola = G.olas[G.ola].slice(); G.sale = 0; ev('ola', { n: G.ola + 1, de: G.olas.length }); }
      } else if (G.cola.length) { G.sale -= dt; var vivos = G.E.length; if (G.sale <= 0 && vivos < 5) { nace(G.cola.shift(), jefe ? 1 : (r() < 0.5 ? -1 : 1)); G.sale = 1.3 - Math.min(0.5, n * 0.04) + r() * 0.5; } }
      for (var i = 0; i < G.E.length; i++) {
        var e = G.E[i]; if (e.vida <= 0) continue; e.t += dt; e.luz += dt; e.frio = Math.max(0, e.frio - dt);
        if (e.quema > 0) { var qa = Math.floor(e.quema); e.quema -= dt; if (Math.floor(e.quema) < qa) herir(e, 3 * fA, 'quema'); if (e.vida <= 0) continue; }
        if (e.atu > 0) { e.atu -= dt; continue; } if (e.b.jefe) { jefePaso(e, dt); if (G.fin) return; continue; }
        var len = e.frio > 0 ? 0.5 : 1; e.tEst -= dt * (e.frio > 0 ? 0.7 : 1);
        if (e.est === 'prepara') { if (e.tEst <= 0) { ev('golpe', { e: e }); e.est = 'descansa'; e.tEst = e.b.cd * (0.85 + r() * 0.5); if (e.b.lejos) G.tiros.push({ x: e.x - 8, l: e.l, v: 175, d: e.dano, mio: 0, e: e }); else recibir({ d: e.dano, e: e }); if (G.fin) return; } }
        else if (e.x > e.b.alcance) { var tope = e.b.alcance; G.E.forEach(function (o2) { if (o2 !== e && o2.vida > 0 && (!o2.b.lejos || e.b.lejos) && o2.l === e.l && o2.x < e.x && e.x - o2.x < 22 * (o2.b.tam + e.b.tam) / 2) tope = Math.max(tope, e.x); }); if (e.x > tope) e.x = Math.max(tope, e.x - e.b.vel * len * dt); }
        else if (e.tEst <= 0 && preparando() < 2 && !G.E.some(function (z) { return z.est === 'prepara' && z.prep - (z.prep - z.tEst) > z.prep - 0.4; })) { e.est = 'prepara'; e.tEst = e.prep = e.b.prep; ev('prepara', { e: e }); }
      }
      // proyectiles
      for (var k = G.tiros.length - 1; k >= 0; k--) {
        var T = G.tiros[k]; if (!T.mio) { T.x -= T.v * dt; if (T.x <= 14) { G.tiros.splice(k, 1); recibir({ d: T.d, tiro: 1, l: T.l }); if (G.fin) return; } continue; }
        T.x += T.v * dt; var h = null; G.E.forEach(function (q) { if (q.vida > 0 && q.l === T.l && q.x - q.b.tam * 11 <= T.x && (!h || q.x < h.x)) h = q; });
        if (h) { G.tiros.splice(k, 1); if (T.q === 'bola') estallar(h.x, T.l, T.d); else { herir(h, T.d, T.q); if (T.q === 'rayo') { var sig = null; G.E.forEach(function (q) { if (q !== h && q.vida > 0 && (!sig || Math.abs(q.x * q.l - h.x * h.l) < Math.abs(sig.x * sig.l - h.x * h.l))) sig = q; }); if (sig) { ev('salta', { a: { x: h.x, l: h.l }, b: { x: sig.x, l: sig.l } }); herir(sig, T.d * 0.5, 'rayo'); } } if (T.q === 'hielo') h.frio = Math.max(h.frio, 1.6); if (T.q === 'fuego' && r() < 0.3) h.quema = Math.max(h.quema, 2); } } else if (T.x > ORILLA + 20) G.tiros.splice(k, 1);
      }
      // el lobo
      var w = G.lobo; if (w) { w.t -= dt; w.cd -= dt; w.golpeT += dt; var ob = null; G.E.forEach(function (q) { if (q.vida > 0 && (!ob || q.x < ob.x)) ob = q; }); if (ob) { if (ob.l !== w.l) { w.x -= 260 * dt; if (w.x <= 0) { w.l = ob.l; w.x = 0; } } else { var me = ob.x - 14 - ob.b.tam * 9; if (Math.abs(w.x - me) > 6) w.x += Math.sign(me - w.x) * Math.min(230 * dt, Math.abs(me - w.x)); else if (w.cd <= 0) { w.cd = 0.85; w.golpeT = 0; ev('lobo', { e: ob }); herir(ob, w.d, 'lobo'); } } } if (w.t <= 0) { G.lobo = null; ev('lobo_fin', {}); } }
      if (G.E.some(function (q) { return q.vida <= 0; })) { G.E = G.E.filter(function (q) { return q.vida > 0; }); if (jefe && !G.E.some(function (q) { return q.b.jefe; })) { G.fin = 'gana'; ev('fin', { gana: true }); return; } if (!G.E.length && !G.cola.length) { G.pausa = G.ola + 1 >= G.olas.length ? 0.9 : 2.4; if (o.tipo === 'noche' && G.ola + 1 < G.olas.length) { curar(P.max * CURA[E.obras.fogata]); ev('respiro', {}); } } }
    };
    return G;
  }
  return { COMIDAS: COMIDAS, MATS: MATS, ARMAS: ARMAS, MANOS: MANOS, ROPAS: ROPAS, OBRAS: OBRAS, HERR: HERR, tope: tope, potencia: potencia, faena: faena, tarea: tarea, luzDe: luzDe, vencer: vencer, DONES: DONES, BICHOS: BICHOS, ACC: ACC, AN: AN, AL: AL, CASA: CASA, ORILLA: ORILLA, comida: busca, ficha: ficha, nueva: nueva, cuerpo: cuerpo, energia: energia, falta: falta, costeMejora: costeMejora, puede: puede, fabricar: fabricar, construir: construir,
    mapa: mapa, vecinos: vecinos, empezarDia: empezarDia, actuar: actuar, meter: meter, volver: volver, caer: caer, amanecer: amanecer, Pelea: Pelea, hash: hash, rng: rng };
})();
if (typeof module !== 'undefined') module.exports = MotorNorte;
