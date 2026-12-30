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
  let estado = { solicitudes: 0, noLeidos: 0, verificada: false, comunidad: 0, soporte: 0 };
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
    estado = { solicitudes: 0, noLeidos: 0, verificada: false, comunidad: 0, soporte: 0 }; datos = null; ultimoProgreso = ''; notificar();
    refrescar(true); sincronizarProgreso(0); if (window.Recompensas) Recompensas.recargar();
  }
  function cerrarLocal() {
    sesion = null; AX.guardar('sesion', null); AX.guardar('statsServidor', {}); AX.guardar('fotos', {}); estado = { solicitudes: 0, noLeidos: 0, verificada: false, comunidad: 0, soporte: 0 }; datos = null; detenerChat(); chat = null; notificar();
    if (['cuenta', 'contactos', 'mensajes', 'chat'].includes(Nav.actual())) alMostrar(Nav.actual() === 'chat' ? 'mensajes' : Nav.actual());
  }
  function notificar() {
    for (const [id, n] of [['ins-mensajes', estado.noLeidos], ['ins-contactos', estado.solicitudes], ['ins-comunidad', (estado.comunidad || 0) + (estado.clan || 0)], ['ins-soporte', estado.soporte || 0]]) {
      const b = $(id); if (!b) continue; b.textContent = n > 99 ? '99+' : String(n); b.hidden = n === 0;
    }
    window.dispatchEvent(new Event('social-cambio'));
  }
  async function refrescar(forzar) {
    if (!sesion || refrescando || (document.hidden && !forzar)) return;
    refrescando = true;
    try {
      const d = await api('/yo');
      const nuevos = d.noLeidos + (d.grupos || 0) > estado.noLeidos, respondido = (d.soporte || 0) > (estado.soporte || 0), batalla = (d.cartas || 0) > (estado.cartas || 0), cambioVer = !!d.verificada !== estado.verificada;
      d.noLeidos += d.grupos || 0; estado = { solicitudes: d.solicitudes, noLeidos: d.noLeidos, verificada: !!d.verificada, comunidad: d.comunidad || 0, clan: d.clan || 0, cartas: d.cartas || 0, soporte: d.soporte || 0, sancion: d.sancion || null, rol: d.rol || '' };
      if (JSON.stringify(d.equipo || {}) !== JSON.stringify(AX.leer('equipo', {}))) AX.guardar('equipo', d.equipo || {});
      pintarSancion();
      const sv = JSON.stringify(d.servidor || {});
      if (sv !== JSON.stringify(AX.leer('statsServidor', {}))) { AX.guardar('statsServidor', d.servidor || {}); window.dispatchEvent(new Event('trofeos-cambio')); }
      if (nuevos && Nav.actual() !== 'chat') { AX.toast('Tienes un mensaje nuevo'); AX.vibrar(20); }
      if (batalla && Nav.actual() !== 'cartas' && !(window.Juegos && Juegos.activo())) { Avisos.flotante('Tienes una batalla de cartas esperando', 'Ir a la mesa', () => Avisos.batalla()); AX.vibrar(20); }
      if (respondido) { AX.toast('El equipo respondió tu mensaje de soporte'); AX.vibrar(20); }
      notificar();
      if (cambioVer && Nav.actual() === 'cuenta') pintarCuenta();
      if (['contactos', 'mensajes'].includes(Nav.actual()) && nuevos) cargarContactos();
    } catch (e) { /* sin conexión: se intenta en el próximo ciclo */ }
    refrescando = false;
  }

  // Franja visible en toda la app cuando la cuenta tiene una sanción.
  function pintarSancion() {
    const b = $('sancion'); if (!b) return;
    const s = estado.sancion; b.hidden = !s; if (!s) return;
    const que = { silencio: 'Cuenta silenciada', suspension: 'Cuenta suspendida', ban: 'Cuenta bloqueada' }[s.tipo];
    const hasta = s.hasta ? ' hasta el ' + new Date(s.hasta).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
    b.replaceChildren(el('strong', '', que + hasta), el('span', '', s.motivo + (s.tipo === 'silencio' ? ' · Puedes jugar, pero no publicar.' : ' · Si crees que es un error, escríbenos en la app Soporte.')));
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
  const verificado = (u) => !!((datos && datos.verificados) || []).includes(u) || (extraVerificados.includes(u));
  let extraVerificados = [];
  function filaPersona(usuario, { sub, badge, enLinea, accion, alPerfil } = {}) {
    const f = el(accion ? 'button' : 'div', 'persona'); if (accion) { f.type = 'button'; f.addEventListener('click', accion); }
    const av = AX.avatar(usuario); if (enLinea !== undefined) av.classList.add(enLinea ? 'en-linea' : 'fuera');
    if (window.Comunidad && Comunidad.verPerfil) { av.classList.add('abre-perfil'); av.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); if (alPerfil) alPerfil(); Comunidad.verPerfil(usuario); }); }
    const tx = el('span', 'persona-tx'); const nom = AX.marcaRol(el('strong', '', usuario), usuario);
    if (verificado(usuario)) { const v = el('span', 'verif'); v.title = 'Nombre verificado en el juego'; v.setAttribute('aria-label', 'Nombre verificado'); v.append(icono('check', 13)); nom.append(v); }
    tx.append(nom); if (sub) tx.append(el('small', '', sub));
    f.append(av, tx);
    if (badge) f.append(el('span', 'insignia fila-ins', badge > 99 ? '99+' : String(badge)));
    return f;
  }

  // ---------- Cuenta ----------
  // ---------- Comprobación contra robots al crear cuenta (Turnstile de Cloudflare) ----------
  // La dirección pública la da el servicio. Si no está configurada, no se muestra nada.
  const turno = { sitio: '', prueba: '', id: null, caja: null, fallo: '' };
  const NO_CARGO = 'No se pudo cargar la comprobación. Desactiva el bloqueador de anuncios para esta app e inténtalo otra vez, o crea tu cuenta desde el juego: escribe /app y usa «Tengo un código».';
  function cargarGuion() {
    if (window.turnstile) return Promise.resolve();
    return new Promise((si, no) => { const g = el('script'); g.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; g.async = true; const f = () => { clearTimeout(q); g.remove(); no(new Error(NO_CARGO)); }, q = setTimeout(f, 12000); g.onerror = f; g.onload = () => { clearTimeout(q); window.turnstile ? si() : f(); }; document.head.append(g); });
  }
  function otraPrueba() { turno.prueba = ''; try { if (window.turnstile && turno.id !== null) window.turnstile.reset(turno.id); } catch (e) { /* se vuelve a pintar al reintentar */ } }
  async function prepararControl(caja) {
    if (turno.caja === caja) return;
    Object.assign(turno, { sitio: '', prueba: '', id: null, caja, fallo: '' });
    const fallar = (t) => { turno.fallo = t; const b = el('button', 'btn-vidrio chico', 'Intentar otra vez'); b.type = 'button'; b.addEventListener('click', () => { turno.caja = null; prepararControl(caja); }); caja.replaceChildren(mensajeForm(t, true), b); };
    try {
      const d = await api('/contenido', {}, false); if (turno.caja !== caja || !d.control) return;
      turno.sitio = d.control; caja.replaceChildren(el('p', 'nota', 'Comprobando que eres una persona…')); await cargarGuion(); if (turno.caja !== caja || !caja.isConnected) return;
      const sitio = el('div'); caja.replaceChildren(sitio);
      turno.id = window.turnstile.render(sitio, { sitekey: d.control, action: 'crear', language: 'es', theme: 'dark', size: 'flexible', callback: (x) => { turno.prueba = x; turno.fallo = ''; }, 'expired-callback': () => { turno.prueba = ''; }, 'error-callback': () => { turno.prueba = ''; fallar(NO_CARGO); return true; } });
    } catch (e) { if (turno.caja === caja && turno.sitio) fallar(e.message || NO_CARGO); }
  }

  function pintarCuenta() {
    const cont = $('cuenta-contenido'); cont.replaceChildren();
    if (sesion) {
      const p = panel(); p.classList.add('perfil');
      const cab = el('div', 'perfil-cab'); const av = AX.avatar(sesion.usuario); av.classList.add('grande');
      const t = el('div'); t.append(el('h3', '', sesion.usuario), el('p', 'panel-sub', 'Sesión iniciada en este celular'));
      cab.append(av, t); p.append(cab);
      const ver = panel(estado.verificada ? 'Nombre verificado' : 'Nombre sin verificar', estado.verificada
        ? 'Listo, no hay que repetirlo. Tu cuenta está ligada a tu jugador del servidor y tus contactos ven una marca junto a tu nombre.'
        : 'Conecta el celular del juego una sola vez para verificar que este nombre es tuyo.');
      ver.classList.add('verificacion'); if (estado.verificada) ver.classList.add('ok');
      p.append(ver);
      const tj = el('button', 'btn-vidrio sep', 'Mi tarjeta de jugador'); tj.type = 'button'; tj.addEventListener('click', () => { if (window.Comunidad) Comunidad.verPerfil(sesion.usuario); }); p.append(tj);
      const cel = el('div', 'celular-juego');
      cel.append(el('h4', '', 'Celular del juego'), el('p', 'panel-sub', estado.verificada ? 'Dentro de Minecraft escribe /celular para abrirlo: el servidor ya te recuerda. Solo pide un código si el juego te lo solicita.' : 'Abre tu celular dentro de Minecraft: mensajes, contactos y trofeos con premio directo. Entra al servidor, pide un código aquí y escríbelo en el juego. Se hace una sola vez.'));
      const pedir = el('button', estado.verificada ? 'btn-vidrio' : 'btn-madera', estado.verificada ? 'El juego me pide un código' : 'Obtener código para el juego'); pedir.type = 'button';
      const caja = el('div');
      pedir.addEventListener('click', async () => {
        pedir.disabled = true; caja.replaceChildren();
        try {
          const d = await api('/cuenta/vinculo');
          const c1 = el('div', 'codigo-caja grande'); c1.append(el('span', 'codigo', d.codigo)); caja.append(c1);
          const cuenta = el('p', 'nota'); caja.append(cuenta);
          caja.append(el('p', 'panel-sub', 'En el juego escribe:'), el('p', 'comando', '/celular ' + d.codigo));
          let resto = d.segundos; const pinta = () => { cuenta.textContent = resto > 0 ? `El código vale ${resto} segundos más.` : 'El código venció. Pide uno nuevo.'; };
          pinta(); const iv = setInterval(() => { resto--; pinta(); if (resto <= 0 || !document.body.contains(caja)) { clearInterval(iv); pedir.disabled = false; } }, 1000);
          setTimeout(() => refrescar(true), 20000);
        } catch (er) { caja.append(mensajeForm(er.message, true)); pedir.disabled = false; }
      });
      cel.append(pedir, caja); p.append(cel);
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
      salir.addEventListener('click', async () => { AX.vibrar(10); try { await desactivarPush(true); await api('/cuenta/salir'); } catch (e) { /* se cierra igual en este celular */ } cerrarLocal(); AX.toast('Sesión cerrada'); });
      const sepa = el('div', 'separa'); sepa.append(salir); p.append(sepa);
      cont.append(p);
      const info = panel('Privacidad'), masInfo = el('button', 'btn-vidrio chico', 'Privacidad y contacto'); masInfo.type = 'button'; masInfo.addEventListener('click', () => Legal.abrir());
      info.append(el('p', 'panel-sub', 'Solo tus contactos pueden escribirte o agregarte a un grupo. Los mensajes se borran solos a los 90 días. Si alguien te molesta, usa Bloquear desde Contactos o avisa en el Discord.'), masInfo);
      cont.append(info);
      return;
    }
    let modo = 'entrar';
    const p = panel('Tu cuenta de AntraxCraft', 'Úsala para tener contactos y chatear con otros jugadores. Tu nombre de usuario es tu nombre de Minecraft.');
    const pest = el('div', 'pestanas', ''); pest.setAttribute('role', 'tablist');
    const bE = el('button', 'chip', 'Entrar'), bC = el('button', 'chip', 'Crear cuenta'), bR = el('button', 'chip', 'Tengo un código');
    for (const b of [bE, bC, bR]) { b.type = 'button'; b.setAttribute('role', 'tab'); }
    pest.append(bE, bC, bR); p.append(pest);
    const f = el('form', 'formulario'); f.noValidate = true;
    const codigoCampo = campo('cu-codigo', 'Código del juego (6 letras y números)', 'text', { maxLength: 6, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false });
    const nombre = campo('cu-usuario', 'Nombre de Minecraft', 'text', { autocomplete: 'username', maxLength: 16, autocapitalize: 'off', spellcheck: false, value: AX.leer('jugador', '') });
    const clave = campo('cu-clave', 'Contraseña', 'password', { autocomplete: 'current-password', maxLength: 64 });
    const clave2 = campo('cu-clave2', 'Repite la contraseña', 'password', { autocomplete: 'new-password', maxLength: 64 });
    const boton = el('button', 'btn-madera'); boton.type = 'submit';
    const msg = el('div'); const nota = el('p', 'nota'), control = el('div', 'control-humano'), legal = el('p', 'nota'); control.hidden = true;
    { const a = el('button', 'enlace', 'Privacidad y contacto'); a.type = 'button'; a.addEventListener('click', () => Legal.abrir()); legal.append('Al crear tu cuenta aceptas las reglas del servidor. Si eres menor de edad, pide permiso a tu mamá, papá o tutor. ', a); }
    f.append(codigoCampo, nombre, clave, clave2, control, boton, msg, nota, legal); p.append(f); cont.append(p);
    function modoActual() {
      const nueva = modo === 'crear', rec = modo === 'recuperar';
      bE.setAttribute('aria-pressed', String(modo === 'entrar')); bC.setAttribute('aria-pressed', String(nueva)); bR.setAttribute('aria-pressed', String(rec));
      codigoCampo.hidden = !rec; nombre.hidden = rec; clave2.hidden = modo === 'entrar';
      $('cu-clave').autocomplete = modo === 'entrar' ? 'current-password' : 'new-password';
      clave.firstChild.textContent = rec ? 'Contraseña nueva' : 'Contraseña';
      boton.textContent = rec ? 'Reclamar mi nombre' : (nueva ? 'Crear cuenta' : 'Entrar');
      nota.textContent = rec ? 'En el juego escribe /app y copia el código. Sirve para reclamar tu nombre si otra persona lo registró primero, o para recuperar una contraseña olvidada. Vale 10 minutos.'
        : (nueva ? 'Elige una contraseña que no uses en otros sitios (mínimo 6 caracteres). Después podrás verificar tu nombre conectando el celular del juego. Si alguien registró tu nombre, usa "Tengo un código".' : '');
      msg.replaceChildren(); legal.hidden = !nueva; control.hidden = !nueva; if (nueva) prepararControl(control);
    }
    bE.addEventListener('click', () => { modo = 'entrar'; modoActual(); }); bC.addEventListener('click', () => { modo = 'crear'; modoActual(); }); bR.addEventListener('click', () => { modo = 'recuperar'; modoActual(); });
    modoActual();
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); msg.replaceChildren();
      const u = $('cu-usuario').value.trim(), k = $('cu-clave').value;
      if (modo !== 'recuperar' && !NOMBRE_OK.test(u)) { msg.append(mensajeForm('Escribe tu nombre de Minecraft: de 3 a 16 letras, números o guion bajo.', true)); return; }
      if (k.length < 6) { msg.append(mensajeForm('La contraseña debe tener al menos 6 caracteres.', true)); return; }
      if (modo !== 'entrar' && k !== $('cu-clave2').value) { msg.append(mensajeForm('Las contraseñas no coinciden.', true)); return; }
      const cod = $('cu-codigo').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (modo === 'recuperar' && cod.length !== 6) { msg.append(mensajeForm('El código del juego tiene 6 letras y números.', true)); return; }
      if (modo === 'crear' && turno.sitio && !turno.prueba) { msg.append(mensajeForm(turno.fallo || 'Espera a que termine la comprobación de arriba.', true)); return; }
      boton.disabled = true; boton.textContent = 'Un momento…';
      try {
        const d = modo === 'recuperar' ? await api('/cuenta/recuperar', { codigo: cod, clave: k }, false) : await api(modo === 'crear' ? '/cuenta/crear' : '/cuenta/entrar', { usuario: u, clave: k, ...(modo === 'crear' ? { control: turno.prueba } : {}) }, false);
        guardarSesion(d); AX.toast(modo === 'recuperar' ? `Listo. Tu nombre ${d.usuario} es tuyo` : (modo === 'crear' ? `Cuenta creada. Hola, ${d.usuario}` : `Hola, ${d.usuario}`)); AX.vibrar(12); pintarCuenta();
      } catch (er) { boton.disabled = false; if (modo === 'crear') otraPrueba(); modoActual(); msg.append(mensajeForm(er.message, true)); }
    });
  }

  // ---------- Contactos ----------
  async function cargarContactos() {
    if (!sesion) { pintarContactos(); pintarMensajes(); return; }
    try { datos = await api('/contactos'); } catch (e) { if (!datos) { for (const id of ['contactos-contenido', 'mensajes-contenido']) { const c = $(id); c.replaceChildren(el('p', 'vacio', e.message)); } return; } }
    pintarContactos(); pintarMensajes();
    sincronizarFotos();
  }
  // Fotos de perfil: solo se descargan las que cambiaron y se guardan en este celular.
  let sincFotos = false;
  async function sincronizarFotos() {
    if (!sesion || sincFotos) return;
    sincFotos = true;
    try {
      const cache = AX.leer('fotos', {}) || {}, nombres = [sesion.usuario, ...(datos ? datos.amigos.map((a) => a.usuario) : [])], conocidas = {};
      for (const n of nombres) { const f = cache[n.toLowerCase()]; if (f) conocidas[n.toLowerCase()] = f.t; }
      const r = await api('/foto/ver', { usuarios: nombres, conocidas });
      let cambio = false;
      for (const [k, f] of Object.entries(r.fotos || {})) { cache[k] = f; cambio = true; }
      for (const k of r.quitadas || []) { delete cache[k]; cambio = true; }
      const cosNuevo = JSON.stringify(r.cosmeticos || {}); if (cosNuevo !== JSON.stringify(AX.leer('cos', {}) || {})) { AX.guardar('cos', r.cosmeticos || {}); cambio = true; }
      if (cambio) { AX.guardar('fotos', cache); pintarContactos(); pintarMensajes(); window.dispatchEvent(new Event('fotos-cambio')); }
    } catch (e) { /* sin conexión: se intenta la próxima vez */ }
    sincFotos = false;
  }
  async function hojaAgregar() {
    if (!datos) { try { datos = await api('/contactos'); } catch (e) { AX.toast(e.message); return; } }
    const busca = el('div'); busca.append(el('p', 'panel-sub', 'Escribe al menos 2 letras del nombre de Minecraft de tu amigo.'));
    const f = el('form', 'campo-fila'); f.noValidate = true;
    const q = el('input', 'campo'); q.type = 'search'; q.placeholder = 'Nombre del jugador'; q.maxLength = 16; q.autocomplete = 'off'; q.autocapitalize = 'off'; q.setAttribute('aria-label', 'Buscar jugador');
    const b = el('button', 'btn-vidrio chico', 'Buscar'); b.type = 'submit'; f.append(q, b);
    const res = el('div', 'resultados'); busca.append(f, res);
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); res.replaceChildren();
      const texto = q.value.trim().replace(/[^A-Za-z0-9_]/g, '');
      if (texto.length < 2) { res.append(mensajeForm('Escribe al menos 2 letras.', true)); return; }
      try {
        const d = await api('/usuarios/buscar', { q: texto }); extraVerificados = d.verificados || [];
        if (!d.usuarios.length) { res.append(el('p', 'vacio', 'No hay jugadores con esa cuenta. Pídele que cree la suya en la app.')); return; }
        for (const u of d.usuarios) {
          const ya = datos.amigos.some((x) => x.usuario === u) || datos.salientes.includes(u) || datos.entrantes.includes(u);
          const fila = filaPersona(u, { alPerfil: () => h.cerrar() }); const ac = el('button', 'btn-vidrio chico', ya ? 'Ya está' : 'Agregar'); ac.type = 'button'; ac.disabled = ya;
          ac.addEventListener('click', async () => {
            ac.disabled = true;
            try { const r = await api('/contactos/solicitar', { usuario: u }); AX.toast(r.estado === 'amigos' ? `${u} ya es tu contacto` : `Solicitud enviada a ${u}`); AX.vibrar(10); await cargarContactos(); }
            catch (er) { AX.toast(er.message); ac.disabled = false; }
          });
          fila.append(ac); res.append(fila);
        }
      } catch (er) { res.append(mensajeForm(er.message, true)); }
    });
    const h = AX.hoja('Agregar contacto', [busca]); setTimeout(() => q.focus(), 60);
  }
  function pintarContactos() {
    const cont = $('contactos-contenido'); if (Nav.actual() !== 'contactos' && cont.childElementCount && !datos) return;
    cont.replaceChildren();
    if (!sesion) { cont.append(avisoSesion('Necesitas una cuenta para agregar contactos y chatear.')); return; }
    if (!datos) { cont.append(el('p', 'vacio', 'Cargando…')); return; }

    const arriba = el('div', 'par-botones'); const bA = el('button', 'btn-madera chico', 'Agregar contacto'), bG = el('button', 'btn-vidrio chico', 'Crear grupo'); bA.type = bG.type = 'button'; bA.prepend(icono('personamas', 18)); bG.prepend(icono('grupo', 18));
    bA.addEventListener('click', hojaAgregar); bG.addEventListener('click', () => nuevoGrupo()); arriba.append(bA, bG); cont.append(arriba);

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
    if (!datos.amigos.length) pc.append(el('p', 'vacio', 'Aún no tienes contactos. Toca «Agregar contacto» y envíale una solicitud a un amigo.'));
    for (const a of datos.amigos) {
      const fila = el('div', 'persona-bloque');
      const principal = filaPersona(a.usuario, { sub: a.enJuego ? 'Jugando en el servidor' : a.enLinea ? 'En la app ahora' : 'Fuera de la app', enLinea: a.enLinea || a.enJuego, badge: a.noLeidos, accion: () => abrirChat(a.usuario) });
      const mas = el('button', 'icono-btn mas', ''); mas.type = 'button'; mas.setAttribute('aria-label', 'Más opciones de ' + a.usuario); mas.append(icono('mas', 20));
      const menu = el('div', 'persona-menu'); menu.hidden = true;
      const verP = el('button', 'btn-vidrio chico', 'Ver perfil'); verP.type = 'button'; verP.addEventListener('click', () => { if (window.Comunidad) Comunidad.verPerfil(a.usuario); });
      const quitar = el('button', 'btn-vidrio chico', 'Quitar contacto'), bloq = el('button', 'btn-vidrio chico peligro', 'Bloquear');
      quitar.type = bloq.type = 'button';
      quitar.addEventListener('click', async () => { if (!confirm(`¿Quitar a ${a.usuario} de tus contactos?`)) return; try { await api('/contactos/quitar', { usuario: a.usuario }); await cargarContactos(); } catch (er) { AX.toast(er.message); } });
      bloq.addEventListener('click', async () => { if (!confirm(`¿Bloquear a ${a.usuario}? Dejarán de ser contactos y no podrá escribirte.`)) return; try { await api('/contactos/bloquear', { usuario: a.usuario }); AX.toast(`${a.usuario} bloqueado`); await cargarContactos(); } catch (er) { AX.toast(er.message); } });
      menu.append(verP, quitar, bloq);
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

  // ---------- Lista de mensajes: personas y grupos juntos, lo más reciente primero ----------
  let filtroMsj = 'todos';
  function pintarMensajes() {
    const cont = $('mensajes-contenido'); cont.replaceChildren();
    if (!sesion) { cont.append(avisoSesion('Inicia sesión para chatear con tus contactos y crear grupos.')); return; }
    if (!datos) { cont.append(el('p', 'vacio', 'Cargando…')); return; }
    const grupos = datos.grupos || [];
    if (!datos.amigos.length && !grupos.length) {
      const p = panel('Todavía no hay chats', 'Agrega a tus amigos como contactos y aquí aparecerán sus conversaciones. También podrás crear grupos con ellos.');
      const b = el('button', 'btn-madera', 'Agregar contacto'); b.type = 'button'; b.addEventListener('click', hojaAgregar); p.append(b); cont.append(p); return;
    }
    const filt = el('div', 'filtros'); for (const [id, n] of [['todos', 'Todos'], ['sinleer', 'Sin leer'], ['grupos', 'Grupos']]) { const b = el('button', 'chip', n); b.type = 'button'; b.setAttribute('aria-pressed', String(id === filtroMsj)); b.addEventListener('click', () => { filtroMsj = id; AX.vibrar(5); pintarMensajes(); }); filt.append(b); }
    cont.append(filt);
    const todo = [...datos.amigos.map((a) => ({ a, t: a.ultimo ? a.ultimo.t : 0, n: a.noLeidos })), ...grupos.map((g) => ({ g, t: g.t, n: g.noLeidos }))].filter((x) => filtroMsj === 'todos' || (filtroMsj === 'grupos' ? x.g : x.n)).sort((x, y) => y.t - x.t);
    const lista = el('div', 'lista-chats');
    for (const x of todo) {
      const u = x.a || x.g, m = u.ultimo; let f;
      if (x.g) {
        f = el('button', 'persona'); f.type = 'button'; f.addEventListener('click', () => abrirGrupo(x.g)); const tx = el('span', 'persona-tx'), nom = el('strong', '', x.g.nombre); if (x.g.clan) nom.append(el('span', 'pill-mini', 'Clan')); if (x.g.mudo) nom.append(icono('silencio', 14));
        tx.append(nom, el('small', '', m ? (m.sistema ? m.texto : `${m.mio ? 'Tú' : m.de}: ${resumenMsj(m.texto)}`) : `${x.g.miembros} personas`)); f.append(AX.emblema(x.g.nombre, x.g.color), tx); if (x.n) f.append(el('span', 'insignia fila-ins', x.n > 99 ? '99+' : String(x.n)));
      } else f = filaPersona(u.usuario, { sub: m ? (m.mio ? 'Tú: ' : '') + resumenMsj(m.texto) : 'Toca para saludar', badge: x.n, enLinea: u.enLinea || u.enJuego, accion: () => abrirChat(u.usuario) });
      f.classList.add('chat-fila'); if (x.n) f.classList.add('sin-leer'); if (m) f.append(el('time', 'chat-hora', hora(m.t))); lista.append(f);
    }
    if (!todo.length) lista.append(el('p', 'vacio', filtroMsj === 'grupos' ? 'Todavía no estás en ningún grupo.' : 'No tienes mensajes sin leer.'));
    cont.append(lista);
    const b = el('button', 'btn-vidrio'); b.type = 'button'; b.append(icono('grupo', 20), el('span', '', 'Crear un grupo')); b.classList.add('con-ico', 'sep'); b.addEventListener('click', () => nuevoGrupo()); cont.append(b);
  }
  const resumenMsj = (t) => t.replace(/^📌 Publicación de (\S+): «([\s\S]*)» #p\d+$/, '📌 $1: $2');

  // ---------- Grupos ----------
  const COLORES_G = ['#ffb347', '#4be08a', '#46d6e0', '#9d7dff', '#ff6b5e', '#ff9ad5', '#58bdff'];
  const bot = (t, c, f, ic) => { const b = el('button', c); b.type = 'button'; if (ic) b.append(icono(ic, 20)); b.append(el('span', '', t)); if (ic) b.classList.add('con-ico'); if (f) b.addEventListener('click', f); return b; };
  function paleta(valor) { const c = el('div', 'paleta'); c.setAttribute('role', 'radiogroup'); c.setAttribute('aria-label', 'Color'); c.valor = COLORES_G.includes(valor) ? valor : COLORES_G[0]; for (const [i, x] of COLORES_G.entries()) { const b = el('button'); b.type = 'button'; b.style.setProperty('--c', x); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', 'Color ' + (i + 1)); b.setAttribute('aria-checked', String(x === c.valor)); b.addEventListener('click', () => { c.valor = x; for (const k of c.children) k.setAttribute('aria-checked', String(k === b)); AX.vibrar(5); c.dispatchEvent(new Event('change')); }); c.append(b); } return c; }
  // Lista de contactos para marcar varios.
  function elegirContactos(quienes, alCambiar) {
    const caja = el('div'), q = el('input', 'campo'), l = el('div', 'marcar'), sel = new Set(); q.type = 'search'; q.placeholder = 'Buscar contacto'; q.setAttribute('aria-label', 'Buscar contacto'); if (quienes.length > 6) caja.append(q);
    const pinta = () => { l.replaceChildren(); for (const u of quienes.filter((x) => x.toLowerCase().includes(q.value.trim().toLowerCase()))) { const b = el('button', 'persona'); b.type = 'button'; b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', String(sel.has(u))); const c = el('span', 'casilla'); c.append(icono('check', 16)); b.append(AX.avatar(u), el('span', 'persona-tx', u), c); b.addEventListener('click', () => { if (sel.has(u)) sel.delete(u); else sel.add(u); b.setAttribute('aria-checked', String(sel.has(u))); AX.vibrar(5); alCambiar(sel); }); l.append(b); } };
    q.addEventListener('input', pinta); pinta(); caja.append(l); return caja;
  }
  async function asegurarDatos() { if (!datos) datos = await api('/contactos'); return datos; }
  async function nuevoGrupo(previos) {
    if (!sesion) { Nav.ir('cuenta'); return; } try { await asegurarDatos(); } catch (e) { AX.toast(e.message); return; }
    if (!datos.amigos.length) { AX.toast('Primero agrega contactos para poder crear un grupo.'); hojaAgregar(); return; }
    const n = el('input', 'campo'), cab = el('div', 'grupo-cab'), col = paleta(), msg = el('div'); let sel = new Set(previos || []); n.type = 'text'; n.maxLength = 30; n.placeholder = 'Nombre del grupo'; n.setAttribute('aria-label', 'Nombre del grupo');
    const pintaE = () => { const e = AX.emblema(n.value || 'Grupo', col.valor); if (cab.firstChild) cab.firstChild.replaceWith(e); else cab.append(e); }; pintaE(); cab.append(n); n.addEventListener('input', pintaE); col.addEventListener('change', pintaE);
    const crear = bot('Crear grupo', 'btn-madera', async () => {
      crear.disabled = true; msg.replaceChildren();
      try { const r = await api('/grupos/crear', { nombre: n.value, color: col.valor, usuarios: [...sel] }); h.cerrar(); AX.vibrar(16); datos = null; abrirGrupo(r.grupo); } catch (e) { msg.append(mensajeForm(e.message, true)); crear.disabled = false; }
    }); const ver = (s) => { sel = s; crear.lastChild.textContent = s.size ? `Crear grupo con ${s.size} ${s.size === 1 ? 'contacto' : 'contactos'}` : 'Elige a quién agregar'; crear.disabled = !s.size; };
    const h = AX.hoja('Nuevo grupo', [cab, col, elegirContactos(datos.amigos.map((a) => a.usuario), ver), msg, crear]); ver(sel);
  }
  async function nuevoChat() {
    if (!sesion) { Nav.ir('cuenta'); return; } try { await asegurarDatos(); } catch (e) { AX.toast(e.message); return; }
    const l = el('div'); for (const a of datos.amigos) l.append(filaPersona(a.usuario, { sub: a.enJuego ? 'Jugando en el servidor' : a.enLinea ? 'En la app ahora' : '', enLinea: a.enLinea || a.enJuego, accion: () => { h.cerrar(); abrirChat(a.usuario); }, alPerfil: () => h.cerrar() }));
    const h = AX.hoja('Nuevo chat', [bot('Crear un grupo', 'op-hoja', () => { h.cerrar(); nuevoGrupo(); }, 'grupo'), bot('Agregar un contacto', 'op-hoja', () => { h.cerrar(); hojaAgregar(); }, 'personamas'), l]);
  }
  // Manda un texto o un enlace a la persona o grupo que se elija.
  async function compartir(texto) {
    if (!sesion) { Nav.ir('cuenta'); return; } try { await asegurarDatos(); } catch (e) { AX.toast(e.message); return; }
    const l = el('div'), listo = (n) => { h.cerrar(); AX.toast('Enviado a ' + n); AX.vibrar(12); datos = null; };
    for (const g of datos.grupos || []) { const b = el('button', 'persona'); b.type = 'button'; b.append(AX.emblema(g.nombre, g.color), el('span', 'persona-tx', g.nombre), icono('enviar', 18)); b.addEventListener('click', async () => { b.disabled = true; try { await api('/grupos/enviar', { id: g.id, texto }); listo(g.nombre); } catch (e) { AX.toast(e.message); b.disabled = false; } }); l.append(b); }
    for (const a of datos.amigos) { const b = el('button', 'persona'); b.type = 'button'; b.append(AX.avatar(a.usuario), el('span', 'persona-tx', a.usuario), icono('enviar', 18)); b.addEventListener('click', async () => { b.disabled = true; try { await api('/mensajes/enviar', { para: a.usuario, texto }); listo(a.usuario); } catch (e) { AX.toast(e.message); b.disabled = false; } }); l.append(b); }
    if (!l.firstChild) l.append(el('p', 'vacio', 'Agrega contactos para poder compartir.')); const h = AX.hoja('Enviar a', [l]);
  }
  async function infoGrupo() {
    const c = chat; if (!c || !c.grupo) return; let d; try { d = await api('/grupos/ver', { id: c.grupo }); } catch (e) { AX.toast(e.message); return; }
    const cuerpo = el('div'), h = AX.hoja('', [cuerpo]);
    const hacer = async (ruta, extra, ok) => { try { const r = await api(ruta, { id: c.grupo, ...extra }); if (r.grupo) { d = r; pinta(); } if (ok) AX.toast(ok); leerChat(false); return true; } catch (e) { AX.toast(e.message); return false; } };
    function pinta() {
      const g = d.grupo, admin = g.rol === 'admin', yo = sesion.usuario.toLowerCase(); cuerpo.replaceChildren(); if (chat === c) { c.nombre = g.nombre; Nav.titulo(g.nombre); }
      const cab = el('div', 'grupo-info'); cab.append(AX.emblema(g.nombre, g.color), el('h3', '', g.nombre), el('p', 'panel-sub', g.clan ? `Chat de tu clan, ${g.miembros.length} personas` : `${g.miembros.length} de ${g.max} personas`)); cuerpo.append(cab);
      const fila = el('div', 'par-botones'); if (!g.clan) fila.append(bot('Agregar', 'btn-madera chico', agregar, 'personamas')); if (admin && !g.clan) fila.append(bot('Editar', 'btn-vidrio chico', editar, 'lapiz'));
      fila.append(bot(g.mudo ? 'Activar avisos' : 'Silenciar', 'btn-vidrio chico', async () => { if (await hacer('/grupos/mudo', { si: !g.mudo }, g.mudo ? 'Volverás a recibir avisos' : 'Grupo silenciado')) { g.mudo = !g.mudo; pinta(); refrescar(true); } }, g.mudo ? 'sonido' : 'silencio')); if (g.clan) fila.append(bot('Ver el clan', 'btn-madera chico', () => { h.cerrar(); Comunidad.irTab('clan'); Nav.ir('comunidad'); }, 'bandera')); cuerpo.append(fila);
      extraVerificados = d.verificados || [];
      for (const m of g.miembros) {
        const f = filaPersona(m.usuario, { sub: m.rol === 'admin' ? (g.clan ? 'Líder' : 'Administrador') : m.usuario.toLowerCase() === yo ? 'Tú' : '', accion: () => {
          if (m.usuario.toLowerCase() === yo || !admin || g.clan) { h.cerrar(); Comunidad.verPerfil(m.usuario); return; }
          const o = AX.hoja(m.usuario, [bot('Ver perfil', 'op-hoja', () => { o.cerrar(); h.cerrar(); Comunidad.verPerfil(m.usuario); }, 'cuenta'), bot(m.rol === 'admin' ? 'Quitar como administrador' : 'Hacer administrador', 'op-hoja', () => { o.cerrar(); hacer('/grupos/admin', { usuario: m.usuario, si: m.rol !== 'admin' }); }, 'staff'), bot('Sacar del grupo', 'op-hoja peligro', () => { o.cerrar(); if (confirm(`¿Sacar a ${m.usuario} del grupo?`)) hacer('/grupos/quitar', { usuario: m.usuario }); }, 'salir')]);
        }, alPerfil: () => h.cerrar() }); cuerpo.append(f);
      }
      if (!g.clan) cuerpo.append(bot('Salir del grupo', 'btn-vidrio sep peligro', async () => { if (!confirm(`¿Salir de «${g.nombre}»? Dejarás de ver sus mensajes.`)) return; if (await hacer('/grupos/salir', {}, 'Saliste del grupo')) { h.cerrar(); chat = null; datos = null; Nav.ir('mensajes'); } }, 'salir'));
    }
    function agregar() {
      const ya = new Set(d.grupo.miembros.map((m) => m.usuario.toLowerCase())), libres = (datos ? datos.amigos : []).map((a) => a.usuario).filter((u) => !ya.has(u.toLowerCase())); if (!libres.length) { AX.toast('Todos tus contactos ya están en el grupo.'); return; } let sel = new Set();
      const ok = bot('Agregar', 'btn-madera', async () => { ok.disabled = true; if (await hacer('/grupos/agregar', { usuarios: [...sel] })) o.cerrar(); ok.disabled = false; }); ok.disabled = true; const o = AX.hoja('Agregar al grupo', [elegirContactos(libres, (s) => { sel = s; ok.disabled = !s.size; }), ok]);
    }
    function editar() {
      const n = el('input', 'campo'), col = paleta(d.grupo.color); n.type = 'text'; n.maxLength = 30; n.value = d.grupo.nombre; n.setAttribute('aria-label', 'Nombre del grupo'); const o = AX.hoja('Editar grupo', [n, col, bot('Guardar', 'btn-madera', async () => { if (await hacer('/grupos/editar', { nombre: n.value, color: col.valor }, 'Grupo actualizado')) { o.cerrar(); datos = null; } })]);
    }
    if (!datos) asegurarDatos().catch(() => undefined); pinta();
  }

  // ---------- Chat ----------
  function dia(t) {
    const d = new Date(t), h = new Date(), ayer = new Date(h.getTime() - 86400000);
    if (d.toDateString() === h.toDateString()) return 'Hoy';
    if (d.toDateString() === ayer.toDateString()) return 'Ayer';
    return d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  }
  let ultimoDia = '';
  let ultimoDe = '';
  function burbuja(m, pendiente) {
    const lista = $('chat-lista');
    const d = dia(m.t); if (d !== ultimoDia) { lista.append(el('p', 'chat-dia', d)); ultimoDia = d; ultimoDe = ''; }
    if (m.tipo === 'sistema') { const n = el('p', 'chat-nota', m.texto); lista.append(n); ultimoDe = ''; return n; }
    const mio = m.de.toLowerCase() === sesion.usuario.toLowerCase(), sigue = ultimoDe === m.de.toLowerCase(); ultimoDe = m.de.toLowerCase(); if (chat && chat.grupo) m.grupo = chat.grupo;
    const b = el('div', 'burbuja ' + (mio ? 'mio' : 'suyo') + (pendiente ? ' pendiente' : '') + (sigue ? ' sigue' : ''));
    const col = window.Extras ? Extras.colorChat(m.de) : ''; if (col) { b.style.background = col; b.style.color = '#fff'; }
    if (m.grupo && !mio && !sigue) { const a = el('button', 'burbuja-de', m.de); a.type = 'button'; a.style.color = `hsl(${AX.hash(m.de) % 360} 85% 78%)`; a.addEventListener('click', () => Comunidad.verPerfil(m.de)); b.append(a); }
    b.append(window.Extras ? Extras.contenidoMensaje(m) : el('p', '', m.texto), el('time', '', new Date(m.t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })));
    b.addEventListener('contextmenu', (e) => { e.preventDefault(); AX.vibrar(12); opcionesMensaje(m, mio); });
    if (m.grupo && !mio) { const f = el('div', 'fila-grupo' + (sigue ? ' sigue' : '')); f.append(sigue ? el('span', 'hueco-av') : AX.avatar(m.de), b); lista.append(f); } else lista.append(b);
    return b;
  }
  function opcionesMensaje(m, mio) {
    const ops = [bot('Copiar', 'op-hoja', async () => { h.cerrar(); try { await navigator.clipboard.writeText(m.texto); AX.toast('Copiado'); } catch (e) { AX.toast('No se pudo copiar'); } }, 'copiar'), bot('Reenviar', 'op-hoja', () => { h.cerrar(); compartir(m.texto); }, 'enviar')];
    if (m.texto === '📷 Foto') ops.length = 0;
    if (m.grupo && !mio && m.id) ops.push(bot('Reportar al equipo', 'op-hoja peligro', async () => { h.cerrar(); if (!confirm('El equipo de AntraxCraft verá este mensaje y quién lo escribió. ¿Reportar?')) return; try { await api('/grupos/reportar', { id: m.grupo, mensaje: m.id }); AX.toast('Gracias. El equipo lo revisará.'); } catch (e) { AX.toast(e.message); } }, 'aviso'));
    if (!ops.length) return; const h = AX.hoja('Mensaje', ops);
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
  function abrirGrupo(g) {
    if (!sesion) { Nav.ir('cuenta'); return; } if (typeof g === 'number') g = (datos && (datos.grupos || []).find((x) => x.id === g)) || { id: g, nombre: 'Grupo' };
    chat = { usuario: '', grupo: g.id, nombre: g.nombre, ultimo: 0, ids: new Set(), timer: 0, enviando: false }; Nav.tituloChat = g.nombre; if (Nav.actual() === 'chat') { Nav.titulo(g.nombre); iniciarChat(); } else Nav.ir('chat');
  }
  function iniciarChat() {
    if (!chat || !sesion) { Nav.ir('mensajes'); return; }
    $('chat-lista').replaceChildren(); ultimoDia = ''; ultimoDe = '';
    $('chat-texto').value = ''; ajustarCaja();
    leerChat(true);
    clearInterval(chat.timer); chat.timer = setInterval(() => leerChat(false), 3500);
  }
  function detenerChat() { if (chat) { clearInterval(chat.timer); chat.timer = 0; } }
  async function leerChat(primera) {
    if (!chat || !sesion || chat.enviando || (document.hidden && !primera)) return;
    const c = chat;
    try {
      const d = c.grupo ? await api('/grupos/leer', { id: c.grupo, desde: c.ultimo }) : await api('/mensajes/leer', { con: c.usuario, desde: c.ultimo });
      if (c.grupo && chat === c && d.nombre && d.nombre !== c.nombre) { c.nombre = d.nombre; if (Nav.actual() === 'chat') Nav.titulo(d.nombre); }
      if (chat !== c) return;
      const nuevos = d.mensajes.filter((m) => !c.ids.has(m.id));
      if (primera && !nuevos.length) $('chat-lista').append(el('p', 'vacio centro', c.grupo ? 'Sé la primera persona en escribir.' : `Este es el inicio de tu chat con ${c.usuario}.`));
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
      const r = c.grupo ? await api('/grupos/enviar', { id: c.grupo, texto }) : await api('/mensajes/enviar', { para: c.usuario, texto });
      c.ids.add(r.id); c.ultimo = Math.max(c.ultimo, r.id); b.classList.remove('pendiente'); AX.vibrar(6);
    } catch (e) {
      b.classList.remove('pendiente'); b.classList.add('fallo'); b.append(el('small', 'fallo-txt', 'No se envió. ' + e.message));
      t.value = texto; ajustarCaja(); AX.toast(e.message);
    }
    c.enviando = false; $('chat-enviar').disabled = false; t.focus();
  }

  // ---------- Progreso para el celular del juego ----------
  let ultimoProgreso = '', tProg = 0;
  function sincronizarProgreso(espera = 5000) {
    if (!sesion || !window.Trofeos) return;
    clearTimeout(tProg);
    tProg = setTimeout(async () => {
      if (!sesion) return;
      const st = Trofeos.estadisticas(); for (const k of ['racha_mejor', 'fotos', 'votos_recibidos', 'votos_dados', 'encuestas', 'sorteos', 'perfil_ok']) delete st[k]; if (AX.leer('abiertaComoApp', false)) st.instalada = 1; const j = JSON.stringify(st);
      if (j === ultimoProgreso) return;
      try { const r = await api('/cuenta/progreso', { stats: st, epoca: AX.EPOCA }); if (!r.pendiente) ultimoProgreso = j; if (window.Buzon) Buzon.recargar(); } catch (e) { /* se reintenta en el próximo cambio */ }
    }, espera);
  }
  window.addEventListener('trofeos-cambio', () => sincronizarProgreso());

  // ---------- Integración con la navegación ----------

  // ---------- Notificaciones push ----------
  const TIPOS_PUSH = [['mensaje', 'Mensajes y grupos'], ['contacto', 'Solicitudes de contacto'], ['noticia', 'Noticias del servidor'], ['trofeo', 'Trofeos cumplidos'], ['comunidad', 'Comunidad, clan y sorteos'], ['conexion', 'Cuando un contacto entra al servidor']];
  const pushSoportado = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const esIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const enModoApp = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const aBytes = (b64) => { const r = b64.replace(/-/g, '+').replace(/_/g, '/'); const t = atob(r + '='.repeat((4 - r.length % 4) % 4)); return Uint8Array.from(t, (c) => c.charCodeAt(0)); };
  async function suscripcionActual() {
    if (!pushSoportado()) return null;
    try {
      const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 2500))]);   // sin service worker no se espera para siempre
      return reg ? await reg.pushManager.getSubscription() : null;
    } catch (e) { return null; }
  }
  async function activarPush(tipos) {
    const permiso = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (permiso !== 'granted') throw new Error(permiso === 'denied' ? 'Tu navegador bloqueó las notificaciones. Abajo te decimos cómo permitirlas.' : 'No elegiste «Permitir». Vuelve a intentarlo cuando quieras.');
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 8000))]); if (!reg) throw new Error('La app todavía se está preparando. Ciérrala, ábrela otra vez e inténtalo de nuevo.');
    const { clave } = await api('/push/clave', {}, false);
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      try { sub = await Promise.race([reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(clave) }), new Promise((_, no) => setTimeout(() => no(new Error('tarda')), 20000))]); }
      catch (e) { console.warn('push', e && e.name, e && e.message); throw new Error(`${navegador().nombre} no pudo registrar este celular para recibir avisos. Actualízalo e inténtalo otra vez. Si sigue igual, instala la app desde Chrome: tu cuenta y tus mensajes son los mismos.`); }
    }
    await api('/push/suscribir', { sub: sub.toJSON(), tipos });
  }
  function navegador() {
    const u = navigator.userAgent;
    if (/OPR\/|Opera/i.test(u)) return { id: 'opera', nombre: 'Opera' }; if (/SamsungBrowser/i.test(u)) return { id: 'samsung', nombre: 'Samsung Internet' };
    if (/EdgA?\//i.test(u)) return { id: 'edge', nombre: 'Edge' }; if (/Firefox|FxiOS/i.test(u)) return { id: 'firefox', nombre: 'Firefox' };
    return esIos ? { id: 'ios', nombre: 'Tu iPhone' } : { id: 'chrome', nombre: /Chrome/i.test(u) ? 'Chrome' : 'Tu navegador' };
  }
  // Qué tocar en cada navegador para quitar el bloqueo.
  function pasosPermiso() {
    const n = navegador(), sitio = location.host, dir = location.origin + location.pathname;
    if (n.id === 'ios') return ['Abre Ajustes de tu iPhone y entra a Notificaciones.', 'Busca AntraxCraft y enciende «Permitir notificaciones».', 'Vuelve a la app.'];
    const abrir = `Abre ${n.nombre} (no el ícono de AntraxCraft) y entra a ${dir}`;
    const medio = { opera: ['Toca el escudo verde que está junto a la dirección y luego «Configuración del sitio».', 'Baja hasta «Permisos», toca «Notificaciones» y elige «Permitir». No toques «Borrar los datos».'],
      firefox: ['Toca el candado junto a la dirección.', 'En «Notificaciones» elige «Permitir».'],
      samsung: ['Abre el menú ≡ y entra a Ajustes > Sitios y descargas > Notificaciones.', `Enciende ${sitio}.`] }[n.id] || ['Toca el ícono que está a la izquierda de la dirección y luego «Permisos».', 'Enciende «Notificaciones».'];
    return [abrir, ...medio, 'Cierra AntraxCraft por completo y ábrelo otra vez.', `Si sigue bloqueado: en los ajustes de Android entra a Aplicaciones > ${n.nombre} > Notificaciones y enciéndelas.`];
  }
  async function desactivarPush(silencioso) {
    if (!pushSoportado() || Notification.permission !== 'granted') return;   // nunca activó avisos: nada que dar de baja
    const sub = await suscripcionActual(); if (!sub) return;
    try { if (sesion) await api('/push/baja', { endpoint: sub.endpoint }); } catch (e) { if (!silencioso) throw e; }
    try { await sub.unsubscribe(); } catch (e) { /* ya estaba */ }
  }
  let avisoPush = '';   // el último error se queda a la vista en vez de desaparecer
  async function pintarNotificaciones() {
    const cont = $('notif-contenido'); if (!cont) return;
    const nota = (t) => el('p', 'nota', t);
    if (!pushSoportado()) { cont.replaceChildren(nota(esIos && !enModoApp() ? 'En iPhone las notificaciones solo funcionan con la app instalada: agrégala a tu pantalla de inicio (Compartir → Agregar a pantalla de inicio) y ábrela desde el ícono. Requiere iOS 16.4 o más nuevo.' : 'Este navegador no permite notificaciones.')); return; }
    if (!sesion) { const b = el('button', 'btn-vidrio chico', 'Iniciar sesión'); b.type = 'button'; b.addEventListener('click', () => Nav.ir('cuenta')); cont.replaceChildren(nota('Necesitas una cuenta para recibir avisos de tus mensajes y contactos.'), b); return; }
    if (Notification.permission === 'denied') {
      const ol = el('ol', 'pasos-permiso'); for (const x of pasosPermiso()) ol.append(el('li', '', x)); const b = el('button', 'btn-vidrio chico', 'Ya lo permití'); b.type = 'button'; b.addEventListener('click', () => { pintarNotificaciones(); if (Notification.permission === 'denied') AX.toast('Sigue bloqueado. Cierra la app por completo y ábrela otra vez.'); });
      cont.replaceChildren(el('p', 'form-msg mal', `${navegador().nombre} tiene bloqueadas las notificaciones de esta app.`), nota('Para permitirlas:'), ol, b); return;
    }
    const sub = await suscripcionActual();
    let tipos = null;
    if (sub) { try { tipos = (await api('/push/estado', { endpoint: sub.endpoint })).tipos; } catch (e) { /* sin conexión */ } }
    const activa = !!(sub && tipos);
    const fila = (titulo, sub2, on, alCambiar, etiqueta) => {
      const f = el('div', 'ajuste'); const t = el('span'); t.append(el('strong', '', titulo)); if (sub2) t.append(el('small', '', sub2));
      const sw = el('button', 'interruptor'); sw.type = 'button'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(on)); sw.setAttribute('aria-label', etiqueta || titulo);
      sw.addEventListener('click', async () => { sw.disabled = true; AX.vibrar(8); avisoPush = ''; try { await alCambiar(sw.getAttribute('aria-checked') !== 'true'); } catch (e) { avisoPush = e.message || 'No se pudo cambiar.'; } pintarNotificaciones(); });
      f.append(t, sw); return f;
    };
    const falta = !activa && Notification.permission === 'granted';
    const filas = [fila('Avisos en este celular', activa ? 'Activados' : falta ? 'Ya diste permiso. Enciéndelo para terminar.' : 'Apagados', activa, async (on) => { if (on) await activarPush(Object.fromEntries(TIPOS_PUSH.map(([k]) => [k, k !== 'conexion']))); else await desactivarPush(false); })];
    if (activa) for (const [k, nombre] of TIPOS_PUSH) filas.push(fila(nombre, '', k === 'conexion' ? tipos[k] === true : tipos[k] !== false, async (on) => { await api('/push/suscribir', { sub: sub.toJSON(), tipos: { ...tipos, [k]: on } }); }));
    if (activa) {
      const b = el('button', 'btn-vidrio chico', 'Enviar aviso de prueba'), m = el('div'); b.type = 'button';
      b.addEventListener('click', async () => { b.disabled = true; m.replaceChildren(); try { await api('/push/prueba', { endpoint: sub.endpoint }); m.append(mensajeForm('Enviado. Debe aparecer arriba en unos segundos. Si no llega, revisa que las notificaciones de ' + navegador().nombre + ' estén encendidas en los ajustes de Android y que no tengas activo «No molestar».')); } catch (e) { m.append(mensajeForm(e.message, true)); } b.disabled = false; });
      filas.push(b, m);
    }
    if (avisoPush) { filas.splice(1, 0, mensajeForm(avisoPush, true)); }
    cont.replaceChildren(...filas);
  }
  window.addEventListener('social-cambio', () => { if (Nav.actual() === 'ajustes') pintarNotificaciones(); });

  function alMostrar(nombre) {
    if (nombre !== 'chat') detenerChat();
    if (nombre === 'cuenta') pintarCuenta();
    else if (nombre === 'contactos') { pintarContactos(); cargarContactos(); }
    else if (nombre === 'mensajes') { pintarMensajes(); cargarContactos(); if (sesion) refrescar(true); }
    else if (nombre === 'chat') iniciarChat();
    else if (nombre === 'ajustes') pintarNotificaciones();
  }
  function iniciar() {
    $('chat-form').addEventListener('submit', (e) => { e.preventDefault(); enviar(); });
    $('chat-texto').addEventListener('input', ajustarCaja);
    $('chat-texto').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); enviar(); } });
    notificar();
    refrescar(true); sincronizarProgreso(3000);
    setInterval(() => refrescar(false), 45000);
    setInterval(() => { if (!document.hidden) sincronizarProgreso(0); }, 120000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) sincronizarProgreso(0); if (!document.hidden) { refrescar(true); if (chat && Nav.actual() === 'chat') leerChat(false); } });
  }
  window.Social = {
    iniciar, alMostrar, api,
    sesion: () => sesion, estado: () => ({ ...estado }),
    chatActivo: () => !!chat, abrirChat, abrirGrupo, nuevoGrupo, nuevoChat, hojaAgregar, compartir, paleta, datos: () => datos,
    infoChat: () => { if (chat && chat.grupo) infoGrupo(); else if (chat) Comunidad.verPerfil(chat.usuario); }, chatGrupo: () => (chat && chat.grupo) || 0,
    enviarFoto: async (img) => { const c = chat; if (!c) return; if (c.grupo) await api('/grupos/enviar_img', { id: c.grupo, img }); else await api('/mensajes/enviar_img', { para: c.usuario, img }); leerChat(false); }, refrescarYo: () => refrescar(true), sincronizarFotos: () => sincronizarFotos(), pasosPermiso, chatUsuario: () => (chat ? chat.usuario : ''), recargarChat: () => leerChat(false)
  };
})();
