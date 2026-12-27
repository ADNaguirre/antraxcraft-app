// Personalización del celular: color, forma de los íconos y orden de las aplicaciones.
(() => {
  'use strict';
  const { el, icono } = AX;
  const $ = (id) => document.getElementById(id);

  const ACENTOS = [
    { id: 'ambar', nombre: 'Ámbar', a: '#ffb347', o: '#ffd38a' },
    { id: 'esmeralda', nombre: 'Esmeralda', a: '#4be08a', o: '#b6f5cf' },
    { id: 'cian', nombre: 'Diamante', a: '#46d6e0', o: '#b5f4f8' },
    { id: 'portal', nombre: 'Portal', a: '#9d7dff', o: '#d2c4ff' },
    { id: 'brasa', nombre: 'Brasa', a: '#ff6b5e', o: '#ffb3ab' },
    { id: 'rosa', nombre: 'Rosa', a: '#ff9ad5', o: '#ffd0ec' }
  ];
  const FORMAS = [{ id: 'redondeado', nombre: 'Redondeado' }, { id: 'circulo', nombre: 'Círculo' }, { id: 'cuadrado', nombre: 'Cuadrado' }];
  // Aplicaciones de la pantalla de inicio que se pueden ordenar. Ajustes nunca se oculta, para poder deshacer cambios.
  const APPS = [
    { id: 'carpeta', nombre: 'Carpeta de juegos' }, { id: 'recompensas', nombre: 'Recompensas' }, { id: 'mensajes', nombre: 'Mensajes' },
    { id: 'contactos', nombre: 'Contactos' }, { id: 'ranking', nombre: 'Ranking' }, { id: 'comunidad', nombre: 'Comunidad' },
    { id: 'misiones', nombre: 'Misiones' }, { id: 'tienda', nombre: 'Tienda' }, { id: 'cartas', nombre: 'Cartas' }, { id: 'staff', nombre: 'Staff (solo equipo)' },
    { id: 'cuenta', nombre: 'Perfil' }, { id: 'guia', nombre: 'Guía' }, { id: 'soporte', nombre: 'Soporte' }, { id: 'discord', nombre: 'Discord' }, { id: 'facebook', nombre: 'Facebook' },
    { id: 'ajustes', nombre: 'Ajustes', fija: true }
  ];

  function aplicarAcento(id) {
    const a = ACENTOS.find((x) => x.id === id) || ACENTOS[0], r = document.documentElement.style;
    if (a.id === 'ambar') { r.removeProperty('--ambar'); r.removeProperty('--oro'); } else { r.setProperty('--ambar', a.a); r.setProperty('--oro', a.o); }
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = '#0e0b1a';
    document.querySelectorAll('#acentos .acento').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.id === a.id)));
  }
  function aplicarForma(id) {
    if (!FORMAS.some((f) => f.id === id)) id = 'redondeado';
    document.body.dataset.icono = id;
    document.querySelectorAll('#formas .forma').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.id === id)));
  }
  function configApps() {
    const c = AX.leer('apps', null) || {}, ids = APPS.map((a) => a.id);
    const orden = Array.isArray(c.orden) ? c.orden.filter((x) => ids.includes(x)) : [];
    for (const i of ids) if (!orden.includes(i)) orden.push(i);
    return { orden, ocultos: Array.isArray(c.ocultos) ? c.ocultos.filter((x) => ids.includes(x) && !APPS.find((a) => a.id === x).fija && x !== 'carpeta') : [] };
  }
  function aplicarApps() {
    const { orden, ocultos } = configApps();
    document.querySelectorAll('#apps > .app').forEach((a) => { const i = orden.indexOf(a.dataset.app); a.style.order = i < 0 ? '99' : String(i); a.classList.toggle('oculto', ocultos.includes(a.dataset.app)); });
  }
  function pintarApps() {
    const cont = $('lista-apps'); if (!cont) return; cont.replaceChildren();
    const { orden, ocultos } = configApps();
    orden.forEach((id, i) => {
      const def = APPS.find((a) => a.id === id), on = !ocultos.includes(id);
      const f = el('div', 'widget-fila'); f.append(el('strong', '', def.nombre));
      const sube = el('button', 'icono-btn sube'); sube.type = 'button'; sube.setAttribute('aria-label', `Subir ${def.nombre}`); sube.append(icono('volver', 18)); sube.disabled = i === 0;
      const baja = el('button', 'icono-btn baja'); baja.type = 'button'; baja.setAttribute('aria-label', `Bajar ${def.nombre}`); baja.append(icono('volver', 18)); baja.disabled = i === orden.length - 1;
      const guardar = (o, oc) => { AX.guardar('apps', { orden: o, ocultos: oc }); aplicarApps(); pintarApps(); };
      sube.addEventListener('click', () => { AX.vibrar(6); const o = [...orden]; [o[i - 1], o[i]] = [o[i], o[i - 1]]; guardar(o, ocultos); });
      baja.addEventListener('click', () => { AX.vibrar(6); const o = [...orden]; [o[i + 1], o[i]] = [o[i], o[i + 1]]; guardar(o, ocultos); });
      f.append(sube, baja);
      if (!def.fija && id !== 'carpeta') {
        const sw = el('button', 'interruptor'); sw.type = 'button'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(on)); sw.setAttribute('aria-label', `Mostrar ${def.nombre}`);
        sw.addEventListener('click', () => { AX.vibrar(8); guardar(orden, on ? [...ocultos, id] : ocultos.filter((x) => x !== id)); }); f.append(sw);
      } else f.append(el('span', 'fija', 'Siempre'));
      cont.append(f);
    });
  }
  function construirAjustes() {
    const ac = $('acentos'); if (ac) { ac.replaceChildren(); for (const a of ACENTOS) { const b = el('button', 'acento'); b.type = 'button'; b.dataset.id = a.id; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', a.nombre); b.style.setProperty('--c', a.a); b.append(el('span', '', a.nombre)); b.addEventListener('click', () => { AX.vibrar(8); AX.guardar('acento', a.id); aplicarAcento(a.id); }); ac.append(b); } }
    const fo = $('formas'); if (fo) { fo.replaceChildren(); for (const f of FORMAS) { const b = el('button', 'forma'); b.type = 'button'; b.dataset.id = f.id; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', 'Íconos ' + f.nombre.toLowerCase()); b.append(el('i'), el('span', '', f.nombre)); b.addEventListener('click', () => { AX.vibrar(8); AX.guardar('forma', f.id); aplicarForma(f.id); }); fo.append(b); } }
    aplicarAcento(AX.leer('acento', 'ambar')); aplicarForma(AX.leer('forma', 'redondeado')); pintarApps();
  }
  // Animación al abrir una app: crece desde el ícono que tocaste. Al volver al inicio, se acerca.
  let origen = null;
  document.addEventListener('pointerdown', (e) => {
    const a = e.target.closest && e.target.closest('.app, .carpeta'); if (!a) return;
    const r = (a.querySelector('.app-ico, .carpeta-ico') || a).getBoundingClientRect(), t = $('telefono').getBoundingClientRect();
    origen = { x: r.left + r.width / 2 - t.left, y: r.top + r.height / 2 - t.top, t: Date.now() };
  }, true);
  function animar(tipo) {
    if (AX.reducido()) return;
    const v = $('vistas'); v.classList.remove('anim-abrir', 'anim-volver');
    if (tipo === 'abrir' && origen && Date.now() - origen.t < 1500) { v.style.setProperty('--ox', origen.x + 'px'); v.style.setProperty('--oy', origen.y + 'px'); }
    else v.style.setProperty('--ox', '50%'), v.style.setProperty('--oy', '60%');
    void v.offsetWidth; v.classList.add(tipo === 'abrir' ? 'anim-abrir' : 'anim-volver');
    setTimeout(() => v.classList.remove('anim-abrir', 'anim-volver'), 420);
  }

  window.Personal = { aplicar() { aplicarAcento(AX.leer('acento', 'ambar')); aplicarForma(AX.leer('forma', 'redondeado')); aplicarApps(); }, construirAjustes, aplicarApps, animar };
  aplicarAcento(AX.leer('acento', 'ambar')); aplicarForma(AX.leer('forma', 'redondeado'));
})();
