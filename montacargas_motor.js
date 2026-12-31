// El Montacargas: reglas de la partida, sin pantalla ni sonido (se prueba en Node). La pantalla está en montacargas.js.
// Subes desde el fondo de la mina. En cada parada se abre la reja: deja entrar a las personas y cierra antes de que entre un impostor.
(function (raiz) {
  'use strict';
  // Defectos de los impostores: [clave, nombre, pista, dificultad 1 a 3]
  var DEFECTOS = [
    ['sincara', 'Sin rostro', 'No tiene ojos, nariz ni boca.', 1], ['piel', 'Piel de musgo', 'Su piel es verdosa.', 1], ['tresojos', 'Tercer ojo', 'Tiene un ojo en la frente.', 1],
    ['patas', 'Ocho patas', 'Debajo de la ropa no hay piernas de persona.', 1], ['reves', 'Cara al revés', 'La boca está arriba y los ojos abajo.', 1], ['cuello', 'Cuello largo', 'Su cuello mide demasiado.', 1],
    ['blancos', 'Ojos vacíos', 'Sus ojos no tienen pupilas.', 2], ['sonrisa', 'Sonrisa enorme', 'Sonríe de oreja a oreja, con demasiados dientes.', 2], ['brazo', 'Un brazo de más', 'Cuéntale los brazos.', 2],
    ['garras', 'Garras', 'Mira sus manos.', 2], ['azul', 'Fuego frío', 'La llama de su farol es azul.', 2], ['flota', 'Pies en el aire', 'No pisa el suelo y no se oyen sus pasos.', 2],
    ['sombra', 'Sombra ajena', 'Su sombra tiene cuernos.', 3], ['sinsombra', 'Sin sombra', 'No deja sombra en el suelo.', 3], ['gemelo', 'El repetido', 'Esa persona ya va contigo. Mira quién está a bordo.', 3], ['parpadeo', 'El que parpadea', 'Por un instante deja ver lo que es.', 3]
  ];
  var CLAVES = DEFECTOS.map(function (d) { return d[0]; });
  var MODOS = {
    todas: { nombre: 'Todas las edades', vidas: 3, ritmo: 0.85, puntos: 1, huida: 1.5 },
    leves: { nombre: 'Sustos leves', vidas: 2, ritmo: 1, puntos: 1.25, huida: 1.15 },
    terror: { nombre: 'Más terror', vidas: 1, ritmo: 1.1, puntos: 1.5, huida: 0.95 }
  };
  var Z0 = 11.5, ZPARA = 2.05, ZDENTRO = 1.45, ZMONSTRUO = 1.7, PERSONAS = 12, PARADAS = 20, MINIMO = 6;
  var T = { viaje: 2.7, abre: 0.75, cierra: 0.38, susto: 2.3 };
  var ROPA = 7, CABEZA = 6, PIEL = 6, PELO = 6, COSA = 5;

  function azar(semilla) { var a = semilla >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function crear(o) {
    o = o || {}; var M = MODOS[o.modo] || MODOS.leves, r = azar(o.semilla || 1), vistos = {}, ev = [];
    var n = function (k) { return Math.floor(r() * k); };
    var J = { modo: MODOS[o.modo] ? o.modo : 'leves', sinfin: !!o.sinfin, parada: 0, total: PARADAS, fase: 'viaje', t: 0, reloj: 0, vidas: M.vidas, vidasMax: M.vidas, puntos: 0, racha: 0, mejorRacha: 0, salvados: [], perdidos: [], detectados: 0, album: [], perseguidas: 0, rescatados: 0, v: null, fin: false, gano: false };
    var plan = [];
    // Una persona distinta a todas las del viaje (para que "el repetido" sea justo).
    function persona() { var q, k, i = 0; do { q = { ropa: n(ROPA), cabeza: n(CABEZA), piel: n(PIEL), pelo: n(PELO), cosa: n(COSA), barba: n(3) === 0, sena: n(6), voz: r() }; k = [q.ropa, q.cabeza, q.piel, q.pelo].join(); } while (vistos[k] && ++i < 60); vistos[k] = 1; return q; }
    function mezclar(a) { for (var i = a.length - 1; i > 0; i--) { var k = n(i + 1), x = a[i]; a[i] = a[k]; a[k] = x; } return a; }
    function armar(primera) {
      var b, ok, i, i2, base = ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p', 'c', 'c', 'c', 'c', 'i', 'i', 'i', 'i', 'i', 'i', 'v', 'v'], v = 0;
      do { b = mezclar(base.slice()); ok = true; for (i = 0; i < b.length - 2; i++) if (b[i] === b[i + 1] && b[i + 1] === b[i + 2] && b[i] !== 'p') ok = false;
        for (i2 = 0; i2 < b.length - 3; i2++) if (b[i2] === 'p' && b[i2 + 1] === 'p' && b[i2 + 2] === 'p' && b[i2 + 3] === 'p') ok = false;
        if (primera && (b[0] !== 'p' || b[1] !== 'i' || b.indexOf('c') < 3 || b.indexOf('v') < 3)) ok = false; } while (!ok && ++v < 4000);
      return b;
    }
    var usados = [];
    function defecto() {
      var av = J.sinfin ? J.parada / 25 : J.parada / PARADAS, max = av < .22 ? 1 : av < .5 ? 2 : 3, min = av > .75 ? 2 : 1;
      var op = DEFECTOS.filter(function (d) { return d[3] <= max && d[3] >= min && usados.indexOf(d[0]) < 0 && (d[0] !== 'gemelo' || J.salvados.length > 2); });
      if (!op.length) { usados = []; return defecto(); }
      var d = op[n(op.length)][0]; usados.push(d); return d;
    }
    function siguiente() {
      if (!plan.length) plan = armar(J.parada === 0);
      var k = plan.shift(), v = { tipo: k === 'p' ? 'persona' : k === 'i' ? 'impostor' : k === 'c' ? 'perseguida' : 'vacio', z: Z0, x: (r() - .5) * .3, paso: 0, estado: 'camina', t: 0, dentro: false, hondo: null, defecto: null, frase: n(6) };
      var rapido = M.ritmo * (1 + Math.min(.6, J.parada * .022));
      if (v.tipo === 'vacio') { v.espera = 3.2 + r() * 1.6; v.senuelo = n(3); }
      else {
        v.vel = (v.tipo === 'perseguida' ? 4.3 : 2.75 + r() * .5) * rapido; v.quien = persona(); v.duda = v.tipo === 'perseguida' ? 0 : .75 + r() * .5;
        if (v.tipo === 'perseguida') { v.mz = v.z + v.vel * Math.max(.5, M.huida - Math.min(.35, J.parada * .012)) + (ZDENTRO < ZMONSTRUO ? ZMONSTRUO - ZDENTRO : 0); }
        if (v.tipo === 'impostor') {
          v.defecto = defecto();
          if (v.defecto === 'gemelo') { v.quien = Object.assign({}, J.salvados[n(J.salvados.length)]); }
          else if (J.perdidos.length && r() < .75) { v.quien = J.perdidos.shift(); v.volvio = true; }     // quien dejaste atrás puede volver... cambiado
          v.quien = Object.assign({}, v.quien); if (v.defecto === 'azul') v.quien.cosa = 1;
        }
      }
      return v;
    }
    function fase(f) { J.fase = f; J.t = 0; ev.push({ e: f }); }
    function sumar(p) { var x = Math.round((p + Math.min(10, J.racha) * 10) * M.puntos); J.puntos += x; J.racha++; J.mejorRacha = Math.max(J.mejorRacha, J.racha); return x; }
    function ataque(q) { J.v.atacante = q; J.vidas--; J.racha = 0; if (J.salvados.length > 0 && J.vidas > 0) { J.sellevo = J.salvados.pop(); J.rescatados--; } else J.sellevo = null; fase('susto'); }
    function avanzar() { J.parada++; if (!J.sinfin && J.parada >= PARADAS) { J.fin = true; J.gano = J.salvados.length >= MINIMO; J.solo = !J.gano; J.fase = 'fin'; J.t = 0; ev.push({ e: 'superficie' }); ev.push({ e: 'fin' }); } else { J.v = null; fase('viaje'); } }

    // El botón. Solo sirve con la reja abierta por completo.
    J.cerrar = function () {
      if (J.fase !== 'visita') return false; var v = J.v, x = 0;
      if (v.tipo === 'vacio') { x = sumar(20); ev.push({ e: 'nadie', p: x }); }
      else if (v.tipo === 'impostor') { x = sumar(100 + Math.round(Math.max(0, v.z - ZPARA) * 8)); J.detectados++; if (J.album.indexOf(v.defecto) < 0) J.album.push(v.defecto); ev.push({ e: 'descubierto', d: v.defecto, p: x, volvio: v.volvio }); }
      else if (v.dentro) { x = sumar(v.tipo === 'perseguida' ? 150 : 100); J.salvados.push(v.quien); J.rescatados++; if (v.tipo === 'perseguida') J.perseguidas++; ev.push({ e: 'salvado', p: x, corre: v.tipo === 'perseguida' }); }
      else { J.racha = 0; J.perdidos.push(v.quien); v.afuera = true; ev.push({ e: 'perdido' }); }
      fase('cierra'); return true;
    };
    J.paso = function (dt) {
      if (J.fin) { J.t += dt; return; } J.t += dt; J.reloj += dt; var v = J.v;
      if (J.fase === 'viaje') { if (!v) J.v = v = siguiente(); if (J.t >= T.viaje) fase('abre'); }
      else if (J.fase === 'abre') { if (J.t >= T.abre) fase('visita'); }
      else if (J.fase === 'cierra') { if (J.t >= T.cierra + .55) avanzar(); }
      else if (J.fase === 'susto') { if (J.t >= T.susto) { if (J.vidas <= 0) { J.fin = true; J.fase = 'fin'; J.t = 0; ev.push({ e: 'fin' }); } else avanzar(); } }
      if (J.fase === 'visita') {
        v.t += dt;
        if (v.tipo !== 'vacio' && !v.dentro) {
          if (v.estado === 'camina') { v.z -= v.vel * dt; v.paso += v.vel * dt; if (v.duda && v.z <= ZPARA) { v.z = ZPARA; v.estado = 'duda'; v.td = 0; ev.push({ e: 'habla' }); } }
          else if (v.estado === 'duda') { v.td += dt; if (v.td >= v.duda) { v.estado = 'camina'; v.duda = 0; } }
          if (v.z <= ZDENTRO) { v.dentro = true; v.tdentro = v.t; if (v.tipo === 'impostor') { ataque('impostor'); return; } ev.push({ e: 'entro' }); }
        }
        if (v.tipo === 'perseguida') { v.mz -= v.vel * dt; if (v.mz <= ZMONSTRUO) { ataque('hondo'); return; } }
        // Si la reja se queda abierta de más, algo viene del fondo.
        var lista = v.tipo === 'vacio' ? v.t > v.espera : v.tipo === 'persona' && v.dentro && v.t > v.tdentro + 2.6;
        if (lista && v.hondo === null) { v.hondo = 13; ev.push({ e: 'hondo' }); }
        if (v.hondo !== null) { v.hondo -= 6.2 * M.ritmo * dt; if (v.hondo <= ZMONSTRUO) ataque('hondo'); }
      }
    };
    J.sacar = function () { var e = ev; ev = []; return e; };
    J.nivel = function () { return J.sinfin ? -(60 + J.parada * 5) : Math.round(-60 + J.parada * 6.2); };          // altura que marca el tablero
    J.zona = function () { return J.sinfin ? Math.floor(J.parada / 3) % 10 : Math.min(9, Math.floor(J.parada / 2)); };
    J.estrellas = function () { return J.salvados.length >= PERSONAS ? 3 : J.salvados.length >= 9 ? 2 : J.gano ? 1 : 0; };
    fase('viaje'); return J;
  }
  raiz.MotorMontacargas = { crear: crear, DEFECTOS: DEFECTOS, CLAVES: CLAVES, MODOS: MODOS, T: T, Z0: Z0, ZPARA: ZPARA, ZDENTRO: ZDENTRO, PERSONAS: PERSONAS, PARADAS: PARADAS, MINIMO: MINIMO, azar: azar };
})(typeof window !== 'undefined' ? window : globalThis);
