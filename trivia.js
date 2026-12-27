// Trivia de Antrax: preguntas de Minecraft con tiempo, vidas, dificultad creciente y comodines.
// Banco de preguntas en trivia_datos.js. Progreso en localStorage "antrax.trivia2".
(() => {
  'use strict';
  const { el } = AX;
  const VIDAS = 3, TOTAL_RONDA = 15;
  const RANGOS = [[0, 'Aldeano'], [10, 'Aprendiz'], [40, 'Minero'], [100, 'Aventurero'], [200, 'Maestro constructor'], [400, 'Sabio de Antrax']];
  const NIV = ['', 'Fácil', 'Medio', 'Difícil'];
  const preguntas = () => (window.TRIVIA_PREGUNTAS || []).map((q) => ({ tipo: q[0], dif: q[1], cat: q[2], texto: q[3], resp: q[4], malas: q[0] === 'o' ? q[5] : null, dato: q[0] === 'o' ? q[6] : q[5], id: String(AX.hash ? AX.hash(q[3]) : q[3]) }));

  const base = () => ({ mej: 0, cor: 0, rach: 0, perf: 0, partidas: 0, v: {} });
  const leer = () => { const d = AX.leer('trivia2', null) || base(); d.v = d.v || {}; return d; };
  const guardar = (d) => AX.guardar('trivia2', d);
  const rangoDe = (cor) => { let r = RANGOS[0]; for (const x of RANGOS) if (cor >= x[0]) r = x; return r[1]; };
  function resumen() {
    const d = leer();
    return { puntosTrivia: d.mej, correctasTrivia: d.cor, rachaTrivia: d.rach, perfectosTrivia: d.perf, dominadasTrivia: Object.values(d.v).filter((x) => x.c > 0).length };
  }
  const mezclar = (a, rr) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const normal = (s) => String(s).trim().replace(/[.\s]/g, '');

  function crear(cuerpo, marco) {
    const rr = AX.rng(Date.now() | 1);
    const Q = preguntas();
    const raiz = el('div', 'trv'); cuerpo.append(raiz);
    let vivo = true, datos = leer(), R = null, tmr = 0;

    function pantallaMenu() {
      clearInterval(tmr); R = null; raiz.replaceChildren(); marco.info(''); datos = leer();
      const r = rangoDe(datos.cor), sig = RANGOS.find((x) => x[0] > datos.cor);
      const caja = el('div', 'trv-menu');
      caja.append(el('h3', '', 'Trivia de Antrax'), el('p', 'ag-sub', `${Q.length} preguntas de Minecraft: opciones, verdadero o falso, cifras y recetas. Tienes ${VIDAS} errores permitidos y tiempo para cada respuesta.`));
      const rango = el('div', 'trv-rango'); rango.append(el('strong', '', r), el('span', '', sig ? `${datos.cor} aciertos · próximo rango a los ${sig[0]}` : `${datos.cor} aciertos · rango máximo`));
      const bar = el('div', 'tbarra'); const ini = [...RANGOS].reverse().find((x) => x[0] <= datos.cor)[0]; bar.append(el('span')); bar.firstChild.style.width = (sig ? Math.min(100, Math.round((datos.cor - ini) / (sig[0] - ini) * 100)) : 100) + '%'; rango.append(bar);
      caja.append(rango);
      caja.append(boton('Jugar', 'btn-madera', empezar));
      const dom = Object.values(datos.v).filter((x) => x.c > 0).length;
      const est = el('div', 'trv-stats');
      for (const [n, v] of [['Mejor puntaje', datos.mej], ['Mejor racha', datos.rach], ['Preguntas dominadas', `${dom}/${Q.length}`], ['Rondas perfectas', datos.perf]]) { const c = el('div', 'trv-st'); c.append(el('b', '', String(v)), el('span', '', n)); est.append(c); }
      caja.append(est);
      const cats = {}; for (const q of Q) { const c = (cats[q.cat] = cats[q.cat] || { t: 0, d: 0 }); c.t++; if ((datos.v[q.id] || {}).c > 0) c.d++; }
      const lista = el('div', 'trv-cats');
      for (const [n, c] of Object.entries(cats)) { const f = el('div', 'trv-cat'); const b = el('div', 'tbarra'); b.append(el('span')); b.firstChild.style.width = Math.round(c.d / c.t * 100) + '%'; f.append(el('span', '', n), b, el('em', '', `${c.d}/${c.t}`)); lista.append(f); }
      caja.append(lista);
      caja.append(el('p', 'ag-tot', 'Cada 5 aciertos seguidos ganas un comodín. Atrapa todas las preguntas para dominar una categoría.'));
      raiz.append(caja);
    }
    function boton(txt, clase, f) { const b = el('button', clase, txt); b.type = 'button'; b.addEventListener('click', f); return b; }

    // ----- Partida -----
    function empezar() {
      datos = leer();
      R = { n: 0, vidas: VIDAS, puntos: 0, racha: 0, mejorRacha: 0, cor: 0, err: 0, usadas: new Set(), com: { mitad: 1, tiempo: 1, saltar: 1 }, q: null, t: 0, tot: 0, cerrada: true, perfecto15: false };
      siguiente();
    }
    function elegir() {
      const nivel = R.n < 5 ? 1 : R.n < 10 ? 2 : 3;
      let pool = Q.filter((q) => !R.usadas.has(q.id) && q.dif === nivel);
      if (!pool.length) pool = Q.filter((q) => !R.usadas.has(q.id) && Math.abs(q.dif - nivel) <= 1);
      if (!pool.length) pool = Q.filter((q) => !R.usadas.has(q.id));
      if (!pool.length) return null;
      const vistas = (q) => (datos.v[q.id] || {}).n || 0, min = Math.min(...pool.map(vistas));
      const cand = pool.filter((q) => vistas(q) <= min + 1);
      return cand[Math.floor(rr() * cand.length)];
    }
    function tiempoDe(q) { return q.tipo === 'r' ? 30 + 10 * (q.resp.length - 1) : q.tipo === 'n' ? 30 : [0, 20, 18, 15][q.dif]; }
    function siguiente() {
      const q = elegir();
      if (!q) { terminar(true); return; }
      R.q = q; R.usadas.add(q.id); R.cerrada = false; R.tot = tiempoDe(q); R.t = R.tot; R.oculta = new Set();
      const d = leer(); d.v[q.id] = d.v[q.id] || { n: 0, c: 0 }; d.v[q.id].n++; guardar(d); datos = d;
      pintar(); clearInterval(tmr); let ult = performance.now();
      tmr = setInterval(() => { const a = performance.now(), dt = Math.min(0.25, (a - ult) / 1000); ult = a; if (!vivo || document.hidden || R.cerrada) return; R.t -= dt; actualizarTiempo(); if (R.t <= 0) responder(null, true); }, 100);
    }
    function actualizarTiempo() {
      const b = raiz.querySelector('.trv-tiempo span'); if (!b) return; const f = Math.max(0, R.t / R.tot);
      b.style.width = (f * 100) + '%'; b.style.background = f < 0.25 ? '#ff6b5e' : f < 0.5 ? '#ffb347' : '#4be08a';
      const n = raiz.querySelector('.trv-seg'); if (n) n.textContent = Math.ceil(Math.max(0, R.t)) + ' s';
    }
    function pintar() {
      raiz.replaceChildren(); const q = R.q;
      marco.info(`${R.puntos} pts`);
      const cab = el('div', 'trv-cab');
      const vidas = el('div', 'trv-vidas'); for (let i = 0; i < VIDAS; i++) vidas.append(el('i', i < R.vidas ? 'on' : ''));
      cab.append(vidas, el('span', 'trv-racha', R.racha ? `Racha ${R.racha}` : `Pregunta ${R.n + 1}`), el('span', 'trv-seg', ''), el('b', 'trv-pts', String(R.puntos)));
      const tiempo = el('div', 'trv-tiempo'); tiempo.append(el('span'));
      const tarj = el('div', 'trv-tarjeta');
      tarj.append(el('div', 'trv-meta', `${q.cat} · ${NIV[q.dif]} · ${R.n < 5 ? 'Ronda fácil' : R.n < 10 ? 'Ronda media' : R.n < TOTAL_RONDA ? 'Ronda difícil' : 'Modo experto'}`), el('h3', 'trv-pregunta', q.texto));
      const resp = el('div', 'trv-resp');
      if (q.tipo === 'o') {
        if (!R.ops || R.ops.id !== q.id) R.ops = { id: q.id, lista: mezclar([q.resp, ...q.malas], rr) };
        for (const o of R.ops.lista) { const b = el('button', 'trv-op', o); b.type = 'button'; b.dataset.o = o; b.addEventListener('click', () => responder(o)); resp.append(b); }
      } else if (q.tipo === 'v') {
        for (const [t, v] of [['Verdadero', true], ['Falso', false]]) { const b = el('button', 'trv-op', t); b.type = 'button'; b.dataset.o = String(v); b.addEventListener('click', () => responder(v)); resp.append(b); }
      } else {
        const partes = q.tipo === 'r' ? q.resp : [['Respuesta', q.resp]];
        const form = el('form', 'trv-form'); const inputs = [];
        partes.forEach(([etq], i) => { const f = el('label', 'trv-campo'); f.append(el('span', '', etq)); const inp = el('input'); inp.type = 'text'; inp.inputMode = 'numeric'; inp.autocomplete = 'off'; inp.maxLength = 7; inp.placeholder = '?'; inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, ''); }); inputs.push(inp); f.append(inp); form.append(f); });
        const ok = el('button', 'btn-madera chico', 'Responder'); ok.type = 'submit'; form.append(ok);
        form.addEventListener('submit', (e) => { e.preventDefault(); if (inputs.some((i) => i.value === '')) { AX.toast && AX.toast('Escribe todas las cifras'); return; } responder(inputs.map((i) => Number(i.value))); });
        resp.append(form); setTimeout(() => { if (inputs[0] && !R.cerrada) { try { inputs[0].focus({ preventScroll: true }); } catch { /* sin foco */ } } }, 50);
      }
      const com = el('div', 'trv-com');
      const defs = [['mitad', '50/50', q.tipo === 'o'], ['tiempo', '+10 s', true], ['saltar', 'Saltar', true]];
      for (const [id, nom, ok] of defs) { const b = el('button', 'trv-cm', `${nom} ×${R.com[id]}`); b.type = 'button'; b.disabled = R.com[id] <= 0 || !ok; b.addEventListener('click', () => comodin(id)); com.append(b); }
      const fb = el('div', 'trv-fb'); fb.hidden = true;
      raiz.append(cab, tiempo, tarj, resp, com, fb);
      if (R.oculta && R.oculta.size) for (const b of raiz.querySelectorAll('.trv-op')) if (R.oculta.has(b.dataset.o)) { b.disabled = true; b.classList.add('oculta'); }
      actualizarTiempo();
    }
    function comodin(id) {
      if (R.cerrada || R.com[id] <= 0) return; const q = R.q;
      if (id === 'mitad' && q.tipo === 'o') { R.com.mitad--; const malas = mezclar(q.malas, rr).slice(0, 2); for (const m of malas) R.oculta.add(m); pintar(); }
      else if (id === 'tiempo') { R.com.tiempo--; R.t += 10; R.tot = Math.max(R.tot, R.t); const b = raiz.querySelectorAll('.trv-cm')[1]; if (b) { b.textContent = `+10 s ×${R.com.tiempo}`; b.disabled = R.com.tiempo <= 0; } actualizarTiempo(); }
      else if (id === 'saltar') { R.com.saltar--; R.cerrada = true; clearInterval(tmr); const d = leer(); if (d.v[q.id]) d.v[q.id].n = Math.max(0, d.v[q.id].n - 1); guardar(d); datos = d; siguiente(); }
    }
    function esCorrecta(q, r) {
      if (q.tipo === 'o') return r === q.resp;
      if (q.tipo === 'v') return r === q.resp;
      if (q.tipo === 'n') return Array.isArray(r) ? Number(r[0]) === q.resp : Number(normal(r)) === q.resp;
      return Array.isArray(r) && r.length === q.resp.length && q.resp.every((p, i) => Number(r[i]) === p[1]);
    }
    function textoRespuesta(q) { return q.tipo === 'o' ? q.resp : q.tipo === 'v' ? (q.resp ? 'Verdadero' : 'Falso') : q.tipo === 'n' ? String(q.resp) : q.resp.map((p) => `${p[1]} ${p[0].toLowerCase()}`).join(', '); }
    function responder(r, tiempoAgotado = false) {
      if (!R || R.cerrada) return; R.cerrada = true; clearInterval(tmr); const q = R.q;
      const bien = !tiempoAgotado && esCorrecta(q, r);
      let gan = 0;
      if (bien) {
        R.racha++; R.mejorRacha = Math.max(R.mejorRacha, R.racha); R.cor++;
        gan = 100 * q.dif + Math.round(50 * q.dif * Math.max(0, R.t) / R.tot) + Math.min(R.racha, 10) * 10; R.puntos += gan;
        if (R.racha % 5 === 0) { const k = ['mitad', 'tiempo', 'saltar'].sort((a, b) => R.com[a] - R.com[b])[0]; if (R.com[k] < 3) R.com[k]++; }
        AX.vibrar(10);
      } else { R.vidas--; R.err++; R.racha = 0; AX.vibrar(40); }
      R.n++;
      const d = leer(); const v = (d.v[q.id] = d.v[q.id] || { n: 1, c: 0 }); if (bien) { v.c++; d.cor++; } d.rach = Math.max(d.rach, R.mejorRacha); guardar(d); datos = d;
      if (R.n === TOTAL_RONDA && R.err === 0 && R.cor === TOTAL_RONDA) { const d2 = leer(); d2.perf++; guardar(d2); datos = d2; R.perfecto15 = true; }
      if (window.Trofeos) setTimeout(() => Trofeos.revisar(), 0);
      // marcar botones
      for (const b of raiz.querySelectorAll('.trv-op')) { b.disabled = true; const val = b.dataset.o; const esResp = q.tipo === 'o' ? val === q.resp : val === String(q.resp); if (esResp) b.classList.add('ok'); else if (!bien && r !== null && (q.tipo === 'o' ? val === r : val === String(r))) b.classList.add('mal'); }
      for (const i of raiz.querySelectorAll('.trv-form input, .trv-form button, .trv-cm')) i.disabled = true;
      if (!bien && (q.tipo === 'n' || q.tipo === 'r')) for (const i of raiz.querySelectorAll('.trv-form input')) i.classList.add('mal');
      const fb = raiz.querySelector('.trv-fb'); fb.hidden = false; fb.className = 'trv-fb ' + (bien ? 'ok' : 'mal');
      fb.append(el('strong', '', bien ? `¡Correcto! +${gan}` : tiempoAgotado ? 'Se acabó el tiempo' : 'Incorrecto'));
      if (!bien) fb.append(el('p', '', `Respuesta: ${textoRespuesta(q)}`));
      if (q.dato) fb.append(el('p', 'trv-dato', q.dato));
      const fin = R.vidas <= 0;
      if (R.n === 5 || R.n === 10 || R.n === TOTAL_RONDA) { if (!fin) fb.append(el('p', 'trv-ronda', R.n === 5 ? 'Empieza la ronda media' : R.n === 10 ? 'Empieza la ronda difícil' : '¡Ronda completa! Sigues en modo experto')); }
      fb.append(boton(fin ? 'Ver resultado' : 'Continuar', 'btn-madera chico', () => { if (fin) terminar(false); else siguiente(); }));
      marco.info(`${R.puntos} pts`);
      fb.scrollIntoView && fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    function terminar(sinPreguntas) {
      clearInterval(tmr); raiz.replaceChildren();
      const d = leer(), rec = R.puntos > d.mej; if (rec) d.mej = R.puntos; d.partidas++; guardar(d); datos = d;
      if (window.Trofeos) setTimeout(() => Trofeos.revisar(), 0);
      if (rec) { const r = raiz.getBoundingClientRect(); AX.confeti(r.left + r.width / 2, r.top + 120); }
      const caja = el('div', 'trv-menu ag-fin');
      caja.append(el('h3', '', sinPreguntas ? '¡Respondiste todo!' : rec ? 'Nuevo récord' : 'Fin de la partida'), el('div', 'ag-puntos', String(R.puntos)));
      const l = el('ul', 'ag-res'); l.append(el('li', '', `Aciertos: ${R.cor} · Errores: ${R.err}`), el('li', '', `Mejor racha de la partida: ${R.mejorRacha}`), el('li', '', `Rango: ${rangoDe(d.cor)} (${d.cor} aciertos en total)`));
      if (R.perfecto15) l.append(el('li', 'ag-gana', '¡Ronda perfecta! Sin errores en las primeras 15'));
      if (!rec) l.append(el('li', '', `Tu récord: ${d.mej}`));
      caja.append(l); const fila = el('div', 'ag-fila'); fila.append(boton('Jugar de nuevo', 'btn-madera chico', empezar), boton('Menú', 'btn-vidrio', pantallaMenu)); caja.append(fila); raiz.append(caja);
      marco.info(`${R.puntos} pts`);
    }

    pantallaMenu();
    return {
      destruir() { vivo = false; clearInterval(tmr); },
      _estado: () => R, _banco: () => Q, _empezar: empezar, _responder: responder, _menu: pantallaMenu, _siguiente: siguiente
    };
  }

  window.TriviaAntrax = { crear, resumen, mejor: () => { const r = resumen(); return r.correctasTrivia ? `${rangoDe(r.correctasTrivia)} · ${r.correctasTrivia} aciertos` : 'Sin jugar'; }, total: () => (window.TRIVIA_PREGUNTAS || []).length };
})();
