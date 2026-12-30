// Caldero de Antrax, reglas y física (sin pantalla: se puede probar en Node).
// Caen cosas redondas; dos iguales que se tocan se juntan en la siguiente. Se pierde si algo se queda encima de la línea.
(function (raiz) {
  'use strict';
  var RADIO = [10, 14, 19, 23, 29, 35, 42, 50, 59, 69, 80];           // para un caldero de 272 de ancho por 340 de alto
  var ULT = RADIO.length - 1, SUB = 6, G = 1500, MU = .35, LIMITE = 2, ESPERA = .5;
  var PUNTOS = RADIO.map(function (_, i) { return (i + 1) * (i + 2) / 2; });   // 1, 3, 6, 10… 66

  function crear(o) {
    var azar = o.azar || Math.random, X0 = o.x0, X1 = o.x1, Y1 = o.suelo, LIN = o.linea, K = Math.max(1, Math.min(1.16, Math.sqrt((Y1 - LIN) / 340)));
    var R = RADIO.map(function (r) { return r * K; });
    var J = { P: [], puntos: 0, x: (X0 + X1) / 2, toca: 0, sigue: 0, espera: 0, arriba: 0, fin: false, t: 0, mayor: 0, juntas: 0, cadena: 0, tc: 0, R: R, ev: [] };
    function nueva() { return Math.floor(azar() * 5); }
    function pieza(n, x, y) { var r = R[n], m = r * r; return { n: n, x: x, y: y, px: x, py: y, vx: 0, vy: 0, a: 0, pa: 0, va: 0, r: r, rf: r, m: m, w: 1 / m, t: 0, tocado: false, ya: false }; }
    J.toca = nueva(); J.sigue = nueva();
    J.dentro = function (x, n) { var r = R[n]; return Math.max(X0 + r, Math.min(X1 - r, x)); };
    J.apuntar = function (x) { J.x = J.dentro(x, J.toca); };
    J.soltar = function () {
      if (J.fin || J.espera > 0) return false;
      var p = pieza(J.toca, J.dentro(J.x, J.toca) + (azar() - .5) * .4, LIN - R[J.toca] - 12); p.vy = 60; J.P.push(p);
      J.toca = J.sigue; J.sigue = nueva(); J.espera = ESPERA; J.apuntar(J.x); J.ev.push({ e: 'cae', n: p.n }); return true;
    };
    // Rozamiento en el punto de contacto: corrige el deslizamiento repartiéndolo entre mover y girar.
    function roce(a, b, nx, ny, pen) {
      var tx = -ny, ty = nx, wa = a.w, wb = b ? b.w : 0;
      var d = (a.x - a.px) * tx + (a.y - a.py) * ty + (a.a - a.pa) * a.r; if (b) d -= (b.x - b.px) * tx + (b.y - b.py) * ty - (b.a - b.pa) * b.r;
      var c = Math.max(-MU * pen, Math.min(MU * pen, d / (3 * (wa + wb)) * (wa + wb)));
      var s = c / (wa + wb); a.x -= tx * s * wa; a.y -= ty * s * wa; a.a -= 2 * s * wa / a.r;
      if (b) { b.x += tx * s * wb; b.y += ty * s * wb; b.a -= 2 * s * wb / b.r; }
    }
    function pared(p, nx, ny, pen) { p.x -= nx * pen; p.y -= ny * pen; roce(p, null, nx, ny, pen); }
    function juntar(a, b) {
      a.ya = b.ya = true; J.juntas++; J.cadena = J.tc > 0 ? J.cadena + 1 : 1; J.tc = .9;
      var x = (a.x * a.m + b.x * b.m) / (a.m + b.m), y = (a.y * a.m + b.y * b.m) / (a.m + b.m), n = a.n, pts = PUNTOS[n] * (n === ULT ? 2 : 1); J.puntos += pts;
      if (n < ULT) { var q = pieza(n + 1, J.dentro(x, n + 1), Math.min(y, Y1 - 4)); q.r = a.r; q.vx = (a.vx + b.vx) / 2; q.vy = (a.vy + b.vy) / 2; q.tocado = true; q.t = 0; J.P.push(q); if (n + 1 > J.mayor) J.mayor = n + 1; }
      J.ev.push({ e: 'junta', n: n, x: x, y: y, pts: pts, cadena: J.cadena });
    }
    J.paso = function (dt) {
      if (J.fin) return; J.t += dt; J.espera = Math.max(0, J.espera - dt); J.tc = Math.max(0, J.tc - dt);
      var P = J.P, h = dt / SUB, i, k, p, q, it, s;
      for (i = 0; i < P.length; i++) { p = P[i]; p.t += dt; if (p.r < p.rf) p.r = Math.min(p.rf, p.r + p.rf * dt * 3.2); if (p.n > J.mayor) J.mayor = p.n; }
      for (s = 0; s < SUB; s++) {
        for (i = 0; i < P.length; i++) { p = P[i]; p.vy += G * h; p.px = p.x; p.py = p.y; p.pa = p.a; p.x += p.vx * h; p.y += p.vy * h; p.a += p.va * h; }
        for (it = 0; it < 3; it++) {
          for (i = 0; i < P.length; i++) {
            p = P[i]; if (p.ya) continue;
            for (k = i + 1; k < P.length; k++) {
              q = P[k]; if (q.ya || p.ya) continue; var dx = q.x - p.x, dy = q.y - p.y, rr = p.r + q.r, d2 = dx * dx + dy * dy; if (d2 >= rr * rr) continue;
              if (p.n === q.n) { p.tocado = q.tocado = true; juntar(p, q); continue; }
              var d = Math.sqrt(d2) || .001, nx = dx / d, ny = dy / d, pen = rr - d, w = p.w + q.w;
              p.x -= nx * pen * p.w / w; p.y -= ny * pen * p.w / w; q.x += nx * pen * q.w / w; q.y += ny * pen * q.w / w; roce(p, q, nx, ny, pen);
              if (!p.tocado || !q.tocado) { J.ev.push({ e: 'golpe', n: Math.min(p.n, q.n) }); p.tocado = q.tocado = true; }
            }
            if (p.y + p.r > Y1) { pared(p, 0, 1, p.y + p.r - Y1); if (!p.tocado) { p.tocado = true; J.ev.push({ e: 'golpe', n: p.n }); } }
            if (p.x - p.r < X0) pared(p, -1, 0, X0 - p.x + p.r); if (p.x + p.r > X1) pared(p, 1, 0, p.x + p.r - X1);
          }
        }
        for (i = 0; i < P.length; i++) {
          p = P[i]; p.vx = (p.x - p.px) / h * .999; p.vy = (p.y - p.py) / h; p.va = (p.a - p.pa) / h * .985;
          var v = Math.hypot(p.vx, p.vy), tope = p.tocado ? 520 : 900; if (v > tope) { p.vx *= tope / v; p.vy *= tope / v; } if (p.va > 14) p.va = 14; else if (p.va < -14) p.va = -14;
        }
        if (P.some(function (x) { return x.ya; })) P = J.P = J.P.filter(function (x) { return !x.ya; });
      }
      var alto = false; for (i = 0; i < P.length; i++) { p = P[i]; if (p.tocado && p.t > .8 && p.y - p.rf < LIN) { alto = true; break; } }
      J.arriba = alto ? J.arriba + dt : Math.max(0, J.arriba - dt * 3);
      if (J.arriba > LIMITE) { J.fin = true; J.ev.push({ e: 'fin' }); }
    };
    J.sacar = function () { var e = J.ev; J.ev = []; return e; };
    J.copia = function () { return { v: 1, puntos: J.puntos, toca: J.toca, sigue: J.sigue, mayor: J.mayor, juntas: J.juntas, P: J.P.map(function (p) { return [p.n, +((p.x - X0) / (X1 - X0)).toFixed(4), +((Y1 - p.y) / (X1 - X0)).toFixed(4), +p.a.toFixed(2)]; }) }; };
    J.volver = function (c) { J.puntos = c.puntos; J.toca = c.toca; J.sigue = c.sigue; J.mayor = c.mayor; J.juntas = c.juntas; J.P = c.P.filter(function (d) { return d[0] >= 0 && d[0] <= ULT && isFinite(d[1] + d[2] + d[3]) && d[1] !== null && d[2] !== null; }).map(function (d) { var p = pieza(d[0], X0 + d[1] * (X1 - X0), Y1 - d[2] * (X1 - X0)); p.a = p.pa = d[3]; p.tocado = true; return p; }); J.apuntar(J.x); };
    return J;
  }
  var M = { crear: crear, RADIO: RADIO, PUNTOS: PUNTOS, LIMITE: LIMITE, ESPERA: ESPERA };
  if (typeof module === 'object' && module.exports) module.exports = M; else raiz.MotorCaldero = M;
})(typeof window === 'object' ? window : this);
