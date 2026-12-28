// Forja de Antrax: juego de progreso lento. Golpea el yunque para sacar lingotes, compra ayudantes y mejoras.
// Sigue produciendo mientras no juegas (hasta 8 horas). Progreso en localStorage "antrax.forja2".
(() => {
  'use strict';
  const { el } = AX;
  const MAX_OFFLINE = 8 * 3600;
  const AYUDANTES = [
    { id: 'aprendiz', nombre: 'Aprendiz', desc: 'Golpea el yunque por ti', base: 15, ps: 0.2, crece: 1.15 },
    { id: 'minero', nombre: 'Minero enano', desc: 'Trae mineral de la cueva', base: 100, ps: 1.2, crece: 1.15 },
    { id: 'herrero', nombre: 'Herrero', desc: 'Trabaja el metal con maña', base: 650, ps: 7, crece: 1.15 },
    { id: 'horno', nombre: 'Horno de lava', desc: 'Funde sin parar', base: 4200, ps: 38, crece: 1.16 },
    { id: 'golem', nombre: 'Gólem forjador', desc: 'Nunca se cansa', base: 28000, ps: 210, crece: 1.17 },
    { id: 'dragon', nombre: 'Dragón del Fin', desc: 'Su aliento derrite todo', base: 190000, ps: 1300, crece: 1.18 }
  ];
  const MEJORAS = [
    { id: 'martillo1', nombre: 'Martillo de hierro', desc: 'Tus golpes valen ×2', costo: 80, tipo: 'clic', mult: 2 },
    { id: 'martillo2', nombre: 'Martillo de diamante', desc: 'Tus golpes valen ×2', costo: 1200, tipo: 'clic', mult: 2, req: 'martillo1' },
    { id: 'martillo3', nombre: 'Martillo de netherita', desc: 'Tus golpes valen ×3', costo: 25000, tipo: 'clic', mult: 3, req: 'martillo2' },
    { id: 'fuelles', nombre: 'Fuelles', desc: 'Ayudantes ×1,5', costo: 600, tipo: 'ps', mult: 1.5 },
    { id: 'carbon', nombre: 'Carbón de calidad', desc: 'Ayudantes ×2', costo: 9000, tipo: 'ps', mult: 2, req: 'fuelles' },
    { id: 'runa', nombre: 'Runa de Antrax', desc: 'Todo ×2', costo: 150000, tipo: 'todo', mult: 2, req: 'carbon' },
    { id: 'llama', nombre: 'Llama azul', desc: 'Todo ×2', costo: 2000000, tipo: 'todo', mult: 2, req: 'runa' }
  ];
  const base = () => ({ lingotes: 0, total: 0, golpes: 0, ay: {}, mej: {}, t: Date.now(), mejoras: 0 });
  const leer = () => Object.assign(base(), AX.leer('forja2', null) || {});
  const guardar = (d) => AX.guardar('forja2', d);
  function resumen() { const d = leer(); return { lingotesForja: Math.floor(d.total), mejorasForja: (d.mejoras || 0) }; }
  const costo = (a, n) => Math.ceil(a.base * Math.pow(a.crece, n));
  function mults(d) { let c = 1, p = 1; for (const m of MEJORAS) if (d.mej[m.id]) { if (m.tipo === 'clic') c *= m.mult; else if (m.tipo === 'ps') p *= m.mult; else { c *= m.mult; p *= m.mult; } } return { c, p }; }
  function porSeg(d) { const m = mults(d); let s = 0; for (const a of AYUDANTES) s += (d.ay[a.id] || 0) * a.ps; return s * m.p; }
  const porGolpe = (d) => mults(d).c * (1 + Math.floor(d.total / 5000) * 0.1);
  const fmt = (n) => AX.formato ? AX.formato(Math.floor(n)) : String(Math.floor(n));
  const corto = (n) => n < 10 ? (Math.round(n * 10) / 10).toString().replace('.', ',') : n < 1e4 ? fmt(n) : n < 1e6 ? (n / 1e3).toFixed(1).replace('.0', '') + ' mil' : n < 1e9 ? (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + ' M' : (n / 1e9).toFixed(2).replace(/\.?0+$/, '') + ' mil M';

  function crear(cuerpo, marco) {
    const Son = window.Atrapagemas ? window.Atrapagemas.Son : null;
    const sfx = (f, d, t, v, f2) => { if (Son && Son.tono && !Son.mudo()) { Son.abrir(); Son.tono(f, d, t, v, f2); } };
    let d = leer(), vivo = true, ultimoGuardado = 0;
    // producción mientras no estabas
    const ausente = Math.min(MAX_OFFLINE, Math.max(0, (Date.now() - (d.t || Date.now())) / 1000));
    let ganadoFuera = 0; if (ausente > 30) { ganadoFuera = porSeg(d) * ausente; d.lingotes += ganadoFuera; d.total += ganadoFuera; }
    d.t = Date.now();

    const raiz = el('div', 'forja'); cuerpo.append(raiz);
    const cab = el('div', 'forja-cab'), cantidad = el('div', 'forja-cant'), tasa = el('div', 'forja-tasa');
    cab.append(cantidad, tasa);
    const yunque = el('button', 'forja-yunque'); yunque.type = 'button'; yunque.setAttribute('aria-label', 'Golpear el yunque');
    yunque.innerHTML = '<span class="forja-fragua"></span><span class="forja-martillo"></span><span class="forja-lingote"></span><span class="forja-base"></span>';
    const flotantes = el('div', 'forja-flotantes'); yunque.append(flotantes);
    const lista = el('div', 'forja-lista');
    raiz.append(cab, yunque, el('p', 'ag-sub forja-aviso', ''), lista);
    const aviso = raiz.querySelector('.forja-aviso');
    if (ganadoFuera >= 1) aviso.textContent = `Mientras no estabas se forjaron ${fmt(ganadoFuera)} lingotes.`;
    else aviso.textContent = 'Toca el yunque para forjar. Los ayudantes siguen trabajando aunque cierres el juego.';

    function golpear(x, y) {
      const v = porGolpe(d); d.lingotes += v; d.total += v; d.golpes++;
      sfx(200 + Math.random() * 90, 0.06, 'square', 0.04, 110); yunque.classList.remove('golpe'); void yunque.offsetWidth; yunque.classList.add('golpe');
      const t = el('span', 'forja-flot', `+${corto(v)}`); t.style.left = `${x}px`; t.style.top = `${y}px`; flotantes.append(t); setTimeout(() => t.remove(), 800);
      if (window.FX) { const r = yunque.querySelector('.forja-lingote').getBoundingClientRect(); FX.chispas(r.left + r.width * .6, r.top + 4, { n: 9, arriba: true, fuerza: 300, tam: 5, vida: .55, colores: d.mej.llama ? ['#8fd8ff', '#46a0ff', '#ffffff'] : ['#ffd36a', '#ff8a2e', '#fff2b0'] }); }
      if (AX.vibrar) AX.vibrar(6);
      pintar();
    }
    yunque.addEventListener('pointerdown', (e) => { Son && Son.abrir && Son.abrir(); const r = yunque.getBoundingClientRect(); golpear(e.clientX - r.left, e.clientY - r.top); e.preventDefault(); });
    yunque.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); golpear(80, 40); } });

    function comprar(a) { const n = d.ay[a.id] || 0, c = costo(a, n); if (d.lingotes < c) return; d.lingotes -= c; d.ay[a.id] = n + 1; sfx(520, 0.08, 'triangle', 0.05, 780); guardar(d); window.dispatchEvent(new Event('trofeos-cambio')); lista.replaceChildren(); pintar(true); }
    function mejorar(m) { if (d.mej[m.id] || d.lingotes < m.costo || (m.req && !d.mej[m.req])) return; d.lingotes -= m.costo; d.mej[m.id] = 1; d.mejoras = (d.mejoras || 0) + 1; sfx(440, 0.14, 'triangle', 0.06, 990); guardar(d); window.dispatchEvent(new Event('trofeos-cambio')); lista.replaceChildren(); pintar(true); AX.toast && AX.toast(`${m.nombre}: ${m.desc}`); }

    const filas = {};
    function pintar(forzar) {
      cantidad.textContent = `${fmt(d.lingotes)} lingotes`;
      tasa.textContent = `${corto(porSeg(d))} por segundo · ${corto(porGolpe(d))} por golpe`;
      marco.info(`${corto(d.total)} forjados`);
      if (forzar || !lista.firstChild) {
        lista.replaceChildren(); lista.append(el('h4', 'forja-tit', 'Ayudantes'));
        for (const a of AYUDANTES) {
          const f = el('button', 'forja-fila'); f.type = 'button'; f.dataset.id = a.id;
          const info = el('span', 'forja-info'); info.append(el('strong', '', a.nombre), el('small', '', a.desc), el('em', 'forja-n', ''));
          const pr = el('span', 'forja-precio', ''); f.append(info, pr); f.addEventListener('click', () => comprar(a)); lista.append(f); filas[a.id] = { f, n: info.querySelector('.forja-n'), pr };
        }
        const disp = MEJORAS.filter((m) => !d.mej[m.id] && (!m.req || d.mej[m.req]));
        if (disp.length) lista.append(el('h4', 'forja-tit', 'Mejoras'));
        for (const m of disp) {
          const f = el('button', 'forja-fila mejora'); f.type = 'button'; f.dataset.id = m.id;
          const info = el('span', 'forja-info'); info.append(el('strong', '', m.nombre), el('small', '', m.desc)); const pr = el('span', 'forja-precio', corto(m.costo));
          f.append(info, pr); f.addEventListener('click', () => mejorar(m)); lista.append(f); filas[m.id] = { f, pr };
        }
      }
      for (const a of AYUDANTES) { const r = filas[a.id]; if (!r) continue; const n = d.ay[a.id] || 0, c = costo(a, n); r.n.textContent = n ? `Tienes ${n} · +${corto(a.ps * mults(d).p)}/s c/u` : `+${corto(a.ps * mults(d).p)}/s`; r.pr.textContent = corto(c); r.f.disabled = d.lingotes < c; }
      for (const m of MEJORAS) { const r = filas[m.id]; if (r && r.f.isConnected) r.f.disabled = d.lingotes < m.costo; }
    }
    pintar(true);

    let ultimo = performance.now(), acumulado = 0;
    const reloj = setInterval(() => {
      if (!vivo) return; const ahora = performance.now(), dt = Math.min(2, (ahora - ultimo) / 1000); ultimo = ahora;
      const g = porSeg(d) * dt; if (g > 0) { d.lingotes += g; d.total += g; }
      acumulado += dt; pintar();
      if (acumulado - ultimoGuardado >= 5) { ultimoGuardado = acumulado; d.t = Date.now(); guardar(d); window.dispatchEvent(new Event('trofeos-cambio')); }
    }, 250);
    const alOcultar = () => { d.t = Date.now(); guardar(d); };
    document.addEventListener('visibilitychange', alOcultar);

    return {
      destruir() { vivo = false; clearInterval(reloj); document.removeEventListener('visibilitychange', alOcultar); d.t = Date.now(); guardar(d); window.dispatchEvent(new Event('trofeos-cambio')); },
      _datos: () => d, _golpear: () => golpear(60, 30), _comprar: (id) => comprar(AYUDANTES.find((a) => a.id === id)), _mejorar: (id) => mejorar(MEJORAS.find((m) => m.id === id)), _dar: (n) => { d.lingotes += n; d.total += n; pintar(); }, _porSeg: () => porSeg(d)
    };
  }

  window.ForjaAntrax = { crear, resumen, mejor: () => { const r = resumen(); return r.lingotesForja ? `${corto(r.lingotesForja)} lingotes` : 'Sin jugar'; } };
})();
