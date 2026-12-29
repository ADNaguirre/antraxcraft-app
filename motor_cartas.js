// Motor de las cartas de AntraxCraft. Se usa igual en la app y en el Worker: las partidas son deterministas
// (mismos mazos + misma semilla + mismas acciones = mismo resultado), así el servidor puede verificarlas.
// Reglas 2 (0.34): poder de base, equipo, terrenos y trampas, y ventaja de elemento de +2. Las partidas empezadas con las reglas 1
// se terminan y se repiten igual que antes: por eso todo lo nuevo pregunta por S.ver.
var MotorCartas = (function () {
  'use strict';
  var MAPA = {}, VIDA_BASE = 30, MAX_CAMPO = 5, MAX_MANO = 8, MAX_ENERGIA = 8, MAX_TURNOS = 40, COSTE_PODER = 2, MAX_TRAMPAS = 2, TURNOS_TERRENO = 3;
  var VENTAJA = { F: 'T', T: 'A', A: 'R', R: 'E', E: 'F' };   // el elemento de la izquierda gana +1 de daño contra el de la derecha
  function usar(lista) { MAPA = {}; for (var i = 0; i < lista.length; i++) MAPA[lista[i].i] = lista[i]; }
  function carta(id) { return MAPA[id]; }

  function rng(S) { S.rs ^= S.rs << 13; S.rs ^= S.rs >>> 17; S.rs ^= S.rs << 5; return (S.rs >>> 0) / 4294967296; }
  function barajar(S, arr) { for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(rng(S) * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
  function tiene(c, k) { return c.hab.indexOf(k) >= 0; }
  function num(c, k) { for (var i = 0; i < c.hab.length; i++) if (c.hab[i].indexOf(k + ':') === 0) return +c.hab[i].split(':')[1]; return 0; }
  function log(S, txt) { if (S.log) S.log.push(txt); }
  function ev(S, o) { if (S.ev) S.ev.push(o); }   // lo que va pasando, para animarlo. «oculto» = solo lo sabe J[j]
  function foto(c) { return { uid: c.uid, id: c.id, atq: c.atq, vida: c.vida, max: c.max, hab: c.hab.slice(), el: c.el, escudo: c.escudo, listo: c.listo, cong: c.cong, dueno: c.dueno, eq: (c.eq || []).slice() }; }
  function mejora(S, c) { ev(S, { k: 'mejora', uid: c.uid, atq: c.atq, vida: c.vida, max: c.max }); }
  function plus(S, a, d) { return VENTAJA[a.el] === d.el ? (S.ver >= 2 ? 2 : 1) : 0; }
  function elementoDe(mazo) {   // el elemento con más cartas decide el poder de la base
    var n = {}, el = 'T', orden = ['T', 'F', 'A', 'R', 'E'], i; for (i = 0; i < mazo.length; i++) n[MAPA[mazo[i]].e] = (n[MAPA[mazo[i]].e] || 0) + 1;
    for (i = 0; i < 5; i++) if ((n[orden[i]] || 0) > (n[el] || 0)) el = orden[i]; return el;
  }
  // efectos de un terreno: «cura:2,robar:1»
  function terreno(P, k) { if (!P.terr) return 0; var f = MAPA[P.terr.id].f.split(','); for (var i = 0; i < f.length; i++) if (f[i].split(':')[0] === k) return +f[i].split(':')[1] || 1; return 0; }
  function activarTrampa(S, j, tipos) {   // la primera trampa de J[j] que responde a lo que pasó
    var T = S.J[j].tram; if (!T) return null;
    for (var i = 0; i < T.length; i++) { var f = MAPA[T[i].id].f.split(':'); if (tipos.indexOf(f[0]) >= 0) { var id = T.splice(i, 1)[0].id; log(S, 'J' + (j + 1) + ' activa su trampa: ' + MAPA[id].n + '.'); ev(S, { k: 'trampa', j: j, id: id }); return { k: f[0], n: +f[1] || 0 }; } }
    return null;
  }

  function nuevo(mazoA, mazoB, semilla, opts) {
    var S = { rs: (semilla | 0) || 1, uid: 1, turno: 0, activo: 0, fin: null, log: (opts && opts.sinLog) ? null : [], J: [] };
    if (opts && opts.v >= 2) S.ver = 2;
    if (opts && opts.ev) S.ev = [];
    var mazos = [mazoA, mazoB];
    for (var p = 0; p < 2; p++) { S.J.push({ vida: VIDA_BASE, mazo: barajar(S, mazos[p].slice()), mano: [], campo: [], energia: 0, max: 0, fatiga: 0, propios: 0 }); if (S.ver >= 2) { S.J[p].terr = null; S.J[p].tram = []; S.J[p].pe = elementoDe(mazos[p]); S.J[p].pu = false; } }
    for (var q = 0; q < 2; q++) { var n = q === 0 ? 4 : 6; for (var k = 0; k < n; k++) robar(S, q, true); }
    iniciarTurno(S);
    return S;
  }
  function robar(S, j, inicial) {
    var P = S.J[j];
    if (!P.mazo.length) { if (inicial) return; P.fatiga++; ev(S, { k: 'fatiga', j: j, n: P.fatiga }); log(S, 'J' + (j + 1) + ' no tiene cartas: sufre ' + P.fatiga + ' de daño.'); daniar(S, j, P.fatiga); return; }
    var id = P.mazo.shift();
    if (P.mano.length >= MAX_MANO) { ev(S, { k: 'descarta', j: j, id: id }); log(S, 'J' + (j + 1) + ' descarta ' + MAPA[id].n + ' (mano llena).'); return; }
    P.mano.push(id); ev(S, { k: 'roba', j: j, id: id, oculto: 1 });
  }
  function iniciarTurno(S) {
    S.turno++; var P = S.J[S.activo]; P.propios++; ev(S, { k: 'turno', j: S.activo });
    P.max = Math.min(MAX_ENERGIA, P.propios); P.energia = P.max + (S.activo === 1 && P.propios === 1 ? 1 : 0);   // el segundo jugador tiene una moneda de energía en su primer turno
    for (var i = 0; i < P.campo.length; i++) { var c = P.campo[i]; c.listo = !c.cong; c.cong = false; if (S.ver >= 2) c.ataco = false; }
    if (S.ver >= 2) { P.pu = false; P.energia += terreno(P, 'energia'); }
    if (S.turno > 1) robar(S, S.activo, false);   // quien empieza no roba en su primer turno
    if (S.ver >= 2 && P.terr) inicioTerreno(S, S.activo);
    comprobarFin(S);
    log(S, '— Turno ' + S.turno + ': J' + (S.activo + 1) + ' (energía ' + P.energia + ') —');
  }
  function inicioTerreno(S, j) {
    var P = S.J[j], E = S.J[1 - j], n, i; P.terr.q--; ev(S, { k: 'terreno_paso', j: j, q: P.terr.q });
    if ((n = terreno(P, 'cura'))) curar(S, j, n);
    if ((n = terreno(P, 'cura_todos'))) for (i = 0; i < P.campo.length; i++) if (P.campo[i].vida < P.campo[i].max) { P.campo[i].vida = Math.min(P.campo[i].max, P.campo[i].vida + n); mejora(S, P.campo[i]); }
    if (terreno(P, 'robar')) robar(S, j, false);
    if ((n = terreno(P, 'dano_base'))) daniar(S, 1 - j, n);
    if ((n = terreno(P, 'dano'))) { for (i = 0; i < E.campo.length; i++) golpear(S, E.campo[i], n, j); limpiarMuertos(S); }
    if ((n = terreno(P, 'invocar')) && P.campo.length < MAX_CAMPO) invocar(S, j, n, n, MAPA[P.terr.id].e);
  }
  function invocar(S, j, a, v, el) {
    var t = { uid: S.uid++, id: 'TOKEN', atq: a, vida: v, max: v, hab: [], el: el, escudo: false, listo: false, cong: false, dueno: j };
    S.J[j].campo.push(t); if (S.ver >= 2) alEntrar(S, j, t); ev(S, { k: 'entra', j: j, c: foto(t) });
  }
  function alEntrar(S, j, c) {   // lo que da el terreno a cada criatura que llega
    var P = S.J[j], n; if (!P.terr) return;
    if ((n = terreno(P, 'entra_atq'))) c.atq += n;
    if ((n = terreno(P, 'entra_vida'))) { c.vida += n; c.max += n; }
    if (terreno(P, 'entra_escudo')) c.escudo = true;
  }
  function comprobarFin(S) {
    if (S.fin) return;
    var a = S.J[0].vida <= 0, b = S.J[1].vida <= 0;
    if (a && b) S.fin = { ganador: -1 }; else if (a) S.fin = { ganador: 1 }; else if (b) S.fin = { ganador: 0 };
    else if (S.turno > MAX_TURNOS * 2) S.fin = { ganador: S.J[0].vida === S.J[1].vida ? -1 : (S.J[0].vida > S.J[1].vida ? 0 : 1), limite: true };
  }
  function daniar(S, j, n) { if (n > 0) { S.J[j].vida -= n; ev(S, { k: 'dano', j: j, n: n, vida: S.J[j].vida }); } comprobarFin(S); }
  function curar(S, j, n) { var a = S.J[j].vida; S.J[j].vida = Math.min(VIDA_BASE, a + n); if (S.J[j].vida > a) ev(S, { k: 'cura', j: j, n: S.J[j].vida - a, vida: S.J[j].vida }); }

  function crear(S, j, id) {
    var d = MAPA[id], hab = d.h || [];
    return { uid: S.uid++, id: id, atq: d.a, vida: d.v, max: d.v, hab: hab.slice(), el: d.e, escudo: hab.indexOf('escudo') >= 0, listo: hab.indexOf('veloz') >= 0, cong: false, dueno: j };
  }
  function enemigoProvocar(S, j) { var r = []; var C = S.J[1 - j].campo; for (var i = 0; i < C.length; i++) if (tiene(C[i], 'provocar')) r.push(i); return r; }

  // daño que recibe una criatura (el escudo absorbe el primer golpe)
  function golpear(S, c, n, j) {
    if (n <= 0) return 0;
    if (c.escudo) { c.escudo = false; ev(S, { k: 'escudo_roto', uid: c.uid }); log(S, c_nombre(c) + ' pierde su escudo.'); return 0; }
    c.vida -= n; ev(S, { k: 'dano', uid: c.uid, n: n, vida: c.vida }); return n;
  }
  function c_nombre(c) { return c.id === 'TOKEN' ? 'Criatura invocada' : MAPA[c.id].n; }
  function limpiarMuertos(S) {
    var hubo = true, guardia = 0;
    while (hubo && guardia++ < 20) {
      hubo = false;
      for (var j = 0; j < 2; j++) {
        var C = S.J[j].campo;
        for (var i = 0; i < C.length; i++) if (C[i].vida <= 0) {
          var m = C.splice(i, 1)[0]; i--; hubo = true;
          log(S, c_nombre(m) + ' cae.'); ev(S, { k: 'muere', uid: m.uid, j: j, id: m.id });
          var r = num(m, 'muerte_dano'); if (r) daniar(S, 1 - j, r);
          if (tiene(m, 'muerte_robar')) robar(S, j, false);
        }
      }
    }
    comprobarFin(S);
  }
  function mejorObjetivoDano(S, j, n) {   // objetivo automático de "al entrar": la criatura enemiga que más conviene matar; si no hay, la base
    var C = S.J[1 - j].campo, mejor = -1, mv = -1;
    for (var i = 0; i < C.length; i++) { if (C[i].vida <= n && !C[i].escudo) { var v = valorC(C[i]); if (v > mv) { mv = v; mejor = i; } } }
    return mejor;
  }
  function entrada(S, j, c) {
    var d, n;
    if ((n = num(c, 'entrada_dano'))) { d = mejorObjetivoDano(S, j, n); if (d >= 0) { golpear(S, S.J[1 - j].campo[d], n, j); log(S, c_nombre(c) + ' hace ' + n + ' de daño a ' + c_nombre(S.J[1 - j].campo[d]) + '.'); limpiarMuertos(S); } else { daniar(S, 1 - j, n); log(S, c_nombre(c) + ' hace ' + n + ' de daño a la base enemiga.'); } }
    if ((n = num(c, 'entrada_cura'))) curar(S, j, n);
    if (tiene(c, 'entrada_robar')) robar(S, j, false);
    if ((n = num(c, 'entrada_buff'))) { var C = S.J[j].campo; for (var i = 0; i < C.length; i++) if (C[i] !== c) { C[i].atq += n; mejora(S, C[i]); } }
  }

  function aplicar(S, a) {
    if (S.fin) return { ok: false, error: 'La partida terminó.' };
    var j = S.activo, P = S.J[j], E = S.J[1 - j];
    if (a.t === 'f') { if (S.ver >= 2 && P.terr && P.terr.q <= 0) { log(S, MAPA[P.terr.id].n + ' se agota.'); ev(S, { k: 'terreno_fin', j: j }); P.terr = null; } S.activo = 1 - j; iniciarTurno(S); return { ok: true }; }
    if (a.t === 'p' && S.ver >= 2) return poder(S, j, a.o);
    if (a.t === 'j') {
      var id = P.mano[a.i]; if (id === undefined) return { ok: false, error: 'Esa carta no está en tu mano.' };
      var d = MAPA[id]; if (d.c > P.energia) return { ok: false, error: 'No tienes energía suficiente.' };
      if (d.t === 'c') {
        if (P.campo.length >= MAX_CAMPO) return { ok: false, error: 'Tu campo está lleno.' };
        P.mano.splice(a.i, 1); P.energia -= d.c;
        var cr = crear(S, j, id); P.campo.push(cr); if (S.ver >= 2) alEntrar(S, j, cr); log(S, 'J' + (j + 1) + ' invoca ' + d.n + '.'); ev(S, { k: 'juega', j: j, id: id }); ev(S, { k: 'entra', j: j, c: foto(cr) });
        entrada(S, j, cr);
        if (S.ver >= 2 && !S.fin && cr.vida > 0) { var te = activarTrampa(S, 1 - j, ['entra_dano']); if (te) golpear(S, cr, te.n, 1 - j); }
        limpiarMuertos(S); return { ok: true };
      }
      if (d.t !== 'h') return S.ver >= 2 ? bonificacion(S, j, a, d) : { ok: false, error: 'Esa carta no se puede usar en esta partida.' };
      var k = d.f.split(':')[0], n = d.f.split(':')[1] || '', o = a.o || {}, obj = null;
      var tgt = { dano: 'e', destruir: 'c', congelar: 'c', cura: 'a', buff: 'ac', escudo: 'ac' }[k];
      if (tgt) {
        var lado = o.j; var c = o.c;
        if (k === 'dano') { if (lado !== 1 - j) return { ok: false, error: 'Elige un objetivo enemigo.' }; if (c !== -1) { obj = E.campo[c]; if (!obj) return { ok: false, error: 'Objetivo no válido.' }; } }
        else if (k === 'destruir' || k === 'congelar') { obj = E.campo[c]; if (lado !== 1 - j || !obj) return { ok: false, error: 'Elige una criatura enemiga.' }; }
        else if (k === 'cura') { if (lado !== j) return { ok: false, error: 'Elige un objetivo aliado.' }; if (c !== -1) { obj = P.campo[c]; if (!obj) return { ok: false, error: 'Objetivo no válido.' }; } }
        else { obj = P.campo[c]; if (lado !== j || !obj) return { ok: false, error: 'Elige una criatura aliada.' }; }
      }
      P.mano.splice(a.i, 1); P.energia -= d.c; log(S, 'J' + (j + 1) + ' lanza ' + d.n + '.'); ev(S, { k: 'juega', j: j, id: id, a: obj ? obj.uid : (o.c === -1 ? 'b' + o.j : 0) });
      if (S.ver >= 2 && activarTrampa(S, 1 - j, ['hechizo_anula'])) { log(S, d.n + ' queda anulado.'); return { ok: true }; }
      if (k === 'dano') { if (obj) { golpear(S, obj, +n, j); } else daniar(S, 1 - j, +n); }
      else if (k === 'dano_todos') { for (var i = 0; i < E.campo.length; i++) golpear(S, E.campo[i], +n, j); }
      else if (k === 'cura') { if (obj) { obj.vida = Math.min(obj.max, obj.vida + +n); mejora(S, obj); } else curar(S, j, +n); }
      else if (k === 'buff') { obj.atq += +n; obj.vida += +n; obj.max += +n; mejora(S, obj); }
      else if (k === 'robar') { for (var r = 0; r < +n; r++) robar(S, j, false); }
      else if (k === 'destruir') obj.vida = 0;
      else if (k === 'escudo') { obj.escudo = true; ev(S, { k: 'escudo', uid: obj.uid }); }
      else if (k === 'congelar') { obj.cong = true; ev(S, { k: 'congela', uid: obj.uid }); }
      else if (k === 'invocar') { if (P.campo.length < MAX_CAMPO) { var ab = n.split('/'); invocar(S, j, +ab[0], +ab[1], d.e); } }
      limpiarMuertos(S); return { ok: true };
    }
    if (a.t === 'a') {
      var at = P.campo[a.c]; if (!at) return { ok: false, error: 'Esa criatura no existe.' };
      if (!at.listo) return { ok: false, error: 'Esa criatura no puede atacar todavía.' };
      var prov = enemigoProvocar(S, j), tc = a.o;
      if (tc === -1) {
        if (prov.length) return { ok: false, error: 'Hay una criatura con Provocar que debes atacar primero.' };
        at.listo = false; ev(S, { k: 'ataca', j: j, uid: at.uid, a: 0 });
        if (S.ver >= 2) { at.ataco = true; if (trampaAtaque(S, j, at, true)) return { ok: true }; }
        daniar(S, 1 - j, at.atq); if (tiene(at, 'vampirismo')) curar(S, j, at.atq);
        log(S, c_nombre(at) + ' ataca la base enemiga (' + at.atq + ').'); limpiarMuertos(S); return { ok: true };
      }
      var df = E.campo[tc]; if (!df) return { ok: false, error: 'Objetivo no válido.' };
      if (prov.length && prov.indexOf(tc) < 0) return { ok: false, error: 'Debes atacar primero a la criatura con Provocar.' };
      at.listo = false; ev(S, { k: 'ataca', j: j, uid: at.uid, a: df.uid, v: plus(S, at, df) ? 1 : 0 });
      if (S.ver >= 2) { at.ataco = true; if (trampaAtaque(S, j, at, false)) return { ok: true }; }
      var da = at.atq + plus(S, at, df), dd = df.atq + plus(S, df, at);
      var hecho = golpear(S, df, da, j), recibido = golpear(S, at, dd, 1 - j);
      if (hecho && tiene(at, 'vampirismo')) curar(S, j, hecho);
      if (recibido && tiene(df, 'vampirismo')) curar(S, 1 - j, recibido);
      log(S, c_nombre(at) + ' combate con ' + c_nombre(df) + '.'); limpiarMuertos(S); return { ok: true };
    }
    return { ok: false, error: 'Acción desconocida.' };
  }

  // ---- reglas 2 ----
  function trampaAtaque(S, j, at, base) {   // true = el ataque no llega
    var t = activarTrampa(S, 1 - j, base ? ['ataque_dano', 'ataque_congela', 'ataque_refleja', 'base_escudo'] : ['ataque_dano', 'ataque_congela', 'ataque_refleja']);
    if (!t) return false;
    if (t.k === 'base_escudo') { curar(S, 1 - j, t.n); return true; }
    if (t.k === 'ataque_congela') { at.cong = true; ev(S, { k: 'congela', uid: at.uid }); return true; }
    golpear(S, at, t.k === 'ataque_refleja' ? at.atq : t.n, 1 - j);
    var cae = at.vida <= 0; limpiarMuertos(S); return cae || t.k === 'ataque_refleja' || !!S.fin;
  }
  function bonificacion(S, j, a, d) {   // equipo, terreno o trampa
    var P = S.J[j], o = a.o || {}, id = d.i, obj = null;
    if (d.t === 'e') { obj = P.campo[o.c]; if (o.j !== j || !obj) return { ok: false, error: 'Elige una de tus criaturas para equiparla.' }; }
    if (d.t === 'x') {
      if (P.tram.length >= MAX_TRAMPAS) return { ok: false, error: 'Ya tienes ' + MAX_TRAMPAS + ' trampas puestas.' };
      for (var q = 0; q < P.tram.length; q++) if (P.tram[q].id === id) return { ok: false, error: 'Ya tienes puesta esa trampa.' };
    }
    P.mano.splice(a.i, 1); P.energia -= d.c;
    if (d.t === 'x') { P.tram.push({ id: id }); log(S, 'J' + (j + 1) + ' pone una trampa.'); ev(S, { k: 'pone', j: j, id: id, oculto: 1 }); return { ok: true }; }
    ev(S, { k: 'juega', j: j, id: id, a: obj ? obj.uid : 0 });
    if (d.t === 't') { P.terr = { id: id, q: TURNOS_TERRENO }; log(S, 'J' + (j + 1) + ' cambia el terreno: ' + d.n + '.'); ev(S, { k: 'terreno', j: j, id: id, q: TURNOS_TERRENO }); return { ok: true }; }
    var f = d.f.split('/'), h = f[2] ? f[2].split('+') : [];
    obj.atq += +f[0]; obj.vida += +f[1]; obj.max += +f[1]; obj.eq = obj.eq || []; obj.eq.push(id);
    for (var i = 0; i < h.length; i++) { if (h[i] === 'escudo') obj.escudo = true; if (obj.hab.indexOf(h[i]) < 0) obj.hab.push(h[i]); if (h[i] === 'veloz' && !obj.ataco && !obj.cong) obj.listo = true; }
    log(S, 'J' + (j + 1) + ' equipa ' + d.n + ' a ' + c_nombre(obj) + '.'); ev(S, { k: 'equipa', uid: obj.uid, id: id, c: foto(obj) }); return { ok: true };
  }
  function poder(S, j, o) {
    var P = S.J[j], E = S.J[1 - j], obj = null; o = o || {};
    if (P.pu) return { ok: false, error: 'Ya usaste el poder de tu base este turno.' };
    if (P.energia < COSTE_PODER) return { ok: false, error: 'El poder cuesta ' + COSTE_PODER + ' de energía.' };
    if (P.pe === 'F') { if (o.j !== 1 - j || (o.c !== -1 && !E.campo[o.c])) return { ok: false, error: 'Elige un objetivo enemigo.' }; if (o.c !== -1) obj = E.campo[o.c]; }
    else if (P.pe === 'A') { if (o.j !== j || (o.c !== -1 && !P.campo[o.c])) return { ok: false, error: 'Elige un objetivo aliado.' }; if (o.c !== -1) obj = P.campo[o.c]; }
    else if (P.pe !== 'E') { obj = P.campo[o.c]; if (o.j !== j || !obj) return { ok: false, error: 'Elige una de tus criaturas.' }; }
    P.pu = true; P.energia -= COSTE_PODER; log(S, 'J' + (j + 1) + ' usa el poder de su base.'); ev(S, { k: 'poder', j: j, e: P.pe, a: obj ? obj.uid : (o.c === -1 ? 'b' + o.j : 0) });
    if (P.pe === 'F') { if (obj) golpear(S, obj, 1, j); else daniar(S, 1 - j, 1); }
    else if (P.pe === 'A') { if (obj) { obj.vida = Math.min(obj.max, obj.vida + 2); mejora(S, obj); } else curar(S, j, 2); }
    else if (P.pe === 'T') { obj.vida += 2; obj.max += 2; mejora(S, obj); }
    else if (P.pe === 'R') { obj.atq += 1; mejora(S, obj); }
    else { daniar(S, j, 2); if (!S.fin) robar(S, j, false); }
    limpiarMuertos(S); return { ok: true };
  }
  // Qué pasaría en un combate, sin contar trampas: la app lo enseña antes de atacar.
  function previsto(S, at, df) {
    var da = at.atq + plus(S, at, df), dd = df.atq + plus(S, df, at), a = df.escudo ? 0 : da, d = at.escudo ? 0 : dd;
    return { hace: a, recibe: d, mata: a >= df.vida, muere: d >= at.vida, queda: Math.max(0, at.vida - d), quedaRival: Math.max(0, df.vida - a), ventaja: plus(S, at, df) > 0, desventaja: plus(S, df, at) > 0, escudo: df.escudo };
  }

  // ------------------------------------------------------------ IA
  function valorC(c) {
    var v = c.atq * 1.1 + c.vida;
    if (tiene(c, 'provocar')) v += 1.5; if (c.escudo) v += 1.5; if (tiene(c, 'veloz')) v += 0.8; if (tiene(c, 'vampirismo')) v += 1.5;
    if (tiene(c, 'muerte_robar')) v += 1; if (num(c, 'muerte_dano')) v += 1;
    return v;
  }
  function dmgA(S, a, d) { return a.atq + plus(S, a, d); }
  function ia(S, niv, rr) {
    var j = S.activo, P = S.J[j], E = S.J[1 - j], i, c, d;
    // pequeños errores en niveles bajos
    var err = Math.max(0, 0.32 - 0.035 * niv);
    var lista = acciones(S);
    if (!lista.length) return { t: 'f' };
    if (rr && rr() < err) { var al = lista[Math.floor(rr() * lista.length)]; return al.t === 'f' ? { t: 'f' } : al; }
    var mejor = null, ms = 0.5;   // fin de turno vale 0.5
    var prov = enemigoProvocar(S, j).length > 0;
    var potencial = 0; for (i = 0; i < P.campo.length; i++) if (P.campo[i].listo) potencial += P.campo[i].atq;
    for (var k = 0; k < lista.length; k++) {
      var a = lista[k], s = puntuar(S, a, niv, prov, potencial);
      if (s > ms) { ms = s; mejor = a; }
    }
    return mejor || { t: 'f' };
  }
  function acciones(S) {
    var j = S.activo, P = S.J[j], E = S.J[1 - j], r = [], i, c, o;
    for (i = 0; i < P.mano.length; i++) {
      var d = MAPA[P.mano[i]]; if (d.c > P.energia) continue;
      if (d.t === 'c') { if (P.campo.length < MAX_CAMPO) r.push({ t: 'j', i: i }); continue; }
      if (d.t !== 'h') {
        if (!(S.ver >= 2)) continue;
        if (d.t === 'e') { for (c = 0; c < P.campo.length; c++) r.push({ t: 'j', i: i, o: { j: j, c: c } }); }
        else if (d.t === 't') r.push({ t: 'j', i: i });
        else if (P.tram.length < MAX_TRAMPAS && !P.tram.some(function (x) { return x.id === d.i; })) r.push({ t: 'j', i: i });
        continue;
      }
      var k = d.f.split(':')[0];
      if (k === 'dano') { r.push({ t: 'j', i: i, o: { j: 1 - j, c: -1 } }); for (c = 0; c < E.campo.length; c++) r.push({ t: 'j', i: i, o: { j: 1 - j, c: c } }); }
      else if (k === 'destruir' || k === 'congelar') { for (c = 0; c < E.campo.length; c++) r.push({ t: 'j', i: i, o: { j: 1 - j, c: c } }); }
      else if (k === 'cura') { r.push({ t: 'j', i: i, o: { j: j, c: -1 } }); if (S.ver >= 2) for (c = 0; c < P.campo.length; c++) if (P.campo[c].vida < P.campo[c].max) r.push({ t: 'j', i: i, o: { j: j, c: c } }); }
      else if (k === 'buff' || k === 'escudo') { for (c = 0; c < P.campo.length; c++) r.push({ t: 'j', i: i, o: { j: j, c: c } }); }
      else if (k === 'invocar') { if (P.campo.length < MAX_CAMPO) r.push({ t: 'j', i: i }); }
      else r.push({ t: 'j', i: i });
    }
    if (S.ver >= 2 && !P.pu && P.energia >= COSTE_PODER) {
      if (P.pe === 'E') r.push({ t: 'p' });
      else if (P.pe === 'F') { r.push({ t: 'p', o: { j: 1 - j, c: -1 } }); for (c = 0; c < E.campo.length; c++) r.push({ t: 'p', o: { j: 1 - j, c: c } }); }
      else { if (P.pe === 'A' && P.vida < VIDA_BASE) r.push({ t: 'p', o: { j: j, c: -1 } }); for (c = 0; c < P.campo.length; c++) if (P.pe !== 'A' || P.campo[c].vida < P.campo[c].max) r.push({ t: 'p', o: { j: j, c: c } }); }
    }
    var prov = enemigoProvocar(S, j);
    for (i = 0; i < P.campo.length; i++) {
      if (!P.campo[i].listo) continue;
      if (!prov.length) r.push({ t: 'a', c: i, o: -1 });
      for (c = 0; c < E.campo.length; c++) if (!prov.length || prov.indexOf(c) >= 0) r.push({ t: 'a', c: i, o: c });
    }
    r.push({ t: 'f' });
    return r;
  }
  function puntuar(S, a, niv, prov, potencial) {
    var j = S.activo, P = S.J[j], E = S.J[1 - j];
    if (a.t === 'f') return 0.5;
    if (a.t === 'a') {
      var at = P.campo[a.c];
      if (a.o === -1) {
        if (E.vida <= potencial) return 100;   // letal
        var agr = 1.0 + 0.12 * niv + (E.campo.length === 0 ? 1.5 : 0) + (E.vida <= 8 ? 1.5 : 0) + (P.vida < E.vida ? 0 : 0.5);
        return at.atq * agr * 0.9 + 0.6 - (E.campo.length > 2 ? 1.5 : 0);
      }
      var df = E.campo[a.o], da = dmgA(S, at, df), dd = dmgA(S, df, at);
      var mata = !df.escudo && da >= df.vida, muere = !at.escudo && dd >= at.vida;
      if (mata && !muere) return 8 + valorC(df);
      if (mata && muere) { var dif = valorC(df) - valorC(at); return dif > -0.5 ? 2.5 + dif * 0.6 : 0.2; }
      if (!mata && !muere) return df.escudo && !at.escudo ? 1.6 : 0.8;   // romper un escudo sin riesgo
      return -1;
    }
    if (a.t === 'p') {
      if (P.pe === 'E') return P.vida > 10 && P.mano.length <= 4 && P.mazo.length ? 1.4 : -1;
      if (P.pe === 'F') { if (a.o.c === -1) return E.vida <= 1 ? 120 : 1.2; var q = E.campo[a.o.c]; return !q.escudo && q.vida <= 1 ? 4 + valorC(q) : 0.9; }
      if (a.o.c === -1) return P.vida <= VIDA_BASE - 2 ? 1.3 : -1;
      return 1.5 + valorC(P.campo[a.o.c]) * 0.05;
    }
    var d = MAPA[P.mano[a.i]], f = d.f ? d.f.split(':') : null;
    if (d.t === 'e') { var cq = P.campo[a.o.c]; return 3 + d.c * 0.8 + valorC(cq) * 0.12 + (cq.listo ? 1.5 : 0); }
    if (d.t === 't') return !P.terr || P.terr.q <= 0 ? 4 + d.c * 0.8 : -1;
    if (d.t === 'x') return 3.4 + d.c * 0.5;
    if (d.t === 'c') {
      var base = 3 + d.c * 1.2 + (d.r === 'L' ? 3 : d.r === 'E' ? 2 : d.r === 'R' ? 1 : 0);
      if (P.campo.length >= 4) base -= 0.5;
      var h = d.h || [], bono = 0;
      if (h.indexOf('provocar') >= 0 && P.vida <= 10) bono += 2;
      if (h.indexOf('veloz') >= 0 && E.vida <= 7) bono += 2;
      return base + bono;
    }
    var k = f[0], n = +f[1] || 0, obj, v;
    if (k === 'dano') {
      if (a.o.c === -1) return E.vida <= n ? 120 : (E.campo.length === 0 && E.vida <= n + 4 ? 5 : (niv >= 6 && P.mano.length > 6 ? 1 : -1));
      obj = E.campo[a.o.c]; if (obj.escudo) return -1; if (obj.vida > n) return -1;
      v = valorC(obj); return v >= 2 + d.c * 0.9 ? 6 + v : (v >= d.c ? 2.5 : -1);
    }
    if (k === 'dano_todos') {
      var ganado = 0, perdido = 0, i2; for (i2 = 0; i2 < E.campo.length; i2++) if (!E.campo[i2].escudo && E.campo[i2].vida <= n) ganado += valorC(E.campo[i2]);
      for (i2 = 0; i2 < P.campo.length; i2++) if (!P.campo[i2].escudo && P.campo[i2].vida <= 0 + n && false) perdido += 0;
      return ganado >= 5 + d.c ? 5 + ganado : -1;
    }
    if (k === 'cura' && a.o.c !== -1) { obj = P.campo[a.o.c]; return obj.max - obj.vida >= 3 && valorC(obj) >= 8 ? 2.6 : -1; }
    if (k === 'cura') return (VIDA_BASE - P.vida) >= Math.min(n, 6) && P.vida <= 14 ? 3 + (VIDA_BASE - P.vida) * 0.3 : -1;
    if (k === 'buff') { obj = P.campo[a.o.c]; return obj.listo && obj.atq + n >= 3 ? 4 + obj.atq : (obj.atq >= 3 ? 3 : 0.6); }
    if (k === 'escudo') { obj = P.campo[a.o.c]; return !obj.escudo && valorC(obj) >= 6 ? 3.2 : -1; }
    if (k === 'robar') return P.mano.length <= 5 ? 3.5 + n * 0.5 : 0.4;
    if (k === 'destruir') { obj = E.campo[a.o.c]; v = valorC(obj); return v >= 7 ? 6 + v : -1; }
    if (k === 'congelar') { obj = E.campo[a.o.c]; return obj.atq >= 3 && !obj.cong ? 2.5 + obj.atq * 0.3 : -1; }
    if (k === 'invocar') return 4 + d.c;
    return -1;
  }

  // juega el turno completo del jugador activo con la IA; devuelve las acciones usadas
  function turnoIA(S, niv, rr, tope) {
    var acc = [], g = 0;
    while (!S.fin && g++ < (tope || 60)) {
      var a = ia(S, niv, rr), r = aplicar(S, a);
      if (!r.ok) { a = { t: 'f' }; aplicar(S, a); }
      acc.push({ j: S.activo === undefined ? 0 : (a.t === 'f' ? 1 - S.activo : S.activo), a: a });
      if (a.t === 'f') break;
    }
    return acc;
  }
  // Partida completa: las dos partes las juega la IA (para los duelos entre jugadores).
  function simular(mazoA, mazoB, semilla, nivA, nivB, opts) {
    var S = nuevo(mazoA, mazoB, semilla, opts), rr = (function () { var s = ((semilla | 0) ^ 0x9e3779b9) | 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; })();
    var acciones_ = [], g = 0;
    while (!S.fin && g++ < 4000) {
      var j = S.activo, a = ia(S, j === 0 ? nivA : nivB, rr), r = aplicar(S, a);
      if (!r.ok) { a = { t: 'f' }; aplicar(S, a); }
      acciones_.push({ j: j, a: a });
    }
    return { ganador: S.fin ? S.fin.ganador : -1, acciones: acciones_, turnos: S.turno, vidas: [S.J[0].vida, S.J[1].vida], S: S };
  }
  // Campaña contra la IA: el jugador (J0) manda sus acciones; el rival responde solo. Devuelve el estado tras aplicar todo.
  function jugarContraIA(mazo, mazoIA, semilla, nivel, accionesJ, ver) {
    var S = nuevo(mazo, mazoIA, semilla, { sinLog: true, v: ver }), rr = (function () { var s = ((semilla | 0) ^ 0x7f4a7c15) | 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; })();
    for (var i = 0; i < accionesJ.length && !S.fin; i++) {
      var a = accionesJ[i], r = aplicar(S, a); if (!r.ok) return { ok: false, error: r.error, paso: i };
      if (a.t === 'f' && !S.fin) { var g = 0; while (S.activo === 1 && !S.fin && g++ < 60) { var b = ia(S, nivel, rr), rb = aplicar(S, b); if (!rb.ok) aplicar(S, { t: 'f' }); } }
    }
    return { ok: true, S: S };
  }
  function iaRival(S, nivel, rr) { var g = 0, acc = []; while (S.activo === 1 && !S.fin && g++ < 60) { var b = ia(S, nivel, rr), rb = aplicar(S, b); if (!rb.ok) { b = { t: 'f' }; aplicar(S, b); } acc.push(b); } return acc; }
  function rngDe(semilla, sal) { var s = ((semilla | 0) ^ (sal | 0)) | 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

  // ---- mazos ----
  var RARA_MAX = { C: 0, U: 1, R: 2, E: 3, L: 4 };
  function validarMazo(ids, col) {   // col: {id: cantidad}; col null = no comprobar posesión
    if (!Array.isArray(ids) || ids.length !== 20) return 'El mazo debe tener exactamente 20 cartas.';
    var cnt = {};
    for (var i = 0; i < ids.length; i++) {
      var c = MAPA[ids[i]]; if (!c) return 'Hay una carta que no existe.';
      cnt[c.i] = (cnt[c.i] || 0) + 1;
      var max = c.r === 'L' ? 1 : 2; if (cnt[c.i] > max) return 'Máximo ' + max + (max === 1 ? ' copia' : ' copias') + ' de ' + c.n + '.';
      if (col && (col[c.i] || 0) < cnt[c.i]) return 'No tienes suficientes copias de ' + c.n + '.';
    }
    return '';
  }
  // Rivales de la campaña: nombre, elemento principal, rareza máxima y nivel de IA.
  var RIVALES = [
    { n: 'Pescador del Muelle', e: 'A', r: 'C', ia: 1 }, { n: 'Capitán del Puerto', e: 'A', r: 'U', ia: 2 }, { n: 'Ingeniero Chiflado', e: 'R', r: 'C', ia: 3 },
    { n: 'Minero Testarudo', e: 'T', r: 'C', ia: 4 }, { n: 'Cazador de Sombras', e: 'E', r: 'U', ia: 5 }, { n: 'Señora de la Lava', e: 'F', r: 'R', ia: 6 },
    { n: 'Brujo del Nether', e: 'F', r: 'E', ia: 7 }, { n: 'Capataz de la Mina', e: 'T', r: 'E', ia: 8 }, { n: 'Heraldo del Fin', e: 'E', r: 'L', ia: 9 },
    { n: 'Antrax, Rey del Servidor', e: 'F', r: 'L', ia: 10 }
  ];
  function mazoRival(nivel, ver) {   // con las reglas 1, los rivales llevan el mismo mazo que antes de la 0.34
    var rv = RIVALES[nivel - 1], S = { rs: nivel * 7919 + 13 }, max = RARA_MAX[rv.r], pool = [], todas = Object.keys(MAPA);
    for (var i = 0; i < todas.length; i++) { var c = MAPA[todas[i]]; if (!(ver >= 2) && c.t !== 'c' && c.t !== 'h') continue; if (RARA_MAX[c.r] > max) continue; if (c.e === rv.e || c.e === 'N') pool.push(c); }
    pool.sort(function (a, b) { return a.i < b.i ? -1 : 1; });
    barajar(S, pool);
    pool.sort(function (a, b) { return (RARA_MAX[b.r] >= max - 1 ? 1 : 0) - (RARA_MAX[a.r] >= max - 1 ? 1 : 0); });   // prefiere lo más fuerte permitido
    var mazo = [], cnt = {}, p = 0, guardia = 0;
    while (mazo.length < 20 && guardia++ < 400) { var cc = pool[p % pool.length]; p++; var mx = cc.r === 'L' ? 1 : 2; if ((cnt[cc.i] || 0) >= mx) continue; if (cc.t !== 'c' && cc.t !== 'h' && mazo.filter(function (x) { return 'etx'.indexOf(MAPA[x].t) >= 0; }).length >= 4) continue; if (cc.c >= 6 && mazo.filter(function (x) { return MAPA[x].c >= 6; }).length >= 3) continue; cnt[cc.i] = (cnt[cc.i] || 0) + 1; mazo.push(cc.i); }
    var t = 0; while (mazo.length < 20) { mazo.push(pool[t++ % pool.length].i); }
    return mazo;
  }
  return { usar: usar, carta: carta, nuevo: nuevo, aplicar: aplicar, acciones: acciones, ia: ia, turnoIA: turnoIA, simular: simular, jugarContraIA: jugarContraIA, iaRival: iaRival, rngDe: rngDe, validarMazo: validarMazo, mazoRival: mazoRival, RIVALES: RIVALES, valorC: valorC, previsto: previsto, elementoDe: elementoDe, COSTE_PODER: COSTE_PODER, MAX_TRAMPAS: MAX_TRAMPAS, REGLAS: 2, MAX_CAMPO: MAX_CAMPO, VIDA_BASE: VIDA_BASE, VENTAJA: VENTAJA };
})();
if (typeof module !== 'undefined') module.exports = MotorCartas;
