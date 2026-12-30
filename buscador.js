// Buscador del celular (0.31): apps, juegos, personas, grupos, ajustes y guía desde un solo lugar; lo demás se busca en la web.
(() => {
  'use strict';
  const { el, icono } = AX, norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const APPS = [
    ['inicio', 'Servidor', 'servidor', 'jugadores en linea estado minecraft'], ['novedades', 'Novedades', 'novedades', 'noticias avisos'], ['juegos', 'Juegos', 'juegos', 'minijuegos jugar'], ['trofeos', 'Trofeos', 'trofeos', 'premios logros'], ['buzon', 'Buzón', 'buzon', 'premios canjear recoger recompensas'],
    ['recompensas', 'Recompensas', 'regalo', 'racha diaria premio'], ['mensajes', 'Mensajes', 'mensajes', 'chat grupos conversacion'], ['contactos', 'Contactos', 'contactos', 'amigos agregar solicitudes'], ['comunidad', 'Comunidad', 'comunidad', 'muro fotos galeria publicar social'],
    ['navegador', 'Navegador', 'navegador', 'web internet historial wiki'], ['ranking', 'Ranking', 'ranking', 'tabla puntos mejores'], ['misiones', 'Misiones', 'mision', 'semana liga puntos'], ['tienda', 'Tienda', 'tienda', 'marcos titulos colores comprar'], ['cartas', 'Cartas', 'cartas', 'sobres mazos album'],
    ['cuenta', 'Mi cuenta', 'cuenta', 'contraseña verificar nombre cerrar sesion codigo juego celular'], ['guia', 'Guía', 'guia', 'como entrar reglas mods launcher instalar descargar'], ['soporte', 'Soporte', 'soporte', 'ayuda error reportar equipo'], ['ajustes', 'Ajustes', 'ajustes', 'configuracion'],
    ['referidos', 'Invita amigos', 'personamas', 'invitar referidos enlace codigo qr reclutador']
  ];
  const ATAJOS = [
    ['Clan', 'bandera', 'clanes meta equipo', () => { Comunidad.irTab('clan'); Nav.ir('comunidad'); }], ['Encuestas y sorteos', 'evento', 'eventos votar participar', () => { Comunidad.irTab('eventos'); Nav.ir('comunidad'); }],
    ['Torneo de trivia', 'trofeos', 'competir diario', () => Extras.juegosEn('torneo')], ['Duelos', 'espada2', 'retar competir', () => Extras.juegosEn('duelos')], ['Crear un grupo', 'grupo', 'chat conversacion', () => Social.nuevoGrupo()], ['Agregar un contacto', 'personamas', 'amigo', () => Social.hojaAgregar()],
    ['Juegos en el inicio', 'juegos', 'acceso directo minijuegos poner', () => Personal.juegosInicio()], ['Publicar en el muro', 'lapiz', 'foto texto subir', () => { Comunidad.irTab('muro'); Nav.ir('comunidad'); setTimeout(() => Muro.publicar(false), 350); }], ['Mi perfil', 'cuenta', 'tarjeta foto', () => (Social.sesion() ? Comunidad.verPerfil(Social.sesion().usuario) : Nav.ir('cuenta'))], ['Personalizar inicio', 'tamano', 'widgets iconos orden', () => document.getElementById('btn-editar-ajustes').click()], ['Apps abiertas', 'capas', 'recientes', () => Aero.abrirFlip()]
  ];
  function irAjuste(h) { Nav.ir('ajustes'); setTimeout(() => { h.scrollIntoView({ block: 'start', behavior: AX.reducido() ? 'auto' : 'smooth' }); const p = h.closest('.panel'); if (p) { p.classList.add('resalta'); setTimeout(() => p.classList.remove('resalta'), 1600); } }, 420); }
  function abrir() {
    const i = el('input', 'campo'), res = el('div', 'bus-res'); i.type = 'search'; i.placeholder = 'Apps, personas, ajustes o la web'; i.setAttribute('aria-label', 'Buscar'); i.autocapitalize = 'off'; i.spellcheck = false; i.enterKeyHint = 'search';
    const f = el('form', 'nv-buscar'); f.append(icono('lupa', 20), i); const h = AX.hoja('Buscar', [f, res]);
    const fila = (ic, t, sub, fn, tono) => { const b = el('button', 'op-hoja'), s = el('span', 'op-tx'); b.type = 'button'; if (typeof ic === 'string') { const k = el('span', 'op-ic'); if (tono) k.style.setProperty('--tono', tono); k.append(icono(ic, 20)); b.append(k); } else b.append(ic); s.append(el('b', '', t)); if (sub) s.append(el('small', '', sub)); b.append(s); b.addEventListener('click', () => { h.cerrar(); AX.vibrar(8); fn(); }); return b; };
    const pinta = () => {
      const q = norm(i.value.trim()), out = [], va = (...t) => !q || t.some((x) => norm(x).split(/\s+/).some((p) => p.startsWith(q)) || norm(x).includes(q)); res.replaceChildren();
      if (!q) { res.append(el('p', 'bus-tit', 'Accesos rápidos')); for (const [t, ic, , fn] of ATAJOS) res.append(fila(ic, t, '', fn)); return; }
      const s = window.Social && Social.datos();
      for (const [id, n, ic, k] of APPS) if (va(n, k)) out.push([norm(n).startsWith(q) ? 0 : 3, fila(ic, n, 'App', () => Nav.ir(id), Aero.tonoDe(id))]);
      for (const j of Juegos.lista) if (va(j.nombre)) { const k = el('span', 'op-ic'); k.append(j.icono()); out.push([norm(j.nombre).startsWith(q) ? 0 : 2, fila(k, j.nombre, 'Juego', () => Juegos.abrir(j.id))]); }
      for (const [t, ic, k, fn] of ATAJOS) if (va(t, k)) out.push([norm(t).startsWith(q) ? 1 : 4, fila(ic, t, '', fn)]);
      if (s) { for (const a of s.amigos) if (va(a.usuario)) out.push([1, fila(AX.avatar(a.usuario), a.usuario, 'Contacto', () => Social.abrirChat(a.usuario))]); for (const g of s.grupos || []) if (va(g.nombre)) out.push([1, fila(AX.emblema(g.nombre, g.color), g.nombre, 'Grupo', () => Social.abrirGrupo(g))]); }
      if (q.length > 1) for (const x of document.querySelectorAll('#v-ajustes h3,#v-ajustes .ajuste strong')) if (va(x.textContent)) out.push([5, fila('ajustes', x.textContent, 'Ajustes', () => irAjuste(x))]);
      if (q.length > 2) for (const x of document.querySelectorAll('#v-guia summary')) if (va(x.textContent)) out.push([6, fila('guia', x.textContent, 'Guía', () => { Nav.ir('guia'); setTimeout(() => { x.parentNode.open = true; x.scrollIntoView({ block: 'center' }); }, 420); })]);
      out.sort((a, b) => a[0] - b[0]).slice(0, 14).forEach((x) => res.append(x[1])); const t = i.value.trim();
      res.append(fila('navegador', `Buscar «${t}» en la web`, 'Navegador', () => Navegador.abrir(t), '#3d8bff')); if (/^[A-Za-z0-9_]{2,16}$/.test(t) && window.Social && Social.sesion()) res.append(fila('contactos', `Ver el perfil de ${t}`, 'Jugador', () => Comunidad.verPerfil(t), '#16b8c9'));
    };
    i.addEventListener('input', pinta); f.addEventListener('submit', (e) => { e.preventDefault(); const b = res.querySelector('.op-hoja'); if (i.value.trim() && b) b.click(); }); pinta(); setTimeout(() => i.focus(), 80);
  }
  window.Buscador = { abrir };
})();
