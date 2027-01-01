// Aero de taberna (0.30): luz, profundidad, transiciones, cambio de apps en 3D, temas, relojes y sonidos del celular.
(() => {
  'use strict';
  const { el, icono } = AX;
  const $ = (id) => document.getElementById(id);
  const tel = $('telefono'), cuerpo = document.body;
  const quieto = () => AX.reducido();

  // ---------- Calidad: la app mide cómo va y elige. 3 alta, 2 media, 1 ahorro ----------
  let nivel = 3;
  const pedida = () => String(AX.leer('calidad', 'auto'));
  function ponerNivel(n) {
    nivel = Math.max(1, Math.min(3, n)); cuerpo.dataset.cal = String(nivel);
    if (window.Fondo) Fondo.calidad(nivel);
    if (window.FondoApp) FondoApp.repintar();
    const nota = $('calidad-nota'); if (nota) nota.textContent = pedida() === 'auto' ? `Automática: ahora en ${['', 'ahorro', 'media', 'alta'][nivel]}, según tu celular.` : 'Alta: todo el cristal y la luz. Ahorro: fondo fijo, gasta menos batería.';
  }
  function nivelInicial() {
    const p = pedida(); if (p !== 'auto') return Number(p) || 2;
    // En celulares la automática empieza en media: se ve casi igual y se siente ligera. La alta se elige en Ajustes.
    const g = AX.leer('calidadAuto', null), tope = matchMedia('(pointer:coarse)').matches || (navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency || 8) <= 4 ? 2 : 3;
    return g && Date.now() - g.t < 14 * 864e5 ? Math.min(g.n, tope) : tope;
  }
  function medirFluidez(rondas = 2) {
    if (pedida() !== 'auto' || quieto() || nivel === 1) return;
    const d = []; let a = 0;
    const paso = (t) => {
      if (document.hidden || cuerpo.classList.contains('en-juego')) return;
      if (a) d.push(t - a); a = t;
      if (d.length < 90) { requestAnimationFrame(paso); return; }
      const m = d.sort((x, y) => x - y)[Math.floor(d.length * .7)];
      if (m > 24) { ponerNivel(nivel - 1); AX.guardar('calidadAuto', { n: nivel, t: Date.now() }); if (rondas) setTimeout(() => medirFluidez(rondas - 1), 1500); }
      else AX.guardar('calidadAuto', { n: nivel, t: Date.now() });
    };
    requestAnimationFrame(paso);
  }

  // También se mide mientras deslizas o abres una app, que es cuando un tirón se nota.
  let malos = 0;
  function anotarTirones(d) { if (pedida() !== 'auto' || nivel === 1 || d.length < 12) return; const m = [...d].sort((x, y) => x - y)[Math.floor(d.length * .75)]; malos = m > 26 ? malos + 1 : Math.max(0, malos - .5); if (malos >= 3) { malos = 0; ponerNivel(nivel - 1); AX.guardar('calidadAuto', { n: nivel, t: Date.now() }); } }

  // ---------- Luz: el brillo del cristal y la profundidad del fondo siguen al celular (o al dedo) ----------
  let lx = 0, ly = 0, plx = 9, pagina = 0, luzRaf = 0, giro0 = null;
  function luz() {
    luzRaf = 0; if (window.Fondo) Fondo.mover(lx * .8 + (nivel === 3 ? pagina * .55 : 0), ly);
    if (nivel < 3 || quieto() || Math.abs(lx - plx) < .03) return; plx = lx;
    const v = cuerpo.dataset.vista === 'casa' ? document.querySelectorAll('.gadget,.dock,.app-ico') : document.querySelectorAll('.perfil-tarjeta,.holo');
    for (const n of v) n.style.setProperty('--lx', lx.toFixed(2));
  }
  const pedirLuz = () => { if (!luzRaf) luzRaf = requestAnimationFrame(luz); };
  function alGirar(e) {
    if (e.gamma === null || !AX.leer('giro', true)) return;
    if (!giro0) giro0 = { g: e.gamma, b: e.beta };
    giro0.g += (e.gamma - giro0.g) * .01; giro0.b += (e.beta - giro0.b) * .01;            // el centro se adapta a cómo sostienes el celular
    lx = Math.max(-1, Math.min(1, (e.gamma - giro0.g) / 22)); ly = Math.max(-1, Math.min(1, (e.beta - giro0.b) / 26)); pedirLuz();
  }
  window.addEventListener('deviceorientation', alGirar);
  const pideGiro = () => { const D = window.DeviceOrientationEvent; if (D && typeof D.requestPermission === 'function') D.requestPermission().catch(() => undefined); };
  tel.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = tel.getBoundingClientRect(); lx = ((e.clientX - r.left) / r.width - .5) * 2; ly = ((e.clientY - r.top) / r.height - .5) * 2; pedirLuz(); }, { passive: true });
  // Onda de luz donde tocas el fondo, y destello en lo que tocas
  tel.addEventListener('pointerdown', (e) => {
    if (quieto()) return; const r = tel.getBoundingClientRect();
    if (window.Fondo && (cuerpo.dataset.vista === 'casa' || cuerpo.classList.contains('bloqueado')) && !cuerpo.classList.contains('en-juego')) Fondo.onda((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    const b = e.target.closest && e.target.closest('.btn-madera,.btn-vidrio,.chip,.tile,.gadget,.juego-poster,.tema');
    if (!b || b.disabled) return; const q = b.getBoundingClientRect(), d = el('span', 'destello'); d.style.left = e.clientX - q.left + 'px'; d.style.top = e.clientY - q.top + 'px'; b.append(d); setTimeout(() => d.remove(), 620);
  }, { passive: true });

  // ---------- Sonidos del sistema: campanillas cortas hechas en el momento (apagados al inicio) ----------
  let ac = null;
  const NOTAS = { abrir: [[523, 0], [784, .05]], cerrar: [[784, 0], [523, .05]], desbloquear: [[392, 0], [587, .07], [784, .14], [1175, .21]], tema: [[659, 0], [988, .08], [1319, .16]] };
  function sonar(n) {
    if (!AX.leer('sonidosSistema', false) || !NOTAS[n]) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      for (const [f, d] of NOTAS[n]) for (const [mul, vol] of [[1, .05], [2.01, .018]]) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + d; o.type = 'sine'; o.frequency.value = f * mul; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .55); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .6); }
    } catch (e) { /* sin audio */ }
  }

  // ---------- Abrir y cerrar: la app nace del icono y vuelve a él ----------
  let origen = null;
  document.addEventListener('pointerdown', (e) => { const a = e.target.closest && e.target.closest('.app,.gadget,.aviso-tarjeta'); origen = a ? { n: a.querySelector('.app-ico') || a, t: Date.now() } : null; }, true);
  const EN_DOCK = { inicio: 'inicio', novedades: 'novedades', juegos: 'juegos', trofeos: 'trofeos' };
  const iconoDe = (v) => document.querySelector(`${EN_DOCK[v] ? '#dock' : '#apps'} .app[data-app="${v}"] .app-ico`);
  function caja(n) { const r = n.getBoundingClientRect(), t = tel.getBoundingClientRect(); return { x: r.left - t.left, y: r.top - t.top, w: r.width, h: r.height, W: t.width, H: t.height }; }
  function puerta(c, tono, abre) {
    const p = el('div', 'puerta'); p.style.setProperty('--tv', tono); tel.append(p);
    // Solo cambia transform y opacidad: lo mueve la tarjeta gráfica sin recalcular la pantalla.
    p.style.cssText += `;left:0;top:0;width:${c.W / 4}px;height:${c.H / 4}px;border-radius:9px;transform-origin:0 0`; if (window.Fondo) Fondo.pausa(420);
    const chico = { transform: `translate3d(${c.x}px,${c.y}px,0) scale(${c.w * 4 / c.W},${c.h * 4 / c.H})` }, todo = { transform: 'translate3d(0,0,0) scale(4)' };
    const a = p.animate(abre ? [{ ...chico, opacity: 1 }, { ...todo, opacity: .75, offset: .62 }, { ...todo, opacity: 0 }] : [{ ...todo, opacity: 0 }, { ...todo, opacity: .5, offset: .12 }, { ...chico, opacity: .9, offset: .82 }, { ...chico, opacity: 0 }], { duration: abre ? 340 : 300, easing: 'cubic-bezier(.22,.9,.24,1)' });
    a.onfinish = a.oncancel = () => p.remove(); setTimeout(() => p.remove(), 700);
  }
  let vistaPrevia = 'casa';
  function animar(tipo) {
    const ahora = cuerpo.dataset.vista, antes = vistaPrevia; vistaPrevia = ahora;
    if (window.Fondo) Fondo.enfocar(ahora === 'casa');
    if (quieto()) return; const v = $('vistas');
    if (tipo === 'abrir') {
      sonar('abrir');
      if (ultimaCaja && Date.now() - ultimaCaja.t < 1500) puerta(ultimaCaja.c, tonoDe(ahora), true);
      v.animate([{ opacity: 0, transform: 'scale(.93)' }, { opacity: 0, transform: 'scale(.95)', offset: .25 }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.85,.25,1)' });
    } else if (tipo === 'volver') {
      sonar('cerrar'); const ic = iconoDe(antes); if (ic) { const c = caja(ic); if (c.w && c.y > 0 && c.y < c.H && c.x >= 0 && c.x < c.W) puerta(c, tonoDe(antes), false); }
      v.animate([{ opacity: 0, transform: 'scale(1.09)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.85,.25,1)' });
    } else v.animate([{ opacity: 0, transform: 'translateX(22px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.85,.25,1)' });
  }
  // La caja del icono se mide al tocarlo: cuando la app ya se abrió, el icono deja de estar en pantalla.
  let ultimaCaja = null;
  document.addEventListener('pointerdown', () => { ultimaCaja = origen ? { c: caja(origen.n), t: Date.now() } : null; }, true);

  // ---------- Color de cada app ----------
  const TONOS = { inicio: '#35d07f', novedades: '#ff9d3c', juegos: '#22b8e6', trofeos: '#f5b92e', recompensas: '#ff5f9e', buzon: '#a25bff', ranking: '#f0a020', comunidad: '#b45cff', misiones: '#19c39a', tienda: '#ff7a45', cartas: '#7a5cff', staff: '#ff5348', soporte: '#36b6ff', guia: '#c98a4b', ajustes: '#8d98b3', mensajes: '#30cf68', contactos: '#16b8c9', cuenta: '#ffb02e', perfil: '#ffb02e', navegador: '#3d8bff', chat: '#30cf68' };
  TONOS.referidos = '#ff8a2b';
  const tonoDe = (v) => TONOS[v] || '#8f6bff';

  // ---------- Apps abiertas en 3D ----------
  const abiertas = [];     // { id, titulo, nodo }
  function recordar(id, titulo) {
    if (id === 'casa' || id === 'chat' || id === 'perfil' || (id === 'navegador' && window.Navegador && Navegador.esPrivado())) return;
    const v = $('v-' + id); if (!v || !v.classList.contains('activa')) return;
    const i = abiertas.findIndex((a) => a.id === id); if (i >= 0) abiertas.splice(i, 1);
    const alto = Math.min(1200, $('vistas').scrollTop);
    // La miniatura se copia solo al abrir la vista 3D: copiarla en cada cambio de app causaba tirones.
    const nodo = () => { const o = $('v-' + id); if (!o || o.innerHTML.length > 180000) return null; const n = o.cloneNode(true); n.removeAttribute('id'); n.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); n.querySelectorAll('canvas,input,textarea,select,video,iframe').forEach((x) => x.replaceWith(el('span', 'hueco-mini'))); n.classList.add('activa'); n.style.marginTop = -alto + 'px'; return n; };
    abiertas.unshift({ id, titulo, nodo }); abiertas.length = Math.min(abiertas.length, 6);
  }
  let flip = null;
  function abrirFlip() {
    if (flip || cuerpo.classList.contains('en-juego') || cuerpo.classList.contains('bloqueado')) return;
    if (cuerpo.dataset.vista !== 'casa') recordar(cuerpo.dataset.vista, $('barra-titulo').textContent);
    if (window.Bloqueo) Bloqueo.cerrarCentro();
    const velo = el('section', 'flip'); velo.setAttribute('role', 'dialog'); velo.setAttribute('aria-modal', 'true'); velo.setAttribute('aria-label', 'Aplicaciones abiertas');
    const esc = el('div', 'flip-escena'), pie = el('div', 'flip-pie'); velo.append(esc, pie); tel.append(velo); flip = velo;
    let pos = 0; const W = tel.clientWidth; const cartas = abiertas.map((a) => {
      const b = el('button', 'flip-carta'); b.type = 'button'; b.setAttribute('aria-label', 'Abrir ' + a.titulo); b.style.setProperty('--tv', tonoDe(a.id));
      const cab = el('span', 'flip-cab'); const ic = iconoDe(a.id); if (ic) { const c = ic.cloneNode(true); cab.append(c); } cab.append(el('b', '', a.titulo)); const m = el('span', 'flip-mini'); m.setAttribute('aria-hidden', 'true'); m.inert = true; const k = a.nodo(); if (k) { k.style.width = W + 'px'; m.append(k); }
      b.append(cab, m); b.addEventListener('click', () => { const i = cartas.indexOf(b); if (arrastro) return; if (Math.round(pos) !== i) { ir(i); return; } cerrarFlip(); Nav.ir(a.id); }); esc.append(b); return b;
    });
    if (!cartas.length) esc.append(el('p', 'flip-vacio', 'Aún no has abierto ninguna aplicación. Las que uses aparecerán aquí.'));
    const colocar = (anim) => cartas.forEach((c, i) => { const d = i - pos, f = Math.max(-1.2, d); c.style.transition = anim ? '' : 'none'; c.style.zIndex = String(50 - i); c.style.opacity = d < -1 ? 0 : d < 0 ? String(1 + d) : String(Math.max(0, 1 - Math.max(0, d - 3) * .6)); c.style.transform = `translate3d(${d < 0 ? d * 240 - 26 : d * 62 - 26}px,${d < 0 ? 0 : d * -50 + 34}px,${-Math.max(0, d) * 120}px) rotateY(-24deg)`; c.tabIndex = Math.round(pos) === i ? 0 : -1; });
    const ir = (i) => { pos = Math.max(0, Math.min(cartas.length - 1, i)); AX.vibrar(5); colocar(true); };
    let x0 = null, p0 = 0, arrastro = false;
    esc.addEventListener('pointerdown', (e) => { x0 = e.clientX - e.clientY * .5; p0 = pos; arrastro = false; });
    velo.addEventListener('pointermove', (e) => { if (x0 === null || !cartas.length) return; const d = (e.clientX - e.clientY * .5 - x0) / 130; if (Math.abs(d) > .06) arrastro = true; if (arrastro) { pos = Math.max(-.3, Math.min(cartas.length - .7, p0 - d)); colocar(false); } });
    const suelta = () => { if (x0 === null) return; x0 = null; if (arrastro) { ir(Math.round(pos)); setTimeout(() => { arrastro = false; }, 40); } };
    velo.addEventListener('pointerup', suelta); velo.addEventListener('pointercancel', suelta);
    velo.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > 8) ir(Math.round(pos) + Math.sign(e.deltaY)); }, { passive: true });
    velo.addEventListener('click', (e) => { if ((e.target === velo || e.target === esc) && !arrastro) cerrarFlip(); });
    velo.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowDown') ir(Math.round(pos) + 1); else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ir(Math.round(pos) - 1); else if (e.key === 'Escape') { e.stopPropagation(); cerrarFlip(); } else return; if (cartas.length) cartas[Math.round(pos)].focus(); });
    const cerrar = el('button', 'btn-vidrio chico', 'Cerrar todas'); cerrar.type = 'button'; cerrar.hidden = !cartas.length; cerrar.addEventListener('click', () => { abiertas.length = 0; cerrarFlip(); Nav.ir('casa'); });
    const casa = el('button', 'btn-vidrio chico', cuerpo.dataset.vista === 'casa' ? 'Volver' : 'Ir al inicio'); casa.type = 'button'; casa.addEventListener('click', () => { cerrarFlip(); Nav.ir('casa'); }); pie.append(casa, cerrar);
    cartas.forEach((c) => { c.style.opacity = '0'; c.style.transform = 'translateZ(-60px) scale(1.1)'; }); void velo.offsetWidth; velo.classList.add('abierto'); colocar(true); AX.vibrar(12); velo.tabIndex = -1; velo.focus({ preventScroll: true }); velo._cw = atras(cerrarFlip);
  }
  // El botón Atrás de Android cierra lo que esté encima, en vez de salir de la app (navegadores que lo permiten).
  function atras(cerrar) { if (!window.CloseWatcher) return null; try { const w = new CloseWatcher(); w.onclose = cerrar; return w; } catch (e) { return null; } }
  function cerrarFlip() { if (!flip) return; const f = flip; flip = null; if (f._cw) f._cw.destroy(); f.classList.remove('abierto'); setTimeout(() => f.remove(), quieto() ? 0 : 240); }
  // La barra de abajo: un toque vuelve al inicio; deslizar hacia arriba muestra las apps abiertas.
  for (const id of ['pill', 'puntos']) { const n = $(id); if (!n) continue; let y = null; n.addEventListener('pointerdown', (e) => { y = e.clientY; try { n.setPointerCapture(e.pointerId); } catch (x) { /* sin captura */ } }); n.addEventListener('pointermove', (e) => { if (y !== null && y - e.clientY > 36) { y = null; n.dataset.arrastre = '1'; setTimeout(() => { n.dataset.arrastre = ''; }, 350); abrirFlip(); } }); n.addEventListener('pointerup', () => { y = null; }); n.addEventListener('click', (e) => { if (n.dataset.arrastre) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); }

  // ---------- Relojes ----------
  const PIX = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111', ':': '000010000010000' };
  function svg(w, h, dentro, clase) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('aria-hidden', 'true'); if (clase) s.setAttribute('class', clase); s.innerHTML = dentro; return s; }
  function relojBloques(txt) {
    let x = 0, d = ''; for (const c of txt) { const p = PIX[c], an = c === ':' ? 1 : 3; for (let i = 0; i < 15; i++) { if (p[i] !== '1') continue; const cx = c === ':' ? x : x + i % 3, cy = Math.floor(i / 3); d += `<g transform="translate(${cx * 10} ${cy * 10})"><rect width="10" height="10" fill="var(--ambar)"/><path d="M0 0H10V2H2V10H0z" fill="#fff" opacity=".55"/><path d="M10 0V10H0V8H8V0z" fill="#000" opacity=".32"/><rect x="${3 + (i * 7) % 4}" y="${4 + (i * 5) % 3}" width="2" height="2" fill="#000" opacity=".12"/></g>`; } x += an + 1; }
    return svg((x - 1) * 10, 50, d, 'rj-bloques');
  }
  function relojAnalogo(d, segundos) {
    const h = d.getHours() % 12 + d.getMinutes() / 60, m = d.getMinutes() + d.getSeconds() / 60; let k = '';
    for (let i = 0; i < 60; i++) k += `<rect x="${i % 5 ? 99.4 : 98.4}" y="${i % 5 ? 9 : 8}" width="${i % 5 ? 1.2 : 3.2}" height="${i % 5 ? 5 : 11}" rx=".6" fill="${i % 5 ? 'rgba(255,240,215,.4)' : 'var(--oro)'}" transform="rotate(${i * 6} 100 100)"/>`;
    return svg(200, 200, `<defs><radialGradient id="rjg" cx=".5" cy=".95" r=".9"><stop offset="0" stop-color="var(--ambar)" stop-opacity=".42"/><stop offset=".6" stop-color="#120d20" stop-opacity=".5"/><stop offset="1" stop-color="#0a0714" stop-opacity=".72"/></radialGradient></defs><circle cx="100" cy="100" r="97" fill="url(#rjg)" stroke="rgba(255,240,215,.45)" stroke-width="1.6"/>${k}<path d="M12 82A90 90 0 0 1 188 82Q100 112 12 82z" fill="#fff" opacity=".09"/><rect x="96" y="50" width="8" height="58" rx="3" fill="#fff6e6" transform="rotate(${h * 30} 100 100)"/><rect x="97.3" y="26" width="5.4" height="82" rx="2.6" fill="#fff6e6" transform="rotate(${m * 6} 100 100)"/>${segundos ? `<g class="rj-seg" style="animation-delay:-${(d.getSeconds() + d.getMilliseconds() / 1000).toFixed(2)}s"><rect x="99.2" y="18" width="1.6" height="98" fill="var(--brasa)"/></g>` : ''}<circle cx="100" cy="100" r="6" fill="var(--ambar)"/><circle cx="100" cy="100" r="2.4" fill="#1a1020"/>`, 'rj-analogo');
  }
  const RELOJES = [{ id: 'taberna', nombre: 'Taberna' }, { id: 'fino', nombre: 'Moderno' }, { id: 'bloques', nombre: 'Bloques' }, { id: 'analogo', nombre: 'Agujas' }];
  function pintarReloj(cont, d, estilo) {
    const e = estilo || AX.leer('relojBq', 'taberna'), h = d.getHours() % 12 || 12, m = String(d.getMinutes()).padStart(2, '0'), clave = e + h + m; if (cont.dataset.k === clave) return; cont.dataset.k = clave;
    cont.className = cont.className.replace(/\brj-\S+/g, '').trim() + ' rj-' + e; cont.setAttribute('role', 'img'); cont.setAttribute('aria-label', `${h}:${m}`);
    if (window.Cubos && Cubos.es(e)) Cubos.reloj(cont, d, e); else if (e === 'bloques') cont.replaceChildren(relojBloques(`${h}:${m}`)); else if (e === 'analogo') cont.replaceChildren(relojAnalogo(d, !estilo)); else if (e === 'fino') cont.replaceChildren(el('span', '', String(h).padStart(2, '0')), el('span', '', m)); else cont.textContent = `${h}:${m}`;
  }

  // ---------- Temas ----------
  const TEMAS = [
    { id: 'taberna', nombre: 'Taberna', fondo: 'plaza', acento: 'ambar', pack: 'aero', forma: 'redondeado' },
    { id: 'aurora', nombre: 'Aurora', fondo: 'aurora', acento: 'cielo', pack: 'aero', forma: 'redondeado' },
    { id: 'valle', nombre: 'Valle', fondo: 'cascadas', acento: 'esmeralda', pack: 'cristal', forma: 'circulo' },
    { id: 'nether', nombre: 'Nether', fondo: 'nether', acento: 'brasa', pack: 'aero', forma: 'cuadrado' },
    { id: 'vacio', nombre: 'El vacío', fondo: 'vacio', acento: 'portal', pack: 'cristal', forma: 'circulo' },
    { id: 'bloques', nombre: 'Bloques', fondo: 'castillo', acento: 'ambar', pack: 'bloque', forma: 'cuadrado', reloj: 'bloques' }
  ];
  function ponerTema(t) {
    AX.guardar('acento', t.acento); AX.guardar('pack', t.pack); AX.guardar('forma', t.forma); AX.guardar('letra', t.letra || 'normal'); AX.guardar('marco', t.marco || 'cristal'); if (t.reloj) AX.guardar('relojBq', t.reloj); else if (String(AX.leer('relojBq', '')).startsWith('mc-')) AX.guardar('relojBq', 'taberna');
    if (window.Personal) Personal.aplicar(); if (window.FondoApp) FondoApp.poner(t.fondo); AX.guardar('tema', t.id); construir(); sonar('tema'); AX.vibrar(14); AX.toast(`Tema ${t.nombre}`);
  }
  function radio(cont, lista, actual, pinta, alElegir) {
    cont.replaceChildren(); for (const o of lista) { const b = el('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(o.id === actual)); b.setAttribute('aria-label', o.nombre); pinta(b, o); b.addEventListener('click', () => { AX.vibrar(8); alElegir(o); }); cont.append(b); }
  }
  function construir() {
    const t = $('temas'); if (!t) return;
    const f = AX.leer('fondo', 'plaza'), a = AX.leer('acento', 'ambar'), pk = AX.leer('pack', 'aero'), fo = AX.leer('forma', 'redondeado');
    const TODOS = window.Cubos ? [...TEMAS, ...Cubos.TEMAS] : TEMAS, act = (TODOS.find((x) => x.fondo === f && x.acento === a && x.pack === pk && x.forma === fo) || {}).id;
    const pintaTema = (b, o) => {
      b.className = 'tema'; const im = window.FondoApp ? FondoApp.mini(o.fondo) : ''; if (im) b.style.backgroundImage = `url("${im}")`; const c = window.Personal ? Personal.color(o.acento) : '#ffb347'; b.style.setProperty('--ambar', c);
      const m = el('span', 'tema-iconos'); m.dataset.pack = o.pack; m.dataset.icono = o.forma; for (const [i, tv] of [['mensajes', TONOS.mensajes], ['trofeos', TONOS.trofeos], ['cartas', TONOS.cartas], ['regalo', TONOS.recompensas]]) { if (window.Cubos && Cubos.es(o.pack)) { m.append(Cubos.icoMini(i, o.pack)); continue; } const s = el('span', 'app-ico'); s.style.setProperty('--tono', tv); s.append(icono(i, 14)); m.append(s); } b.append(m, el('b', '', o.nombre));
    };
    radio(t, TEMAS, act, pintaTema, ponerTema);
    if (window.Cubos && $('temas-mc')) { radio($('temas-mc'), Cubos.TEMAS, act, pintaTema, ponerTema); Cubos.construir(radio, (k, v) => { AX.guardar(k, v); Personal.aplicar(); construir(); }); }
    radio($('packs'), [{ id: 'aero', nombre: 'Aero' }, { id: 'cristal', nombre: 'Cristal' }, { id: 'bloque', nombre: 'Bloque' }], pk, (b, o) => { b.className = 'pack'; b.dataset.pack = o.id; const s = el('span', 'app-ico'); s.style.setProperty('--tono', TONOS.juegos); s.append(icono('juegos', 24)); b.append(s, el('span', '', o.nombre)); }, (o) => { AX.guardar('pack', o.id); Personal.aplicar(); construir(); });
    radio($('relojes-bq'), RELOJES, AX.leer('relojBq', 'taberna'), (b, o) => { b.className = 'reloj-op'; const m = el('span', 'reloj-mini'); pintarReloj(m, new Date(), o.id); b.append(m, el('span', '', o.nombre)); }, (o) => { AX.guardar('relojBq', o.id); construir(); });
  }
  function cristal(v) { document.documentElement.style.setProperty('--opaco', (1 - v / 100).toFixed(2)); }

  function interruptor(id, clave, def, alCambiar) { const s = $(id); if (!s) return; s.setAttribute('aria-checked', String(AX.leer(clave, def))); s.addEventListener('click', () => { const v = !AX.leer(clave, def); AX.guardar(clave, v); s.setAttribute('aria-checked', String(v)); AX.vibrar(10); if (alCambiar) alCambiar(v); }); }
  const rc = $('rango-cristal'); if (rc) { rc.value = String(AX.leer('cristal', 55)); rc.addEventListener('input', () => cristal(Number(rc.value))); rc.addEventListener('change', () => AX.guardar('cristal', Number(rc.value))); }
  cristal(AX.leer('cristal', 55));
  const sc = $('sel-calidad'); if (sc) { sc.value = pedida(); sc.addEventListener('change', () => { AX.guardar('calidad', sc.value); AX.guardar('calidadAuto', null); ponerNivel(nivelInicial()); medirFluidez(); }); }
  interruptor('sw-giro', 'giro', true, (v) => { if (v) pideGiro(); else { lx = ly = 0; pedirLuz(); } });
  interruptor('sw-sis', 'sonidosSistema', false, (v) => { if (v) sonar('tema'); });
  const bf = $('btn-color-fondo'); if (bf) bf.addEventListener('click', () => { if (window.Personal) Personal.colorDeFondo(); });

  window.Aero = {
    TONOS, tonoDe, atras, animar, recordar, sonar, abrirFlip, cerrarFlip, pintarReloj, relojAnalogo, construir, nivel: () => nivel,
    pagina(p) { pagina = p; if (nivel === 3) pedirLuz(); }, anotarTirones,
    alMostrar(v) { cuerpo.style.setProperty('--tv', tonoDe(v)); },
    iniciar() { if (window.Personal) Personal.animar = animar; ponerNivel(nivelInicial()); vistaPrevia = cuerpo.dataset.vista || 'casa'; if (window.Fondo) Fondo.enfocar(vistaPrevia === 'casa'); construir(); setTimeout(() => medirFluidez(), 5000); }
  };
})();
