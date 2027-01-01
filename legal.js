// Aviso de «no oficial», privacidad y contacto. El correo y el responsable se cambian en config.js.
(() => {
  'use strict';
  const { el } = AX, C = window.ANTRAX;
  function abrir() {
    const n = [], h = (t) => n.push(el('h4', 'subtit', t)), p = (t) => n.push(el('p', 'panel-sub', t)), l = (...x) => { const u = el('ul', 'ct-lista'); for (const t of x) u.append(el('li', '', t)); n.push(u); };
    p('AntraxCraft es un servidor y una app de la comunidad. No es un producto oficial de Minecraft. No está aprobado por Mojang o Microsoft ni asociado con ellos.');
    h('Quién es responsable'); p(`${C.responsable || 'Equipo de AntraxCraft'} administra esta app y responde por el cuidado de tus datos.`);
    h('Qué guardamos');
    l('Tu nombre de Minecraft y tu contraseña cifrada. Nadie del equipo puede verla.', 'Tu dirección de internet (IP), para frenar abusos.', 'Lo que escribes o subes: mensajes, publicaciones, fotos, clanes y mensajes a Soporte. Los mensajes se borran a los 90 días.', 'Tu progreso en los juegos, tus trofeos y tus premios.', 'En el servidor de Minecraft: tu tiempo de juego, quién te invitó y un resumen cifrado de tu conexión, para detectar invitados falsos. Ese resumen no permite saber tu dirección.', 'Si activas las notificaciones, el registro de tu celular para enviártelas.');
    h('Quién lo ve'); p('Tus mensajes no son públicos, pero no uses el chat para compartir contraseñas ni datos personales: quien administra el servicio podría acceder a ellos si hace falta resolver un abuso. Lo que publicas en el muro lo ven los demás jugadores.');
    h('Servicios que usa la app'); p('Los datos se guardan en Cloudflare, que también comprueba que no eres un robot al crear tu cuenta. La app se publica en GitHub. Al usar el navegador, lo que buscas se envía a Tavily, Wikipedia, Minecraft Wiki o Modrinth, y los videos vienen de YouTube. El historial del navegador se queda solo en tu celular.');
    h('Tus opciones'); p('Puedes borrar tus publicaciones y fotos cuando quieras. Para borrar tu cuenta y tus datos, pídelo por Soporte desde tu cuenta.');
    h('Menores de edad'); p('Pide permiso a tu mamá, papá o tutor antes de crear una cuenta. No publiques tu nombre real, tu escuela, tu dirección ni tu teléfono.');
    h('Contacto');
    if (C.correo) { const a = el('a', 'enlace', C.correo); a.href = 'mailto:' + C.correo; const q = el('p', 'panel-sub', 'Escribe a '); q.append(a); n.push(q); }
    else if (C.discord) {
      n.push(el('p', 'panel-sub', 'El contacto con el equipo es por nuestro Discord. Si tienes cuenta en la app, también puedes escribir a Soporte.'));
      const d = el('a', 'btn-vidrio chico', 'Abrir Discord'); d.href = C.discord; d.target = '_blank'; d.rel = 'noopener noreferrer'; n.push(d);
    }
    const b = el('button', 'btn-vidrio chico', 'Escribir a Soporte'); b.type = 'button'; let hoja = null; b.addEventListener('click', () => { if (hoja && hoja.cerrar) hoja.cerrar(); Nav.ir('soporte'); }); n.push(b);
    hoja = AX.hoja('Privacidad y contacto', n);
  }
  window.Legal = { abrir };
  { const b = document.getElementById('btn-legal'); if (b) b.addEventListener('click', abrir); }
})();
