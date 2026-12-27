// Recompensas: racha diaria, premios exclusivos de la app y entrega dentro del servidor.
// El servicio guarda la racha; los premios se recogen en el juego con /celular → Recompensas.
(() => {
  'use strict';
  const { el, icono } = AX;
  let datos = null, cargando = false, error = '', reclamando = false;

  async function cargar(forzar = false) {
    const s = window.Social && Social.sesion();
    if (!s) { datos = null; return; }
    if (cargando) return;
    if (datos && !forzar && Date.now() - datos.t < 20000) return;
    cargando = true; error = '';
    try { const d = await Social.api('/premios/estado'); datos = { ...d, t: Date.now() }; AX.guardar('racha.mejor', d.mejor || 0); window.dispatchEvent(new Event('trofeos-cambio')); }
    catch (e) { error = e.message; }
    cargando = false; pintar(); pintarWidget();
  }

  async function reclamar() {
    if (reclamando) return; reclamando = true; pintar();
    try {
      const d = await Social.api('/premios/diario');
      datos = { ...d, t: Date.now() }; AX.guardar('racha.mejor', d.mejor || 0);
      AX.vibrar([20, 40, 30]); AX.confeti && AX.confeti();
      AX.toast(`¡Racha de ${d.racha} ${d.racha === 1 ? 'día' : 'días'}!`);
      window.dispatchEvent(new Event('trofeos-cambio'));
    } catch (e) { AX.toast(e.message); }
    reclamando = false; pintar(); pintarWidget();
  }

  const ESTADO_U = { bloqueado: 'Pendiente', pendiente: 'Listo para recoger', entregado: 'Recibido' };

  function pintar() {
    const c = document.getElementById('recompensas-contenido'); if (!c) return;
    c.replaceChildren();
    const s = window.Social && Social.sesion();
    if (!s) {
      const t = el('div', 'panel');
      t.append(el('h3', 'panel-t', 'Inicia sesión para empezar'), el('p', 'panel-sub', 'Tu racha y tus premios se guardan en tu cuenta de AntraxCraft, con tu nombre de Minecraft.'));
      const b = el('button', 'btn-madera', 'Crear cuenta o entrar'); b.type = 'button'; b.addEventListener('click', () => Nav.ir('cuenta')); t.append(b); c.append(t); return;
    }
    if (!datos) { c.append(el('p', 'vacio', error || 'Cargando tus recompensas…')); if (error) { const b = el('button', 'btn-madera', 'Reintentar'); b.type = 'button'; b.addEventListener('click', () => cargar(true)); c.append(b); } return; }
    const d = datos;
    // Racha
    const r = el('div', 'rec-racha' + (d.hoyReclamado ? ' hecha' : ''));
    const llama = el('span', 'rec-llama'); llama.append(icono('fuego', 34));
    const num = el('div', 'rec-num'); num.append(el('b', '', String(d.racha)), el('small', '', d.racha === 1 ? 'día seguido' : 'días seguidos'));
    r.append(llama, num, el('span', 'rec-mejor', 'Mejor racha: ' + d.mejor));
    c.append(r);
    const b = el('button', 'btn-madera rec-boton', d.hoyReclamado ? 'Ya reclamaste hoy · vuelve mañana' : (reclamando ? 'Reclamando…' : 'Reclamar recompensa de hoy'));
    b.type = 'button'; b.disabled = d.hoyReclamado || reclamando; b.addEventListener('click', reclamar); c.append(b);
    if (d.racha > 0 && !d.hoyReclamado) c.append(el('p', 'rec-aviso', 'Reclama hoy para no perder tu racha.'));
    // Calendario de 7 días
    c.append(el('h3', 'rec-sec', 'Esta semana'));
    const cal = el('div', 'rec-cal');
    d.diarias.forEach((x, i) => {
      const k = el('div', 'rec-dia ' + x.estado + (i === 6 ? ' grande' : ''));
      k.append(el('span', 'rec-dia-n', 'Día ' + (i + 1)), el('span', 'rec-dia-ico', x.estado === 'reclamada' ? '✓' : (i === 6 ? '★' : '·')), el('span', 'rec-dia-p', x.premio));
      cal.append(k);
    });
    c.append(cal);
    // Premios únicos
    c.append(el('h3', 'rec-sec', 'Premios exclusivos de la app'));
    const lu = el('div', 'rec-lista');
    for (const u of d.unicos) {
      const f = el('div', 'rec-unico ' + u.estado);
      const tx = el('div', 'rec-tx'); tx.append(el('strong', '', u.nombre), el('span', '', u.desc), el('em', '', 'Premio: ' + u.premio));
      f.append(tx, el('span', 'rec-est', ESTADO_U[u.estado]));
      lu.append(f);
    }
    c.append(lu);
    // Cómo recogerlos
    const g = el('div', 'panel rec-como');
    g.append(el('h3', 'panel-t', d.pendientes ? (d.pendientes === 1 ? 'Tienes 1 premio esperándote' : `Tienes ${d.pendientes} premios esperándote`) : 'Cómo recoger tus premios'));
    g.append(el('p', 'panel-sub', 'Entra al servidor, escribe /celular y abre Recompensas. Necesitas tener tu nombre verificado.'));
    c.append(g);
  }

  function pintarWidget() {
    const n = document.getElementById('w-rec-n'), t = document.getElementById('w-rec-txt'), w = document.getElementById('w-recompensas');
    if (!n || !t || !w) return;
    const s = window.Social && Social.sesion();
    const ins = document.getElementById('ins-recompensas');
    if (!s || !datos) { n.textContent = ''; t.textContent = s ? 'Reclama tu recompensa del día.' : 'Entra cada día y gana premios en el servidor.'; w.classList.remove('listo'); if (ins) ins.hidden = true; return; }
    const d = datos, listo = !d.hoyReclamado;
    n.textContent = d.racha ? `Racha ${d.racha}` : '';
    t.textContent = listo ? (d.racha ? 'Reclama hoy para mantener tu racha' : 'Reclama tu primera recompensa') : (d.pendientes ? `Recoge ${d.pendientes} ${d.pendientes === 1 ? 'premio' : 'premios'} en el servidor` : 'Hoy ya reclamaste. ¡Vuelve mañana!');
    w.classList.toggle('listo', listo);
    if (ins) { const k = (listo ? 1 : 0); ins.hidden = !k; ins.textContent = k ? '!' : ''; }
  }

  function mostrar() { pintar(); cargar(true); }
  function recargar() { datos = null; cargar(true); }
  window.Recompensas = {
    pendienteHoy: () => !!(datos && window.Social && Social.sesion() && !datos.hoyReclamado), racha: () => (datos && datos.racha) || 0, mostrar, pintar, pintarWidget, recargar };
  window.addEventListener('social-cambio', () => { if (!(window.Social && Social.sesion())) { datos = null; } else if (!datos) cargar(); pintarWidget(); });
  window.addEventListener('load', () => setTimeout(() => cargar(), 1200));
})();
