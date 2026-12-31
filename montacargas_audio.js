// El Montacargas: sonido. Todo se genera aquí con Web Audio (sin archivos): viento, motor, reja, pasos, latidos, susurros y sustos.
// El volumen cambia solo: baja a casi nada antes de un susto y sube con el peligro. Un limitador evita picos que lastimen.
(() => {
  'use strict';
  const PRE = { todas: { amb: .5, susto: .8, tenso: .25 }, leves: { amb: .8, susto: .7, tenso: .7 }, terror: { amb: 1, susto: 1, tenso: 1 } };
  function crear(ctxDado) {
    let c = null, sal, amb, efe, sus, rev, ruidoB, lp, modo = 'leves', vol = { ambiente: .8, efectos: .9, sustos: .8 }, general = 1, tension = 0, motor = null, prox = 1.5, reloj = 0, fijos = [], lat = 0, mudo = false, dist;
    const G = (v, d) => { const g = c.createGain(); g.gain.value = v; if (d) g.connect(d); return g; };
    const ahora = () => c.currentTime;
    function abrir() {
      if (mudo) return false; if (c) { if (c.state === 'suspended' && c.resume) c.resume().catch(() => undefined); return true; }
      try { c = ctxDado || new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; }
      const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = .002; lim.release.value = .18; lim.connect(c.destination); sal = G(general, lim); amb = G(1, sal); efe = G(1, sal); sus = G(1, sal);
      const n = c.sampleRate * 2; ruidoB = c.createBuffer(1, n, c.sampleRate); const d = ruidoB.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const L = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, L, c.sampleRate); for (let k = 0; k < 2; k++) { const e = ir.getChannelData(k); let y = 0; for (let i = 0; i < L; i++) { const t = i / L, x = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6); y += (x - y) * (.75 - t * .6); e[i] = y; } }
      rev = c.createConvolver(); rev.buffer = ir; rev.connect(G(.75, sal));
      dist = c.createWaveShaper(); const cu = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cu[i] = Math.tanh(x * 5); } dist.curve = cu; dist.connect(sus); dist.connect(G(.35, rev));
      volumenes(); fondo(); return true;
    }
    function volumenes() { if (!c) return; const p = PRE[modo], t = ahora(); amb.gain.setTargetAtTime(vol.ambiente * p.amb, t, .1); efe.gain.setTargetAtTime(vol.efectos, t, .05); sus.gain.setTargetAtTime(vol.sustos * p.susto, t, .05); sal.gain.setTargetAtTime(general, t, .05); }
    // --- piezas ---
    function osc(tipo, f, t, dur, v, dest, f2, at = .005) { const o = c.createOscillator(), g = G(0, dest); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); o.start(t); o.stop(t + dur + .05); return o; }
    function soplo(t, dur, v, dest, tipo, f, q = 1, f2, at = .004) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = G(0, dest); s.buffer = ruidoB; s.loop = true; b.type = tipo; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b); b.connect(g); s.start(t, Math.random() * 1.8); s.stop(t + dur + .05); }
    const lado = (x, dest) => { if (!c.createStereoPanner) return dest; const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); p.connect(dest); return p; };
    // sale seco y con eco del túnel: entre más lejos, más eco
    const lejos = (k, dest, x = 0) => { const e = G(1), p = lado(x, dest); e.connect(G(1 - k * .75, p)); e.connect(G(.25 + k * .75, rev)); return e; };
    const metal = (t, f, v, dest, dur = .9) => [1, 2.76, 5.4, 8.93, 1.51].forEach((k, i) => osc('sine', f * k * (1 + Math.random() * .01), t, dur / (1 + i * .5), v / (1 + i * .7), dest));
    function voz(t, f, dur, v, dest, forma, ronca) { const o = c.createOscillator(), g = G(0), a = c.createBiquadFilter(), b = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * (.9 + Math.random() * .25), t + dur); a.type = b.type = 'bandpass'; a.frequency.value = forma[0]; b.frequency.value = forma[1]; a.Q.value = 6; b.Q.value = 8; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + dur * .25); g.gain.linearRampToValueAtTime(.0001, t + dur); o.connect(a); o.connect(b); a.connect(g); b.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .02); if (ronca) { const o2 = c.createOscillator(), g2 = G(v * .8, g); o2.type = 'sawtooth'; o2.frequency.value = f * .497; o2.connect(a); g2.gain.value = 0; o2.start(t); o2.stop(t + dur); } }
    const FORMAS = [[700, 1200], [420, 1900], [320, 2300], [500, 900], [340, 760]];
    // --- fondo continuo ---
    function fondo() {
      const t = ahora(), z = G(.0, amb); lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180; lp.connect(z); z.gain.setTargetAtTime(.22, t, 2);
      for (const [f, d] of [[41, -5], [41.4, 6], [61.6, 3], [82.6, -7]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(G(f > 60 ? .16 : .34, lp)); o.start(t); fijos.push(o); }
      const s = c.createBufferSource(), b = c.createBiquadFilter(), g = G(.05, amb), l = c.createOscillator(), l2 = c.createOscillator(); s.buffer = ruidoB; s.loop = true; b.type = 'bandpass'; b.frequency.value = 420; b.Q.value = 3.5; s.connect(b); b.connect(g); g.connect(G(.5, rev)); l.frequency.value = .07; l.connect(G(210, b.frequency)); l2.frequency.value = .11; l2.connect(G(.035, g.gain)); s.start(t); l.start(t); l2.start(t); fijos.push(s, l, l2); fondo.z = z;
      const o = c.createOscillator(), o2 = c.createOscillator(), mg = G(0, amb), mf = c.createBiquadFilter(), r = c.createBufferSource(), rf = c.createBiquadFilter(), tr = c.createOscillator(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 47; o2.frequency.value = 94.6; mf.type = 'lowpass'; mf.frequency.value = 320; o.connect(mf); o2.connect(G(.25, mf)); mf.connect(mg); r.buffer = ruidoB; r.loop = true; rf.type = 'bandpass'; rf.frequency.value = 900; rf.Q.value = .8; const rg = G(.12, mg); r.connect(rf); rf.connect(rg); tr.type = 'square'; tr.frequency.value = 9.5; tr.connect(G(.1, rg.gain)); for (const x of [o, o2, r, tr]) { x.start(t); fijos.push(x); } motor = { g: mg, o };
    }
    const S = {
      abrir, ctx: () => c, activo: () => !!c && !mudo,
      ajustar(m, v, g, callado) { modo = PRE[m] ? m : 'leves'; Object.assign(vol, v || {}); general = g ?? general; mudo = !!callado; if (c) { volumenes(); if (mudo) sal.gain.setTargetAtTime(0, ahora(), .02); } },
      motor(on) { if (!c) return; const t = ahora(); motor.g.gain.setTargetAtTime(on ? .19 : 0, t, on ? .35 : .12); motor.o.frequency.setTargetAtTime(on ? 47 : 28, t, .3); if (!on) { metal(t + .05, 128, .16, lejos(.4, efe)); soplo(t + .04, .25, .3, efe, 'lowpass', 240); } else { metal(t, 190, .07, lejos(.5, efe), .5); } },
      reja(abre) { if (!c) return; const t = ahora(), d = lejos(.3, efe); for (let i = 0; i < 8; i++) { const k = i / 8, x = t + (abre ? k * .62 : k * .3); soplo(x, .05, .2, d, 'bandpass', 2300 + Math.random() * 1300, 3); osc('square', 320 + Math.random() * 260, x, .03, .025, d); } const f = t + (abre ? .68 : .34); metal(f, abre ? 210 : 165, abre ? .12 : .24, d, abre ? .6 : 1.1); if (!abre) { osc('sine', 95, f, .22, .5, efe, 42); soplo(f, .1, .35, d, 'lowpass', 1400); } },
      paso(z, x, tipo) { if (!c) return; const t = ahora(), k = Math.min(1, z / 11), v = 1.05 / (1 + z * .3), d = lejos(k, efe, x); if (tipo === 'patas') { for (let i = 0; i < 4; i++) soplo(t + i * .035, .025, v * .8, d, 'highpass', 2600 + Math.random() * 1500); return; } osc('sine', 105 + Math.random() * 20, t, .09, v * .9, d, 55); soplo(t, .07, v * .6, d, 'lowpass', tipo === 'corre' ? 1500 : 900); soplo(t + .02, .05, v * .18, d, 'highpass', 3000); },
      bestia(z) { if (!c) return; const t = ahora(), v = Math.min(1.1, 2.6 / (1 + z)), d = lejos(Math.min(1, z / 12), sus), g = modo === 'todas'; if (g) { osc('triangle', 180, t, .14, v * .5, d, 420); return; } osc('sine', 62, t, .16, v, d, 34); soplo(t, .12, v * .7, d, 'lowpass', 520); if (Math.random() < .35) S.grune(v * .5, d); },
      grune(v = .4, dest) { if (!c) return; const t = ahora(), d = dest || lejos(.6, sus); for (const f of [58, 61.5, 87]) { const o = osc('sawtooth', f, t, .9, v * .35, d, f * .7, .12), l = c.createOscillator(); l.frequency.value = 23; l.connect(G(f * .16, o.frequency)); l.start(t); l.stop(t + 1); } },
      habla(vozN, raro) { if (!c) return; let t = ahora(); const f = (105 + vozN * 130) * (raro ? .72 : 1), d = lejos(.25, efe), n = 4 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const u = .09 + Math.random() * .07; voz(t, f * (1 + (Math.random() - .5) * (raro ? .05 : .3)), u, 1.05, d, FORMAS[Math.floor(Math.random() * 5)], raro); t += u + (raro ? .07 : .03); } },
      susurro() { if (!c) return; let t = ahora(), p = Math.random() < .5 ? -1 : 1; const d = lado(p * .85, amb), e = G(.5, rev); for (let i = 0; i < 9; i++) { const u = .07 + Math.random() * .12, F = FORMAS[i % 5], v = .16 * tension + .08; soplo(t, u, v, d, 'bandpass', F[1] * 1.4, 5, F[1] * 1.1, u * .4); soplo(t, u, v * .6, e, 'bandpass', F[0] * 1.5, 4, 0, u * .4); t += u + .03; } },
      gota() { if (!c) return; const t = ahora(), f = 900 + Math.random() * 900, d = lejos(1, amb, Math.random() * 1.6 - .8); osc('sine', f, t, .07, .22, d, f * 1.9); },
      cruje() { if (!c) return; let t = ahora(); const d = lejos(.7, amb, Math.random() * 1.6 - .8); for (let i = 0; i < 7; i++) { osc('sawtooth', 90 + Math.random() * 60, t, .05, .1, d, 70); t += .03 + Math.random() * .07; } },
      lamento() { if (!c) return; const t = ahora(), d = lejos(1, amb, Math.random() - .5); for (const k of [1, 1.012, 1.5]) { const o = osc('triangle', 310 * k, t, 3, .1, d, 190 * k, 1), l = c.createOscillator(); l.frequency.value = 5; l.connect(G(7, o.frequency)); l.start(t); l.stop(t + 3); } },
      golpe() { if (!c) return; const t = ahora(); for (let i = 0; i < 2 + (Math.random() * 2 | 0); i++) { const x = t + i * .28; metal(x, 92, .34, lejos(.35, sus), 1.3); osc('sine', 80, x, .3, .8, sus, 36); soplo(x, .12, .5, sus, 'lowpass', 900); } },
      chasquido() { if (!c) return; const t = ahora(); soplo(t, .03, .22, efe, 'highpass', 4200); osc('square', 60, t, .16, .06, efe); },
      latido() { if (!c) return; const t = ahora(), v = .18 + tension * .32; osc('sine', 58, t, .15, v, amb, 38); osc('sine', 52, t + .19, .17, v * .7, amb, 34); },
      // Antes del susto todo se calla; luego entra de golpe.
      silencio(s) { if (!c) return; const t = ahora(); amb.gain.cancelScheduledValues(t); amb.gain.setTargetAtTime(.01, t, .05); amb.gain.setTargetAtTime(vol.ambiente * PRE[modo].amb, t + s, .9); },
      susto(espera = .28) {
        if (!c) return; S.silencio(espera + 1.4); const t = ahora() + espera;
        if (modo === 'todas') { osc('triangle', 160, t, .5, .5, sus, 720); osc('square', 220, t + .12, .3, .12, sus, 90); [523, 440, 349].forEach((f, i) => osc('triangle', f, t + .5 + i * .14, .2, .22, sus)); return; }
        const F = modo === 'terror' ? 1 : .55; soplo(t, .9, .9 * F, dist, 'bandpass', 2400, .7, 700); soplo(t, .1, F, sus, 'highpass', 1800);
        for (const f of [622, 659, 698, 932, 1244, 1319]) { const o = osc('sawtooth', f * .8, t, 1.25, .13 * F, dist, f * 1.35, .012), l = c.createOscillator(); l.frequency.value = 27 + Math.random() * 14; l.connect(G(f * .09, o.frequency)); l.start(t); l.stop(t + 1.3); }
        for (const f of [146, 155, 233]) osc('sawtooth', f, t, 1.6, .2 * F, dist, f * .6); osc('sine', 88, t, 1.3, 1.1 * F, sus, 24); osc('sine', 44, t + .05, 1.8, .7 * F, sus, 20); if (modo === 'terror') { soplo(t + .5, 1.3, .5, dist, 'bandpass', 1500, 2, 380); metal(t + .1, 70, .3, sus, 2.2); }
      },
      hondo() { if (!c) return; const t = ahora(); if (modo === 'todas') { osc('triangle', 240, t, .5, .25, sus, 130); return; } for (const f of [98, 104, 147, 156]) osc('sawtooth', f, t, 2.1, .16, lejos(.5, sus), f * 1.7, 1.5); S.grune(.55); },
      bien() { if (!c) return; const t = ahora(); [587, 880].forEach((f, i) => osc('triangle', f, t + i * .08, .28, .13, lejos(.3, efe))); },
      descubre() { if (!c) return; const t = ahora(); [392, 370, 523].forEach((f, i) => osc('triangle', f, t + i * .09, .3, .13, lejos(.4, efe))); if (modo !== 'todas') setTimeout(() => S.golpe(), 260); },
      pena() { if (!c) return; const t = ahora(); [330, 311, 247].forEach((f, i) => osc('triangle', f, t + i * .2, .5, .13, lejos(.7, efe))); },
      salida() { if (!c) return; const t = ahora(); amb.gain.setTargetAtTime(.03, t, .5); [262, 330, 392, 523, 659].forEach((f, i) => osc('triangle', f, t + i * .12, 2.4, .13, lejos(.5, efe), 0, .1)); for (let i = 0; i < 9; i++) { const f = 2100 + Math.random() * 1500, x = t + .8 + Math.random() * 2.6; osc('sine', f, x, .09, .06, lado(Math.random() * 2 - 1, efe), f * 1.35); osc('sine', f * 1.2, x + .1, .08, .05, efe, f * .9); } },
      // x de 0 a 1: el peligro. Mueve el volumen y el color del fondo, y los latidos.
      tension(x) { tension += ((x * PRE[modo].tenso) - tension) * .08; if (!c) return; const t = ahora(); lp.frequency.setTargetAtTime(140 + tension * 520, t, .2); fondo.z.gain.setTargetAtTime(.12 + tension * .34 + Math.sin(reloj * .5) * .04, t, .25); },
      paso_tiempo(dt, viajando) { if (!c || mudo) return; reloj += dt; lat -= dt; if (tension > .3 && lat <= 0) { S.latido(); lat = 1.05 - tension * .55; } prox -= dt; if (prox <= 0) { const r = Math.random(), m = modo; prox = 1.6 + Math.random() * (m === 'terror' ? 2.6 : 4.5); if (r < .4) S.gota(); else if (r < .68) S.cruje(); else if (m !== 'todas' && r < .86) S.susurro(); else if (m === 'terror' && viajando) S.lamento(); else S.gota(); } },
      pausa(si) { if (c && c.state !== 'closed' && c.suspend) (si ? c.suspend() : mudo ? Promise.resolve() : c.resume()).catch(() => undefined); },
      cerrar() { if (!c) return; for (const f of fijos) { try { f.stop(); } catch { /* ya parado */ } } fijos = []; const x = c; c = null; if (x.close) x.close().catch(() => undefined); }
    };
    return S;
  }
  window.AudioMontacargas = { crear };
})();
