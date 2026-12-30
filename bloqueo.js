// Pantalla de bloqueo y centro de control del celular de AntraxCraft.
// Los avisos salen de lo que ya sabe la app (mensajes, trofeos, recompensa del día) y de /avisos/lista del servicio.
(() => {
  'use strict';
  const { el, icono } = AX;
  const $ = (id) => document.getElementById(id);
  const pad2 = (n) => String(n).padStart(2, '0');
  const C = window.ANTRAX;

  // ---------- Avisos ----------
  let remotos = [], remotosT = 0, cargando = false;
  const ICO = { mensaje: 'mensajes', contacto: 'contactos', noticia: 'novedades', trofeo: 'trofeos', conexion: 'cuenta', comunidad: 'comunidad', soporte: 'soporte' };
  async function cargarRemotos(forzar) {
    const s = window.Social && Social.sesion();
    if (!s) { remotos = []; return; }
    if (cargando || (!forzar && Date.now() - remotosT < 30000)) return;
    cargando = true;
    try { const d = await Social.api('/avisos/lista'); remotos = d.avisos || []; remotosT = Date.now(); } catch (e) { /* sin conexión: se muestran los locales */ }
    cargando = false;
  }
  function hace(t) {
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return 'ahora'; if (m < 60) return `hace ${m} min`;
    const h = Math.round(m / 60); return h < 24 ? `hace ${h} h` : `hace ${Math.round(h / 24)} d`;
  }
  function avisos() {
    const out = [], now = Date.now();
    const est = window.Social ? Social.estado() : { noLeidos: 0, solicitudes: 0, comunidad: 0 };
    const logged = !!(window.Social && Social.sesion());
    if (logged && est.noLeidos > 0) out.push({ ico: 'mensajes', titulo: 'Mensajes', texto: est.noLeidos === 1 ? 'Tienes 1 mensaje sin leer' : `Tienes ${est.noLeidos} mensajes sin leer`, t: now, ir: 'mensajes', n: est.noLeidos });
    if (logged && est.solicitudes > 0) out.push({ ico: 'contactos', titulo: 'Contactos', texto: est.solicitudes === 1 ? 'Tienes 1 solicitud de contacto' : `Tienes ${est.solicitudes} solicitudes de contacto`, t: now - 1, ir: 'contactos', n: est.solicitudes });
    if (window.Recompensas && Recompensas.pendienteHoy()) out.push({ ico: 'regalo', titulo: 'Recompensa diaria', texto: 'Tu premio de hoy te espera. ¡Mantén tu racha!', t: now - 2, ir: 'recompensas', n: new Date().toDateString() });
    const tr = window.Trofeos ? Trofeos.resumen() : null;
    if (tr && tr.listos > 0) out.push({ ico: 'buzon', titulo: 'Buzón', texto: tr.listos === 1 ? 'Tienes 1 premio por recoger en el servidor' : `Tienes ${tr.listos} premios por recoger en el servidor`, t: now - 3, ir: 'buzon', n: tr.listos });
    if (logged && est.clan > 0) out.push({ ico: 'bandera', titulo: 'Clan', texto: est.clan === 1 ? 'Tienes 1 invitación o solicitud de clan' : `Tienes ${est.clan} invitaciones o solicitudes de clan`, t: now - 3.5, ir: 'clan', n: est.clan });
    if (logged && est.cartas > 0) out.push({ ico: 'espada2', titulo: 'Batalla de cartas', texto: est.cartas === 1 ? 'Tienes 1 batalla esperando' : `Tienes ${est.cartas} batallas esperando`, t: now - 3.7, ir: 'batallas', n: est.cartas });
    if (logged && est.comunidad > 0) out.push({ ico: 'comunidad', titulo: 'Comunidad', texto: est.comunidad === 1 ? 'Hay 1 encuesta o sorteo esperándote' : `Hay ${est.comunidad} encuestas o sorteos esperándote`, t: now - 4, ir: 'comunidad', n: est.comunidad });
    for (const a of remotos) {
      if (a.tipo === 'mensaje' || now - a.t > 86400000) continue;
      const texto = a.tipo === 'conexion' ? `${a.titulo} ${a.texto}` : a.texto;
      out.push({ id: a.id, ico: ICO[a.tipo] || 'aviso', titulo: a.tipo === 'conexion' ? 'Servidor' : a.titulo, texto, t: a.t, ir: a.ir || '', tag: a.tag || '' });
    }
    return out.sort((x, y) => y.t - x.t);
  }
  // ---------- Descartar ----------
  // Se recuerda por persona en este celular. Los que cuentan cosas (mensajes, trofeos…) vuelven solo si llega algo más; la recompensa, al día siguiente.
  const claveD = () => 'avisosDescartados.' + (((window.Social && Social.sesion()) || {}).usuario || '').toLowerCase();
  const firma = (a) => (a.id ? 'r' + a.id : 'l' + a.ir);
  function visibles() {
    const D = AX.leer(claveD(), {}), todos = avisos(); let cambio = false;
    const cuentas = new Map(todos.filter((a) => !a.id).map((a) => [firma(a), a.n]));
    for (const k of Object.keys(D)) {
      if (k[0] === 'l') { if (!cuentas.has(k) && yaCargo(k)) { delete D[k]; cambio = true; } else if (cuentas.has(k) && typeof D[k] === 'number' && cuentas.get(k) < D[k]) { D[k] = cuentas.get(k); cambio = true; } }
      else if (Date.now() - D[k] > 3 * 86400000) { delete D[k]; cambio = true; }
    }
    if (cambio) AX.guardar(claveD(), D);
    return todos.filter((a) => { const v = D[firma(a)]; return v === undefined || (!a.id && (typeof a.n === 'number' ? a.n > v : a.n !== v)); });
  }
  // Hasta que los datos llegan, un contador en cero no significa que ya no haya nada. La recompensa se compara por día y no hace falta borrarla.
  function yaCargo(k) { if (k === 'lrecompensas') return false; if (k === 'ltrofeos') { const t = window.Trofeos && Trofeos.resumen(); return !!(t && t.cargado); } return !!(window.Social && Social.sesion() && Social.estado().clan !== undefined); }
  function descartar(lista) { const D = AX.leer(claveD(), {}); for (const a of lista) D[firma(a)] = a.id ? Date.now() : a.n; AX.guardar(claveD(), D); }
  // Tarjeta con su X; también se quita deslizándola a un lado.
  function fila(a, alIr, alQuitar) {
    const f = el('div', 'aviso-fila'), b = tarjeta(a, alIr), x = el('button', 'aviso-x'); x.type = 'button'; x.setAttribute('aria-label', 'Descartar aviso: ' + a.titulo); x.append(icono('cerrar', 16)); f.append(b, x);
    const quitar = (lado) => {
      if (f.dataset.fuera) return; f.dataset.fuera = '1'; AX.vibrar(8); descartar([a]); const fin = () => alQuitar(); if (AX.reducido()) { fin(); return; }
      f.style.height = f.offsetHeight + 'px'; f.style.transition = 'transform .2s ease-in, opacity .2s, height .18s .16s, margin .18s .16s'; void f.offsetWidth; f.style.transform = `translateX(${lado * 110}%)`; f.style.opacity = '0'; f.style.height = '0'; f.style.marginBottom = '-9px'; setTimeout(fin, 350);
    };
    x.addEventListener('click', (e) => { e.stopPropagation(); quitar(1); });
    let p = null;
    f.addEventListener('pointerdown', (e) => { if (e.target.closest('.aviso-x')) return; p = { x: e.clientX, y: e.clientY, id: e.pointerId, lado: false }; });
    f.addEventListener('pointermove', (e) => {
      if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (!p.lado) { if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { p = null; return; } if (Math.abs(dx) < 12) return; p.lado = true; b.dataset.arrastre = '1'; f.style.transition = 'none'; try { f.setPointerCapture(p.id); } catch (er) { /* sin captura */ } }
      e.stopPropagation(); f.style.transform = `translateX(${dx}px)`; f.style.opacity = String(Math.max(0.25, 1 - Math.abs(dx) / 260));
    });
    const suelta = (e) => {
      if (!p) return; const dx = e.clientX - p.x, l = p.lado; p = null; if (!l) return; setTimeout(() => { b.dataset.arrastre = ''; }, 60);
      if (e.type === 'pointerup' && Math.abs(dx) > 90) quitar(Math.sign(dx)); else { f.style.transition = 'transform .2s, opacity .2s'; f.style.transform = ''; f.style.opacity = ''; }
    };
    f.addEventListener('pointerup', suelta); f.addEventListener('pointercancel', suelta); return f;
  }
  function tarjeta(a, alIr) {
    const b = el('button', 'aviso-tarjeta'); b.type = 'button';
    const ic = el('span', 'aviso-ico'); ic.append(icono(a.ico, 20));
    const tx = el('span', 'aviso-tx'); tx.append(el('strong', '', a.titulo), el('span', '', a.texto));
    b.append(ic, tx, el('small', '', hace(a.t)));
    b.addEventListener('click', () => { if (b.dataset.arrastre === '1') return; AX.vibrar(6); alIr(a); });
    return b;
  }

  // ---------- Pantalla de bloqueo ----------
  const bq = $('bloqueo');
  let bloqueado = false, relojT = 0;
  function pintarReloj() {
    const d = new Date(), h = d.getHours();
    if (window.Aero) Aero.pintarReloj($('bq-hora'), d); else $('bq-hora').textContent = `${h % 12 || 12}:${pad2(d.getMinutes())}`;
    const f = d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
    $('bq-fecha').textContent = f.charAt(0).toUpperCase() + f.slice(1);
  }
  function pintarAvisosBloqueo() {
    const cont = $('bq-avisos'); cont.replaceChildren();
    const lista = visibles();
    if (!lista.length) { cont.append(el('p', 'bq-vacio', 'Sin avisos nuevos')); return; }
    for (const a of lista.slice(0, 4)) cont.append(fila(a, (x) => desbloquear(x), () => { if (bloqueado) pintarAvisosBloqueo(); }));
    if (lista.length > 4) cont.append(el('p', 'bq-mas', `+${lista.length - 4} más en el centro de control`));
  }
  function bloquear() {
    if (bloqueado || !bq) return;
    bloqueado = true; cerrarCentro();
    if (window.Juegos && Juegos.activo()) history.back();
    bq.style.transform = ''; bq.style.transition = ''; bq.hidden = false; document.body.classList.add('bloqueado');
    pintarReloj(); pintarAvisosBloqueo(); clearInterval(relojT); relojT = setInterval(pintarReloj, 10000);
    if (window.Recompensas && Social.sesion()) Recompensas.recargar && Recompensas.recargar();
    cargarRemotos(true).then(() => { if (bloqueado) pintarAvisosBloqueo(); });
    setTimeout(() => { if (bloqueado) pintarAvisosBloqueo(); }, 1500);
  }
  function desbloquear(destino) {
    if (!bloqueado) return;
    bloqueado = false; clearInterval(relojT); if (window.Aero) Aero.sonar('desbloquear');
    const fin = () => { bq.hidden = true; bq.style.transform = ''; bq.style.transition = ''; document.body.classList.remove('bloqueado'); if (destino && window.Avisos) Avisos.abrir(destino.ir, destino.tag); };
    if (AX.reducido()) { fin(); return; }
    bq.style.transition = 'transform .32s cubic-bezier(.3,.8,.3,1), opacity .32s'; bq.style.transform = 'translateY(-100%)'; bq.style.opacity = '0';
    setTimeout(() => { fin(); bq.style.opacity = ''; }, 330);
  }
  if (bq) {
    $('bq-flecha').append(icono('arriba', 22));
    $('bq-entrar').addEventListener('click', () => desbloquear());
    // Arrastrar hacia arriba para entrar
    let y0 = null, t0 = 0, dy = 0, mov = false;
    bq.addEventListener('pointerdown', (e) => { y0 = e.clientY; t0 = performance.now(); dy = 0; mov = false; bq.style.transition = 'none'; bq._pid = e.pointerId; });
    bq.addEventListener('pointermove', (e) => {
      if (y0 === null) return; dy = Math.min(0, e.clientY - y0);
      if (dy < -8) { if (!mov) { try { bq.setPointerCapture(bq._pid); } catch { /* sin captura */ } } mov = true; bq.querySelectorAll('.aviso-tarjeta').forEach((b) => { b.dataset.arrastre = '1'; }); }
      bq.style.transform = `translateY(${dy}px)`; bq.style.opacity = String(Math.max(0.3, 1 + dy / 500));
    });
    const soltar = () => {
      if (y0 === null) return;
      const v = -dy / Math.max(1, performance.now() - t0);                   // píxeles por milisegundo
      y0 = null;
      if (dy < -110 || (dy < -40 && v > 0.5)) { bq.style.opacity = ''; desbloquear(); }
      else { bq.style.transition = 'transform .25s, opacity .25s'; bq.style.transform = ''; bq.style.opacity = ''; }
      setTimeout(() => bq.querySelectorAll('.aviso-tarjeta').forEach((b) => { b.dataset.arrastre = ''; }), 60);
    };
    bq.addEventListener('pointerup', soltar); bq.addEventListener('pointercancel', soltar);
    document.addEventListener('keydown', (e) => { if (bloqueado && (e.key === 'ArrowUp' || e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); desbloquear(); } });
    window.addEventListener('social-cambio', () => { if (bloqueado) pintarAvisosBloqueo(); });
  }

  // ---------- Centro de control ----------
  const centro = $('centro');
  let abierto = false;
  const Son = () => (window.Atrapagemas && Atrapagemas.Son) || null;
  function aplicarAnimaciones(on) { AX.guardar('animaciones', on); document.body.classList.toggle('sin-anim', !on); if (window.Fondo && window.Aero) { Fondo.calidad(Aero.nivel()); FondoApp.repintar(); } else if (window.Escena) Escena.animar(on); const sw = $('sw-anim'); if (sw) sw.setAttribute('aria-checked', String(on)); }
  function aplicarSonido(mudo) { const s = Son(); if (s && s.mudo() !== mudo) s.alternar(); const sw = $('sw-son'); if (sw) sw.setAttribute('aria-checked', String(!mudo)); }
  function aplicarVibracion(on) { AX.guardar('vibracion', on); const sw = $('sw-vib'); if (sw) sw.setAttribute('aria-checked', String(on)); }
  const TILES = [
    { id: 'sonido', nombre: 'Sonido', on: () => { const s = Son(); return !(s && s.mudo()); }, ico: () => (Son() && Son().mudo() ? 'silencio' : 'sonido'), alternar: () => { const s = Son(); aplicarSonido(!(s && s.mudo())); } },
    { id: 'vibracion', nombre: 'Vibración', on: () => AX.leer('vibracion', true), ico: () => 'vibracion', alternar: () => aplicarVibracion(!AX.leer('vibracion', true)) },
    { id: 'animaciones', nombre: 'Animaciones', on: () => !AX.reducido(), ico: () => 'animacion', alternar: () => aplicarAnimaciones(AX.reducido()) },
    { id: 'bloqueo', nombre: 'Bloqueo al abrir', on: () => AX.leer('bloqueo', true), ico: () => 'bloqueo', alternar: () => { const v = !AX.leer('bloqueo', true); AX.guardar('bloqueo', v); const sw = $('sw-bloqueo'); if (sw) sw.setAttribute('aria-checked', String(v)); } },
    { id: 'bloquear', nombre: 'Bloquear ahora', accion: true, ico: () => 'bloqueo', alternar: () => { cerrarCentro(); setTimeout(bloquear, 120); } },
    { id: 'abiertas', nombre: 'Apps abiertas', accion: true, ico: () => 'capas', alternar: () => { cerrarCentro(); setTimeout(() => window.Aero && Aero.abrirFlip(), 200); } },
    { id: 'discord', nombre: 'Discord', accion: true, ico: () => 'chat', alternar: () => { window.open(C.discord, '_blank', 'noopener,noreferrer'); } },
    { id: 'facebook', nombre: 'Facebook', accion: true, ico: () => 'facebook', alternar: () => { window.open(C.facebook, '_blank', 'noopener,noreferrer'); } }
  ];
  function pintarTiles() {
    const cont = $('centro-tiles'); cont.replaceChildren();
    for (const t of TILES) {
      const b = el('button', 'tile' + (t.accion ? ' accion' : '')); b.type = 'button'; b.dataset.tile = t.id; b.append(icono(t.ico(), 22), el('span', '', t.nombre));
      if (!t.accion) { b.setAttribute('aria-pressed', String(!!t.on())); b.classList.toggle('on', !!t.on()); }
      b.addEventListener('click', () => { AX.vibrar(8); t.alternar(); if (abierto) pintarTiles(); });
      cont.append(b);
    }
  }
  function pintarAvisosCentro() {
    const cont = $('centro-avisos'); cont.replaceChildren();
    const lista = visibles(), tit = cont.previousElementSibling; let bt = document.getElementById('centro-borrar');
    if (!bt) { bt = el('button', 'centro-borrar', 'Borrar todo'); bt.id = 'centro-borrar'; bt.type = 'button'; tit.append(bt); bt.addEventListener('click', () => { AX.vibrar([8, 30, 8]); descartar(visibles()); pintarAvisosCentro(); }); }
    bt.hidden = lista.length < 2;
    if (!lista.length) { cont.append(el('p', 'bq-vacio', 'Sin avisos por ahora')); return; }
    for (const a of lista.slice(0, 8)) cont.append(fila(a, (x) => { cerrarCentro(); Avisos.abrir(x.ir, x.tag); }, () => { if (abierto) pintarAvisosCentro(); }));
    if (lista.length > 8) cont.append(el('p', 'bq-mas', `+${lista.length - 8} más`));
  }
  function abrirCentro() {
    if (abierto || bloqueado || (window.Juegos && Juegos.activo())) return;
    abierto = true; centro.hidden = false; pintarTiles(); pintarAvisosCentro();
    requestAnimationFrame(() => centro.classList.add('abierto'));
    cargarRemotos(true).then(() => { if (abierto) pintarAvisosCentro(); });
    AX.guardar('avisosVistos', Date.now()); $('tirador').classList.remove('nuevo');
  }
  function cerrarCentro() {
    if (!abierto) return; abierto = false; centro.classList.remove('abierto');
    setTimeout(() => { if (!abierto) centro.hidden = true; }, AX.reducido() ? 0 : 260);
  }
  if (centro) {
    $('centro-sol').append(icono('sol', 20));
    const rango = $('centro-rango'); rango.value = String(AX.leer('brillo', 0));
    const atenuador = el('div', 'atenuador'); atenuador.setAttribute('aria-hidden', 'true'); document.getElementById('telefono').append(atenuador);
    const poner = (v) => { atenuador.style.background = `rgba(0,0,0,${(v / 100).toFixed(2)})`; };
    poner(Number(rango.value));
    rango.addEventListener('input', () => { poner(Number(rango.value)); }); rango.addEventListener('change', () => AX.guardar('brillo', Number(rango.value)));
    $('tirador').addEventListener('click', () => { AX.vibrar(6); abierto ? cerrarCentro() : abrirCentro(); });
    centro.addEventListener('click', (e) => { if (e.target === centro) cerrarCentro(); });
    $('centro-cerrar').addEventListener('click', cerrarCentro);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierto) { e.preventDefault(); cerrarCentro(); } });
    // Deslizar hacia abajo desde el borde de arriba abre el centro; hacia arriba sobre la hoja lo cierra.
    const tel = $('telefono'); let ini = null;
    tel.addEventListener('touchstart', (e) => { const t = e.touches[0], r = tel.getBoundingClientRect(); ini = (t.clientY - r.top < 34 && !abierto) ? { y: t.clientY } : (abierto ? { y: t.clientY, cierra: true } : null); }, { passive: true });
    tel.addEventListener('touchmove', (e) => {
      if (!ini) return; const dy = e.touches[0].clientY - ini.y;
      if (!ini.cierra && dy > 46) { ini = null; abrirCentro(); }
      else if (ini.cierra && dy < -60) { ini = null; cerrarCentro(); }
    }, { passive: true });
    tel.addEventListener('touchend', () => { ini = null; }, { passive: true });
    $('tirador').append(el('i'));
    // Punto de aviso en el tirador si llegó algo nuevo
    setInterval(async () => { await cargarRemotos(false); const vistos = AX.leer('avisosVistos', 0); $('tirador').classList.toggle('nuevo', visibles().some((a) => a.id && a.t > vistos)); }, 45000);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { AX.guardar('ocultoDesde', Date.now()); return; }
    const desde = AX.leer('ocultoDesde', 0);
    if (desde && Date.now() - desde > 10 * 60000 && AX.leer('bloqueo', true) && !(window.Juegos && Juegos.activo())) bloquear();
  });

  window.Bloqueo = {
    recuperar() { const habia = Object.keys(AX.leer(claveD(), {})).length; AX.guardar(claveD(), {}); return habia; },
    bloquear, desbloquear, abrirCentro, cerrarCentro, estaBloqueado: () => bloqueado, pintarTiles,
    // Al abrir la app: solo si no viene de una notificación, de un enlace de instalación o de una pantalla guardada.
    alIniciar() {
      const q = new URLSearchParams(location.search);
      if (!AX.leer('bloqueo', true) || q.has('i') || q.has('invita') || q.has('ir') || location.hash || (history.state && history.state.app) || document.body.classList.contains('en-bienvenida')) return;
      bloquear();
    }
  };
})();
