// Minijuegos de AntraxCraft. Los récords se guardan solo en el celular.
(() => {
  'use strict';
  const { el, icono } = AX;
  let activo = null;      // { id, instancia }
  let ui = null;          // referencias del marco del juego

  // ---------- Mina de Antrax: pica, rompe rocas cada vez mejores y mejora tu equipo ----------
  // Cada roca se rompe al acumular daño. Las mejores rinden más y piden un pico de cierto nivel.
  const MENAS = [
    { nombre: 'Piedra',    hp: 30,    x: 1,  req: 0,  pal: { h: 235, s: 14, l: 0,   v: 'hsl(235 14% 78%)' } },
    { nombre: 'Carbón',    hp: 120,   x: 2,  req: 2,  pal: { h: 220, s: 6,  l: -16, v: 'hsl(220 10% 8%)' } },
    { nombre: 'Cobre',     hp: 400,   x: 4,  req: 4,  pal: { h: 24,  s: 28, l: -2,  v: 'hsl(17 78% 55%)' } },
    { nombre: 'Hierro',    hp: 1400,  x: 8,  req: 7,  pal: { h: 210, s: 8,  l: 4,   v: 'hsl(28 50% 68%)' } },
    { nombre: 'Oro',       hp: 5000,  x: 16, req: 10, pal: { h: 42,  s: 22, l: -2,  v: 'hsl(46 96% 58%)' } },
    { nombre: 'Diamante',  hp: 18000, x: 32, req: 14, pal: { h: 195, s: 26, l: 2,   v: 'hsl(181 92% 64%)' } },
    { nombre: 'Obsidiana', hp: 65000, x: 64, req: 19, pal: { h: 268, s: 34, l: -20, v: 'hsl(278 88% 64%)' } }
  ];

  function juegoMina(cuerpo, marco) {
    const base = { oro: 0, total: 0, nPico: 0, nAyud: 0, nCarr: 0, mena: 0, dano: 0, rotas: 0, fijo: false, t: Date.now() };
    const est = Object.assign({}, base, AX.leer('mina', {}));
    const costo = (b, f, n) => Math.floor(b * Math.pow(f, n));
    const porToque = () => 1 + est.nPico;
    const porSeg = () => est.nAyud + est.nCarr * 8;
    const mejorDisp = () => MENAS.reduce((m, o, i) => (est.nPico >= o.req ? i : m), 0);
    if (est.mena > mejorDisp() || !MENAS[est.mena]) est.mena = mejorDisp();
    const MEJORAS = [
      { clave: 'nPico', nombre: 'Pico reforzado', desc: () => { const s = MENAS.find((o) => o.req > est.nPico); return `+1 por toque (ahora ${porToque()})` + (s ? `. ${s.nombre} desde el nivel ${s.req}` : ''); }, costo: () => costo(15, 1.55, est.nPico) },
      { clave: 'nAyud', nombre: 'Minero ayudante', desc: () => '+1 mineral por segundo', costo: () => costo(60, 1.6, est.nAyud) },
      { clave: 'nCarr', nombre: 'Carreta de mina', desc: () => '+8 minerales por segundo', costo: () => costo(450, 1.7, est.nCarr) }
    ];

    // Avisa de lo que reunieron los mineros mientras no estabas (máximo 2 horas).
    const seg = Math.min(7200, Math.max(0, (Date.now() - est.t) / 1000));
    const ganado = Math.floor(seg * porSeg() * MENAS[est.mena].x);
    if (ganado > 0) { est.oro += ganado; est.total += ganado; AX.toast(`Tus mineros reunieron ${AX.formato(ganado)} minerales`); }
    est.t = Date.now();

    const panel = el('div', 'mina');
    const cuenta = el('p', 'mina-cuenta'); const tasa = el('p', 'mina-tasa');
    const nombreMena = el('p', 'mina-mena'); const sig = el('p', 'mina-sig');
    const zona = el('div', 'mina-zona');
    const roca = el('button', 'mina-roca'); roca.type = 'button'; roca.setAttribute('aria-label', 'Picar la roca');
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
    const lista = el('div', 'mina-mejoras');
    const botones = MEJORAS.map((m) => {
      const b = el('button', 'mejora'); b.type = 'button';
      const t = el('span', 'mejora-txt'); const n = el('strong'); const d = el('span', 'mejora-desc'); t.append(n, d);
      const c = el('span', 'mejora-costo'); b.append(t, c);
      b.addEventListener('click', () => {
        const pr = m.costo();
        if (est.oro < pr) { AX.toast('Te faltan minerales'); return; }
        const antes = mejorDisp();
        est.oro -= pr; est[m.clave]++; AX.vibrar(15);
        const ahora = mejorDisp();
        if (ahora > antes) {
          AX.toast(`Con este pico ya puedes picar ${MENAS[ahora].nombre}`);
          if (est.mena === antes && !est.fijo) { est.mena = ahora; est.dano = 0; dibujar(); }
        }
        pintar(); guardar();
      });
      lista.append(b);
      return { b, n, d, c, m };
    });
    panel.append(cuenta, tasa, nombreMena, zona, barra, sig, chips, lista);
    cuerpo.append(panel);

    function dibujar() {
      const o = MENAS[est.mena];
      dibujo.replaceChildren(AX.roca(AX.hash('antrax-roca-' + o.nombre), o.pal));
    }
    function pintarChips() {
      chips.replaceChildren();
      MENAS.forEach((o, i) => {
        const ok = est.nPico >= o.req;
        const c = el('button', 'mena-chip' + (i === est.mena ? ' activa' : '') + (ok ? '' : ' bloqueada')); c.type = 'button';
        c.textContent = ok ? o.nombre : `${o.nombre}, pico ${o.req}`;
        c.disabled = !ok;
        c.style.setProperty('--vena', o.pal.v);
        c.addEventListener('click', () => { if (i === est.mena) return; est.mena = i; est.fijo = i < mejorDisp(); est.dano = 0; dibujar(); pintar(); guardar(); });
        chips.append(c);
      });
    }
    let chipsClave = '';
    function pintar() {
      const o = MENAS[est.mena];
      cuenta.textContent = `${AX.formato(est.oro)} minerales`;
      tasa.textContent = `${porToque()} por toque, ${porSeg()} por segundo` + (o.x > 1 ? `, cada uno vale ${o.x}` : '');
      nombreMena.textContent = o.nombre;
      const pct = Math.min(100, (est.dano / o.hp) * 100);
      relleno.style.width = pct + '%'; barra.setAttribute('aria-valuenow', Math.round(pct));
      roca.dataset.grieta = pct >= 75 ? 3 : pct >= 50 ? 2 : pct >= 25 ? 1 : 0;
      const s = MENAS[est.mena + 1];
      sig.textContent = est.fijo ? 'Roca fijada. Elige la mejor para seguir avanzando' : !s ? 'Es la roca más dura de la mina' : est.nPico >= s.req ? `Sigue: ${s.nombre}` : `${s.nombre} necesita pico nivel ${s.req}`;
      const clave = est.mena + ':' + mejorDisp();
      if (clave !== chipsClave) { chipsClave = clave; pintarChips(); }
      for (const x of botones) {
        const pr = x.m.costo();
        x.n.textContent = `${x.m.nombre} (nivel ${est[x.m.clave]})`;
        x.d.textContent = x.m.desc();
        x.c.textContent = AX.formato(pr);
        x.b.classList.toggle('no-alcanza', est.oro < pr);
      }
      marco.info(`Rocas rotas: ${AX.formato(est.rotas)}`);
    }
    function guardar() { est.t = Date.now(); AX.guardar('mina', est); }

    // Suma daño a la roca; si se rompe, da un bono y pasa a la siguiente.
    function picar(g) {
      const o = MENAS[est.mena], ganancia = g * o.x;
      est.oro += ganancia; est.total += ganancia; est.dano += g;
      if (est.dano < o.hp) return false;
      est.dano = 0; est.rotas++;
      const bono = Math.floor(o.hp * o.x * 0.25);
      est.oro += bono; est.total += bono;
      AX.vibrar([20, 30, 20]);
      roca.classList.remove('rompe'); void roca.offsetWidth; roca.classList.add('rompe');
      flotante(null, null, `Roca rota +${AX.formato(bono)}`);
      // Sin fijar una roca, al romperla pasas a la siguiente que tu pico permita.
      if (!est.fijo && est.mena < mejorDisp()) est.mena++;
      setTimeout(dibujar, 180);
      guardar();
      return true;
    }

    function flotante(x, y, txt) {
      const f = el('span', 'flota', txt);
      const r = zona.getBoundingClientRect();
      f.style.left = (x == null ? r.width / 2 : x - r.left) + 'px'; f.style.top = (y == null ? r.height / 3 : y - r.top) + 'px';
      zona.append(f);
      f.animate([{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-70px)', opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => f.remove();
    }
    roca.addEventListener('pointerdown', (e) => {
      const g = porToque(), o = MENAS[est.mena];
      AX.vibrar(8);
      roca.classList.remove('golpe'); void roca.offsetWidth; roca.classList.add('golpe');
      flotante(e.clientX || roca.getBoundingClientRect().left + 60, e.clientY || roca.getBoundingClientRect().top + 40, `+${AX.formato(g * o.x)}`);
      picar(g);
      pintar();
    });
    // Con teclado también se puede picar.
    roca.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); roca.dispatchEvent(new PointerEvent('pointerdown')); } });

    // Los mineros también dañan la roca y cobran su valor.
    const reloj = setInterval(() => { const g = porSeg() / 10; if (g) { picar(g); pintar(); } }, 100);
    const auto = setInterval(guardar, 3000);
    dibujar(); pintar(); guardar();
    return { destruir() { clearInterval(reloj); clearInterval(auto); guardar(); }, _estado: () => est, _menas: MENAS };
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
      if (record) { AX.guardar('mejor.atrapa', est.puntos); const r = cv.getBoundingClientRect(); AX.confeti(r.left + r.width / 2, r.top + 80); }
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
    { id: 'mina', nombre: 'Mina de Antrax', desc: 'Rompe rocas cada vez más duras, de piedra a obsidiana, y mejora tu pico.', crear: juegoMina, mejor: () => { const m = AX.leer('mina', null); return m ? `${AX.formato(m.total)} minerales` + (m.rotas ? `, ${m.rotas} rocas rotas` : '') : 'Sin jugar'; }, icono: () => AX.roca(AX.hash('antrax-roca')) },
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
