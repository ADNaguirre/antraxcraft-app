// Cuenta, contactos y mensajes de la app. Habla con el servicio de premios (Cloudflare Worker).
// Todo el texto que escriben las personas se pinta con textContent: nunca se interpreta como HTML.
(() => {
  'use strict';
  const C = window.ANTRAX, { el, icono } = AX;
  const API = (C.apiPremios || '').replace(/\/+$/, '');
  const $ = (id) => document.getElementById(id);
  const NOMBRE_OK = /^[A-Za-z0-9_]{3,16}$/;

  let sesion = AX.leer('sesion', null);
  if (!sesion || !sesion.token || !sesion.usuario) sesion = null;
  let estado = { solicitudes: 0, noLeidos: 0 };
  let datos = null;              // última respuesta de /contactos
  let chat = null;               // { usuario, ultimo, ids, timer, enviando }
  let refrescando = false;

  // ---------- Comunicación ----------
  async function api(ruta, cuerpo = {}, conSesion = true) {
    if (!API) throw new Error('El servicio no está configurado.');
    const body = conSesion && sesion ? { ...cuerpo, token: sesion.token } : cuerpo;
    let r, d;
    try {
      r = await fetch(API + ruta, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      d = await r.json();
    } catch (e) { throw new Error('No hay conexión. Revisa tu internet e inténtalo de nuevo.'); }
    if (r.status === 401 && conSesion && sesion && ruta !== '/cuenta/clave') { cerrarLocal(); throw new Error('Tu sesión terminó. Inicia sesión otra vez.'); }
    if (!r.ok || !d || !d.ok) throw new Error((d && d.error) || 'Algo salió mal. Inténtalo de nuevo.');
    return d;
  }
  function guardarSesion(d) {
    sesion = { usuario: d.usuario, token: d.token };
    AX.guardar('sesion', sesion); AX.guardar('jugador', d.usuario);   // los trofeos usan el mismo nombre
    estado = { solicitudes: 0, noLeidos: 0 }; datos = null; notificar();
    refrescar(true);
  }
  function cerrarLocal() {
    sesion = null; AX.guardar('sesion', null); estado = { solicitudes: 0, noLeidos: 0 }; datos = null; detenerChat(); chat = null; notificar();
    if (['cuenta', 'contactos', 'mensajes', 'chat'].includes(Nav.actual())) alMostrar(Nav.actual() === 'chat' ? 'mensajes' : Nav.actual());
  }
  function notificar() {
    for (const [id, n] of [['ins-mensajes', estado.noLeidos], ['ins-contactos', estado.solicitudes]]) {
      const b = $(id); if (!b) continue; b.textContent = n > 99 ? '99+' : String(n); b.hidden = n === 0;
    }
    window.dispatchEvent(new Event('social-cambio'));
  }
  async function refrescar(forzar) {
    if (!sesion || refrescando || (document.hidden && !forzar)) return;
    refrescando = true;
    try {
      const d = await api('/yo');
      const nuevos = d.noLeidos > estado.noLeidos;
      estado = { solicitudes: d.solicitudes, noLeidos: d.noLeidos };
      if (nuevos && Nav.actual() !== 'chat') { AX.toast('Tienes un mensaje nuevo'); AX.vibrar(20); }
      notificar();
      if (['contactos', 'mensajes'].includes(Nav.actual()) && nuevos) cargarContactos();
    } catch (e) { /* sin conexión: se intenta en el próximo ciclo */ }
    refrescando = false;
  }

  // ---------- Piezas de interfaz ----------
  function panel(titulo, sub) { const p = el('section', 'panel'); if (titulo) p.append(el('h3', '', titulo)); if (sub) p.append(el('p', 'panel-sub', sub)); return p; }
  function avisoSesion(texto) {
    const p = panel('Inicia sesión', texto);
    const b = el('button', 'btn-madera', 'Iniciar sesión o crear cuenta'); b.type = 'button'; b.addEventListener('click', () => Nav.ir('cuenta'));
    p.append(b); return p;
  }
  function campo(id, etiqueta, tipo, extra = {}) {
    const l = el('label', 'campo-et'); l.append(el('span', '', etiqueta));
    const i = el('input', 'campo'); i.id = id; i.type = tipo; Object.assign(i, extra); l.append(i); return l;
  }
  function mensajeForm(texto, mal) { const p = el('p', 'form-msg' + (mal ? ' mal' : ''), texto); p.setAttribute('role', mal ? 'alert' : 'status'); return p; }
  function hora(t) {
    const d = new Date(t), h = new Date();
    if (d.toDateString() === h.toDateString()) return d.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
    return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
  }
  function filaPersona(usuario, { sub, badge, enLinea, accion } = {}) {
    const f = el(accion ? 'button' : 'div', 'persona'); if (accion) { f.type = 'button'; f.addEventListener('click', accion); }
    const av = AX.avatar(usuario); if (enLinea !== undefined) av.classList.add(enLinea ? 'en-linea' : 'fuera');
    const tx = el('span', 'persona-tx'); tx.append(el('strong', '', usuario)); if (sub) tx.append(el('small', '', sub));
    f.append(av, tx);
    if (badge) f.append(el('span', 'insignia fila-ins', badge > 99 ? '99+' : String(badge)));
    return f;
  }

  // ---------- Cuenta ----------
  function pintarCuenta() {
    const cont = $('cuenta-contenido'); cont.replaceChildren();
    if (sesion) {
      const p = panel(); p.classList.add('perfil');
      const cab = el('div', 'perfil-cab'); const av = AX.avatar(sesion.usuario); av.classList.add('grande');
      const t = el('div'); t.append(el('h3', '', sesion.usuario), el('p', 'panel-sub', 'Sesión iniciada en este celular'));
      cab.append(av, t); p.append(cab);
      const cambiar = el('details', 'fila'); cambiar.append(el('summary', '', 'Cambiar contraseña'));
      const f = el('form', 'formulario'); f.noValidate = true;
      f.append(campo('cc-actual', 'Contraseña actual', 'password', { autocomplete: 'current-password' }), campo('cc-nueva', 'Contraseña nueva (6 a 64 caracteres)', 'password', { autocomplete: 'new-password', minLength: 6, maxLength: 64 }));
      const guardar = el('button', 'btn-vidrio chico', 'Guardar contraseña'); guardar.type = 'submit';
      const msg = el('div'); f.append(guardar, msg); cambiar.append(f);
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); msg.replaceChildren(); guardar.disabled = true;
        try { await api('/cuenta/clave', { clave: $('cc-actual').value, nueva: $('cc-nueva').value }); msg.append(mensajeForm('Contraseña cambiada. Las demás sesiones se cerraron.')); f.reset(); }
        catch (er) { msg.append(mensajeForm(er.message, true)); }
        guardar.disabled = false;
      });
      p.append(cambiar);
      const salir = el('button', 'btn-vidrio', 'Cerrar sesión'); salir.type = 'button';
      salir.addEventListener('click', async () => { AX.vibrar(10); try { await api('/cuenta/salir'); } catch (e) { /* se cierra igual en este celular */ } cerrarLocal(); AX.toast('Sesión cerrada'); });
      const sepa = el('div', 'separa'); sepa.append(salir); p.append(sepa);
      cont.append(p);
      const info = panel('Privacidad');
      info.append(el('p', 'panel-sub', 'Solo tus contactos pueden escribirte. Los mensajes se borran solos a los 90 días. Si alguien te molesta, usa Bloquear desde Contactos o avisa en el Discord.'));
      cont.append(info);
      return;
    }
    let modo = 'entrar';
    const p = panel('Tu cuenta de AntraxCraft', 'Úsala para tener contactos y chatear con otros jugadores. Tu nombre de usuario es tu nombre de Minecraft.');
    const pest = el('div', 'pestanas', ''); pest.setAttribute('role', 'tablist');
    const bE = el('button', 'chip', 'Entrar'), bC = el('button', 'chip', 'Crear cuenta');
    for (const b of [bE, bC]) { b.type = 'button'; b.setAttribute('role', 'tab'); }
    pest.append(bE, bC); p.append(pest);
    const f = el('form', 'formulario'); f.noValidate = true;
    const nombre = campo('cu-usuario', 'Nombre de Minecraft', 'text', { autocomplete: 'username', maxLength: 16, autocapitalize: 'off', spellcheck: false, value: AX.leer('jugador', '') });
    const clave = campo('cu-clave', 'Contraseña', 'password', { autocomplete: 'current-password', maxLength: 64 });
    const clave2 = campo('cu-clave2', 'Repite la contraseña', 'password', { autocomplete: 'new-password', maxLength: 64 });
    const boton = el('button', 'btn-madera'); boton.type = 'submit';
    const msg = el('div'); const nota = el('p', 'nota');
    f.append(nombre, clave, clave2, boton, msg, nota); p.append(f); cont.append(p);
    function modoActual() {
      const nueva = modo === 'crear';
      bE.setAttribute('aria-pressed', String(!nueva)); bC.setAttribute('aria-pressed', String(nueva));
      clave2.hidden = !nueva; $('cu-clave').autocomplete = nueva ? 'new-password' : 'current-password';
      boton.textContent = nueva ? 'Crear cuenta' : 'Entrar';
      nota.textContent = nueva ? 'Elige una contraseña que no uses en otros sitios (mínimo 6 caracteres). Cada nombre de Minecraft puede tener una sola cuenta. Si ves que alguien registró tu nombre, avisa en el Discord.' : '';
      msg.replaceChildren();
    }
    bE.addEventListener('click', () => { modo = 'entrar'; modoActual(); }); bC.addEventListener('click', () => { modo = 'crear'; modoActual(); });
    modoActual();
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); msg.replaceChildren();
      const u = $('cu-usuario').value.trim(), k = $('cu-clave').value;
      if (!NOMBRE_OK.test(u)) { msg.append(mensajeForm('Escribe tu nombre de Minecraft: de 3 a 16 letras, números o guion bajo.', true)); return; }
      if (k.length < 6) { msg.append(mensajeForm('La contraseña debe tener al menos 6 caracteres.', true)); return; }
      if (modo === 'crear' && k !== $('cu-clave2').value) { msg.append(mensajeForm('Las contraseñas no coinciden.', true)); return; }
      boton.disabled = true; boton.textContent = 'Un momento…';
      try {
        const d = await api(modo === 'crear' ? '/cuenta/crear' : '/cuenta/entrar', { usuario: u, clave: k }, false);
        guardarSesion(d); AX.toast(modo === 'crear' ? `Cuenta creada. Hola, ${d.usuario}` : `Hola, ${d.usuario}`); AX.vibrar(12); pintarCuenta();
      } catch (er) { boton.disabled = false; modoActual(); msg.append(mensajeForm(er.message, true)); }
    });
  }

  // ---------- Contactos ----------
  async function cargarContactos() {
    if (!sesion) { pintarContactos(); pintarMensajes(); return; }
    try { datos = await api('/contactos'); } catch (e) { if (!datos) { for (const id of ['contactos-contenido', 'mensajes-contenido']) { const c = $(id); c.replaceChildren(el('p', 'vacio', e.message)); } return; } }
    pintarContactos(); pintarMensajes();
  }
  function pintarContactos() {
    const cont = $('contactos-contenido'); if (Nav.actual() !== 'contactos' && cont.childElementCount && !datos) return;
    cont.replaceChildren();
    if (!sesion) { cont.append(avisoSesion('Necesitas una cuenta para agregar contactos y chatear.')); return; }
    if (!datos) { cont.append(el('p', 'vacio', 'Cargando…')); return; }

    const busca = panel('Agregar contacto', 'Escribe al menos 2 letras del nombre de Minecraft de tu amigo.');
    const f = el('form', 'campo-fila'); f.noValidate = true;
    const q = el('input', 'campo'); q.type = 'search'; q.placeholder = 'Nombre del jugador'; q.maxLength = 16; q.autocomplete = 'off'; q.autocapitalize = 'off'; q.setAttribute('aria-label', 'Buscar jugador');
    const b = el('button', 'btn-vidrio chico', 'Buscar'); b.type = 'submit'; f.append(q, b);
    const res = el('div', 'resultados'); busca.append(f, res); cont.append(busca);
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); res.replaceChildren();
      const texto = q.value.trim().replace(/[^A-Za-z0-9_]/g, '');
      if (texto.length < 2) { res.append(mensajeForm('Escribe al menos 2 letras.', true)); return; }
      try {
        const d = await api('/usuarios/buscar', { q: texto });
        if (!d.usuarios.length) { res.append(el('p', 'vacio', 'No hay jugadores con esa cuenta. Pídele que cree la suya en la app.')); return; }
        for (const u of d.usuarios) {
          const ya = datos.amigos.some((x) => x.usuario === u) || datos.salientes.includes(u) || datos.entrantes.includes(u);
          const fila = filaPersona(u); const ac = el('button', 'btn-vidrio chico', ya ? 'Ya está' : 'Agregar'); ac.type = 'button'; ac.disabled = ya;
          ac.addEventListener('click', async () => {
            ac.disabled = true;
            try { const r = await api('/contactos/solicitar', { usuario: u }); AX.toast(r.estado === 'amigos' ? `${u} ya es tu contacto` : `Solicitud enviada a ${u}`); AX.vibrar(10); await cargarContactos(); }
            catch (er) { AX.toast(er.message); ac.disabled = false; }
          });
          fila.append(ac); res.append(fila);
        }
      } catch (er) { res.append(mensajeForm(er.message, true)); }
    });

    if (datos.entrantes.length) {
      const p = panel('Solicitudes');
      for (const u of datos.entrantes) {
        const fila = filaPersona(u, { sub: 'Quiere ser tu contacto' }); const grupo = el('span', 'acciones-fila');
        const si = el('button', 'btn-madera chico', 'Aceptar'), no = el('button', 'btn-vidrio chico', 'Rechazar');
        si.type = no.type = 'button';
        si.addEventListener('click', async () => { si.disabled = no.disabled = true; try { await api('/contactos/responder', { usuario: u, aceptar: true }); AX.toast(`Ahora ${u} es tu contacto`); await cargarContactos(); refrescar(true); } catch (er) { AX.toast(er.message); si.disabled = no.disabled = false; } });
        no.addEventListener('click', async () => { si.disabled = no.disabled = true; try { await api('/contactos/responder', { usuario: u, aceptar: false }); await cargarContactos(); refrescar(true); } catch (er) { AX.toast(er.message); si.disabled = no.disabled = false; } });
        grupo.append(si, no); fila.append(grupo); p.append(fila);
      }
      cont.append(p);
    }
    const pc = panel('Mis contactos');
    if (!datos.amigos.length) pc.append(el('p', 'vacio', 'Aún no tienes contactos. Busca a un amigo arriba y envíale una solicitud.'));
    for (const a of datos.amigos) {
      const fila = el('div', 'persona-bloque');
      const principal = filaPersona(a.usuario, { sub: a.enLinea ? 'En la app ahora' : 'Fuera de la app', enLinea: a.enLinea, badge: a.noLeidos, accion: () => abrirChat(a.usuario) });
      const mas = el('button', 'icono-btn mas', ''); mas.type = 'button'; mas.setAttribute('aria-label', 'Más opciones de ' + a.usuario); mas.append(icono('mas', 20));
      const menu = el('div', 'persona-menu'); menu.hidden = true;
      const quitar = el('button', 'btn-vidrio chico', 'Quitar contacto'), bloq = el('button', 'btn-vidrio chico peligro', 'Bloquear');
      quitar.type = bloq.type = 'button';
      quitar.addEventListener('click', async () => { if (!confirm(`¿Quitar a ${a.usuario} de tus contactos?`)) return; try { await api('/contactos/quitar', { usuario: a.usuario }); await cargarContactos(); } catch (er) { AX.toast(er.message); } });
      bloq.addEventListener('click', async () => { if (!confirm(`¿Bloquear a ${a.usuario}? Dejarán de ser contactos y no podrá escribirte.`)) return; try { await api('/contactos/bloquear', { usuario: a.usuario }); AX.toast(`${a.usuario} bloqueado`); await cargarContactos(); } catch (er) { AX.toast(er.message); } });
      menu.append(quitar, bloq);
      mas.addEventListener('click', () => { menu.hidden = !menu.hidden; });
      const linea = el('div', 'persona-linea'); linea.append(principal, mas);
      fila.append(linea, menu); pc.append(fila);
    }
    cont.append(pc);
    if (datos.salientes.length) {
      const p = panel('Solicitudes enviadas');
      for (const u of datos.salientes) {
        const fila = filaPersona(u, { sub: 'Esperando respuesta' }); const x = el('button', 'btn-vidrio chico', 'Cancelar'); x.type = 'button';
        x.addEventListener('click', async () => { try { await api('/contactos/quitar', { usuario: u }); await cargarContactos(); } catch (er) { AX.toast(er.message); } });
        fila.append(x); p.append(fila);
      }
      cont.append(p);
    }
    if (datos.bloqueados.length) {
      const p = panel('Bloqueados');
      for (const u of datos.bloqueados) {
        const fila = filaPersona(u); const x = el('button', 'btn-vidrio chico', 'Desbloquear'); x.type = 'button';
        x.addEventListener('click', async () => { try { await api('/contactos/desbloquear', { usuario: u }); await cargarContactos(); } catch (er) { AX.toast(er.message); } });
        fila.append(x); p.append(fila);
      }
      cont.append(p);
    }
  }

  // ---------- Lista de mensajes ----------
  function pintarMensajes() {
    const cont = $('mensajes-contenido'); cont.replaceChildren();
    if (!sesion) { cont.append(avisoSesion('Inicia sesión para chatear con tus contactos.')); return; }
    if (!datos) { cont.append(el('p', 'vacio', 'Cargando…')); return; }
    if (!datos.amigos.length) {
      const p = panel('Todavía no hay chats', 'Agrega a tus amigos como contactos y aquí aparecerán sus conversaciones.');
      const b = el('button', 'btn-madera', 'Ir a Contactos'); b.type = 'button'; b.addEventListener('click', () => Nav.ir('contactos')); p.append(b); cont.append(p); return;
    }
    const lista = el('div', 'lista-chats');
    for (const a of datos.amigos) {
      const sub = a.ultimo ? (a.ultimo.mio ? 'Tú: ' : '') + a.ultimo.texto : 'Sin mensajes todavía';
      const f = filaPersona(a.usuario, { sub, badge: a.noLeidos, enLinea: a.enLinea, accion: () => abrirChat(a.usuario) });
      f.classList.add('chat-fila'); if (a.noLeidos) f.classList.add('sin-leer');
      if (a.ultimo) f.append(el('time', 'chat-hora', hora(a.ultimo.t)));
      lista.append(f);
    }
    cont.append(lista);
  }

  // ---------- Chat ----------
  function dia(t) {
    const d = new Date(t), h = new Date(), ayer = new Date(h.getTime() - 86400000);
    if (d.toDateString() === h.toDateString()) return 'Hoy';
    if (d.toDateString() === ayer.toDateString()) return 'Ayer';
    return d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  }
  let ultimoDia = '';
  function burbuja(m, pendiente) {
    const lista = $('chat-lista');
    const d = dia(m.t); if (d !== ultimoDia) { lista.append(el('p', 'chat-dia', d)); ultimoDia = d; }
    const mio = m.de.toLowerCase() === sesion.usuario.toLowerCase();
    const b = el('div', 'burbuja ' + (mio ? 'mio' : 'suyo') + (pendiente ? ' pendiente' : ''));
    b.append(el('p', '', m.texto), el('time', '', new Date(m.t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })));
    lista.append(b); return b;
  }
  function alFondo(forzar) {
    const l = $('chat-lista');
    if (forzar || l.scrollHeight - l.scrollTop - l.clientHeight < 140) l.scrollTop = l.scrollHeight;
  }
  function abrirChat(usuario) {
    if (!sesion) { Nav.ir('cuenta'); return; }
    chat = { usuario, ultimo: 0, ids: new Set(), timer: 0, enviando: false, cargado: false };
    Nav.tituloChat = usuario; Nav.ir('chat');
  }
  function iniciarChat() {
    if (!chat || !sesion) { Nav.ir('mensajes'); return; }
    $('chat-lista').replaceChildren(); ultimoDia = '';
    $('chat-texto').value = ''; ajustarCaja();
    leerChat(true);
    clearInterval(chat.timer); chat.timer = setInterval(() => leerChat(false), 3500);
  }
  function detenerChat() { if (chat) { clearInterval(chat.timer); chat.timer = 0; } }
  async function leerChat(primera) {
    if (!chat || !sesion || chat.enviando || (document.hidden && !primera)) return;
    const c = chat;
    try {
      const d = await api('/mensajes/leer', { con: c.usuario, desde: c.ultimo });
      if (chat !== c) return;
      const nuevos = d.mensajes.filter((m) => !c.ids.has(m.id));
      if (primera && !nuevos.length) $('chat-lista').append(el('p', 'vacio centro', `Este es el inicio de tu chat con ${c.usuario}.`));
      const cerca = primera;
      for (const m of nuevos) { c.ids.add(m.id); c.ultimo = Math.max(c.ultimo, m.id); burbuja(m, false); }
      if (nuevos.length) { alFondo(cerca || nuevos.some((m) => m.de.toLowerCase() !== sesion.usuario.toLowerCase()) ? true : false); if (!primera) AX.vibrar(8); }
      if (primera || nuevos.length) { if (estado.noLeidos) refrescar(true); }
    } catch (e) { if (primera) $('chat-lista').append(el('p', 'vacio centro', e.message)); }
  }
  function ajustarCaja() { const t = $('chat-texto'); t.style.height = 'auto'; t.style.height = Math.min(110, t.scrollHeight) + 'px'; }
  async function enviar() {
    const t = $('chat-texto'), texto = t.value.trim();
    if (!texto || !chat || chat.enviando) return;
    const c = chat; c.enviando = true; $('chat-enviar').disabled = true;
    const b = burbuja({ de: sesion.usuario, texto, t: Date.now() }, true); alFondo(true);
    t.value = ''; ajustarCaja();
    try {
      const r = await api('/mensajes/enviar', { para: c.usuario, texto });
      c.ids.add(r.id); c.ultimo = Math.max(c.ultimo, r.id); b.classList.remove('pendiente'); AX.vibrar(6);
    } catch (e) {
      b.classList.remove('pendiente'); b.classList.add('fallo'); b.append(el('small', 'fallo-txt', 'No se envió. ' + e.message));
      t.value = texto; ajustarCaja(); AX.toast(e.message);
    }
    c.enviando = false; $('chat-enviar').disabled = false; t.focus();
  }

  // ---------- Integración con la navegación ----------
  function alMostrar(nombre) {
    if (nombre !== 'chat') detenerChat();
    if (nombre === 'cuenta') pintarCuenta();
    else if (nombre === 'contactos') { pintarContactos(); cargarContactos(); }
    else if (nombre === 'mensajes') { pintarMensajes(); cargarContactos(); if (sesion) refrescar(true); }
    else if (nombre === 'chat') iniciarChat();
  }
  function iniciar() {
    $('chat-form').addEventListener('submit', (e) => { e.preventDefault(); enviar(); });
    $('chat-texto').addEventListener('input', ajustarCaja);
    $('chat-texto').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); enviar(); } });
    notificar();
    refrescar(true);
    setInterval(() => refrescar(false), 45000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { refrescar(true); if (chat && Nav.actual() === 'chat') leerChat(false); } });
  }
  window.Social = {
    iniciar, alMostrar,
    sesion: () => sesion, estado: () => ({ ...estado }),
    chatActivo: () => !!chat
  };
})();
