// Estilo de bloques (0.37): íconos de inventario, relojes, letra de píxeles y ventanas de piedra. Todo es opcional: quien no lo elige ve la app igual que siempre.
(() => {
  'use strict';
  const { el } = AX, cuerpo = document.body;
  const PACKS = [{ id: 'mc-slot', nombre: 'Inventario' }, { id: 'mc-barra', nombre: 'Barra rápida' }, { id: 'mc-libre', nombre: 'Objetos' }];
  const RELOJES = [{ id: 'mc-oro', nombre: 'Reloj de oro' }, { id: 'mc-cielo', nombre: 'Día y noche' }, { id: 'mc-exp', nombre: 'Experiencia' }, { id: 'mc-letra', nombre: 'Letrero' }];
  const LETRAS = [{ id: 'normal', nombre: 'Normal' }, { id: 'titulos', nombre: 'Solo títulos' }, { id: 'pixel', nombre: 'Píxeles' }];
  const MARCOS = [{ id: 'cristal', nombre: 'Cristal' }, { id: 'bloques', nombre: 'Bloques' }];
  const FONDOS = [['pradera', 'Pradera'], ['aldea', 'Aldea de noche'], ['mina', 'Mina'], ['nether', 'Fortaleza'], ['fin', 'El End']].map(([a, nombre]) => ({ id: 'cubos-' + a, nombre, archivo: `img/cubos-${a}.webp`, mini: `img/mini/cubos-${a}.jpg`, cubos: true }));
  const todo = { letra: 'pixel', marco: 'bloques', forma: 'cuadrado' };
  const TEMAS = [
    { id: 'mc-pradera', nombre: 'Pradera', fondo: 'cubos-pradera', acento: 'esmeralda', pack: 'mc-slot', reloj: 'mc-oro', ...todo },
    { id: 'mc-aldea', nombre: 'Aldea', fondo: 'cubos-aldea', acento: 'ambar', pack: 'mc-barra', reloj: 'mc-cielo', ...todo },
    { id: 'mc-mina', nombre: 'Mina', fondo: 'cubos-mina', acento: 'cian', pack: 'mc-slot', reloj: 'mc-exp', ...todo },
    { id: 'mc-nether', nombre: 'Fortaleza', fondo: 'cubos-nether', acento: 'brasa', pack: 'mc-barra', reloj: 'mc-letra', ...todo },
    { id: 'mc-fin', nombre: 'El End', fondo: 'cubos-fin', acento: 'portal', pack: 'mc-libre', reloj: 'mc-cielo', ...todo }
  ];
  const es = (id) => typeof id === 'string' && id.startsWith('mc-');
  const vale = (l, id) => (l.some((x) => x.id === id) ? id : l[0].id);

  // ---------- Íconos ----------
  function vestir(ic, pack = AX.leer('pack', 'aero')) {
    ic.classList.remove('mc', ...PACKS.map((p) => p.id)); const viejo = ic.querySelector(':scope>.mc-obj'); if (viejo) viejo.remove();
    if (!es(pack)) return; ic.classList.add('mc', vale(PACKS, pack)); const n = ic.dataset.ico; if (n && CubosArte.tiene(n)) ic.prepend(CubosArte.imagen(n));
  }
  function aplicar() {
    cuerpo.dataset.letra = vale(LETRAS, AX.leer('letra', 'normal')); cuerpo.dataset.marco = vale(MARCOS, AX.leer('marco', 'cristal'));
    const p = AX.leer('pack', 'aero'); document.querySelectorAll('#apps .app-ico,#dock .app-ico,.carpeta-hoja .app-ico').forEach((i) => vestir(i, p));
  }

  // ---------- Relojes ----------
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // Reloj dorado: la esfera gira con la hora real y enseña arriba el sol de día o la luna de noche.
  function relojOro(d) {
    const c = lienzo(32, 32), g = c.getContext('2d'), px = (x, y, k) => { g.fillStyle = k; g.fillRect(x, y, 1, 1); }, H = d.getHours() + d.getMinutes() / 60, giro = (H - 12) / 24 * Math.PI * 2;
    const est = new Set(['8,20', '12,24', '18,25', '23,21', '15,19', '21,24', '10,17', '6,16', '25,17']);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const X = x - 15.5, Y = y - 15.5, r = Math.hypot(X, Y); if (r > 15.7) continue;
      if (r > 14.6) { px(x, y, '#5e3408'); continue; }
      if (r > 10.9) { px(x, y, r < 11.8 ? '#8a5410' : X + Y < -9 ? '#fff6b0' : X + Y < 0 ? '#ffd83d' : X + Y < 10 ? '#eda21c' : '#c67d12'); continue; }
      const a = X * Math.cos(giro) + Y * Math.sin(giro), b = -X * Math.sin(giro) + Y * Math.cos(giro);   // plano de la esfera, ya girado
      let k; if (Math.abs(b) < 1) k = '#3f8a3a'; else if (b < 0) k = b < -8 ? '#4a90e2' : b < -4 ? '#6fb0f2' : '#a9d6fb'; else k = b < 4 ? '#2b2f6e' : b < 8 ? '#1a1d4d' : '#101233';
      if (Math.abs(a) < 2.6 && Math.abs(b + 6.3) < 2.6) k = Math.abs(a) < 1.6 && Math.abs(b + 6.3) < 1.6 ? '#fffbd0' : '#ffd83d';
      if (Math.abs(a) < 2.2 && Math.abs(b - 6.3) < 2.2) k = a > .4 && b < 6 ? '#b9c3de' : '#eef2ff';
      if (b > 2 && est.has(`${Math.round(a + 15.5)},${Math.round(b + 15.5)}`)) k = '#cfd6ff';
      px(x, y, k);
    }
    for (const [x, y] of [[15, 1], [16, 1], [15, 30], [16, 30], [1, 15], [1, 16], [30, 15], [30, 16]]) px(x, y, '#5e3408');
    for (const [x, y] of [[15, 4], [16, 4], [15, 5], [16, 5]]) px(x, y, '#c9251f'); c.className = 'mc-oro-c'; return c;
  }
  // Franja de cielo con sol o luna cuadrados y colinas de bloques.
  function relojCielo(d) {
    const w = 72, h = 30, c = lienzo(w, h), g = c.getContext('2d'), H = d.getHours() + d.getMinutes() / 60, dia = H >= 6 && H < 19, p = dia ? (H - 6) / 13 : ((H < 6 ? H + 24 : H) - 19) / 11, orilla = dia && (p < .12 || p > .88);
    const cielo = orilla ? ['#4a4a9a', '#a85f8a', '#ff9a5c'] : dia ? ['#4a90e2', '#74b2f3', '#b0dcff'] : ['#0b0e2a', '#151a48', '#27306e'];
    cielo.forEach((k, i) => { g.fillStyle = k; g.fillRect(0, i * 9, w, 12); });
    if (!dia) { g.fillStyle = '#dfe5ff'; for (let i = 0; i < 22; i++) g.fillRect((i * 37 + 11) % w, (i * 13 + 5) % 19, 1, 1); }
    const x = Math.round(5 + p * (w - 16)), y = Math.round(15 - Math.sin(p * Math.PI) * 13); g.fillStyle = dia ? '#ffd83d' : '#c4cde6'; g.fillRect(x, y, 7, 7); g.fillStyle = dia ? '#fffbd0' : '#f3f6ff'; g.fillRect(x + 1, y + 1, 5, 5); if (!dia) { g.fillStyle = '#c4cde6'; g.fillRect(x + 2, y + 2, 1, 1); g.fillRect(x + 4, y + 4, 1, 1); }
    if (dia) { g.fillStyle = 'rgba(255,255,255,.82)'; for (const [a, b, l] of [[8, 5, 11], [11, 3, 6], [44, 8, 13], [48, 6, 6]]) g.fillRect(a, b, l, 2); }
    for (let i = 0; i < w; i += 2) { const a = Math.round((Math.sin(i / 9) * 2.4 + Math.sin(i / 4 + 2) * 1.2 + 6) / 2) * 2; g.fillStyle = dia ? '#69ab3c' : '#2c5a2a'; g.fillRect(i, h - a, 2, 2); g.fillStyle = dia ? '#866043' : '#3a2a22'; g.fillRect(i, h - a + 2, 2, a); if (i % 6 === 0) { g.fillStyle = dia ? '#79553a' : '#2e211a'; g.fillRect(i, h - a + 3, 1, 1); } }
    c.className = 'mc-cielo-c'; return c;
  }
  function reloj(cont, d, estilo) {
    const t = `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`, hora = el('b', 'mc-hora', t);
    if (estilo === 'mc-oro') cont.replaceChildren(relojOro(d), hora);
    else if (estilo === 'mc-cielo') { const f = el('span', 'mc-marco'); f.append(relojCielo(d)); cont.replaceChildren(f, hora); }
    else if (estilo === 'mc-exp') { const b = el('i', 'mc-xp'); b.style.setProperty('--p', ((d.getHours() * 60 + d.getMinutes()) / 1440 * 100).toFixed(1) + '%'); cont.replaceChildren(hora, b); }
    else cont.replaceChildren(hora);
  }

  // ---------- Ajustes ----------
  const icoMini = (n, pack) => { const s = el('span', 'app-ico'); s.dataset.ico = n; vestir(s, pack); return s; };
  function construir(radio, cambiar) {
    const p = (id) => document.getElementById(id); if (!p('packs-mc')) return;
    radio(p('packs-mc'), PACKS, AX.leer('pack', 'aero'), (b, o) => { b.className = 'pack'; b.append(icoMini('juegos', o.id), el('span', '', o.nombre)); }, (o) => cambiar('pack', o.id));
    radio(p('relojes-mc'), RELOJES, AX.leer('relojBq', 'taberna'), (b, o) => { b.className = 'reloj-op'; const m = el('span', 'reloj-mini rj-' + o.id); reloj(m, new Date(), o.id); b.append(m, el('span', '', o.nombre)); }, (o) => cambiar('relojBq', o.id));
    radio(p('letras'), LETRAS, AX.leer('letra', 'normal'), (b, o) => { b.className = 'forma letra-op'; b.dataset.l = o.id; b.append(el('b', '', 'Año 27'), el('span', '', o.nombre)); }, (o) => cambiar('letra', o.id));
    radio(p('marcos'), MARCOS, AX.leer('marco', 'cristal'), (b, o) => { b.className = 'forma marco-op'; b.dataset.m = o.id; b.append(el('i', ''), el('span', '', o.nombre)); }, (o) => cambiar('marco', o.id));
  }

  window.Cubos = { PACKS, TEMAS, FONDOS, es, vestir, aplicar, reloj, relojOro, construir, icoMini };
  aplicar();
})();
