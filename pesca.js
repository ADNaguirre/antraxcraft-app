// Pesca de Antrax: lanza la caña, espera a que pique y pulsa en el momento justo para sacar al pez.
// 16 especies con rareza; la colección y las capturas se guardan en localStorage "antrax.pesca".
(() => {
  'use strict';
  const { el } = AX;
  // peso = qué tan común es; zona = tamaño de la zona verde (más rara = más difícil); vel = velocidad del indicador
  const PECES = [
    { id: 'carpa', nombre: 'Carpa', rareza: 'Común', peso: 30, zona: 0.30, vel: 0.9, color: '#c9a45e' },
    { id: 'salmon', nombre: 'Salmón', rareza: 'Común', peso: 28, zona: 0.28, vel: 1.0, color: '#ff8a6a' },
    { id: 'bacalao', nombre: 'Bacalao', rareza: 'Común', peso: 28, zona: 0.28, vel: 1.0, color: '#d9c7a0' },
    { id: 'trucha', nombre: 'Trucha', rareza: 'Común', peso: 24, zona: 0.26, vel: 1.05, color: '#8fc6a0' },
    { id: 'sardina', nombre: 'Sardina', rareza: 'Común', peso: 22, zona: 0.26, vel: 1.1, color: '#9fb6c9' },
    { id: 'pargo', nombre: 'Pargo rojo', rareza: 'Poco común', peso: 14, zona: 0.22, vel: 1.2, color: '#ff5e5e' },
    { id: 'tropical', nombre: 'Pez tropical', rareza: 'Poco común', peso: 14, zona: 0.22, vel: 1.2, color: '#ffb347' },
    { id: 'globo', nombre: 'Pez globo', rareza: 'Poco común', peso: 12, zona: 0.2, vel: 1.25, color: '#e8d46a' },
    { id: 'anguila', nombre: 'Anguila eléctrica', rareza: 'Poco común', peso: 11, zona: 0.2, vel: 1.3, color: '#6ad6a8' },
    { id: 'atun', nombre: 'Atún gigante', rareza: 'Raro', peso: 7, zona: 0.16, vel: 1.45, color: '#4d7cff' },
    { id: 'pezespada', nombre: 'Pez espada', rareza: 'Raro', peso: 6, zona: 0.15, vel: 1.5, color: '#46d6e0' },
    { id: 'raya', nombre: 'Raya manta', rareza: 'Raro', peso: 5, zona: 0.14, vel: 1.55, color: '#8f6bff' },
    { id: 'tiburon', nombre: 'Tiburón', rareza: 'Épico', peso: 3, zona: 0.12, vel: 1.75, color: '#7f8fa6' },
    { id: 'guardian', nombre: 'Guardián del océano', rareza: 'Épico', peso: 2.5, zona: 0.11, vel: 1.85, color: '#3ad0c0' },
    { id: 'dorado', nombre: 'Pez dorado de Antrax', rareza: 'Legendario', peso: 1.2, zona: 0.09, vel: 2.1, color: '#ffd36a' },
    { id: 'kraken', nombre: 'Cría de kraken', rareza: 'Legendario', peso: 0.8, zona: 0.08, vel: 2.3, color: '#a0309e' }
  ];
  const base = () => ({ capturas: 0, perdidos: 0, vistos: {}, mejor: {} });
  const leer = () => Object.assign(base(), AX.leer('pesca', null) || {});
  const guardar = (d) => AX.guardar('pesca', d);
  function resumen() { const d = leer(); return { pecesPesca: d.capturas || 0, especiesPesca: Object.keys(d.vistos || {}).length }; }
  const elegir = (rr) => { const T = PECES.reduce((a, p) => a + p.peso, 0); let x = rr() * T; for (const p of PECES) { x -= p.peso; if (x <= 0) return p; } return PECES[0]; };
  const forma = (color, grande) => {
    const s = el('span', 'pz-pez' + (grande ? ' grande' : '')); s.style.setProperty('--c', color); s.innerHTML = '<i></i><b></b>'; return s;
  };

  function crear(cuerpo, marco) {
    const Son = window.Atrapagemas ? window.Atrapagemas.Son : null;
    const sfx = (f, d, t, v, f2) => { if (Son && Son.tono && !Son.mudo()) { Son.abrir(); Son.tono(f, d, t, v, f2); } };
    const rr = AX.rng((Date.now() ^ 0x5eed) | 1);
    let d = leer(), vivo = true, fase = 'espera', pez = null, timer = 0, raf = 0, pos = 0, dir = 1, tPica = 0, tNota = 0;

    const raiz = el('div', 'pesca'); cuerpo.append(raiz);
    const cab = el('div', 'pz-cab'), cuenta = el('span', 'pz-cuenta'), tabs = el('div', 'pz-tabs');
    const bPescar = el('button', 'chip', 'Pescar'), bColeccion = el('button', 'chip', 'Colección');
    for (const b of [bPescar, bColeccion]) b.type = 'button'; tabs.append(bPescar, bColeccion); cab.append(cuenta, tabs);
    const agua = el('div', 'pz-agua'), flotador = el('span', 'pz-flotador'), olas = el('canvas', 'pz-escena'); const pararAgua = window.FX ? FX.agua(olas, () => fase) : () => undefined;
    const texto = el('p', 'pz-texto', ''); agua.append(olas);
    const barra = el('div', 'pz-barra'), zonaEl = el('span', 'pz-zona'), cursor = el('span', 'pz-cursor'); barra.append(zonaEl, cursor); barra.hidden = true;
    const accion = el('button', 'btn-madera pz-accion', 'Lanzar la caña'); accion.type = 'button';
    const resultado = el('div', 'pz-resultado'); resultado.hidden = true;
    const vistaPesca = el('div', 'pz-vista'); vistaPesca.append(agua, texto, barra, accion, resultado);
    const vistaCol = el('div', 'pz-col'); vistaCol.hidden = true;
    raiz.append(cab, vistaPesca, vistaCol);

    function pintarCuenta() { const r = resumen(); cuenta.textContent = `${r.pecesPesca} peces · ${r.especiesPesca}/${PECES.length} especies`; marco.info(`${r.especiesPesca}/${PECES.length}`); }
    function estado(f, t, boton) {
      fase = f; texto.textContent = t; accion.textContent = boton; flotador.className = 'pz-flotador' + (f === 'espera' ? ' agua' : f === 'pica' ? ' pica' : '');
      barra.hidden = f !== 'tension'; resultado.hidden = f !== 'fin'; accion.disabled = false;
    }
    function reiniciar() { clearTimeout(timer); resultado.replaceChildren(); estado('reposo', 'Lanza la caña y espera a que pique.', 'Lanzar la caña'); }
    function lanzar() {
      estado('espera', 'Esperando… no pulses todavía.', 'Esperando'); accion.disabled = true; sfx(300, 0.12, 'triangle', 0.04, 160);
      pez = elegir(rr);
      timer = setTimeout(() => { if (!vivo) return; estado('pica', '¡Pica! ¡Pulsa ya!', '¡Recoger!'); tPica = performance.now(); sfx(740, 0.12, 'square', 0.05, 900); AX.vibrar && AX.vibrar(20);
        timer = setTimeout(() => { if (fase === 'pica') perder('Se soltó. Pulsa más rápido cuando pique.'); }, 1200); }, 1500 + rr() * 3200);
    }
    function recoger() {
      clearTimeout(timer);
      if (fase === 'espera') { perder('Tiraste muy pronto y se asustó.'); return; }
      if (fase !== 'pica') return;
      estado('tension', 'Pulsa cuando la marca esté en la zona verde.', 'Tirar');
      const ancho = pez.zona, ini = 0.1 + rr() * (0.8 - ancho);
      zonaEl.style.left = (ini * 100) + '%'; zonaEl.style.width = (ancho * 100) + '%'; zonaEl.dataset.i = ini; zonaEl.dataset.a = ancho;
      pos = 0; dir = 1; tNota = performance.now(); sfx(500, 0.08, 'triangle', 0.04, 600);
    }
    function tirar() {
      const ini = Number(zonaEl.dataset.i), a = Number(zonaEl.dataset.a);
      if (pos >= ini && pos <= ini + a) capturar(); else perder('Se escapó. Casi lo tenías.');
    }
    function capturar() {
      d = leer(); d.capturas++; const nuevo = !d.vistos[pez.id]; d.vistos[pez.id] = (d.vistos[pez.id] || 0) + 1;
      const largo = Math.round((20 + rr() * 60) * (1 + PECES.indexOf(pez) * 0.12)); if (!d.mejor[pez.id] || largo > d.mejor[pez.id]) d.mejor[pez.id] = largo;
      guardar(d); window.dispatchEvent(new Event('trofeos-cambio')); pintarCuenta();
      sfx(660, 0.2, 'triangle', 0.06, 990); AX.vibrar && AX.vibrar([20, 40, 20]);
      estado('fin', '', 'Seguir pescando'); resultado.replaceChildren();
      resultado.append(forma(pez.color, true), el('h3', '', nuevo ? `¡Nueva especie: ${pez.nombre}!` : pez.nombre), el('p', 'ag-sub', `${pez.rareza} · ${largo} cm${nuevo ? '' : ' · ya tenías ' + (d.vistos[pez.id] - 1)}`));
      texto.textContent = '¡Lo atrapaste!'; if (window.FX) FX.desde(agua, { n: pez.peso < 4 ? 70 : pez.peso < 10 ? 40 : 22, colores: [pez.color, '#d8f4ff', '#ffffff'], arriba: true, fuerza: 340, vida: 1 });
    }
    function perder(msg) {
      d = leer(); d.perdidos = (d.perdidos || 0) + 1; guardar(d);
      estado('fin', msg, 'Intentar de nuevo'); resultado.replaceChildren(); sfx(180, 0.25, 'sawtooth', 0.05, 90);
    }
    accion.addEventListener('click', () => {
      if (fase === 'reposo' || fase === 'fin') { reiniciar(); lanzar(); } else if (fase === 'pica') recoger(); else if (fase === 'tension') tirar();
    });
    agua.addEventListener('click', () => { if (fase === 'espera') recoger(); else if (fase === 'pica') recoger(); else if (fase === 'tension') tirar(); });
    const tecla = (e) => { if (e.key === ' ' && !(e.target && /input|textarea/i.test(e.target.tagName))) { e.preventDefault(); accion.click(); } };
    window.addEventListener('keydown', tecla);

    function bucle(t) {
      if (!vivo) return;
      if (fase === 'tension') {
        const dt = Math.min(0.05, (t - (bucle.u || t)) / 1000); pos += dir * dt * pez.vel * 0.85;
        if (pos >= 1) { pos = 1; dir = -1; } else if (pos <= 0) { pos = 0; dir = 1; }
        cursor.style.left = (pos * 100) + '%';
        if (t - tNota > 9000) perder('Se cansó de esperar y soltó el anzuelo.');
      }
      bucle.u = t; raf = requestAnimationFrame(bucle);
    }
    function pintarColeccion() {
      d = leer(); vistaCol.replaceChildren();
      vistaCol.append(el('p', 'ag-sub', `Has descubierto ${Object.keys(d.vistos).length} de ${PECES.length} especies. ${d.capturas} capturas en total.`));
      const g = el('div', 'pz-rejilla');
      for (const p of PECES) {
        const v = d.vistos[p.id], c = el('div', 'pz-ficha' + (v ? '' : ' oculta'));
        c.append(forma(v ? p.color : '#3a3250'), el('strong', '', v ? p.nombre : '???'), el('small', '', v ? `${p.rareza} · ×${v} · máx. ${d.mejor[p.id] || 0} cm` : p.rareza));
        g.append(c);
      }
      vistaCol.append(g);
    }
    const pestana = (col) => { vistaPesca.hidden = col; vistaCol.hidden = !col; bPescar.setAttribute('aria-pressed', String(!col)); bColeccion.setAttribute('aria-pressed', String(col)); if (col) pintarColeccion(); };
    bPescar.addEventListener('click', () => pestana(false)); bColeccion.addEventListener('click', () => pestana(true));
    pintarCuenta(); reiniciar(); pestana(false); raf = requestAnimationFrame(bucle);
    return {
      destruir() { vivo = false; pararAgua(); clearTimeout(timer); cancelAnimationFrame(raf); window.removeEventListener('keydown', tecla); window.dispatchEvent(new Event('trofeos-cambio')); },
      _fase: () => fase, _lanzar: () => accion.click(), _forzar: (id) => { pez = PECES.find((p) => p.id === id); }, _pos: (v) => { pos = v; }, _datos: () => leer()
    };
  }
  window.PescaAntrax = { crear, resumen, PECES, mejor: () => { const r = resumen(); return r.pecesPesca ? `${r.pecesPesca} peces · ${r.especiesPesca}/${PECES.length} especies` : 'Sin jugar'; } };
})();
