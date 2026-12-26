// Datos y fórmulas de la Mina de Antrax. Los usan el juego y la simulación de equilibrio.
// Los niveles de pico y la vida de cada bloque salen de simular a un jugador con 5 toques por segundo
// que compra bien: tarda unas 8,5 horas en llegar a la obsidiana; a ritmo normal, bastante más.
(function (g) {
  'use strict';
  const D = {
    bloques: [
    { nombre: 'Tierra', forma: 'cubo', patron: 'ruido', pal: { h: 28, s: 34, l: -14, v: null }, hp: 30, x: 1.0, req: 0 },
    { nombre: 'Arena', forma: 'cubo', patron: 'ruido', pal: { h: 44, s: 46, l: 8, v: null }, hp: 8301, x: 1.13, req: 31 },
    { nombre: 'Grava', forma: 'roca', patron: 'ruido', pal: { h: 220, s: 4, l: -2, v: 'hsl(220 6% 30%)' }, hp: 152923, x: 1.277, req: 53 },
    { nombre: 'Arcilla', forma: 'cubo', patron: 'ruido', pal: { h: 212, s: 13, l: 2, v: null }, hp: 227275, x: 1.443, req: 63 },
    { nombre: 'Nieve compacta', forma: 'cubo', patron: 'ruido', pal: { h: 200, s: 34, l: 26, v: 'hsl(200 60% 94%)' }, hp: 283150, x: 1.63, req: 67 },
    { nombre: 'Arenisca', forma: 'cubo', patron: 'estratos', pal: { h: 40, s: 40, l: 2, v: null }, hp: 326214, x: 1.842, req: 71 },
    { nombre: 'Roble', forma: 'cubo', patron: 'madera', pal: { h: 30, s: 48, l: -8, v: null }, hp: 371926, x: 2.082, req: 74 },
    { nombre: 'Piedra', forma: 'roca', patron: 'ruido', pal: { h: 235, s: 14, l: 0, v: 'hsl(235 14% 78%)' }, hp: 410802, x: 2.353, req: 77 },
    { nombre: 'Adoquín', forma: 'cubo', patron: 'adoquin', pal: { h: 225, s: 6, l: -4, v: null }, hp: 451044, x: 2.658, req: 78 },
    { nombre: 'Granito', forma: 'roca', patron: 'ruido', pal: { h: 10, s: 30, l: -2, v: 'hsl(8 45% 72%)' }, hp: 493790, x: 3.004, req: 81 },
    { nombre: 'Diorita', forma: 'roca', patron: 'ruido', pal: { h: 0, s: 0, l: 16, v: 'hsl(0 0% 20%)' }, hp: 537819, x: 3.395, req: 82 },
    { nombre: 'Andesita', forma: 'roca', patron: 'ruido', pal: { h: 130, s: 5, l: -6, v: 'hsl(130 8% 66%)' }, hp: 584050, x: 3.836, req: 84 },
    { nombre: 'Ladrillo', forma: 'cubo', patron: 'ladrillo', pal: { h: 10, s: 52, l: -4, v: null }, hp: 620263, x: 4.335, req: 86 },
    { nombre: 'Carbón', forma: 'roca', patron: 'ruido', pal: { h: 220, s: 6, l: -16, v: 'hsl(220 10% 8%)' }, hp: 657041, x: 4.898, req: 87 },
    { nombre: 'Cobre', forma: 'roca', patron: 'ruido', pal: { h: 24, s: 28, l: -2, v: 'hsl(17 78% 55%)' }, hp: 708176, x: 5.535, req: 89 },
    { nombre: 'Piedra profunda', forma: 'roca', patron: 'ruido', pal: { h: 232, s: 10, l: -14, v: 'hsl(232 12% 52%)' }, hp: 747347, x: 6.254, req: 90 },
    { nombre: 'Hierro', forma: 'roca', patron: 'ruido', pal: { h: 210, s: 8, l: 4, v: 'hsl(28 50% 68%)' }, hp: 787474, x: 7.067, req: 91 },
    { nombre: 'Lapislázuli', forma: 'roca', patron: 'ruido', pal: { h: 228, s: 14, l: 0, v: 'hsl(224 85% 52%)' }, hp: 841845, x: 7.986, req: 92 },
    { nombre: 'Cuarzo', forma: 'cubo', patron: 'cristal', pal: { h: 350, s: 16, l: 24, v: 'hsl(350 40% 92%)' }, hp: 884315, x: 9.024, req: 93 },
    { nombre: 'Esmeralda', forma: 'roca', patron: 'ruido', pal: { h: 140, s: 12, l: -2, v: 'hsl(140 75% 48%)' }, hp: 914166, x: 10.197, req: 95 },
    { nombre: 'Oro', forma: 'roca', patron: 'ruido', pal: { h: 42, s: 22, l: -2, v: 'hsl(46 96% 58%)' }, hp: 973828, x: 11.523, req: 96 },
    { nombre: 'Aguamarina', forma: 'cubo', patron: 'cristal', pal: { h: 172, s: 50, l: -2, v: 'hsl(170 80% 76%)' }, hp: 1019920, x: 13.021, req: 98 },
    { nombre: 'Rubí', forma: 'roca', patron: 'ruido', pal: { h: 355, s: 16, l: -4, v: 'hsl(352 85% 52%)' }, hp: 1064489, x: 14.714, req: 99 },
    { nombre: 'Diamante', forma: 'roca', patron: 'ruido', pal: { h: 195, s: 26, l: 2, v: 'hsl(181 92% 64%)' }, hp: 1112981, x: 16.627, req: 100 },
    { nombre: 'Basalto', forma: 'roca', patron: 'ruido', pal: { h: 260, s: 12, l: -20, v: 'hsl(260 10% 40%)' }, hp: 1162062, x: 18.788, req: 101 },
    { nombre: 'Piedra de ámbar', forma: 'cubo', patron: 'cristal', pal: { h: 32, s: 78, l: -4, v: 'hsl(38 98% 62%)' }, hp: 1209357, x: 21.231, req: 102 },
    { nombre: 'Titanio negro', forma: 'roca', patron: 'ruido', pal: { h: 20, s: 12, l: -24, v: 'hsl(205 55% 58%)' }, hp: 1260994, x: 23.991, req: 103 },
    { nombre: 'Cristal de portal', forma: 'cubo', patron: 'cristal', pal: { h: 280, s: 60, l: -2, v: 'hsl(285 90% 72%)' }, hp: 1293222, x: 27.109, req: 104 },
    { nombre: 'Obsidiana', forma: 'roca', patron: 'ruido', pal: { h: 268, s: 34, l: -20, v: 'hsl(278 88% 64%)' }, hp: 1364244, x: 30.633, req: 105 }
    ],
    costo: (b, f, n) => Math.floor(b * Math.pow(f, n)),
    toque: (n) => 1 + n + Math.floor(n * n / 18),   // daño por toque según el nivel del pico
    // aporte = daño por segundo que suma cada nivel
    mejoras: {
      nPico:   { base: 10,    f: 1.2 },
      nAyud:   { base: 40,    f: 1.2,  aporte: 1 },
      nCarr:   { base: 520,   f: 1.2,  aporte: 9 },
      nTala:   { base: 7000,  f: 1.2,  aporte: 110 },
      nMaq:    { base: 95000, f: 1.2,  aporte: 1500 },
      nSuerte: { base: 1500,  f: 1.35, por: 0.08 }  // +8% de minerales por nivel
    },
    bono: 0.25,          // al romper un bloque: 25% de su valor total
    cadaCofre: 12        // un cofre sorpresa cada tantos bloques rotos
  };
  g.MinaDatos = D;
})(typeof window !== 'undefined' ? window : globalThis);
