// Utilidades compartidas: guardado local, toasts, confeti, íconos y avatares generados.
(() => {
  'use strict';
  const PREFIJO = 'antrax.';
  const NS = 'http://www.w3.org/2000/svg';

  const ICONOS = {
    inicio: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    novedades: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    juegos: '<path d="M6 12h4M8 10v4"/><path d="M15 13h.01M18 11h.01"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258A4 4 0 0 0 17.32 5z"/>',
    trofeos: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/>',
    mision: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    tienda: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    cartas: '<rect x="4" y="3" width="11" height="16" rx="2"/><path d="M9 7l1.3 2.6 2.7.4-2 1.9.5 2.7L9 13.3 6.5 14.6l.5-2.7-2-1.9 2.7-.4z"/><path d="M18 7.5l2.2 1V20a1.6 1.6 0 0 1-2.1 1.5L9 19"/>',
    soporte: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="13" width="4.5" height="6.5" rx="1.5"/><rect x="17" y="13" width="4.5" height="6.5" rx="1.5"/><path d="M19.5 19.5c0 1.5-2 2.5-5 2.5"/>',
    tamano: '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>',
    capas: '<path d="M4 9l8-5 8 5-8 5z"/><path d="M4 14l8 5 8-5"/>',
    staff: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/><path d="M9 12l2 2 4-4"/>',
    guia: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    copiar: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    refrescar: '<path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    volver: '<path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/>',
    aviso: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    evento: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    mantenimiento: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    novedad: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
    corazon: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
    chat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    descargar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    cerrar: '<path d="M18 6L6 18M6 6l12 12"/>',
    jugar: '<path d="M5 3l14 9-14 9V3z"/>',
    ajustes: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    servidor: '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><path d="M6 6h.01M6 18h.01"/>',
    mas: '<circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/><circle cx="5" cy="12" r="1.2"/>',
    mensajes: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
    buzon: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    regalo: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    fuego: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    contactos: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    cuenta: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    camara: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
    pico: '<path d="M14 10l-9 9"/><path d="M4 8c2-4 8-6 14-4 2 6 0 12-4 14"/>',
    facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
    ranking: '<path d="M8 21v-9H3v9z"/><path d="M14 21V3h-4v18z"/><path d="M21 21v-6h-5v6z"/>',
    galeria: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
    comunidad: '<circle cx="12" cy="8" r="3.2"/><path d="M5.5 20v-1a4.5 4.5 0 0 1 4.5-4.5h4a4.5 4.5 0 0 1 4.5 4.5v1"/><circle cx="4.5" cy="10" r="2"/><circle cx="19.5" cy="10" r="2"/>',
    encuesta: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    dado: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1"/><circle cx="16" cy="16" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="16" cy="8" r="1"/><circle cx="8" cy="16" r="1"/>',
    bloqueo: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    sonido: '<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    silencio: '<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M23 9l-6 6M17 9l6 6"/>',
    vibracion: '<path d="M2 8v8M5 6v12M22 8v8M19 6v12"/><rect x="8" y="4" width="8" height="16" rx="2"/>',
    animacion: '<path d="M12 3l1.9 5.8H20l-4.9 3.6 1.9 5.8-5-3.6-5 3.6 1.9-5.8L4 8.8h6.1z"/>',
    arriba: '<path d="M18 15l-6-6-6 6"/>',
    flecha: '<path d="M9 18l6-6-6-6"/>',
    lupa: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    basura: '<path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    bandera: '<path d="M4 22V4"/><path d="M4 4h13l-2 4 2 4H4"/>',
    mas2: '<path d="M12 5v14M5 12h14"/>',
    adelante: '<path d="M5 12h14"/><path d="M12 5l7 7-7 7"/>',
    historial: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3.5 2"/>',
    privado: '<path d="M4 11l2-6h12l2 6"/><path d="M2 11h20"/><circle cx="7" cy="16" r="3"/><circle cx="17" cy="16" r="3"/><path d="M10 16h4"/>',
    fuera: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
    navegador: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2c3 3 4 6.500 4 10s-1 7-4 10c-3-3-4-6.500-4-10s1-7 4-10z"/>',
    comentar: '<path d="M21 11.500a8.500 8.500 0 0 1-12.300 7.600L3 21l1.900-5.700A8.500 8.500 0 1 1 21 11.500z"/>',
    enviar: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
    grupo: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1"/><path d="M16 4.800a3.500 3.500 0 0 1 0 6.400M18.500 14.500a5 5 0 0 1 3 4.500v1"/>',
    lapiz: '<path d="M12 20h9"/><path d="M16.500 3.500a2.100 2.100 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    personamas: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"/><path d="M19 8v6M16 11h6"/>',
    salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
    espada2: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/>'
  };

  // 0.39: todos empiezan de cero. La primera vez que se abre esta versión se quita el progreso de juegos y trofeos del celular
  // (queda una copia en "antes39"). Cuenta, ajustes, fondos y gadgets no se tocan. EPOCA va igual en el servicio.
  const EPOCA = 39, DE_JUEGO = /^(stats|statsServidor|trofeosVistos|racha\.mejor|cos|mina2|memoria3|atrapa2|candy2|trivia2|defensa2|corredor2|forja2|pesca|norte|caldero|montacargas|torre|mejor\..+|cartas\.partida\..+)$/;
  try {
    if (Number(localStorage.getItem(PREFIJO + 'epoca')) !== EPOCA) {
      const copia = {}, quitar = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PREFIJO) && DE_JUEGO.test(k.slice(PREFIJO.length))) quitar.push(k); }
      for (const k of quitar) { copia[k.slice(PREFIJO.length)] = localStorage.getItem(k); localStorage.removeItem(k); }
      localStorage.setItem(PREFIJO + 'epoca', String(EPOCA));
      if (quitar.length) localStorage.setItem(PREFIJO + 'antes39', JSON.stringify(copia));
    }
  } catch { /* sin almacenamiento */ }

  const AX = {
    EPOCA,
    leer(clave, def) {
      try { const v = localStorage.getItem(PREFIJO + clave); return v === null ? def : JSON.parse(v); } catch { return def; }
    },
    guardar(clave, valor) {
      try { localStorage.setItem(PREFIJO + clave, JSON.stringify(valor)); } catch { /* sin almacenamiento */ }
    },
    reducido() { return document.body.classList.contains('sin-anim'); },
    vibrar(ms = 10) {
      if (AX.leer('vibracion', true) && navigator.vibrate) { try { navigator.vibrate(ms); } catch { /* no disponible */ } }
    },
    el(tag, clase, texto) {
      const e = document.createElement(tag);
      if (clase) e.className = clase;
      if (texto !== undefined) e.textContent = texto;
      return e;
    },
    icono(nombre, tam = 22) {
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', tam); s.setAttribute('height', tam);
      s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
      s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
      s.setAttribute('aria-hidden', 'true'); s.classList.add('ico');
      s.innerHTML = ICONOS[nombre] || '';
      return s;
    },
    sumar(clave, n = 1) { const s = AX.leer('stats', {}); s[clave] = (s[clave] || 0) + n; AX.guardar('stats', s); },
    hash(texto) {
      let h = 2166136261;
      for (const c of String(texto)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
      return h >>> 0;
    },
    rng(semilla) {
      let s = (semilla | 0) || 1;
      return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
    },
    // Dibujo de píxeles simétrico (para avatares y runas). celdas: lado del cuadro.
    pixeles(semilla, lado, color, relleno = 0.5) {
      const r = AX.rng(semilla);
      const mitad = Math.ceil(lado / 2);
      let mapa, n;
      let intentos = 0;
      do {
        mapa = []; n = 0;
        for (let y = 0; y < lado; y++) for (let x = 0; x < mitad; x++) { const v = r() < relleno; mapa.push(v); if (v) n += (x === mitad - 1 && lado % 2) ? 1 : 2; }
        intentos++;
      } while ((n < lado * lado * 0.3 || n > lado * lado * 0.62) && intentos < 40);
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('viewBox', `0 0 ${lado} ${lado}`); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('aria-hidden', 'true');
      for (let y = 0; y < lado; y++) for (let x = 0; x < mitad; x++) {
        if (!mapa[y * mitad + x]) continue;
        for (const xx of new Set([x, lado - 1 - x])) {
          const rc = document.createElementNS(NS, 'rect');
          rc.setAttribute('x', xx); rc.setAttribute('y', y); rc.setAttribute('width', 1); rc.setAttribute('height', 1); rc.setAttribute('fill', color);
          s.append(rc);
        }
      }
      return s;
    },
    // Roca de mina: bloque irregular con luz arriba a la izquierda y vetas de mineral.
    roca(semilla, p) {
      p = Object.assign({ h: 235, s: 14, l: 0, v: 'hsl(235 14% 76%)' }, p || {});
      const r = AX.rng(semilla), L = 12;
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('viewBox', `0 0 ${L} ${L}`); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('aria-hidden', 'true');
      const celdas = [];
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
        const dx = x - 5.5, dy = y - 5.5;
        if (Math.hypot(dx, dy * 1.05) < 5.1 + (r() - 0.5) * 1.9) celdas.push([x, y, 40 + (-(dx + dy)) * 3.4 + (r() - 0.5) * 9]);
      }
      let vetas = 0;
      celdas.forEach((c, i) => { c[3] = r() < 0.07 && c[0] > 1 && c[0] < 10 && c[1] > 1 && c[1] < 10; if (c[3]) vetas++; });
      for (let i = 0; vetas < 4 && i < celdas.length; i += 9) { if (!celdas[i][3]) { celdas[i][3] = true; vetas++; } }
      for (const [x, y, l, veta] of celdas) {
        const rc = document.createElementNS(NS, 'rect');
        rc.setAttribute('x', x); rc.setAttribute('y', y); rc.setAttribute('width', 1); rc.setAttribute('height', 1);
        rc.setAttribute('fill', veta ? p.v : `hsl(${p.h} ${p.s}% ${Math.max(6, Math.min(68, l + p.l))}%)`);
        s.append(rc);
      }
      return s;
    },
    // Bloque cúbico de 12x12 con distintos acabados (tierra, madera, ladrillo, cristal...).
    cubo(semilla, p, patron) {
      p = Object.assign({ h: 30, s: 30, l: 0, v: null }, p || {});
      const r = AX.rng(semilla), L = 12;
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('viewBox', `0 0 ${L} ${L}`); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('aria-hidden', 'true');
      const base = 46 + p.l;
      const col = (l, ds) => `hsl(${p.h} ${Math.max(0, Math.min(100, p.s + (ds || 0)))}% ${Math.max(5, Math.min(96, l))}%)`;
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
        if ((x === 0 || x === L - 1) && (y === 0 || y === L - 1)) continue; // esquinas recortadas
        let l = base + (r() - 0.5) * 9, fill = null;
        if (patron === 'estratos') l += (y % 4 < 2 ? 5 : -5) + (r() - 0.5) * 3;
        else if (patron === 'madera') { l += (x % 3 === 0 ? -9 : x % 3 === 1 ? 3 : 0) + (r() - 0.5) * 3; if (r() < 0.04) l -= 18; }
        else if (patron === 'adoquin') {
          const f = Math.floor(y / 4), dx = (f % 2) * 3 + (f === 1 ? 1 : 0);
          if (y % 4 === 3 || (x + dx) % 5 === 4) l -= 22; else l += (r() - 0.5) * 6;
        } else if (patron === 'ladrillo') {
          const f = Math.floor(y / 3), dx = (f % 2) * 3;
          if (y % 3 === 2 || (x + dx) % 6 === 5) fill = `hsl(30 12% ${70 + (r() - 0.5) * 6}%)`; else l += (r() - 0.5) * 8;
        } else if (patron === 'cristal') {
          l += 10 - (x + y) * 1.5 + (((x + y) % 5 === 0) ? 7 : 0) + (r() - 0.5) * 4;
          if (p.v && r() < 0.08) fill = p.v;
        } else if (p.v && r() < 0.05) fill = p.v;
        // luz arriba a la izquierda, sombra abajo a la derecha
        if (!fill) { if (x === 1 || y === 1) l += 5; if (x === L - 2 || y === L - 2) l -= 6; if (x === L - 1 || y === L - 1) l -= 10; if (x === 0 || y === 0) l += 3; }
        const rc = document.createElementNS(NS, 'rect');
        rc.setAttribute('x', x); rc.setAttribute('y', y); rc.setAttribute('width', 1); rc.setAttribute('height', 1);
        rc.setAttribute('fill', fill || col(l));
        s.append(rc);
      }
      return s;
    },
    // Dibuja un bloque de la mina según sus datos (roca irregular o cubo).
    bloque(b, i) {
      const sem = AX.hash('antrax-bloque-' + b.nombre + i);
      return b.forma === 'cubo' ? AX.cubo(sem, b.pal, b.patron) : AX.roca(sem, b.pal);
    },
    // Runa: un tallo central y trazos a los lados, como un glifo grabado.
    runa(semilla, color) {
      const r = AX.rng(semilla), L = 7, m = 3;
      const mapa = Array.from({ length: L }, () => Array(L).fill(false));
      for (let y = 0; y < L; y++) if (!(y > 0 && y < L - 1 && r() < 0.18)) mapa[y][m] = true;
      const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
      for (let k = 0; k < 3; k++) {
        let x = Math.floor(r() * 3), y = Math.floor(r() * L);
        const d = dirs[Math.floor(r() * dirs.length)], largo = 2 + Math.floor(r() * 2);
        for (let i = 0; i < largo; i++) { if (x >= 0 && x < L && y >= 0 && y < L) { mapa[y][x] = true; mapa[y][L - 1 - x] = true; } x += d[0]; y += d[1]; }
      }
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('viewBox', `0 0 ${L} ${L}`); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('aria-hidden', 'true');
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (mapa[y][x]) {
        const rc = document.createElementNS(NS, 'rect');
        rc.setAttribute('x', x); rc.setAttribute('y', y); rc.setAttribute('width', 1); rc.setAttribute('height', 1); rc.setAttribute('fill', color);
        s.append(rc);
      }
      return s;
    },
    // Gema de píxeles (rombo con brillo).
    espada() {
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('viewBox', '0 0 11 11'); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('aria-hidden', 'true');
      const px = (x, y, c, o = 1) => { const r = document.createElementNS(NS, 'rect'); r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', 1); r.setAttribute('height', 1); r.setAttribute('fill', c); r.setAttribute('opacity', o); s.append(r); };
      for (let i = 0; i < 7; i++) { px(9 - i, 1 + i, '#46d6e0'); if (i > 0 && i < 6) px(8 - i, 1 + i, '#c9faff'); }
      px(10, 0, '#c9faff');
      px(2, 6, '#c9a24a'); px(3, 7, '#c9a24a'); px(2, 8, '#c9a24a'); px(4, 5, '#c9a24a');
      px(3, 8, '#7a5232'); px(2, 9, '#7a5232'); px(1, 10, '#7a5232');
      return s;
    },
    gema(color) {
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('viewBox', '0 0 9 9'); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('aria-hidden', 'true');
      const ancho = [1, 3, 5, 7, 9, 7, 5, 3, 1];
      ancho.forEach((a, y) => {
        const x0 = (9 - a) / 2;
        for (let i = 0; i < a; i++) {
          const rc = document.createElementNS(NS, 'rect');
          rc.setAttribute('x', x0 + i); rc.setAttribute('y', y); rc.setAttribute('width', 1); rc.setAttribute('height', 1);
          rc.setAttribute('fill', color); rc.setAttribute('opacity', (y < 4 && i < 2) || (y === 4 && i < 2) ? 1 : y > 4 ? 0.65 : 0.85);
          if (y === 3 && i === 1) rc.setAttribute('fill', '#ffffff');
          s.append(rc);
        }
      });
      return s;
    },
    ROLES: { dueno: 'Dueño', admin: 'Administrador', mod: 'Moderador' },
    rolDe(nombre) { return (AX.leer('equipo', {}) || {})[String(nombre).toLowerCase()] || ''; },
    // Pinta el nombre con el color de su rol, si es del equipo.
    marcaRol(elNombre, nombre) { const r = AX.rolDe(nombre); if (r) elNombre.classList.add('n-staff', 'n-' + r); return elNombre; },
    avatar(nombre) {
      const h = AX.hash(nombre);
      const cont = AX.el('span', 'avatar');
      cont.style.background = `hsl(${h % 360} 38% 20%)`;
      const cos = (AX.leer('cos', {}) || {})[String(nombre).toLowerCase()];
      if (cos && cos.marco) { cont.classList.add('con-marco'); if (cos.marco === 'arcoiris') cont.classList.add('arcoiris'); else cont.style.setProperty('--marco', cos.marco); }
      const f = (AX.leer('fotos', {}) || {})[String(nombre).toLowerCase()];
      if (f && f.img) { cont.classList.add('con-foto'); const im = AX.el('img'); im.src = f.img; im.alt = ''; im.draggable = false; cont.append(im); }
      else cont.append(AX.pixeles(h, 5, `hsl(${h % 360} 75% 66%)`, 0.55));
      const rol = AX.rolDe(nombre);
      if (rol) { const ins = AX.el('i', 'rol-ins rol-' + rol); ins.title = AX.ROLES[rol]; ins.setAttribute('aria-hidden', 'true'); cont.append(ins); }
      return cont;
    },
    // Emblema de un grupo o clan: siempre el mismo dibujo para el mismo nombre.
    emblema(nombre, color) { const c = AX.el('span', 'avatar emblema'), k = /^#[0-9a-f]{6}$/i.test(color || '') ? color : '#ffb347'; c.style.setProperty('--c', k); c.append(AX.pixeles(AX.hash('emblema-' + String(nombre).toLowerCase()), 7, '#fff', .5)); return c; },
    toast(texto) {
      const t = document.getElementById('toast');
      if (!t) return;
      t.textContent = texto;
      t.classList.add('visible');
      clearTimeout(AX._tt);
      AX._tt = setTimeout(() => t.classList.remove('visible'), 2200);
    },
    // Hoja que sube desde abajo. Se cierra tocando fuera, deslizando hacia abajo, con Escape o con el botón Atrás.
    hoja(titulo, hijos, alCerrar) {
      const velo = AX.el('div', 'modal-velo hoja-velo com-modal'), caja = AX.el('div', 'hoja-baja'), asa = AX.el('div', 'hoja-asa'); caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', titulo || 'Opciones'); caja.tabIndex = -1;
      let hecho = false, cw = null; const cerrar = () => { if (hecho) return; hecho = true; document.removeEventListener('keydown', tecla, true); if (cw) cw.destroy(); velo.classList.add('sale'); setTimeout(() => velo.remove(), AX.reducido() ? 0 : 190); if (alCerrar) alCerrar(); };
      const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } };
      caja.append(asa); if (titulo) caja.append(AX.el('h3', '', titulo)); caja.append(...hijos.filter(Boolean)); velo.append(caja);
      velo.addEventListener('click', (e) => { if (e.target === velo) cerrar(); }); document.addEventListener('keydown', tecla, true);
      let y0 = null; caja.addEventListener('pointerdown', (e) => { if (e.target === asa || (caja.scrollTop <= 0 && e.target.tagName === 'H3')) { y0 = e.clientY; caja.setPointerCapture(e.pointerId); } });
      caja.addEventListener('pointermove', (e) => { if (y0 !== null) caja.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; }); caja.addEventListener('pointerup', (e) => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; caja.style.transform = ''; if (d > 90) cerrar(); });
      document.getElementById('telefono').append(velo); if (window.Aero && Aero.atras) cw = Aero.atras(cerrar); caja.focus({ preventScroll: true });
      return { cerrar, caja };
    },
    hace(t) {
      const s = Math.max(0, (Date.now() - t) / 1000); if (s < 60) return 'ahora'; if (s < 3600) return `${Math.floor(s / 60)} min`; if (s < 86400) return `${Math.floor(s / 3600)} h`; if (s < 7 * 86400) return `${Math.floor(s / 86400)} d`;
      return new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
    },
    confeti(x, y) {
      if (AX.reducido()) return;
      if (window.FX) {   // sin posición, estalla en el centro del celular
        const t = document.getElementById('telefono').getBoundingClientRect(), cx = Number.isFinite(x) ? x : t.left + t.width / 2, cy = Number.isFinite(y) ? y : t.top + t.height * .42;
        FX.chispas(cx, cy, { n: 80, fuerza: 520, g: 760, vida: 1.5, tam: 9, halo: false, colores: ['#ffb347', '#ffd38a', '#a07bff', '#4be08a', '#46d6e0', '#ff6b5e', '#ffffff'] }); return;
      }
      const capa = document.getElementById('confeti');
      if (!capa) return;
      const r0 = capa.getBoundingClientRect(); x -= r0.left; y -= r0.top; // el celular puede estar enmarcado
      const colores = ['#ffb347', '#ffd38a', '#8f6bff', '#4be08a', '#46d6e0', '#ff6b5e'];
      for (let i = 0; i < 26; i++) {
        const p = AX.el('i');
        p.style.cssText = `left:${x}px;top:${y}px;background:${colores[i % colores.length]}`;
        capa.append(p);
        const ang = Math.random() * Math.PI * 2, d = 60 + Math.random() * 140;
        const a = p.animate([
          { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
          { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d + 90}px) rotate(${Math.random() * 540}deg)`, opacity: 0 }
        ], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' });
        a.onfinish = () => p.remove();
      }
    },
    // Pinta texto escrito por personas: los enlaces se abren en el navegador de la app. Nunca se interpreta como HTML.
    textoRico(nodo, texto) {
      let i = 0; for (const m of String(texto).matchAll(/https?:\/\/[^\s<>"']+/gi)) { let u = m[0].replace(/[.,;:!?)\]]+$/, ''); nodo.append(String(texto).slice(i, m.index)); const b = AX.el('button', 'enlace', u.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 60)); b.type = 'button'; b.addEventListener('click', (e) => { e.stopPropagation(); Navegador.abrir(u); }); nodo.append(b); i = m.index + u.length; }
      nodo.append(String(texto).slice(i)); return nodo;
    },
    formato(n) {
      n = Math.floor(n);
      if (n < 1000) return String(n);
      const u = ['k', 'M', 'B', 'T'];
      let i = -1; let v = n;
      while (v >= 1000 && i < u.length - 1) { v /= 1000; i++; }
      return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)).replace(/\.?0+$/, '') + u[i];
    }
  };
  window.AX = AX;
})();
