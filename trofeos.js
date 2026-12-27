// Trofeos: progreso de los minijuegos, reclamo de códigos y estado de canje.
// Los trofeos salen de trofeos.json. Los códigos los reparte el servicio de premios (config.apiPremios).
(() => {
  'use strict';
  const C = window.ANTRAX, { el, icono } = AX;
  const API = (C.apiPremios || '').replace(/\/+$/, '');
  const NOMBRE_OK = /^[A-Za-z0-9_]{3,16}$/;
  let lista = [], grupos = [], cargado = false, errorCarga = false;
  let reclamos = AX.leer('reclamos', {});     // "nombre|id" -> { codigo, estado }
  let ocupado = '';                            // id que se está reclamando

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
      racha_mejor: AX.leer('racha.mejor', 0) || 0      // la fija el servicio; aquí solo se muestra
    };
  }
  function valorDe(t, st) { const v = st[t.stat]; return v == null ? 0 : v; }
  function cumplido(t, st) { const v = st[t.stat]; return t.menor ? (v != null && v > 0 && v <= t.meta) : (v || 0) >= t.meta; }
  function progreso(t, st) { if (t.menor) return cumplido(t, st) ? 1 : 0; return Math.min(1, (st[t.stat] || 0) / t.meta); }

  function jugador() { return AX.leer('jugador', ''); }
  function clave(id) { return jugador().toLowerCase() + '|' + id; }
  function dispositivo() {
    let d = AX.leer('dispositivo', '');
    if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); AX.guardar('dispositivo', d); }
    return d;
  }
  function listosParaReclamar() {
    const st = estadisticas();
    return lista.filter((t) => cumplido(t, st) && !reclamos[clave(t.id)]).length;
  }

  // ---------- Conexión con el servicio de premios ----------
  async function api(ruta, cuerpo) {
    const r = await fetch(API + ruta, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
    let d = {}; try { d = await r.json(); } catch (e) { /* respuesta vacía */ }
    if (!r.ok) { const e = new Error(d.error || 'No se pudo conectar con el servicio de premios. Inténtalo más tarde.'); e.status = r.status; throw e; }
    return d;
  }
  function avisarPresencia() { if (API) api('/ping', { dispositivo: dispositivo() }).catch(() => undefined); }
  async function sincronizar() {
    if (!API || !NOMBRE_OK.test(jugador())) return;
    try {
      const d = await api('/estado', { nombre: jugador(), dispositivo: dispositivo() });
      for (const x of d.reclamos || []) reclamos[jugador().toLowerCase() + '|' + x.trofeo] = { codigo: x.codigo, estado: x.estado };
      AX.guardar('reclamos', reclamos); pintar(); actualizarInsignia();
    } catch (e) { /* sin conexión: se queda lo guardado */ }
  }

  // ---------- Interfaz ----------
  const raiz = () => document.getElementById('trofeos-contenido');
  const formatoCodigo = (c) => (c && c.length === 7 ? c.slice(0, 3) + '-' + c.slice(3) : c || '');

  function medalla(t, listo) {
    const m = el('span', `medalla n${t.nivel || 1}` + (listo ? ' lograda' : ''));
    m.append(icono('trofeos', 24));
    return m;
  }
  function pintar() {
    const cont = raiz(); if (!cont) return;
    cont.replaceChildren();
    if (errorCarga) { cont.append(el('p', 'vacio', 'No se pudo cargar la lista de trofeos. Revisa tu conexión e inténtalo de nuevo.')); return; }
    if (!cargado) { cont.append(el('p', 'vacio', 'Cargando…')); return; }
    const st = estadisticas();
    const hechos = lista.filter((t) => cumplido(t, st)).length;
    const canjeados = lista.filter((t) => (reclamos[clave(t.id)] || {}).estado === 'canjeado').length;

    // Tarjeta del jugador
    const caja = el('div', 'panel trofeos-jugador');
    caja.append(el('h3', null, 'Tu nombre en Minecraft'));
    caja.append(el('p', 'vista-sub', 'El código de cada trofeo solo funcionará con este nombre dentro del servidor.'));
    const fila = el('div', 'campo-fila');
    const inp = el('input', 'campo'); inp.type = 'text'; inp.id = 'inp-jugador'; inp.maxLength = 16; inp.autocomplete = 'off'; inp.autocapitalize = 'off'; inp.spellcheck = false;
    inp.placeholder = 'Tu nombre de jugador'; inp.value = jugador(); inp.setAttribute('aria-label', 'Tu nombre en Minecraft');
    const gb = el('button', 'btn-vidrio chico', jugador() ? 'Cambiar' : 'Guardar'); gb.type = 'button';
    const guardarNombre = () => {
      const v = inp.value.trim();
      if (!NOMBRE_OK.test(v)) { AX.toast('Usa de 3 a 16 letras, números o guion bajo.'); return; }
      AX.guardar('jugador', v); AX.vibrar(10); AX.toast('Nombre guardado'); sincronizar(); pintar(); actualizarInsignia();
    };
    gb.addEventListener('click', guardarNombre);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') guardarNombre(); });
    fila.append(inp, gb); caja.append(fila);
    cont.append(caja);

    const resumen = el('p', 'trofeos-resumen');
    resumen.textContent = `${hechos} de ${lista.length} trofeos logrados` + (canjeados ? `, ${canjeados} canjeados` : '');
    cont.append(resumen);
    if (!API) cont.append(el('p', 'aviso-premios', 'Los códigos de premio se activarán pronto. Mientras tanto, tu progreso se va guardando.'));

    for (const g of grupos) {
      const ts = lista.filter((t) => t.grupo === g);
      if (!ts.length) continue;
      cont.append(el('h3', 'grupo-titulo', g));
      const col = el('div', 'lista-trofeos');
      for (const t of ts) col.append(tarjeta(t, st));
      cont.append(col);
    }
  }

  function tarjeta(t, st) {
    const listo = cumplido(t, st), rec = reclamos[clave(t.id)];
    const c = el('article', 'trofeo' + (listo ? ' listo' : '') + (rec ? ' reclamado' : ''));
    c.append(medalla(t, listo));
    const cuerpo = el('div', 'trofeo-cuerpo');
    cuerpo.append(el('h4', null, t.nombre), el('p', 'trofeo-desc', t.desc));
    if (!listo) {
      const b = el('div', 'tbarra'); const r = el('span'); r.style.width = Math.round(progreso(t, st) * 100) + '%'; b.append(r);
      b.setAttribute('role', 'progressbar'); b.setAttribute('aria-valuenow', Math.round(progreso(t, st) * 100));
      cuerpo.append(b);
      cuerpo.append(el('p', 'trofeo-prog', t.menor ? (st[t.stat] ? `Tu mejor marca: ${st[t.stat]} movimientos` : 'Aún sin marca') : `${AX.formato(valorDe(t, st))} de ${AX.formato(t.meta)}`));
    }
    cuerpo.append(el('p', 'trofeo-premio', `Premio: ${t.premio}`));
    if (listo && !rec) {
      const b = el('button', 'btn-madera chico', ocupado === t.id ? 'Reclamando…' : 'Reclamar código'); b.type = 'button'; b.disabled = !API || ocupado === t.id;
      if (!API) b.textContent = 'Disponible pronto';
      b.addEventListener('click', () => pedirReclamo(t));
      cuerpo.append(b);
    }
    if (rec) {
      if (rec.estado === 'canjeado') {
        const p = el('p', 'estado-canje ok'); p.append(icono('check', 16), el('span', null, ' Canjeado en el servidor')); cuerpo.append(p);
      } else {
        const caja = el('div', 'codigo-caja');
        const cod = el('strong', 'codigo', formatoCodigo(rec.codigo));
        const cb = el('button', 'btn-vidrio chico', 'Copiar'); cb.type = 'button';
        cb.addEventListener('click', () => { copiar(rec.codigo); });
        caja.append(cod, cb); cuerpo.append(caja);
        cuerpo.append(el('p', 'trofeo-prog', `En el servidor escribe /canjear ${formatoCodigo(rec.codigo)}`));
      }
    }
    c.append(cuerpo);
    return c;
  }
  async function copiar(codigo) {
    try { await navigator.clipboard.writeText(`/canjear ${formatoCodigo(codigo)}`); AX.toast('Copiado. Pégalo en el chat del servidor.'); AX.vibrar(10); }
    catch (e) { AX.toast('No se pudo copiar. Escríbelo a mano.'); }
  }

  // Ventana de confirmación: el código queda ligado al nombre para siempre.
  function pedirReclamo(t) {
    const nombre = jugador();
    if (!NOMBRE_OK.test(nombre)) { AX.toast('Primero escribe y guarda tu nombre de Minecraft.'); document.getElementById('inp-jugador')?.focus(); return; }
    const velo = el('div', 'modal-velo'); const caja = el('div', 'modal bloque'); caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true');
    caja.append(el('h3', null, `Reclamar “${t.nombre}”`));
    const p = el('p'); p.append('El código solo servirá para el jugador '); p.append(el('strong', null, nombre)); p.append('. Revisa que esté bien escrito, porque no se puede cambiar después.');
    caja.append(p);
    const fila = el('div', 'modal-fila');
    const no = el('button', 'btn-vidrio chico', 'Cancelar'); no.type = 'button';
    const si = el('button', 'btn-madera chico', 'Es correcto, reclamar'); si.type = 'button';
    fila.append(no, si); caja.append(fila); velo.append(caja); document.body.append(velo);
    const cerrar = () => velo.remove();
    no.addEventListener('click', cerrar); velo.addEventListener('click', (e) => { if (e.target === velo) cerrar(); });
    si.addEventListener('click', () => { cerrar(); reclamar(t); });
    si.focus();
  }
  async function reclamar(t) {
    ocupado = t.id; pintar();
    try {
      const d = await api('/reclamar', { dispositivo: dispositivo(), nombre: jugador(), trofeo: t.id, stats: estadisticas() });
      reclamos[clave(t.id)] = { codigo: d.codigo, estado: d.estado || 'pendiente' };
      AX.guardar('reclamos', reclamos);
      AX.confeti(); AX.vibrar([20, 30, 20]); AX.toast('Código listo. Cópialo y canjéalo en el servidor.');
    } catch (e) { AX.toast(e.message); }
    ocupado = ''; pintar(); actualizarInsignia();
  }

  // ---------- Avisos de trofeos nuevos ----------
  function revisar() {
    if (!cargado) return;
    const st = estadisticas(), vistos = AX.leer('trofeosVistos', null);
    const hechos = lista.filter((t) => cumplido(t, st)).map((t) => t.id);
    if (vistos === null) { AX.guardar('trofeosVistos', hechos); actualizarInsignia(); return; }
    const nuevos = hechos.filter((id) => !vistos.includes(id));
    if (nuevos.length) {
      AX.guardar('trofeosVistos', hechos);
      const nombres = nuevos.map((id) => lista.find((t) => t.id === id).nombre);
      AX.toast(nuevos.length === 1 ? `Trofeo logrado: ${nombres[0]}. Reclámalo en Trofeos.` : `${nuevos.length} trofeos logrados. Reclámalos en Trofeos.`);
      AX.confeti(); AX.vibrar([20, 30, 20]);
    }
    actualizarInsignia();
  }
  function actualizarInsignia() {
    const ins = document.getElementById('insignia-trofeos'); if (!ins) return;
    const n = listosParaReclamar(); ins.textContent = String(n); ins.hidden = n === 0 || document.getElementById('v-trofeos')?.classList.contains('activa');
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
    pintar(); actualizarInsignia(); revisar();
  }

  window.Trofeos = {
    revisar,
    mostrar() { pintar(); actualizarInsignia(); sincronizar(); if (!cargado) cargar(); },
    iniciar() { avisarPresencia(); cargar().then(sincronizar); },
    estadisticas: () => estadisticas(),
    resumen() { const st = estadisticas(); return { cargado, total: lista.length, logrados: lista.filter((x) => cumplido(x, st)).length, listos: listosParaReclamar() }; },
    _estado: () => ({ lista, reclamos, estadisticas: estadisticas() })
  };
})();
