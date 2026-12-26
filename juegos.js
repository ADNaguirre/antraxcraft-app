// Minijuegos de AntraxCraft. Los récords se guardan solo en el celular.
(() => {
  'use strict';
  const { el, icono } = AX;
  let activo = null;      // { id, instancia }
  let ui = null;          // referencias del marco del juego

  // ---------- Mina de Antrax: 29 bloques de dureza creciente, mejoras y recompensas ----------
  // La economía (vida, valor y nivel de pico de cada bloque) está en minadatos.js y se calibró
  // con una simulación: llegar a la obsidiana lleva unas 8 horas de juego o más.
  function juegoMina(cuerpo, marco) {
    const D = window.MinaDatos, B = D.bloques, N = B.length;
    const base = { oro: 0, total: 0, nPico: 0, nAyud: 0, nCarr: 0, nTala: 0, nMaq: 0, nSuerte: 0, mena: 0, dano: 0, rotas: 0, toques: 0, rot: {}, cofreN: 0, fijo: false, compra: 1, t: Date.now() };
    const est = Object.assign({}, base, AX.leer('mina2', {}));
    if (!est.rot || typeof est.rot !== 'object') est.rot = {};
    const toque = () => D.toque(est.nPico);
    const auto = () => est.nAyud * D.mejoras.nAyud.aporte + est.nCarr * D.mejoras.nCarr.aporte + est.nTala * D.mejoras.nTala.aporte + est.nMaq * D.mejoras.nMaq.aporte;
    const mult = () => 1 + est.nSuerte * D.mejoras.nSuerte.por;
    const mejorDisp = () => { let m = 0; B.forEach((o, i) => { if (est.nPico >= o.req) m = i; }); return m; };
    const descubiertos = () => Object.keys(est.rot).filter((k) => est.rot[k] > 0).length;
    if (!B[est.mena] || est.mena > mejorDisp()) est.mena = mejorDisp();
    const fmt = (n) => AX.formato(n);
    const decimales = (n) => (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.?0+$/, '');

    const MEJORAS = [
      { clave: 'nPico', nombre: 'Pico reforzado', desc: () => { const s = B.find((o) => o.req > est.nPico); return `${fmt(toque())} de daño por toque` + (s ? `. ${s.nombre} desde el nivel ${s.req}` : ''); } },
      { clave: 'nAyud', nombre: 'Minero ayudante', desc: () => `+${D.mejoras.nAyud.aporte} de daño por segundo` },
      { clave: 'nCarr', nombre: 'Carreta de mina', desc: () => `+${D.mejoras.nCarr.aporte} de daño por segundo` },
      { clave: 'nTala', nombre: 'Taladro', desc: () => `+${D.mejoras.nTala.aporte} de daño por segundo` },
      { clave: 'nMaq', nombre: 'Excavadora', desc: () => `+${fmt(D.mejoras.nMaq.aporte)} de daño por segundo` },
      { clave: 'nSuerte', nombre: 'Veta de suerte', desc: () => `+8% de minerales por nivel (ahora +${Math.round((mult() - 1) * 100)}%)` }
    ];
    const costoUno = (clave, n) => D.costo(D.mejoras[clave].base, D.mejoras[clave].f, n);
    // Cuántos niveles compra y a qué precio según el modo (x1, x10 o máximo).
    function plan(clave) {
      const n0 = est[clave];
      const quiere = est.compra === 'max' ? 1000 : est.compra;
      let k = 0, total = 0;
      while (k < quiere) {
        const c = costoUno(clave, n0 + k);
        if (est.compra === 'max' ? total + c > est.oro : false) break;
        total += c; k++;
      }
      if (k === 0) { k = 1; total = costoUno(clave, n0); }
      return { k, total };
    }

    // Ausencia: los mineros solo trabajan con la app abierta. Fuera de ella reúnen
    // la mitad de lo normal y como máximo durante 15 minutos.
    const MAX_AUSENCIA = 900;
    function ausencia() {
      const seg = Math.min(MAX_AUSENCIA, Math.max(0, (Date.now() - est.t) / 1000));
      const ganado = Math.floor(seg * auto() * B[est.mena].x * mult() * 0.5);
      if (ganado > 0) { est.oro += ganado; est.total += ganado; if (seg >= 20) AX.toast(`Tus mineros reunieron ${fmt(ganado)} minerales`); }
      est.t = Date.now();
    }
    ausencia();

    const panel = el('div', 'mina');
    const cuenta = el('p', 'mina-cuenta'); const tasa = el('p', 'mina-tasa');
    const nombreMena = el('p', 'mina-mena'); const sig = el('p', 'mina-sig');
    const zona = el('div', 'mina-zona');
    const roca = el('button', 'mina-roca'); roca.type = 'button'; roca.setAttribute('aria-label', 'Picar el bloque');
    const dibujo = el('span', 'mina-dibujo');
    const NS = 'http://www.w3.org/2000/svg';
    const grietas = document.createElementNS(NS, 'svg');
    grietas.setAttribute('viewBox', '0 0 12 12'); grietas.setAttribute('class', 'mina-grietas'); grietas.setAttribute('aria-hidden', 'true');
    for (const [k, pts] of [[1, '5,1 6,4 4,6 6,8'], [2, '9,3 7,5 8,8 6,10'], [3, '2,4 4,5 3,8 5,10 8,11']]) {
      const g = document.createElementNS(NS, 'polyline');
      g.setAttribute('points', pts); g.setAttribute('data-g', k); g.setAttribute('fill', 'none'); g.setAttribute('stroke-linejoin', 'bevel');
      grietas.append(g);
    }
    roca.append(dibujo, grietas);
    const barra = el('div', 'mina-barra'); const relleno = el('span'); barra.append(relleno);
    barra.setAttribute('role', 'progressbar');
    zona.append(roca);
    const chips = el('div', 'mina-chips');
    const compraFila = el('div', 'mina-compra');
    compraFila.append(el('span', null, 'Comprar'));
    const modos = [[1, 'x1'], [10, 'x10'], ['max', 'Máx']].map(([v, t]) => {
      const b = el('button', 'modo', t); b.type = 'button';
      b.addEventListener('click', () => { est.compra = v; pintar(); guardar(); });
      compraFila.append(b); return { b, v };
    });
    const lista = el('div', 'mina-mejoras');
    const botones = MEJORAS.map((m) => {
      const b = el('button', 'mejora'); b.type = 'button';
      const t = el('span', 'mejora-txt'); const n = el('strong'); const d = el('span', 'mejora-desc'); t.append(n, d);
      const c = el('span', 'mejora-costo'); b.append(t, c);
      b.addEventListener('click', () => {
        const { k, total } = plan(m.clave);
        if (est.oro < total) { AX.toast('Te faltan minerales'); return; }
        const antes = mejorDisp();
        est.oro -= total; est[m.clave] += k; AX.vibrar(15);
        const ahora = mejorDisp();
        if (ahora > antes) {
          AX.toast(`Con este pico ya puedes picar ${B[ahora].nombre}`);
          if (est.mena === antes && !est.fijo) { est.mena = ahora; est.dano = 0; dibujar(); }
        }
        pintar(); guardar();
      });
      lista.append(b);
      return { b, n, d, c, m };
    });
    panel.append(cuenta, tasa, nombreMena, zona, barra, sig, chips, compraFila, lista);
    cuerpo.append(panel);

    function dibujar() { dibujo.replaceChildren(AX.bloque(B[est.mena], est.mena)); }
    function pintarChips() {
      chips.replaceChildren();
      const disp = mejorDisp();
      B.forEach((o, i) => {
        const ok = est.nPico >= o.req, visto = (est.rot[i] || 0) > 0;
        const proximo = !ok && B.findIndex((q) => est.nPico < q.req) === i;
        const c = el('button', 'mena-chip' + (i === est.mena ? ' activa' : '') + (ok ? '' : ' bloqueada')); c.type = 'button';
        const ic = el('span', 'chip-ic'); ic.append(AX.bloque(o, i));
        if (!ok) ic.classList.add('sombra');
        c.append(ic, el('span', null, ok ? o.nombre : proximo ? `${o.nombre}, pico ${o.req}` : '???'));
        c.disabled = !ok;
        c.setAttribute('aria-label', ok ? o.nombre : proximo ? `${o.nombre}, bloqueado, necesita pico nivel ${o.req}` : 'Bloque bloqueado');
        c.addEventListener('click', () => { if (i === est.mena) return; est.mena = i; est.fijo = i < mejorDisp(); est.dano = 0; dibujar(); pintar(); guardar(); });
        chips.append(c);
      });
      const act = chips.querySelector('.activa');
      if (act) chips.scrollLeft = act.offsetLeft - chips.clientWidth / 2 + act.clientWidth / 2;
    }
    let chipsClave = '';
    function pintar() {
      const o = B[est.mena];
      cuenta.textContent = `${fmt(est.oro)} minerales`;
      tasa.textContent = `${fmt(toque())} por toque, ${fmt(auto())} por segundo, cada punto vale ${decimales(o.x * mult())}`;
      nombreMena.textContent = o.nombre;
      const pct = Math.min(100, (est.dano / o.hp) * 100);
      relleno.style.width = pct + '%'; barra.setAttribute('aria-valuenow', Math.round(pct));
      roca.dataset.grieta = pct >= 75 ? 3 : pct >= 50 ? 2 : pct >= 25 ? 1 : 0;
      const s = B[est.mena + 1];
      const prox = B.find((q) => est.nPico < q.req);
      sig.textContent = est.fijo ? 'Bloque fijado. Elige el mejor para seguir avanzando'
        : !s ? 'Es el bloque más duro de la mina'
        : est.nPico >= s.req ? `Sigue: ${s.nombre}`
        : `${prox.nombre} necesita pico nivel ${prox.req} (te faltan ${prox.req - est.nPico})`;
      const clave = est.mena + ':' + mejorDisp() + ':' + descubiertos();
      if (clave !== chipsClave) { chipsClave = clave; pintarChips(); }
      for (const x of modos) x.b.classList.toggle('activo', x.v === est.compra);
      for (const x of botones) {
        const { k, total } = plan(x.m.clave);
        x.n.textContent = `${x.m.nombre} (nivel ${est[x.m.clave]})`;
        x.d.textContent = x.m.desc();
        x.c.textContent = (k > 1 ? `${k} por ` : '') + fmt(total);
        x.b.classList.toggle('no-alcanza', est.oro < total);
      }
      marco.info(`Bloques: ${descubiertos()} de ${N}`);
    }
    function guardar() { est.t = Date.now(); AX.guardar('mina2', est); if (window.Trofeos) Trofeos.revisar(); }

    function flotante(x, y, txt, clase) {
      const f = el('span', 'flota' + (clase ? ' ' + clase : ''), txt);
      const r = zona.getBoundingClientRect();
      f.style.left = (x == null ? r.width / 2 : x - r.left) + 'px'; f.style.top = (y == null ? r.height / 3 : y - r.top) + 'px';
      zona.append(f);
      f.animate([{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-70px)', opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => f.remove();
    }
    // Junta los bonos de varios bloques rotos seguidos en un solo aviso para no llenar la pantalla.
    let bonoPend = 0, rotosPend = 0, avisoT = 0, ultAnim = 0;
    function avisarBono(b) {
      bonoPend += b; rotosPend++;
      if (avisoT) return;
      avisoT = setTimeout(() => { avisoT = 0; flotante(null, null, (rotosPend > 1 ? `${rotosPend} bloques rotos` : 'Bloque roto') + ` +${fmt(bonoPend)}`, 'bono'); bonoPend = 0; rotosPend = 0; }, 350);
    }

    function romper(ev) {
      const i = est.mena, o = B[i], m = mult();
      est.dano = 0; est.rotas++;
      const primera = !(est.rot[i] > 0);
      est.rot[i] = (est.rot[i] || 0) + 1;
      let bono = Math.floor(o.hp * o.x * m * D.bono);
      est.oro += bono; est.total += bono;
      avisarBono(bono);
      if (primera) {
        const extra = Math.floor(o.hp * o.x * m);
        est.oro += extra; est.total += extra;
        AX.toast(`Nuevo bloque descubierto: ${o.nombre} (+${fmt(extra)})`); AX.confeti();
      }
      est.cofreN++;
      if (est.cofreN >= D.cadaCofre) {
        est.cofreN = 0;
        const premio = Math.floor((toque() * 3 + auto()) * o.x * m * (20 + Math.random() * 40));
        est.oro += premio; est.total += premio;
        AX.toast(`Cofre sorpresa: +${fmt(premio)} minerales`); AX.vibrar([20, 30, 20]);
      }
      const ahora = performance.now();
      if (ahora - ultAnim > 350) { ultAnim = ahora; roca.classList.remove('rompe'); void roca.offsetWidth; roca.classList.add('rompe'); AX.vibrar(12); }
      // Sin fijar un bloque, al romperlo pasas al siguiente que tu pico permita.
      if (!est.fijo && est.mena < mejorDisp()) { est.mena++; setTimeout(dibujar, 180); }
    }
    // Suma daño; si el bloque se rompe, da recompensas y pasa al siguiente. Devuelve los minerales ganados.
    function picar(g) {
      let resto = g, guardia = 0, ganancia = 0;
      while (resto > 0 && guardia++ < 25) {
        const o = B[est.mena], util = Math.min(resto, o.hp - est.dano);
        est.dano += util; resto -= util;
        const gan = util * o.x * mult(); est.oro += gan; est.total += gan; ganancia += gan;
        if (est.dano >= o.hp - 1e-9) romper(); else break;
      }
      return ganancia;
    }
    roca.addEventListener('pointerdown', (e) => {
      est.toques = (est.toques || 0) + 1;
      const gan = picar(toque());
      AX.vibrar(8);
      roca.classList.remove('golpe'); void roca.offsetWidth; roca.classList.add('golpe');
      flotante(e.clientX || roca.getBoundingClientRect().left + 60, e.clientY || roca.getBoundingClientRect().top + 40, `+${fmt(gan)}`);
      pintar();
    });
    // Con teclado también se puede picar.
    roca.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); roca.dispatchEvent(new PointerEvent('pointerdown')); } });

    // Los mineros también dañan el bloque y cobran su valor.
    // Con la app en segundo plano o la pantalla apagada no se acumula nada.
    const reloj = setInterval(() => { if (document.hidden) return; const g = auto() / 10; if (g) { picar(g); pintar(); } }, 100);
    const auto2 = setInterval(() => { if (!document.hidden) guardar(); }, 3000);
    const visibilidad = () => {
      if (document.hidden) { guardar(); }
      else { ausencia(); pintar(); guardar(); }
    };
    document.addEventListener('visibilitychange', visibilidad);
    dibujar(); pintar(); guardar();
    return { destruir() { clearInterval(reloj); clearInterval(auto2); clearTimeout(avisoT); document.removeEventListener('visibilitychange', visibilidad); guardar(); }, _estado: () => est, _datos: D };
  }

  // ---------- Memoria de runas: encuentra las parejas ----------
  function juegoMemoria(cuerpo, marco) {
    const PAREJAS = 8;
    const panel = el('div', 'memoria');
    const tablero = el('div', 'memoria-tablero');
    panel.append(tablero);
    cuerpo.append(panel);

    let abiertas = [], bloqueo = false, movs = 0, aciertos = 0, t0 = 0, reloj = 0, segs = 0;
    const mazo = [];
    for (let i = 0; i < PAREJAS; i++) mazo.push(i, i);
    const r = AX.rng((Date.now() & 0x7fffffff) | 1);
    for (let i = mazo.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [mazo[i], mazo[j]] = [mazo[j], mazo[i]]; }

    for (const runa of mazo) {
      const c = el('button', 'carta'); c.type = 'button'; c.dataset.runa = runa; c.setAttribute('aria-label', 'Carta oculta');
      const dorso = el('span', 'cara dorso'); const frente = el('span', 'cara frente');
      frente.append(AX.runa(runa * 7919 + 13, `hsl(${(runa * 47 + 20) % 360} 85% 66%)`));
      c.append(dorso, frente);
      c.addEventListener('click', () => voltear(c));
      tablero.append(c);
    }
    function info() { marco.info(`${movs} movimientos, ${segs} s`); }
    info();
    function voltear(c) {
      if (bloqueo || c.classList.contains('abierta') || c.classList.contains('hecha')) return;
      if (!t0) { t0 = Date.now(); reloj = setInterval(() => { segs = Math.floor((Date.now() - t0) / 1000); info(); }, 500); }
      AX.vibrar(8);
      c.classList.add('abierta'); abiertas.push(c);
      if (abiertas.length < 2) return;
      movs++; info(); bloqueo = true;
      const [a, b] = abiertas;
      if (a.dataset.runa === b.dataset.runa) {
        setTimeout(() => {
          a.classList.add('hecha'); b.classList.add('hecha'); abiertas = []; bloqueo = false; aciertos++;
          AX.vibrar(20);
          if (aciertos === PAREJAS) ganar();
        }, 350);
      } else {
        setTimeout(() => { a.classList.remove('abierta'); b.classList.remove('abierta'); abiertas = []; bloqueo = false; }, 800);
      }
    }
    function ganar() {
      clearInterval(reloj); segs = Math.floor((Date.now() - t0) / 1000); info();
      const mejor = AX.leer('mejor.memoria', 0);
      const record = !mejor || movs < mejor;
      if (record) AX.guardar('mejor.memoria', movs);
      AX.sumar('victoriasMemoria'); if (window.Trofeos) Trofeos.revisar();
      const r = tablero.getBoundingClientRect(); if (record) AX.confeti(r.left + r.width / 2, r.top + 60);
      marco.fin({
        titulo: record ? 'Nuevo récord' : 'Lo lograste',
        texto: `${movs} movimientos en ${segs} segundos.${record ? '' : ` Tu récord es ${mejor}.`}`,
        otra: () => { marco.reiniciar(); }
      });
    }
    return { destruir() { clearInterval(reloj); }, _estado: () => ({ movs, aciertos }) };
  }

  // ---------- Atrapagemas: atrapa gemas y esquiva rocas ----------
  function juegoAtrapa(cuerpo, marco) {
    const LW = 300, LH = 440;
    const cv = el('canvas', 'atrapa-cv'); cv.width = LW * 2; cv.height = LH * 2;
    const g = cv.getContext('2d'); g.scale(2, 2);
    cuerpo.append(el('div', 'atrapa')); cuerpo.firstChild.append(cv);
    const velo = el('div', 'atrapa-velo'); cuerpo.firstChild.append(velo);

    const rr = AX.rng(Date.now() | 1);
    const est = { x: LW / 2, objetivo: LW / 2, puntos: 0, vidas: 3, items: [], chispas: [], t: 0, spawn: 0.6, jugando: false, sacudida: 0 };
    const estrellas = Array.from({ length: 40 }, () => ({ x: rr() * LW, y: rr() * LH, v: 6 + rr() * 16 }));
    let ultimo = 0, raf = 0, vivo = true;

    function mensaje(titulo, texto, boton, alPulsar) {
      velo.replaceChildren();
      const t = el('h3', '', titulo); const p = el('p', '', texto);
      const b = el('button', 'btn-madera chico', boton); b.type = 'button';
      b.addEventListener('click', alPulsar);
      velo.append(t, p, b); velo.hidden = false;
    }
    function empezar() {
      est.puntos = 0; est.vidas = 3; est.items = []; est.chispas = []; est.t = 0; est.spawn = 0.6; est.jugando = true;
      velo.hidden = true; marco.info('0 puntos');
    }
    function nuevoItem() {
      const pRoca = Math.min(0.42, 0.26 + est.t * 0.002), q = rr();
      const tipo = q < pRoca ? 'roca' : q < pRoca + 0.08 ? 'rara' : 'gema';
      est.items.push({ tipo, x: 18 + rr() * (LW - 36), y: -14, vy: (110 + est.t * 3.2) * (0.85 + rr() * 0.4), r: tipo === 'rara' ? 12 : 10, giro: rr() * 6 });
    }
    function chispas(x, y, color) {
      for (let i = 0; i < 9; i++) est.chispas.push({ x, y, vx: (rr() - 0.5) * 140, vy: -rr() * 120, v: 0.5, color });
    }
    function paso(dt) {
      for (const e of estrellas) { e.y += e.v * dt; if (e.y > LH) { e.y = 0; e.x = rr() * LW; } }
      for (const c of est.chispas) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 300 * dt; c.v -= dt; }
      est.chispas = est.chispas.filter((c) => c.v > 0);
      est.sacudida = Math.max(0, est.sacudida - dt);
      if (!est.jugando) return;
      est.t += dt;
      est.x += (est.objetivo - est.x) * Math.min(1, dt * 16);
      est.spawn -= dt;
      if (est.spawn <= 0) { nuevoItem(); est.spawn = Math.max(0.26, 0.85 - est.t * 0.011) * (0.75 + rr() * 0.5); }
      const cy = LH - 48;
      for (const it of est.items) {
        it.y += it.vy * dt; it.giro += dt * 3;
        if (!it.hecho && it.y + it.r >= cy && it.y - it.r <= cy + 22 && Math.abs(it.x - est.x) < 30 + it.r * 0.4) {
          it.hecho = true;
          if (it.tipo === 'roca') { est.vidas--; est.sacudida = 0.25; AX.vibrar(40); chispas(it.x, cy, '#8a8fa6'); }
          else { est.puntos += it.tipo === 'rara' ? 5 : 1; AX.vibrar(10); chispas(it.x, cy, it.tipo === 'rara' ? '#ffd38a' : '#46d6e0'); }
          marco.info(`${est.puntos} puntos`);
        }
      }
      est.items = est.items.filter((it) => !it.hecho && it.y < LH + 20);
      if (est.vidas <= 0) terminar();
    }
    function terminar() {
      est.jugando = false;
      const mejor = AX.leer('mejor.atrapa', 0), record = est.puntos > mejor;
      if (record) { AX.guardar('mejor.atrapa', est.puntos); if (window.Trofeos) setTimeout(() => Trofeos.revisar(), 0); const r = cv.getBoundingClientRect(); AX.confeti(r.left + r.width / 2, r.top + 80); }
      mensaje(record ? 'Nuevo récord' : 'Se acabó',
        `${est.puntos} puntos.${record ? '' : ` Tu récord es ${mejor}.`}`, 'Jugar de nuevo', empezar);
    }
    function dibujar() {
      const sx = est.sacudida > 0 ? (rr() - 0.5) * 8 : 0;
      g.save(); g.translate(sx, 0);
      const f = g.createLinearGradient(0, 0, 0, LH); f.addColorStop(0, '#0e0a1c'); f.addColorStop(1, '#2a1a2e');
      g.fillStyle = f; g.fillRect(-10, 0, LW + 20, LH);
      g.fillStyle = 'rgba(255,255,255,.5)'; for (const e of estrellas) g.fillRect(e.x, e.y, 1.5, 1.5);
      for (const it of est.items) {
        g.save(); g.translate(it.x, it.y);
        if (it.tipo === 'roca') {
          g.fillStyle = '#7b8099'; g.fillRect(-9, -8, 18, 16); g.fillStyle = '#5b6078'; g.fillRect(-9, 2, 18, 6); g.fillStyle = '#a2a8c0'; g.fillRect(-9, -8, 7, 5);
        } else {
          g.rotate(Math.sin(it.giro) * 0.25);
          g.fillStyle = it.tipo === 'rara' ? '#ffc861' : '#46d6e0';
          g.beginPath(); g.moveTo(0, -it.r); g.lineTo(it.r * 0.8, 0); g.lineTo(0, it.r); g.lineTo(-it.r * 0.8, 0); g.closePath(); g.fill();
          g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(-2, -it.r * 0.55, 3, it.r * 0.5);
        }
        g.restore();
      }
      // Carreta
      const cy = LH - 48;
      g.fillStyle = '#5a3a22'; g.fillRect(est.x - 30, cy, 60, 22);
      g.fillStyle = '#7a5232'; g.fillRect(est.x - 30, cy, 60, 6);
      g.fillStyle = '#3a2414'; g.fillRect(est.x - 30, cy + 14, 60, 3);
      g.fillStyle = '#1c1c24'; g.fillRect(est.x - 22, cy + 22, 10, 8); g.fillRect(est.x + 12, cy + 22, 10, 8);
      for (const c of est.chispas) { g.globalAlpha = Math.max(0, c.v * 2); g.fillStyle = c.color; g.fillRect(c.x, c.y, 3, 3); }
      g.globalAlpha = 1;
      // Vidas
      for (let i = 0; i < 3; i++) { g.fillStyle = i < est.vidas ? '#ff6b5e' : 'rgba(255,255,255,.18)'; g.fillRect(10 + i * 18, 10, 12, 10); g.fillRect(12 + i * 18, 20, 8, 3); }
      g.restore();
    }
    function bucle(ahora) {
      if (!vivo) return;
      raf = requestAnimationFrame(bucle);
      const dt = Math.min(0.05, ultimo ? (ahora - ultimo) / 1000 : 0.016); ultimo = ahora;
      if (document.hidden) return;
      paso(dt); dibujar();
    }
    function mover(e) {
      const r = cv.getBoundingClientRect();
      est.objetivo = Math.max(30, Math.min(LW - 30, (e.clientX - r.left) * (LW / r.width)));
    }
    cv.addEventListener('pointerdown', (e) => { try { cv.setPointerCapture(e.pointerId); } catch { /* sin captura */ } mover(e); });
    cv.addEventListener('pointermove', mover);
    mensaje('Atrapagemas', 'Arrastra la carreta para atrapar gemas. Las rocas te quitan una vida.', 'Empezar', empezar);
    raf = requestAnimationFrame(bucle);
    return { destruir() { vivo = false; cancelAnimationFrame(raf); }, _estado: () => est, _paso: paso, _empezar: empezar };
  }

  // ---------- Marco común ----------
  const LISTA = [
    { id: 'mina', nombre: 'Mina de Antrax', desc: 'Rompe 29 bloques, de tierra a obsidiana, y mejora tu equipo. Es un juego largo.', crear: juegoMina, mejor: () => { const m = AX.leer('mina2', null); if (!m) return 'Sin jugar'; const d = Object.keys(m.rot || {}).filter((k) => m.rot[k] > 0).length; return `${d} de 29 bloques, ${AX.formato(m.total)} minerales`; }, icono: () => AX.roca(AX.hash('antrax-roca'), { h: 235, s: 14, l: 0, v: 'hsl(235 14% 78%)' }) },
    { id: 'memoria', nombre: 'Memoria de runas', desc: 'Encuentra las ocho parejas con la menor cantidad de movimientos.', crear: juegoMemoria, mejor: () => { const m = AX.leer('mejor.memoria', 0); return m ? `Récord: ${m} movimientos` : 'Sin récord'; }, icono: () => AX.runa(3 * 7919 + 13, '#a58bff') },
    { id: 'atrapa', nombre: 'Atrapagemas', desc: 'Atrapa gemas con la carreta y esquiva las rocas que caen.', crear: juegoAtrapa, mejor: () => { const m = AX.leer('mejor.atrapa', 0); return m ? `Récord: ${m} puntos` : 'Sin récord'; }, icono: () => AX.gema('#46d6e0') }
  ];

  function abrir(id) {
    const def = LISTA.find((j) => j.id === id);
    if (!def) return;
    cerrarInterno();
    const cont = document.getElementById('juego');
    cont.replaceChildren();
    cont.hidden = false; document.body.classList.add('en-juego');

    const cab = el('header', 'juego-cab');
    const volver = el('button', 'icono-btn'); volver.type = 'button'; volver.setAttribute('aria-label', 'Volver a juegos'); volver.append(icono('volver'));
    volver.addEventListener('click', () => history.back());
    const titulo = el('h2', 'juego-titulo', def.nombre);
    const info = el('span', 'juego-info');
    cab.append(volver, titulo, info);
    const cuerpo = el('div', 'juego-cuerpo');
    cont.append(cab, cuerpo);

    const marco = {
      info: (t) => { info.textContent = t; },
      reiniciar: () => { montar(); },
      fin: ({ titulo: t, texto, otra }) => {
        const v = el('div', 'fin');
        const caja = el('div', 'fin-caja');
        const b1 = el('button', 'btn-madera chico', 'Jugar otra vez'); b1.type = 'button'; b1.addEventListener('click', otra);
        const b2 = el('button', 'btn-vidrio', 'Salir'); b2.type = 'button'; b2.addEventListener('click', () => history.back());
        caja.append(el('h3', '', t), el('p', '', texto), b1, b2); v.append(caja); cuerpo.append(v);
      }
    };
    function montar() {
      if (activo && activo.instancia) activo.instancia.destruir();
      cuerpo.replaceChildren();
      activo = { id, instancia: def.crear(cuerpo, marco) };
    }
    montar();
    history.pushState({ juego: id }, '');
  }
  function cerrarInterno() {
    if (activo && activo.instancia) { try { activo.instancia.destruir(); } catch { /* ya cerrado */ } }
    activo = null;
    const cont = document.getElementById('juego');
    if (cont) { cont.hidden = true; cont.replaceChildren(); }
    document.body.classList.remove('en-juego');
  }
  window.addEventListener('popstate', () => { if (activo) { cerrarInterno(); window.dispatchEvent(new Event('juego-cerrado')); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && activo) history.back(); });

  window.Juegos = { lista: LISTA, abrir, activo: () => activo };
})();
