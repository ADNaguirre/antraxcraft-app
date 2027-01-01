// Saludo de Año Nuevo: sale una sola vez por celular, al desbloquear la app, y solo hasta que termina el 1 de enero en México.
// Después de esa fecha no le sale a nadie, aunque nunca lo haya visto. Se puede quitar en cualquier versión posterior.
(() => {
  'use strict';
  const MEDIANOCHE = Date.parse('2027-01-01T00:00:00-06:00'), DESDE = MEDIANOCHE - 864e5, HASTA = MEDIANOCHE + 864e5, CLAVE = 'festejo2027';
  const vigente = () => Date.now() >= DESDE && Date.now() < HASTA;
  if (!vigente() || AX.leer(CLAVE, false)) return;
  const { el } = AX, B = document.body, az = (a, b) => a + Math.random() * (b - a);
  const COLORES = ['#ffd24a', '#ff6b5e', '#5ee7ff', '#7dff8a', '#c58bff', '#ffffff', '#ff9be0'];
  let abierto = false;

  // Solo en la pantalla de inicio: no tapa un juego, un chat, una ventana abierta ni la pantalla de bloqueo.
  const libre = () => !document.hidden && B.dataset.vista === 'casa' && !['cargando', 'bloqueado', 'en-bienvenida', 'en-juego', 'editando'].some((c) => B.classList.contains(c)) && !document.querySelector('.modal-velo, .hoja-velo, .visor, .reto') && !(window.Bloqueo && Bloqueo.estaBloqueado());
  const reloj = setInterval(() => { if (!vigente()) clearInterval(reloj); else if (libre()) { clearInterval(reloj); mostrar(); } }, 350);

  // Paisaje de bloques: cielo, luna, cerros y una aldea nevada con las ventanas encendidas. Se dibuja una vez, en chiquito.
  function paisaje(W, H) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x | 0, y | 0, w, h); };
    const cielo = ['#070619', '#0b0a26', '#110f35', '#1a1546', '#261c56', '#372462', '#4a2c68'], f = H / cielo.length; cielo.forEach((k, i) => R(0, i * f, W, f + 1, k));
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < W * H / 260; i++) R(r() * W, r() * H * .7, 1, 1, r() < .3 ? '#fff' : '#8f8bc8');
    const mx = W * .82, my = H * .07; R(mx, my, 12, 12, '#e9e6ff'); R(mx + 2, my + 3, 3, 3, '#c4bfe8'); R(mx + 7, my + 7, 3, 2, '#c4bfe8');
    const suelo = H - 36;
    for (const [alto, paso, k, nieve] of [[46, 9, '#1b1740', '#3a3470'], [32, 7, '#141130', '#57519a']]) for (let x = 0; x < W; x += paso) { const y = suelo - 6 - Math.round((Math.sin(x * .045 + alto) * .5 + .5) * alto * .7 / 3) * 3 - (r() < .3 ? 3 : 0); R(x, y, paso, H, k); R(x, y, paso, 2, nieve); }
    R(0, suelo, W, 36, '#3b2a20'); R(0, suelo, W, 4, '#e8eefc'); for (let x = 0; x < W; x += 4) { if (r() < .5) R(x, suelo + 4, 4, 2, '#c6d2ee'); if (r() < .4) R(x, suelo + 8 + ((r() * 24) | 0), 4, 3, '#4d382b'); }
    const casa = (x, w, h, pared, techo) => {
      const y = suelo - h; R(x, y, w, h, pared); for (let j = 2; j < h; j += 4) R(x, y + j, w, 1, 'rgba(0,0,0,.22)'); R(x, y, 2, h, '#3a2617'); R(x + w - 2, y, 2, h, '#3a2617');
      const n = Math.ceil(w / 4) + 1; for (let i = 0; i < n; i++) { const a = w + 6 - i * 4; if (a < 2) break; R(x - 3 + i * 2, y - 2 - i * 2, a, 2, techo); R(x - 3 + i * 2, y - 3 - i * 2, 3, 1, '#f2f6ff'); R(x - 3 + i * 2 + a - 3, y - 3 - i * 2, 3, 1, '#f2f6ff'); }
      const v = '#ffca5a'; R(x + 4, y + 4, 5, 5, v); R(x + w - 9, y + 4, 5, 5, v); R(x + 6, y + 4, 1, 5, '#7a4b1d'); R(x + w - 7, y + 4, 1, 5, '#7a4b1d'); R(x + w / 2 - 2, suelo - 8, 5, 8, '#5b3820');
      g.fillStyle = 'rgba(255,190,80,.16)'; g.fillRect(x + 1, y + 1, 11, 11); g.fillRect(x + w - 12, y + 1, 11, 11);
    };
    const arbol = (x, h) => { R(x + 3, suelo - 4, 2, 4, '#4a2f1c'); for (let i = 0; i < h; i++) { const a = 9 - (i % 3) * 2 - ((i / 3) | 0) * 2; if (a < 1) break; R(x + 4 - a / 2, suelo - 6 - i * 2, a, 2, i % 3 === 2 ? '#e8f0ff' : '#1f5b3c'); } };
    const m = W / 2; casa(m - 58, 27, 19, '#7b5433', '#8c2f39'); casa(m - 17, 35, 26, '#8a6440', '#5a2f7c'); casa(m + 33, 25, 17, '#70492c', '#2f5f8c');
    arbol(m - 28, 9); arbol(m + 21, 9); arbol(m + 60, 9); if (W > 170) { casa(m - 100, 25, 17, '#70492c', '#2f5f8c'); arbol(m - 70, 9); casa(m + 74, 27, 20, '#7b5433', '#8c2f39'); }
    for (const x of [m - 24, m + 26]) { R(x, suelo - 11, 1, 11, '#3a2617'); R(x - 1, suelo - 14, 3, 3, '#ffe08a'); g.fillStyle = 'rgba(255,200,90,.18)'; g.fillRect(x - 5, suelo - 18, 11, 11); }
    return c;
  }
  // «2027» con bloques de oro
  function numeros() {
    const D = { 2: ['11110', '00011', '00011', '01110', '11000', '11000', '11111'], 0: ['01110', '11011', '11011', '11011', '11011', '11011', '01110'], 7: ['11111', '00011', '00011', '00110', '01100', '01100', '01100'] };
    const c = el('canvas', 'fj-num'), q = 8; c.width = 24 * q; c.height = 8 * q; c.setAttribute('aria-hidden', 'true'); const g = c.getContext('2d');
    [2, 0, 2, 7].forEach((n, i) => D[n].forEach((f, y) => [...f].forEach((b, x) => { if (b !== '1') return; const X = (i * 6 + x) * q, Y = y * q; g.fillStyle = '#7a3d05'; g.fillRect(X + 2, Y + 3, q, q); })));
    [2, 0, 2, 7].forEach((n, i) => D[n].forEach((f, y) => [...f].forEach((b, x) => { if (b !== '1') return; const X = (i * 6 + x) * q, Y = y * q; g.fillStyle = y < 3 ? '#ffe272' : y < 5 ? '#ffc93c' : '#f2a51e'; g.fillRect(X, Y, q, q); g.fillStyle = '#fff6c4'; g.fillRect(X, Y, q, 1); g.fillRect(X, Y, 1, q); g.fillStyle = '#c47a10'; g.fillRect(X, Y + q - 1, q, 1); g.fillRect(X + q - 1, Y, 1, q); if ((x * 7 + y * 3 + i) % 4 === 0) { g.fillStyle = '#fff'; g.fillRect(X + 2, Y + 2, 2, 1); } })));
    return c;
  }

  function mostrar() {
    if (abierto) return; abierto = true; AX.guardar(CLAVE, true);
    const quieto = AX.reducido(), caja = el('section', 'festejo'), cv = el('canvas', 'fj-cielo'), cont = el('div', 'fj-cont');
    caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', 'Saludo de Año Nuevo'); cv.setAttribute('aria-hidden', 'true');
    const logo = el('img', 'fj-logo'); logo.src = 'img/logo-isla.webp'; logo.alt = 'AntraxCraft';
    const tit = el('h2', 'fj-tit'), cuenta = el('p', 'fj-cuenta'), b = el('button', 'btn-madera fj-btn', 'Entrar a la app'); b.type = 'button';
    cont.append(logo, tit, numeros(), cuenta, el('p', 'fj-txt', 'Que el 2027 te traiga muchos diamantes, grandes construcciones y amigos con quienes disfrutarlas.'), el('p', 'fj-firma', 'El equipo de AntraxCraft'));
    const pie = el('div', 'fj-pie'); if (!quieto) pie.append(el('small', 'fj-nota', 'Toca el cielo para lanzar fuegos artificiales')); pie.append(b);
    caja.append(cv, cont, pie); ($('telefono') || B).append(caja);

    let g, W, H, fondo, t0 = performance.now(), prox = 300, raf = 0, antes = null; const cohetes = [], chispas = [];
    const medir = () => { const r = caja.getBoundingClientRect(), k = Math.max(3, r.width / 230); W = cv.width = Math.max(60, Math.round(r.width / k)); H = cv.height = Math.max(90, Math.round(r.height / k)); g = cv.getContext('2d'); fondo = paisaje(W, H); g.drawImage(fondo, 0, 0); };
    const lanzar = (x, y) => { if (cohetes.length < 8) cohetes.push({ x, y: H - 40, a: y, v: -az(75, 100), c: COLORES[(Math.random() * COLORES.length) | 0] }); };
    const tronar = (c) => { const n = 34, tipo = Math.random(), c2 = COLORES[(Math.random() * COLORES.length) | 0], vel = az(34, 58); for (let i = 0; i < n && chispas.length < 300; i++) { const a = i / n * 6.283, v = vel * (tipo < .4 ? 1 : az(.35, 1)); chispas.push({ x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: az(.8, 1.5), c: i % 2 ? c.c : c2 }); } };
    function cuadro(t) {
      raf = requestAnimationFrame(cuadro); const dt = Math.min(.05, (t - t0) / 1000); if (dt < .015) return; t0 = t;
      if ((prox -= dt * 1000) < 0) { lanzar(az(W * .1, W * .9), az(H * .06, H * .5)); prox = Date.now() >= MEDIANOCHE ? az(260, 800) : az(600, 1500); }
      g.globalAlpha = 1; g.drawImage(fondo, 0, 0);
      for (let i = cohetes.length; i--;) { const c = cohetes[i]; c.y += c.v * dt; g.fillStyle = '#fff3c0'; g.fillRect(c.x | 0, c.y | 0, 1, 2); g.fillStyle = '#ff9d3c'; g.fillRect(c.x | 0, (c.y | 0) + 2, 1, 3); if (c.y <= c.a) { cohetes.splice(i, 1); tronar(c); } }
      for (let i = chispas.length; i--;) { const p = chispas[i]; p.t += dt; if (p.t > p.d) { chispas.splice(i, 1); continue; } p.vx *= 1 - 1.5 * dt; p.vy = p.vy * (1 - 1.5 * dt) + 16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const q = p.t / p.d; g.globalAlpha = q < .6 ? 1 : (1 - q) / .4; g.fillStyle = p.c; const a = g.globalAlpha; for (let k = 3; k; k--) { g.globalAlpha = a * (.75 - k * .18); g.fillRect((p.x - p.vx * k * .055) | 0, (p.y - p.vy * k * .055) | 0, 1, 1); } g.globalAlpha = a; g.fillStyle = q < .35 ? '#fff' : p.c; g.fillRect(p.x | 0, p.y | 0, q < .6 ? 2 : 1, q < .6 ? 2 : 1); }
      g.globalAlpha = 1;
    }
    function textos() {
      const f = MEDIANOCHE - Date.now(), ya = f <= 0, p2 = (n) => String(n).padStart(2, '0'), s = Math.ceil(f / 1000);
      if (ya !== antes) { tit.textContent = ya ? '¡Feliz Año Nuevo!' : 'Ya casi es Año Nuevo'; cuenta.classList.toggle('ya', ya); if (ya) cuenta.textContent = 'Salud, alegría y nuevas aventuras'; if (ya && antes === false && !quieto) for (let i = 0; i < 6; i++) lanzar(az(W * .1, W * .9), az(H * .06, H * .45)); antes = ya; }
      if (!ya) { const h = `${p2(Math.floor(s / 3600))}:${p2(Math.floor(s / 60) % 60)}:${p2(s % 60)}`; if (!cuenta.firstChild || !cuenta.lastChild.tagName) cuenta.replaceChildren(el('b', '', h), el('small', '', 'para la medianoche, hora del centro de México')); else cuenta.firstChild.textContent = h; }
    }
    medir(); textos(); const tt = setInterval(textos, 250); if (!quieto) raf = requestAnimationFrame(cuadro);
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !quieto) { t0 = performance.now(); raf = requestAnimationFrame(cuadro); } };
    const tecla = (e) => { if (e.key === 'Escape') { e.preventDefault(); cerrar(); } else if (e.key === 'Tab') { e.preventDefault(); b.focus(); } };
    const cerrar = () => { clearInterval(tt); window.removeEventListener('resize', medir); document.removeEventListener('visibilitychange', vis); document.removeEventListener('keydown', tecla); caja.classList.add('sale'); AX.vibrar(10); setTimeout(() => { cancelAnimationFrame(raf); caja.remove(); }, quieto ? 0 : 280); };
    window.addEventListener('resize', medir); document.addEventListener('visibilitychange', vis); document.addEventListener('keydown', tecla); b.addEventListener('click', cerrar, { once: true });
    caja.addEventListener('pointerdown', (e) => { if (quieto || e.target === b) return; const r = cv.getBoundingClientRect(); lanzar((e.clientX - r.left) / r.width * W, Math.min(H * .6, (e.clientY - r.top) / r.height * H)); });
    for (const ev of ['touchstart', 'touchmove']) caja.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });   // que no se abra el centro de control encima
    b.focus({ preventScroll: true });
  }
  function $(id) { return document.getElementById(id); }
})();
