// Estilo de bloques (0.37): dibujos propios de 16x16 para los íconos y piezas del reloj. No usa imágenes de Minecraft.
(() => {
  'use strict';
  const COL = { k: '#1b1420', K: '#3a2f3f', w: '#ffffff', W: '#d9dde3', g: '#9aa0a8', G: '#5d636b', d: '#7df3ea', D: '#2fc4bd', e: '#1c8f8c', E: '#125e60', b: '#8a5a2e', B: '#5f3b1c', n: '#b98146', N: '#3f2611', y: '#fff3a0', Y: '#ffd83d', o: '#eda21c', O: '#a8640c', r: '#ff5a4a', R: '#c9251f', q: '#7d1212', v: '#7ef08f', V: '#25c457', u: '#118a3a', U: '#0a5a27', p: '#d59bff', P: '#9a4ff0', m: '#5d22a8', M: '#371268', c: '#6fb5ff', C: '#2f7be0', z: '#1a4a9c', s: '#f0c39a', S: '#c98f66', t: '#f3e6c3', T: '#d2bd8a', x: '#a58d5a', a: '#4b2e1a', A: '#2c1a0e', l: '#7f88ff', L: '#5865f2', j: '#3a45b8', i: '#ff9d3c' };
  const D = {
    // carta con sello
    buzon: ['................', '................', '..OOOOOOOOOOOO..', '.OTTttttttttTTO.', '.OtTTttttttTTtO.', '.OttTTttttTTttO.', '.OtttTTttTTtttO.', '.OttttTTTTttttO.', '.OtttttrrtttttO.', '.OttttrRRrttttO.', '.OttttrRRqttttO.', '.OtttttqqtttttO.', '.OttttttttttttO.', '.OTTTTTTTTTTTTO.', '..OOOOOOOOOOOO..', '................'],
    // pico de diamante
    juegos: ['................', '.....EEEEE......', '....EdDDDeE.....', '.....EEEdDDENN..', '........EDDbnN..', '.........NbnNE..', '........NbnNDDE.', '.......NbnNEDDE.', '......NbnN..EdE.', '.....NbnN...EDE.', '....NbnN....EDE.', '...NbnN.....EeE.', '..NbnN.......E..', '.NbnN...........', '.NnN............', '..N.............'],
    novedades: ['................', '.......BB.......', '......BnnB......', '......OOOO......', '.....OyYYoO.....', '....OyYYYooO....', '....OyYYYooO....', '....OyYYYooO....', '....OyYYYooO....', '...OyYYYYYooO...', '...OyYYYYYooO...', '..OyYYYYYYYooO..', '..OOOOOOOOOOOO..', '......ONNO......', '.......OO.......', '................'],
    trofeos: ['................', '...OOOOOOOOOO...', '..OyyYYYYYYooO..', '.OOyYYYYYYYooOO.', '.O.OyYYYYYoO.OO.', '.O.OyYYwYYoO..O.', '.OO.OyYYYoO..OO.', '..OOOyYYYoOOOO..', '.....OyYoO......', '......OYO.......', '......OYO.......', '.....OyYoO......', '....BBBBBBB.....', '....BnnnnbB.....', '...BBBBBBBBB....', '................'],
    mensajes: ['............www.', '...........wWWw.', '..........wWWw..', '..BBBBBBBwWWgw..', '.BttttttwWWgT...', '.BtxxxtwWWgTB...', '.BttttwWWgtTB...', '.BtxxtwWgxtTB...', '.BtttkGgtttTB...', '.BtxkkxxxttTB...', '.BttkttttttTB...', '.BtxxxxxxttTB...', '.BttttttttTTB...', '.BTTTTTTTTTTB...', '.BBBBBBBBBBBB...', '................'],
    navegador: ['................', '.....GGGGGG.....', '...GGWWWWWWGG...', '..GWWKKKKKKgGG..', '..GWKKKKKrRKgG..', '.GWKKKKKrRKKKgG.', '.GWKKKKrRKKKKgG.', '.GWKKKrwRKKKKgG.', '.GWKKKgwRKKKKgG.', '.GWKKgWKKKKKKgG.', '.GWKgWKKKKKKKgG.', '..GWgKKKKKKKgG..', '..GGgKKKKKKggG..', '...GGggggggGG...', '.....GGGGGG.....', '................'],
    ranking: ['................', '................', '..r.....c.....v.', '..O.....O.....O.', '.OyO...OyO...OyO', '.OYOO.OyYoO.OOYO', '.OyYOOyYYoOOyYoO', '.OyYYyYYYYYYYYoO', '.OyYYYYYYYYYYYoO', '.OyYYYYYYYYYYYoO', '.OyYrRYYcCYYvVoO', '.OyYRqYYCzYYVuoO', '.OyYYYYYYYYYYYoO', '.OoooooooooooooO', '..OOOOOOOOOOOOO.', '................'],
    comunidad: ['.......i........', '......iY..i.....', '.....iYYi.ii....', '.....iYyYiYi....', '....iYyyyYYi....', '....iYywwyYi....', '....rYyywyYr....', '....riYyyYir....', '.....riYYir.....', '..NN..rrrr..NN..', '.NbnNN.rr.NNnbN.', '.NNbbnNNNNnbbNN.', '...NNbbnnbbNN...', '.NNNbbNNNNbbNNN.', '.NnbNN....NNbnN.', '..NN........NN..'],
    mision: ['................', '.xxxxxxxxxxxxxx.', '.xttttTttttttTx.', '.xtVVtttttCCctx.', '.xtVVVtttCCCctx.', '.xttVttktCCcttx.', '.xtttttktttttTx.', '.xTttkkttttttTx.', '.xttktttttRtRtx.', '.xttkttkkttRttx.', '.xtttkktttRtRtx.', '.xtbbttttttttTx.', '.xtbbbttTtttttx.', '.xTttttttttTttx.', '.xxxxxxxxxxxxxx.', '................'],
    tienda: ['................', '......UUUU......', '.....UvvvVU.....', '....UvwvvVVU....', '....UvwvVVuU....', '....UvvvVVuU....', '....UvvVVuuU....', '....UvvVVuuU....', '....UvvVVuuU....', '....UvvVVuuU....', '....UvVVVuuU....', '....UvVVuuuU....', '....UVVuuuuU....', '.....UVuuuU.....', '......UUUU......', '................'],
    cartas: ['................', '......zzzzzzzz..', '......zcCCCCCz..', '......zCcCCcCz..', '.MMMMMMMMCCCCz..', '.MpPPPPPMCcCCz..', '.MPPYYPPMcCcCz..', '.MPYyyYPMCcCCz..', '.MPYywYPMCCCCz..', '.MPPYYPPMCcCcz..', '.MPPPPPPMCCCCz..', '.MPyPPyPMCCCCz..', '.MPPyyPPMzzzzz..', '.MPPPPPmM.......', '.MMMMMMMM.......', '................'],
    soporte: ['................', '......NNNN......', '......NnbN......', '.....GGGGGG.....', '......GwWG......', '......GWgG......', '.....GWwgGG.....', '....GWwrrRgG....', '...GWrrrrrRgG...', '...GwrwrrrRRG...', '...GrwrrrrRRG...', '...GrrrrrRRqG...', '...GgrrrRRqgG...', '....GgRRqqgG....', '.....GGGGGG.....', '................'],
    staff: ['................', '..KKKKKKKKKKKK..', '..KWggggggggGK..', '..KgbnnggnnbGK..', '..KgnRRggRRnGK..', '..KgnRRggRRnGK..', '..KggggYYgggGK..', '..KggggYYgggGK..', '..KgnRRggRRnGK..', '..KgnRRggRRnGK..', '..KgbnnggnnbGK..', '...KggggggggK...', '....KgggggGK....', '.....KgggGK.....', '......KKKK......', '................'],
    personamas: ['................', '..NNNNNNNN......', '..NnnnnnnN......', '..NnbnnbnN......', '..NssssssN......', '..NwksskwN......', '..NssSSssN......', '..NsssssSN.jjjj.', '...NNNNNN..jlLj.', '.AAAAAAAjjjjlLjj', '.AaaaaaajlllLLLj', '.AaaaaaajLLLLLLj', '.AaaaaaajjjjLLjj', '.AaaaaaaaAAjLLj.', '.AaaaaaaaaAjjjj.', '.AAAAAAAAAA.....'],
    guia: ['................', '....mmmmmmmmm...', '...mpPPPPPPPmm..', '..mpPPPPPPPPmtm.', '..mPPYYYYYPPmtm.', '..mPPYyyyYPPmtm.', '..mPPYywyYPPmtm.', '..mPPYyyyYPPmtm.', '..mPPYYYYYPPmtm.', '..mPPPPPPPPPmtm.', '..mPPPPPPPPPmtm.', '..mmmmmmmmmmmtm.', '..mtttttttttttm.', '..mTTTTTTTTTTTm.', '...mmmmmmmmmmm..', '................'],
    cuenta: ['................', '..AAAAAAAAAAAA..', '..AaaaaaaaaaaA..', '..AaaaaaaaaaaA..', '..AaaaaaaaaaaA..', '..AassssssssaA..', '..AssssssssssA..', '..AsaassssaasA..', '..AswCssssCwsA..', '..AswCssssCwsA..', '..AssssSSssssA..', '..AsssaaaassSA..', '..AssaRRRRasSA..', '..ASsaaaaaaSSA..', '..AAAAAAAAAAAA..', '................'],
    contactos: ['................', '......NNNNNNNNN.', '......NnnnnnnnN.', '......NnnnnnnbN.', '.UUUUUUUUUsssbN.', '.UVVVVVVVUsssSN.', '.UVvvvvvVUkCsSN.', '.UVkkvkkVUsssSN.', '.UVkkvkkVURRsSN.', '.UVvvkvvVUssSSN.', '.UVvkkkvVUNNNNN.', '.UVvkkkvVU......', '.UVvkvkvuU......', '.UuuuuuuuU......', '.UUUUUUUUU......', '................'],
    chat: ['................', '..jjjjjjjjjjjj..', '.jllLLLLLLLLLLj.', '.jlLLLLLLLLLLLj.', '.jLLwwLLLLwwLLj.', '.jLwwwwwwwwwwLj.', '.jLwwwwwwwwwwLj.', '.jwwwLwwwwLwwwj.', '.jwwwLwwwwLwwwj.', '.jwwwwwwwwwwwwj.', '.jwwwLLLLLLwwwj.', '.jLLLLLLLLLLLLj.', '..jjjjjjjjLLjj..', '.........jLLj...', '..........jjj...', '................']
  };
  const h = (x, y, s = 0) => { let n = Math.imul(x + 31, 374761393) ^ Math.imul(y + 17, 668265263) ^ Math.imul(s + 7, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const de = (p, u, v, s) => p[Math.floor(h(u, v, s) * p.length)];
  const PASTO = ['#5d9c35', '#69ab3c', '#74b844', '#82cc52'], TIERRA = ['#79553a', '#866043', '#94694a', '#6b4a31'], TABLA = ['#a8854f', '#b8945a', '#9c7a46'];
  // Caras de los bloques: [arriba, izquierda, derecha]
  const BLOQUES = {
    servidor: [(u, v) => de(PASTO, u, v, 1), (u, v) => (v < 3 + h(u, 1, 3) * 2.5 ? de(PASTO, u, v, 1) : de(TIERRA, u, v, 2)), (u, v) => (v < 3 + h(u, 4, 3) * 2.5 ? de(PASTO, u, v, 5) : de(TIERRA, u, v, 6))],
    ajustes: [(u, v) => (u < 1 || v < 1 || u > 14 || v > 14 ? '#5f3b1c' : (u - 1) % 5 === 4 || (v - 1) % 5 === 4 ? '#6e4a26' : de(['#c79a5b', '#d6aa6b', '#b98c4e'], u, v, 7)),
      (u, v) => (v < 3 ? (v === 2 ? '#4a2c14' : '#8a5a2e') : u < 1 || u > 14 || v > 14 ? '#6e4a26' : u > 2 && u < 6 && v > 4 && v < 8 ? '#c9ced6' : u === 4 && v > 7 && v < 13 ? '#4a2c14' : u > 8 && u < 14 && v > 4 && v < 7 ? '#8d939c' : u === 10 && v > 6 && v < 13 ? '#4a2c14' : de(TABLA, u >> 1, v, 8)),
      (u, v) => (v < 3 ? (v === 2 ? '#4a2c14' : '#8a5a2e') : u < 1 || u > 14 || v > 14 ? '#6e4a26' : u > 3 && u < 12 && v > 4 && v < 6 ? '#c9ced6' : u > 3 && u < 12 && v === 6 ? '#8d939c' : u > 9 && u < 12 && v > 5 && v < 12 ? '#4a2c14' : de(TABLA, u >> 1, v, 9))],
    regalo: [(u, v) => (u < 1 || v < 1 || u > 14 || v > 14 ? '#3a2411' : de(['#a8692a', '#b87634', '#9a5e22'], u >> 2, v, 10)),
      (u, v) => (u < 1 || u > 14 || v < 1 || v > 14 || v === 5 ? '#3a2411' : u > 5 && u < 10 && v > 2 && v < 9 ? (u === 6 || v === 3 ? '#ffffff' : '#c9ced6') : de(['#a8692a', '#b87634', '#9a5e22'], u >> 2, v, 11)),
      (u, v) => (u < 1 || u > 14 || v < 1 || v > 14 || v === 5 ? '#3a2411' : de(['#a8692a', '#b87634', '#9a5e22'], u >> 2, v, 12))],
    facebook: [(u, v) => de(['#3f7bf0', '#5b92ff', '#3069dc'], u, v, 13), (u, v) => ((u > 6 && u < 10 && v > 2 && v < 14) || (v > 1 && v < 5 && u > 7 && u < 13) || (v > 6 && v < 10 && u > 4 && u < 12) ? '#ffffff' : de(['#3f7bf0', '#4d86f7', '#3069dc'], u, v, 14)), (u, v) => de(['#3f7bf0', '#4d86f7', '#3069dc'], u, v, 15)]
  };
  const claro = (c, k) => { const n = [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k))); return n; };
  function iso(caras) {
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), im = g.createImageData(32, 32);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const X = x - 16 + .5, Y = y - 1 + .5; let col = null;
      const a = (Y + X / 2), b = (Y - X / 2);                                                     // arriba: rombo de 30 x 15
      if (a >= 0 && a < 15 && b >= 0 && b < 15) col = claro(caras[0](a / 15 * 16 | 0, b / 15 * 16 | 0), 1.06);
      else if (X < 0 && X >= -15) { const v = Y - (15 + X / 2) ; if (v >= 0 && v < 15) col = claro(caras[1]((X + 15) / 15 * 16 | 0, v / 15 * 16 | 0), .82); }
      else if (X >= 0 && X < 15) { const v = Y - (15 - X / 2); if (v >= 0 && v < 15) col = claro(caras[2](X / 15 * 16 | 0, v / 15 * 16 | 0), .6); }
      if (col) { const i = (y * 32 + x) * 4; im.data[i] = col[0]; im.data[i + 1] = col[1]; im.data[i + 2] = col[2]; im.data[i + 3] = 255; }
    }
    g.putImageData(im, 0, 0); return c;
  }
  function plano(filas) {
    const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
    filas.forEach((f, y) => { for (let x = 0; x < f.length; x++) if (COL[f[x]]) { g.fillStyle = COL[f[x]]; g.fillRect(x, y, 1, 1); } }); return c;
  }
  const hechos = {};
  window.CubosArte = {
    tiene: (n) => !!(D[n] || BLOQUES[n]), nombres: [...Object.keys(BLOQUES), ...Object.keys(D)], dibujos: D,
    url(n) { return hechos[n] || (hechos[n] = (BLOQUES[n] ? iso(BLOQUES[n]) : plano(D[n])).toDataURL()); },
    imagen(n) { const i = document.createElement('img'); i.className = 'mc-obj' + (BLOQUES[n] ? ' mc-cubo' : ''); i.alt = ''; i.draggable = false; i.src = this.url(n); return i; }
  };
})();
