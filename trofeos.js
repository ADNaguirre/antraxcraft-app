// Trofeos y logros: progreso de los minijuegos.
// Salen de trofeos.json. Un trofeo cumplido da su premio, que cae solo en el Buzón (lo decide el servicio); un logro solo da puntos.
(() => {
  'use strict';
  const C = window.ANTRAX, { el, icono } = AX;
  const API = (C.apiPremios || '').replace(/\/+$/, '');
  const NIVEL = ['', 'Común', 'Poco común', 'Raro', 'Épico', 'Legendario'], PUNTOS = [0, 15, 25, 40, 60, 100], PUNTOS_LOGRO = 10;   // los mismos del servicio
  let lista = [], grupos = [], cargado = false, errorCarga = false;

  // ---------- Estadísticas que salen de los minijuegos ----------
  function estadisticas() {
    const m = AX.leer('mina2', {}), s = AX.leer('stats', {}), mem = AX.leer('memoria3', {}) || {};
    const rot = m.rot || {};
    return {
      toques: m.toques || 0,
      nivelPico: m.nPico || 0,
      bloques: Object.keys(rot).filter((k) => rot[k] > 0).length,
      obsidiana: rot[28] > 0 ? 1 : 0,
      nivelMemoria: mem.sup || 0,
      estrellasMemoria: Object.values(mem.est || {}).reduce((a, b) => a + b, 0),
      perfectoMemoria: mem.perf || 0,
      puntosAtrapa: AX.leer('mejor.atrapa', 0) || 0,
      puntosNinja: AX.leer('mejor.ninja', 0) || 0,
      cabezasNinja: s.cabezasNinja || 0,
      corteNinja: AX.leer('mejor.corteNinja', 0) || 0,
      ...(window.Atrapagemas ? Atrapagemas.resumen() : {}),
      ...(window.GemasAntrax ? GemasAntrax.resumen() : {}),
      ...(window.TriviaAntrax ? TriviaAntrax.resumen() : {}),
      ...(window.DefensaTaberna ? DefensaTaberna.resumen() : {}),
      ...(window.CarreraAntrax ? CarreraAntrax.resumen() : {}),
      ...(window.ForjaAntrax ? ForjaAntrax.resumen() : {}),
      ...(window.PescaAntrax ? PescaAntrax.resumen() : {}),
      ...(window.TierrasNorte ? TierrasNorte.resumen() : {}),
      ...(window.CalderoAntrax ? CalderoAntrax.resumen() : {}),
      ...(window.Montacargas ? Montacargas.resumen() : {}),
      ...(window.TorreAntrax ? TorreAntrax.resumen() : {}),
      ...AX.leer('statsServidor', {}),              // cifras que fija el servicio (fotos, votos, encuestas...)
      racha_mejor: AX.leer('racha.mejor', 0) || 0      // la fija el servicio; aquí solo se muestra
    };
  }
  function valorDe(t, st) { const v = st[t.stat]; return v == null ? 0 : v; }
  function cumplido(t, st) { const v = st[t.stat]; return t.menor ? (v != null && v > 0 && v <= t.meta) : (v || 0) >= t.meta; }
  function progreso(t, st) { if (t.menor) return cumplido(t, st) ? 1 : 0; return Math.min(1, (st[t.stat] || 0) / t.meta); }

  const cuenta = () => (window.Social ? Social.sesion() : null);
  function dispositivo() {
    let d = AX.leer('dispositivo', '');
    if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); AX.guardar('dispositivo', d); }
    return d;
  }
  // ---------- Conexión con el servicio de premios ----------
  async function api(ruta, cuerpo) {
    const r = await fetch(API + ruta, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
    let d = {}; try { d = await r.json(); } catch (e) { /* respuesta vacía */ }
    if (!r.ok) { const e = new Error(d.error || 'No se pudo conectar con el servicio de premios. Inténtalo más tarde.'); e.status = r.status; throw e; }
    return d;
  }
  function avisarPresencia() { if (API) api('/ping', { dispositivo: dispositivo() }).catch(() => undefined); }
  // ---------- Interfaz ----------
  const raiz = () => document.getElementById('trofeos-contenido');
  function medalla(t, listo) {
    const nv = t.nivel || 1, m = el('span', `medalla n${nv <= 2 ? 1 : nv <= 4 ? 2 : 3}` + (listo ? ' lograda' : ''));
    m.append(icono('trofeos', 24));
    return m;
  }
  function pintar() {
    const cont = raiz(); if (!cont) return;
    cont.replaceChildren();
    if (errorCarga) { cont.append(el('p', 'vacio', 'No se pudo cargar la lista de trofeos. Revisa tu conexión e inténtalo de nuevo.')); return; }
    if (!cargado) { cont.append(el('p', 'vacio', 'Cargando…')); return; }
    const st = estadisticas();
    const esLogro = seccion === 'logro', visibles = lista.filter((t) => (t.tipo === 'logro') === esLogro);
    if (window.Buzon) cont.append(Buzon.acceso());
    const ses = cuenta();
    if (!ses || !Social.estado().verificada) {
      const caja = el('div', 'panel trofeos-jugador'); caja.append(el('h3', null, ses ? 'Verifica tu nombre' : 'Inicia sesión para recibir premios'), el('p', 'vista-sub', ses ? 'Falta un paso para que tus premios lleguen al Buzón. Se hace una sola vez.' : 'Tu progreso se guarda en este celular. Para recibir los premios en el servidor necesitas tu cuenta.'));
      const b = el('button', 'btn-madera chico', ses ? 'Verificar mi nombre' : 'Entrar o crear cuenta'); b.type = 'button'; b.addEventListener('click', () => Nav.ir('cuenta')); caja.append(b); cont.append(caja);
    }
    const tab = el('div', 'vista-sel'); tab.setAttribute('role', 'group'); tab.setAttribute('aria-label', 'Trofeos o logros');
    for (const [id, nom] of [['trofeo', 'Trofeos'], ['logro', 'Logros']]) {
      const l = lista.filter((t) => (t.tipo === 'logro') === (id === 'logro')), b = el('button', 'vista-op' + (seccion === id ? ' activa' : ''), `${nom} ${l.filter((t) => cumplido(t, st)).length}/${l.length}`); b.type = 'button'; b.setAttribute('aria-pressed', String(seccion === id));
      b.addEventListener('click', () => { if (seccion !== id) { seccion = id; AX.vibrar(6); pintar(); } }); tab.append(b);
    }
    cont.append(tab, el('p', 'trofeos-resumen', esLogro ? `Cada logro te da ${PUNTOS_LOGRO} puntos para la Tienda.` : 'Cada juego tiene 5 trofeos, uno por nivel. Todos dan puntos y un premio del servidor.'));

    // Selector de vista: lista o cuadrícula de 3 por fila
    const sel = el('div', 'vista-sel'); sel.setAttribute('role', 'group'); sel.setAttribute('aria-label', 'Vista de trofeos');
    for (const [id, nom] of [['lista', 'Lista'], ['cuadricula', 'Cuadrícula']]) {
      const b = el('button', 'vista-op' + (vistaModo() === id ? ' activa' : ''), nom); b.type = 'button'; b.setAttribute('aria-pressed', String(vistaModo() === id));
      b.addEventListener('click', () => { if (vistaModo() !== id) { AX.guardar('trofeosVista', id); AX.vibrar(6); pintar(); } });
      sel.append(b);
    }
    cont.append(sel);
    for (const g of grupos) {
      const ts = visibles.filter((t) => t.grupo === g);
      if (!ts.length) continue;
      const logrados = ts.filter((t) => cumplido(t, st)).length;
      const tit = el('h3', 'grupo-titulo', g); tit.append(el('small', 'grupo-cuenta', `${logrados}/${ts.length}`)); cont.append(tit);
      if (vistaModo() === 'cuadricula') {
        const rej = el('div', 'rejilla-trofeos');
        for (const t of ts) rej.append(mosaico(t, st));
        cont.append(rej);
      } else {
        const col = el('div', 'lista-trofeos');
        for (const t of ts) col.append(tarjeta(t, st));
        cont.append(col);
      }
    }
    if (detalleId) { const t = lista.find((x) => x.id === detalleId); if (t) mostrarDetalle(t); else cerrarDetalle(); }
  }
  const vistaModo = () => (AX.leer('trofeosVista', 'lista') === 'cuadricula' ? 'cuadricula' : 'lista');
  let detalleId = '', seccion = 'trofeo';

  // Qué pasa con el premio de un trofeo cumplido: lo dice el Buzón. Devuelve [texto corto, texto largo, clase].
  function estado(t) {
    if (t.tipo === 'logro') return ['Logrado', `Ganaste ${PUNTOS_LOGRO} puntos`, 'ok'];
    const s = cuenta(), d = window.Buzon && Buzon.datos(), e = d && d.trofeos ? d.trofeos[t.id] : undefined;
    if (!s) return ['Logrado', 'Inicia sesión para recibir el premio', ''];
    if (!Social.estado().verificada) return ['Logrado', 'Verifica tu nombre para recibir el premio', ''];
    if (e === 2) return ['Recibido', 'Recibido en el servidor', 'ok'];
    if (e === 3) return ['En revisión', 'El equipo lo está revisando', ''];
    if (e === 4) return ['No aprobado', 'El equipo no aprobó este premio. Escribe a Soporte si es un error.', ''];
    if (e !== undefined) return ['En tu Buzón', 'El premio está en tu Buzón', 'buzon'];
    const faltan = d ? Math.ceil((t.minMin || 0) - d.minutos) : 0;
    return faltan > 0 ? ['En camino', `Este premio llega cuando lleves más tiempo en la app: falta${faltan === 1 ? '' : 'n'} ${faltan < 90 ? `${faltan} min` : `${Math.round(faltan / 60)} horas`}`, ''] : ['En camino', 'El premio va en camino a tu Buzón', ''];
  }
  // Mosaico compacto de la cuadrícula: toca para ver el detalle
  function mosaico(t, st) {
    const listo = cumplido(t, st), e = listo ? estado(t) : null, b = el('button', 'mosaico' + (listo ? ' listo' : '') + (e && e[2] === 'ok' ? ' reclamado' : '')); b.type = 'button';
    b.setAttribute('aria-label', `${t.nombre}. ${e ? e[0] : Math.round(progreso(t, st) * 100) + '%'}`);
    b.append(medalla(t, listo), el('span', 'mosaico-n', t.nombre));
    if (e) b.append(el('span', 'mosaico-e', e[0]));
    else { const bar = el('span', 'tbarra'); const r = el('span'); r.style.width = Math.round(progreso(t, st) * 100) + '%'; bar.append(r); b.append(bar); }
    b.addEventListener('click', () => { AX.vibrar(6); detalleId = t.id; mostrarDetalle(t); });
    return b;
  }
  function cerrarDetalle() { detalleId = ''; document.querySelectorAll('.trofeo-detalle').forEach((v) => v.remove()); }
  function mostrarDetalle(t) {
    document.querySelectorAll('.trofeo-detalle').forEach((v) => v.remove());
    const velo = el('div', 'modal-velo trofeo-detalle'); const caja = el('div', 'modal bloque trofeo-modal'); caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', t.nombre);
    caja.append(el('p', 'trofeo-grupo', t.grupo), tarjeta(t, estadisticas()));
    const x = el('button', 'btn-vidrio chico', 'Cerrar'); x.type = 'button'; x.addEventListener('click', cerrarDetalle); caja.append(x);
    velo.append(caja); velo.addEventListener('click', (e) => { if (e.target === velo) cerrarDetalle(); });
    document.body.append(velo);
  }

  function tarjeta(t, st) {
    const listo = cumplido(t, st), e = listo ? estado(t) : null;
    const c = el('article', 'trofeo' + (listo ? ' listo' : '') + (e && e[2] === 'ok' ? ' reclamado' : ''));
    c.append(medalla(t, listo));
    const cuerpo = el('div', 'trofeo-cuerpo');
    if (t.tipo !== 'logro') cuerpo.append(el('span', 'trofeo-nivel v' + t.nivel, NIVEL[t.nivel]));
    cuerpo.append(el('h4', null, t.nombre), el('p', 'trofeo-desc', t.desc));
    if (!listo) {
      const b = el('div', 'tbarra'); const r = el('span'); r.style.width = Math.round(progreso(t, st) * 100) + '%'; b.append(r);
      b.setAttribute('role', 'progressbar'); b.setAttribute('aria-valuenow', Math.round(progreso(t, st) * 100));
      cuerpo.append(b);
      cuerpo.append(el('p', 'trofeo-prog', t.menor ? (st[t.stat] ? `Tu mejor marca: ${st[t.stat]} movimientos` : 'Aún sin marca') : `${AX.formato(valorDe(t, st))} de ${AX.formato(t.meta)}`));
    }
    if (t.tipo !== 'logro') cuerpo.append(el('p', 'trofeo-premio', `Premio: ${t.premio} y ${PUNTOS[t.nivel]} puntos`));
    if (e) {
      const p = el('p', 'estado-canje' + (e[2] === 'ok' ? ' ok' : '')); if (e[2]) p.append(icono(e[2] === 'ok' ? 'check' : 'buzon', 16)); p.append(el('span', null, e[1])); cuerpo.append(p);
      if (e[2] === 'buzon') { const b = el('button', 'btn-madera chico', 'Ver mi Buzón'); b.type = 'button'; b.addEventListener('click', () => { cerrarDetalle(); Nav.ir('buzon'); }); cuerpo.append(b); }
    }
    c.append(cuerpo);
    return c;
  }

  // ---------- Avisos de trofeos nuevos ----------
  function revisar() {
    if (!cargado) return;
    const st = estadisticas(), vistos = AX.leer('trofeosVistos', null);
    const hechos = lista.filter((t) => cumplido(t, st)).map((t) => t.id);
    if (vistos === null) { AX.guardar('trofeosVistos', hechos); notificar(); return; }
    const nuevos = hechos.filter((id) => !vistos.includes(id));
    if (nuevos.length) {
      AX.guardar('trofeosVistos', hechos);
      const uno = lista.find((t) => t.id === nuevos[0]), logros = nuevos.every((id) => lista.find((t) => t.id === id).tipo === 'logro');
      AX.toast(nuevos.length > 1 ? `${nuevos.length} ${logros ? 'logros' : 'trofeos y logros'} nuevos. Míralos en Trofeos.` : logros ? `Logro: ${uno.nombre}. +${PUNTOS_LOGRO} puntos.` : cuenta() && Social.estado().verificada ? `Trofeo: ${uno.nombre}. El premio va a tu Buzón.` : `Trofeo: ${uno.nombre}. Míralo en Trofeos.`);
      AX.confeti(); AX.vibrar([20, 30, 20]);
    }
    notificar();
  }
  function notificar() {
    window.dispatchEvent(new Event('trofeos-cambio'));
  }

  async function cargar() {
    try {
      const r = await fetch('trofeos.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error('http');
      const d = await r.json();
      lista = d.trofeos || []; grupos = d.grupos || [...new Set(lista.map((t) => t.grupo))];
      cargado = true; errorCarga = false;
    } catch (e) { errorCarga = !cargado; }
    pintar(); notificar(); revisar();
  }

  window.addEventListener('buzon-cambio', () => { if (document.getElementById('v-trofeos')?.classList.contains('activa')) pintar(); });
  window.Trofeos = {
    revisar,
    mostrar() { pintar(); notificar(); if (window.Buzon) Buzon.recargar(100); if (!cargado) cargar(); },
    sincronizar() { if (window.Buzon) Buzon.recargar(); },
    iniciar() { avisarPresencia(); cargar(); },
    estadisticas: () => estadisticas(),
    // "total" y "logrados" cuentan solo trofeos; "listos" son los premios que esperan en el Buzón.
    resumen() { const st = estadisticas(), l = lista.filter((x) => x.tipo !== 'logro'); return { cargado, total: l.length, logrados: l.filter((x) => cumplido(x, st)).length, listos: window.Buzon ? Buzon.total() : 0 }; },
    _estado: () => ({ lista, estadisticas: estadisticas() })
  };
})();
