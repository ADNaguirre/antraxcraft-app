// El Montacargas: pantalla del juego. Reglas en montacargas_motor.js, dibujo en montacargas_arte.js y sonido en montacargas_audio.js.
// Nivel de susto, volúmenes, álbum y récords en localStorage "antrax.montacargas".
(() => {
  'use strict';
  const { el } = AX, M = window.MotorMontacargas, Arte = window.ArteMontacargas, LW = 300, PANEL = 104;
  const base = () => ({ modo: 'leves', vol: { ambiente: .8, efectos: .9, sustos: .8 }, luces: true, viajes: 0, mejor: 0, salvados: 0, album: [], perfecto: 0, pisos: 0, partidas: 0, tut: {} });
  const leer = () => { const d = AX.leer('montacargas', null) || {}, b = base(); return Object.assign(b, d, { vol: Object.assign(b.vol, d.vol) }); }, guardar = (d) => AX.guardar('montacargas', d);
  const NIVEL = {
    todas: { t: 'Todas las edades', d: 'Con más luz, criaturas graciosas y sonidos suaves. Tres vidas.', luz: 1.15, amb: 2.2 },
    leves: { t: 'Sustos leves', d: 'Oscuro y con tensión, sin caras de golpe. Dos vidas.', luz: .9, amb: 1.2 },
    terror: { t: 'Más terror', d: 'Apagones, susurros, gritos fuertes y caras de golpe. Una sola vida.', luz: .68, amb: .8 }
  };
  const FRASE = ['¡Gracias por esperar!', '¿Hay lugar para alguien más?', '¡Qué bueno verte!', 'Llevo horas aquí abajo.', '¿Ya vamos hacia arriba?', 'Mi lámpara casi se apaga.'];
  const RARA = ['Soy una persona.', 'Hueles a superficie.', 'No cierres. No cierres.', '¿Cuántos van ahí dentro?', 'Ya casi. Ya casi.', 'Tengo hambre. De pan.'];
  const HUYE = ['¡Viene detrás de mí!', '¡Cierra en cuanto entre!', '¡Ya casi llego!'];
  const AYUDA = { persona: 'Es una persona. Espera a que entre y cierra.', impostor: 'Algo no cuadra. ¡Cierra antes de que entre!', perseguida: '¡La persiguen! Cierra en cuanto entre.', vacio: 'No hay nadie. Cierra y sigue.' };
  const corta = (n) => (n < 0 ? '−' + -n : String(n));

  function crear(cuerpo, marco) {
    const LH = AX.alturaLogica(cuerpo, LW), LV = LH - PANEL, Son = window.Atrapagemas ? window.Atrapagemas.Son : null, S = window.AudioMontacargas.crear();
    const cv = el('canvas', 'atrapa-cv'), E = Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio || 1))); cv.width = LW * E; cv.height = LH * E; const g = cv.getContext('2d'); g.scale(E, E);
    const cj = el('div', 'atrapa montacargas'); cj.append(cv); cuerpo.append(cj); AX.ajustarCaja(cj, cv, cuerpo, LW, LH);
    const boton = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; b.addEventListener('click', f); return b; };
    const panel = el('div', 'mo-panel'), gente = el('div', 'mo-gente'), bCerrar = el('button', 'mo-cerrar', 'Cerrar'); panel.style.height = PANEL / LH * 100 + '%'; bCerrar.type = 'button'; gente.setAttribute('aria-label', 'Personas a bordo'); panel.append(gente, bCerrar); panel.hidden = true; cj.append(panel);
    const voz = el('div', 'mo-voz'); voz.setAttribute('aria-live', 'polite'); cj.append(voz);
    const velo = el('div', 'atrapa-velo ag-velo'); cj.append(velo);
    const bSon = el('button', 'ag-mini cd-son mo-son', Son && Son.mudo() ? '♪̸' : '♪'); bSon.type = 'button'; bSon.setAttribute('aria-label', 'Sonido'); bSon.hidden = true; cj.append(bSon);
    let datos = leer(), W = window.Aero && Aero.nivel && Aero.nivel() === 1 ? 140 : 180, esc = Arte.escena(LW, LV, W), J = null, vivo = true, raf = 0, ult = 0, acum = 0, tiro = 0, sac = 0, pausado = false, tex = [], ayuda = '', apagon = 0, titila = 0, prox = 3, pasoS = 0, pasoB = 0, frase = null, lento = 0, cuadros = 0, visto = 0, amanece = 0, golpeS = 0, sonoSusto = false, saliendo = false;
    const flash = () => datos.luces && !AX.reducido();
    const ajustaSon = () => S.ajustar(datos.modo, datos.vol, Son ? Son.volumen() : 1, Son ? Son.mudo() : false);
    const alVolver = () => { ult = 0; if (document.hidden) { S.pausa(true); if (J && !J.fin && velo.hidden) pausa(); } else if (!pausado) S.pausa(false); };
    document.addEventListener('visibilitychange', alVolver);

    function letrero(t, x, y, tam, c, al = 'center') { g.font = `700 ${tam}px Figtree, sans-serif`; g.textAlign = al; g.lineWidth = 3.5; g.strokeStyle = 'rgba(8,4,10,.88)'; g.lineJoin = 'round'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); }
    const flota = (t, c = '#ffffff', s = 17, v = 1.5) => { tex = tex.filter((x) => x.v > 0).slice(-1); for (const x of tex) x.y -= 24; tex.push({ t, c, s, v, y: LV * .3 }); };
    const ramp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

    function escenaActual() {
      const N = NIVEL[datos.modo], f = J.fase, v = J.v, t = J.t, o = { zona: J.zona(), tiro, llega: 0, sale: 0, reja: 0, lam: 1, amb: N.amb, farol: N.luz };
      if (f === 'viaje') o.llega = ramp((t - (M.T.viaje - 1)) / 1); else o.llega = 1; if (f === 'viaje' && t < M.T.viaje - 1) o.llega = 0;
      if (f === 'abre') o.reja = ramp(t / M.T.abre); else if (f === 'visita' || f === 'susto') o.reja = 1; else if (f === 'cierra') { o.reja = 1 - Math.min(1, t / M.T.cierra); o.sale = Math.max(0, (t - M.T.cierra) / .55) ** 2; }
      o.farol *= .95 + Math.sin(visto * 7.3) * .02 + Math.sin(visto * 17.1) * .02; if (titila > 0 && flash()) o.farol *= Math.floor(titila * 9) % 2 ? .45 : .85; if (apagon > 0) { const k = Math.min(1, apagon * 5, (apagon > .55 ? .8 - apagon : 1) * 5); o.farol *= 1 - .88 * Math.max(0, k); o.lam *= 1 - .6 * Math.max(0, k); }
      const gr = datos.modo === 'todas';
      if (v && v.quien && !(v.dentro && f !== 'susto')) { const z = Math.max(1.45, v.z), par = v.defecto === 'parpadeo' && f !== 'viaje' && (v.z < 6.4 && v.z > 5.4 || v.z < 3.6 && v.z > 2.9 || v.estado === 'duda' && v.td > .3 && v.td < .5); o.persona = { q: v.quien, d: v.defecto, f: v.paso * .62, z, x: v.x, quieto: v.estado === 'duda' || f !== 'visita', t: visto, habla: v.estado === 'duda' && Math.floor(visto * 9) % 2, negro: par, mira: Math.sin(visto * .8) }; if (par) o.farol *= .55; }
      if (v && v.tipo === 'perseguida' && f !== 'viaje') o.hondo = { z: Math.max(1.6, v.mz), f: visto * .7, gracioso: gr, x: (v.frase % 2 ? 1 : -1) * .55 + Math.sin(visto * 3) * .1 }; if (v && v.hondo !== null && v.hondo !== undefined) o.hondo = { z: Math.max(1.6, v.hondo), f: visto * .7, gracioso: gr };
      else if (v && v.tipo === 'vacio' && v.senuelo === 1 && !gr && (f === 'visita' || f === 'abre') && v.t < v.espera - .6) o.hondo = { z: 12.6, f: 0, x: .3 };
      if (f === 'susto') {
        const s = t - .3; if (s < 0) { o.farol *= .16; o.lam = .25; } else {
          o.persona = v.atacante === 'impostor' && !gr && s < .12 ? Object.assign(o.persona || {}, { negro: true }) : null; o.farol = N.luz * (gr ? 1.2 : 1);
          if (datos.modo === 'terror') { o.hondo = null; o.cara = { t: Math.min(1, s / 1.15), sx: Math.sin(visto * 61) * 3.5, sy: Math.cos(visto * 53) * 3 }; } else o.hondo = { z: Math.max(gr ? 1.55 : 1.2, 2.3 - s * 6), f: visto * 1.6, gracioso: gr, x: Math.sin(visto * 30) * .03 };
        }
      }
      return o;
    }
    function cielo(k) {                                                    // amanecer de la superficie
      const H = LV, d = g.createLinearGradient(0, 0, 0, H); d.addColorStop(0, '#3a5fb0'); d.addColorStop(.45, '#f0a070'); d.addColorStop(.7, '#ffdf9a'); g.fillStyle = d; g.fillRect(0, 0, LW, H);
      const y = H * (.72 - .16 * k), q = g.createRadialGradient(LW / 2, y, 0, LW / 2, y, 170); q.addColorStop(0, 'rgba(255,250,210,.95)'); q.addColorStop(.22, 'rgba(255,236,160,.6)'); q.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = q; g.fillRect(0, 0, LW, H); g.fillStyle = '#fffbe0'; g.fillRect(LW / 2 - 18, y - 18, 36, 36);
      for (const [c, a, b, s] of [['#8a6a90', .66, 22, 9], ['#4d6a58', .74, 16, 5], ['#2f5a34', .84, 9, 3]]) { g.fillStyle = c; for (let x = 0; x < LW; x += 6) { const h = H * a - Math.round((Math.sin(x / 31 * s / 4 + s) + Math.sin(x / 17 + s * 2) * .5) * b / 6) * 6; g.fillRect(x, h, 6, H - h); } }
      if (J && J.salvados.length) { const n = J.salvados.length; J.salvados.forEach((p, i) => { const r = p._c || (p._c = Arte.retrato(p, null, true)), w = 46, x = LW / 2 + (i - (n - 1) / 2) * Math.min(24, 240 / n) - w / 2, h = w * r.height / r.width; g.drawImage(r, x, H * .97 - h + (i % 2) * 6 - Math.abs(Math.sin(visto * 5 + i)) * 4, w, h); }); }
      if (k < 1) { g.fillStyle = `rgba(255,248,226,${1 - k})`; g.fillRect(0, 0, LW, H); }
    }
    function dibujar() {
      g.setTransform(E, 0, 0, E, 0, 0); g.globalAlpha = 1; g.fillStyle = '#0a070d'; g.fillRect(0, 0, LW, LH);
      if (!J) { g.imageSmoothingEnabled = false; g.drawImage(esc.pintar({ zona: 1, tiro, llega: 0, reja: 0, farol: .8, lam: 1, amb: 1 }), 0, 0, LW, LV); return; }
      if (amanece > 0) cielo(Math.min(1, amanece / 2.4));
      else {
        const a = performance.now(), o = escenaActual(), im = esc.pintar(o); g.save(); if (sac > 0) g.translate((Math.random() - .5) * sac * 12, (Math.random() - .5) * sac * 12); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, LW, LV); g.imageSmoothingEnabled = true; g.restore(); g.fillStyle = '#0a070d'; g.fillRect(0, LV, LW, PANEL);
        lento += performance.now() - a; if (++cuadros === 45) { if (lento / 45 > 24 && W > 110) { W = Math.round(W * .78); const z = J.zona(); esc = Arte.escena(LW, LV, W); esc.tunel(z, J.parada + 11); } cuadros = 0; lento = 0; }
        if (J.fase === 'susto') { const s = J.t - 1.35; if (s > 0) { g.fillStyle = `rgba(4,2,6,${Math.min(1, s * 2.4)})`; g.fillRect(0, 0, LW, LV); } if (s > .15) { letrero(J.vidas > 0 ? (J.sellevo ? 'Se llevó a alguien' : 'Escapaste por poco') : 'Te alcanzó', LW / 2, LV * .45, 25, '#ffb49a'); if (J.vidas > 0) letrero(J.vidas === 1 ? 'Te queda 1 vida' : `Te quedan ${J.vidas} vidas`, LW / 2, LV * .45 + 26, 16, '#ffffff'); } if (datos.modo === 'todas' && J.t > .3 && s < 0) letrero('¡Bu!', LW / 2, LV * .3, 54, '#ffe08a'); }
      }
      const y = esc.te / 2 + 1; letrero(amanece > 0 ? 'Superficie' : (J.sinfin ? 'Parada ' + (J.parada + 1) : 'Nivel ' + corta(J.nivel())), 22, y + 5, 16, '#ffd98a', 'left'); if (!(amanece > 0)) { const x = 30 + g.measureText(J.sinfin ? 'Parada ' + (J.parada + 1) : 'Nivel ' + corta(J.nivel())).width, Z = Arte.ZONAS[J.zona()]; letrero(Z.n, x, y + 5, 14, Z.c, 'left'); }
      for (let i = 0; i < J.vidasMax; i++) { const x = LW - 58 - i * 17, on = i < J.vidas; g.fillStyle = '#1a141c'; g.fillRect(x - 6, y - 8, 12, 16); g.fillStyle = on ? '#ffb040' : '#4a3c40'; g.fillRect(x - 4, y - 6, 8, 12); if (on) { g.fillStyle = '#fff2c0'; g.fillRect(x - 2, y - 3, 4, 7); } }
      if (!J.sinfin) { const p = J.parada / M.PARADAS; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(8, esc.te + 8, 4, LV - esc.te - 20); g.fillStyle = '#ffb040'; const h = (LV - esc.te - 20) * p; g.fillRect(8, LV - 12 - h, 4, h); }
      if (frase && J.fase === 'visita' && J.v && !J.v.dentro) { const c = esc.centro(), z = Math.max(1.5, J.v.z), yy = Math.max(esc.te + 30, c.cy + (1.5 - 2.12) / z * c.F - 9); g.font = '600 14.5px Figtree, sans-serif'; const w = g.measureText(frase).width + 20, x = Math.max(16, Math.min(LW - 16 - w, LW / 2 - w / 2)); g.fillStyle = 'rgba(250,244,230,.95)'; g.beginPath(); if (g.roundRect) g.roundRect(x, yy - 24, w, 27, 8); else g.rect(x, yy - 24, w, 27); g.fill(); g.fillRect(LW / 2 - 4, yy + 2, 8, 6); g.fillStyle = '#241a22'; g.textAlign = 'center'; g.fillText(frase, x + w / 2, yy - 5.5); }
      for (const t of tex) { g.globalAlpha = Math.min(1, t.v * 2.4); letrero(t.t, LW / 2, t.y, t.s, t.c); } g.globalAlpha = 1;
      if (ayuda && (J.fase === 'visita' || J.fase === 'abre')) { g.fillStyle = 'rgba(10,6,14,.82)'; g.fillRect(12, LV - 42, LW - 24, 30); g.font = '600 13.5px Figtree, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffe6b0'; g.fillText(ayuda, LW / 2, LV - 22); }
    }
    function tablero() { gente.replaceChildren(); const n = J ? J.salvados : [], ver = J && J.sinfin ? n.slice(-12) : n; for (let i = 0; i < 12; i++) { const c = el('span', 'mo-cara' + (ver[i] ? ' va' : '')); if (ver[i]) c.append(Arte.retrato(ver[i], null)); gente.append(c); } marco.info(`${J.puntos} puntos`); }
    const estadoBoton = () => { const si = J && J.fase === 'visita'; bCerrar.classList.toggle('lista', !!si); bCerrar.setAttribute('aria-disabled', String(!si)); };

    function sucesos() {
      for (const e of J.sacar()) {
        const v = J.v;
        if (e.e === 'viaje') { frase = null; ayuda = ''; esc.sinTunel(); if (!saliendo) S.motor(true); saliendo = false; J._t = false; estadoBoton(); }
        else if (e.e === 'abre') { S.motor(false); S.reja(true); sac = .18; if (!datos.tut[v.tipo]) ayuda = AYUDA[v.tipo]; if (v.tipo === 'vacio' && v.senuelo === 2) S.susurro(); }
        else if (e.e === 'visita') { estadoBoton(); pasoS = pasoB = 0; if (datos.modo === 'terror' && Math.random() < .3 && v.tipo !== 'perseguida') setTimeout(() => { if (vivo && J && J.fase === 'visita') { apagon = .8; S.chasquido(); } }, 500 + Math.random() * 900); else if (Math.random() < (datos.modo === 'todas' ? .12 : .35)) { titila = .5; S.chasquido(); } }
        else if (e.e === 'habla') { const raro = v.tipo === 'impostor', d = raro ? M.DEFECTOS.find((x) => x[0] === v.defecto)[3] : 0; frase = v.volvio ? 'Me dejaste atrás.' : v.defecto === 'gemelo' && v.frase % 2 ? 'Yo llegué primero.' : raro && (d < 3 || v.frase % 2) ? RARA[v.frase] : FRASE[v.frase]; S.habla(v.quien.voz, raro); voz.textContent = frase; }
        else if (e.e === 'entro') { S.paso(1.2, 0); frase = null; }
        else if (e.e === 'hondo') { S.hondo(); flota('¡Algo viene!', '#ff9a7a', 21, 1.2); }
        else if (e.e === 'cierra') { S.reja(false); AX.vibrar(18); estadoBoton(); sac = .22; saliendo = true; frase = null; if (v) datos.tut[v.tipo] = 1; setTimeout(() => { if (vivo && J && J.fase === 'cierra') S.motor(true); }, 380); }
        else if (e.e === 'salvado') { flota(e.corre ? `¡Por poco! +${e.p}` : `A salvo +${e.p}`, '#b8f59a'); S.bien(); tablero(); }
        else if (e.e === 'nadie') flota(`+${e.p}`, '#ffffff', 15, 1);
        else if (e.e === 'descubierto') { const d = M.DEFECTOS.find((x) => x[0] === e.d), nuevo = !datos.album.includes(e.d); if (nuevo) { datos.album.push(e.d); guardar(datos); } flota(`${nuevo ? '¡Nuevo! ' : ''}${d[1]} +${e.p}`, nuevo ? '#ffd36a' : '#d8c8ff'); S.descubre(); tablero(); if (datos.modo !== 'todas') golpeS = .3; }
        else if (e.e === 'perdido') { flota('Dejaste a alguien atrás', '#ff9a8a', 17, 1.8); S.pena(); }
        else if (e.e === 'susto') { estadoBoton(); frase = null; ayuda = ''; tex = []; sonoSusto = false; S.susto(.28); }
        else if (e.e === 'superficie') { S.motor(false); S.tension(0); if (J.gano) { amanece = .01; S.salida(); } }
        else if (e.e === 'fin') terminar();
      }
    }
    function vida(dt) {                                                     // sonidos, luces y peligro
      const f = J.fase, v = J.v; titila = Math.max(0, titila - dt); apagon = Math.max(0, apagon - dt);
      if (golpeS > 0 && (golpeS -= dt) <= 0) { sac = .5; AX.vibrar(30); }
      if (f === 'viaje' || f === 'cierra' && J.t > M.T.cierra) { const fr = f === 'viaje' ? Math.min(1, (M.T.viaje - J.t) * 1.6) : 1; tiro += dt * 260 * Math.max(.05, fr); if (f === 'viaje' && !J._t && J.t > .06 && v) { esc.tunel(J.zona(), J.parada * 7 + 11 + Math.floor(v.x * 1000)); J._t = true; } }
      if (f === 'viaje' && datos.modo === 'terror' && (prox -= dt) < 0) { prox = 7 + Math.random() * 9; if (J.t < 1.4) { S.golpe(); sac = .6; titila = .5; AX.vibrar(35); } else S.susurro(); }
      if (f === 'susto' && !sonoSusto && J.t > .3) { sonoSusto = true; sac = datos.modo === 'todas' ? .4 : datos.modo === 'leves' ? .8 : 1.1; AX.vibrar(datos.modo === 'terror' ? [90, 40, 160] : 60); }
      if (f === 'visita' && v && v.tipo === 'perseguida' && !frase && !v.dentro && v.z < 7.5) { frase = HUYE[v.frase % 3]; voz.textContent = frase; S.habla(v.quien.voz + .4, false); }
      let x = .22; if (f === 'visita' && v) {
        x = .3 + (1 - v.z / M.Z0) * .35;
        if (v.quien && !v.dentro && v.estado === 'camina' && v.paso - pasoS > (v.tipo === 'perseguida' ? 1.15 : .8)) { pasoS = v.paso; if (v.defecto !== 'flota') S.paso(v.z, v.x, v.defecto === 'patas' ? 'patas' : v.tipo === 'perseguida' ? 'corre' : ''); }
        const zb = v.tipo === 'perseguida' ? v.mz : v.hondo; if (zb !== null && zb !== undefined) { x = 1; if ((pasoB -= dt) <= 0) { pasoB = .24; S.bestia(zb); if (datos.modo !== 'todas') sac = Math.max(sac, .3 / Math.max(1.6, zb)); } }
      } S.tension(x); S.paso_tiempo(dt, f === 'viaje');
    }
    function bucle(t) {
      if (!vivo) return; raf = requestAnimationFrame(bucle); const dt = Math.min(.05, ult ? (t - ult) / 1000 : .016); ult = t; if (document.hidden) return; visto += dt; acum += dt;
      if (J && !pausado) { if (!J.fin) { J.paso(dt); sucesos(); if (J && !J.fin) vida(dt); } else if (amanece > 0) amanece += dt; sac = Math.max(0, sac - dt * 1.6); for (const x of tex) { x.v -= dt; x.y -= 9 * dt; } tex = tex.filter((x) => x.v > 0); }
      else if (!J) tiro += dt * 60;
      if (acum > .031 && (velo.hidden || !J)) { acum = 0; dibujar(); }
    }
    function empezar(sinfin) { datos = leer(); ajustaSon(); S.abrir(); S.pausa(false); esc.sinTunel(); saliendo = false; J = M.crear({ modo: datos.modo, sinfin, semilla: (Date.now() ^ Math.random() * 1e9) >>> 0 }); amanece = 0; pausado = false; tex = []; sac = 0; apagon = titila = golpeS = 0; ayuda = ''; velo.hidden = true; panel.hidden = false; bSon.hidden = false; tablero(); estadoBoton(); }
    function pausa() { pausado = true; S.pausa(true); velo.replaceChildren(); const m = el('div', 'ag-menu ag-fin mo-fin'); m.append(el('h3', '', 'En pausa'), el('p', 'ag-sub', 'El elevador te espera.'), boton('Seguir', 'btn-madera', () => { velo.hidden = true; pausado = false; ult = 0; S.pausa(false); }), boton('Menú', 'btn-vidrio', menu)); velo.append(m); velo.hidden = false; bSon.hidden = true; }

    function terminar() {
      const p = J.puntos, fin = J, record = fin.sinfin ? fin.parada > datos.pisos : p > datos.mejor; datos.partidas++; datos.salvados += fin.rescatados; if (fin.sinfin) datos.pisos = Math.max(datos.pisos, fin.parada); else { datos.mejor = Math.max(datos.mejor, p); if (fin.gano) datos.viajes++; if (fin.gano && fin.salvados.length >= M.PERSONAS) datos.perfecto++; } guardar(datos); estadoBoton(); S.motor(false); if (window.Trofeos) setTimeout(() => Trofeos.revisar(), 0);
      setTimeout(() => {
        if (!vivo || J !== fin) return; velo.replaceChildren(); bSon.hidden = true; const m = el('div', 'ag-menu ag-fin mo-fin'), e = fin.estrellas(), fila = el('div', 'mo-fila');
        for (const q of fin.salvados.slice(-12)) fila.append(Arte.retrato(q, null));
        const tit = fin.sinfin ? (record ? '¡Nuevo récord!' : 'Fin del recorrido') : fin.gano ? (e === 3 ? '¡Nadie se quedó abajo!' : 'Llegaste a la superficie') : fin.solo ? 'Subiste con muy poca gente' : 'La mina te atrapó';
        m.append(el('h3', '', tit)); if (fin.gano) { const s = el('div', 'mo-estrellas'); for (let i = 0; i < 3; i++) s.append(el('span', i < e ? 'on' : '', '★')); s.setAttribute('aria-label', `${e} de 3 estrellas`); m.append(s); }
        m.append(el('div', 'ag-puntos', String(p)), el('p', 'ag-sub', fin.sinfin ? `Pasaste ${fin.parada} paradas y rescataste a ${fin.rescatados}. Tu récord: ${datos.pisos} paradas.` : `Salvaste a ${fin.salvados.length} de ${M.PERSONAS} y descubriste ${fin.detectados} ${fin.detectados === 1 ? 'impostor' : 'impostores'}.${fin.solo ? ` Necesitas llegar con ${M.MINIMO} o más.` : ''}`));
        if (fila.childNodes.length) m.append(fila); if (fin.v && fin.v.atacante === 'impostor' && fin.vidas <= 0) { const d = M.DEFECTOS.find((x) => x[0] === fin.v.defecto), k = el('div', 'mo-pista'); k.append(Arte.retrato(fin.v.quien, d[0], true)); const q = el('div'); q.append(el('b', '', `Era: ${d[1]}`), el('span', '', d[2])); k.append(q); m.append(k); }
        m.append(boton('Jugar otra vez', 'btn-madera', () => empezar(fin.sinfin)), boton('Menú', 'btn-vidrio', menu)); velo.append(m); velo.hidden = false; velo.scrollTop = 0; if (fin.gano || record && fin.sinfin) { const r = cv.getBoundingClientRect(); AX.confeti(r.left + r.width / 2, r.top + 90); }
      }, fin.gano ? 3600 : 500);
    }
    function opciones(alElegir) {
      const c = el('div', 'mo-niveles'); c.setAttribute('role', 'radiogroup'); c.setAttribute('aria-label', 'Nivel de susto');
      for (const k of ['todas', 'leves', 'terror']) { const b = el('button', 'mo-nivel' + (datos.modo === k ? ' on' : '')); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(datos.modo === k)); b.append(el('b', '', NIVEL[k].t), el('span', '', NIVEL[k].d)); b.addEventListener('click', () => { datos.modo = k; guardar(datos); ajustaSon(); alElegir(k); }); c.append(b); } return c;
    }
    function ajustes() {
      velo.replaceChildren(); const m = el('div', 'ag-menu mo-ajustes'); m.append(el('h3', '', 'Ajustes'), el('p', 'mo-sub', 'Nivel de susto'), opciones(ajustes), el('p', 'mo-sub', 'Volumen'));
      const prueba = { ambiente: () => S.susurro(), efectos: () => S.reja(false), sustos: () => S.susto(.1) };
      for (const [k, t] of [['ambiente', 'Ambiente'], ['efectos', 'Puertas, pasos y voces'], ['sustos', 'Sustos']]) { const f = el('label', 'mo-vol'), r = el('input'); r.type = 'range'; r.min = 0; r.max = 1; r.step = .05; r.value = datos.vol[k]; r.addEventListener('change', () => { datos.vol[k] = Number(r.value); guardar(datos); ajustaSon(); if (S.abrir()) prueba[k](); }); f.append(el('span', '', t), r); m.append(f); }
      const l = el('label', 'mo-vol mo-luz'), c = el('input'); c.type = 'checkbox'; c.checked = datos.luces; c.addEventListener('change', () => { datos.luces = c.checked; guardar(datos); }); l.append(el('span', '', 'Luces que parpadean'), c); m.append(l, el('p', 'ag-sub', 'Suelta cada barra para oír una prueba. Con audífonos se siente más, pero empieza con volumen bajo.'), boton('Listo', 'btn-madera', menu)); velo.append(m); velo.hidden = false;
    }
    function album() {
      velo.replaceChildren(); const m = el('div', 'ag-menu'), r = el('div', 'mo-album'); m.append(el('h3', '', 'Impostores'), el('p', 'ag-sub', `Descubriste ${datos.album.length} de ${M.CLAVES.length}. Aparecen aquí cuando les cierras la reja.`));
      M.DEFECTOS.forEach((d, i) => { const si = datos.album.includes(d[0]), f = el('figure', si ? '' : 'no'), z = M.azar(i * 31 + 5), n = (k) => Math.floor(z() * k), q = { ropa: n(7), cabeza: [3, 1, 3, 5][n(4)], piel: n(6), pelo: n(6), cosa: d[0] === 'azul' ? 1 : 0, barba: false, sena: 0 }; f.append(Arte.retrato(q, d[0], true), el('figcaption', '', si ? d[1] : '???'), el('small', '', si ? d[2] : ['', 'Fácil de notar', 'Mira con cuidado', 'Muy bien escondido'][d[3]])); r.append(f); });
      m.append(r, boton('Volver', 'btn-vidrio', menu)); velo.append(m); velo.hidden = false; velo.scrollTop = 0;
    }
    function menu() {
      J = null; pausado = false; datos = leer(); S.motor(false); S.pausa(true); marco.info(''); bSon.hidden = true; panel.hidden = true; velo.replaceChildren(); velo.hidden = false; const m = el('div', 'ag-menu mo-menu');
      m.append(el('h3', '', 'El Montacargas'), el('p', 'ag-sub', 'La mina se derrumba y el elevador sube. Deja entrar a la gente y cierra la reja antes de que entre algo que no es humano. Si la dejas abierta de más, algo viene del fondo.'), opciones(menu), boton('Subir', 'btn-madera', () => empezar(false)));
      if (datos.viajes > 0) m.append(boton(datos.pisos ? `Sin fin: récord de ${datos.pisos} paradas` : 'Sin fin', 'btn-vidrio', () => empezar(true))); const f = el('div', 'mo-dos'); f.append(boton(`Impostores ${datos.album.length}/${M.CLAVES.length}`, 'btn-vidrio', album), boton('Ajustes', 'btn-vidrio', ajustes)); m.append(f, el('p', 'ag-tot', datos.mejor ? `Récord: ${datos.mejor} puntos. Has rescatado a ${datos.salvados}.` : 'Llega a la superficie para abrir el modo sin fin.')); velo.append(m); velo.scrollTop = 0;
    }
    const pulsa = (e) => { if (e) e.preventDefault(); if (J && !pausado && velo.hidden && !J.cerrar() && J.fase !== 'fin') { bCerrar.classList.remove('no'); void bCerrar.offsetWidth; bCerrar.classList.add('no'); } };
    bCerrar.addEventListener('pointerdown', pulsa); bCerrar.addEventListener('contextmenu', (e) => e.preventDefault()); bCerrar.addEventListener('click', (e) => { if (e.detail === 0) pulsa(e); });
    const tecla = (e) => { if ((e.key === ' ' || e.key === 'Enter') && J && velo.hidden && !e.repeat) pulsa(e); }; window.addEventListener('keydown', tecla);
    bSon.addEventListener('click', () => { if (!Son) return; bSon.textContent = Son.alternar() ? '♪̸' : '♪'; ajustaSon(); if (S.abrir()) S.pausa(false); });
    menu(); raf = requestAnimationFrame(bucle);
    return { destruir() { vivo = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', tecla); document.removeEventListener('visibilitychange', alVolver); S.cerrar(); }, _J: () => J, _empezar: empezar, _menu: menu, _S: S, _album: album, _ajustes: ajustes };
  }
  window.Montacargas = {
    crear, resumen: () => { const d = leer(); return { viajesMonta: d.viajes, salvadosMonta: d.salvados, albumMonta: d.album.length, perfectoMonta: d.perfecto, pisosMonta: d.pisos }; },
    mejor: () => { const d = leer(); return d.mejor ? `${d.mejor} puntos, ${d.album.length}/16 impostores` : 'Sin jugar'; }
  };
})();
