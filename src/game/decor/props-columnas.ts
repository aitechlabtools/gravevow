// Columnas propias de cada subzona: ocupan las mismas casillas que los pilares de siempre.
import { shade } from '../../shared/palette';
import { type Lienzo, azar, car, lad, madera, pie, type Col, type Props } from './lienzo';

/** Fuste redondo entre basa y capitel. `f` cambia el color en cada punto. */
const fuste = (p: Lienzo, c: Col, h: number, r: number, f?: (x: number, y: number, c: Col) => Col) => {
  p.cj(0.82, 0.82, 4, car(shade(c, -0.12), (k) => pie(k, 2))); p.cj(0.66, 0.66, 3, car(c, (k) => pie(k, 3)), 0, 0, 4);
  for (let y = 0; y < h; y++) for (let x = -r; x <= r; x++) { let k = x < -r * 0.55 ? shade(c, 0.12) : x < r * 0.2 ? c : x < r * 0.65 ? shade(c, -0.18) : shade(c, -0.34); if (azar(x, y, 4) > 0.93) k = shade(k, -0.14); p.p(x, -6 - y + (x * x) / (r * r) * 1.5, f ? f(x, y, k) : k); }
  p.cj(0.66, 0.66, 3, car(c, (k) => pie(k, 5)), 0, 0, h + 5); p.cj(0.82, 0.82, 4, car(shade(c, 0.06), (k) => pie(k, 6)), 0, 0, h + 8);
};
const de = 'pilar del juego';
const sillar = (c: Col) => ({ t: pie(shade(c, 0.15)), i: lad(c, '#24211f', 3), d: lad(shade(c, -0.26), '#1a1817', 4) });
export const COLUMNAS: Props = {
  columna: { nombre: 'Columna del castillo', tipo: 'pie', de, solido: [1, 1], dibuja: (p) => fuste(p, '#6e665c', 34, 6, (_x, y, c) => (y % 9 === 8 ? '#3a352f' : y > 20 && y < 26 ? '#7a1c22' : y === 20 || y === 26 ? '#9a6b1a' : c)) },
  columna_celda: { nombre: 'Pilar con verdín', tipo: 'pie', de, solido: [1, 1], dibuja: (p) => { fuste(p, '#434d46', 30, 7, (x, y, c) => (y % 8 === 7 ? '#1c221e' : azar(x, 1, 2) > 0.62 && y > 12 + azar(x, 2, 2) * 14 ? '#3c5130' : c)); p.rs([-7, -24, 15, 2, '#6d7580'], [-8, -22, 2, 5, '#6d7580']); } },
  columna_agua: { nombre: 'Columna inundada', tipo: 'pie', de, solido: [1, 1], dibuja: (p) => fuste(p, '#466876', 34, 6, (x, y, c) => (y < 6 + azar(x, 3, 1) * 4 ? '#2f6a62' : x % 3 === 0 ? shade(c, -0.16) : c)) },
  columna_marmol: { nombre: 'Columna de mármol', tipo: 'pie', de, solido: [1, 1], dibuja: (p) => fuste(p, '#cec8bc', 38, 6, (x, y, c) => (y < 2 || y > 35 ? '#e8b33a' : (x + 9) % 3 === 0 ? shade(c, -0.16) : c)) },
  columna_roja: { nombre: 'Columna que sangra', tipo: 'pie', de, solido: [1, 1], dibuja: (p) => fuste(p, '#54292c', 34, 6, (x, y, c) => (azar(x, 5, 1) > 0.6 && y > 34 - azar(x, 6, 1) * 30 ? '#a32433' : y % 9 === 8 ? '#1e0c0e' : c)) },
  columna_negra: { nombre: 'Columna encadenada', tipo: 'pie', de, solido: [1, 1], dibuja: (p) => { fuste(p, '#362d43', 40, 6, (x, y, c) => { const k = (y + x * 1.2 + 40) % 13; return k < 2.4 ? ((x + Math.floor(y / 13)) % 3 === 0 ? '#a3abb6' : '#6d7580') : k < 3.2 ? '#0b0810' : c; }); } },
  columna_muralla: { nombre: 'Machón de la muralla', tipo: 'pie', de, solido: [1, 1], dibuja: (p) => { p.cj(0.84, 0.84, 5, sillar('#6a635a')); p.cj(0.66, 0.66, 27, sillar('#625b52'), 0, 0, 5); p.cj(0.84, 0.84, 3, sillar('#746c62'), 0, 0, 32); for (const [x, y] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] as const) p.cj(0.26, 0.26, 5, sillar('#7a7268'), x, y, 35); } },
  columna_muralla_rota: { nombre: 'Machón roto', tipo: 'pie', de, solido: [1, 1], dibuja: (p) => { p.cj(0.84, 0.84, 5, sillar('#6a635a')); p.cj(0.66, 0.66, 11, sillar('#625b52'), 0, 0, 5); p.cj(0.4, 0.66, 6, sillar('#6a635a'), -0.13, 0, 16); p.cj(0.3, 0.3, 5, sillar('#746c62'), -0.18, -0.18, 22); p.rs([8, 4, 7, 5, '#625b52'], [8, 4, 7, 1, '#7a7268'], [-15, 5, 5, 4, '#524b44'], [-9, -3, 4, 3, '#3c5130']); } },
  poste_madera: { nombre: 'Puntal de madera', tipo: 'pie', de, solido: [1, 1], dibuja: (p) => { p.cj(0.7, 0.7, 3, madera('#4a2f1d')); p.cj(0.3, 0.3, 34, madera('#6b4429'), 0, 0, 3); p.l(-12, -26, -3, -34, '#5c3b24', 3); p.l(11, -26, 3, -34, '#4a2f1d', 3); p.cj(1, 0.24, 4, madera('#7a5230'), 0, 0, 37); p.rs([-5, -16, 10, 2, '#8a7a55'], [-5, -13, 10, 1, '#8a7a55']); } },
  poste_farol: { nombre: 'Puntal con farol', tipo: 'pie', de, solido: [1, 1], luz: { c: [1, 0.66, 0.28], r: 3.8, z: 22 }, dibuja: (p) => { p.cj(0.7, 0.7, 3, madera('#4a2f1d')); p.cj(0.3, 0.3, 36, madera('#6b4429'), 0, 0, 3); p.l(2, -36, 11, -36, '#5c3b24', 2); p.r(10, -34, 1, 3, '#6d7580'); p.rs([7, -31, 7, 1, '#6d7580'], [8, -30, 5, 7, '#ffb347'], [9, -29, 3, 4, '#fff1a8'], [7, -23, 7, 1, '#6d7580']); } },
  viga_quemada: { nombre: 'Puntal quemado', tipo: 'pie', de, solido: [1, 1], luz: { c: [1, 0.4, 0.12], r: 2, z: 12 }, dibuja: (p) => { p.cj(0.7, 0.7, 3, madera('#2a201a')); p.cj(0.3, 0.3, 24, madera('#241a15'), 0, 0, 3); p.cj(0.16, 0.3, 7, madera('#1c1410'), -0.06, 0, 27); p.l(3, -20, 16, 2, '#241a15', 3); p.rs([-3, -14, 1, 3, '#e8752b'], [1, -9, 1, 2, '#e8752b'], [-1, -22, 1, 2, '#ffb347'], [8, -11, 2, 1, '#e8752b']); } },
  columna_hollin: { nombre: 'Columna ennegrecida', tipo: 'pie', de, solido: [1, 1], dibuja: (p) => fuste(p, '#4a433c', 32, 6, (x, y, c) => (y % 9 === 8 ? '#1f1b19' : azar(x, y, 7) < y / 40 ? '#26211e' : c)) },
};
