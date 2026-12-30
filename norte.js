// Antraxheim (pantallas y pelea). Las reglas están en norte_motor.js y los dibujos en norte_arte.js.
(() => {
  'use strict';
  const M = window.MotorNorte, D = window.ArteNorte, { el } = AX, CLAVE = 'norte';
  const leer = () => { const g = AX.leer(CLAVE, null); if (!g) return null; const b = M.nueva(); return { ...b, ...g, obras: { ...b.obras, ...g.obras }, mats: { ...b.mats, ...g.mats }, tengo: { ...b.tengo, ...g.tengo }, usa: { ...b.usa, ...g.usa }, visto: { ...g.visto }, vence: g.vence || (g.jefes ? { oso: g.jefes } : {}), record: { ...g.record } }; };
  const boton = (t, k, f) => { const b = el('button', k, t); b.type = 'button'; if (f) b.addEventListener('click', f); return b; };
  const pinta = (id, k) => D.img(D.icono(id), 'no-ic ' + (k || ''));
  const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const ESTILO = { g: 'Guerrero', m: 'Mago' };
  function resumen() { const E = leer(); return E ? { nochesNorte: E.noches, jefesNorte: E.jefes, bajasNorte: E.bajas, paradasNorte: E.paradas, bjornakNorte: (E.vence && E.vence.oso) || 0, hrafnaNorte: (E.vence && E.vence.cuervo) || 0 } : { nochesNorte: 0, jefesNorte: 0, bajasNorte: 0, paradasNorte: 0, bjornakNorte: 0, hrafnaNorte: 0 }; }

  function crear(cuerpo, marco) {
    const Son = window.Atrapagemas ? Atrapagemas.Son : null;
    const nota = (f, d, t, v, f2, r) => { if (Son && !Son.mudo()) { Son.abrir(); Son.tono(f, d, t, v, f2, r); } };
    const SFX = {
      aire: () => nota(320, .07, 'triangle', .03, 180), filo: () => nota(210, .09, 'sawtooth', .05, 90), tierra: () => nota(95, .28, 'square', .07, 40), fuego: () => nota(420, .16, 'sawtooth', .03, 120), hielo: () => nota(1250, .1, 'triangle', .035, 700), explota: () => { nota(120, .4, 'sawtooth', .08, 34); nota(70, .4, 'square', .05, 28); },
      parada: () => { nota(1180, .1, 'square', .05); nota(1760, .22, 'triangle', .06, 0, .05); }, bloqueo: () => nota(160, .12, 'square', .05, 110), dano: () => nota(170, .22, 'sawtooth', .07, 60), cura: () => { nota(523, .1, 'sine', .05); nota(784, .16, 'sine', .05, 0, .08); }, pica: () => { nota(900, .05, 'square', .04, 500); nota(150, .1, 'square', .05, 90); }, cae: () => { nota(180, .5, 'sawtooth', .05, 60); nota(60, .5, 'square', .08, 34, .35); }, rayo: () => { nota(1600, .1, 'sawtooth', .03, 200); nota(90, .2, 'square', .05, 50); }, salto: () => nota(260, .14, 'triangle', .05, 620), madera: () => nota(230, .08, 'square', .05, 130), clic: () => nota(640, .05, 'triangle', .03),
      construir: () => [180, 180, 260].forEach((f, i) => nota(f, .09, 'square', .05, 0, i * .11)), cuerno: () => { nota(146, .9, 'sawtooth', .05, 220); nota(220, .9, 'triangle', .05, 0, .3); }, ruge: () => { nota(80, .9, 'sawtooth', .1, 45); nota(58, 1, 'square', .06, 40, .05); }, gana: () => [392, 494, 587, 784].forEach((f, i) => nota(f, .26, 'triangle', .06, 0, i * .13)), pierde: () => [294, 247, 196, 147].forEach((f, i) => nota(f, .3, 'triangle', .06, 0, i * .17))
    };
    // Música propia: un tambor y una melodía corta en escala menor; de noche va más rápido.
    let compas = 0, reloj = 0; const MEL = { calma: [220, 0, 261, 0, 294, 0, 261, 196, 220, 0, 165, 0, 196, 0, 0, 0], noche: [147, 0, 147, 175, 0, 147, 196, 0, 147, 0, 147, 220, 0, 196, 175, 0], jefe: [110, 131, 0, 110, 165, 0, 110, 131, 0, 110, 175, 165, 0, 131, 110, 0] };
    function musica(q) { clearInterval(reloj); if (!q) return; compas = 0; reloj = setInterval(() => { if (document.hidden) return; const n = MEL[q][compas % 16]; if (n) nota(n, q === 'calma' ? .5 : .24, 'triangle', .016); if (q !== 'calma' && compas % 4 === 0) nota(62, .14, 'sine', .06, 40); if (q === 'jefe' && compas % 4 === 2) nota(82, .1, 'square', .018, 50); compas++; }, { calma: 330, noche: 210, jefe: 175 }[q]); }

    let E = leer(), vivo = true, raf = 0, quitarTeclas = null, limpiar = null;
    const raiz = el('div', 'norte'); cuerpo.append(raiz); cuerpo.classList.add('no-cuerpo');
    const guardar = () => AX.guardar(CLAVE, E);
    function pantalla(k) { cancelAnimationFrame(raf); if (quitarTeclas) { quitarTeclas(); quitarTeclas = null; } if (limpiar) { limpiar(); limpiar = null; } raiz.className = 'norte ' + k; raiz.replaceChildren(); cuerpo.scrollTop = 0; if (E) marco.info(`Día ${E.dia}`); }
    function escena(cv, hora) { let t0 = 0; const paso = (t) => { if (!vivo || !cv.isConnected) return; raf = requestAnimationFrame(paso); if (document.hidden || t - t0 < 60) return; t0 = t; D.refugio(cv, E, hora, AX.reducido() ? 1 : t / 1000); }; D.refugio(cv, E, hora, 1); raf = requestAnimationFrame(paso); }
    function ventana(titulo, hijos, botones) {
      const v = el('div', 'no-velo'), c = el('div', 'no-ventana'); c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-label', titulo); c.append(el('h3', '', titulo), ...hijos); const p = el('div', 'no-fila'); for (const [t, k, f] of botones) p.append(boton(t, k, () => { v.remove(); if (f) f(); })); if (botones.length) c.append(p); v.append(c); raiz.append(v); const b = c.querySelector('button'); if (b) b.focus({ preventScroll: true }); return v;
    }
    const lista = (z, signo) => { const f = el('div', 'no-mats'); for (const k of Object.keys(M.MATS)) if (z[k]) { const s = el('span', 'no-mat'); s.append(pinta(k), el('b', '', (signo || '') + z[k])); s.title = M.MATS[k]; s.setAttribute('aria-label', `${z[k]} de ${M.MATS[k]}`); f.append(s); } return f; };
    const precio = (c) => { const f = el('span', 'no-precio'); for (const k in c) { const s = el('span', (E.mats[k] || 0) < c[k] ? 'falta' : ''); s.append(pinta(k), `${Math.min(E.mats[k] || 0, 999)}/${c[k]}`); f.append(s); } return f; };

    // ---------------------------------------------------------------- primera vez
    function inicio() {
      E = M.nueva(); E.azar = Math.floor(Math.random() * 1e9); pantalla('no-inicio'); const cv = el('canvas', 'no-escena'); raiz.append(cv); escena(cv, 'tarde');
      raiz.append(el('h3', '', '¿Cómo quieres empezar?'), el('p', 'no-nota', 'No es para siempre: tu estilo sale de lo que comes y de lo que llevas. Puedes cambiarlo o mezclarlo cada día.'));
      for (const [t, x, a, c] of [['Guerrero', 'Garrote y escudo. Aguantas golpes y peleas de cerca.', ['garrote', 'escudo'], ['carne', 'pan', 'bayas']], ['Mago', 'Bastón de brasas y escudo. Disparas de lejos, pero tienes poca vida.', ['brasas', 'escudo'], ['seta', 'raiz', 'carne']]]) {
        const b = boton('', 'no-camino', () => { E.usa.arma = a[0]; E.comida = c; SFX.cuerno(); guardar(); campamento(); }), i = el('span', 'no-duo'); a.forEach((k) => i.append(D.img(D.corta(D.cosa(k))))); const q = el('span'); q.append(el('b', '', t), el('small', '', x)); b.append(i, q); raiz.append(b);
      }
      raiz.append(el('p', 'no-nota', 'Tu meta: juntar 3 cuernos rúnicos, uno por cada noche que aguantes, e invocar al guardián de la pradera.'));
    }

    // ---------------------------------------------------------------- refugio
    let tab = 'obras';
    function campamento() {
      const tarde = E.fase === 'tarde'; pantalla('no-campo'); musica('calma'); const cv = el('canvas', 'no-escena'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Tu refugio'); raiz.append(cv); escena(cv, tarde ? 'tarde' : 'manana');
      const top = el('div', 'no-mats fija'); for (const k of Object.keys(M.MATS)) { if ((k === 'garra' || k === 'pluma') && !E.mats[k]) continue; const s = el('span', 'no-mat'); s.append(pinta(k), el('b', '', k === 'cuerno' ? `${E.mats[k]}/3` : String(E.mats[k]))); s.title = M.MATS[k]; s.setAttribute('aria-label', `${M.MATS[k]}: ${E.mats[k]}`); top.append(s); } raiz.append(top);
      const tabs = el('div', 'no-tabs'); for (const [k, n] of [['obras', 'Refugio'], ['equipo', 'Equipo']]) { const b = boton(n, 'chip', () => { tab = k; SFX.clic(); campamento(); }); b.setAttribute('aria-pressed', String(tab === k)); tabs.append(b); } raiz.append(tabs);
      const c = el('div', 'no-lista'); raiz.append(c); if (tab === 'obras') obras(c); else equipo(c);
      const pie = el('div', 'no-pie');
      if (tarde) { if (E.mats.cuerno >= 3) pie.append(boton('Invocar guardián', 'btn-madera no-jefe', guardianes)); pie.append(boton('Aguantar la noche', E.mats.cuerno >= 3 ? 'btn-vidrio' : 'btn-madera', () => pelear({ tipo: 'noche' }))); }
      else pie.append(boton('Comer y salir', 'btn-madera', comer)); raiz.append(pie);
    }
    function guardianes() {
      const v = ventana('¿A quién invocas?', [el('p', '', 'Gastas los 3 cuernos solo si vences.'), ...[['oso', 'Golpea fuerte y embiste. Su trofeo sube tu arma al nivel 5.'], ['cuervo', 'Lanza plumas y cae en picada. Su trofeo sube tu escudo o tu ropa al nivel 4.']].map(([id, x]) => {
        const j = M.BICHOS[id], n = E.vence[id] || 0, cerr = id === 'cuervo' && !E.vence.oso, b = boton('', 'no-accion no-guardian', () => { v.remove(); pelear({ tipo: 'jefe', jefe: id }); }), q = el('span'); q.append(el('b', '', j.n), el('small', '', cerr ? 'Primero vence a Bjornak.' : x)); if (n) q.append(el('small', 'no-rec', `Vencido ${n} ${n === 1 ? 'vez' : 'veces'}. Mejor tiempo: ${E.record[id] ? E.record[id] + '\u00a0s' : 'sin marcar'}`)); b.append(D.img(D.bicho(id)), q); b.disabled = cerr; return b; })], [['Todavía no', 'btn-vidrio chico']]);
    }
    function obras(c) {
      for (const id of ['mesa', 'muro', 'fogata']) {
        const o = M.OBRAS[id], n = E.obras[id], k = o.coste[n], f = el('div', 'no-item'), i = el('span', 'no-foto'); i.append(D.img(id === 'mesa' ? D.mesa(Math.max(1, n)) : id === 'muro' ? D.estaca(Math.max(1, n)) : D.lienzo(40, 40, (p, g) => D.fuego(g, 20, 36, n, 1)))); if (!n && id !== 'fogata') i.classList.add('sin');
        const t = el('span', 'no-txt'); t.append(el('b', '', o.n + ' '), nivel(n, o.max), el('small', '', k ? o.x[n] : o.x[o.max])); f.append(i, t);
        if (k) { t.append(precio(k)); const b = boton(n ? 'Mejorar' : 'Construir', 'btn-madera chico', () => { if (M.construir(E, id)) { SFX.construir(); AX.vibrar(20); guardar(); campamento(); } }); b.disabled = M.falta(E, k).length > 0; f.append(b); } c.append(f);
      }
    }
    const nivel = (n, m) => { const s = el('span', 'no-nivel'); s.setAttribute('aria-label', `nivel ${n} de ${m}`); for (let i = 0; i < m; i++) s.append(el('i', i < n ? 'on' : '')); return s; };
    function equipo(c) {
      const s = M.cuerpo({ ...E, comida: E.fase === 'tarde' ? E.comida : [] }); c.append(el('p', 'no-nota', `${E.fase === 'tarde' ? 'Con lo que comiste hoy' : 'Sin contar la comida'}: ${s.vida} de vida, ${s.aguante} de aguante y ${s.magia} de magia.`));
      c.append(el('h4', '', 'Herramientas'));
      for (const id in M.HERR) {
        const o = M.HERR[id], n = E.tengo[id] || 1, a = M.tarea(id, n), k = M.costeMejora(E, id), mot = M.puede(E, id), f = el('div', 'no-item'), i = el('span', 'no-foto'), x = el('span', 'no-txt'), acc = el('span', 'no-acc'), que = id === 'pico' ? 'Pica una roca' : 'Tala un árbol'; i.append(D.img(D.corta(D.cosa(id, n))));
        x.append(el('b', '', a.nombre + ' '), nivel(n, 4), el('small', '', o.x)); const m = el('small', 'no-mejora', `${que} en ${a.seg} s`); if (k) m.append(el('b', '', ` · mejorado: ${M.tarea(id, n + 1).seg} s`)); else m.append(el('b', '', ' y gasta menos luz')); x.append(m); if (k) x.append(/mesa/.test(mot) ? el('small', 'no-pide', mot) : precio(k));
        if (k && !/mesa/.test(mot)) { const b = boton('Mejorar', 'btn-madera chico', () => { if (M.fabricar(E, id)) { SFX.construir(); AX.vibrar(20); guardar(); campamento2(); } }); b.disabled = !!mot; acc.append(b); } f.append(i, x, acc); c.append(f);
      }
      for (const [t, G, ranura] of [['Arma', M.ARMAS, 'arma'], ['Otra mano', M.MANOS, 'mano'], ['Ropa', M.ROPAS, 'ropa']]) {
        c.append(el('h4', '', t));
        for (const id in G) {
          const o = G[id], n = E.tengo[id] || 0, usa = E.usa[ranura] === id, f = el('div', 'no-item' + (usa ? ' usa' : '')), i = el('span', 'no-foto'); i.append(D.img(ranura === 'ropa' ? D.heroe(id) : D.corta(D.cosa(id, Math.max(1, n))))); if (!n) i.classList.add('sin');
          const x = el('span', 'no-txt'); x.append(el('b', '', o.n + ' ')); if (o.tipo) x.append(el('em', 'no-' + o.tipo, ESTILO[o.tipo])); if (n && id !== 'tela') x.append(nivel(n, M.tope(id))); x.append(el('small', '', o.x)); if (o.esp && ranura === 'arma') x.append(el('small', 'no-hab', `${o.esp}: ${mayus(o.espT)}`)); if (o.acc) x.append(el('small', 'no-hab', `${o.acc}: ${o.accT}`));
          if (ranura === 'arma') { const p = M.potencia(id, Math.max(1, n)), m = el('small', 'no-mejora', `Daño ${p.dano}, ${p.vel} golpes por segundo`); if (n && n < 5) { const p2 = M.potencia(id, n + 1); m.append(el('b', '', ` · mejorado: ${p2.dano} y ${p2.vel}`)); } x.append(m); }
          const mot = M.puede(E, id), k = id === 'tela' ? null : M.costeMejora(E, id), acc = el('span', 'no-acc'); if (k) x.append(/mesa/.test(mot) ? el('small', 'no-pide', mot) : precio(k));
          if (n) { const b = boton(usa ? 'Puesto' : 'Usar', usa ? 'btn-vidrio chico' : 'btn-madera chico', () => { E.usa[ranura] = id; SFX.clic(); guardar(); campamento2(); }); b.disabled = usa; acc.append(b); }
          if (k && !/mesa/.test(mot)) { const b = boton(n ? 'Mejorar' : 'Fabricar', n ? 'btn-vidrio chico' : 'btn-madera chico', () => { if (M.fabricar(E, id)) { if (!n) E.usa[ranura] = id; SFX.construir(); AX.vibrar(20); guardar(); campamento2(); } }); b.disabled = !!mot; acc.append(b); }
          f.append(i, x, acc); c.append(f);
        }
      }
    }
    const campamento2 = () => { const y = cuerpo.scrollTop; campamento(); cuerpo.scrollTop = y; };

    // ---------------------------------------------------------------- comida
    function comer() {
      // El plato empieza como quedó el día anterior. Tocar una comida nunca la quita: eso se hace en el plato.
      pantalla('no-comer'); const ayer = E.comida.filter((id) => M.comida(id) && M.comida(id).fog <= E.obras.fogata).slice(0, 3); let sel = ayer.slice(), dicho = E.dia > 1 && ayer.length === 3 ? 'Ya traes lo de la última vez. Sal así o cambia algo.' : '';
      const plato = el('div', 'no-plato'), barras = el('div', 'no-barras'), rej = el('div', 'no-comidas'), ban = el('p', 'no-banquete'), pie = el('div', 'no-pie'), arriba = el('div', 'no-arriba'); arriba.append(plato, barras, ban);
      const ir = boton('', 'btn-madera', () => { E.comida = sel; M.empezarDia(E); SFX.cuerno(); guardar(); explorar(); }), otra = boton('Volver a lo de la última vez', 'btn-vidrio chico no-repetir', () => { SFX.clic(); sel = ayer.slice(); dicho = ''; pintar(); });
      const filas = [['Vida', 'vida', 220, 'v'], ['Aguante', 'aguante', 180, 'a'], ['Magia', 'magia', 180, 'm']].map(([n, c, m, k]) => { const f = el('div', 'no-barra ' + k), i = el('i'), v = el('b'); f.append(i, el('span', '', n), v); barras.append(f); return (s) => { i.style.width = Math.min(100, s[c] / m * 100) + '%'; v.textContent = String(s[c]); }; }), luz = el('small'); barras.append(luz);
      const suma = (q) => [[q.v, 'de vida'], [q.a, 'de aguante'], [q.m, 'de magia']].filter((x) => x[0]).map((x) => `+${x[0]} ${x[1]}`).join(', ');
      pie.append(boton('Atrás', 'btn-vidrio chico', campamento), ir); ban.setAttribute('role', 'status');
      raiz.append(el('h3', '', 'Tu comida de hoy'), el('p', 'no-nota', 'Tus barras salen de estas 3 comidas. Para cambiar una, quítala del plato y elige otra abajo.'), arriba); if (ayer.length === 3) raiz.append(otra); raiz.append(rej, pie);
      const pintar = () => {
        const s = M.cuerpo({ ...E, comida: sel, dones: [] }), falta = 3 - sel.length; filas.forEach((f) => f(s)); luz.textContent = `Luz para explorar: ${M.energia({ ...E, comida: sel, dones: [] })}`;
        plato.replaceChildren(...[0, 1, 2].map((k) => { const q = M.comida(sel[k]); if (!q) return el('span', 'no-hueco', 'Vacío'); const b = boton('', 'no-hueco lleno', () => { SFX.clic(); sel = sel.filter((x) => x !== q.id); dicho = `Quitaste ${q.n}.`; pintar(); }); b.append(pinta(q.id, 'g'), el('small', '', 'Quitar')); b.setAttribute('aria-label', `Quitar ${q.n} del plato`); return b; }));
        ban.textContent = dicho || (s.banquete === 'g' ? 'Banquete de guerrero: recuperas aguante más rápido.' : s.banquete === 'm' ? 'Banquete de mago: recuperas magia más rápido.' : falta ? 'Tu plato está vacío.' : 'Comida variada: un poco de todo.'); dicho = '';
        rej.replaceChildren(...M.COMIDAS.map((q) => {
          const cerr = q.fog > E.obras.fogata, ya = sel.includes(q.id), b = boton('', 'no-comida', () => { SFX.clic(); if (ya) dicho = 'Ya la llevas. Para quitarla, tócala arriba.'; else if (sel.length > 2) dicho = 'Plato lleno. Quita una arriba para cambiarla.'; else { sel.push(q.id); if (sel.length < 3) dicho = `${q.n}: ${suma(q)}.`; } pintar(); });
          b.setAttribute('aria-pressed', String(ya)); b.disabled = cerr; b.append(pinta(q.id, 'g'), el('b', '', q.n)); if (cerr) b.append(el('small', '', `Fogata nivel ${q.fog}`)); else { const x = el('small'); for (const [k, v] of [['v', q.v], ['a', q.a], ['m', q.m]]) if (v) x.append(el('span', k, '+' + v)); b.append(x); b.setAttribute('aria-label', `${q.n}: ${suma(q)}`); } return b;
        }));
        ir.disabled = falta > 0; ir.textContent = falta === 3 ? 'Elige 3 comidas' : falta === 2 ? 'Elige 2 más' : falta ? 'Elige 1 más' : 'Salir a explorar';
      }; pintar();
    }

    // ---------------------------------------------------------------- mapa del día
    const NOMBRE = { bosque: 'Bosque', roca: 'Rocas', caza: 'Rastro de cabra', ruina: 'Ruina antigua', guarida: 'Guarida', altar: 'Piedras del don', claro: 'Claro', casa: 'Tu refugio' };
    let elegido = -1, ocupado = false;
    function explorar(avisoTxt) {
      pantalla('no-mapa'); musica('calma'); ocupado = false; const luz = el('div', 'no-luz'), rej = el('div', 'no-rejilla'), panel = el('div', 'no-panel'), pie = el('div', 'no-pie');
      const volver = boton('Volver al refugio', 'btn-vidrio', () => { if (ocupado) return; const g = M.volver(E); guardar(); campamento(); const v = Object.values(g).some((x) => x); if (v) AX.toast('Guardaste todo lo que juntaste.'); }); pie.append(volver); raiz.append(luz, rej, panel, pie);
      const pintar = () => {
        luz.replaceChildren(el('span', '', E.energia ? 'Luz del día' : 'Ya anochece')); const s = el('span', 'no-soles'); s.setAttribute('aria-label', `${E.energia} de luz`); for (let i = 0; i < Math.max(E.energiaMax, E.energia); i++) s.append(el('i', i < E.energia ? 'on' : '')); luz.append(s, lista(E.bolsa)); volver.className = E.energia ? 'btn-vidrio' : 'btn-madera'; raiz.style.setProperty('--noche', String(Math.max(0, .55 - E.energia / E.energiaMax * .7)));
        rej.replaceChildren(...E.mapa.map((c, k) => { const b = boton('', 'no-casilla' + (c.v ? '' : ' oculta') + (c.h && c.t !== 'casa' ? ' hecha' : '') + (k === elegido ? ' sel' : ''), () => { if (ocupado || !c.v) return; elegido = k; SFX.clic(); pintar(); }); b.setAttribute('aria-label', c.v ? NOMBRE[c.t] + (c.h && c.t !== 'casa' ? ', ya explorado' : '') : 'Sin explorar'); if (c.v) b.append(D.img(D.casilla(c.t, k % 3))); if (!c.v) b.disabled = true; if (k === (E.donde || M.CASA)) { const h = D.img(D.heroe(E.usa.ropa), 'no-yo'); b.append(h); } return b; }));
        panel.replaceChildren(); const c = E.mapa[elegido];
        if (!c || !c.v) panel.append(el('p', 'no-nota', avisoTxt || 'Toca una casilla iluminada. Cada acción gasta luz, y al acabarse llega la noche.'));
        else if (c.t === 'casa') panel.append(el('b', '', 'Tu refugio'), el('p', 'no-nota', 'Vuelve cuando quieras: lo que juntaste queda a salvo.'));
        else if (c.h) panel.append(el('b', '', NOMBRE[c.t]), el('p', 'no-nota', 'Aquí ya no queda nada por hoy.'));
        else { panel.append(el('b', '', NOMBRE[c.t])); for (const [id, t, g, x] of M.ACC[c.t]) { const b = boton('', 'no-accion', () => hacer(elegido, id)), n = el('span'); n.append(el('b', '', t), el('small', '', x)); const s = el('span', 'no-soles'); const gl = M.luzDe(E, id, g); if (id === 'talar' || id === 'minar') n.lastChild.textContent = `${x}. ${M.faena(E, id).nombre}: ${M.faena(E, id).seg} s`; for (let i = 0; i < gl; i++) s.append(el('i', 'on')); b.append(n, s); b.disabled = E.energia < gl; panel.append(b); } }
      };
      async function hacer(k, id) {
        if (ocupado) return; ocupado = true; let g = 1, seg = 0; if (id === 'cazar') { g = await punteria(panel, id); if (!vivo || !panel.isConnected) return; } else if (id === 'talar' || id === 'minar') { const q = await trabajar(rej, panel, id); g = q.g; seg = q.seg; if (!vivo || !panel.isConnected) return; }
        const r = M.actuar(E, k, id, g); if (!r) { ocupado = false; return; } E.donde = k; guardar();
        if (r.pelea) { avisoTxt = ''; ventana(id === 'cofre' ? '¡Era una trampa!' : 'Asaltas la guarida', [el('p', '', 'Vence a los enemigos y el botín es tuyo:'), lista(r.gana, '+')], [['A pelear', 'btn-madera chico', () => pelear({ tipo: 'dia', lista: r.pelea, gana: r.gana, sem: k * 77 + E.sem })]]); return; }
        if (r.dones) { const L = r.dones.map((d) => { const b = boton('', 'no-accion', () => { E.dones.push(d); v.remove(); SFX.cura(); guardar(); ocupado = false; pintar(); }), n = el('span'); n.append(el('b', '', M.DONES[d][0]), el('small', '', M.DONES[d][1])); b.append(n); return b; }), v = ventana('Elige un don para hoy', L, []); return; }
        SFX.madera(); AX.vibrar(g === 2 ? 25 : 10); if (window.FX) FX.desde(rej.children[k], { n: g === 2 ? 26 : 12, colores: ['#ffd36a', '#fff', '#8ae08a'] }); avisoTxt = ''; elegido = -1; pintar(); const p = el('div', 'no-gana'); p.append(el('b', '', seg ? `${id === 'talar' ? 'Talado' : 'Picado'} en ${seg.toFixed(1)} s` : g === 2 ? '¡Perfecto!' : id === 'cazar' && !g ? 'Casi se escapa' : 'Encontraste'), lista(r.gana, '+')); if (r.animo) p.append(el('small', '', 'Descansaste: +2 de luz')); panel.prepend(p); ocupado = false;
      }
      pintar();
    }
    // Talar y picar: la herramienta golpea sola; tocar cuando el anillo se pone dorado pega doble.
    function trabajar(rej, panel, id) {
      return new Promise((ok) => {
        const F = M.faena(E, id), cv = el('canvas', 'no-faena'), b = boton('¡Golpe!', 'btn-madera', null), bar = el('div', 'no-punteria no-tala'), rel = el('i', 'z'); bar.append(rel); const nota2 = el('p', 'no-nota', 'Toca cuando el anillo se ponga dorado: pega doble.'); panel.replaceChildren(el('b', '', F.nombre), bar, b, nota2); rej.append(cv);
        const g = cv.getContext('2d'), W = 150, vent = Math.min(.24, F.ritmo * .5), red = AX.reducido(), ch = [], tx = []; let vida = F.golpes, t0 = 0, t = 0, c = F.ritmo, golpe = 9, cae = 0, cert = 0, dados = 0, tocado = 0, fin = false, total = 0;
        const tocar = (e) => { e.preventDefault(); if (tocado || cae) return; tocado = c <= vent ? 2 : 1; if (tocado === 2) { AX.vibrar(12); b.classList.add('on'); } }; b.addEventListener('pointerdown', tocar); cv.addEventListener('pointerdown', tocar); b.addEventListener('keydown', (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) tocar(e); });
        const paso = (q) => {
          if (fin || !vivo || !cv.isConnected) return; requestAnimationFrame(paso); if (document.hidden) { t0 = 0; return; } const dt = t0 ? Math.min(.05, (q - t0) / 1000) : 0; t0 = q; t += dt; golpe += dt; let H = 180; const r = cv.getBoundingClientRect(); if (r.width) H = Math.round(W * r.height / r.width); const d = Math.min(2, window.devicePixelRatio || 1) * r.width / W; if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
          if (!cae) { total += dt; c -= dt; if (c <= 0) { const dob = tocado === 2; dados++; if (dob) cert++; vida -= dob ? 2 : 1; golpe = 0; c = F.ritmo; tocado = 0; b.classList.remove('on'); (id === 'talar' ? SFX.madera : SFX.pica)(); AX.vibrar(dob ? 22 : 8); const n = (dob ? 16 : 8) / (red ? 3 : 1); for (let i = 0; i < n; i++) ch.push({ x: 0, y: 0, vx: -30 - Math.random() * 90, vy: -40 - Math.random() * 90, v: .5 + Math.random() * .3, c: id === 'talar' ? ['#e0b27a', '#9a6638', '#6fb45a'][i % 3] : ['#c9d2e0', '#7a8396', '#ffb36a'][i % 3] }); if (dob) tx.push({ v: .7 }); if (vida <= 0) { cae = .001; (id === 'talar' ? SFX.cae : SFX.explota)(); } } }
          else { cae += dt; if (cae > (id === 'talar' ? .95 : .7)) { fin = true; const k = cert / dados; cv.remove(); ok({ g: k >= .6 ? 2 : k >= .25 ? 1 : 0, seg: total }); return; } }
          rel.style.width = Math.max(0, 1 - vida / F.golpes) * 100 + '%'; g.setTransform(d, 0, 0, d, 0, 0); const p = D.trabajo(g, W, H, red ? 1 : t, { acc: id, falta: Math.max(0, vida / F.golpes), golpe, sube: 1 - Math.max(0, c / F.ritmo), cae, ropa: E.usa.ropa, nivel: F.nivel, quieto: red });
          if (!cae) { const oro = c <= vent, R = 6 + c / F.ritmo * 20; g.lineWidth = oro ? 3 : 2; g.strokeStyle = tocado === 2 ? '#fff' : oro ? '#ffe08a' : 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(p.x, p.y, R, 0, 7); g.stroke(); }
          for (let i = ch.length - 1; i >= 0; i--) { const z = ch[i]; z.v -= dt; if (z.v <= 0) { ch.splice(i, 1); continue; } z.vy += 300 * dt; z.x += z.vx * dt; z.y += z.vy * dt; g.fillStyle = z.c; g.fillRect(p.x + z.x, p.y + z.y, 2.5, 2.5); }
          g.textAlign = 'center'; g.font = '700 13px Figtree,sans-serif'; for (let i = tx.length - 1; i >= 0; i--) { const z = tx[i]; z.v -= dt; if (z.v <= 0) { tx.splice(i, 1); continue; } g.globalAlpha = Math.min(1, z.v * 3); g.lineWidth = 3; g.strokeStyle = 'rgba(12,6,24,.85)'; g.strokeText('¡Certero!', p.x, p.y - 44 + z.v * 24); g.fillStyle = '#ffe08a'; g.fillText('¡Certero!', p.x, p.y - 44 + z.v * 24); } g.globalAlpha = 1;
        }; requestAnimationFrame(paso);
      });
    }
    // Barra de punteria: tocar cuando la marca pasa por el centro.
    function punteria(panel, id) {
      return new Promise((ok) => {
        const v = { talar: 1.15, minar: 1.3, cazar: 1.7 }[id], c = .3 + Math.random() * .4, b = el('div', 'no-punteria'), z = el('i', 'z'), z2 = el('i', 'zz'), m = el('i', 'm'); z.style.left = (c - .15) * 100 + '%'; z.style.width = '30%'; z2.style.left = (c - .05) * 100 + '%'; z2.style.width = '10%'; b.append(z, z2, m); const t = boton('¡Ahora!', 'btn-madera', null); panel.replaceChildren(el('b', '', { talar: 'Golpea el tronco en el centro', minar: 'Golpea la veta en el centro', cazar: 'Lanza cuando la cabra esté en el centro' }[id]), b, t);
        let x = 0, t0 = 0, fin = false; const paso = (q) => { if (fin || !b.isConnected) return; const dt = t0 ? Math.min(.05, (q - t0) / 1000) : 0; t0 = q; x += dt * v; const p = x % 2 < 1 ? x % 2 : 2 - x % 2; m.style.left = p * 100 + '%'; b.dataset.p = p; requestAnimationFrame(paso); }; requestAnimationFrame(paso);
        t.addEventListener('pointerdown', cobrar); t.addEventListener('click', cobrar); function cobrar() { if (fin) return; fin = true; const d = Math.abs(Number(b.dataset.p || 0) - c), g = d <= .055 ? 2 : d <= .16 ? 1 : 0; b.classList.add('g' + g); SFX[g ? 'filo' : 'aire'](); setTimeout(() => ok(g), AX.reducido() ? 60 : 260); }
      });
    }

    // ---------------------------------------------------------------- pelea
    const COLOR = { filo: '#ffffff', tierra: '#ffc98a', fuego: '#ff9d4d', quema: '#ff7a3d', hielo: '#9fe8ff', remate: '#ffd36a', flecha: '#ffe8c0', rayo: '#d0b8ff', eco: '#d8b8ff', rebote: '#ffe08a', lobo: '#8ae8ff' };
    function pelear(o) {
      pantalla('no-pelea'); musica(o.tipo === 'jefe' ? 'jefe' : 'noche'); const G = M.Pelea({ E, tipo: o.tipo, jefe: o.jefe, noche: E.dia, lista: o.lista, sem: o.sem || M.hash(E.azar + '|' + E.dia + '|' + E.caidas + o.tipo) }), P = G.P, red = AX.reducido(), hora = o.tipo === 'dia' ? 'tarde' : 'noche', J = M.BICHOS[o.jefe || 'oso'], nivA = E.tengo[E.usa.arma] || 1, nivM = E.tengo[E.usa.mano] || 1, tiempo = o.tipo === 'jefe' ? (o.jefe === 'cuervo' ? 'lluvia' : 'nieve') : ['', 'nieve', 'lluvia', ''][E.dia % 4], rayos = []; let brillo = 0;
      const caja = el('div', 'no-campoB'), cv = el('canvas', 'no-lienzo'), hud = el('div', 'no-hud'), B = {}; cv.setAttribute('aria-label', 'Pelea. Toca el lado del enemigo para atacar.');
      for (const [k, n] of [['v', 'Vida'], ['a', 'Aguante'], ['m', 'Magia']]) { const f = el('div', 'no-barra ' + k), i = el('i'), t = el('b'); f.append(i, el('span', '', n), t); hud.append(f); B[k] = [i, t]; } const est = el('div', 'no-estado'), ola = el('span'), mu = el('span'); est.append(ola, mu); hud.append(est);
      const jf = el('div', 'no-vjefe'), jb = el('i'); jf.append(jb, el('span', '', J.n)); jf.hidden = o.tipo !== 'jefe'; hud.append(jf); caja.append(cv, hud);
      const mandos = el('div', 'no-mandos'), bE = mando(G.A.esp, E.usa.arma), bB = mando('Bloquear', G.M.tipo === 'g' ? E.usa.mano : 'escudo'), bM = mando(G.M.acc, E.usa.mano), bD = mando('Esquivar', 'salto'); bB.classList.add('grande'); mandos.append(bE, bB, bD, bM); raiz.append(caja, mandos);
      function mando(t, k) { const b = boton('', 'no-mando'); b.append(k === 'salto' ? D.img(D.icono('salto')) : D.img(D.corta(D.cosa(k, E.tengo[k] || 1))), el('span', '', t), el('i')); return b; }
      const on = (b, f, s) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (b.setPointerCapture) try { b.setPointerCapture(e.pointerId); } catch { /* sin captura */ } f(); }); if (s) for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(q, s); b.addEventListener('contextmenu', (e) => e.preventDefault()); };
      on(bE, () => G.especial()); on(bM, () => G.mano()); on(bD, () => { bB.classList.remove('on'); G.esquivar(); }); on(bB, () => { G.bloquear(true); bB.classList.add('on'); }, () => { G.bloquear(false); bB.classList.remove('on'); });
      let lado = 0, pide = 0; cv.addEventListener('pointerdown', (e) => { e.preventDefault(); if (pausa) { pausa = false; return; } const r = cv.getBoundingClientRect(); lado = e.clientX - r.left < r.width / 2 ? -1 : 1; pide = .22; hechoAt = true; });
      const mantener = { v: 0 }; cv.addEventListener('pointerdown', () => { mantener.v = 1; }); for (const q of ['pointerup', 'pointercancel', 'pointerleave']) cv.addEventListener(q, () => { mantener.v = 0; });
      const baja = (e) => { const k = e.key.toLowerCase(); if (e.repeat) return; if (k === 'arrowleft' || k === 'a') { lado = -1; pide = .22; mantener.v = 1; } else if (k === 'arrowright' || k === 'd') { lado = 1; pide = .22; mantener.v = 1; } else if (k === ' ') { e.preventDefault(); G.bloquear(true); } else if (k === 'q') G.especial(); else if (k === 'e') G.mano(); else if (k === 's' || k === 'shift' || k === 'arrowdown') G.esquivar(); else return; hechoAt = true; }, sube = (e) => { const k = e.key.toLowerCase(); if (k === ' ') G.bloquear(false); if (['arrowleft', 'a', 'arrowright', 'd'].includes(k)) mantener.v = 0; };
      document.addEventListener('keydown', baja); document.addEventListener('keyup', sube); const oculto = () => { if (document.hidden) { pausa = true; G.bloquear(false); } }; document.addEventListener('visibilitychange', oculto); quitarTeclas = () => { document.removeEventListener('keydown', baja); document.removeEventListener('keyup', sube); document.removeEventListener('visibilitychange', oculto); };

      let pausa = false, t0 = 0, freno = 0, temblor = 0, reloj2 = 0, cartel = null, hechoAt = false, acabado = 0, tj = 0, esc = 1; const chispas = [], textos = [], ondas = []; const LW = 250; let LH = 420;
      const g = cv.getContext('2d'), X = (x, l) => LW / 2 + l * (x * .5 + 18); let sueloY = 250;
      const polvo = (x, y, c, n, f = 90) => { if (red) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = f * (.3 + Math.random()); chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, v: .35 + Math.random() * .4, c }); } };
      const texto = (t, x, y, c, s = 15) => textos.push({ t, x: Math.max(24, Math.min(LW - 24, x)), y, c, s, v: .9 });
      const alto = (e) => (e.b.jefe ? 118 : e.id === 'bruto' ? 84 : 58) * 1.0;
      function sucesos() {
        for (const v of G.ev) { const e = v.e, x = e ? X(e.x, e.l) : LW / 2;
          switch (v.k) {
            case 'ola': if (o.tipo === 'noche') { cartel = { t: `Oleada ${v.n} de ${v.de}`, v: 1.5 }; SFX.cuerno(); } else if (o.tipo === 'jefe') { cartel = { t: `${J.corto} despierta`, v: 1.8 }; SFX.ruge(); } break;
            case 'herir': (SFX[v.q] || SFX.filo)(); texto(String(v.d), x + (Math.random() - .5) * 16, sueloY - alto(e) - 2, v.cr ? '#ffd36a' : COLOR[v.q] || '#fff', v.cr || v.q === 'remate' ? 20 : 15); polvo(x, sueloY - alto(e) * .5, COLOR[v.q] || '#fff', v.cr ? 12 : 6); if (['filo', 'tierra', 'remate'].includes(v.q)) freno = Math.max(freno, v.cr ? .07 : .035); break;
            case 'muere': polvo(x, sueloY - 26, e.id === 'chispa' ? '#8ac8ff' : '#7a5a40', 18, 130); polvo(x, sueloY - 26, '#ffd36a', 6); if (e.id === 'bruto' && o.tipo === 'noche') texto('+1 cuerno', x, sueloY - 96, '#ffd36a', 17); if (e.b.jefe) { temblor = .6; freno = .25; } break;
            case 'aire': SFX.aire(); if (v.lejos && !textos.some((q) => q.f)) { texto('Aún está lejos', LW / 2, sueloY - 84, '#cdbb9c', 14); textos[textos.length - 1].f = 1; } break; case 'corre_tu': SFX.salto(); polvo(LW / 2, sueloY, '#c9b89a', 8); break; case 'ataca': if (G.A.tiro) SFX[{ hielo: 'hielo', fuego: 'fuego', flecha: 'aire', rayo: 'rayo' }[G.A.tiro]](); if (v.rem && !G.A.tiro) temblor = Math.max(temblor, .12); break;
            case 'parada': SFX.parada(); AX.vibrar(35); freno = .13; ondas.push({ x: LW / 2, y: sueloY - 34, r: 8, c: '#ffe08a', v: .4 }); texto('¡Parada perfecta!', LW / 2, sueloY - 92, '#ffe08a', 18); polvo(LW / 2, sueloY - 34, '#ffe08a', 16, 150); break;
            case 'aturde': break; case 'salto': SFX.salto(); polvo(LW / 2, sueloY, '#c9b89a', 6); break; case 'esquiva': SFX.cura(); AX.vibrar(20); texto('¡Esquivado!', LW / 2, sueloY - 92, '#9ff0ff', 17); break; case 'contra': texto('Contragolpe', LW / 2, sueloY - 108, '#ffd36a', 16); break;
            case 'salta': SFX.rayo(); rayos.push({ x: X(v.a.x, v.a.l), y: sueloY - 28, a: X(v.b.x, v.b.l), b: sueloY - 28, v: .2 }); break; case 'rayo': SFX.rayo(); brillo = .16; rayos.push({ x: X(v.x, v.l) + 14, y: 0, a: X(v.x, v.l), b: sueloY - 8, v: .28 }); break; case 'pluma': SFX.aire(); break; case 'bloqueo': SFX.bloqueo(); polvo(LW / 2 + P.lado * 14, sueloY - 30, '#c9d2e0', 6); break; case 'rompe': texto('Guardia rota', LW / 2, sueloY - 88, '#ff8a7a', 16); SFX.dano(); break;
            case 'dano': SFX.dano(); AX.vibrar(45); temblor = .28; texto('-' + v.d, LW / 2, sueloY - 74, '#ff5a5a', 20); polvo(LW / 2, sueloY - 34, '#ff5a5a', 10); break;
            case 'cura': if (v.d >= 3) { SFX.cura(); texto('+' + v.d, LW / 2, sueloY - 78, '#7ff0a0', 17); } break; case 'respiro': cartel = { t: 'La fogata te cura', v: 1.6 }; break;
            case 'explota': SFX.explota(); temblor = .25; ondas.push({ x: X(v.x, v.l), y: sueloY - 24, r: 10, c: '#ff9d4d', v: .45 }); polvo(X(v.x, v.l), sueloY - 24, '#ffb03d', 26, 190); break;
            case 'especial': if (v.a === 'garrote') { SFX.tierra(); temblor = .3; ondas.push({ x: LW / 2, y: sueloY - 2, r: 14, c: '#ffc98a', v: .45 }); } else if (v.a === 'escarcha') { SFX.hielo(); ondas.push({ x: LW / 2, y: sueloY - 24, r: 14, c: '#9fe8ff', v: .6, g: 260 }); polvo(LW / 2, sueloY - 24, '#dff6ff', 30, 220); } else if (v.a === 'hacha') { SFX.filo(); ondas.push({ x: LW / 2, y: sueloY - 26, r: 26, c: '#ffffff', v: .3 }); } else if (v.a === 'arco') { SFX.aire(); for (let i = 0; i < 14; i++) rayos.push({ x: i * 18 + 8, y: -20 - i % 4 * 16, flecha: 1, v: .42 }); } else if (v.a === 'lanza') { SFX.aire(); ondas.push({ x: LW / 2, y: sueloY - 30, l: v.l, linea: 1, c: '#ffffff', v: .25 }); } break;
            case 'mano': if (v.a === 'vara') { SFX.cura(); ondas.push({ x: LW / 2, y: sueloY - 28, r: 10, c: '#6ff0c8', v: .5 }); } else if (v.a === 'cuerno') { SFX.cuerno(); polvo(LW / 2, sueloY - 20, '#8ae8ff', 18); } break;
            case 'burbuja_fin': polvo(LW / 2, sueloY - 28, '#6ff0c8', 14); break; case 'muro': texto('El muro cayó', LW / 2, sueloY - 110, '#ffb36a', 16); SFX.explota(); break;
            case 'ruge': SFX.ruge(); temblor = .5; cartel = { t: e.fase === 3 ? `¡La furia de ${J.corto}!` : `${J.corto} pide ayuda`, v: 1.4 }; break; case 'avisa': cartel = { t: v.txt, v: 1.1, peligro: 1 }; break; case 'corre': SFX.tierra(); break;
            case 'golpe': if (e.b.jefe) { SFX.tierra(); temblor = Math.max(temblor, v.a === 'zarpazo' ? .1 : .35); if (v.a === 'onda' && e.id === 'cuervo') { brillo = .2; SFX.rayo(); rayos.push({ x: LW / 2 + 16, y: 0, a: LW / 2, b: sueloY, v: .3 }); } if (v.a === 'onda') ondas.push({ x, y: sueloY - 2, r: 20, c: '#7ff2ff', v: .5, g: 240 }); } break;
            case 'falta': if (textos.some((q) => q.f)) break; texto(v.q === 'cerca' ? 'Nadie está cerca' : `Sin ${v.q}`, LW / 2, sueloY - 84, '#cdbb9c', 14); textos[textos.length - 1].f = 1; break;
          } } G.ev.length = 0;
      }
      function sprite(c, x, y, s, volteo, ang, dx = 0, dy = 0) { g.save(); g.translate(x + dx, y + dy); if (ang) g.rotate(ang); g.scale(volteo ? -s : s, s); g.drawImage(c, -c.width / 2, -c.height + 2); g.restore(); }
      function dibujar(t) {
        const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); if (!r.width) return; const w = Math.round(r.width * d), h = Math.round(r.height * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } esc = w / LW; LH = h / esc; sueloY = Math.round(LH * .74); g.setTransform(esc, 0, 0, esc, 0, 0); g.imageSmoothingEnabled = false;
        const tx = red ? 0 : temblor * 12 * Math.sin(t * 90), ty = red ? 0 : temblor * 8 * Math.cos(t * 77); g.translate(tx, ty); const lineaS = Math.round(sueloY - 20);
        g.drawImage(D.fondo(125, Math.ceil(LH / 2) + 4, hora, Math.round(lineaS / 2)), -4, -2, 258, (Math.ceil(LH / 2) + 4) * 2.02); if (hora === 'noche') D.aurora(g, LW, lineaS, red ? 1 : t, 1);
        if (brillo > 0) { g.fillStyle = `rgba(210,215,255,${red ? .08 : brillo * 1.6})`; g.fillRect(-10, -10, LW + 20, LH + 20); }
        if (o.tipo !== 'dia') { g.globalAlpha = .96; g.drawImage(D.choza, LW / 2 - 66, lineaS - 96, 132, 107); g.globalAlpha = 1; if (G.muro > 0) for (const x of [-6, 20, 201, 227]) g.drawImage(D.estaca(E.obras.muro), x, lineaS - 26, 29, 42); D.fuego(g, LW / 2 + 48, sueloY + 14, E.obras.fogata, red ? 1 : t); }
        const HX = LW / 2 + P.pl * P.px * .5, corre = P.px > 1 && (P.va || P.golpeT > .16);
        for (const e of G.E) { g.fillStyle = 'rgba(0,0,10,.32)'; g.beginPath(); g.ellipse(X(e.x, e.l), sueloY, 15 * e.b.tam, 4 * Math.min(1.6, e.b.tam), 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(0,0,10,.35)'; g.beginPath(); g.ellipse(HX, sueloY, 16, 4.5, 0, 0, 7); g.fill();
        // jugador
        const f = P.lado, resp = Math.sin(t * 3) * .7, da = Math.min(1, P.golpeT / .22), pega = P.golpeT < .22, ang = E.usa.arma === 'arco' ? (pega ? -.12 : 0) : pega ? (G.A.tipo === 'm' ? -.25 : 1) * Math.sin(da * 3.14) * 1.5 : .18, av = pega && !G.A.tiro ? Math.sin(da * 3.14) * 9 : 0, herido = P.dolor < .16;
        const inv = P.inv > 0 ? Math.sin((1 - P.inv / .42) * 3.14) : 0; g.save(); if (inv) g.globalAlpha = .6; g.translate(HX + f * av - (herido ? f * 4 : 0) - f * inv * 20, sueloY + resp - inv * 15 - (corre ? Math.abs(Math.sin(t * 24)) * 4 : 0)); if (P.va) g.rotate(P.pl * .16); if (inv) g.rotate(-f * inv * .35); g.scale(f, 1); const arma = D.cosa(E.usa.arma, nivA), otra = D.cosa(E.usa.mano, nivM), S = 1.12;
        const guardia = P.guardia; g.save(); g.translate(-13 * S, -18 * S); g.rotate(-.15); if (!guardia) g.drawImage(otra, -24 * .8, -40 * .8, 48 * .8, 56 * .8); g.restore();
        if (herido) g.filter = 'brightness(1.9) saturate(.6)'; g.drawImage(D.heroe(E.usa.ropa), -24 * S, -58 * S, 48 * S, 60 * S); g.filter = 'none';
        g.save(); g.translate(12 * S, -20 * S); g.rotate(G.A.tipo === 'g' && E.usa.arma === 'lanza' ? (pega ? 1.45 : .5) : ang); if (E.usa.arma === 'lanza' && pega) g.translate(0, -Math.sin(da * 3.14) * 16); g.drawImage(arma, -24 * S, -40 * S, 48 * S, 56 * S); g.restore();
        if (guardia) { const k = P.tG >= 0 && P.tG <= G.M.ventana; g.save(); g.translate(17 * S, -22 * S); if (k) { g.shadowColor = '#ffe08a'; g.shadowBlur = 14 * esc; } g.drawImage(G.M.tipo === 'g' ? otra : arma, -24, -36, 48, 56); g.restore(); } g.restore();
        if (pega && !G.A.tiro && E.usa.arma !== 'lanza') { const R = (P.remate ? 46 : 38) + nivA * 1.5; g.save(); g.translate(HX + f * 12, sueloY - 26); g.scale(f, 1); g.globalAlpha = (1 - da) * .85; g.strokeStyle = P.remate ? '#ffd36a' : ['#ffffff', '#ffffff', '#cfe6ff', '#8ff4ff', '#ffc45a'][nivA - 1]; g.lineWidth = P.remate ? 9 : 5 + nivA * .5; g.beginPath(); g.arc(0, 0, R, -1.5 + da * .5, -1.2 + da * 2.1); g.stroke(); g.restore(); }
        if (P.burbuja > 0) { g.strokeStyle = 'rgba(111,240,200,.9)'; g.fillStyle = 'rgba(111,240,200,.16)'; g.lineWidth = 2; g.beginPath(); g.arc(HX, sueloY - 30, 40 + Math.sin(t * 5) * 1.5, 0, 7); g.fill(); g.stroke(); }
        if (G.lobo) { const q = G.lobo, c = D.bicho('lobo'); g.globalAlpha = Math.min(1, q.t); sprite(c, X(q.x, q.l) - q.l * 8, sueloY + 2, .95, q.l > 0, 0, q.golpeT < .15 ? q.l * 8 : 0, -Math.abs(Math.sin(t * 9)) * 2); g.globalAlpha = 1; }
        // enemigos
        for (const e of [...G.E].sort((a, b) => b.x - a.x)) {
          const pre = e.est === 'prepara', k = pre ? 1 - e.tEst / e.prep : 0, c = D.bicho(e.id, pre || e.est === 'corre' || e.est === 'lanza' || e.fase === 3), s = e.b.jefe ? 1.45 : e.id === 'bruto' ? 1.5 : e.id === 'chispa' ? .95 : 1.08, x = X(e.x, e.l) + (e.b.jefe ? e.l * 14 : 0), anda = e.atu > 0 ? 0 : Math.sin(e.t * 9 + e.sem), dx = pre ? e.l * k * 7 : e.est === 'descansa' && e.tEst > e.b.cd * .82 ? -e.l * 11 : 0, vuela = e.id === 'cuervo' && ['retira', 'lanza', 'corre'].includes(e.est), dy = (vuela ? -26 + Math.sin(t * 11) * 5 : e.id === 'chispa' ? -14 + Math.sin(t * 3 + e.sem) * 4 : -Math.abs(anda) * 2.2) - (e.est === 'ruge' ? 6 : 0);
          if (e.luz < .09) g.filter = e.b.jefe ? 'brightness(1.3)' : 'brightness(2.2)'; else if (e.frio > 0) g.filter = 'hue-rotate(150deg) saturate(1.4) brightness(1.15)'; sprite(c, x, sueloY + 2, s, e.l < 0, (e.atu > 0 ? Math.sin(t * 12) * .06 : anda * .03) * e.l, dx, dy); g.filter = 'none'; const y = sueloY - alto(e) + dy;
          if (!e.b.jefe && e.vida < e.max) { g.fillStyle = 'rgba(8,4,16,.75)'; g.fillRect(x - 15, y - 2, 30, 4); g.fillStyle = '#ff6a5a'; g.fillRect(x - 14, y - 1, 28 * Math.max(0, e.vida / e.max), 2); }
          if (e.atu > 0) for (let i = 0; i < 3; i++) { g.fillStyle = '#ffe08a'; g.fillRect(x + Math.cos(t * 5 + i * 2.1) * 14 - 2, y - 7 + Math.sin(t * 5 + i * 2.1) * 4, 4, 4); }
          if (pre) { const yy = Math.max(70, y - 16), listo = e.tEst <= G.M.ventana, R = 7 + Math.max(0, e.tEst / e.prep) * 18; g.lineWidth = 2.6; g.strokeStyle = listo ? '#ffe08a' : 'rgba(255,110,90,.95)'; g.beginPath(); g.arc(x, yy, R, 0, 7); g.stroke(); g.fillStyle = listo ? '#ffe08a' : '#ff5a4a'; g.beginPath(); g.arc(x, yy, 7, 0, 7); g.fill(); g.fillStyle = '#1a0a14'; g.fillRect(x - 1.2, yy - 4, 2.4, 5); g.fillRect(x - 1.2, yy + 2.2, 2.4, 2.2); }
        }
        for (const q of G.tiros) { const x = X(q.x, q.l), y = sueloY - 30, c = q.mio ? COLOR[q.q === 'bola' ? 'fuego' : q.q] : '#ff8a6a', R = q.q === 'bola' ? 8 : 4.5; const l = g.createRadialGradient(x, y, 0, x, y, R * 3); l.addColorStop(0, c); l.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = l; g.fillRect(x - R * 3, y - R * 3, R * 6, R * 6); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff'; g.fillRect(x - R / 2, y - R / 2, R, R); if (!q.mio) { const f2 = (q.x - 14) / q.v; if (f2 < G.M.ventana) { g.strokeStyle = '#ffe08a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 10, 0, 7); g.stroke(); } } }
        for (const q of rayos) { if (q.flecha) { const y = q.y + (1 - q.v / .42) * (sueloY + 30); g.fillStyle = '#ffe8c0'; g.fillRect(q.x, Math.min(sueloY - 8, y), 1.6, 13); g.fillStyle = '#fff'; g.fillRect(q.x - 1, Math.min(sueloY + 4, y + 12), 3.6, 3); continue; } for (const [an, co] of [[6, 'rgba(160,120,255,.5)'], [2, '#ffffff']]) { g.globalAlpha = Math.min(1, q.v * 6); g.strokeStyle = co; g.lineWidth = an; g.beginPath(); g.moveTo(q.x, q.y); for (let i = 1; i < 7; i++) { const k = i / 7, z = Math.sin(i * 12.9 + q.a) * 9; Math.abs(q.b - q.y) > 40 ? g.lineTo(q.x + (q.a - q.x) * k + z, q.y + (q.b - q.y) * k) : g.lineTo(q.x + (q.a - q.x) * k, q.y + (q.b - q.y) * k + z); } g.lineTo(q.a, q.b); g.stroke(); } g.globalAlpha = 1; }
        D.clima(g, LW, LH, sueloY, tiempo, red ? 1 : t);
        for (const q of ondas) { const k = 1 - q.v / .5; g.globalAlpha = Math.max(0, q.v * 2); g.strokeStyle = q.c; g.lineWidth = 3; g.beginPath(); if (q.linea) { g.moveTo(q.x, q.y); g.lineTo(q.x + q.l * 150, q.y); } else g.ellipse(q.x, q.y, q.r + (q.g || 120) * Math.max(0, k) * .6, (q.r + (q.g || 120) * Math.max(0, k) * .6) * .5, 0, 0, 7); g.stroke(); } g.globalAlpha = 1;
        for (const q of chispas) { g.globalAlpha = Math.min(1, q.v * 3); g.fillStyle = q.c; g.fillRect(q.x, q.y, 2.6, 2.6); } g.globalAlpha = 1;
        g.textAlign = 'center'; for (const q of textos) { g.globalAlpha = Math.min(1, q.v * 2.4); g.font = `700 ${q.s}px Figtree,sans-serif`; g.lineWidth = 3.4; g.strokeStyle = 'rgba(12,6,24,.85)'; g.strokeText(q.t, q.x, q.y); g.fillStyle = q.c; g.fillText(q.t, q.x, q.y); } g.globalAlpha = 1;
        if (P.vida < P.max * .3) { const v = g.createRadialGradient(LW / 2, LH / 2, LH * .3, LW / 2, LH / 2, LH * .7); v.addColorStop(0, 'rgba(255,30,30,0)'); v.addColorStop(1, `rgba(255,30,30,${.28 + Math.sin(t * 5) * .08})`); g.fillStyle = v; g.fillRect(-10, -10, LW + 20, LH + 20); }
        if (cartel) { g.globalAlpha = Math.min(1, cartel.v * 3); g.font = '600 22px Grenze,serif'; g.lineWidth = 5; g.strokeStyle = 'rgba(12,6,24,.85)'; const y = Math.max(132, LH * .36); g.strokeText(cartel.t, LW / 2, y); g.fillStyle = cartel.peligro ? '#ff9a7a' : '#ffe6b0'; g.fillText(cartel.t, LW / 2, y); g.globalAlpha = 1; }
        const ay = ayuda(); if (ay) { g.font = '600 11.5px Figtree,sans-serif'; const a = g.measureText(ay).width + 22; g.fillStyle = 'rgba(12,6,24,.8)'; g.beginPath(); g.roundRect(LW / 2 - a / 2, LH - 34, a, 25, 12); g.fill(); g.fillStyle = '#fff'; g.fillText(ay, LW / 2, LH - 17); }
        if (pausa) { g.fillStyle = 'rgba(8,4,18,.6)'; g.fillRect(-10, -10, LW + 20, LH + 20); g.fillStyle = '#ffe6b0'; g.font = '600 21px Grenze,serif'; g.fillText('En pausa: toca para seguir', LW / 2, LH * .45); }
      }
      function ayuda() { if (E.noches > 1 || E.jefes) return ''; if (!hechoAt) return 'Toca el lado del enemigo: corres y le pegas'; if (G.paradas < 1) return 'Bloquea cuando el anillo se vuelva dorado'; if (P.cdE <= 0 && G.t < 40) return `Prueba «${G.A.esp}»`; if (!G.esquivas && G.t > 25) return 'Esquiva y tu siguiente golpe pega más'; return ''; }
      function marcador() {
        for (const [k, a, b] of [['v', P.vida, P.max], ['a', P.ag, P.agMax], ['m', P.mg, P.mgMax]]) { B[k][0].style.width = a / b * 100 + '%'; const t = String(Math.ceil(a)); if (B[k][1].textContent !== t) B[k][1].textContent = t; }
        const t = o.tipo === 'noche' ? `Oleada ${Math.max(1, G.ola + 1)} de 3` : o.tipo === 'dia' ? 'Pelea corta' : `${Math.floor(G.t)} s`; if (ola.textContent !== t) ola.textContent = t; const m = G.muro > 0 ? `Muro ${Math.ceil(G.muro)}` : ''; if (mu.textContent !== m) mu.textContent = m;
        const j = G.E.find((e) => e.b.jefe); if (o.tipo === 'jefe') jb.style.width = (j ? j.vida / j.max * 100 : G.ola < 0 ? 100 : 0) + '%';
        for (const [b, cd, tot, gas, tipo] of [[bE, P.cdE, 5, G.A.espG, G.A.tipo], [bM, P.cdM, G.M.esp, G.M.gasto, G.M.tipo], [bD, P.cdD, 1, 14, 'g']]) { b.lastChild.style.transform = `scaleY(${Math.min(1, cd / tot)})`; b.classList.toggle('sin', (tipo === 'm' ? P.mg : P.ag) < gas); }
      }
      const paso = (q) => {
        if (!vivo || !cv.isConnected) return; raf = requestAnimationFrame(paso); const dt = Math.min(.05, t0 ? (q - t0) / 1000 : 0); t0 = q; tj += dt; if (!pausa) {
          if (freno > 0) freno -= dt; else { reloj2 += dt; let n = 0; while (reloj2 >= 1 / 60 && n++ < 4) { reloj2 -= 1 / 60; if (pide > 0) { pide -= 1 / 60; if (G.atacar(lado)) pide = 0; } else if (mantener.v && !P.guardia) G.atacar(lado); G.paso(1 / 60); } if (n >= 4) reloj2 = 0; }
          sucesos(); temblor = Math.max(0, temblor - dt); brillo = Math.max(0, brillo - dt); if (cartel && (cartel.v -= dt) <= 0) cartel = null;
          for (const L of [chispas, textos, ondas, rayos]) for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; c.v -= dt; if (c.v <= 0) { L.splice(i, 1); continue; } if (L === chispas) { c.vy += 320 * dt; c.x += c.vx * dt; c.y += c.vy * dt; } else if (L === textos) c.y -= 32 * dt; }
          if (G.fin && !acabado) { acabado = 1; G.bloquear(false); musica(null); SFX[G.fin === 'gana' ? 'gana' : 'pierde'](); cartel = { t: G.fin === 'gana' ? (o.tipo === 'noche' ? '¡Amanece!' : '¡Victoria!') : 'Caíste', v: 1.6 }; setTimeout(() => { if (vivo && cv.isConnected) terminar(o, G); }, 1500); }
        } dibujar(red ? 1 + tj * .4 : tj); marcador();
      };
      pelea = G; raf = requestAnimationFrame(paso); limpiar = () => { pelea = null; musica(null); };
    }
    let pelea = null;
    function terminar(o, G) {
      E.bajas += G.bajas; E.paradas += G.paradas; const gana = G.fin === 'gana', pie = [el('p', 'no-nota', `${G.bajas} enemigos vencidos y ${G.paradas} ${G.paradas === 1 ? 'parada perfecta' : 'paradas perfectas'}.`)];
      if (gana && o.tipo === 'dia') { M.meter(E, o.gana); guardar(); explorar(); ventana('¡Venciste!', [lista(o.gana, '+')], [['Seguir', 'btn-madera chico']]); return; }
      if (gana && o.tipo === 'noche') { const z = { ...G.botin }; M.amanecer(E, z); guardar(); campamento(); if (window.FX) FX.desde(raiz.firstChild, { n: 30, arriba: true }); ventana(`Aguantaste la noche ${E.noches}`, [lista(z, '+'), ...pie, el('p', 'no-nota', E.mats.cuerno >= 3 ? 'Ya tienes 3 cuernos: esta tarde puedes invocar al guardián.' : `Te ${3 - E.mats.cuerno === 1 ? 'falta 1 cuerno' : `faltan ${3 - E.mats.cuerno} cuernos`} para invocar al guardián.`)], [['Seguir', 'btn-madera chico']]); return; }
      if (gana) {
        const q = o.jefe || 'oso', j = M.BICHOS[q], r = M.vencer(E, q, G.t), n = E.vence[q]; M.amanecer(E, {}); E.noches--; guardar(); campamento(); if (AX.confeti) AX.confeti();
        ventana(`¡Venciste a ${j.corto}!`, [D.img(D.bicho(q), 'no-trofeo'), el('p', 'no-tiempo', `Lo lograste en ${Math.round(G.t)} segundos.` + (r.mejora ? ` ¡Nuevo récord! Antes: ${r.antes} s.` : r.antes ? ` Tu récord: ${E.record[q]} s.` : '')), lista(r.gana, '+'), ...pie, el('p', 'no-nota', q === 'oso' ? (n === 1 ? 'Con su garra subes un arma al nivel 5. Y ahora puedes invocar a Hrafna, la cuerva de tormenta.' : 'Cada vez vuelve más fuerte. Mejora tu arma y bate tu récord.') : 'Con su pluma subes tu escudo o tu ropa al nivel 4.')], [['Seguir', 'btn-madera chico']]); return;
      }
      const z = M.caer(E, o.tipo === 'dia'); guardar(); campamento(); const con = G.paradas ? 'Come más vida o mejora el muro antes de la próxima noche.' : 'Bloquea justo cuando el anillo se pone dorado: aturde al enemigo y recuperas aguante.';
      ventana('Despiertas en tu refugio', [el('p', '', Object.keys(z).length ? 'Perdiste parte de los materiales:' : 'No perdiste nada.'), lista(z, '-'), el('p', 'no-nota', 'Tu refugio, tu equipo y tus cuernos siguen contigo. ' + con)], [['Intentar otra vez', 'btn-madera chico']]);
    }

    if (!E) inicio(); else if (E.fase === 'dia' && E.mapa) explorar('Sigues donde te quedaste.'); else campamento();
    return { destruir() { vivo = false; cancelAnimationFrame(raf); musica(null); if (quitarTeclas) quitarTeclas(); cuerpo.classList.remove('no-cuerpo'); if (E && E.comida.length) guardar(); }, _E: () => E, _G: () => pelea, _ir: { campamento, explorar, comer, pelear }, _pon: (x) => { E = x; guardar(); } };
  }
  window.TierrasNorte = { crear, resumen, mejor: () => { const E = leer(); if (!E) return 'Sin jugar'; return E.jefes ? `${E.jefes} ${E.jefes === 1 ? 'guardián vencido' : 'guardianes vencidos'} · ${E.noches} noches` : `${E.noches} ${E.noches === 1 ? 'noche aguantada' : 'noches aguantadas'}`; } };
})();
