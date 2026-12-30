// Panel del equipo (0.19): resumen, soporte, fotos, jugadores y sanciones, contenido, equipo y registro.
// Qué ve cada persona depende de su rol; el servidor vuelve a comprobar cada acción.
(() => {
  'use strict';
  const { el } = AX;
  const $ = (id) => document.getElementById(id);
  const api = (ruta, cuerpo) => window.Social.api(ruta, cuerpo || {});
  const boton = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; if (f) b.addEventListener('click', f); return b; };
  const panel = (t, s) => { const p = el('section', 'panel'); if (t) p.append(el('h3', '', t)); if (s) p.append(el('p', 'panel-sub', s)); return p; };
  const campo = (ph, max, tipo) => { const i = el('input', 'campo'); i.type = tipo || 'text'; i.maxLength = max || 80; i.placeholder = ph; i.setAttribute('aria-label', ph); return i; };
  const area = (ph, max) => { const i = el('textarea', 'campo'); i.maxLength = max || 400; i.placeholder = ph; i.setAttribute('aria-label', ph); return i; };
  const opciones = (lista, valor) => { const s = el('select', 'campo'); for (const [v, n] of lista) { const o = el('option', '', n); o.value = v; s.append(o); } if (valor) s.value = valor; return s; };
  const hace = (t) => { const m = Math.round((Date.now() - t) / 60000); if (m < 1) return 'ahora'; if (m < 60) return `hace ${m} min`; if (m < 1440) return `hace ${Math.round(m / 60)} h`; return `hace ${Math.round(m / 1440)} d`; };
  const fecha = (t) => new Date(t).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const DESC_ROL = { dueno: 'Puedes todo, incluido nombrar administradores.', admin: 'Gestionas contenido, sanciones y moderadores.', mod: 'Revisas fotos y soporte, y puedes silenciar o suspender por poco tiempo.' };
  const ACCIONES = { soporte_responder: 'respondió soporte a', soporte_cerrar: 'cerró soporte de', foto_borrar: 'borró una foto de', foto_ocultar: 'ocultó una foto de', foto_mostrar: 'restauró una foto de', premio_aprobar: 'aprobó un premio de', premio_rechazar: 'rechazó un premio de', sancion_silencio: 'silenció a', sancion_suspension: 'suspendió a', sancion_ban: 'bloqueó a', sancion_levantar: 'levantó la sanción de', limpiar_estado: 'quitó el estado de', limpiar_foto: 'quitó la foto de perfil de', limpiar_galeria: 'ocultó la galería de', limpiar_cosmeticos: 'quitó los cosméticos de', rol_poner: 'dio un rol a', rol_quitar: 'quitó el rol a', noticia_crear: 'publicó la noticia', noticia_editar: 'editó la noticia', noticia_borrar: 'borró una noticia', banner_poner: 'puso el banner', banner_quitar: 'quitó el banner', reglas_guardar: 'actualizó las reglas', clan_borrar: 'disolvió un clan', encuesta_crear: 'creó la encuesta', sorteo_crear: 'creó el sorteo', cerrar_encuesta: 'cerró una encuesta', cerrar_sorteo: 'cerró un sorteo', borrar_encuesta: 'borró una encuesta', borrar_sorteo: 'borró un sorteo' };
  Object.assign(ACCIONES, { ref_aprobar: 'aprobó la invitación de', ref_rechazar: 'rechazó la invitación de', ref_abrir: 'abrió las invitaciones', ref_cerrar: 'cerró las invitaciones' });

  let est = null, res = null, tab = 'resumen', sub = 'noticias', fichaDe = '';
  const raiz = () => $('staff-contenido');
  const can = (p) => !!(est && est.permisos.includes(p));
  const mensaje = (e) => AX.toast(e.message || 'No se pudo completar.');
  async function hacer(ruta, cuerpo, ok, despues) { try { await api(ruta, cuerpo); if (ok) AX.toast(ok); AX.vibrar(10); await (despues || repintar)(); } catch (e) { mensaje(e); } }

  function modal(titulo, hijos) {
    document.querySelectorAll('.com-modal').forEach((m) => m.remove());
    const velo = el('div', 'modal-velo com-modal'), caja = el('div', 'modal bloque com-caja'); caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', titulo);
    const cerrar = () => velo.remove(); velo.addEventListener('click', (e) => { if (e.target === velo) cerrar(); });
    caja.append(el('h3', '', titulo), ...hijos); velo.append(caja); document.body.append(velo); return cerrar;
  }

  async function alMostrar(n) { if (n === 'staff') await pintar(); }
  async function pintar() {
    const r = raiz(); if (!r) return;
    if (!window.Social || !Social.sesion()) { r.replaceChildren(panel('Inicia sesión', 'Esta sección es solo para el equipo.')); return; }
    if (!r.firstChild) r.append(el('p', 'vacio', 'Cargando…'));
    try { est = await api('/staff/estado'); } catch (e) { r.replaceChildren(panel('No se pudo cargar', e.message)); return; }
    if (!est.staff) { r.replaceChildren(panel('Solo para el equipo', 'Tu cuenta no tiene un rol de staff. Si deberías tenerlo, pide a un administrador que te nombre desde esta misma pantalla.')); return; }
    try { res = await api('/staff/resumen'); } catch (e) { res = null; }
    await repintar();
  }
  async function repintar() {
    const r = raiz(); r.replaceChildren();
    try { res = await api('/staff/resumen'); } catch (e) { /* se queda con lo anterior */ }
    const cab = el('div', 'st-rol'); const av = AX.avatar(Social.sesion().usuario); av.classList.add('grande');
    const tx = el('div'); tx.append(el('span', 'rol-pill rol-' + est.rol, est.nombreRol), el('p', '', DESC_ROL[est.rol])); cab.append(av, tx); r.append(cab);
    const defs = [['resumen', 'Resumen', true], ['soporte', 'Soporte', can('soporte'), res && res.soporte], ['fotos', 'Fotos', can('galeria'), res && res.fotos], ['premios', 'Premios', can('usuarios'), res && res.premios], ['referidos', 'Invitaciones', can('referidos'), res && res.referidos], ['usuarios', 'Jugadores', can('usuarios')], ['contenido', 'Contenido', can('contenido')], ['equipo', 'Equipo', can('equipo_mod')], ['registro', 'Registro', can('registro')]];
    const tabs = el('div', 'filtros st-tabs'); tabs.setAttribute('role', 'tablist');
    for (const [id, n, ver, num] of defs) {
      if (!ver) continue;
      const b = boton(n, 'chip', () => { tab = id; fichaDe = ''; repintar(); }); b.setAttribute('aria-pressed', String(tab === id)); b.setAttribute('role', 'tab');
      if (num) b.append(el('span', 'n', String(num))); tabs.append(b);
    }
    const cuerpo = el('div'); r.append(tabs, cuerpo);
    const f = { resumen: tResumen, soporte: tSoporte, fotos: tFotos, premios: tPremios, referidos: tReferidos, usuarios: tUsuarios, contenido: tContenido, equipo: tEquipo, registro: tRegistro }[tab] || tResumen;
    try { await f(cuerpo); } catch (e) { cuerpo.replaceChildren(panel('No se pudo cargar', e.message)); }
  }

  // ---------- Resumen ----------
  async function tResumen(c) {
    const p = panel('Resumen', 'Toca una cifra para ir a esa sección.'); const g = el('div', 'st-num');
    const item = (v, t, ir, alerta) => { const e = el(ir ? 'button' : 'div', alerta && v ? 'alerta' : ''); if (ir) { e.type = 'button'; e.addEventListener('click', () => { tab = ir; repintar(); }); } e.append(el('b', '', String(v)), el('small', '', t)); return e; };
    if (res) {
      g.append(item(res.soporte, 'mensajes de soporte', can('soporte') ? 'soporte' : '', true), item(res.fotos, 'fotos por revisar', can('galeria') ? 'fotos' : '', true), ...(can('usuarios') ? [item(res.premios || 0, 'premios por revisar', 'premios', true)] : []), item(res.referidos || 0, 'invitaciones por revisar', can('referidos') ? 'referidos' : '', true), item(res.sanciones, 'sanciones activas', can('usuarios') ? 'usuarios' : ''), item(res.activos, 'jugadores activos hoy'), item(res.verificadas + ' / ' + res.cuentas, 'cuentas verificadas'), item(res.equipo, 'personas en el equipo', can('equipo_mod') ? 'equipo' : ''));
    }
    p.append(g); c.append(p);
    if (res && (res.dudosos || []).length) {
      const q = panel('Puntajes por revisar', 'La app de estos jugadores envió cifras imposibles o muy exageradas. El servicio ya las recortó: no recibieron premios por ellas. Puede ser trampa o un error, así que revisa antes de sancionar.');
      for (const x of res.dudosos) { const k = el('article', 'st-card'), h = el('header'), ac = el('div', 'st-acc'); h.append(el('strong', '', x.usuario), el('small', '', `${x.alertas} ${x.alertas === 1 ? 'vez' : 'veces'} · ${hace(x.t)}`)); ac.append(boton('Ver jugador', 'btn-vidrio chico', () => { tab = 'usuarios'; fichaDe = x.usuario; repintar(); })); k.append(h, el('p', '', x.alerta), ac); q.append(k); }
      c.append(q);
    }
    const n = panel('Qué puedes hacer'); const ul = el('ul', 'ct-lista');
    const lista = [[can('soporte'), 'Responder los mensajes de soporte (la respuesta llega a la app Soporte de la persona, con aviso).'], [can('galeria'), 'Ocultar, restaurar o borrar publicaciones del muro.'], [can('referidos'), 'Revisar invitaciones dudosas: aprobarlas o rechazarlas.'], [can('silenciar'), 'Silenciar: la persona sigue jugando pero no puede publicar.'], [can('suspender'), 'Suspender la cuenta por un tiempo.'], [can('banear'), 'Bloquear una cuenta sin fecha de fin.'], [can('contenido'), 'Publicar noticias, banner, encuestas, sorteos y reglas.'], [can('equipo_mod'), 'Nombrar moderadores' + (can('equipo_admin') ? ' y administradores.' : '.')], [can('registro'), 'Ver el registro de lo que hace el equipo.']];
    for (const [ok, t] of lista) if (ok) ul.append(el('li', '', t)); n.append(ul); c.append(n);
  }

  // ---------- Soporte ----------
  async function tSoporte(c) {
    const d = await api('/staff/soporte/lista'); const p = panel('Mensajes de soporte', d.soporte.length ? '' : 'No hay mensajes abiertos. Buen trabajo.'); c.append(p);
    for (const x of d.soporte) {
      const k = el('article', 'st-card'); const h = el('header'); h.append(el('strong', '', x.usuario), el('small', '', `${x.tema} · ${hace(x.t)}`)); k.append(h, el('p', '', x.texto));
      const r = area('Escribe tu respuesta (la persona la verá en su app Soporte)', 400); r.hidden = true;
      const ac = el('div', 'st-acc');
      const enviar = boton('Enviar respuesta', 'btn-madera chico', () => { if (r.value.trim().length < 3) { AX.toast('Escribe la respuesta.'); return; } hacer('/staff/soporte/cerrar', { id: x.id, respuesta: r.value }, 'Respuesta enviada'); }); enviar.hidden = true;
      const resp = boton('Responder', 'btn-madera chico', () => { r.hidden = false; enviar.hidden = false; resp.hidden = true; r.focus(); });
      ac.append(resp, enviar, boton('Cerrar sin responder', 'btn-vidrio chico', () => hacer('/staff/soporte/cerrar', { id: x.id }, 'Cerrado')));
      if (can('usuarios')) ac.append(boton('Ver jugador', 'btn-vidrio chico', () => { tab = 'usuarios'; fichaDe = x.usuario; repintar(); }));
      k.append(r, ac); p.append(k);
    }
  }

  // ---------- Invitaciones ----------
  async function tReferidos(c) {
    const d = await api('/staff/referidos/lista');
    const a = panel(d.abierto ? 'Las invitaciones están abiertas' : 'Las invitaciones están cerradas', d.contrasena === '1' ? 'El servidor tiene activa la contraseña (Gatehouse).' : d.contrasena === '0' ? 'El servidor no tiene contraseña (Gatehouse). Hasta que la encienda, las invitaciones no funcionan.' : 'El servidor todavía no se ha comunicado: falta instalar el mod nuevo.');
    if (d.puedeAbrir && !d.abierto) a.append(boton('Abrir invitaciones', 'btn-madera chico', () => hacer('/staff/referidos/abrir', { abierto: true }, 'Invitaciones abiertas')));
    if (d.puedeAbrir && d.abierto) a.append(boton('Cerrar invitaciones', 'btn-vidrio chico', () => { if (confirm('¿Cerrar las invitaciones? No se pierde nada; los jugadores dejan de avanzar hasta que las abras.')) hacer('/staff/referidos/abrir', { abierto: false }, 'Invitaciones cerradas'); }));
    c.append(a);
    const METAS = ['Empezando', 'Llegó', 'Se quedó', 'Es de la casa'], tiempo = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`);
    const ficha = (x) => { const k = el('article', 'st-card'), h = el('header'); h.append(el('strong', '', x.invitado), el('small', '', hace(x.t))); k.append(h, el('p', '', `Lo invitó ${x.invitador}. ${tiempo(x.minutos)} jugados en ${x.dias === 1 ? '1 día' : x.dias + ' días'}. ${METAS[x.meta]}.`)); return k; };
    const p = panel('Por revisar', d.revision.length ? 'Compartir conexión no siempre es trampa: pueden ser hermanos o amigos en la misma casa. Al aprobar se entregan los premios acumulados.' : 'No hay invitaciones por revisar.');
    for (const x of d.revision) {
      const k = ficha(x), ac = el('div', 'st-acc'); k.append(el('p', '', 'Motivo: ' + x.motivo + '.'));
      ac.append(boton('Aprobar', 'btn-madera chico', () => hacer('/staff/referidos/resolver', { invitado: x.invitado, ok: true }, 'Aprobada')), boton('Rechazar', 'btn-vidrio chico', () => { if (confirm(`¿Rechazar la invitación de ${x.invitado}? No se puede deshacer.`)) hacer('/staff/referidos/resolver', { invitado: x.invitado, ok: false }, 'Rechazada'); }));
      k.append(ac); p.append(k);
    }
    c.append(p);
    if (d.recientes.length) { const r = panel('Recientes'); for (const x of d.recientes) { const k = ficha(x); if (x.estado === 'rechazado') k.append(el('small', '', 'Rechazada')); r.append(k); } c.append(r); }
  }

  // ---------- Fotos ----------
  async function tFotos(c) {
    const d = await api('/staff/galeria/lista'); const p = panel('Fotos por revisar', d.fotos.length ? 'Con 3 reportes una foto se oculta sola hasta que alguien del equipo la revise.' : 'No hay fotos reportadas ni ocultas.'); c.append(p);
    for (const x of d.fotos) {
      const k = el('article', 'st-card'), fila = el('div', 'st-foto'); const im = el(x.mini ? 'img' : 'p', x.mini ? '' : 'st-texto', x.mini ? undefined : x.texto); if (x.mini) { im.src = x.mini; im.alt = x.titulo; im.addEventListener('click', () => verFoto(x)); }
      const tx = el('div'); tx.append(el('strong', '', x.titulo), el('p', '', `De ${x.usuario}`), el('small', '', `${x.reportes} reporte${x.reportes === 1 ? '' : 's'} · ${x.estado === 'ok' ? 'visible' : 'oculta'} · ${hace(x.t)}`)); fila.append(im, tx); k.append(fila);
      const ac = el('div', 'st-acc');
      ac.append(boton('Ver completa', 'btn-vidrio chico', () => verFoto(x)));
      ac.append(boton('Está bien', 'btn-vidrio chico', () => hacer('/staff/galeria', { id: x.id, accion: 'mostrar' }, 'Foto restaurada')));
      if (x.estado === 'ok') ac.append(boton('Ocultar', 'btn-vidrio chico', () => hacer('/staff/galeria', { id: x.id, accion: 'ocultar' }, 'Foto oculta')));
      ac.append(boton('Borrar', 'btn-vidrio chico', () => { if (confirm('¿Borrar la foto para siempre? La persona recibirá un aviso.')) hacer('/staff/galeria', { id: x.id, accion: 'borrar' }, 'Foto borrada'); }));
      if (can('silenciar')) ac.append(boton('Sancionar a ' + x.usuario, 'btn-vidrio chico', () => dialogoSancion(x.usuario)));
      k.append(ac); p.append(k);
    }
  }
  async function verFoto(x) {
    try { const f = await api('/staff/galeria/ver', { id: x.id }); const im = el('img', 'gal-grande'); im.src = f.img; im.alt = x.titulo; modal(`${x.titulo} · ${x.usuario}`, [im, boton('Cerrar', 'btn-vidrio chico', () => document.querySelector('.com-modal').remove())]); } catch (e) { mensaje(e); }
  }

  // ---------- Premios en revisión ----------
  async function tPremios(c) {
    const d = await api('/staff/premios/lista'); const p = panel('Premios por revisar', d.premios.length ? 'Son premios épicos y legendarios de cuentas con un puntaje raro reciente. Mira al jugador antes de decidir.' : 'No hay premios esperando revisión.'); c.append(p);
    for (const x of d.premios) {
      const k = el('article', 'st-card'), h = el('header'), ac = el('div', 'st-acc'); h.append(el('strong', '', x.usuario), el('small', '', hace(x.t))); k.append(h, el('p', '', `${x.titulo}: ${x.texto}`)); if (x.alerta) k.append(el('small', '', `Aviso: ${x.alerta}`));
      ac.append(boton('Aprobar', 'btn-madera chico', () => hacer('/staff/premios/decidir', { id: x.id, ok: true }, 'Premio aprobado')), boton('Rechazar', 'btn-vidrio chico', () => { if (confirm(`¿Rechazar el premio de ${x.usuario}? No lo volverá a recibir.`)) hacer('/staff/premios/decidir', { id: x.id, ok: false }, 'Premio rechazado'); }), boton('Ver jugador', 'btn-vidrio chico', () => { tab = 'usuarios'; fichaDe = x.usuario; repintar(); })); k.append(ac); p.append(k);
    }
  }

  // ---------- Jugadores y sanciones ----------
  async function tUsuarios(c) {
    if (fichaDe) { await ficha(c, fichaDe); return; }
    const p = panel('Buscar jugador', 'Escribe al menos 2 letras del nombre.'); const f = el('form', 'buscar-form'); const q = campo('Nombre del jugador', 16); const b = boton('Buscar', 'btn-madera chico'); b.type = 'submit'; f.append(q, b);
    const lista = el('div'); p.append(f, lista); c.append(p);
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); lista.replaceChildren();
      try { const d = await api('/staff/usuario/buscar', { q: q.value }); if (!d.usuarios.length) lista.append(el('p', 'vacio', 'No hay jugadores con ese nombre.')); for (const u of d.usuarios) { const fl = el('button', 'persona'); fl.type = 'button'; fl.append(AX.avatar(u), el('span', 'persona-tx')); fl.querySelector('.persona-tx').append(AX.marcaRol(el('strong', '', u), u)); fl.addEventListener('click', () => { fichaDe = u; repintar(); }); lista.append(fl); } } catch (er) { mensaje(er); }
    });
  }
  async function ficha(c, u) {
    const d = await api('/staff/usuario/ficha', { usuario: u }); const p = panel(''); c.append(p);
    p.append(boton('‹ Volver a la búsqueda', 'btn-vidrio chico', () => { fichaDe = ''; repintar(); }));
    const cab = el('div', 'st-rol'); const av = AX.avatar(d.usuario); av.classList.add('grande'); const tx = el('div'); const h = AX.marcaRol(el('h3', '', d.usuario), d.usuario); tx.append(h); if (d.rol) tx.append(el('span', 'rol-pill rol-' + d.rol, AX.ROLES[d.rol])); cab.append(av, tx); p.append(cab);
    const dl = el('dl', 'st-dl'); const fila = (a, b) => { dl.append(el('dt', '', a), el('dd', '', b)); };
    fila('Nombre verificado', d.verificada ? 'Sí' : 'No'); fila('Cuenta creada', new Date(d.creada).toLocaleDateString('es-MX')); fila('Última vez', d.visto ? hace(d.visto) : 'Sin datos'); fila('Fotos en la galería', String(d.fotos)); if (d.clan) fila('Clan', d.clan); fila('Foto de perfil', d.conFoto ? 'Sí' : 'No'); if (d.estado) fila('Estado', d.estado);
    if (d.alertas) fila('Puntajes dudosos', `${d.alertas} ${d.alertas === 1 ? 'vez' : 'veces'}: ${d.alerta}`);
    p.append(dl);
    if (d.sancion) {
      const s = el('div', 'st-sancion'); const q = { silencio: 'Silenciada', suspension: 'Suspendida', ban: 'Bloqueada' }[d.sancion.tipo];
      s.append(el('strong', '', `${q}${d.sancion.hasta ? ' hasta ' + fecha(d.sancion.hasta) : ' sin fecha de fin'}`), el('p', '', d.sancion.motivo)); p.append(s);
      if (can({ silencio: 'silenciar', suspension: 'suspender', ban: 'banear' }[d.sancion.tipo])) p.append(boton('Levantar la sanción', 'btn-madera chico', () => { if (confirm('¿Levantar la sanción de ' + d.usuario + '?')) hacer('/staff/levantar', { usuario: d.usuario }, 'Sanción levantada'); }));
    }
    const sanc = el('div', 'st-acc');
    if (can('silenciar')) sanc.append(boton('Silenciar', 'btn-vidrio chico', () => dialogoSancion(d.usuario, 'silencio')));
    if (can('suspender')) sanc.append(boton('Suspender', 'btn-vidrio chico', () => dialogoSancion(d.usuario, 'suspension')));
    if (can('banear')) sanc.append(boton('Bloquear', 'btn-vidrio chico', () => dialogoSancion(d.usuario, 'ban')));
    if (sanc.childNodes.length) { p.append(el('h4', '', 'Sancionar'), sanc); }
    if (can('limpiar')) {
      const l = el('div', 'st-acc');
      const lim = (t, que) => boton(t, 'btn-vidrio chico', () => { if (confirm(t + ' de ' + d.usuario + '?')) hacer('/staff/limpiar', { usuario: d.usuario, que }, 'Hecho'); });
      l.append(lim('Quitar estado', 'estado'), lim('Quitar foto de perfil', 'foto'), lim('Ocultar sus fotos de galería', 'galeria'), lim('Quitar cosméticos', 'cosmeticos'), lim('Reiniciar puntajes de juegos', 'puntajes')); if (d.alertas) l.append(lim('Marcar puntajes como revisados', 'alerta'));
      p.append(el('h4', '', 'Limpiar perfil'), l);
    }
    if (d.historial.length) {
      p.append(el('h4', '', 'Historial de sanciones'));
      for (const h2 of d.historial) p.append(el('div', 'st-reg', '')), p.lastChild.append(el('time', '', fecha(h2.t)), el('span', '', `${{ silencio: 'Silencio', suspension: 'Suspensión', ban: 'Bloqueo' }[h2.tipo]} por ${h2.por}: ${h2.motivo}${h2.activa ? '' : ' (terminada)'}`));
    }
  }
  function dialogoSancion(usuario, tipo) {
    const tipos = [['silencio', 'Silenciar (no puede publicar)', can('silenciar')], ['suspension', 'Suspender (no puede usar la app)', can('suspender')], ['ban', 'Bloquear (sin fecha de fin)', can('banear')]].filter((x) => x[2]);
    const t = opciones(tipos.map((x) => [x[0], x[1]]), tipo || tipos[0][0]);
    const durs = { silencio: [[1, '1 hora'], [6, '6 horas'], [24, '1 día'], [72, '3 días'], [168, '7 días'], [720, '30 días']], suspension: [[24, '1 día'], [72, '3 días'], [168, '7 días'], [720, '30 días'], [2160, '90 días']] };
    const d = opciones([]); const pintarDur = () => { d.replaceChildren(); const max = est.rol === 'mod' ? 168 : 2160; for (const [h, n] of (durs[t.value] || [])) if (h <= max) { const o = el('option', '', n); o.value = h; d.append(o); } d.hidden = t.value === 'ban'; d.setAttribute('aria-label', 'Duración'); };
    t.addEventListener('change', pintarDur); pintarDur();
    const m = area('Motivo (la persona lo verá)', 200); const l = el('label', 'ct-elegir'); const chk = el('input'); chk.type = 'checkbox'; l.append(chk, el('span', '', 'Ocultar también sus fotos de galería y su estado'));
    const cerrar = modal('Sancionar a ' + usuario, [el('div', 'st-form'), ]);
    const caja = document.querySelector('.com-modal .com-caja .st-form');
    const ir = boton('Aplicar sanción', 'btn-madera', async () => {
      if (m.value.trim().length < 4) { AX.toast('Escribe el motivo.'); return; }
      if (!confirm('¿Aplicar la sanción a ' + usuario + '?')) return;
      try { await api('/staff/sancionar', { usuario, tipo: t.value, horas: Number(d.value) || 0, motivo: m.value, limpiar: chk.checked }); AX.toast('Sanción aplicada'); cerrar(); await repintar(); } catch (e) { mensaje(e); }
    });
    caja.append(t, d, m, l, ir, boton('Cancelar', 'btn-vidrio chico', cerrar));
  }

  // ---------- Contenido ----------
  async function tContenido(c) {
    const d = await api('/staff/contenido');
    const sn = el('div', 'filtros st-tabs'); for (const [id, n] of [['noticias', 'Noticias'], ['banner', 'Banner'], ['encuestas', 'Encuestas'], ['sorteos', 'Sorteos'], ['reglas', 'Reglas'], ['clanes', 'Clanes']]) { const b = boton(n, 'chip', () => { sub = id; repintar(); }); b.setAttribute('aria-pressed', String(sub === id)); sn.append(b); }
    c.append(sn);
    ({ noticias: sNoticias, banner: sBanner, encuestas: sEncuestas, sorteos: sSorteos, reglas: sReglas, clanes: sClanes }[sub])(c, d);
  }
  function sNoticias(c, d) {
    const p = panel('Noticias', 'Salen en Novedades de la app. Con «Avisar a todos» llega una notificación a cada cuenta.'); const f = el('div', 'st-form');
    const tipo = opciones([['novedad', 'Novedad'], ['aviso', 'Aviso'], ['evento', 'Evento'], ['mantenimiento', 'Mantenimiento']]); const ti = campo('Título', 80), tx = area('Texto de la noticia', 400);
    const l = el('label', 'ct-elegir'); const av = el('input'); av.type = 'checkbox'; l.append(av, el('span', '', 'Avisar a todos con una notificación'));
    let editando = 0; const ir = boton('Publicar noticia', 'btn-madera', () => { if (ti.value.trim().length < 3 || tx.value.trim().length < 3) { AX.toast('Escribe el título y el texto.'); return; } hacer('/staff/noticia/guardar', { id: editando, tipo: tipo.value, titulo: ti.value, texto: tx.value, avisar: av.checked }, editando ? 'Noticia actualizada' : 'Noticia publicada'); });
    f.append(tipo, ti, tx, l, ir); p.append(f); c.append(p);
    const q = panel('Publicadas desde la app', d.noticias.length ? '' : 'Todavía no hay noticias publicadas aquí.'); c.append(q);
    for (const n of d.noticias) {
      const k = el('article', 'st-card'); const h = el('header'); h.append(el('strong', '', n.titulo), el('small', '', `${n.tipo} · ${n.fecha}`)); k.append(h, el('p', '', n.texto));
      k.append(el('div', 'st-acc')); k.lastChild.append(boton('Editar', 'btn-vidrio chico', () => { editando = n.id; tipo.value = n.tipo; ti.value = n.titulo; tx.value = n.texto; av.checked = false; l.hidden = true; ir.textContent = 'Guardar cambios'; p.scrollIntoView({ behavior: 'smooth' }); }), boton('Borrar', 'btn-vidrio chico', () => { if (confirm('¿Borrar esta noticia?')) hacer('/staff/noticia/borrar', { id: n.id }, 'Noticia borrada'); }));
      q.append(k);
    }
  }
  function sBanner(c, d) {
    const p = panel('Banner de la pantalla de inicio', 'Un aviso visible arriba de la pantalla de inicio, útil para mantenimientos o eventos.'); const f = el('div', 'st-form');
    if (d.banner) f.append(el('p', 'nota', 'Ahora se muestra: «' + d.banner.texto + '»'));
    const tipo = opciones([['aviso', 'Aviso'], ['mantenimiento', 'Mantenimiento'], ['evento', 'Evento']], d.banner && d.banner.tipo), tx = campo('Texto del banner', 160); if (d.banner) tx.value = d.banner.texto;
    f.append(tipo, tx, boton('Publicar banner', 'btn-madera', () => hacer('/staff/banner', { texto: tx.value, tipo: tipo.value }, 'Banner publicado')));
    if (d.banner) f.append(boton('Quitar banner', 'btn-vidrio chico', () => hacer('/staff/banner', { texto: '' }, 'Banner quitado')));
    p.append(f); c.append(p);
  }
  function listaExtra(c, titulo, vacio, items, tipo, etiqueta) {
    const p = panel(titulo, items.length ? '' : vacio); c.append(p);
    for (const x of items) {
      const k = el('article', 'st-card'); const h = el('header'); const abierta = x.cierra > Date.now(); h.append(el('strong', '', etiqueta(x)), el('small', '', abierta ? 'cierra ' + fecha(x.cierra) : 'cerrada')); k.append(h);
      const ac = el('div', 'st-acc'); if (abierta) ac.append(boton('Cerrar ahora', 'btn-vidrio chico', () => hacer('/staff/extra/cerrar', { tipo, id: x.id }, 'Cerrada')));
      ac.append(boton('Borrar', 'btn-vidrio chico', () => { if (confirm('¿Borrar? Se pierden los votos o participantes.')) hacer('/staff/extra/borrar', { tipo, id: x.id }, 'Borrada'); })); k.append(ac); p.append(k);
    }
  }
  function sEncuestas(c, d) {
    const p = panel('Nueva encuesta', 'Aparece en Comunidad. Una opción por línea (de 2 a 8).'); const f = el('div', 'st-form');
    const pr = campo('Pregunta', 140), op = area('Opciones, una por línea', 500), di = campo('Días abierta', 2, 'number'); di.value = '7';
    f.append(pr, op, di, boton('Publicar encuesta', 'btn-madera', () => hacer('/staff/encuesta/crear', { pregunta: pr.value, opciones: op.value.split('\n'), dias: Number(di.value) || 7 }, 'Encuesta publicada'))); p.append(f); c.append(p);
    listaExtra(c, 'Encuestas del equipo', 'Todavía no hay encuestas publicadas aquí.', d.encuestas, 'encuesta', (x) => x.pregunta);
  }
  function sSorteos(c, d) {
    const p = panel('Nuevo sorteo', 'Se sortea solo al cerrar. Si eliges un premio de la lista, le cae al ganador en su Buzón.'); const f = el('div', 'st-form');
    const ti = campo('Título', 80), pm = campo('Premio', 120), di = campo('Días abierto', 2, 'number'), gn = campo('Ganadores', 2, 'number'); di.value = '7'; gn.value = '1';
    const NV = ['', 'Común', 'Poco común', 'Raro', 'Épico', 'Legendario'], it = opciones([['', 'Otro premio (se entrega a mano)'], ...(d.premios || []).map((x) => [x.clave, `${x.texto} · ${NV[x.nivel] || ''}`])], ((d.premios || [])[0] || {}).clave); it.setAttribute('aria-label', 'Premio'); const ver = () => { pm.hidden = !!it.value; }; it.addEventListener('change', ver); ver();
    f.append(ti, it, pm, di, gn, boton('Publicar sorteo', 'btn-madera', () => hacer('/staff/sorteo/crear', { titulo: ti.value, item: it.value, premio: pm.value, dias: Number(di.value) || 7, ganadores: Number(gn.value) || 1 }, 'Sorteo publicado'))); p.append(f); c.append(p);
    listaExtra(c, 'Sorteos del equipo', 'Todavía no hay sorteos publicados aquí.', d.sorteos, 'sorteo', (x) => x.titulo + (x.premio ? ' · ' + x.premio : ''));
  }
  async function sReglas(c, d) {
    const p = panel('Reglas del servidor', 'Una regla por línea. Se muestran en Guía. Si lo dejas vacío, se usan las del archivo original.'); const f = el('div', 'st-form');
    let actuales = d.reglas; if (!actuales) { try { const r = await fetch('info.json', { cache: 'no-store' }); actuales = ((await r.json()).reglas || []); } catch (e) { actuales = []; } }
    const tx = area('Reglas', 3200); tx.rows = 8; tx.value = (actuales || []).join('\n');
    f.append(tx, boton('Guardar reglas', 'btn-madera', () => hacer('/staff/reglas', { reglas: tx.value.split('\n') }, 'Reglas guardadas')), boton('Volver a las del archivo', 'btn-vidrio chico', () => hacer('/staff/reglas', { reglas: [] }, 'Se usarán las del archivo'))); p.append(f); c.append(p);
  }
  function sClanes(c, d) {
    const p = panel('Clanes', d.clanes.length ? 'Disolver un clan lo borra para todos sus miembros.' : 'No hay clanes.'); c.append(p);
    for (const x of d.clanes) { const k = el('article', 'st-card'); const h = el('header'); h.append(el('strong', '', `[${x.etiqueta}] ${x.nombre}`), el('small', '', `${x.n} miembros · líder ${x.dueno}`)); k.append(h, boton('Disolver', 'btn-vidrio chico', () => { if (confirm('¿Disolver el clan ' + x.nombre + '?')) hacer('/staff/clan/borrar', { id: x.id }, 'Clan disuelto'); })); p.append(k); }
  }

  // ---------- Equipo ----------
  async function tEquipo(c) {
    const d = await api('/staff/equipo/lista');
    const p = panel('Equipo', 'Los dueños se definen en Cloudflare (variable STAFF) y no se cambian desde aquí.'); c.append(p);
    for (const m of d.equipo) {
      const f = el('div', 'st-fila-eq'); f.append(AX.avatar(m.usuario)); const tx = el('div'); tx.append(AX.marcaRol(el('strong', '', m.usuario), m.usuario)); const pill = el('span', 'rol-pill rol-' + m.rol, AX.ROLES[m.rol]); tx.append(pill); f.append(tx);
      const mio = m.usuario.toLowerCase() === Social.sesion().usuario.toLowerCase();
      if (!m.fijo && (can(m.rol === 'admin' ? 'equipo_admin' : 'equipo_mod') || mio)) f.append(boton(mio ? 'Dejar el equipo' : 'Quitar', 'btn-vidrio chico', () => { if (confirm(mio ? '¿Dejar el equipo?' : '¿Quitar el rol a ' + m.usuario + '?')) hacer('/staff/equipo/quitar', { usuario: m.usuario }, 'Listo', async () => { if (mio) { await pintar(); } else repintar(); }); }));
      p.append(f);
    }
    const n = panel('Nombrar a alguien', 'La persona debe tener su nombre verificado. Recibirá un aviso.'); const f = el('div', 'st-form');
    const u = campo('Nombre del jugador', 16), r = opciones([['mod', 'Moderador'], ...(can('equipo_admin') ? [['admin', 'Administrador']] : [])]);
    f.append(u, r, boton('Nombrar', 'btn-madera', () => hacer('/staff/equipo/poner', { usuario: u.value.trim(), rol: r.value }, 'Rol asignado'))); n.append(f); c.append(n);
    const g = panel('Qué puede hacer cada rol'); const ul = el('ul', 'ct-lista');
    for (const t of ['Moderador: soporte, fotos, silenciar y suspender hasta 7 días, limpiar perfiles.', 'Administrador: lo anterior, más bloqueos, contenido de la app, clanes, registro y nombrar moderadores.', 'Dueño: todo, incluido nombrar administradores.']) ul.append(el('li', '', t)); g.append(ul); c.append(g);
  }

  // ---------- Registro ----------
  async function tRegistro(c) {
    const d = await api('/staff/registro'); const p = panel('Registro del equipo', d.registro.length ? 'Las últimas 80 acciones.' : 'Todavía no hay acciones.'); c.append(p);
    for (const x of d.registro) { const f = el('div', 'st-reg'); f.append(el('time', '', fecha(x.t)), el('span', '', `${x.quien} ${ACCIONES[x.accion] || x.accion}${x.objetivo ? ' ' + x.objetivo : ''}${x.detalle ? ' · ' + x.detalle : ''}`)); p.append(f); }
  }

  const marcarCuerpo = () => document.body.classList.toggle('es-staff', !!(window.Social && Social.estado && Social.estado().rol));
  window.addEventListener('social-cambio', marcarCuerpo);
  window.Staff = { alMostrar };
})();
