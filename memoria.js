// Memoria de Antrax: parejas por niveles. Cada nivel trae más cartas y un número limitado de intentos
// fallidos. Los intentos salen de una simulación: dan unos 5 fallos de margen sobre lo mínimo posible.
(() => {
  'use strict';
  const { el } = AX;
  const NS = 'http://www.w3.org/2000/svg';

  const TITULOS = { bloques: 'Bloques', herramientas: 'Herramientas', armas: 'Armas', comida: 'Comida', criaturas: 'Criaturas', gemas: 'Gemas y runas', personajes: 'Personajes' };
  // pares: cuántas parejas; fallos: intentos fallidos permitidos; tema: de dónde salen las cartas.
  const NIVELES = [
    { pares: 2,  fallos: 6, tema: ['bloques'] },
    { pares: 3,  fallos: 7, tema: ['herramientas'] },
    { pares: 4,  fallos: 8, tema: ['armas'] },
    { pares: 5,  fallos: 9, tema: ['comida'] },
    { pares: 6,  fallos: 10, tema: ['criaturas'] },
    { pares: 8,  fallos: 11, tema: ['gemas'] },
    { pares: 9,  fallos: 12, tema: ['personajes'] },
    { pares: 10, fallos: 13, tema: ['armas', 'herramientas'], titulo: 'Armas y herramientas' },
    { pares: 12, fallos: 15, tema: ['criaturas', 'comida'], titulo: 'Criaturas y comida' },
    { pares: 15, fallos: 17, tema: null, titulo: 'Mezcla' },
    { pares: 18, fallos: 19, tema: null, titulo: 'Mezcla' },
    { pares: 21, fallos: 22, tema: null, titulo: 'Mezcla total' }
  ];
  const nombreNivel = (n) => n.titulo || TITULOS[n.tema[0]];

  const EMOJIS = {
    armas: [['🗡️', 'Espada'], ['🏹', 'Arco'], ['🛡️', 'Escudo'], ['🔱', 'Tridente'], ['⚔️', 'Espadas cruzadas'], ['🔪', 'Daga'], ['🪓', 'Hacha'], ['💣', 'Bomba']],
    herramientas: [['⛏️', 'Pico'], ['🔨', 'Martillo'], ['🔧', 'Llave'], ['🎣', 'Caña de pescar'], ['✂️', 'Tijeras'], ['🧭', 'Brújula'], ['🔦', 'Linterna'], ['🔑', 'Llave vieja'], ['🧲', 'Imán'], ['⚒️', 'Martillo y pico']],
    comida: [['🍎', 'Manzana'], ['🍞', 'Pan'], ['🍰', 'Pastel'], ['🐟', 'Pescado'], ['🥕', 'Zanahoria'], ['🍪', 'Galleta'], ['🍉', 'Sandía'], ['🍗', 'Pollo'], ['🥩', 'Filete'], ['🧀', 'Queso'], ['🥚', 'Huevo'], ['🍄', 'Hongo']],
    personajes: [['🧙', 'Mago'], ['🧛', 'Vampiro'], ['🧝', 'Elfo'], ['🧚', 'Hada'], ['🤴', 'Príncipe'], ['👸', 'Princesa'], ['🤖', 'Robot'], ['👽', 'Alienígena'], ['👻', 'Fantasma'], ['💀', 'Calavera'], ['🎅', 'Viejito de rojo'], ['🦸', 'Héroe'], ['🧞', 'Genio'], ['🧜', 'Sirena']]
  };
  // Cuatro criaturas más; las otras seis salen del juego Filo de diamante.
  const EXTRA_CRIATURAS = [
    { id: 'cactin', nombre: 'Cactín', pal: { c: '#7bc46a', C: '#4e9a48', y: '#ffd23f', k: '#16241a' },
      mapa: ['ccyccycc', 'cCcccCcc', 'ckkcckkc', 'ckkcckkc', 'cccccccc', 'cCkkkkCc', 'cccccccc', 'CcCcCcCc'] },
    { id: 'hielin', nombre: 'Hielín', pal: { i: '#cdeffc', I: '#8fd0ee', w: '#ffffff', k: '#1c3550' },
      mapa: ['iwiiiiwi', 'iIiiiiIi', 'ikkiikki', 'ikkiikki', 'iiiiiiii', 'iikkkkii', 'iiIiiIii', 'IiiIIiiI'] },
    { id: 'lavin', nombre: 'Lavín', pal: { r: '#e5452e', R: '#a8301f', o: '#ff9a3c', k: '#2a0f0a' },
      mapa: ['RrRrrRrR', 'rorrrror', 'rkkrrkkr', 'rkkrrkkr', 'rrrrrrrr', 'rkrrrrkr', 'rrkkkkrr', 'RRrRRrRR'] },
    { id: 'nocturno', nombre: 'Nocturno', pal: { d: '#232a55', D: '#38418a', y: '#ffe14a', w: '#f2f0f8' },
      mapa: ['dDdddDdd', 'dyyddyyd', 'dyyddyyd', 'dddddddd', 'dwdddwdd', 'ddwddwdd', 'dDdddDdd', 'DddDDddD'] }
  ];
  const COLORES_GEMA = ['#46d6e0', '#ff6b8b', '#6dd36a', '#ffc83d', '#a981ff', '#ff8a2b', '#5b8cf0', '#e8e6dc', '#ff4d4d', '#2fe3b0'];

  function cabeza(mapa, pal) {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 10 10'); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('aria-hidden', 'true');
    const rc = (x, y, w, h, f) => { const r = document.createElementNS(NS, 'rect'); r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', w); r.setAttribute('height', h); r.setAttribute('fill', f); s.append(r); };
    rc(0, 0, 10, 10, '#14121c');
    mapa.forEach((fila, j) => [...fila].forEach((ch, i) => rc(1 + i, 1 + j, 1, 1, pal[ch] || '#ff00ff')));
    return s;
  }

  function pool(tema) {
    const B = window.MinaDatos.bloques;
    switch (tema) {
      case 'bloques': return B.map((b, i) => ({ id: 'b' + i, nombre: b.nombre, cara: () => AX.bloque(b, i) }));
      case 'criaturas': {
        const base = (window.Juegos && Juegos.criaturas) || [];
        return base.concat(EXTRA_CRIATURAS).map((m) => ({ id: 'c' + m.id, nombre: m.nombre, cara: () => cabeza(m.mapa, m.pal) }));
      }
      case 'gemas':
        return COLORES_GEMA.map((c, i) => ({ id: 'g' + i, nombre: 'Gema', cara: () => AX.gema(c) }))
          .concat(Array.from({ length: 10 }, (_, i) => ({ id: 'r' + i, nombre: 'Runa', cara: () => AX.runa(i * 7919 + 13, `hsl(${(i * 47 + 20) % 360} 85% 66%)`) })));
      default:
        return (EMOJIS[tema] || []).map(([e, n], i) => ({ id: tema[0] + i, nombre: n, cara: () => el('span', 'emoji', e) }));
    }
  }
  const TODOS = ['bloques', 'herramientas', 'armas', 'comida', 'criaturas', 'gemas', 'personajes'];

  const estrellasDe = (fallos, max) => { const r = fallos / max; return r <= 0.25 ? 3 : r <= 0.6 ? 2 : 1; };
  const leer = () => { const p = AX.leer('memoria3', null) || {}; return { sup: p.sup || 0, est: p.est || {}, perf: p.perf || 0 }; };
  const totalEstrellas = (p) => Object.values(p.est).reduce((a, b) => a + b, 0);

  function crear(cuerpo, marco) {
    const panel = el('div', 'memoria');
    cuerpo.append(panel);
    const timers = [];
    const esperar = (ms, f) => { const t = setTimeout(f, window.MemoriaAntrax._rapido ? 4 : ms); timers.push(t); return t; };
    const rnd = AX.rng((Date.now() & 0x7fffffff) | 1);
    let partida = null, acomodar = null;
    const ojo = window.ResizeObserver ? new ResizeObserver(() => { if (partida && acomodar) acomodar(); }) : null; if (ojo) ojo.observe(cuerpo);

    // ---------- Mapa de niveles ----------
    function mostrarMapa() {
      partida = null; panel.replaceChildren(); panel.className = 'memoria';
      const p = leer();
      marco.info(`${totalEstrellas(p)} de ${NIVELES.length * 3} estrellas`);
      panel.append(el('p', 'vista-sub', 'Encuentra todas las parejas antes de quedarte sin intentos. Cada nivel trae más cartas.'));
      const grid = el('div', 'niveles');
      NIVELES.forEach((n, i) => {
        const num = i + 1, abierto = num <= p.sup + 1, e = p.est[num] || 0;
        const b = el('button', 'nivel-btn' + (abierto ? '' : ' cerrado') + (num <= p.sup ? ' hecho' : '')); b.type = 'button'; b.disabled = !abierto;
        b.setAttribute('aria-label', `Nivel ${num}, ${n.pares * 2} cartas, ${n.fallos} intentos${abierto ? '' : ', bloqueado'}`);
        b.append(el('b', 'nivel-num', abierto ? String(num) : '🔒'), el('span', 'nivel-datos', `${n.pares * 2} cartas`),
          el('span', 'nivel-datos', `${n.fallos} intentos`), el('span', 'nivel-est', '★'.repeat(e) + '☆'.repeat(3 - e)));
        b.addEventListener('click', () => jugar(i));
        grid.append(b);
      });
      panel.append(grid);
    }

    // ---------- Un nivel ----------
    function jugar(idx) {
      const nv = NIVELES[idx], num = idx + 1;
      panel.replaceChildren(); panel.className = 'memoria jugando';
      const temas = nv.tema || TODOS;
      let cartas = []; temas.forEach((t) => { cartas = cartas.concat(pool(t)); });
      for (let i = cartas.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cartas[i], cartas[j]] = [cartas[j], cartas[i]]; }
      const elegidas = cartas.slice(0, nv.pares);
      const mazo = [];
      elegidas.forEach((c) => { mazo.push(c, c); });
      for (let i = mazo.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [mazo[i], mazo[j]] = [mazo[j], mazo[i]]; }

      const est = { nivel: num, fallos: 0, aciertos: 0, max: nv.fallos, pares: nv.pares, fin: false };
      partida = est;
      marco.info(`Nivel ${num}`);

      const cab = el('div', 'mem-cab');
      const volver = el('button', 'btn-vidrio chico', 'Niveles'); volver.type = 'button'; volver.addEventListener('click', mostrarMapa);
      cab.append(volver, el('span', 'mem-titulo', `Nivel ${num}: ${nombreNivel(nv)}`));
      const info = el('div', 'mem-info');
      const txtInt = el('span', 'mem-int'), txtPar = el('span', 'mem-par');
      const barra = el('div', 'mem-barra'), relleno = el('i'); barra.append(relleno);
      info.append(txtInt, txtPar);
      const tablero = el('div', 'memoria-tablero'); 
      panel.append(cab, info, barra, tablero);

      function hud() {
        const resto = est.max - est.fallos;
        txtInt.textContent = `Intentos: ${resto}`; txtPar.textContent = `Parejas: ${est.aciertos}/${est.pares}`;
        relleno.style.width = `${Math.max(0, resto / est.max) * 100}%`;
        barra.classList.toggle('poco', resto <= Math.ceil(est.max * 0.34));
      }
      hud();

      // Busca el acomodo de columnas que deja las cartas lo más grandes posible sin salirse de la pantalla.
      acomodar = () => {
        const cs = getComputedStyle(cuerpo), W = Math.min(panel.clientWidth, 900), G = 7, n = nv.pares * 2;
        const H = cuerpo.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - (tablero.getBoundingClientRect().top - panel.getBoundingClientRect().top);
        if (!(W > 60) || !(H > 60)) return;
        let mejor = null;
        for (let c = 2; c <= n; c++) {
          const f = Math.ceil(n / c), a = Math.min(130, (W - G * (c - 1)) / c, (H - G * (f - 1)) / f * 0.75), nota = a * (n % c ? 0.9 : 1);
          if (a > 0 && (!mejor || nota > mejor.nota)) mejor = { c, a: Math.floor(a), nota };
        }
        tablero.style.setProperty('--ancho', mejor.a + 'px'); tablero.style.maxWidth = mejor.c * mejor.a + (mejor.c - 1) * G + 1 + 'px';
      };

      let abiertas = [], bloqueo = false;
      mazo.forEach((c) => {
        const b = el('button', 'mcarta'); b.type = 'button'; b.dataset.id = c.id; b.setAttribute('aria-label', 'Carta oculta');
        const dorso = el('span', 'cara dorso'), frente = el('span', 'cara frente'); frente.append(c.cara());
        b.append(dorso, frente);
        b.addEventListener('click', () => voltear(b, c));
        tablero.append(b);
      });
      acomodar();

      function voltear(b, c) {
        if (est.fin || bloqueo || b.classList.contains('abierta') || b.classList.contains('hecha')) return;
        AX.vibrar(8); b.classList.add('abierta'); b.setAttribute('aria-label', c.nombre); abiertas.push(b);
        if (abiertas.length < 2) return;
        bloqueo = true;
        const [x, y] = abiertas;
        if (x.dataset.id === y.dataset.id) {
          esperar(350, () => {
            x.classList.add('hecha'); y.classList.add('hecha'); abiertas = []; bloqueo = false; est.aciertos++; hud(); AX.vibrar(20);
            if (est.aciertos === est.pares) ganar();
          });
        } else {
          est.fallos++; hud(); AX.vibrar([30, 30]);
          esperar(250, () => { x.classList.add('error'); y.classList.add('error'); });
          esperar(850, () => {
            for (const k of [x, y]) { k.classList.remove('abierta', 'error'); k.setAttribute('aria-label', 'Carta oculta'); }
            abiertas = []; bloqueo = false;
            if (est.fallos >= est.max) perder();
          });
        }
      }

      function pantalla(titulo, texto, botones) {
        const v = el('div', 'fin'), caja = el('div', 'fin-caja');
        caja.append(el('h3', '', titulo), el('p', '', texto));
        for (const [txt, accion, estilo] of botones) { const bt = el('button', estilo || 'btn-vidrio', txt); bt.type = 'button'; bt.addEventListener('click', accion); caja.append(bt); }
        v.append(caja); cuerpo.append(v);
        return v;
      }
      function perder() {
        est.fin = true;
        const v = pantalla('Sin intentos', `Encontraste ${est.aciertos} de ${est.pares} parejas. Prueba otra vez: las cartas cambian de lugar.`, [
          ['Reintentar', () => { v.remove(); jugar(idx); }, 'btn-madera chico'],
          ['Niveles', () => { v.remove(); mostrarMapa(); }]
        ]);
      }
      function ganar() {
        est.fin = true;
        const p = leer(), estrellas = estrellasDe(est.fallos, est.max), antes = p.est[num] || 0;
        p.sup = Math.max(p.sup, num); p.est[num] = Math.max(antes, estrellas);
        if (est.fallos === 0 && est.pares > p.perf) p.perf = est.pares;
        AX.guardar('memoria3', p);
        if (window.Trofeos) setTimeout(() => Trofeos.revisar(), 0);
        const r = tablero.getBoundingClientRect(); AX.confeti(r.left + r.width / 2, r.top + 60);
        const sig = idx + 1 < NIVELES.length;
        const v = pantalla('Nivel superado', `${'★'.repeat(estrellas)}${'☆'.repeat(3 - estrellas)}  ${est.fallos === 0 ? 'Sin ningún fallo.' : `${est.fallos} ${est.fallos === 1 ? 'fallo' : 'fallos'} de ${est.max}.`}${sig ? '' : ' Terminaste todos los niveles.'}`, [
          ...(sig ? [['Siguiente nivel', () => { v.remove(); jugar(idx + 1); }, 'btn-madera chico']] : []),
          ['Repetir', () => { v.remove(); jugar(idx); }],
          ['Niveles', () => { v.remove(); mostrarMapa(); }]
        ]);
      }
    }

    mostrarMapa();
    return { destruir() { timers.forEach(clearTimeout); if (ojo) ojo.disconnect(); }, _estado: () => partida, _jugar: jugar, _mapa: mostrarMapa };
  }

  window.MemoriaAntrax = { crear, NIVELES, totalEstrellas: () => totalEstrellas(leer()), progreso: leer, _rapido: false };
})();
