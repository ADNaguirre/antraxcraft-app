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
      if (ahora - ultAnim > 350) { ultAnim = ahora; if (window.FX) FX.desde(roca, { n: 26, fuerza: 380, tam: 11, vida: .9, colores: ['#46d6e0', '#ffd36a', '#ffffff', '#a07bff'] }); roca.classList.remove('rompe'); void roca.offsetWidth; roca.classList.add('rompe'); AX.vibrar(12); }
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
      roca.classList.remove('golpe'); void roca.offsetWidth; roca.classList.add('golpe'); if (window.FX && e.clientX) FX.chispas(e.clientX, e.clientY, { n: 7, arriba: true, fuerza: 230, tam: 8, vida: .6, halo: false, colores: B[est.mena].p ? [].concat(B[est.mena].p).slice(0, 4) : ['#b9a58a', '#8a7a66'] });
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

  // Los juegos de arcade usan todo el alto disponible: el campo de juego crece hacia arriba según la pantalla.
  function areaLibre(cuerpo) {
    const cs = getComputedStyle(cuerpo);
    return [cuerpo.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), cuerpo.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)];
  }
  function alturaLogica(cuerpo, LW) {
    const [w, h] = areaLibre(cuerpo);
    if (!(w > 0) || !(h > 0)) return 440;
    return Math.max(440, Math.min(720, Math.round(LW * h / w)));
  }
  // Ajusta la caja del juego para que quepa completa (por ancho o por alto) conservando la proporción del campo.
  function ajustarCaja(caja, cv, cuerpo, LW, LH) {
    cv.style.aspectRatio = `${LW} / ${LH}`;
    const [w, h] = areaLibre(cuerpo);
    if (w > 0 && h > 0) caja.style.width = Math.floor(Math.min(w, h * LW / LH)) + 'px';
  }

  AX.alturaLogica = alturaLogica; AX.ajustarCaja = ajustarCaja;

  // ---------- Atrapagemas (versión anterior, ya no se usa: ver atrapagemas.js) ----------
  function juegoAtrapa(cuerpo, marco) {
    const LW = 300, LH = alturaLogica(cuerpo, 300), K = Math.sqrt(LH / 440);
    const cv = el('canvas', 'atrapa-cv'); cv.width = LW * 2; cv.height = LH * 2;
    const g = cv.getContext('2d'); g.scale(2, 2);
    const caja0 = el('div', 'atrapa'); caja0.append(cv); cuerpo.append(caja0); ajustarCaja(caja0, cv, cuerpo, LW, LH);
    const velo = el('div', 'atrapa-velo'); caja0.append(velo);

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
      est.items.push({ tipo, x: 18 + rr() * (LW - 36), y: -14, vy: (110 + est.t * 3.2) * (0.85 + rr() * 0.4) * K, r: tipo === 'rara' ? 12 : 10, giro: rr() * 6 });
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

  // ---------- Filo de diamante: corta cabezas con la espada y esquiva la dinamita ----------
  // Las criaturas son originales (cabeza cúbica, dibujada con pixeles). Mientras más puntos dan,
  // menos salen y más difíciles son: más rápidas, más chicas o con dos de vida.
  const MOBS = [
    { id: 'mohoso', nombre: 'Mohoso', pts: 1, peso: 46, r: 22, hp: 1, h: [240, 380], vel: 1, color: '#5fb35a',
      pal: { g: '#5fb35a', G: '#3f8a46', m: '#86d47a', e: '#16241a', d: '#1d3a22' },
      mapa: ['gmggGggm', 'ggmggmgg', 'geeggeeg', 'geeggeeg', 'gggggggg', 'gdggggdg', 'gddddddg', 'GggmgggG'] },
    { id: 'calavera', nombre: 'Calavera', pts: 2, peso: 26, r: 21, hp: 1, h: [250, 390], vel: 1.05, color: '#e8e6dc',
      pal: { w: '#e8e6dc', s: '#bdb9a8', k: '#2a2a33' },
      mapa: ['wwwwwwww', 'wswwwwsw', 'wkkwwkkw', 'wkkwwkkw', 'wwwkkwww', 'wwwwwwww', 'wkwkwkww', 'ssssssss'] },
    { id: 'aranoso', nombre: 'Arañoso', pts: 3, peso: 14, r: 19, hp: 1, h: [270, 400], vel: 1.2, color: '#5b4482',
      pal: { p: '#3b2a55', q: '#5b4482', r: '#ff4d5e', w: '#f2f0f8' },
      mapa: ['ppqpppqp', 'pppppppp', 'prrpprrp', 'prrpprrp', 'ppprrppp', 'pqpppppq', 'pppppppp', 'pwpppwpp'] },
    { id: 'brumoso', nombre: 'Brumoso', pts: 5, peso: 8, r: 20, hp: 1, h: [260, 380], vel: 1, flota: 46, color: '#8ccfe0',
      pal: { c: '#bfeaf2', b: '#8ccfe0', k: '#1a2b3a' },
      mapa: ['cccccccc', 'cbcccbcc', 'ckkcckkc', 'ckkcckkc', 'cccccccc', 'ccckkccc', 'ccckkccc', 'cbcbcbcb'] },
    { id: 'chispin', nombre: 'Chispín', pts: 8, peso: 4, r: 15, hp: 1, h: [300, 420], vel: 1.45, zig: 75, color: '#ff8a2b',
      pal: { o: '#ff8a2b', y: '#ffd23f', r: '#e5452e', k: '#2a1410' },
      mapa: ['oyoyoyoy', 'oooyyooo', 'okkookko', 'oyooooyo', 'oooooooo', 'okokokok', 'oooooooo', 'rrrrrrrr'] },
    { id: 'coloso', nombre: 'Coloso', pts: 15, peso: 2, r: 28, hp: 2, h: [200, 260], vel: 1.25, color: '#a06bff',
      pal: { n: '#2a2140', N: '#3d2f5e', v: '#a06bff' },
      mapa: ['NNNNNNNN', 'nNnnnnNn', 'nvvnnvvn', 'nvvnnvvn', 'nnnnnnnn', 'nnvnnvnn', 'nnnvvnnn', 'NnnNNnnN'] }
  ];
  const PODERES = [
    { id: 'vida', nombre: 'Vida extra', color: '#ff6b5e', peso: 0.5 },
    { id: 'doble', nombre: 'Puntos dobles', color: '#ffc83d', peso: 1.6, dur: 15 },
    { id: 'horda', nombre: 'Horda', color: '#9be564', peso: 1.2, dur: 12 },
    { id: 'calma', nombre: 'Sin dinamita', color: '#6fb8ff', peso: 1.2, dur: 15 },
    { id: 'lento', nombre: 'Cámara lenta', color: '#c79bff', peso: 1.2, dur: 8 }
  ];
  const MAX_VIDAS = 5;
  let spritesNinja = null;
  function crearSprites() {
    if (spritesNinja) return spritesNinja;
    spritesNinja = {};
    for (const m of MOBS) {
      const c = document.createElement('canvas'); c.width = c.height = 72;
      const x = c.getContext('2d');
      x.fillStyle = '#14121c'; x.fillRect(0, 0, 72, 72);
      m.mapa.forEach((fila, j) => [...fila].forEach((ch, i) => { x.fillStyle = m.pal[ch] || '#ff00ff'; x.fillRect(4 + i * 8, 4 + j * 8, 8, 8); }));
      x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(4, 4, 64, 3);
      x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(4, 65, 64, 3);
      spritesNinja[m.id] = c;
    }
    return spritesNinja;
  }
  function distSeg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  function juegoNinja(cuerpo, marco) {
    const LW = 300, LH = alturaLogica(cuerpo, 300), GRAV = 430, KH = LH / 440;
    const SP = crearSprites();
    const cv = el('canvas', 'atrapa-cv'); cv.width = LW * 2; cv.height = LH * 2;
    const g = cv.getContext('2d'); g.scale(2, 2);
    const caja = el('div', 'atrapa'); caja.append(cv); cuerpo.append(caja); ajustarCaja(caja, cv, cuerpo, LW, LH);
    const velo = el('div', 'atrapa-velo'); caja.append(velo);

    const rr = AX.rng(Date.now() | 1);
    const est = {};
    function limpiar() {
      Object.assign(est, { puntos: 0, vidas: 3, cabezas: 0, pend: 0, items: [], frag: [], chispas: [], textos: [], explos: [], estela: [],
        efectos: { doble: 0, horda: 0, calma: 0, lento: 0 }, t: 0, spawn: 0.5, jugando: false, sacudida: 0, flash: 0,
        cadena: { n: 0, t: 0, trazo: 0 }, ultPoder: -99, mejorCorte: 0, trazo: 0 });
    }
    limpiar(); est.rt = 0;
    const polvo = Array.from({ length: 34 }, () => ({ x: rr() * LW, y: rr() * LH, v: 4 + rr() * 12, s: 1 + rr() * 1.5 }));
    // Fondo fijo: se dibuja una sola vez.
    const fondo = document.createElement('canvas'); fondo.width = LW; fondo.height = LH;
    { const f = fondo.getContext('2d'); const gr = f.createLinearGradient(0, 0, 0, LH); gr.addColorStop(0, '#0a1722'); gr.addColorStop(0.6, '#142c3b'); gr.addColorStop(1, '#1d1a33');
      f.fillStyle = gr; f.fillRect(0, 0, LW, LH);
      f.fillStyle = 'rgba(120,200,230,.05)';
      for (let i = 0; i < 4; i++) { f.beginPath(); f.moveTo(40 + i * 70, 0); f.lineTo(70 + i * 70, 0); f.lineTo(10 + i * 70, LH); f.lineTo(-30 + i * 70, LH); f.fill(); }
      f.fillStyle = 'rgba(0,0,0,.25)'; for (let y = LH - 60; y < LH; y += 12) for (let x = ((y / 12) % 2) * 15; x < LW; x += 30) f.fillRect(x, y, 29, 11);
      const v = f.createRadialGradient(LW / 2, LH / 2, 120, LW / 2, LH / 2, 280); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)');
      f.fillStyle = v; f.fillRect(0, 0, LW, LH); }
    let ultimo = 0, raf = 0, vivo = true, abajo = false, px = 0, py = 0, congelado = false;

    // ----- Pantallas de mensaje -----
    function leyenda() {
      const l = el('div', 'ninja-leyenda');
      for (const m of MOBS) {
        const c = el('div', 'ninja-ley'); const im = document.createElement('img'); im.src = SP[m.id].toDataURL(); im.alt = m.nombre; im.width = 30; im.height = 30;
        c.append(im, el('b', '', `${m.pts}`)); l.append(c);
      }
      const d = el('div', 'ninja-ley malo'); const dc = document.createElement('canvas'); dc.width = dc.height = 60; dc.style.width = dc.style.height = '30px';
      const gg = dc.getContext('2d'); gg.translate(30, 30); dinamita(gg, 20, 0, 0); d.append(dc, el('b', '', '-1 vida')); l.append(d);
      return l;
    }
    function mensaje(titulo, texto, boton, alPulsar, ley) {
      velo.replaceChildren();
      const b = el('button', 'btn-madera chico', boton); b.type = 'button'; b.addEventListener('click', alPulsar);
      velo.append(el('h3', '', titulo), el('p', '', texto));
      if (ley) velo.append(leyenda());
      velo.append(b); velo.hidden = false;
    }
    function empezar() {
      limpiar(); est.jugando = true; velo.hidden = true; marco.info('0 puntos');
    }

    // ----- Lanzamiento de objetos -----
    function elegirMob() {
      let q = rr() * 100;
      for (const m of MOBS) { q -= m.peso; if (q <= 0) return m; }
      return MOBS[0];
    }
    function elegirPoder() {
      const lista = PODERES.filter((p) => p.id !== 'vida' || est.vidas < MAX_VIDAS);
      let q = rr() * lista.reduce((s, p) => s + p.peso, 0);
      for (const p of lista) { q -= p.peso; if (q <= 0) return p; }
      return lista[0];
    }
    function lanzar(it) {
      it.x = 30 + rr() * (LW - 60); it.y = LH + it.r;
      const h = (it.h[0] + rr() * (it.h[1] - it.h[0])) * KH;
      it.vy = -Math.sqrt(2 * GRAV * h);
      const T = 2 * Math.abs(it.vy) / GRAV;
      it.vx = (LW * 0.5 + (rr() - 0.5) * LW * 0.55 - it.x) / T;
      it.rot = rr() * 6; it.spin = (rr() - 0.5) * 4; it.fase = rr() * 6; it.cd = 0; it.hecho = false;
      est.items.push(it);
    }
    function nuevoObjeto() {
      const pPoder = (est.t - est.ultPoder > 6) ? 0.057 : 0;
      const pBomba = (est.efectos.calma > 0 || est.t < 6) ? 0 : Math.min(0.24, 0.07 + est.t * 0.0014);
      const q = rr();
      if (q < pPoder) {
        const p = elegirPoder(); est.ultPoder = est.t;
        lanzar({ k: 'poder', def: p, r: 17, hp: 1, h: [250, 340], vel: 1 });
      } else if (q < pPoder + pBomba) {
        lanzar({ k: 'bomba', r: 20, hp: 1, h: [240, 360], vel: 1 });
      } else {
        const m = elegirMob();
        lanzar({ k: 'mob', def: m, r: m.r, hp: m.hp, h: m.h, vel: m.vel });
      }
    }
    function oleada() {
      let n = 1 + Math.floor(rr() * (1 + Math.min(3, est.t / 30)));
      if (est.efectos.horda > 0) n += 2;
      for (let i = 0; i < n; i++) nuevoObjeto();
    }

    // ----- Efectos visuales -----
    function chips(x, y, color, n = 10) {
      for (let i = 0; i < n; i++) est.chispas.push({ x, y, vx: (rr() - 0.5) * 220, vy: -rr() * 180 - 30, v: 0.7 + rr() * 0.3, color, s: 2 + rr() * 3 });
    }
    function texto(x, y, txt, col) { est.textos.push({ x: Math.max(30, Math.min(LW - 30, x)), y, txt, col, v: 1 }); }
    function sumarPuntos(n) { est.puntos += n * (est.efectos.doble > 0 ? 2 : 1); marco.info(`${est.puntos} puntos`); }

    // ----- Cadena de cortes (varias cabezas de un solo tajo) -----
    function cerrarCadena() {
      const c = est.cadena;
      if (c.n >= 3) {
        const bono = c.n * (est.efectos.doble > 0 ? 2 : 1);
        est.puntos += bono; marco.info(`${est.puntos} puntos`);
        texto(LW / 2, 120, `Combo x${c.n}  +${bono}`, '#ffd23f');
        AX.vibrar([15, 20, 15]);
      }
      if (c.n > est.mejorCorte) est.mejorCorte = c.n;
      if (c.n > 0 && c.n > AX.leer('mejor.corteNinja', 0)) AX.guardar('mejor.corteNinja', c.n);
      c.n = 0;
    }
    function flush() { if (est.pend > 0) { AX.sumar('cabezasNinja', est.pend); est.pend = 0; return true; } return false; }

    // ----- Cortes -----
    function golpear(it, ang) {
      it.cd = 0.25;
      est.chispas.push({ x: it.x, y: it.y, vx: 0, vy: 0, v: 0.12, color: '#ffffff', s: 14, destello: true });
      if (it.k === 'mob') {
        it.hp--;
        if (it.hp > 0) { it.tocado = true; it.vy -= 90; chips(it.x, it.y, it.def.color, 8); AX.vibrar(8); return; }
        it.hecho = true;
        const loc = ang - it.rot;
        for (const lado of [1, -1]) {
          est.frag.push({ id: it.def.id, r: it.r, x: it.x, y: it.y, rot: it.rot, spin: it.spin + lado * (1.5 + rr() * 2), loc, lado,
            vx: it.vx * 0.5 + Math.cos(ang + Math.PI / 2) * lado * 70, vy: it.vy * 0.4 + Math.sin(ang + Math.PI / 2) * lado * 70 - 40, v: 1.6 });
        }
        chips(it.x, it.y, it.def.color, 12);
        const mult = est.efectos.doble > 0 ? 2 : 1;
        sumarPuntos(it.def.pts);
        texto(it.x, it.y - 14, `+${it.def.pts * mult}`, mult > 1 ? '#ffc83d' : '#ffffff');
        est.cabezas++; est.pend++;
        if (est.pend >= 25) { flush(); if (window.Trofeos) Trofeos.revisar(); }
        const c = est.cadena;
        if (c.n > 0 && (c.trazo !== est.trazo || est.t - c.t > 0.35)) cerrarCadena();
        c.n++; c.t = est.t; c.trazo = est.trazo;
        AX.vibrar(10);
      } else if (it.k === 'bomba') {
        it.hecho = true; est.vidas--; est.sacudida = 0.4; est.flash = 0.45;
        est.explos.push({ x: it.x, y: it.y, v: 0.5 }); chips(it.x, it.y, '#ff8a2b', 18); chips(it.x, it.y, '#ffd23f', 10);
        texto(it.x, it.y - 14, '-1 vida', '#ff6b5e'); AX.vibrar([60, 30, 60]);
        cerrarCadena();
      } else {
        it.hecho = true; const p = it.def;
        if (p.id === 'vida') est.vidas = Math.min(MAX_VIDAS, est.vidas + 1); else est.efectos[p.id] = p.dur;
        chips(it.x, it.y, p.color, 14); texto(it.x, it.y - 18, p.nombre, p.color); AX.vibrar([10, 20, 10]);
      }
    }
    function cortar(x0, y0, x1, y1) {
      if (!est.jugando || Math.hypot(x1 - x0, y1 - y0) < 2) return;
      const ang = Math.atan2(y1 - y0, x1 - x0);
      for (const it of est.items) {
        if (it.hecho || it.cd > 0) continue;
        if (distSeg(it.x, it.y, x0, y0, x1, y1) <= it.r * 0.92 + 3) golpear(it, ang);
      }
    }

    function paso(dt) {
      est.rt += dt;
      for (const e of polvo) { e.y -= e.v * dt; if (e.y < 0) { e.y = LH; e.x = rr() * LW; } }
      for (const c of est.chispas) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 420 * dt; c.v -= dt; }
      est.chispas = est.chispas.filter((c) => c.v > 0);
      for (const f of est.frag) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 520 * dt; f.rot += f.spin * dt; f.v -= dt; }
      est.frag = est.frag.filter((f) => f.v > 0 && f.y < LH + 60);
      for (const t of est.textos) { t.y -= 30 * dt; t.v -= dt * 0.9; }
      est.textos = est.textos.filter((t) => t.v > 0);
      for (const x of est.explos) x.v -= dt; est.explos = est.explos.filter((x) => x.v > 0);
      est.estela = est.estela.filter((p) => est.rt - p.t < 0.2);
      est.sacudida = Math.max(0, est.sacudida - dt); est.flash = Math.max(0, est.flash - dt);
      if (!est.jugando) {
        // En la pantalla de inicio algunos objetos vuelan solos para que no se vea vacío.
        const dj0 = dt;
        for (const it of est.items) { it.vy += GRAV * dj0; it.y += it.vy * dj0; it.x += it.vx * dj0; it.rot += it.spin * dj0; }
        est.items = est.items.filter((it) => it.y < LH + 60 || it.vy < 0);
        est.spawn -= dt; if (est.spawn <= 0) { const m = MOBS[Math.floor(rr() * 3)]; lanzar({ k: 'mob', def: m, r: m.r, hp: 1, h: [240, 340], vel: 1 }); est.spawn = 1.2; }
        return;
      }
      est.t += dt;
      for (const k of Object.keys(est.efectos)) est.efectos[k] = Math.max(0, est.efectos[k] - dt);
      const dj = dt * (est.efectos.lento > 0 ? 0.55 : 1);
      est.spawn -= dj;
      if (est.spawn <= 0) { oleada(); est.spawn = Math.max(0.7, 1.7 - est.t * 0.008) * (0.8 + rr() * 0.4) * (est.efectos.horda > 0 ? 0.5 : 1); }
      for (const it of est.items) {
        const d = dj * it.vel; it.cd -= dt;
        it.vy += GRAV * d; it.y += it.vy * d; it.fase += d * 6; it.rot += it.spin * d;
        const lat = it.k === 'mob' ? (it.def.zig ? Math.sin(it.fase) * it.def.zig : it.def.flota ? Math.sin(it.fase * 0.6) * it.def.flota : 0) : 0;
        it.x += (it.vx + lat) * d;
      }
      est.items = est.items.filter((it) => !it.hecho && (it.y < LH + it.r + 40 || it.vy < 0));
      const c = est.cadena; if (c.n > 0 && est.t - c.t > 0.35) cerrarCadena();
      if (est.vidas <= 0) terminar();
    }
    function guardarRecord() {
      const mejor = AX.leer('mejor.ninja', 0);
      if (est.puntos > mejor) { AX.guardar('mejor.ninja', est.puntos); return true; }
      return false;
    }
    function terminar() {
      est.jugando = false; cerrarCadena(); flush();
      const mejor = AX.leer('mejor.ninja', 0), record = guardarRecord();
      if (window.Trofeos) setTimeout(() => Trofeos.revisar(), 0);
      if (record) { const r = cv.getBoundingClientRect(); AX.confeti(r.left + r.width / 2, r.top + 80); }
      mensaje(record ? 'Nuevo récord' : 'Se acabó',
        `${est.puntos} puntos y ${est.cabezas} cabezas cortadas.${record ? '' : ` Tu récord es ${mejor}.`}`, 'Jugar de nuevo', empezar);
    }

    // ----- Dibujo -----
    function corazon(x, y, s, color) {
      const m = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
      g.fillStyle = color; m.forEach((f, j) => [...f].forEach((ch, i) => { if (ch === '1') g.fillRect(x + i * s, y + j * s, s, s); }));
    }
    function dibujarPoder(it) {
      const p = it.def, pul = 1 + Math.sin(it.fase * 1.4) * 0.06;
      g.save(); g.translate(it.x, it.y); g.scale(pul, pul);
      const rg = g.createRadialGradient(0, 0, 4, 0, 0, 26); rg.addColorStop(0, p.color + 'cc'); rg.addColorStop(1, p.color + '00');
      g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill();
      g.fillStyle = '#10202c'; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill();
      g.lineWidth = 3; g.strokeStyle = p.color; g.stroke();
      g.fillStyle = p.color; g.strokeStyle = p.color;
      if (p.id === 'vida') corazon(-7, -6, 2, p.color);
      else if (p.id === 'doble') { g.font = '700 13px Figtree, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('x2', 0, 1); }
      else if (p.id === 'horda') { g.fillRect(-9, -8, 7, 7); g.fillRect(2, -8, 7, 7); g.fillRect(-3.5, 1, 7, 7); }
      else if (p.id === 'calma') { g.fillStyle = '#e8f3ff'; g.beginPath(); g.arc(0, 1, 7, 0, 7); g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#ff6b5e'; g.beginPath(); g.moveTo(-9, 9); g.lineTo(9, -9); g.stroke(); }
      else { g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.stroke(); g.beginPath(); g.moveTo(0, -5); g.lineTo(0, 0); g.lineTo(4, 3); g.stroke(); }
      g.restore();
    }
    function dinamita(c, r, rot, fase) {
      c.save(); c.rotate(rot); const s = r / 20;
      c.scale(s, s);
      c.fillStyle = '#14121c'; c.fillRect(-17, -14, 34, 30);
      const cols = ['#d8453a', '#e85a4a', '#c23a30'];
      for (let i = 0; i < 3; i++) { c.fillStyle = cols[i]; c.fillRect(-15 + i * 10.5, -12, 9, 26); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-15 + i * 10.5, -12, 2.5, 26); }
      c.fillStyle = '#e8d9a0'; c.fillRect(-17, -3, 34, 7); c.fillStyle = '#b8a76c'; c.fillRect(-17, 2, 34, 2);
      c.strokeStyle = '#8a6a3c'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -12); c.quadraticCurveTo(6, -22, 12, -20); c.stroke();
      const f = Math.sin(fase * 3);
      c.fillStyle = f > 0 ? '#ffd23f' : '#ffffff'; c.fillRect(10, -24, 5, 5);
      c.fillStyle = '#ff8a2b'; c.fillRect(8 + f * 2, -26, 3, 3); c.fillRect(14, -22 - f * 2, 3, 3);
      c.restore();
    }
    function mitad(f) {
      g.save(); g.translate(f.x, f.y); g.rotate(f.rot);
      g.save(); g.rotate(f.loc); g.beginPath(); g.rect(-60, f.lado > 0 ? 0 : -60, 120, 60); g.clip(); g.rotate(-f.loc);
      g.imageSmoothingEnabled = false; g.drawImage(SP[f.id], -f.r, -f.r, f.r * 2, f.r * 2);
      g.restore(); g.restore();
    }
    function espada(x, y, ang) {
      g.save(); g.translate(x, y); g.rotate(ang);
      g.fillStyle = '#14121c'; g.fillRect(-46, -3.5, 52, 7);
      g.fillStyle = '#46d6e0'; g.fillRect(-30, -2.5, 34, 5);
      g.fillStyle = '#c9faff'; g.fillRect(-30, -2.5, 34, 1.8);
      g.beginPath(); g.moveTo(4, -2.5); g.lineTo(11, 0); g.lineTo(4, 2.5); g.fill();
      g.fillStyle = '#c9a24a'; g.fillRect(-34, -8, 5, 16);
      g.fillStyle = '#7a5232'; g.fillRect(-45, -2, 11, 4);
      g.restore();
    }
    function dibujar() {
      const sx = est.sacudida > 0 ? (rr() - 0.5) * 9 : 0, sy = est.sacudida > 0 ? (rr() - 0.5) * 9 : 0;
      g.save(); g.translate(sx, sy);
      g.drawImage(fondo, -10, -10, LW + 20, LH + 20);
      g.fillStyle = 'rgba(180,230,255,.35)'; for (const e of polvo) g.fillRect(e.x, e.y, e.s, e.s);
      for (const it of est.items) {
        g.save(); g.translate(it.x, it.y);
        if (it.k === 'mob') {
          g.rotate(it.rot); g.imageSmoothingEnabled = false;
          if (it.def.id === 'brumoso') g.globalAlpha = 0.62 + 0.3 * Math.sin(it.fase * 1.7);
          g.drawImage(SP[it.def.id], -it.r, -it.r, it.r * 2, it.r * 2);
          g.globalAlpha = 1;
          if (it.tocado) { g.strokeStyle = '#c9faff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-it.r * 0.7, it.r * 0.5); g.lineTo(it.r * 0.7, -it.r * 0.6); g.stroke(); }
          g.restore();
        } else if (it.k === 'bomba') { dinamita(g, it.r, Math.sin(it.rot) * 0.5, it.fase); g.restore(); }
        else { g.restore(); dibujarPoder(it); }
      }
      for (const f of est.frag) { g.globalAlpha = Math.min(1, f.v * 1.4); mitad(f); }
      g.globalAlpha = 1;
      for (const x of est.explos) { const k = 1 - x.v / 0.5; const rg = g.createRadialGradient(x.x, x.y, 2, x.x, x.y, 14 + k * 70); rg.addColorStop(0, 'rgba(255,240,170,' + (1 - k) + ')'); rg.addColorStop(0.5, 'rgba(255,120,40,' + (0.8 * (1 - k)) + ')'); rg.addColorStop(1, 'rgba(255,60,20,0)'); g.fillStyle = rg; g.beginPath(); g.arc(x.x, x.y, 14 + k * 70, 0, 7); g.fill(); }
      for (const c of est.chispas) {
        if (c.destello) { g.globalAlpha = c.v / 0.12; g.fillStyle = '#e9fdff'; g.beginPath(); g.arc(c.x, c.y, c.s * (1.2 - c.v / 0.12 * 0.4), 0, 7); g.fill(); continue; }
        g.globalAlpha = Math.min(1, c.v * 2); g.fillStyle = c.color; g.fillRect(c.x, c.y, c.s, c.s);
      }
      g.globalAlpha = 1;
      // Estela de la espada
      const e = est.estela;
      if (e.length > 1) {
        g.lineCap = 'round'; g.lineJoin = 'round';
        for (const [ancho, col, alfa] of [[9, '70,214,224', 0.28], [5, '150,240,250', 0.55], [2.2, '255,255,255', 0.95]]) {
          for (let i = 1; i < e.length; i++) {
            const k = 1 - (est.rt - e[i].t) / 0.2; if (k <= 0) continue;
            g.strokeStyle = `rgba(${col},${alfa * k})`; g.lineWidth = ancho * (0.4 + 0.6 * k);
            g.beginPath(); g.moveTo(e[i - 1].x, e[i - 1].y); g.lineTo(e[i].x, e[i].y); g.stroke();
          }
        }
        const a = e[e.length - 2], b = e[e.length - 1];
        if (est.rt - b.t < 0.12 && Math.hypot(b.x - a.x, b.y - a.y) > 0.5) espada(b.x, b.y, Math.atan2(b.y - a.y, b.x - a.x));
      }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const t of est.textos) { g.globalAlpha = Math.min(1, t.v * 1.5); g.font = '700 15px Figtree, system-ui, sans-serif'; g.lineWidth = 3; g.strokeStyle = '#10161e'; g.strokeText(t.txt, t.x, t.y); g.fillStyle = t.col; g.fillText(t.txt, t.x, t.y); }
      g.globalAlpha = 1;
      if (est.flash > 0) { g.fillStyle = `rgba(255,90,60,${est.flash * 0.9})`; g.fillRect(-10, -10, LW + 20, LH + 20); }
      g.restore();
      // Marcador, vidas y efectos
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.font = '600 30px Grenze, Georgia, serif'; g.lineWidth = 4; g.strokeStyle = '#0a1018'; g.strokeText(String(est.puntos), 12, 36); g.fillStyle = '#ffffff'; g.fillText(String(est.puntos), 12, 36);
      for (let i = 0; i < MAX_VIDAS; i++) { if (i < est.vidas) corazon(LW - 12 - (MAX_VIDAS - i) * 18, 12, 2, '#ff6b5e'); else if (i < 3) corazon(LW - 12 - (MAX_VIDAS - i) * 18, 12, 2, 'rgba(255,255,255,.18)'); }
      let yy = 50;
      for (const p of PODERES) {
        const v = est.efectos[p.id]; if (!(v > 0)) continue;
        g.fillStyle = 'rgba(10,16,24,.7)'; g.fillRect(12, yy, 92, 14);
        g.fillStyle = p.color; g.fillRect(14, yy + 2, 88 * v / p.dur, 10);
        g.font = '700 9px Figtree, system-ui, sans-serif'; g.fillStyle = '#10161e'; g.fillText(p.nombre, 18, yy + 10.5);
        yy += 18;
      }
    }
    function bucle(ahora) {
      if (!vivo) return;
      raf = requestAnimationFrame(bucle);
      const dt = Math.min(0.05, ultimo ? (ahora - ultimo) / 1000 : 0.016); ultimo = ahora;
      if (document.hidden) return;
      if (!congelado) paso(dt);
      dibujar();
    }

    // ----- Control: se corta deslizando el dedo o el mouse -----
    const aLog = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (LW / r.width), (e.clientY - r.top) * (LH / r.height)]; };
    cv.addEventListener('pointerdown', (e) => {
      try { cv.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
      abajo = true; est.trazo++; [px, py] = aLog(e); est.estela = [{ x: px, y: py, t: est.rt }];
    });
    cv.addEventListener('pointermove', (e) => {
      if (!abajo) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const ev of (evs.length ? evs : [e])) {
        const [x, y] = aLog(ev); cortar(px, py, x, y); est.estela.push({ x, y, t: est.rt }); px = x; py = y;
      }
    });
    const soltar = () => { abajo = false; };
    cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar);

    mensaje('Filo de diamante', 'Desliza el dedo para cortar las cabezas. Cuanto más raras, más puntos. Cortar la dinamita te cuesta una vida.', 'Empezar', empezar, true);
    raf = requestAnimationFrame(bucle);
    return {
      destruir() { vivo = false; cancelAnimationFrame(raf); if (est.jugando) { cerrarCadena(); guardarRecord(); } flush(); },
      _estado: () => est, _paso: paso, _empezar: empezar, _cortar: cortar, _datos: { MOBS, PODERES }, _congelar: (v) => { congelado = v; }
    };
  }

  // ---------- Marco común ----------
  const LISTA = [
    { id: 'torre', nombre: 'La Torre de Antrax', desc: 'Tycoon en 3D: construye una torre de negocios piso por piso, contrata gente, atiende visitantes y múdate a otros mundos.', crear: (c, m) => TorreAntrax.crear(c, m), mejor: () => TorreAntrax.mejor() },
    { id: 'mina', nombre: 'Mina de Antrax', desc: 'Rompe 29 bloques, de tierra a obsidiana, y mejora tu equipo. Es un juego largo.', crear: juegoMina, mejor: () => { const m = AX.leer('mina2', null); if (!m) return 'Sin jugar'; const d = Object.keys(m.rot || {}).filter((k) => m.rot[k] > 0).length; return `${d} de 29 bloques, ${AX.formato(m.total)} minerales`; } },
    { id: 'memoria', nombre: 'Memoria de Antrax', desc: 'Encuentra las parejas en 12 niveles. Cada uno trae más cartas y menos margen de error.', crear: (c, m) => MemoriaAntrax.crear(c, m), mejor: () => { const p = MemoriaAntrax.progreso(); return p.sup ? `Nivel ${p.sup} superado, ${MemoriaAntrax.totalEstrellas()} estrellas` : 'Sin jugar'; } },
    { id: 'atrapa', nombre: 'Atrapagemas', desc: 'Cuatro mundos, jefes, combos y mejoras permanentes. Atrapa gemas, esquiva peligros y abre cada mundo.', crear: (c, m) => Atrapagemas.crear(c, m), mejor: () => Atrapagemas.mejor() },
    { id: 'candy', nombre: 'Gemas de Antrax', desc: 'Combina gemas por niveles: crea especiales, rompe telarañas y consigue tres estrellas.', crear: (c, m) => GemasAntrax.crear(c, m), mejor: () => GemasAntrax.mejor() },
    { id: 'trivia', nombre: 'Trivia de Antrax', desc: 'Más de 160 preguntas de Minecraft con tiempo, comodines y dificultad creciente.', crear: (c, m) => TriviaAntrax.crear(c, m), mejor: () => TriviaAntrax.mejor() },
    { id: 'ninja', nombre: 'Filo de diamante', desc: 'Corta cabezas con tu espada, esquiva la dinamita y atrapa bonus.', crear: juegoNinja, mejor: () => { const m = AX.leer('mejor.ninja', 0); return m ? `Récord: ${m} puntos` : 'Sin récord'; } },
    { id: 'defensa', nombre: 'Defensa de la Taberna', desc: 'Seis mapas con jefes, nueve torres con especialidades, poderes y un taller de mejoras permanentes.', crear: (c, m) => DefensaTaberna.crear(c, m), mejor: () => DefensaTaberna.mejor() },
    { id: 'corredor', nombre: 'Carrera de Antrax', desc: 'Corre en 3D por seis mundos: salta, agáchate, usa la espada, vence jefes y gasta tus monedas en mejoras.', crear: (c, m) => CarreraAntrax.crear(c, m), mejor: () => CarreraAntrax.mejor() },
    { id: 'forja', nombre: 'Forja de Antrax', desc: 'Forja lingotes, contrata ayudantes y compra mejoras. Sigue produciendo cuando no juegas.', crear: (c, m) => ForjaAntrax.crear(c, m), mejor: () => ForjaAntrax.mejor() },
    { id: 'pesca', nombre: 'Pesca de Antrax', desc: 'Lanza la caña en seis lugares, pelea con 24 especies y llena tu acuario con las más raras.', crear: (c, m) => PescaAntrax.crear(c, m), mejor: () => PescaAntrax.mejor() },
    { id: 'norte', nombre: 'Antraxheim', desc: 'Come, explora de día, mejora tu refugio y aguanta la noche como guerrero, mago o ambos. Invoca al guardián y véncelo.', crear: (c, m) => TierrasNorte.crear(c, m), mejor: () => TierrasNorte.mejor() },
    { id: 'caldero', nombre: 'Caldero de Antrax', desc: 'Deja caer cosas de Minecraft y junta dos iguales para hacer una más grande. Llega al huevo de dragón sin pasar la línea.', crear: (c, m) => CalderoAntrax.crear(c, m), mejor: () => CalderoAntrax.mejor() },
    { id: 'montacargas', nombre: 'El Montacargas', desc: 'Sube a la gente de la mina y cierra la reja antes de que entre un impostor. Tú eliges cuánto miedo quieres.', crear: (c, m) => Montacargas.crear(c, m), mejor: () => Montacargas.mejor() }
  ];

  // Cartas vive en su propia pantalla (tiene cuenta, sobres y mesas), pero se muestra y se abre como un juego más.
  for (const j of LISTA) j.icono = () => AX.iconoJuego(j.id);
  const CARTAS = { id: 'cartas', vista: 'cartas', nombre: 'Cartas de Antrax', desc: 'Colecciona 180 cartas, arma tu mazo y pelea.', mejor: () => 'Sobres, mazos y batallas', icono: () => AX.iconoJuego('cartas') };
  function abrir(id) {
    if (id === 'cartas') { Nav.ir('cartas'); return; }
    const def = LISTA.find((j) => j.id === id);
    if (!def) return;
    cerrarInterno(); AX.guardar('ultimoJuego', id);
    const cont = document.getElementById('juego'); cont.dataset.j = id;
    cont.replaceChildren();
    cont.hidden = false; document.body.classList.add('en-juego');

    const cab = el('header', 'juego-cab');
    const volver = el('button', 'icono-btn'); volver.type = 'button'; volver.setAttribute('aria-label', 'Volver a juegos'); volver.append(icono('volver'));
    volver.addEventListener('click', () => history.back());
    const titulo = el('h2', 'juego-titulo', def.nombre);
    const info = el('span', 'juego-info');
    cab.append(volver, titulo, info);
    const cuerpo = el('div', 'juego-cuerpo');
    cont.append(cab, cuerpo); if (window.FX) { FX.ambiente(cont, id); FX.entrada(cont, id, def.nombre); }

    const marco = {
      info: (t) => { info.textContent = t; },
      reiniciar: () => { montar(); },
      fin: ({ titulo: t, texto, otra }) => {
        const v = el('div', 'fin');
        const caja = el('div', 'fin-caja');
        const b1 = el('button', 'btn-madera chico', 'Jugar otra vez'); b1.type = 'button'; b1.addEventListener('click', otra);
        const b2 = el('button', 'btn-vidrio', 'Salir'); b2.type = 'button'; b2.addEventListener('click', () => history.back());
        caja.append(el('h3', '', t), el('p', '', texto), b1, b2); v.append(caja); cuerpo.append(v); if (window.FX) setTimeout(() => caja.isConnected && FX.desde(caja.querySelector('h3'), { n: 34, fuerza: 330, arriba: true, vida: 1.1 }), 180);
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

  window.Juegos = { lista: LISTA, todos: [...LISTA, CARTAS], abrir, activo: () => activo, criaturas: MOBS };
})();
