// Base común de los juegos 3D: lienzo a pantalla completa, textos que flotan, pausa, sonido, música suave y calidad que se ajusta sola.
(() => {
  'use strict';
  const { el } = AX;
  const boton = (t, c, f) => { const b = el('button', c, typeof t === 'string' ? t : undefined); if (typeof t !== 'string') b.append(...[].concat(t)); b.type = 'button'; b.addEventListener('click', f); return b; };
  // Música generada: un compás de notas que se repite, muy bajita. Se apaga con el botón de sonido.
  const ESC = { mayor: [0, 2, 4, 7, 9], menor: [0, 3, 5, 7, 10] };
  function musica(o = {}) { const Son = window.Atrapagemas && Atrapagemas.Son; let t = 0, paso = 0, z = AX.rng(o.semilla || 5), fr = []; const nota = (n) => (o.base || 220) * Math.pow(2, n / 12), es = ESC[o.modo || 'mayor'];
    const frase = () => { let g = Math.floor(z() * 5); fr = Array.from({ length: 16 }, (_, i) => { if (z() < (i % 2 ? .62 : .25)) return null; g = Math.max(0, Math.min(9, g + Math.floor(z() * 5) - 2)); return es[g % 5] + 12 * Math.floor(g / 5); }); }; frase();
    return { paso(dt, activo) { if (!activo || !Son || Son.mudo() || !AX.leer('musica3d', true)) return; t -= dt; if (t > 0) return; t = (o.tiempo || .3); const i = paso % 16; if (paso % 64 === 63) frase(); const n = fr[i]; if (n !== null) Son.tono(nota(n + 12), .42, 'triangle', .016); if (i % 8 === 0) Son.tono(nota(es[[0, 3, 2, 3][Math.floor(paso / 8) % 4]] - 12), 1.5, 'sine', .03); if (o.ritmo && i % 4 === 0) Son.tono(90, .06, 'square', .012, 40); paso++; } }; }

  function escenario(cuerpo, clase, o = {}) {
    const cj = el('div', 'v3 ' + clase), cv = el('canvas', 'v3-cv'), tx = el('canvas', 'v3-letras'), hud = el('div', 'v3-hud'), velo = el('div', 'v3-velo'); cj.append(cv, tx, hud, velo); cuerpo.append(cj); velo.hidden = true;
    const V = Voxel.crear(cv, { lejos: o.lejos }), g = tx.getContext('2d'), Son = window.Atrapagemas && Atrapagemas.Son; let E = Voxel.escala(), W = 300, H = 500, vivo = true, raf = 0, ult = 0, lentos = 0, cuenta = 0, textos = [], tope = 1 / (o.fps || 60) - .004;
    const medir = () => { W = Math.max(200, cj.clientWidth); H = Math.max(300, cj.clientHeight); V.tamano(Math.round(W * E), Math.round(H * E)); const d = Math.min(2, window.devicePixelRatio || 1); tx.width = W * d; tx.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); if (S.alMedir) S.alMedir(W, H); };
    const S = {
      cj, cv, V, hud, velo, g, boton, Son, get W() { return W; }, get H() { return H; }, get E() { return E; },
      son: (f, d, t = 'triangle', v = .05, f2 = 0, r = 0) => { if (Son && !Son.mudo()) Son.tono(f, d, t, v, f2, r); },
      // texto que sube desde un punto del mundo
      flota(t, p, c = '#ffffff', tam = 17, vida = 1.1) { if (textos.length > 26) textos.shift(); textos.push({ t, p, c, tam, v: vida, v0: vida, y: 0 }); },
      cartel(t, c = '#ffe08a', tam = 30, vida = 1.6, sub = '') { textos = textos.filter((x) => x.p); textos.push({ t, c, tam, v: vida, v0: vida, y: 0, sub }); },
      enCartel: () => textos.some((x) => !x.p && x.v > .15),
      pintaTextos(dt) { g.clearRect(0, 0, W, H); for (const x of textos) { x.v -= dt; x.y += dt * 34; let a = W / 2, b = H * .27; if (x.p) { const q = V.aPantalla(x.p[0], x.p[1], x.p[2]); if (q[2] < 0) continue; a = Math.max(30, Math.min(W - 30, q[0] * W)); b = q[1] * H - x.y; } const e = x.p ? 1 : Math.min(1, (x.v0 - x.v) * 7), k = x.p ? 1 : .6 + .4 * e; g.globalAlpha = Math.max(0, Math.min(1, x.v * 2.6)); g.font = `800 ${x.tam * k}px Figtree, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = Math.max(3, x.tam * .2); g.strokeStyle = 'rgba(16,8,22,.85)'; g.strokeText(x.t, a, b); g.fillStyle = x.c; g.fillText(x.t, a, b); if (x.sub) { g.font = '700 15px Figtree, sans-serif'; g.lineWidth = 3.5; g.strokeText(x.sub, a, b + 24); g.fillStyle = '#ffffff'; g.fillText(x.sub, a, b + 24); } } g.globalAlpha = 1; textos = textos.filter((x) => x.v > 0); },
      limpiaTextos() { textos = []; },
      menu(clase2, ...hijos) { velo.replaceChildren(); const m = el('div', 'ag-menu v3-menu ' + (clase2 || '')); m.append(...hijos.filter(Boolean)); velo.append(m); velo.hidden = false; velo.scrollTop = 0; return m; }, cierra() { velo.hidden = true; velo.replaceChildren(); },
      botonSon() { const b = boton(Son && Son.mudo() ? '♪̸' : '♪', 'v3-mini', () => { if (Son) b.textContent = Son.alternar() ? '♪̸' : '♪'; }); b.setAttribute('aria-label', 'Sonido'); return b; },
      corre(f) { const b = (t) => { if (!vivo) return; raf = requestAnimationFrame(b); if (ult && (t - ult) / 1000 < tope) return; const real = ult ? (t - ult) / 1000 : .016; ult = t; if (document.hidden || V.perdido) return; f(Math.min(.05, real), t / 1000); if (real > .03 && real < .2 && tope < .025) lentos++; if (++cuenta >= 90) { if (lentos > 40 && E > .8) { E = Math.max(.75, E * .8); medir(); } cuenta = lentos = 0; } }; raf = requestAnimationFrame(b); },
      ritmo(n) { tope = 1 / n - .004; }, calidad() { return E; }, destruir() { vivo = false; cancelAnimationFrame(raf); ro.disconnect(); V.destruir(); }
    };
    const ro = new ResizeObserver(() => { if (vivo && (cj.clientWidth !== W || cj.clientHeight !== H)) medir(); }); ro.observe(cj); medir(); return S;
  }
  window.Juego3D = { escenario, musica, boton, hay: () => Voxel.hay() };
})();
