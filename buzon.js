// Buzón: todos los premios que se ganan en la app esperan aquí. Se recogen en el servidor con /canjear o con el celular del juego.
(() => {
  'use strict';
  const { el, icono } = AX;
  const ORIGEN = { trofeo: ['trofeos', 'Trofeo'], racha: ['fuego', 'Racha diaria'], unico: ['regalo', 'Premio de la app'], mision: ['mision', 'Misiones'], liga: ['ranking', 'Liga semanal'], sorteo: ['dado', 'Sorteo'], amigos: ['contactos', 'Amigos'] };
  let datos = null, cargando = false, otra = false, error = '', reloj = 0;
  const sesion = () => window.Social && Social.sesion();
  const n = () => (sesion() && datos ? datos.total : 0);
  const cuantos = (k) => (k === 1 ? '1 premio' : `${k} premios`);

  async function cargar() {
    if (!sesion()) { datos = null; avisar(); return; }
    if (cargando) { otra = true; return; }
    cargando = true; error = ''; const de = sesion().usuario;
    try { const d = await Social.api('/buzon/ver'); if (sesion() && sesion().usuario === de) datos = d; } catch (e) { error = e.message; }
    cargando = false; avisar();
    if (otra) { otra = false; pronto(); }
  }
  const pronto = (ms = 800) => { clearTimeout(reloj); reloj = setTimeout(cargar, ms); };
  function avisar() {
    const i = document.getElementById('ins-buzon'); if (i) { i.textContent = String(n()); i.hidden = !n(); }
    pintar(); window.dispatchEvent(new Event('buzon-cambio'));
  }

  function boton(t, cls, f) { const b = el('button', cls, t); b.type = 'button'; b.addEventListener('click', f); return b; }
  async function copiar() {
    try { await navigator.clipboard.writeText('/canjear'); AX.toast('Copiado. Pégalo en el chat del servidor.'); AX.vibrar(10); } catch (e) { AX.toast('No se pudo copiar. Escribe /canjear en el chat.'); }
  }
  function fila(x, estado, cls = '') {
    const [ic, nom] = ORIGEN[x.origen] || ['regalo', 'Premio'], f = el('article', 'bz-fila ' + cls), i = el('span', 'bz-ico'); i.append(icono(ic, 22));
    const t = el('div', 'rec-tx'); t.append(el('strong', '', x.texto), el('span', '', x.titulo === nom ? nom : `${nom}: ${x.titulo.replace(/^(Racha|Sorteo): /, '')}`));
    f.append(i, t); if (estado) f.append(el('span', 'rec-est', estado)); return f;
  }
  // Tarjeta que lleva al Buzón desde Trofeos, Recompensas y Misiones.
  function acceso() {
    const b = boton('', 'bz-acceso' + (n() ? ' lleno' : ''), () => { AX.vibrar(6); Nav.ir('buzon'); }), i = el('span', 'bz-ico'), t = el('span', 'rec-tx'); i.append(icono('buzon', 24));
    t.append(el('strong', '', 'Buzón de premios'), el('span', '', !sesion() ? 'Aquí caen todos los premios que ganes' : n() ? (n() === 1 ? '1 premio te espera' : `${n()} premios te esperan`) : 'No tienes premios pendientes')); b.append(i, t, icono('flecha', 20)); return b;
  }

  function pintar() {
    const c = document.getElementById('buzon-contenido'); if (!c) return; c.replaceChildren();
    if (!sesion()) {
      const p = el('div', 'panel'); p.append(el('h3', 'panel-t', 'Inicia sesión para ver tu Buzón'), el('p', 'panel-sub', 'Los premios se guardan en tu cuenta, con tu nombre de Minecraft.'), boton('Crear cuenta o entrar', 'btn-madera', () => Nav.ir('cuenta'))); c.append(p); return;
    }
    if (!datos) { c.append(el('p', 'vacio', error || 'Abriendo tu Buzón…')); if (error) c.append(boton('Reintentar', 'btn-madera', cargar)); return; }
    const p = el('div', 'panel bz-cab' + (n() ? ' lleno' : '')), g = el('span', 'bz-gran'); g.append(icono('buzon', 40)); p.append(g, el('h3', 'panel-t', n() ? (n() === 1 ? 'Tienes 1 premio esperándote' : `Tienes ${n()} premios esperándote`) : 'Tu Buzón está vacío'));
    if (!Social.estado().verificada) p.append(el('p', 'panel-sub', 'Para recibir premios falta verificar que el nombre es tuyo. Se hace una sola vez.'), boton('Verificar mi nombre', 'btn-madera', () => Nav.ir('cuenta')));
    else if (n()) {
      p.append(el('p', 'panel-sub', 'Entra al servidor y escribe esto en el chat. Te llegan todos juntos.')); const k = el('div', 'codigo-caja'); k.append(el('strong', 'codigo', '/canjear'), boton('Copiar', 'btn-vidrio chico', copiar)); p.append(k, el('p', 'bz-nota', 'También puedes abrir /celular en el juego y tocar Buzón de premios. Deja espacio en tu inventario: lo que no quepa se queda guardado aquí.'));
    } else { p.append(el('p', 'panel-sub', 'Gana trofeos, mantén tu racha y completa misiones. Los premios llegan aquí solos.')); const a = el('div', 'bz-ir'); a.append(boton('Trofeos', 'btn-madera chico', () => Nav.ir('trofeos')), boton('Recompensas', 'btn-vidrio chico', () => Nav.ir('recompensas'))); p.append(a); }
    if (error) p.append(el('p', 'bz-nota', 'No se pudo actualizar. Se muestra lo último que se cargó.'));
    c.append(p);
    const grupo = (titulo, l, estado, cls, nota) => { if (!l || !l.length) return; c.append(el('h3', 'rec-sec', titulo)); if (nota) c.append(el('p', 'bz-nota', nota)); const d = el('div', 'rec-lista'); for (const x of l) d.append(fila(x, estado, cls)); c.append(d); };
    grupo('Por recoger', datos.pendientes, '', 'lleno'); if (datos.total > datos.pendientes.length) c.append(el('p', 'bz-nota', `Y ${cuantos(datos.total - datos.pendientes.length)} más.`));
    grupo('En revisión', datos.revision, 'En revisión', '', 'El equipo revisa estos premios antes de entregarlos. Te llega un aviso cuando terminen.');
    grupo('Recibidos', datos.recibidos, 'Recibido', 'hecho');
  }

  window.Buzon = { total: n, datos: () => (sesion() ? datos : null), acceso, recargar: pronto, mostrar() { pintar(); cargar(); } };
  window.addEventListener('social-cambio', () => { if (!sesion()) { if (datos) { datos = null; avisar(); } } else if (!datos && !cargando && !error) cargar(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && sesion() && datos) pronto(1500); });
  window.addEventListener('load', () => setTimeout(() => { if (sesion() && !datos) cargar(); }, 1500));
})();
