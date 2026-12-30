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
    { id: 'rosa', nombre: 'Rosa', a: '#ff9ad5', o: '#ffd0ec' },
    { id: 'cielo', nombre: 'Cielo', a: '#58bdff', o: '#c4e8ff' }
  ];
  const FORMAS = [{ id: 'redondeado', nombre: 'Redondeado' }, { id: 'circulo', nombre: 'Círculo' }, { id: 'cuadrado', nombre: 'Cuadrado' }];
  // Aplicaciones de la pantalla de inicio que se pueden ordenar. Ajustes nunca se oculta, para poder deshacer cambios.
  const APPS = [
    { id: 'carpeta', nombre: 'Carpeta de juegos' }, { id: 'recompensas', nombre: 'Recompensas' }, { id: 'buzon', nombre: 'Buzón' }, { id: 'mensajes', nombre: 'Mensajes' },
    { id: 'contactos', nombre: 'Contactos' }, { id: 'navegador', nombre: 'Navegador' }, { id: 'ranking', nombre: 'Ranking' }, { id: 'comunidad', nombre: 'Comunidad' },
    { id: 'misiones', nombre: 'Misiones' }, { id: 'tienda', nombre: 'Tienda' }, { id: 'staff', nombre: 'Staff (solo equipo)' },
    { id: 'cuenta', nombre: 'Perfil' }, { id: 'guia', nombre: 'Guía' }, { id: 'soporte', nombre: 'Soporte' }, { id: 'discord', nombre: 'Discord' }, { id: 'facebook', nombre: 'Facebook' },
    { id: 'referidos', nombre: 'Invita amigos' },
    { id: 'ajustes', nombre: 'Ajustes', fija: true },
    ...Juegos.todos.map((j) => ({ id: j.id, nombre: j.nombre, juego: true }))   // accesos directos a juegos: se eligen aparte
  ];

  const propio = () => { const c = AX.leer('acentoPropio', null); return c && /^#[0-9a-f]{6}$/i.test(c.a) ? { id: 'propio', nombre: 'De mi fondo', a: c.a, o: c.o } : null; };
  function aplicarAcento(id) {
    const a = (id === 'propio' && propio()) || ACENTOS.find((x) => x.id === id) || ACENTOS[0], r = document.documentElement.style;
    if (a.id === 'ambar') { r.removeProperty('--ambar'); r.removeProperty('--oro'); } else { r.setProperty('--ambar', a.a); r.setProperty('--oro', a.o); }
    if (window.Fondo) Fondo.acento(a.a);
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = '#0e0b1a';
    document.querySelectorAll('#acentos .acento').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.id === a.id)));
  }
  // Saca del fondo elegido su color más vivo y lo usa como acento, siempre lo bastante claro para leerse.
  function colorDeFondo() {
    const src = window.FondoApp ? FondoApp.imagen() : ''; if (!src) { AX.toast('Este fondo no tiene imagen de la que sacar el color.'); return; }
    const im = new Image(); im.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 48, 48); const d = g.getImageData(0, 0, 48, 48).data, cubos = Array.from({ length: 24 }, () => 0);
      for (let i = 0; i < d.length; i += 4) { const [h, s, l] = hsl(d[i], d[i + 1], d[i + 2]); if (l > .12 && l < .92) cubos[Math.floor(h * 24) % 24] += s * s * (1 - Math.abs(l - .55)); }
      const i = cubos.indexOf(Math.max(...cubos)), h = Math.round((i + .5) * 15); AX.guardar('acentoPropio', { a: hex(h, .88, .66), o: hex(h, .9, .85) }); AX.guardar('acento', 'propio'); construirAjustes(); if (window.Aero) Aero.construir(); AX.toast('Color sacado de tu fondo');
    }; im.src = src;
  }
  function hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, 0, l]; const h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, d / (1 - Math.abs(2 * l - 1)), l]; }
  function hex(h, s, l) { const f = (n) => { const k = (n + h / 30) % 12, c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(c * 255).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }
  const aplicarPack = (id) => { document.body.dataset.pack = ['aero', 'cristal', 'bloque'].includes(id) ? id : 'aero'; if (window.Cubos) Cubos.aplicar(); };
  function aplicarForma(id) {
    if (!FORMAS.some((f) => f.id === id)) id = 'redondeado';
    document.body.dataset.icono = id;
    document.querySelectorAll('#formas .forma').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.id === id)));
  }
  function configApps() {
    const c = AX.leer('apps', null) || {}, ids = APPS.map((a) => a.id);
    const orden = Array.isArray(c.orden) ? c.orden.filter((x) => ids.includes(x)) : [];
    for (const i of ids) if (!orden.includes(i)) orden.push(i);
    return { orden, ocultos: Array.isArray(c.ocultos) ? c.ocultos.filter((x) => ids.includes(x) && !APPS.find((a) => a.id === x).fija && x !== 'carpeta') : [], accesos: Array.isArray(c.accesos) ? c.accesos.filter((x) => APPS.some((a) => a.id === x && a.juego)) : [] };
  }
  function aplicarApps() {
    const { orden, ocultos, accesos } = configApps(), juego = (id) => APPS.some((a) => a.id === id && a.juego);
    document.querySelectorAll('#apps > .app').forEach((a) => { const i = orden.indexOf(a.dataset.app); a.style.order = i < 0 ? '99' : String(i); a.classList.toggle('oculto', juego(a.dataset.app) ? !accesos.includes(a.dataset.app) : ocultos.includes(a.dataset.app)); });
  }
  function pintarApps() {
    const cont = $('lista-apps'); if (!cont) return; cont.replaceChildren();
    const { orden: todas, ocultos, accesos } = configApps(), orden = todas.filter((id) => accesos.includes(id) || !APPS.find((a) => a.id === id).juego), resto = todas.filter((id) => !orden.includes(id));
    orden.forEach((id, i) => {
      const def = APPS.find((a) => a.id === id), on = def.juego || !ocultos.includes(id);
      const f = el('div', 'widget-fila'); f.append(el('strong', '', def.nombre));
      const sube = el('button', 'icono-btn sube'); sube.type = 'button'; sube.setAttribute('aria-label', `Subir ${def.nombre}`); sube.append(icono('volver', 18)); sube.disabled = i === 0;
      const baja = el('button', 'icono-btn baja'); baja.type = 'button'; baja.setAttribute('aria-label', `Bajar ${def.nombre}`); baja.append(icono('volver', 18)); baja.disabled = i === orden.length - 1;
      const guardar = (o, oc) => { AX.guardar('apps', { orden: [...o, ...resto], ocultos: oc, accesos }); aplicarApps(); pintarApps(); };
      sube.addEventListener('click', () => { AX.vibrar(6); const o = [...orden]; [o[i - 1], o[i]] = [o[i], o[i - 1]]; guardar(o, ocultos); });
      baja.addEventListener('click', () => { AX.vibrar(6); const o = [...orden]; [o[i + 1], o[i]] = [o[i], o[i + 1]]; guardar(o, ocultos); });
      f.append(sube, baja);
      if (!def.fija && id !== 'carpeta') {
        const sw = el('button', 'interruptor'); sw.type = 'button'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(on)); sw.setAttribute('aria-label', `Mostrar ${def.nombre}`);
        sw.addEventListener('click', () => { AX.vibrar(8); if (def.juego) ponerAcceso(id, false); else guardar(orden, on ? [...ocultos, id] : ocultos.filter((x) => x !== id)); }); f.append(sw);
      } else f.append(el('span', 'fija', 'Siempre'));
      cont.append(f);
    });
  }
  // Pone o quita un juego del inicio. Al ponerlo queda junto a la carpeta de juegos, donde se ve sin bajar.
  function ponerAcceso(id, on) {
    const c = configApps(), orden = c.orden.filter((x) => x !== id), accesos = c.accesos.filter((x) => x !== id);
    if (on) { accesos.push(id); let i = orden.indexOf('carpeta') + 1; while (accesos.includes(orden[i])) i++; orden.splice(i, 0, id); } else orden.push(id);
    AX.guardar('apps', { orden, ocultos: c.ocultos, accesos }); aplicarApps(); pintarApps();
  }
  function juegosInicio() {
    const l = [el('p', 'panel-sub', 'Enciende los juegos que quieras tener a la mano. Luego puedes moverlos con el dedo, como cualquier icono.')];
    for (const j of Juegos.todos) {
      const f = el('button', 'op-hoja acc-juego'), ic = el('span', 'op-ic'), sw = el('span', 'interruptor'), p = () => { const on = configApps().accesos.includes(j.id); f.setAttribute('aria-checked', String(on)); sw.setAttribute('aria-checked', String(on)); };
      f.type = 'button'; f.setAttribute('role', 'switch'); f.setAttribute('aria-label', `${j.nombre} en el inicio`); ic.append(j.icono()); f.append(ic, el('b', '', j.nombre), sw); p();
      f.addEventListener('click', () => { AX.vibrar(8); ponerAcceso(j.id, !configApps().accesos.includes(j.id)); p(); }); l.push(f);
    }
    AX.hoja('Juegos en tu inicio', l);
  }
  function construirAjustes() {
    const ac = $('acentos'); if (ac) { ac.replaceChildren(); for (const a of [...ACENTOS, ...(propio() ? [propio()] : [])]) { const b = el('button', 'acento'); b.type = 'button'; b.dataset.id = a.id; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', a.nombre); b.style.setProperty('--c', a.a); b.append(el('span', '', a.nombre)); b.addEventListener('click', () => { AX.vibrar(8); AX.guardar('acento', a.id); aplicarAcento(a.id); }); ac.append(b); } }
    const fo = $('formas'); if (fo) { fo.replaceChildren(); for (const f of FORMAS) { const b = el('button', 'forma'); b.type = 'button'; b.dataset.id = f.id; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', 'Íconos ' + f.nombre.toLowerCase()); b.append(el('i'), el('span', '', f.nombre)); b.addEventListener('click', () => { AX.vibrar(8); AX.guardar('forma', f.id); aplicarForma(f.id); }); fo.append(b); } }
    aplicarAcento(AX.leer('acento', 'ambar')); aplicarForma(AX.leer('forma', 'redondeado')); pintarApps();
  }
  window.Personal = {
    aplicar() { aplicarAcento(AX.leer('acento', 'ambar')); aplicarForma(AX.leer('forma', 'redondeado')); aplicarPack(AX.leer('pack', 'aero')); aplicarApps(); }, construirAjustes, aplicarApps, juegosInicio, colorDeFondo, animar() { /* lo pone aero.js */ },
    color: (id) => (ACENTOS.find((x) => x.id === id) || ACENTOS[0]).a,
    guardarOrden(orden) { const { ocultos, accesos, orden: todas } = configApps(); AX.guardar('apps', { orden: [...orden, ...todas.filter((x) => !orden.includes(x))], ocultos, accesos }); aplicarApps(); pintarApps(); }
  };
  aplicarAcento(AX.leer('acento', 'ambar')); aplicarForma(AX.leer('forma', 'redondeado')); aplicarPack(AX.leer('pack', 'aero'));
})();
