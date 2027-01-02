// Un dibujo propio para cada minijuego, en cuadrícula de 24 × 24 y sin imágenes externas. AX.iconoJuego(id) devuelve un SVG.
(() => {
  'use strict';
  const N = 24, NS = 'http://www.w3.org/2000/svg';
  function lienzo() {
    const a = new Array(N * N).fill(''), p = {
      a, px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) a[y * N + x] = c; },
      r(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.px(x + i, y + j, c); },
      o(cx, cy, rx, ry, c) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) a[y * N + x] = c; },
      f(x, y, filas, pal) { filas.forEach((s, j) => [...s].forEach((k, i) => { if (pal[k]) p.px(x + i, y + j, pal[k]); })); },
      borde(c) { const b = a.slice(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!b[y * N + x] && ((x && b[y * N + x - 1]) || (x < N - 1 && b[y * N + x + 1]) || (y && b[y * N + x - N]) || (y < N - 1 && b[y * N + x + N]))) a[y * N + x] = c; }
    }; return p;
  }
  const GEMA = ['..aaaa..', '.abbbba.', 'abbccbda', 'abccccda', 'accccdda', '.accdda.', '..adda..', '...aa...'];
  const gema = (p, x, y, o, luz, c, s) => p.f(x, y, GEMA, { a: o, b: luz, c, d: s });
  const D = {
    mina(p) {   // pico de diamante
      for (let i = 0; i < 14; i++) { p.r(3 + i, 19 - i, 3, 1, '#8a5a2c'); p.px(3 + i, 19 - i, '#c08a4a'); p.px(5 + i, 19 - i, '#5e3a18'); }
      p.f(7, 2, ['..aaaaaaaa.....', '.abbbbbbbbba...', '.accccccccbba..', '..aaaaaaaccbba.', '.........adcba.', '..........acba.', '..........acbba', '...........acba', '...........acba', '...........acba', '...........acba', '...........adca', '............aa.'], { a: '#0f5a6a', b: '#c8fbff', c: '#46d6e0', d: '#1f98a8' });
    },
    memoria(p) {   // cuatro fichas: dos caras iguales y dos boca abajo
      const f = (x, y, cara) => { p.r(x, y, 9, 9, cara ? '#58c04e' : '#6a48d0'); p.r(x, y, 9, 1, cara ? '#9cf08c' : '#a88cff'); p.r(x, y, 1, 9, cara ? '#9cf08c' : '#a88cff'); p.r(x, y + 8, 9, 1, cara ? '#2f7a2c' : '#3c2490'); p.r(x + 8, y, 1, 9, cara ? '#2f7a2c' : '#3c2490');
        if (cara) { p.r(x + 2, y + 2, 2, 2, '#10240e'); p.r(x + 5, y + 2, 2, 2, '#10240e'); p.r(x + 4, y + 4, 1, 3, '#10240e'); p.r(x + 3, y + 5, 3, 2, '#10240e'); } else { p.r(x + 4, y + 2, 1, 5, '#ffd36a'); p.r(x + 2, y + 4, 5, 1, '#ffd36a'); p.r(x + 3, y + 3, 3, 3, '#ffd36a'); p.px(x + 4, y + 4, '#fff6d0'); } };
      f(2, 2, 1); f(13, 2, 0); f(2, 13, 0); f(13, 13, 1);
    },
    atrapa(p) {   // esmeralda que cae en una cubeta
      gema(p, 8, 1, '#0b5a2c', '#d0ffe0', '#38dc78', '#17914a'); p.r(5, 3, 1, 4, '#ffffff'); p.r(18, 2, 1, 4, '#ffffff'); p.r(3, 6, 1, 3, '#b8ffd2'); p.r(20, 6, 1, 3, '#b8ffd2');
      for (let i = 0; i < 10; i++) { const m = Math.floor(i / 3), w = 18 - m * 2; p.r(3 + m, 12 + i, w, 1, '#b4bccb'); p.r(3 + m, 12 + i, 3, 1, '#eef2fa'); p.r(3 + m + w - 4, 12 + i, 4, 1, '#717a8e'); }
      p.r(3, 11, 18, 2, '#dfe5f0'); p.r(5, 12, 14, 2, '#2a3040');
    },
    candy(p) {   // tres gemas de forma distinta
      p.f(8, 1, ['...aa...', '..abba..', '.abccca.', 'abccccda', 'abccccda', '.accdda.', '..adda..', '...aa...'], { a: '#8a5e08', b: '#fff6c8', c: '#ffcf3d', d: '#d08a10' });
      p.f(2, 12, ['..aaaaa..', '.abbccca.', 'abbccccda', 'abcccccda', 'accccccda', 'accccccda', 'acccccdda', '.addddda.', '..aaaaa..'], { a: '#7a1020', b: '#ffd0d6', c: '#ff4d5e', d: '#c02038' });
      p.f(13, 12, ['aaaaaaaaa', 'abbbbbbca', 'abccccdda', 'abccccdda', 'abccccdda', 'abccccdda', 'abccccdda', 'acdddddda', 'aaaaaaaaa'], { a: '#1a2a80', b: '#d0dcff', c: '#4d7cff', d: '#2c50c8' });
    },
    trivia(p) {   // libro con signo de pregunta
      p.r(3, 2, 17, 20, '#a83a2a'); p.r(3, 2, 3, 20, '#6e2016'); p.r(6, 2, 14, 1, '#e0685a'); p.r(5, 19, 15, 2, '#f4e6c4'); p.r(5, 20, 15, 1, '#c8b48a'); p.r(4, 21, 16, 1, '#6e2016');
      p.f(9, 5, ['.aaaaa.', 'aaaaaaa', 'aa...aa', '....aaa', '...aaa.', '...aa..', '...aa..', '.......', '...aa..', '...aa..'], { a: '#ffd86a' }); p.r(10, 5, 5, 1, '#fff2b8');
    },
    ninja(p) {   // espada con destellos
      for (let i = 0; i < 13; i++) { p.r(8 + i, 14 - i, 3, 1, '#46d6e0'); p.px(8 + i, 14 - i, '#d8fdff'); p.px(10 + i, 14 - i, '#1f98a8'); } p.r(20, 2, 2, 2, '#d8fdff');
      p.f(3, 11, ['..aa......', '.abba.....', '..abba....', '...abba...', '...cabba..', '..ccdabba.', '.cce..abba', 'cce....aa.', 'ce........'], { a: '#0f5a6a', b: '#2fb4c4', c: '#a06a34', d: '#7a4a20', e: '#5e3a18' });
for (const [x, y] of [[4, 4], [19, 17]]) { p.r(x, y - 2, 1, 5, '#ffffff'); p.r(x - 2, y, 5, 1, '#ffffff'); } p.px(8, 2, '#8ff3ff'); p.px(21, 12, '#8ff3ff'); p.px(15, 20, '#8ff3ff');
    },
    defensa(p) {   // torre con bandera
      p.r(11, 0, 1, 7, '#8a5a2c'); p.f(12, 0, ['aaaaaa', 'aabaa.', 'aaaa..', 'aaaaa.'], { a: '#ff4d4d', b: '#ffd0b0' });
      p.r(6, 9, 12, 14, '#8d93a6'); p.r(6, 9, 3, 14, '#b9c0d2'); p.r(15, 9, 3, 14, '#5f6578'); for (const x of [4, 9, 14]) p.r(x, 5, 5 - (x === 14 ? 0 : 1), 3, '#a7aec1'); p.r(4, 8, 15, 3, '#a7aec1'); p.r(4, 10, 15, 1, '#5f6578'); p.r(17, 5, 2, 5, '#6d7488');
      p.r(7, 13, 3, 1, '#6d7488'); p.r(13, 15, 3, 1, '#4c5264'); p.r(7, 18, 2, 1, '#6d7488'); p.r(10, 17, 5, 6, '#3a2210'); p.r(11, 16, 3, 1, '#3a2210'); p.r(11, 18, 3, 5, '#ffb347'); p.r(12, 12, 1, 3, '#ffe08a');
    },
    corredor(p) {   // bota con ala
      p.f(6, 3, ['..aaaaaaa.....', '..abbbbba.....', '..acccccd.....', '..acccccd.....', '..acccccd.....', '..acccccd.....', '..acccccdd....', '..accccccddd..', '..accccccccdd.', '..acccccccccdd', '..eeeeeeeeeeee', '..ffffffffffff', '..ff..ff..ff..'], { a: '#8a4a1c', b: '#ffe2a8', c: '#d8843a', d: '#a45a20', e: '#f4f0e8', f: '#5a3418' });
      p.f(1, 5, ['aa......', 'baaa....', '.bbaaa..', 'aaabaaa.', '.bbaaaa.', '..aabaa.', '..bbaa..', '....b...'], { a: '#ffffff', b: '#a8d8f8' }); p.r(1, 16, 5, 1, '#5cd6ff'); p.r(0, 19, 6, 1, '#5cd6ff'); p.r(3, 21, 3, 1, '#5cd6ff');
    },
    forja(p) {   // yunque con lingote al rojo vivo
      p.r(1, 11, 5, 2, '#6d7488'); p.r(3, 13, 4, 1, '#565c70'); p.r(5, 10, 17, 5, '#7d849a'); p.r(2, 10, 20, 1, '#c4cbdc'); p.r(5, 14, 17, 1, '#4c5264'); p.r(9, 15, 8, 3, '#565c70'); p.r(9, 15, 2, 3, '#7d849a'); p.r(6, 18, 14, 4, '#6d7488'); p.r(6, 18, 14, 1, '#aab2c6'); p.r(6, 21, 14, 1, '#3f4556');
      p.r(8, 6, 11, 4, '#ff7a1f'); p.r(9, 5, 9, 1, '#ffe08a'); p.r(8, 6, 11, 1, '#ffb347'); p.r(8, 9, 11, 1, '#c23a10'); for (const [x, y] of [[6, 3], [10, 1], [14, 2], [19, 3], [21, 6], [4, 7]]) { p.px(x, y, '#ffe08a'); p.px(x, y + 1, '#ff9a3d'); }
    },
    pesca(p) {   // pez y anzuelo
      p.f(3, 9, ['......aaaaaa......', 'a...aabbbbbbaa....', 'aa.abbbbbbbbbba...', 'acabccccccccbbba..', 'accccdcccdcccbeba.', 'acccccccccccccbbba', 'accccdcccdccccccca', 'acafffffffffffffa.', 'aa.afffffffffffa..', 'a...aaffffffaa....', '......aaaaaa......'], { a: '#8a3410', b: '#ffc27a', c: '#ff8a3c', d: '#d8601c', e: '#1a0c08', f: '#ffe6c4' });
      p.r(20, 0, 1, 9, '#e8eefc'); p.f(16, 7, ['...bb', '....b', 'b...b', 'bb..b', '.bbb.'], { b: '#c4cbdc' });
    },
    norte(p) {   // casco con cuernos
      p.f(0, 2, ['.a....................a.', 'aba..................aba', 'abca................acba', 'abcca..............accba', '.abcca............accba.', '.abcccaa........aacccba.', '..abccccdd....ddccccba..', '...aabccd......dccbaa...', '.....aaa........aaa.....'], { a: '#a08a60', b: '#fff8e4', c: '#eadbb4', d: '#c0a878' });
      p.o(12, 13, 7.5, 8, '#8d9ab4'); p.r(0, 14, 24, 8, ''); p.r(7, 7, 3, 7, '#c9d4e8'); p.r(16, 8, 3, 6, '#5f6b84'); p.r(11, 5, 2, 9, '#ffc83d'); p.r(12, 5, 1, 9, '#b8800c'); p.r(4, 13, 16, 3, '#ffc83d'); p.r(4, 15, 16, 1, '#b8800c'); for (const x of [5, 9, 14, 18]) p.px(x, 14, '#fff2b8');
      p.r(5, 16, 3, 5, '#7885a0'); p.r(16, 16, 3, 5, '#5f6b84'); p.r(11, 16, 2, 5, '#8d9ab4'); p.r(8, 17, 3, 2, '#6ff0c8'); p.r(13, 17, 3, 2, '#6ff0c8');
    },
    caldero(p) {   // caldero que burbujea
      p.o(12, 15, 9.5, 7.5, '#3c4256'); p.o(9, 14, 4, 5, '#5c647e'); p.r(2, 9, 20, 3, '#6d7590'); p.r(2, 9, 20, 1, '#a7b0ca'); p.r(4, 9, 16, 2, '#a236f0'); p.r(5, 9, 6, 1, '#e6b0ff'); p.r(5, 21, 3, 2, '#2a2e3e'); p.r(16, 21, 3, 2, '#2a2e3e'); p.r(17, 11, 2, 4, '#c66bff'); p.r(17, 15, 1, 1, '#c66bff');
      p.o(8, 6, 2.5, 2.5, '#c66bff'); p.px(7, 5, '#ffffff'); p.o(14.500, 4, 3, 3, '#7be04a'); p.px(13, 3, '#ffffff'); p.r(18, 6, 2, 2, '#c66bff'); p.r(10, 1, 2, 2, '#e6b0ff');
    },
    torre(p) {   // torre de tres pisos con ventanas encendidas y bandera
      p.r(11, 1, 1, 5, '#c9d4e8'); p.r(12, 1, 6, 3, '#ffcf4a'); p.r(12, 3, 6, 1, '#d8902a'); p.r(4, 5, 16, 2, '#9aa3b8'); for (const x of [4, 8, 12, 16, 19]) p.r(x, 4, x === 19 ? 1 : 2, 1, '#c4ccdc');
      [['#e8b070', '#ffe48a'], ['#58b8e8', '#d8f6ff'], ['#c878e8', '#ffd8ff']].forEach(([a, b], i) => { const y = 7 + i * 5; p.r(5, y, 14, 4, '#2a1a30'); p.r(6, y, 12, 4, a); p.r(7, y + 1, 3, 2, b); p.r(14, y + 1, 3, 2, b); p.r(11, y + 1, 2, 3, '#3a2234'); p.px(11, y + 1, '#ffd0a0'); p.px(12, y + 1, '#ffd0a0'); p.r(4, y + 4, 16, 1, '#8a5a34'); });
      p.r(3, 22, 18, 1, '#58c04e'); p.r(3, 23, 18, 1, '#2f7a2c');
    },
    montacargas(p) {   // elevador de mina con unos ojos dentro
      p.r(11, 0, 2, 4, '#a9b2c4'); p.r(3, 3, 18, 3, '#d08a3c'); p.r(3, 3, 18, 1, '#ffcf8a'); p.r(3, 6, 18, 16, '#140c18'); p.r(3, 6, 3, 16, '#b8702c'); p.r(18, 6, 3, 16, '#8a4f1c'); p.r(2, 21, 20, 2, '#d08a3c'); p.r(2, 22, 20, 1, '#7a4418');
      p.r(8, 11, 3, 3, '#ff5a2a'); p.r(13, 11, 3, 3, '#ff5a2a'); p.px(9, 12, '#fff2b0'); p.px(14, 12, '#fff2b0'); p.r(8, 17, 8, 2, '#f0e6d0'); for (const x of [9, 11, 13, 15]) p.px(x, 18, '#140c18'); p.r(6, 6, 1, 15, '#c9d4e8'); p.r(17, 6, 1, 15, '#8d9ab4');
    },
    cartas(p) {   // abanico de cartas
      const c = (x, y, inc, a, b) => { for (let j = 0; j < 15; j++) { const d = Math.round((7 - j) * inc); p.r(x + d, y + j, 10, 1, j === 0 || j === 14 ? '#1a0f38' : a); p.px(x + d, y + j, '#1a0f38'); p.px(x + d + 9, y + j, '#1a0f38'); if (j > 2 && j < 12) p.r(x + d + 2, y + j, 6, 1, b); } };
      c(3, 5, -.35, '#ff8a7a', '#b83040'); c(11, 5, .35, '#7ad4ff', '#2460b8'); c(7, 6, 0, '#fff0c8', '#5a34b8');
      p.f(9, 10, ['..aa..', '.abba.', 'abbbba', 'abbbba', '.abba.', '..aa..'], { a: '#ffb020', b: '#ffe88a' });
    }
  };
  const hechos = {};
  AX.iconoJuego = (id) => {
    if (!hechos[id]) {
      const p = lienzo(); (D[id] || D.mina)(p); p.borde('#120a20'); let h = '';
      for (let y = 0; y < N; y++) for (let x = 0; x < N;) { const c = p.a[y * N + x]; let k = x + 1; while (k < N && p.a[y * N + k] === c) k++; if (c) h += `<rect x="${x}" y="${y}" width="${k - x}" height="1" fill="${c}"/>`; x = k; }
      hechos[id] = h;
    }
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', `0 0 ${N} ${N}`); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = hechos[id]; return s;
  };
})();
