// La mesa de las cartas (0.34): dibuja la batalla, anima lo que pasó y ayuda a decidir. La usan la campaña, las batallas en vivo y las repeticiones.
// Las reglas viven en motor_cartas.js; aquí solo se enseñan. Lo que pasa llega como lista de sucesos (S.ev) y se reproduce uno por uno.
(() => {
  'use strict';
  const { el, icono } = AX;
  const M = window.MotorCartas, UI = () => window.Cartas.ui;
  const Son = () => (window.Atrapagemas && Atrapagemas.Son) || null;
  const suena = (k, ...a) => { const s = Son(); if (s && s[k]) try { s[k](...a); } catch (e) { /* sin sonido */ } };
  const boton = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; if (f) b.addEventListener('click', f); return b; };
  const vel = () => (AX.leer('cartas.rapido', false) ? 2 : 1);
  const espera = (ms) => new Promise((r) => setTimeout(r, (AX.reducido() ? Math.min(ms, 420) : ms) / vel()));
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const PODER = {
    T: ['Raíces', 'Da +2 de vida a una de tus criaturas.'], F: ['Ascua', 'Hace 1 de daño a una criatura rival o a su base.'], A: ['Marea', 'Cura 2 a tu base o a una de tus criaturas.'],
    R: ['Chispa', 'Da +1 de ataque a una de tus criaturas.'], E: ['Visión', 'Robas 1 carta, pero tu base pierde 2 de vida.']
  };
  const CARA = { T: 'T14', F: 'F24', A: 'A21', R: 'R22', E: 'E21' };
  const COLOR = { T: '#7ad66a', F: '#ff8a3d', A: '#5cc8ff', R: '#ff4d5e', E: '#b98cff', N: '#ffd36a' };

  // Ventana sobre la mesa (menú, historia, preguntas).
  function ventana(titulo, alCerrar) {
    const velo = el('div', 'modal-velo ms-velo com-modal'), caja = el('div', 'modal bloque com-caja'); caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', titulo);
    const cerrar = () => { if (!velo.isConnected) return; velo.remove(); document.removeEventListener('keydown', tecla); if (alCerrar) alCerrar(); }, tecla = (e) => { if (e.key === 'Escape') cerrar(); };
    velo.addEventListener('click', (e) => { if (e.target === velo) cerrar(); }); document.addEventListener('keydown', tecla);
    caja.append(el('h3', '', titulo)); velo.append(caja); document.body.append(velo); return { caja, cerrar, velo };
  }
  function preguntar(titulo, texto, si, no) {
    return new Promise((r) => { let ok = false; const v = ventana(titulo, () => r(ok)); v.caja.append(el('p', 'nota', texto)); const f = el('div', 'ct-acc-fila'); f.append(boton(no || 'Seguir jugando', 'btn-vidrio', v.cerrar), boton(si, 'btn-madera', () => { ok = true; v.cerrar(); })); v.caja.append(f); });
  }
  function verCarta(c) { const v = ventana(c.n), g = UI().cartaEl(c, {}); g.classList.add('grande'); if (window.FX) FX.inclinar(g, 24); v.caja.querySelector('h3').remove(); v.caja.append(g, UI().glosario(c), boton('Cerrar', 'btn-vidrio', v.cerrar)); }

  function crear(o) {
    document.querySelectorAll('.mesa').forEach((x) => x.remove());
    const raiz = el('div', 'mesa' + (o.repeticion ? ' repe' : '')); raiz.setAttribute('role', 'region'); raiz.setAttribute('aria-label', 'Mesa de cartas');
    const cab = el('div', 'ms-cab'), tit = el('div', 'ms-tit'), sub = el('small', '', o.sub || ''); tit.append(el('b', '', o.titulo), sub);
    const bSalir = boton('', 'ms-ic', o.salir); bSalir.append(icono('volver', 20)); bSalir.setAttribute('aria-label', 'Salir de la mesa');
    const bHist = boton('', 'ms-ic', () => verHistoria()); bHist.append(icono('historial', 20)); bHist.setAttribute('aria-label', 'Qué ha pasado');
    const bMenu = boton('', 'ms-ic', () => menu()); bMenu.append(icono('ajustes', 20)); bMenu.setAttribute('aria-label', 'Opciones de la batalla');
    cab.append(bSalir, tit, bHist, bMenu);
    const bases = [0, 1].map((j) => hacerBase(j)), campos = [0, 1].map((j) => { const c = el('div', 'ms-campo ' + (j ? 'rival' : 'yo')); c.dataset.vacio = j ? 'El rival no tiene criaturas' : 'Aquí van tus criaturas'; return c; });
    const centro = el('div', 'ms-centro'), texto = el('p', 'ms-texto'), bFin = boton('Terminar turno', 'ms-fin'), reloj = el('div', 'ms-reloj'), barra = el('i'); texto.setAttribute('aria-live', 'polite'); reloj.append(barra); reloj.hidden = true; centro.append(texto, bFin, reloj);
    const info = el('div', 'ms-info'), mano = el('div', 'ms-mano'), capa = el('div', 'ms-capa');
    raiz.append(cab, bases[1].el, campos[1], centro, campos[0], bases[0].el, info, mano, capa); (document.getElementById('telefono') || document.body).append(raiz);
    if (o.repeticion) bFin.hidden = true;
    const crs = new Map(), nombres = new Map(), historia = []; let animando = false, resumen = null, ultS = null;
    const viva = () => raiz.isConnected;
    const anim = (n, k, op) => { if (AX.reducido() || !n) return { finished: Promise.resolve() }; const a = n.animate(k, { ...op, duration: (op.duration || 300) / vel() }); a.finished.catch(() => {}); return a; };
    const quien = (j) => o.nombres[j], mio = (j) => j === 0 && !o.repeticion;
    const nom = (id) => (id === 'TOKEN' ? 'Criatura invocada' : (UI().carta(id) || { n: 'una carta' }).n);

    function hacerBase(j) {
      const b = el('div', 'ms-base ' + (j ? 'rival' : 'yo')), cara = boton('', 'ms-cara'), img = el('img'); img.alt = ''; img.draggable = false; cara.dataset.j = String(j); cara.dataset.c = '-1';
      const vida = el('b', 'ms-vida'), et = el('span', 'ms-previa'); cara.append(img, vida, et);
      const med = el('div', 'ms-med'), n = el('div', 'ms-nom'), nb = el('b', '', o.nombres[j]), al = el('span', 'ms-alerta'); n.append(nb, al); const en = el('div', 'ms-en'), cu = el('div', 'ms-cuenta'); med.append(n, en, cu);
      const chips = el('div', 'ms-chips'); b.append(cara, med, chips); let poder = null;
      if (!j && !o.repeticion) { poder = boton('', 'ms-poder'); b.append(poder); }
      return { el: b, cara, img, vida, et, en, cu, chips, poder, al };
    }
    function pintarBase(S, j, e) {
      const P = S.J[j], B = bases[j], largo = (x) => (Array.isArray(x) ? x.length : x || 0), pe = P.pe || o.elem && o.elem[j] || 'T', id = (o.caras && o.caras[j]) || CARA[pe];
      if (B.img.dataset.id !== id) { B.img.dataset.id = id; B.img.src = UI().arte(UI().carta(id)); }
      ponerVida(j, P.vida); B.cara.style.setProperty('--el', COLOR[pe]);
      B.cara.setAttribute('aria-label', `Base de ${o.nombres[j]}: ${Math.max(0, P.vida)} de vida`);
      B.en.replaceChildren(); for (let i = 0; i < Math.max(P.max, P.energia); i++) B.en.append(el('i', i < P.energia ? 'on' : '')); B.en.append(el('span', '', P.max ? `${P.energia}/${P.max}` : 'Aún sin energía')); B.en.setAttribute('aria-label', `Energía ${P.energia} de ${P.max}`);
      B.cu.textContent = `Mazo ${largo(P.mazo)} · Mano ${largo(P.mano)}`;
      B.chips.replaceChildren();
      if (P.terr) { const c = UI().carta(P.terr.id), t = boton('', 'ms-chip terr', () => o.alInfo && o.alInfo({ t: 'terr', j })); const im = el('img'); im.src = UI().arte(c); im.alt = ''; t.append(im, el('b', '', String(Math.max(0, P.terr.q)))); t.setAttribute('aria-label', `Terreno de ${o.nombres[j]}: ${c.n}, ${plural(P.terr.q, 'turno más', 'turnos más')}`); B.chips.append(t); }
      const nt = largo(P.tram); for (let i = 0; i < nt; i++) { const tr = Array.isArray(P.tram) && P.tram[i], ver = (mio(j) || o.repeticion) && tr && tr.id, t = boton('', 'ms-chip tram', () => o.alInfo && o.alInfo({ t: 'tram', j, i })); if (ver) { const im = el('img'); im.src = UI().arte(UI().carta(tr.id)); im.alt = ''; t.append(im); } else t.append(el('b', '', '?')); t.setAttribute('aria-label', ver ? 'Tu trampa: ' + nom(tr.id) : 'Trampa oculta del rival'); B.chips.append(t); }
      B.el.classList.toggle('turno', S.activo === j && !S.fin); marcar(B.cara, B.et, e.objetivos && e.objetivos.get(j + ':-1'));
      raiz.style.setProperty(j ? '--terr1' : '--terr0', P.terr ? COLOR[UI().carta(P.terr.id).e] + '40' : 'transparent');
      B.al.textContent = ''; B.al.className = 'ms-alerta';
      if (j === 0 && !o.repeticion && !S.fin) { const am = amenaza(S); if (am.n > 0) { B.al.textContent = am.cubre ? `Provocar te cubre de ${am.n}` : `Te pueden hacer ${am.n}`; B.al.classList.add(am.cubre ? 'cubre' : am.n >= P.vida ? 'grave' : 'ojo'); } }
      if (B.poder) {
        const hay = S.ver >= 2 && P.pe; B.poder.hidden = !hay; if (hay) { B.poder.replaceChildren(UI().iconoElem(P.pe, 20), el('span', '', PODER[P.pe][0]), el('b', '', String(M.COSTE_PODER))); B.poder.style.setProperty('--el', COLOR[P.pe]); B.poder.setAttribute('aria-label', `Poder de tu base: ${PODER[P.pe][1]} Cuesta ${M.COSTE_PODER}.`); B.poder.classList.toggle('usado', !!P.pu); B.poder.classList.toggle('puede', !!e.poder); B.poder.classList.toggle('sel', !!e.selPoder); }
      }
    }
    function ponerVida(j, v) { const B = bases[j]; B.vida.textContent = String(Math.max(0, v)); B.cara.style.setProperty('--v', Math.max(0, Math.min(1, v / M.VIDA_BASE))); B.cara.classList.toggle('baja', v <= 10); }
    function amenaza(S) { let n = 0; for (const c of S.J[1].campo) if (!c.cong || S.activo === 1) n += c.atq; return { n, cubre: S.J[0].campo.some((c) => c.hab.includes('provocar')) }; }
    function marcar(n, et, m) { n.classList.toggle('objetivo', !!m); n.dataset.tono = (m && m.tono) || ''; et.textContent = (m && m.txt) || ''; et.hidden = !(m && m.txt); }

    function criatura(cr, j) {
      const c = cr.id === 'TOKEN' ? { i: 'TOKEN', e: cr.el, r: 'C', c: 0, t: 'c', n: 'Criatura invocada', a: cr.atq, v: cr.vida, h: [] } : UI().carta(cr.id);
      const b = boton('', 'ms-cr'), m = UI().miniEl(c, { atq: cr.atq, vida: cr.vida, max: cr.max, hab: cr.hab }), et = el('span', 'ms-previa'), es = el('span', 'ms-estado'); b.append(m, es, et); b.dataset.uid = String(cr.uid);
      const x = { el: b, m, et, es, j, hab: '', c }; crs.set(cr.uid, x); nombres.set(cr.uid, { id: cr.id, j }); return x;
    }
    function actualizar(x, cr, S, j, i, e) {
      const n = (k) => x.m.querySelector(k), a = n('.m-a'), v = n('.m-v'); a.textContent = String(cr.atq); v.textContent = String(Math.max(0, cr.vida)); v.classList.toggle('herida', cr.vida < cr.max); v.classList.toggle('mas', cr.vida >= cr.max && x.c.t === 'c' && cr.max > x.c.v); a.classList.toggle('mas', cr.atq > x.c.a);
      const h = cr.hab.join(); if (h !== x.hab) { x.hab = h; UI().habilidades(x.m, cr.hab); }
      let eq = n('.m-eq'); if (cr.eq && cr.eq.length) { if (!eq) { eq = el('span', 'm-eq'); x.m.append(eq); } eq.replaceChildren(...cr.eq.slice(-3).map((id) => { const im = el('img'); im.src = UI().arte(UI().carta(id)); im.alt = ''; return im; })); }
      const b = x.el; b.dataset.j = String(j); b.dataset.c = String(i); const activo = S.activo === j && !S.fin;
      b.classList.toggle('escudo', !!cr.escudo); b.classList.toggle('cong', !!cr.cong); b.classList.toggle('lista', activo && cr.listo); b.classList.toggle('duerme', activo && !cr.listo && !cr.cong);
      x.es.textContent = cr.cong ? 'Congelada' : activo && !cr.listo && j === 0 ? (cr.ataco === false || cr.ataco === undefined ? 'Llega' : 'Ya atacó') : ''; x.es.hidden = !x.es.textContent;
      b.classList.toggle('sel', e.selUid === cr.uid); marcar(b, x.et, e.objetivos && e.objetivos.get(j + ':' + i));
      b.setAttribute('aria-label', `${x.c.n}, ataque ${cr.atq}, vida ${cr.vida}${cr.escudo ? ', con escudo' : ''}${cr.cong ? ', congelada' : ''}${activo && cr.listo ? ', lista para atacar' : ''}${x.et.textContent ? '. ' + x.et.textContent : ''}`);
    }
    function pintarCampos(S, e) {
      const antes = new Map(); if (!AX.reducido()) for (const [u, x] of crs) if (x.el.isConnected) antes.set(u, x.el.getBoundingClientRect().left);
      const quedan = new Set();
      for (const j of [0, 1]) { const lista = S.J[j].campo.map((cr, i) => { quedan.add(cr.uid); const x = crs.get(cr.uid) || criatura(cr, j); actualizar(x, cr, S, j, i, e); return x.el; }); campos[j].style.setProperty('--m', Math.max(3, lista.length)); lista.forEach((n, i) => { if (campos[j].children[i] !== n) campos[j].insertBefore(n, campos[j].children[i] || null); }); }
      for (const [u, x] of crs) if (!quedan.has(u)) { x.el.remove(); crs.delete(u); }
      for (const [u, x] of crs) { const a = antes.get(u); if (a !== undefined) { const d = a - x.el.getBoundingClientRect().left; if (Math.abs(d) > 2) anim(x.el, [{ transform: `translateX(${d}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }); } }
    }
    let manoAntes = [];
    function pintarMano(S, e) {
      if (o.repeticion) { mano.hidden = true; return; }
      const ids = S.J[0].mano, n = ids.length, nuevas = Math.max(0, n - manoAntes.length); mano.replaceChildren(); mano.style.setProperty('--n', n);
      ids.forEach((id, i) => {
        const c = UI().carta(id), b = boton('', 'ms-carta' + (e.jugables && e.jugables.has(i) ? ' puede' : '') + (e.selMano === i ? ' sel' : '')); b.dataset.i = String(i); b.setAttribute('aria-label', `${c.n}, ${UI().TIPO[c.t]}, cuesta ${c.c}${e.jugables && e.jugables.has(i) ? ', la puedes jugar' : ''}`); b.append(UI().miniEl(c, { mano: true })); b.style.setProperty('--k', i - (n - 1) / 2); mano.append(b);
        if (i >= n - nuevas && manoAntes.length) anim(b, [{ transform: 'translate(60px,-90px) scale(.5) rotate(12deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.2,.9,.3,1.1)' });
      });
      if (!n) mano.append(el('p', 'nota', 'No te quedan cartas en la mano.')); manoAntes = ids.slice();
    }
    function pintar(S, e = {}) { if (!viva()) return; ultS = S; for (const j of [1, 0]) pintarBase(S, j, e); pintarCampos(S, e); pintarMano(S, e); raiz.classList.toggle('mi-turno', S.activo === 0 && !S.fin); if (e.texto !== undefined) texto.textContent = e.texto; }

    // ---------- reproducir lo que pasó ----------
    const centroDe = (n) => { const r = n.getBoundingClientRect(), q = raiz.getBoundingClientRect(); return { x: r.left - q.left + r.width / 2, y: r.top - q.top + r.height / 2 }; };
    const nodo = (a, j) => (typeof a === 'string' ? bases[+a[1]].cara : a ? (crs.get(a) || {}).el : j === undefined ? null : bases[j].cara);
    function numero(n, txt, cl) { if (!n || !n.isConnected) return; const p = centroDe(n), t = el('b', 'ms-num ' + cl, txt); t.style.left = p.x + 'px'; t.style.top = p.y + 'px'; capa.append(t); const a = anim(t, [{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-90%) scale(1.35)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-150%) scale(1)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-210%) scale(.9)', opacity: 0 }], { duration: 1050 }); if (AX.reducido()) setTimeout(() => t.remove(), 700); else a.finished.then(() => t.remove(), () => t.remove()); }
    const chispas = (n, cols, m = 22) => { if (n && n.isConnected && window.FX && !AX.reducido()) FX.desde(n, { n: m, fuerza: 230, vida: .6, colores: cols }); };
    const tiembla = (n, f = 5) => anim(n, [{ transform: 'none' }, { transform: `translateX(${-f}px)` }, { transform: `translateX(${f}px)` }, { transform: `translateX(${-f / 2}px)` }, { transform: 'none' }], { duration: 260 });
    const brillo = (n, c) => { if (n) anim(n, [{ filter: 'none' }, { filter: `brightness(1.7) drop-shadow(0 0 12px ${c})` }, { filter: 'none' }], { duration: 480 }); };
    async function proyectil(de, a, c) {
      if (!de || !a || AX.reducido()) return; const p = centroDe(de), q = centroDe(a), b = el('i', 'ms-bola'); b.style.setProperty('--el', c); capa.append(b);
      await anim(b, [{ transform: `translate(${p.x}px,${p.y}px) scale(.5)` }, { transform: `translate(${(p.x + q.x) / 2}px,${(p.y + q.y) / 2 - 18}px) scale(1.25)` }, { transform: `translate(${q.x}px,${q.y}px) scale(1)` }], { duration: 340, easing: 'ease-in' }).finished.catch(() => {}); b.remove(); chispas(a, [c, '#ffffff'], 18);
    }
    async function cartel(t, cl, ms = 850) { const b = el('div', 'ms-cartel ' + (cl || ''), t); capa.append(b); anim(b, [{ transform: 'translate(-50%,-50%) scale(.7)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .8 }, { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 0 }], { duration: ms }); await espera(ms); b.remove(); }
    async function ensenar(c, rotulo, cl, ms) {   // carta grande en el centro, para que se entienda qué se jugó
      const v = el('div', 'ms-ensena ' + (cl || '')), k = UI().cartaEl(c, {}); v.append(el('b', '', rotulo), k); capa.append(v); let sigue; const toque = new Promise((r) => { sigue = r; }); v.addEventListener('click', () => sigue());
      anim(v, [{ transform: 'translate(-50%,-50%) scale(.5) rotateY(70deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
      await Promise.race([espera(ms), toque]); await anim(v, [{ opacity: 1, transform: 'translate(-50%,-50%)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.8)' }], { duration: 160 }).finished.catch(() => {}); v.remove();
    }
    const dice = (t, solo) => { historia.push(t); if (historia.length > 160) historia.shift(); if (!solo) texto.textContent = t; };
    const suyo = (u) => { const x = nombres.get(u) || {}; return `${nom(x.id)}${o.repeticion ? ` de ${quien(x.j)}` : x.j === 0 ? ' (tuya)' : ''}`; };
    const base = (j) => (mio(j) ? 'tu base' : `la base de ${quien(j)}`);
    const hace = (j, a, b) => (mio(j) ? a : `${quien(j)} ${b}`);

    async function animar(evs, S) {
      if (!viva() || !evs || !evs.length) { if (S) pintar(S); return; }
      animando = true; raiz.classList.add('animando'); raiz.querySelectorAll('.objetivo,.sel').forEach((n) => n.classList.remove('objetivo', 'sel')); raiz.querySelectorAll('.ms-previa').forEach((n) => { n.hidden = true; }); bFin.classList.remove('listo', 'seguro'); const cambia = evs.some((x) => x.k === 'turno');
      if (!cambia && S) for (const j of [0, 1]) { const B = bases[j], P = S.J[j]; B.en.querySelectorAll('i').forEach((n, i) => n.classList.toggle('on', i < P.energia)); const t = B.en.querySelector('span'); if (t) t.textContent = `${P.energia}/${P.max}`; }
      if (S && evs.some((x) => ['juega', 'pone'].includes(x.k) && x.j === 0)) pintarMano(S, {});
      for (let i = 0; i < evs.length && viva(); i++) await uno(evs[i], evs[i + 1]);
      animando = false; raiz.classList.remove('animando'); if (viva() && S) pintar(S);
    }
    async function uno(e, sig) {
      const col = (id) => COLOR[(UI().carta(id) || { e: 'N' }).e], cr = e.uid ? crs.get(e.uid) : null;
      if (resumen && e.k === 'dano' && e.j === 0) resumen.dano += e.n; if (resumen && e.k === 'juega' && e.j === 1) resumen.cartas++; if (resumen && e.k === 'muere' && e.j === 0) resumen.caen++;
      switch (e.k) {
        case 'turno': {
          historia.push({ turno: mio(e.j) ? 'Tu turno' : `Turno de ${quien(e.j)}` });
          if (e.j === 1) resumen = { dano: 0, cartas: 0, caen: 0 }; if (!o.repeticion) { bFin.disabled = true; bFin.textContent = e.j ? 'Espera' : 'Terminar turno'; info.className = 'ms-info'; info.replaceChildren(el('p', '', e.j ? `Mira lo que hace ${quien(1)}.` : 'Empieza tu turno: robas una carta y recuperas la energía.')); }
          bases[0].el.classList.toggle('turno', e.j === 0); bases[1].el.classList.toggle('turno', e.j === 1); raiz.classList.toggle('mi-turno', e.j === 0);
          if (e.j === 0) { suena('cristal'); if (!o.repeticion) AX.vibrar([14, 40, 14]); }
          await cartel(mio(e.j) ? 'Tu turno' : `Turno de ${quien(e.j)}`, e.j ? 'rival' : 'yo', e.j ? 650 : 800);
          if (e.j === 0 && resumen && !o.repeticion) { const r = resumen, p = []; if (r.dano) p.push(`te quitó ${r.dano} de vida`); if (r.cartas) p.push(`jugó ${plural(r.cartas, 'carta', 'cartas')}`); if (r.caen) p.push(`cayeron ${r.caen} de tus criaturas`.replace('cayeron 1 de tus criaturas', 'cayó 1 de tus criaturas')); T.resumen = p.length ? `En su turno ${quien(1)} ${p.join(', ').replace(/, ([^,]*)$/, ' y $1')}.` : ''; resumen = null; }
          return;
        }
        case 'juega': {
          const c = UI().carta(e.id); dice(hace(e.j, `Juegas ${c.n}`, `juega ${c.n}`) + '.'); suena('clic');
          if (e.j === 1 || c.t !== 'c' || o.repeticion) await ensenar(c, hace(e.j, 'Juegas', 'juega'), e.j ? 'rival' : 'yo', e.j ? (c.t === 'c' && !c.x ? 900 : 1350) : 650);
          if (e.a) { await proyectil(bases[e.j].cara, nodo(e.a), col(e.id)); }
          return;
        }
        case 'entra': {
          const x = crs.get(e.c.uid) || criatura(e.c, e.j); campos[e.j].append(x.el); campos[e.j].style.setProperty('--m', Math.max(3, campos[e.j].querySelectorAll('.ms-cr').length)); actualizar(x, e.c, { activo: -1 }, e.j, campos[e.j].children.length - 1, {}); if (e.c.id === 'TOKEN') dice(`Llega una criatura ${e.c.atq}/${e.c.vida} para ${mio(e.j) ? 'ti' : quien(e.j)}.`);
          anim(x.el, [{ transform: `translateY(${e.j ? -70 : 90}px) scale(1.5)`, opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 340, easing: 'ease-in' }); await espera(300); chispas(x.el, [COLOR[e.c.el], '#ffffff'], x.c.r === 'L' ? 60 : x.c.r === 'E' ? 36 : 14); if ('EL'.includes(x.c.r)) { suena('boom'); tiembla(raiz, 4); } await espera(120); return;
        }
        case 'ataca': {
          if (!cr) return; const obj = e.a ? (crs.get(e.a) || {}).el : bases[1 - e.j].cara; dice(e.a ? `${suyo(e.uid)} ataca a ${suyo(e.a)}${e.v ? ', con ventaja de elemento (+2)' : ''}.` : `${suyo(e.uid)} ataca ${base(1 - e.j)}.`);
          if (obj && !AX.reducido()) { const p = centroDe(cr.el), q = centroDe(obj), dx = (q.x - p.x) * .78, dy = (q.y - p.y) * .78; cr.el.style.zIndex = '5'; const a = cr.el.animate([{ transform: 'none' }, { transform: `translate(${-dx * .1}px,${-dy * .14}px) scale(1.12)`, offset: .22 }, { transform: `translate(${dx}px,${dy}px) scale(1.12)`, offset: .52 }, { transform: 'none' }], { duration: 620 / vel(), easing: 'ease-in-out' }); a.finished.then(() => { cr.el.style.zIndex = ''; }, () => {}); await espera(320); } else await espera(260);
          if (sig && sig.k === 'dano') suena(sig.n >= 5 ? 'boom' : 'dano'); return;
        }
        case 'dano': {
          const n = cr ? cr.el : bases[e.j].cara; if (cr) { const v = cr.m.querySelector('.m-v'); v.textContent = String(Math.max(0, e.vida)); v.classList.add('herida'); dice(`${suyo(e.uid)} recibe ${e.n}.`, true); } else { ponerVida(e.j, e.vida); dice(`${mio(e.j) ? 'Tu base' : 'La base de ' + quien(e.j)} pierde ${e.n} y queda en ${Math.max(0, e.vida)}.`); if (e.j === 0 && !o.repeticion) { raiz.classList.remove('herido'); void raiz.offsetWidth; raiz.classList.add('herido'); AX.vibrar(e.n >= 5 ? [30, 30, 40] : 22); } if (e.n >= 5) tiembla(raiz, 6); }
          numero(n, '−' + e.n, 'dano'); tiembla(n); chispas(n, ['#ff4d5e', '#ffb347', '#ffffff'], 10 + e.n * 3); await espera(sig && sig.k === 'dano' ? 130 : 430); return;
        }
        case 'cura': ponerVida(e.j, e.vida); numero(bases[e.j].cara, '+' + e.n, 'cura'); brillo(bases[e.j].cara, '#4be08a'); suena('cristal'); dice(`${mio(e.j) ? 'Tu base' : 'La base de ' + quien(e.j)} recupera ${e.n}.`); await espera(380); return;
        case 'mejora': if (cr) { const a = cr.m.querySelector('.m-a'), v = cr.m.querySelector('.m-v'), da = e.atq - a.textContent, dv = e.vida - v.textContent; a.textContent = e.atq; v.textContent = e.vida; v.classList.toggle('herida', e.vida < e.max); const p = []; if (da) p.push(`+${da} ataque`); if (dv) p.push(`+${dv} vida`); if (p.length) { numero(cr.el, p.join(' '), 'mejora'); dice(`${suyo(e.uid)}: ${p.join(' y ')}.`, true); } brillo(cr.el, '#ffd36a'); await espera(330); } return;
        case 'escudo': if (cr) { cr.el.classList.add('escudo'); brillo(cr.el, '#8ae6ff'); numero(cr.el, 'Escudo', 'escudo'); suena('escudo'); dice(`${suyo(e.uid)} gana un escudo.`, true); await espera(360); } return;
        case 'escudo_roto': if (cr) { cr.el.classList.remove('escudo'); chispas(cr.el, ['#8ae6ff', '#ffffff'], 30); numero(cr.el, 'Bloqueado', 'escudo'); suena('escudo'); dice(`El escudo de ${suyo(e.uid)} detiene el golpe.`); await espera(sig && sig.k === 'dano' ? 130 : 420); } return;
        case 'congela': if (cr) { cr.el.classList.add('cong'); chispas(cr.el, ['#8ae6ff', '#ffffff'], 26); numero(cr.el, 'Congelada', 'escudo'); suena('cristal'); dice(`${suyo(e.uid)} queda congelada.`); await espera(420); } return;
        case 'muere': if (cr) { dice(`Cae ${suyo(e.uid)}.`); chispas(cr.el, [COLOR[cr.c.e], '#ffffff', '#2a1a30'], 40); suena('dano'); await anim(cr.el, [{ transform: 'none', opacity: 1, filter: 'none' }, { transform: 'scale(1.08)', filter: 'brightness(2.4) grayscale(1)', opacity: 1, offset: .35 }, { transform: 'scale(.5) rotate(10deg)', opacity: 0, filter: 'grayscale(1)' }], { duration: 420 }).finished.catch(() => {}); cr.el.remove(); crs.delete(e.uid); } return;
        case 'equipa': if (cr) { cr.el.classList.toggle('escudo', !!e.c.escudo); actualizar(cr, e.c, { activo: e.c.listo ? cr.j : -1 }, cr.j, +cr.el.dataset.c || 0, {}); brillo(cr.el, COLOR[UI().carta(e.id).e]); numero(cr.el, UI().carta(e.id).f.split('/').slice(0, 2).map((x, k) => (+x ? `+${x} ${k ? 'vida' : 'ataque'}` : '')).filter(Boolean).join(' '), 'mejora'); suena('escudo'); await espera(520); } return;
        case 'pone': dice(e.j === 0 && e.id ? `${hace(0, 'Pones', 'pone')} la trampa ${nom(e.id)}${o.repeticion ? '' : '. El rival no sabe cuál es'}.` : `${quien(e.j)} pone una trampa oculta.`); suena('clic'); if (e.j === 1) await cartel(`${quien(1)} pone una trampa`, 'rival', 900); else await espera(250); return;
        case 'terreno': dice(`Terreno de ${mio(e.j) ? 'tu lado' : quien(e.j)}: ${nom(e.id)}, ${plural(e.q, 'turno', 'turnos')}.`); raiz.style.setProperty(e.j ? '--terr1' : '--terr0', col(e.id) + '55'); chispas(campos[e.j], [col(e.id), '#ffffff'], 50); await espera(350); return;
        case 'terreno_paso': { const n = bases[e.j].chips.querySelector('.terr'); if (n) { brillo(n, '#ffd36a'); n.querySelector('b').textContent = e.q; } await espera(200); return; }
        case 'terreno_fin': dice(`${mio(e.j) ? 'Tu terreno' : 'El terreno de ' + quien(e.j)} se agota.`); raiz.style.setProperty(e.j ? '--terr1' : '--terr0', 'transparent'); await espera(200); return;
        case 'trampa': { const c = UI().carta(e.id); dice(`¡Trampa de ${mio(e.j) ? 'tu lado' : quien(e.j)}! ${c.n}.`); suena('boom'); AX.vibrar([20, 30, 20]); tiembla(raiz, 4); await ensenar(c, mio(e.j) ? '¡Saltó tu trampa!' : `¡Trampa de ${quien(e.j)}!`, 'trampa', 1450); return; }
        case 'poder': dice(hace(e.j, 'Usas', 'usa') + ` el poder ${PODER[e.e][0]}: ${PODER[e.e][1].toLowerCase()}`); brillo(bases[e.j].cara, COLOR[e.e]); suena('cristal'); if (e.j === 1) await cartel(`${quien(1)} usa ${PODER[e.e][0]}`, 'rival', 750); if (e.a) await proyectil(bases[e.j].cara, nodo(e.a), COLOR[e.e]); else await espera(200); return;
        case 'descarta': dice(`${hace(e.j, 'Tienes', 'tiene')} la mano llena y pierde ${nom(e.id)}.`.replace('Tienes la mano llena y pierde', 'Tienes la mano llena y pierdes')); await espera(300); return;
        case 'fatiga': dice(`${mio(e.j) ? 'Ya no tienes' : quien(e.j) + ' ya no tiene'} cartas en el mazo: la base pierde ${e.n}.`); await espera(350); return;
        case 'roba': if (e.j === 0 && !o.repeticion && e.id) dice(`Robas ${nom(e.id)}.`, true); return;
        default: return;
      }
    }
    function verHistoria() {
      const v = ventana('Qué ha pasado'), l = el('div', 'ms-hist'); if (!historia.length) l.append(el('p', 'nota', 'La batalla acaba de empezar.')); let t = null;
      for (const h of historia) { if (h.turno) { t = el('section', h.turno === 'Tu turno' ? 'yo' : ''); t.append(el('h4', '', h.turno)); l.append(t); } else { if (!t) { t = el('section'); l.append(t); } t.append(el('p', '', h)); } }
      v.caja.append(l, boton('Cerrar', 'btn-vidrio', v.cerrar)); l.scrollTop = l.scrollHeight;
    }
    function opcion(n, sub2, val, f) { const b = boton('', 'ms-op'), t = el('span'); t.append(el('b', '', n), el('small', '', sub2)); const i = el('i', 'interruptor'); b.setAttribute('role', 'switch'); const p = (x) => { b.setAttribute('aria-checked', String(x)); i.setAttribute('aria-checked', String(x)); }; p(val); b.append(t, i); b.addEventListener('click', () => { const x = b.getAttribute('aria-checked') !== 'true'; p(x); f(x); AX.vibrar(8); }); return b; }
    function menu() {
      const v = ventana('Opciones de la batalla'); v.caja.append(...opciones(), boton('Cómo se juega', 'btn-vidrio', () => { v.cerrar(); window.Duelo.ayuda(); }));
      if (o.rendirse) v.caja.append(boton('Rendirse', 'btn-vidrio ms-rinde', async () => { v.cerrar(); if (await preguntar('¿Rendirte?', o.avisoRendirse || 'La partida se pierde.', 'Rendirme')) o.rendirse(); })); v.caja.append(boton('Seguir jugando', 'btn-madera', v.cerrar));
    }
    const T = { raiz, cab, sub, info, mano, bFin, texto, reloj, barra, bases, campos, pintar, animar, cartel, ventana, resumen: '', animando: () => animando, viva, quitar: () => raiz.remove(), ultimo: () => ultS };
    function opciones() { return opcionesDe(opcion); }
    return T;
  }
  function opcionesDe(op) {
    const s = Son(); return [
      op('Animaciones rápidas', 'La batalla se reproduce al doble de velocidad.', AX.leer('cartas.rapido', false), (x) => AX.guardar('cartas.rapido', x)),
      op('Avisar antes de terminar', 'Te pregunta si aún puedes atacar o jugar cartas.', AX.leer('cartas.avisar', true), (x) => AX.guardar('cartas.avisar', x)),
      op('Sonido', 'Efectos de la batalla y de los juegos.', !(s && s.mudo()), (x) => { const q = Son(); if (q && q.mudo() === x) q.alternar(); })
    ];
  }

  // ---------- tocar la mesa: igual contra la IA que contra otra persona. o.S() da el estado con quien juega siempre en J[0] ----------
  function manejar(T, o) {
    let sel = null, aviso = '', armado = 0;
    const legales = (S) => (S.activo === 0 && !S.fin ? M.acciones(S) : []);
    const clave = (a) => (a.t === 'a' ? '1:' + a.o : a.o ? a.o.j + ':' + a.o.c : '');
    // Lo que pasaría en cada objetivo: verde conviene, ámbar es cambio, rojo se pierde.
    function previa(S, a) {
      if (a.t === 'a') {
        const at = S.J[0].campo[a.c]; if (a.o === -1) return S.J[1].vida <= at.atq ? { txt: '¡Ganas!', tono: 'bien' } : { txt: '−' + at.atq, tono: 'bien' };
        const p = M.previsto(S, at, S.J[1].campo[a.o]), v = p.ventaja ? ' ▲' : ''; if (p.escudo) return { txt: 'Rompes escudo', tono: p.muere ? 'mal' : 'medio' };
        if (p.mata) return { txt: (p.muere ? 'Caen los dos' : 'Lo vences') + v, tono: p.muere ? 'medio' : 'bien' }; return { txt: p.muere ? 'La pierdes' : `Queda en ${p.quedaRival}${v}`, tono: p.muere ? 'mal' : 'medio' };
      }
      const P = S.J[a.o.j], x = a.o.c < 0 ? null : P.campo[a.o.c]; let k, n;
      if (a.t === 'p') { const e = S.J[0].pe; k = e === 'F' ? 'dano' : e === 'A' ? 'cura' : ''; n = e === 'F' ? 1 : 2; if (!k) return { txt: e === 'T' ? '+2 vida' : '+1 ataque', tono: 'bien' }; }
      else { const c = UI().carta(S.J[0].mano[a.i]); if (c.t === 'e') { const [q, w] = c.f.split('/'); return { txt: `${x.atq + +q}/${x.vida + +w}`, tono: 'bien' }; } [k, n] = c.f.split(':'); n = +n; }
      if (k === 'dano') return x ? (x.escudo ? { txt: 'Rompes escudo', tono: 'medio' } : n >= x.vida ? { txt: 'Lo vences', tono: 'bien' } : { txt: `Queda en ${x.vida - n}`, tono: 'medio' }) : P.vida <= n ? { txt: '¡Ganas!', tono: 'bien' } : { txt: '−' + n, tono: 'bien' };
      if (k === 'cura') { const f = x ? x.max - x.vida : M.VIDA_BASE - P.vida, g = Math.min(n, f); return { txt: g ? '+' + g : 'Ya está llena', tono: g ? 'bien' : 'mal' }; }
      return { txt: k === 'destruir' ? 'La destruyes' : k === 'congelar' ? 'La congelas' : k === 'escudo' ? (x.escudo ? 'Ya tiene' : '+ Escudo') : k === 'buff' ? `${x.atq + n}/${x.vida + n}` : '', tono: k === 'escudo' && x.escudo ? 'mal' : 'bien' };
    }
    const deSel = (S, L) => (!sel ? [] : sel.t === 'mano' ? L.filter((a) => a.t === 'j' && a.i === sel.i) : sel.t === 'poder' ? L.filter((a) => a.t === 'p') : sel.t === 'campo' && sel.j === 0 ? L.filter((a) => a.t === 'a' && (S.J[0].campo[a.c] || {}).uid === sel.uid) : []);
    function buscar(S) { if (sel && sel.t === 'campo') { const i = S.J[sel.j].campo.findIndex((c) => c.uid === sel.uid); if (i < 0) sel = null; else sel.c = i; } if (sel && sel.t === 'mano' && S.J[0].mano[sel.i] !== sel.id) sel = null; if (sel && sel.t === 'terr' && !S.J[sel.j].terr) sel = null; if (sel && sel.t === 'tram' && !(sel.i < (S.J[sel.j].tram || []).length)) sel = null; }
    function pendientes(S, L) { const at = new Set(L.filter((a) => a.t === 'a').map((a) => a.c)).size, ca = new Set(L.filter((a) => a.t === 'j').map((a) => a.i)).size; return { at, ca }; }
    function consejo(S, L) {
      const p = pendientes(S, L), J = S.J, listo = J[0].campo.filter((c) => c.listo).reduce((n, c) => n + c.atq, 0), prov = J[1].campo.some((c) => c.hab.includes('provocar'));
      if (listo >= J[1].vida && !prov && p.at) return ['bien', `¡Puedes ganar ahora! Tus criaturas suman ${listo} de ataque y a su base le quedan ${J[1].vida}.`];
      if (prov && p.at) return ['ojo', 'Tu rival tiene una criatura con Provocar: hay que vencerla antes de atacar lo demás.'];
      if (p.at && p.ca) return ['', `Puedes jugar ${plural(p.ca, 'carta', 'cartas')} (las iluminadas) y atacar con ${plural(p.at, 'criatura', 'criaturas')} (borde verde).`];
      if (p.ca) return ['', `Puedes jugar ${plural(p.ca, 'carta', 'cartas')}: toca una iluminada para ver qué hace.`];
      if (p.at) return ['', `Toca una criatura con borde verde y luego a quién atacar. Te ${p.at === 1 ? 'queda 1 ataque' : `quedan ${p.at} ataques`}.`];
      if (L.some((a) => a.t === 'p')) return ['', `Aún puedes usar el poder de tu base: ${PODER[J[0].pe][1].toLowerCase()}`];
      return ['', 'No te quedan jugadas. Termina el turno para recibir más energía.'];
    }
    function ficha(c, linea, extra) {
      const f = el('div', 'ms-ficha'), t = el('div'), cab = el('b', '', c.n); t.append(cab, el('small', '', linea)); if (c.x) t.append(el('p', '', c.x)); f.append(t);
      const bs = el('div', 'ms-fbot'); if (extra) bs.append(extra); if (c.i && c.i !== 'TOKEN') { const l = boton('', 'ms-ic', () => verCarta(c)); l.append(icono('lupa', 18)); l.setAttribute('aria-label', 'Ver la carta grande'); bs.append(l); } f.append(bs); T.info.replaceChildren(f); T.info.className = 'ms-info';
    }
    function refrescar() {
      const S = o.S(); if (!S || !T.viva() || T.animando()) return; buscar(S);
      const L = o.ocupado() ? [] : legales(S), mia = S.activo === 0 && !S.fin, op = deSel(S, L), obj = new Map(); for (const a of op) if (clave(a)) obj.set(clave(a), previa(S, a));
      const jug = new Set(L.filter((a) => a.t === 'j').map((a) => a.i));
      let tx = S.fin ? 'Fin de la batalla' : !mia ? `Turno de ${o.rival}` : aviso || (sel && obj.size ? 'Elige un objetivo marcado' : T.resumen || 'Tu turno');
      T.pintar(S, { objetivos: obj, jugables: jug, selMano: sel && sel.t === 'mano' ? sel.i : null, selUid: sel && sel.t === 'campo' ? sel.uid : null, selPoder: sel && sel.t === 'poder', poder: L.some((a) => a.t === 'p'), texto: tx });
      const E = UI().ELEM, nota = (t, c) => { T.info.className = 'ms-info ' + (c || ''); T.info.replaceChildren(el('p', '', t)); };
      if (sel && sel.t === 'mano') {
        const c = UI().carta(sel.id), sin = !op.length, directo = op.length && !op[0].o; let b = null;
        if (directo) b = boton(c.t === 'c' ? 'Invocar' : c.t === 'x' ? 'Poner' : 'Jugar', 'btn-madera chico', () => o.hacer(op[0]));
        ficha(c, `${UI().TIPO[c.t]} de ${E[c.e]} · cuesta ${c.c}`, b);
        if (mia && sin) T.info.append(el('p', 'ms-pie', c.c > S.J[0].energia ? `Te falta energía: tienes ${S.J[0].energia}.` : c.t === 'c' ? 'Tu campo está lleno (5 criaturas).' : c.t === 'x' ? 'Ya tienes esa trampa, o dos puestas.' : 'Ahora no hay a quién usarla.')); else if (mia && !directo) T.info.append(el('p', 'ms-pie', 'Toca un objetivo marcado.'));
      } else if (sel && sel.t === 'campo') {
        const cr = S.J[sel.j].campo[sel.c], c = cr.id === 'TOKEN' ? { n: 'Criatura invocada', x: '' } : UI().carta(cr.id); ficha(c, `${sel.j ? 'Rival' : 'Tuya'} · ${E[cr.el]} · ataque ${cr.atq}, vida ${cr.vida}${cr.max > cr.vida ? ` de ${cr.max}` : ''}${cr.eq && cr.eq.length ? ' · lleva ' + cr.eq.map((i) => UI().carta(i).n).join(', ') : ''}`);
        if (sel.j === 0 && mia) T.info.append(el('p', 'ms-pie', cr.cong ? 'Está congelada: no ataca este turno.' : !cr.listo ? (cr.ataco ? 'Ya atacó este turno.' : 'Acaba de llegar: ataca desde tu próximo turno.') : 'Toca a quién atacar. ▲ es ventaja de elemento: +2.'));
      } else if (sel && sel.t === 'poder') {
        const pe = S.J[0].pe, b = op.length && !op[0].o ? boton('Usar', 'btn-madera chico', () => o.hacer(op[0])) : null; ficha({ n: 'Poder: ' + PODER[pe][0], x: PODER[pe][1] }, `Cuesta ${M.COSTE_PODER} de energía, una vez por turno`, b); if (mia) T.info.append(el('p', 'ms-pie', S.J[0].pu ? 'Ya lo usaste este turno.' : S.J[0].energia < M.COSTE_PODER ? 'Te falta energía.' : !op.length ? 'Ahora no hay a quién usarlo.' : b ? '' : 'Toca un objetivo marcado.'));
      } else if (sel && (sel.t === 'terr' || sel.t === 'tram')) {
        const P = S.J[sel.j], x = sel.t === 'terr' ? P.terr : P.tram[sel.i]; if (x && x.id) ficha(UI().carta(x.id), sel.t === 'terr' ? `Terreno de ${sel.j ? o.rival : 'tu lado'} · ${plural(Math.max(0, x.q), 'turno más', 'turnos más')}` : 'Tu trampa · el rival no sabe cuál es'); else nota(`${o.rival} puso una trampa. Puede saltar cuando ataques, invoques o lances un hechizo.`, 'ojo');
      } else if (mia && !o.ocupado()) { const [c, t] = consejo(S, L); nota(t, c); } else nota(S.fin ? '' : `Mira lo que hace ${o.rival}. Puedes tocar tus cartas para leerlas mientras tanto.`);
      const p = pendientes(S, L), queda = p.at + p.ca; T.bFin.disabled = !mia || o.ocupado(); T.bFin.classList.toggle('listo', mia && !queda); T.bFin.classList.toggle('seguro', armado > Date.now()); T.bFin.textContent = !mia ? 'Espera' : armado > Date.now() ? '¿Seguro?' : 'Terminar turno';
    }
    T.bFin.addEventListener('click', () => {
      const S = o.S(); if (!S || S.activo !== 0 || o.ocupado() || T.animando()) return; const p = pendientes(S, legales(S));
      if (AX.leer('cartas.avisar', true) && p.at + p.ca && armado < Date.now()) { armado = Date.now() + 4000; aviso = p.at ? `Aún puedes atacar con ${p.at}. Toca otra vez para terminar` : `Aún puedes jugar ${plural(p.ca, 'carta', 'cartas')}. Toca otra vez para terminar`; refrescar(); setTimeout(() => { if (armado && armado <= Date.now()) { armado = 0; aviso = ''; refrescar(); } }, 4100); return; }
      soltar(); T.resumen = ''; o.terminar();
    });
    T.bases[0].poder && T.bases[0].poder.addEventListener('click', () => { if (T.animando()) return; aviso = ''; sel = sel && sel.t === 'poder' ? null : { t: 'poder' }; AX.vibrar(6); refrescar(); });
    T.raiz.addEventListener('click', (ev) => {
      if (T.animando()) return; const S = o.S(); if (!S || S.fin) return; const k = ev.target.closest('.ms-carta'), n = ev.target.closest('.ms-cr,.ms-cara'); if (!k && !n) { if (ev.target.closest('.ms-campo,.ms-mano') && sel) { sel = null; aviso = ''; refrescar(); } return; }
      aviso = ''; armado = 0; const L = o.ocupado() ? [] : legales(S);
      if (k) { const i = +k.dataset.i, op = L.filter((a) => a.t === 'j' && a.i === i); if (sel && sel.t === 'mano' && sel.i === i) { if (op.length && !op[0].o) { o.hacer(op[0]); return; } sel = null; } else sel = { t: 'mano', i, id: S.J[0].mano[i] }; AX.vibrar(5); refrescar(); return; }
      const j = +n.dataset.j, c = +n.dataset.c, a = deSel(S, L).find((x) => clave(x) === j + ':' + c); if (a) { o.hacer(a); return; }
      if (sel && sel.t === 'campo' && sel.j === 0 && j === 1 && deSel(S, L).length) { aviso = S.J[1].campo.some((x) => x.hab.includes('provocar')) ? 'Primero hay que vencer a la que tiene Provocar' : 'Ese objetivo no se puede atacar'; refrescar(); return; }
      sel = c >= 0 && !(sel && sel.t === 'campo' && sel.uid === S.J[j].campo[c].uid) ? { t: 'campo', j, c, uid: S.J[j].campo[c].uid } : null; AX.vibrar(5); refrescar();
    });
    const soltar = () => { sel = null; aviso = ''; armado = 0; };
    return { refrescar, soltar, decir: (m) => { aviso = m; refrescar(); }, info: (x) => { if (T.animando()) return; sel = x; aviso = ''; refrescar(); } };
  }

  // ---------- cómo se juega ----------
  function ayuda(alTerminar) {
    const E = UI().ELEM, hojas = [
      ['Tu meta', (c) => { c.append(ej(['T01', 'F13'])); return 'Cada base empieza con 30 de vida. Gana quien deje la del otro en 0. Tus criaturas atacan por ti; tú decides a quién.'; }],
      ['Energía y cartas', (c) => { c.append(ej(['T10', 'A30', 'T32', 'T34'])); return 'Cada turno robas 1 carta y tienes 1 de energía más, hasta 8. Las cartas que puedes pagar se iluminan. Hay criaturas, hechizos, equipo para tus criaturas, terrenos que duran 3 turnos y trampas que el rival no ve.'; }],
      ['Atacar', (c) => { const f = el('div', 'ms-ejp'); [['Lo vences', 'bien'], ['Caen los dos', 'medio'], ['La pierdes', 'mal']].forEach(([t, k]) => { const x = el('span', 'ms-previa', t); x.dataset.tono = k; f.append(x); }); c.append(f); return 'Una criatura ataca desde el turno siguiente al que llega. Tócala y verás qué pasaría con cada objetivo antes de decidir. En un combate, las dos se golpean a la vez.'; }],
      ['Elementos', (c) => { const f = el('div', 'ms-rueda'); ['F', 'T', 'A', 'R', 'E', 'F'].forEach((e, i) => { if (i) f.append(el('i', '', '▸')); const x = el('span'); x.append(UI().iconoElem(e, 26), el('small', '', E[e])); f.append(x); }); c.append(f); return 'Cada elemento hace 2 de daño extra al que sigue: Fuego vence a Tierra, Tierra a Agua, Agua a Redstone, Redstone a Ender y Ender a Fuego.'; }],
      ['El poder de tu base', (c) => { const l = el('ul', 'ct-lista'); for (const e of 'TFARE') { const i = el('li'); i.append(el('b', '', `${E[e]}, ${PODER[e][0]}: `), PODER[e][1]); l.append(i); } c.append(l); return 'Cuesta 2 de energía y se usa una vez por turno. Depende del elemento que más se repite en tu mazo.'; }],
      ['Habilidades', (c) => { c.append(UI().glosario()); return 'Los dibujos pequeños de cada carta dicen qué sabe hacer.'; }]
    ];
    const ej = (ids) => { const f = el('div', 'ms-ej'); ids.forEach((i) => f.append(UI().cartaEl(UI().carta(i), { peq: true }))); return f; };
    let k = 0; const v = ventana('Cómo se juega', alTerminar), cu = el('div', 'ms-ayuda'), pie = el('div', 'ct-acc-fila'), pt = el('div', 'ms-puntos'); v.caja.append(cu, pt, pie);
    const ver = () => { const [t, f] = hojas[k]; cu.replaceChildren(el('h4', '', t)); const c = el('div'); const tx = f(c); cu.append(el('p', '', tx), c); pt.replaceChildren(...hojas.map((_, i) => el('i', i === k ? 'on' : ''))); pie.replaceChildren(boton(k ? 'Atrás' : 'Saltar', 'btn-vidrio', () => { if (k) { k--; ver(); } else v.cerrar(); }), boton(k < hojas.length - 1 ? 'Siguiente' : '¡A jugar!', 'btn-madera', () => { if (k < hojas.length - 1) { k++; ver(); } else v.cerrar(); })); };
    ver(); AX.guardar('cartas.tutorial', 1);
  }

  window.Duelo = { crear, manejar, ayuda, preguntar, ventana, verCarta, espera, opcionesDe, PODER, CARA };
})();
