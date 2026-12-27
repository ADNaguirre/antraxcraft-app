// Extras 0.17: misiones, liga, tienda, clanes, duelos, torneo, comentarios de la galería, soporte, mods, panel del staff y fotos en el chat.
// Todo lo que escriben las personas se pinta con textContent: nunca se interpreta como HTML.
(() => {
  'use strict';
  const C = window.ANTRAX, { el, icono } = AX;
  const $ = (id) => document.getElementById(id);
  const api = (ruta, cuerpo) => window.Social.api(ruta, cuerpo || {});
  const sesion = () => (window.Social ? Social.sesion() : null);
  const estado = () => (window.Social ? Social.estado() : { verificada: false });
  const boton = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; if (f) b.addEventListener('click', f); return b; };
  const panel = (t, s) => { const p = el('section', 'panel'); if (t) p.append(el('h3', '', t)); if (s) p.append(el('p', 'panel-sub', s)); return p; };
  const msg = (t, mal) => { const p = el('p', 'form-msg' + (mal ? ' mal' : ''), t); p.setAttribute('role', mal ? 'alert' : 'status'); return p; };
  const pedirSesion = (t) => { const p = panel('Inicia sesión', t); p.append(boton('Iniciar sesión o crear cuenta', 'btn-madera', () => Nav.ir('cuenta'))); return p; };
  const pedirVerificar = () => { const p = panel('Verifica tu nombre', 'Se hace una sola vez, con /celular en el juego.'); p.append(boton('Ir a Perfil', 'btn-vidrio chico', () => Nav.ir('cuenta'))); return p; };
  const verif = () => { const v = el('span', 'verif'); v.title = 'Nombre verificado en el juego'; v.append(icono('check', 13)); return v; };
  const nombreV = (u, vs) => { const n = el('strong', '', u); if ((vs || []).includes(u)) n.append(verif()); return n; };
  function modal(titulo, hijos) {
    document.querySelectorAll('.com-modal').forEach((m) => m.remove());
    const velo = el('div', 'modal-velo com-modal'), caja = el('div', 'modal bloque com-caja');
    caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); if (titulo) caja.setAttribute('aria-label', titulo);
    caja.append(...hijos); velo.append(caja);
    const cerrar = () => { velo.remove(); document.removeEventListener('keydown', tecla); };
    const tecla = (e) => { if (e.key === 'Escape') cerrar(); };
    velo.addEventListener('click', (e) => { if (e.target === velo) cerrar(); });
    document.addEventListener('keydown', tecla); document.body.append(velo);
    return { cerrar, caja };
  }
  const restante = (t) => { const ms = Math.max(0, t - Date.now()), d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4); return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`; };
  const cargando = () => el('p', 'vacio', 'Cargando…');

  // ---------- Adornos (marcos, títulos, colores) ----------
  function aplicarMarco(av, marco) {
    if (!av || !marco) return av;
    av.classList.add('con-marco'); if (marco === 'arcoiris') av.classList.add('arcoiris'); else av.style.setProperty('--marco', marco);
    return av;
  }
  const cosDe = (u) => (AX.leer('cos', {}) || {})[String(u).toLowerCase()] || {};
  const colorChat = (u) => cosDe(u).color || '';

  // ---------- Vista genérica con carga ----------
  async function vista(idCont, alCargar, pintar) {
    const cont = $(idCont); if (!cont) return;
    if (!sesion()) { cont.replaceChildren(pedirSesion('Necesitas una cuenta para usar esta aplicación.')); return; }
    if (!cont.firstChild) cont.append(cargando());
    try { const d = await alCargar(); if (Nav.actual() === cont.closest('.vista').id.slice(2)) { cont.replaceChildren(); pintar(cont, d); } }
    catch (e) { cont.replaceChildren(panel('No se pudo cargar', e.message)); }
  }

  // ---------- Misiones y liga ----------
  const medalla = (n, c) => { const s = el('span', 'medalla'); s.style.setProperty('--m', c); s.textContent = '×' + n; return s; };
  function pintarMisiones() {
    vista('misiones-contenido', async () => ({ m: await api('/misiones/estado'), l: await api('/liga/estado') }), (cont, { m, l }) => {
      const p = panel('Misiones de la semana', `Se renuevan el lunes. Te quedan ${restante(m.termina)}. Cada una da 15 puntos y las tres juntas, 20 más.`);
      for (const x of m.misiones) {
        const f = el('div', 'mision' + (x.reclamada ? ' hecha' : x.lista ? ' lista' : ''));
        const tx = el('div', 'mision-tx'); tx.append(el('strong', '', x.texto));
        const barra = el('div', 'barra'), r = el('span'); r.style.width = Math.round(x.progreso / x.meta * 100) + '%'; barra.append(r);
        tx.append(barra, el('small', '', x.reclamada ? 'Reclamada' : `${AX.formato(x.progreso)} de ${AX.formato(x.meta)}`));
        f.append(tx);
        if (x.lista && !x.reclamada) f.append(boton('Reclamar', 'btn-madera chico', async (e) => { e.target.disabled = true; try { const r2 = await api('/misiones/reclamar', { id: x.id }); AX.toast(`+${r2.puntos} puntos`); AX.vibrar(15); window.Social.refrescarYo(); pintarMisiones(); } catch (er) { AX.toast(er.message); e.target.disabled = false; } }));
        else if (x.reclamada) f.append(icono('check', 22));
        p.append(f);
      }
      const b = boton(m.bonoReclamado ? 'Bono reclamado' : `Reclamar bono de las 3 (+${m.bonoTodas})`, 'btn-madera', async (e) => { e.target.disabled = true; try { await api('/misiones/reclamar', { id: 'todas' }); AX.toast(`+${m.bonoTodas} puntos`); AX.confeti && AX.confeti(innerWidth / 2, innerHeight / 2); pintarMisiones(); } catch (er) { AX.toast(er.message); e.target.disabled = false; } });
      b.disabled = !m.todasListas || m.bonoReclamado; p.append(b); cont.append(p);

      const q = panel('Liga de la semana', 'Quien gane más puntos entre lunes y domingo entra al podio y se lleva puntos extra: 50, 30 y 20.');
      if (l.mia.pos) q.append(el('p', 'nota', `Vas en el puesto ${l.mia.pos} con ${AX.formato(l.mia.puntos)} puntos esta semana.`));
      else q.append(el('p', 'nota', 'Todavía no tienes puntos esta semana. Cumple trofeos o misiones para entrar.'));
      if (!l.actual.length) q.append(el('p', 'vacio', 'Nadie ha sumado puntos aún.'));
      const ul = el('ol', 'liga'); for (const x of l.actual) { const li = el('li'); li.append(el('span', 'liga-pos', '#' + x.pos), nombreV(x.usuario, l.verificados), el('b', '', AX.formato(x.puntos))); ul.append(li); } q.append(ul);
      if (l.pasada.length) { q.append(el('h4', 'subtit', 'Podio de la semana pasada')); const ul2 = el('ol', 'liga'); for (const x of l.pasada) { const li = el('li'); li.append(el('span', 'liga-pos', ['🥇', '🥈', '🥉'][x.pos - 1]), nombreV(x.usuario, l.verificados), el('b', '', AX.formato(x.puntos))); ul2.append(li); } q.append(ul2); }
      if (l.podios.oro + l.podios.plata + l.podios.bronce) { const f = el('div', 'medallas'); f.append(el('span', 'nota', 'Tus podios:')); if (l.podios.oro) f.append(medalla(l.podios.oro, '#ffd36a')); if (l.podios.plata) f.append(medalla(l.podios.plata, '#cfd6e0')); if (l.podios.bronce) f.append(medalla(l.podios.bronce, '#d08a4a')); q.append(f); }
      cont.append(q);
    });
  }

  // ---------- Tienda ----------
  const TIPOS_TIENDA = [['marco', 'Marcos'], ['titulo', 'Títulos'], ['color', 'Colores de chat']];
  let tiendaTipo = 'marco';
  function pintarTienda() {
    vista('tienda-contenido', () => api('/tienda/estado'), (cont, d) => {
      const cab = panel('Tienda de Antrax', 'Cosméticos para tu perfil y tus chats. Se pagan con tus puntos: no dan ventajas en el juego.');
      const pts = el('div', 'tienda-pts'); pts.append(el('b', '', AX.formato(d.puntos)), el('span', '', ' puntos disponibles')); cab.append(pts); cont.append(cab);
      const chips = el('div', 'filtros'); for (const [id, n] of TIPOS_TIENDA) { const b = boton(n, 'chip', () => { tiendaTipo = id; AX.vibrar(5); pintarTienda(); }); b.setAttribute('aria-pressed', String(id === tiendaTipo)); chips.append(b); } cont.append(chips);
      const g = el('div', 'tienda-rejilla');
      for (const it of d.items.filter((x) => x.tipo === tiendaTipo)) {
        const eq = d.equipado[it.tipo] === it.id, c = el('div', 'tienda-item' + (eq ? ' equipado' : ''));
        const vista2 = el('div', 'tienda-vista');
        if (it.tipo === 'marco') { const av = AX.avatar(sesion().usuario); aplicarMarco(av, it.color); vista2.append(av); }
        else if (it.tipo === 'color') { const b = el('span', 'burbuja-demo', 'Hola'); b.style.background = it.color; vista2.append(b); }
        else vista2.append(el('span', 'titulo-demo', it.nombre));
        c.append(vista2, el('strong', '', it.nombre));
        const acc = it.comprado ? boton(eq ? 'Quitar' : 'Usar', eq ? 'btn-vidrio chico' : 'btn-madera chico', async (e) => { e.target.disabled = true; try { await api('/tienda/equipar', { marco: d.equipado.marco, titulo: d.equipado.titulo, color: d.equipado.color, [it.tipo]: eq ? '' : it.id }); await window.Social.sincronizarFotos(true); pintarTienda(); } catch (er) { AX.toast(er.message); e.target.disabled = false; } })
          : boton(`${it.precio} pts`, 'btn-madera chico', async (e) => { if (d.puntos < it.precio) { AX.toast('Te faltan puntos'); return; } e.target.disabled = true; try { await api('/tienda/comprar', { item: it.id }); AX.toast('¡Comprado!'); AX.vibrar(15); window.Trofeos && Trofeos.sincronizar && Trofeos.sincronizar(); pintarTienda(); } catch (er) { AX.toast(er.message); e.target.disabled = false; } });
        if (!it.comprado && d.puntos < it.precio) acc.classList.add('falta');
        c.append(acc); g.append(c);
      }
      cont.append(g);
    });
  }

  // ---------- Reto de trivia (mismas preguntas para todos) ----------
  function retoTrivia(semilla, titulo, alFin) {
    const Q = (window.TRIVIA_PREGUNTAS || []).filter((q) => q[0] === 'o' || q[0] === 'v');
    const rr = AX.rng(semilla | 1), usadas = new Set(), lista = [];
    while (lista.length < 10 && usadas.size < Q.length) { const i = Math.floor(rr() * Q.length); if (usadas.has(i)) continue; usadas.add(i); lista.push(Q[i]); }
    const velo = el('div', 'reto'), caja = el('div', 'reto-caja'); velo.append(caja); document.body.append(velo);
    let n = 0, aciertos = 0, puntos = 0, timer = 0, t0 = 0, fin = false;
    const cerrar = () => { clearInterval(timer); velo.remove(); document.removeEventListener('keydown', esc); };
    const esc = (e) => { if (e.key === 'Escape' && !fin) { if (confirm('¿Salir del reto? Si sales ahora, el resultado cuenta como 0.')) { cerrar(); alFin(0, true); } } };
    document.addEventListener('keydown', esc);
    function pregunta() {
      clearInterval(timer); caja.replaceChildren();
      const q = lista[n], opciones = q[0] === 'o' ? [q[4], ...q[5]] : ['Verdadero', 'Falso'], correcta = q[0] === 'o' ? q[4] : (q[4] === true || q[4] === 'v' || q[4] === 'Verdadero' ? 'Verdadero' : 'Falso');
      const orden = opciones.map((o, i) => ({ o, k: AX.hash(String(semilla) + n + o) })).sort((a, b) => a.k - b.k).map((x) => x.o);
      caja.append(el('p', 'reto-tit', `${titulo} · ${n + 1} de ${lista.length}`), el('h3', '', q[3]));
      const barra = el('div', 'barra'), r = el('span'); barra.append(r); caja.append(barra);
      const fila = el('div', 'reto-ops');
      let respondida = false; t0 = performance.now();
      const resolver = (elegida, bt) => {
        if (respondida) return; respondida = true; clearInterval(timer);
        const ok = elegida === correcta, rapido = Math.max(0, 1 - (performance.now() - t0) / 12000);
        if (ok) { aciertos++; puntos += Math.round(60 + 40 * rapido); }
        for (const b of fila.children) { b.disabled = true; if (b.textContent === correcta) b.classList.add('bien'); }
        if (bt && !ok) bt.classList.add('mal'); AX.vibrar(ok ? 10 : 25);
        setTimeout(() => { n++; if (n >= lista.length) final(); else pregunta(); }, 900);
      };
      for (const o of orden) fila.append(boton(o, 'reto-op', (e) => resolver(o, e.currentTarget)));
      caja.append(fila);
      timer = setInterval(() => { const f = Math.min(1, (performance.now() - t0) / 12000); r.style.width = (100 - f * 100) + '%'; if (f >= 1) resolver(null); }, 100);
    }
    function final() {
      fin = true; clearInterval(timer); caja.replaceChildren();
      caja.append(el('h3', '', 'Reto terminado'), el('div', 'ag-puntos', String(puntos)), el('p', 'ag-sub', `${aciertos} de ${lista.length} aciertos`));
      const m2 = el('div'); caja.append(m2);
      const b = boton('Enviando…', 'btn-madera'); b.disabled = true; caja.append(b);
      alFin(puntos, false, (ok, texto) => { m2.replaceChildren(msg(texto, !ok)); b.textContent = 'Cerrar'; b.disabled = false; b.onclick = cerrar; });
    }
    pregunta();
    return { cerrar };
  }

  // ---------- Torneo diario ----------
  async function pintarTorneo(cont) {
    cont.append(cargando());
    let d; try { d = await api('/torneo/estado'); } catch (e) { cont.replaceChildren(msg(e.message, true)); return; }
    if (!cont.isConnected) return;
    cont.replaceChildren();
    const p = panel('Torneo diario de Trivia', 'Las mismas 10 preguntas para todos. Solo hay un intento por día y cuenta la rapidez.');
    p.append(el('p', 'nota', `Termina en ${restante(d.termina)} · ${d.total} ${d.total === 1 ? 'jugador' : 'jugadores'} hoy.`));
    if (d.hecho) p.append(el('p', 'nota', `Hoy sacaste ${d.mi} puntos (puesto ${d.pos}). ¡Vuelve mañana!`));
    else if (!estado().verificada) p.append(pedirVerificar());
    else p.append(boton('Jugar el torneo de hoy', 'btn-madera', () => {
      if (!confirm('Solo tienes un intento hoy. ¿Empezar ahora?')) return;
      retoTrivia(d.semilla, 'Torneo', async (pts, salio, listo) => { try { await api('/torneo/enviar', { puntos: pts }); window.Social.refrescarYo(); listo && listo(true, 'Resultado guardado.'); } catch (e) { listo && listo(false, e.message); } if (salio) AX.toast('Torneo contado como 0'); pintarComunidadTab(); });
    }));
    cont.append(p);
    const t = panel('Clasificación de hoy'); if (!d.top.length) t.append(el('p', 'vacio', 'Todavía nadie jugó hoy.'));
    const ul = el('ol', 'liga'); d.top.forEach((x, i) => { const li = el('li'); li.append(el('span', 'liga-pos', '#' + (i + 1)), nombreV(x.usuario, d.verificados), el('b', '', AX.formato(x.puntos))); ul.append(li); }); t.append(ul);
    if (d.ayer.length) { t.append(el('h4', 'subtit', 'Ganadores de ayer')); const u2 = el('ol', 'liga'); d.ayer.forEach((x, i) => { const li = el('li'); li.append(el('span', 'liga-pos', ['🥇', '🥈', '🥉'][i]), nombreV(x.usuario, d.verificados), el('b', '', AX.formato(x.puntos))); u2.append(li); }); t.append(u2); }
    cont.append(t);
  }

  // ---------- Duelos ----------
  const NOMBRE_DUELO = { trivia: 'Trivia', corredor: 'Carrera' };
  function jugarDuelo(d, comoRetador) {
    const fin = async (pts, salio, listo) => {
      try { const r = await api('/duelo/resultado', { id: d.id, puntos: pts }); window.Social.refrescarYo(); listo && listo(true, comoRetador ? 'Listo. Avisamos a tu rival.' : (r.gana ? (r.gana.toLowerCase() === sesion().usuario.toLowerCase() ? '¡Ganaste el duelo!' : 'Esta vez ganó tu rival.') : 'Empate.')); }
      catch (e) { listo && listo(false, e.message); AX.toast(e.message); }
      pintarComunidadTab();
    };
    if (d.juego === 'trivia') retoTrivia(d.semilla, 'Duelo', fin);
    else { window.AX_DUELO = { juego: 'corredor', semilla: d.semilla, fin: (m) => fin(m, false, (ok, t) => AX.toast(t)) }; Juegos.abrir('corredor'); }
  }
  async function pintarDuelos(cont) {
    cont.append(cargando());
    let d, amigos = [];
    try { d = await api('/duelo/lista'); amigos = (await api('/contactos')).amigos || []; } catch (e) { cont.replaceChildren(msg(e.message, true)); return; }
    if (!cont.isConnected) return;
    cont.replaceChildren();
    const yo = sesion().usuario.toLowerCase();
    const p = panel('Retar a un contacto', 'Los dos juegan con la misma semilla: gana quien consiga más puntos. Tienes 3 días para responder.');
    if (!estado().verificada) p.append(pedirVerificar());
    else if (!amigos.length) p.append(el('p', 'vacio', 'Agrega contactos para retarlos.'));
    else {
      const sel = el('select', 'campo'); for (const a of amigos) sel.append(new Option(a.usuario, a.usuario));
      const jg = el('select', 'campo'); jg.append(new Option('Trivia (10 preguntas)', 'trivia'), new Option('Carrera de Antrax', 'corredor'));
      const m2 = el('div');
      const b = boton('Crear duelo y jugar', 'btn-madera', async () => { b.disabled = true; try { const r = await api('/duelo/crear', { con: sel.value, juego: jg.value }); jugarDuelo({ id: r.id, juego: r.juego, semilla: r.semilla }, true); } catch (e) { m2.replaceChildren(msg(e.message, true)); } b.disabled = false; });
      p.append(sel, jg, b, m2);
    }
    cont.append(p);
    const q = panel('Tus duelos'); if (!d.duelos.length) q.append(el('p', 'vacio', 'Todavía no has hecho duelos.'));
    for (const x of d.duelos) {
      const mio = x.de.toLowerCase() === yo, rival = mio ? x.a : x.de, f = el('div', 'duelo');
      const tx = el('div', 'duelo-tx'); tx.append(nombreV(rival, d.verificados), el('small', '', `${NOMBRE_DUELO[x.juego] || x.juego} · ${mio ? 'tú retaste' : 'te retó'}`)); f.append(tx);
      const res = el('span', 'duelo-res');
      if (x.estado === 'terminado') { const mis = mio ? x.pde : x.pa, su = mio ? x.pa : x.pde; res.textContent = `${mis} - ${su}`; res.classList.add(mis > su ? 'gane' : mis < su ? 'perdi' : ''); f.append(res); f.append(el('small', 'duelo-est', mis > su ? 'Ganaste' : mis < su ? 'Perdiste' : 'Empate')); }
      else if (x.estado === 'esperando_a' && !mio) { f.append(boton('Jugar', 'btn-madera chico', () => jugarDuelo(x, false)), boton('Rechazar', 'btn-vidrio chico', async () => { try { await api('/duelo/rechazar', { id: x.id }); pintarComunidadTab(); } catch (e) { AX.toast(e.message); } })); }
      else f.append(el('small', 'duelo-est', x.estado === 'esperando_a' ? 'Esperando respuesta' : x.estado === 'jugando_de' ? 'Falta que juegues' : x.estado === 'rechazado' ? 'Rechazado' : 'Vencido'));
      if (x.estado === 'jugando_de' && mio) f.append(boton('Jugar', 'btn-madera chico', () => jugarDuelo(x, true)));
      q.append(f);
    }
    cont.append(q);
  }

  // ---------- Clanes ----------
  async function pintarClanes(cont) {
    cont.append(cargando());
    let d; try { d = await api('/clan/estado'); } catch (e) { cont.replaceChildren(msg(e.message, true)); return; }
    if (!cont.isConnected) return;
    cont.replaceChildren();
    const accion = async (ruta, cuerpo, ok) => { try { await api(ruta, cuerpo); if (ok) AX.toast(ok); window.Social.refrescarYo(); pintarComunidadTab(); } catch (e) { AX.toast(e.message); } };
    if (d.mio) {
      const m = d.mio, p = panel(`[${m.etiqueta}] ${m.nombre}`, `${m.miembros.length} de ${d.max} miembros · ${AX.formato(m.puntos)} puntos entre todos`);
      for (const x of m.miembros) {
        const f = el('div', 'miembro'); const av = AX.avatar(x.usuario); av.classList.add('chico'); f.append(av, el('strong', '', x.usuario), el('small', '', x.rol === 'dueno' ? 'Líder' : ''), el('b', '', AX.formato(x.puntos)));
        if (m.rol === 'dueno' && x.rol !== 'dueno') f.append(boton('Expulsar', 'btn-vidrio chico', () => { if (confirm(`¿Expulsar a ${x.usuario}?`)) accion('/clan/expulsar', { usuario: x.usuario }, 'Expulsado'); }));
        p.append(f);
      }
      p.append(boton('Salir del clan', 'btn-vidrio chico', () => { if (confirm('¿Salir del clan?')) accion('/clan/salir', {}, 'Saliste del clan'); }));
      if (m.rol === 'dueno') p.append(boton('Disolver el clan', 'btn-vidrio chico', () => { if (confirm('Se borrará el clan para todos. ¿Seguro?')) accion('/clan/disolver', {}, 'Clan disuelto'); }));
      cont.append(p);
    } else if (!d.verificada) cont.append(pedirVerificar());
    else {
      const p = panel('Crea tu clan', 'Un clan reúne hasta ' + d.max + ' jugadores y suma sus puntos en el ranking de clanes.');
      const n = el('input', 'campo'); n.type = 'text'; n.maxLength = 16; n.placeholder = 'Nombre del clan'; n.setAttribute('aria-label', 'Nombre del clan');
      const e2 = el('input', 'campo'); e2.type = 'text'; e2.maxLength = 4; e2.placeholder = 'Etiqueta (2 a 4 letras)'; e2.setAttribute('aria-label', 'Etiqueta del clan');
      p.append(n, e2, boton('Crear clan', 'btn-madera', () => accion('/clan/crear', { nombre: n.value, etiqueta: e2.value }, '¡Clan creado!'))); cont.append(p);
    }
    const q = panel('Ranking de clanes'); if (!d.ranking.length) q.append(el('p', 'vacio', 'Todavía no hay clanes. ¡Crea el primero!'));
    d.ranking.forEach((c, i) => {
      const f = el('div', 'clan-fila'); f.append(el('span', 'liga-pos', '#' + (i + 1)), el('strong', '', `[${c.etiqueta}] ${c.nombre}`), el('small', '', `${c.miembros}/${d.max}`), el('b', '', AX.formato(c.puntos)));
      if (!d.mio && d.verificada && !c.lleno) f.append(boton('Unirme', 'btn-madera chico', () => accion('/clan/unirse', { id: c.id }, 'Te uniste al clan')));
      q.append(f);
    });
    cont.append(q);
  }

  const TABS = [['clanes', 'Clanes', pintarClanes], ['duelos', 'Duelos', pintarDuelos], ['torneo', 'Torneo', pintarTorneo]];
  const pintarComunidadTab = () => { if (window.Comunidad && Comunidad.repintar) Comunidad.repintar(); };

  // ---------- Galería: reacciones y comentarios ----------
  async function galeriaSocial(f) {
    const caja = el('div', 'gal-social');
    const cargar = async (d) => {
      try { d = d || await api('/galeria/extras', { foto: f.id }); } catch (e) { caja.replaceChildren(msg(e.message, true)); return; }
      caja.replaceChildren();
      const fr = el('div', 'reacciones');
      for (const e of ['🔥', '😮', '😂', '👏']) {
        const b = boton(`${e} ${d.reacciones[e] || 0}`, 'chip reac', async () => { try { cargar(await api('/galeria/reaccionar', { foto: f.id, emoji: e })); } catch (er) { AX.toast(er.message); } });
        b.setAttribute('aria-pressed', String(d.mias.includes(e))); fr.append(b);
      }
      caja.append(fr);
      const lista = el('div', 'comentarios');
      if (!d.comentarios.length) lista.append(el('p', 'nota', 'Sin comentarios todavía.'));
      for (const c of d.comentarios) {
        const fila = el('div', 'comentario'); const tx = el('p'); tx.append(nombreV(c.usuario, d.verificados), document.createTextNode(' ' + c.texto)); fila.append(tx);
        if (c.mio || f.mia) fila.append(boton('×', 'comentario-x', async () => { try { cargar(await api('/galeria/comentario/borrar', { id: c.id })); } catch (er) { AX.toast(er.message); } })); fila.lastChild.setAttribute('aria-label', 'Borrar comentario');
        lista.append(fila);
      }
      caja.append(lista);
      if (estado().verificada) {
        const form = el('form', 'comentar'); const i = el('input', 'campo'); i.type = 'text'; i.maxLength = 200; i.placeholder = 'Escribe un comentario'; i.setAttribute('aria-label', 'Comentario');
        const b = el('button', 'btn-madera chico', 'Enviar'); b.type = 'submit'; form.append(i, b);
        form.addEventListener('submit', async (e) => { e.preventDefault(); if (!i.value.trim()) return; b.disabled = true; try { cargar(await api('/galeria/comentar', { foto: f.id, texto: i.value })); } catch (er) { AX.toast(er.message); b.disabled = false; } });
        caja.append(form);
      }
    };
    cargar();
    return caja;
  }

  // ---------- Chat: emojis y fotos ----------
  const EMOJIS = '😀 😂 😍 😎 🤔 😭 😡 👍 👏 🙏 💪 🔥 ❤️ 💎 ⛏️ 🗡️ 🏹 🛡️ 🌲 🏠 🐷 🐮 🐑 🐔 🧟 💀 🎉 ⭐ 🍖 🎣'.split(' ');
  function reducirFoto(archivo) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(archivo), im = new Image();
      im.onload = () => {
        URL.revokeObjectURL(url);
        let ancho = 900, q = 0.78;
        for (let i = 0; i < 8; i++) {
          const k = Math.min(1, ancho / Math.max(im.naturalWidth, im.naturalHeight)), cv = el('canvas'); cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k));
          const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
          const d = cv.toDataURL('image/jpeg', q); if (d.length <= 68000) return res(d);
          if (q > 0.5) q -= 0.1; else ancho = Math.round(ancho * 0.8);
        }
        rej(new Error('No se pudo preparar esa imagen.'));
      };
      im.onerror = () => rej(new Error('No se pudo leer esa imagen.'));
      im.src = url;
    });
  }
  function iniciarChat() {
    const form = $('chat-form'); if (!form || form.dataset.ext) return; form.dataset.ext = '1';
    const texto = $('chat-texto');
    const bE = el('button', 'chat-ico', '😊'); bE.type = 'button'; bE.setAttribute('aria-label', 'Emojis');
    const bF = el('button', 'chat-ico'); bF.type = 'button'; bF.setAttribute('aria-label', 'Enviar una foto'); bF.append(icono('camara', 20));
    const bandeja = el('div', 'emojis'); bandeja.hidden = true;
    for (const e of EMOJIS) bandeja.append(boton(e, 'emoji', () => { const p = texto.selectionStart || texto.value.length; texto.value = texto.value.slice(0, p) + e + texto.value.slice(p); texto.focus(); texto.selectionStart = texto.selectionEnd = p + e.length; texto.dispatchEvent(new Event('input')); }));
    bE.addEventListener('click', () => { bandeja.hidden = !bandeja.hidden; });
    bF.addEventListener('click', () => {
      const a = el('input'); a.type = 'file'; a.accept = 'image/*';
      a.addEventListener('change', async () => {
        const arch = a.files && a.files[0]; if (!arch || !/^image\//.test(arch.type)) return;
        try { const img = await reducirFoto(arch); const quien = window.Social.chatUsuario(); if (!quien) return; AX.toast('Enviando foto…'); await api('/mensajes/enviar_img', { para: quien, img }); window.Social.recargarChat(); } catch (e) { AX.toast(e.message); }
      }); a.click();
    });
    form.prepend(bE, bF); form.parentNode.insertBefore(bandeja, form);
    texto.addEventListener('focus', () => { bandeja.hidden = true; });
  }
  const cacheImg = new Map();
  // Devuelve el contenido de un mensaje: texto normal o una foto que se descarga al verla.
  function contenidoMensaje(m) {
    if (m.texto !== '📷 Foto' || !m.id) return el('p', '', m.texto);
    const caja = el('button', 'msg-foto', 'Toca para ver la foto'); caja.type = 'button';
    const poner = (src) => { caja.replaceChildren(); caja.classList.add('cargada'); const im = el('img'); im.src = src; im.alt = 'Foto enviada'; caja.append(im); caja.onclick = () => { const g = el('img', 'gal-grande'); g.src = src; g.alt = 'Foto enviada'; modal('Foto', [g, boton('Cerrar', 'btn-vidrio chico', () => document.querySelector('.com-modal').remove())]); }; };
    const bajar = async () => { if (cacheImg.has(m.id)) { poner(cacheImg.get(m.id)); return; } caja.textContent = 'Cargando…'; try { const r = await api('/mensajes/imagen', { id: m.id }); cacheImg.set(m.id, r.img); poner(r.img); } catch (e) { caja.textContent = 'No se pudo cargar la foto'; caja.onclick = bajar; } };
    caja.onclick = bajar; bajar();
    return caja;
  }

  // ---------- Perfil: adornos y estado ----------
  function adornosPerfil(d, tarjeta, cab) {
    if (d.marco) { const av = cab.querySelector('.avatar'); aplicarMarco(av, d.marco); }
    const h = cab.querySelector('h3');
    if (h && d.titulo) h.after(el('span', 'titulo-perfil', d.titulo));
    if (d.clan) tarjeta.append(el('p', 'perfil-clan', `Clan: [${d.clan.etiqueta}] ${d.clan.nombre}`));
    if (d.estado) tarjeta.append(el('p', 'perfil-estado', '💬 ' + d.estado));
    const p = d.podios || {}; if ((p.oro || 0) + (p.plata || 0) + (p.bronce || 0)) { const f = el('div', 'medallas'); f.append(el('span', 'nota', 'Podios de la liga:')); if (p.oro) f.append(medalla(p.oro, '#ffd36a')); if (p.plata) f.append(medalla(p.plata, '#cfd6e0')); if (p.bronce) f.append(medalla(p.bronce, '#d08a4a')); tarjeta.append(f); }
  }
  function campoEstado(d) {
    const l = el('label', 'campo-et'); l.append(el('span', '', 'Estado (hasta 60 letras)'));
    const i = el('input', 'campo'); i.type = 'text'; i.maxLength = 60; i.value = d.estado || ''; i.placeholder = 'Por ejemplo: Construyendo mi base'; l.append(i);
    return { etiqueta: l, guardar: () => api('/estado/poner', { texto: i.value }) };
  }
  function botonDuelo(d) { return boton('Retar a un duelo', 'btn-vidrio', () => { Comunidad.irTab('duelos'); Nav.ir('comunidad'); }); }

  // ---------- Guía: soporte, reglas y mods ----------
  async function json(url) { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error('no'); return r.json(); }
  function construirGuia() {
    const v = $('v-guia'); if (!v || $('sec-mods')) return;
    const mods = el('section', 'panel'); mods.id = 'sec-mods'; mods.append(el('h3', '', 'Mods y novedades del modpack')); const mc = el('div'); mods.append(mc);
    json('modpack.json').then((d) => {
      const nov = d.novedades || [], ml = d.mods || [];
      if (!nov.length && !ml.length) { mc.append(el('p', 'vacio', 'Aún no hay información del modpack. El equipo la publicará aquí.')); return; }
      if (nov.length) { mc.append(el('h4', 'subtit', 'Novedades del modpack')); for (const n of nov) { const f = el('div', 'mod-fila'); f.append(el('strong', '', n.titulo || ''), el('small', '', n.fecha || ''), el('p', '', n.texto || '')); mc.append(f); } }
      if (ml.length) { mc.append(el('h4', 'subtit', 'Mods instalados')); for (const m of ml) { const f = el('div', 'mod-fila'); f.append(el('strong', '', m.nombre || ''), el('small', '', m.version || ''), el('p', '', m.descripcion || '')); mc.append(f); } }
    }).catch(() => mc.append(el('p', 'vacio', 'No se pudo cargar la información del modpack.')));
    const sop = el('section', 'panel'); sop.id = 'sec-soporte'; sop.append(el('h3', '', 'Soporte'), el('p', 'panel-sub', 'Cuéntale al equipo si algo falla, tienes una idea o quieres reportar a un jugador.'));
    const sc = el('div'); sop.append(sc);
    const pintarSoporte = () => {
      sc.replaceChildren();
      if (!sesion()) { sc.append(boton('Iniciar sesión', 'btn-vidrio chico', () => Nav.ir('cuenta'))); return; }
      const f = el('form', 'form-perfil'); const sel = el('select', 'campo'); sel.setAttribute('aria-label', 'Tema');
      for (const [id, n] of [['error', 'Algo no funciona'], ['sugerencia', 'Una sugerencia'], ['jugador', 'Reportar a un jugador'], ['otro', 'Otro tema']]) sel.append(new Option(n, id));
      const t = el('textarea', 'campo'); t.rows = 4; t.maxLength = 500; t.placeholder = 'Escribe aquí (mínimo 10 letras)'; t.setAttribute('aria-label', 'Mensaje');
      const m = el('div'), b = el('button', 'btn-madera', 'Enviar al equipo'); b.type = 'submit'; f.append(sel, t, b, m);
      f.addEventListener('submit', async (e) => { e.preventDefault(); b.disabled = true; m.replaceChildren(); try { await api('/soporte/enviar', { tema: sel.value, texto: t.value }); t.value = ''; m.append(msg('Enviado. Gracias por avisarnos.')); } catch (er) { m.append(msg(er.message, true)); } b.disabled = false; });
      sc.append(f);
    };
    pintarSoporte(); window.addEventListener('social-cambio', pintarSoporte);
    const faq = $('sec-faq'); for (const s of [mods, sop]) { if (faq && faq.parentNode === v) v.insertBefore(s, faq); else v.append(s); }
  }

  // ---------- Panel del staff ----------
  let esStaff = false;
  async function revisarStaff() {
    if (!sesion()) { esStaff = false; document.body.classList.remove('es-staff'); return; }
    try { esStaff = (await api('/staff/estado')).staff; } catch (e) { esStaff = false; }
    document.body.classList.toggle('es-staff', esStaff);
  }
  function pintarStaff() {
    vista('staff-contenido', async () => { if (!esStaff) throw new Error('Esta sección es solo para el equipo.'); return api('/staff/panel'); }, (cont, d) => {
      const recargar = () => pintarStaff(), act = async (ruta, cuerpo, ok) => { try { await api(ruta, cuerpo); if (ok) AX.toast(ok); recargar(); } catch (e) { AX.toast(e.message); } };
      const s = panel('Mensajes de soporte', d.soporte.length ? '' : 'No hay mensajes abiertos.');
      for (const x of d.soporte) { const f = el('div', 'staff-fila'); const tx = el('div'); tx.append(el('strong', '', `${x.usuario} · ${x.tema}`), el('p', '', x.texto), el('small', '', new Date(x.t).toLocaleString('es-MX'))); f.append(tx, boton('Resolver', 'btn-madera chico', () => act('/staff/soporte/cerrar', { id: x.id }, 'Cerrado'))); s.append(f); }
      cont.append(s);
      const g = panel('Fotos reportadas u ocultas', d.fotos.length ? '' : 'No hay fotos que revisar.');
      for (const x of d.fotos) {
        const f = el('div', 'staff-fila'); const im = el('img', 'staff-mini'); im.src = x.mini; im.alt = x.titulo; const tx = el('div'); tx.append(el('strong', '', x.titulo), el('small', '', `${x.usuario} · ${x.reportes} reportes · ${x.estado === 'ok' ? 'visible' : 'oculta'}`));
        const ac = el('div', 'staff-ac'); if (x.estado === 'ok') ac.append(boton('Ocultar', 'btn-vidrio chico', () => act('/staff/galeria', { id: x.id, accion: 'ocultar' }, 'Oculta'))); else ac.append(boton('Mostrar', 'btn-vidrio chico', () => act('/staff/galeria', { id: x.id, accion: 'mostrar' }, 'Visible')));
        ac.append(boton('Borrar', 'btn-vidrio chico', () => { if (confirm('¿Borrar la foto para siempre?')) act('/staff/galeria', { id: x.id, accion: 'borrar' }, 'Borrada'); })); f.append(im, tx, ac); g.append(f);
      }
      cont.append(g);
      const e = panel('Nueva encuesta', 'Aparece en Comunidad. Una opción por línea (de 2 a 8).');
      const pr = el('input', 'campo'); pr.type = 'text'; pr.maxLength = 140; pr.placeholder = 'Pregunta'; const op = el('textarea', 'campo'); op.rows = 3; op.placeholder = 'Opción 1\nOpción 2'; const di = el('input', 'campo'); di.type = 'number'; di.min = 1; di.max = 60; di.value = 7; di.setAttribute('aria-label', 'Días abierta');
      e.append(pr, op, el('small', 'nota', 'Días que estará abierta:'), di, boton('Publicar encuesta', 'btn-madera', () => act('/staff/encuesta/crear', { pregunta: pr.value, opciones: op.value.split('\n'), dias: Number(di.value) }, 'Encuesta publicada'))); cont.append(e);
      const so = panel('Nuevo sorteo', 'Se sortea solo al cerrar; los ganadores reciben aviso.');
      const tt = el('input', 'campo'); tt.type = 'text'; tt.maxLength = 80; tt.placeholder = 'Título'; const pm = el('input', 'campo'); pm.type = 'text'; pm.maxLength = 120; pm.placeholder = 'Premio'; const d2 = el('input', 'campo'); d2.type = 'number'; d2.min = 1; d2.max = 60; d2.value = 7; d2.setAttribute('aria-label', 'Días abierto'); const gn = el('input', 'campo'); gn.type = 'number'; gn.min = 1; gn.max = 10; gn.value = 1; gn.setAttribute('aria-label', 'Ganadores');
      so.append(tt, pm, el('small', 'nota', 'Días abierto y número de ganadores:'), d2, gn, boton('Publicar sorteo', 'btn-madera', () => act('/staff/sorteo/crear', { titulo: tt.value, premio: pm.value, dias: Number(d2.value), ganadores: Number(gn.value) }, 'Sorteo publicado'))); cont.append(so);
      const ex = panel('Publicados desde aquí', d.encuestas.length + d.sorteos.length ? '' : 'Todavía no hay nada publicado desde este panel.');
      for (const x of d.encuestas) { const f = el('div', 'staff-fila'); f.append(el('span', '', 'Encuesta: ' + x.pregunta), boton('Quitar', 'btn-vidrio chico', () => { if (confirm('¿Quitar la encuesta y sus votos?')) act('/staff/extra/borrar', { tipo: 'encuesta', id: x.id }, 'Quitada'); })); ex.append(f); }
      for (const x of d.sorteos) { const f = el('div', 'staff-fila'); f.append(el('span', '', 'Sorteo: ' + x.titulo), boton('Quitar', 'btn-vidrio chico', () => { if (confirm('¿Quitar el sorteo y sus participantes?')) act('/staff/extra/borrar', { tipo: 'sorteo', id: x.id }, 'Quitado'); })); ex.append(f); }
      cont.append(ex);
      const cl = panel('Clanes', d.clanes.length ? '' : 'No hay clanes.');
      for (const x of d.clanes) { const f = el('div', 'staff-fila'); f.append(el('span', '', `[${x.etiqueta}] ${x.nombre} · ${x.n} miembros · líder ${x.dueno}`), boton('Borrar', 'btn-vidrio chico', () => { if (confirm('¿Borrar este clan?')) act('/staff/clan/borrar', { id: x.id }, 'Clan borrado'); })); cl.append(f); }
      cont.append(cl);
    });
  }

  function alMostrar(n) {
    if (n === 'misiones') pintarMisiones();
    else if (n === 'tienda') pintarTienda();
    else if (n === 'staff') pintarStaff();
    else if (n === 'chat') iniciarChat();
    if (n === 'casa' || n === 'guia') { construirGuia(); }
  }
  window.addEventListener('social-cambio', revisarStaff);
  setTimeout(() => { construirGuia(); revisarStaff(); }, 0);

  window.Extras = { alMostrar, TABS, galeriaSocial, contenidoMensaje, aplicarMarco, colorChat, adornosPerfil, campoEstado, botonDuelo, retoTrivia, cosDe };
})();
