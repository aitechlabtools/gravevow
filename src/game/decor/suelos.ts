// Suelos de la nueva identidad: cada material se pinta en una casilla de 32×16 con sus variantes. Colores planos, como drawFloorTs.
import { PAL, shade } from '../../shared/palette';
import { Lienzo, azar, type Col } from './lienzo';

type Punto = (x: number, y: number, px: number, py: number, v: number) => Col;
export interface Suelo { f: Punto; n: number }
const g3 = (c: [Col, Col, Col], n: number) => (n < 0.2 ? c[0] : n < 0.78 ? c[1] : c[2]);

/** Losas: `k` por lado. Junta oscura, canto de luz arriba y losas de tono distinto. `extra` pinta encima. */
const losas = (k: number, junta: Col, c: [Col, Col, Col], extra?: (x: number, y: number, px: number, py: number, v: number, col: Col) => Col): Punto => (x, y, px, py, v) => {
  const a = x * k, b = y * k, i = Math.floor(a), j = Math.floor(b), fa = a - i, fb = b - j, w = 0.055 * k;
  let col = g3(c, azar(px, py, v * 7 + 3) * 0.45 + azar(i, j, v + 31) * 0.55);
  if (fa < w || fb < w) col = junta; else if (fa < w * 2 || fb < w * 2) col = shade(col, 0.09);
  return extra ? extra(x, y, px, py, v, col) : col;
};
/** Adoquines irregulares. */
const adoquin = (junta: Col, c: [Col, Col, Col], k = 3): Punto => (x, y, px, py, v) => {
  let d = 9, d2 = 9, id = 0; const X = x * k, Y = y * k;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = Math.floor(X) + i, cy = Math.floor(Y) + j, wx = ((cx % k) + k) % k, wy = ((cy % k) + k) % k, borde = wx === 0 || wy === 0 || wx === k - 1 || wy === k - 1, s = borde ? 0 : v;
    const q = Math.hypot(X - cx - 0.3 - azar(wx, wy, 5 + s) * 0.4, Y - cy - 0.3 - azar(wx, wy, 9 + s) * 0.4);
    if (q < d) { d2 = d; d = q; id = azar(wx, wy, 13 + v); } else if (q < d2) d2 = q;
  }
  if (d2 - d < 0.16) return junta;
  return g3(c, id * 0.7 + azar(px, py, v) * 0.3);
};
const tierra = (c: [Col, Col, Col], motas: Col[], prob: number): Punto => (_x, _y, px, py, v) => {
  const n = azar(px, py, v * 5 + 1), m = azar(Math.floor(px / 3), Math.floor(py / 2), v + 11);
  if (m < prob) return motas[Math.floor(azar(Math.floor(px / 3), Math.floor(py / 2), v + 23) * motas.length)];
  return g3(c, n * 0.55 + azar(Math.floor(px / 5), Math.floor(py / 3), v) * 0.45);
};
const tablas = (c: [Col, Col, Col], junta: Col, eje: 'x' | 'y', extra?: (n: number, col: Col) => Col): Punto => (x, y, px, py, v) => {
  const a = (eje === 'x' ? y : x) * 4, l = eje === 'x' ? x : y, i = Math.floor(a), corte = azar(i, v, 3);
  if (a - i < 0.17 || Math.abs(l - corte) < 0.03) return junta;
  const col = g3(c, azar(i, v, 41) * 0.6 + azar(Math.floor(l * 9), i, v) * 0.4);
  return extra ? extra(azar(px, py, v + 77), col) : col;
};
const agua = (hondo: Col, medio: Col, brillo: Col): Punto => (_x, _y, px, py, v) => {
  const o = Math.sin((px + v * 9) * 0.32 + py * 0.9) + Math.sin(py * 1.3 - (px + v * 5) * 0.17);
  if (o > 1.62) return brillo; if (o > 0.75) return medio; return azar(px, py, v) > 0.94 ? medio : hondo;
};
const lava = (corteza: Col, media: Col, viva: Col, blanca: Col, costra = 0.3): Punto => (_x, _y, px, py, v) => {
  const n = azar(Math.floor((px + py) / 5), Math.floor((py * 2 - px) / 7), v + 2), o = Math.sin(px * 0.35 + v * 2) + Math.cos(py * 0.8 - px * 0.12 + v);
  if (n < costra) return o > 0.9 ? media : corteza; if (o > 1.45) return blanca; if (o > 0.2) return viva; return media;
};
const grieta = (x: number, y: number, v: number) => Math.abs(y - 0.5 - Math.sin(x * 7 + v * 2.1) * 0.13 - (azar(Math.floor(x * 9), v, 3) - 0.5) * 0.16) < 0.035;

/** Todos los suelos. Clave: <subzona>.<material>. */
export const SUELOS: Record<string, Suelo> = {
  // ── Afueras ──
  'afueras.hierba': { n: 5, f: tierra(['#25321f', '#2d3c24', '#37492b'], ['#3c5130', '#4a6238', '#3a2a1c', '#2a3820'], 0.34) },
  'afueras.barro': { n: 4, f: tierra(['#32241a', '#3f2d20', '#4b3727'], ['#2b1f16', '#58422f', '#33402a'], 0.16) },
  'afueras.camino': { n: 4, f: (x, y, px, py, v) => { const q = adoquin('#2c2119', ['#4f463c', '#5f554a', '#70665a'])(x, y, px, py, v); return azar(Math.floor(x * 3), Math.floor(y * 3), v + 51) < 0.42 ? tierra(['#32241a', '#3f2d20', '#4b3727'], ['#33402a'], 0.12)(x, y, px, py, v) : q; } },
  'afueras.losa': { n: 4, f: losas(2, '#2a2620', ['#4a463e', '#5a554c', '#6b665b'], (x, y, _px, _py, v, c) => (azar(Math.floor(x * 8), Math.floor(y * 8), v + 5) < 0.17 ? '#3c5130' : c)) },
  'afueras.quemado': { n: 4, f: tablas(['#1d1613', '#2a201a', '#372a21'], '#0f0b0a', 'x', (n, c) => (n > 0.985 ? PAL.fire1 : c)) },
  'afueras.paja': { n: 4, f: (_x, _y, px, py, v) => { const n = azar(Math.floor((px + py) / 3), py, v); return n < 0.3 ? '#a8873f' : n < 0.5 ? '#c7a552' : n < 0.62 ? '#7d6230' : '#4b3727'; } },
  // ── Castillo ──
  'castillo.losa': { n: 5, f: losas(1, '#26221f', ['#4c463f', '#5b544c', '#6c645a'], (x, y, _p, _q, v, c) => (v === 3 && grieta(x, y, v) ? '#2a2521' : c)) },
  'castillo.damero': { n: 2, f: (x, y, px, py, v) => losas(1, '#1b1817', v ? ['#2c2827', '#363130', '#403a38'] : ['#7a7063', '#8b8072', '#9a8f80'])(x, y, px, py, v) },
  'castillo.tablas': { n: 4, f: tablas(['#4a2f1d', '#5c3b24', '#6b4429'], '#2a1c14', 'x') },
  'castillo.hollin': { n: 4, f: losas(1, '#141110', ['#25201d', '#302a26', '#3b342f'], (x, y, _p, _q, v, c) => (azar(Math.floor(x * 10), Math.floor(y * 10), v) > 0.95 ? '#5b544c' : c)) },
  'castillo.patio': { n: 4, f: adoquin('#2a2620', ['#4f4a42', '#605a50', '#736c60']) },
  // ── Mazmorras ──
  'calabozos.losa': { n: 5, f: losas(2, '#161b18', ['#2b322d', '#363f39', '#434e46'], (x, y, _p, _q, v, c) => (azar(Math.floor(x * 7), Math.floor(y * 7), v + 5) < 0.1 ? '#3c5130' : c)) },
  'calabozos.mojado': { n: 4, f: losas(2, '#101a19', ['#22302d', '#2a3d3a', '#345049'], (x, y, _p, _q, v, c) => (Math.sin(x * 9 + v) + Math.cos(y * 8 + v * 2) > 1.15 ? '#3f7468' : c)) },
  'calabozos.tierra': { n: 4, f: tierra(['#231e18', '#2f2820', '#3b3228'], ['#1b1712', '#4c4334', '#2f3a28'], 0.18) },
  'calabozos.paja': { n: 4, f: (_x, _y, px, py, v) => { const n = azar(Math.floor((px + py) / 3), py, v); return n < 0.2 ? '#7d6a38' : n < 0.32 ? '#99834a' : n < 0.5 ? '#54482a' : '#2f2820'; } },
  'calabozos.reja': { n: 1, f: (x, y) => { const a = (x * 5) % 1, b = (y * 5) % 1; return x < 0.06 || y < 0.06 || x > 0.94 || y > 0.94 ? PAL.steel1 : a < 0.28 ? PAL.steel1 : b < 0.2 ? PAL.steel0 : '#0b1210'; } },
  // ── Osario ──
  'osario.losa': { n: 5, f: losas(1, '#1d1b1a', ['#46423b', '#544f46', '#635d52'], (x, y, _p, _q, v, c) => (v === 2 && grieta(y, x, v) ? '#26231f' : c)) },
  'osario.hueso': { n: 5, f: (_x, _y, px, py, v) => { const n = azar(Math.floor(px / 3), Math.floor(py / 2), v), m = azar(px, py, v + 9); return n > 0.8 ? (m > 0.8 ? PAL.bone1 : '#857e6c') : n > 0.56 ? '#5d584c' : m < 0.25 ? '#2f2c26' : '#3f3b33'; } },
  'osario.polvo': { n: 4, f: tierra(['#3f3b34', '#4c473e', '#59534a'], ['#8a8371', '#332f29', '#6e6756'], 0.12) },
  'osario.calavera': { n: 5, f: (x, y, px, py, v) => { if (azar(Math.floor(x * 2), Math.floor(y * 2), v + 91) < 0.42) return tierra(['#3a362f', '#454038', '#504a41'], ['#6e6756', '#2f2c26'], 0.14)(x, y, px, py, v); const a = (x * 2) % 1 - 0.5, b = (y * 2) % 1 - 0.5, d = Math.hypot(a, b); if (d > 0.42) return '#2a2722'; const c = azar(Math.floor(x * 2), Math.floor(y * 2), v); if (Math.hypot(a - 0.12, b + 0.08) < 0.1 || Math.hypot(a + 0.06, b - 0.14) < 0.1) return '#1c1a17'; return d > 0.34 ? '#5d584c' : c > 0.6 ? '#a49c86' : azar(px, py, 3) > 0.5 ? '#8a8371' : '#958d79'; } },
  // ── Catacumbas ──
  'catacumbas.agua': { n: 4, f: agua('#12303a', '#1b4652', '#4d97a3') },
  'catacumbas.losa': { n: 5, f: losas(2, '#0f1c22', ['#2b434d', '#36535f', '#446875'], (x, y, _p, _q, v, c) => (azar(Math.floor(x * 7), Math.floor(y * 7), v + 5) < 0.12 ? '#2f6a62' : c)) },
  'catacumbas.hundida': { n: 4, f: (x, y, px, py, v) => { const l = losas(2, '#12303a', ['#27444e', '#30525d', '#3a616c'])(x, y, px, py, v), n = Math.sin(x * 6 + v * 1.7) + Math.cos(y * 5 - v); return n > 0.35 ? agua('#143640', '#1e4c58', '#58a5af')(x, y, px, py, v) : l; } },
  'catacumbas.tablas': { n: 4, f: tablas(['#38302a', '#473c32', '#574a3c'], '#10262e', 'y') },
  // ── Panteón ──
  'panteon.marmol': { n: 5, f: losas(1, '#7d776d', ['#aca598', '#bdb6a9', '#cec8bc'], (_x, _y, px, py, v, c) => (Math.abs(Math.sin((px + py * 2.3 + v * 11) * 0.21)) < 0.07 ? shade(c, -0.16) : c)) },
  'panteon.negro': { n: 4, f: losas(1, '#17151b', ['#2b2832', '#35313d', '#403b49'], (_x, _y, px, py, v, c) => (Math.abs(Math.sin((px + py * 2.3 + v * 11) * 0.21)) < 0.06 ? '#6e6779' : c)) },
  'panteon.oro': { n: 2, f: (x, y, px, py, v) => { const d = Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5)); if (Math.abs(d - 0.36) < 0.045) return PAL.gold2; if (d < 0.13) return PAL.gold1; return losas(1, '#7d776d', ['#aca598', '#bdb6a9', '#cec8bc'])(x, y, px, py, v); } },
  // ── Cripta Carmesí ──
  'carmesi.losa': { n: 5, f: losas(2, '#5e0f1c', ['#33191b', '#402023', '#4e282a'], (x, y, _p, _q, v, c) => (azar(Math.floor(x * 6), Math.floor(y * 6), v + 5) < 0.07 ? '#8e1c2c' : c)) },
  'carmesi.sangre': { n: 4, f: agua('#4a0b16', '#6e1220', '#c4283b') },
  'carmesi.negro': { n: 4, f: losas(1, '#0e0809', ['#241517', '#2d1b1d', '#382224'], (x, y, _p, _q, v, c) => (v > 1 && grieta(x, y, v) ? '#a32433' : c)) },
  // ── Puertas del Abismo ──
  'puertas.basalto': { n: 5, f: (x, y, px, py, v) => { const q = adoquin('#0c0909', ['#231c20', '#2d252a', '#393036'], 2)(x, y, px, py, v); return q; } },
  'puertas.ascua': { n: 4, f: (x, y, px, py, v) => { const q = adoquin('#0c0909', ['#231c20', '#2d252a', '#393036'], 2)(x, y, px, py, v); return q !== '#0c0909' ? q : azar(Math.floor(px / 7), Math.floor(py / 4), v + 61) < 0.52 ? '#1a0f0d' : azar(px, py, v) > 0.45 ? '#c4501b' : '#7a2a10'; } },
  'puertas.obsidiana': { n: 4, f: losas(1, '#08070b', ['#19161f', '#211d29', '#2c2737'], (x, y, _p, _q, v, c) => (v > 1 && Math.abs(x + y * 0.5 - 0.7) < 0.04 && y > 0.25 && y < 0.7 ? '#4a4460' : c)) },
  'puertas.azufre': { n: 4, f: tierra(['#2c2320', '#372c26', '#43362c'], ['#b99a2c', '#8a7022', '#5a4a24'], 0.2) },
  // ── Ríos de Fuego ──
  'rios.ceniza': { n: 5, f: tierra(['#3b3634', '#474140', '#54504d'], ['#2c2726', '#68625e', '#5a4a40'], 0.16) },
  'rios.roca': { n: 5, f: adoquin('#1a1211', ['#332826', '#3f3230', '#4d3f3b'], 2) },
  'rios.costra': { n: 4, f: (x, y, px, py, v) => { const q = adoquin('#000001', ['#2a1c19', '#34231f', '#402c26'], 2)(x, y, px, py, v); return q !== '#000001' ? q : azar(Math.floor(px / 7), Math.floor(py / 4), v + 61) < 0.5 ? '#160d0b' : azar(px, py, v) > 0.72 ? PAL.fire2 : azar(px, py, v) > 0.3 ? PAL.fire1 : PAL.fire0; } },
  'rios.lava': { n: 4, f: lava('#5a1c0c', '#b8420f', '#e8752b', '#ffd166', 0.24) },
  // ── Trono de las Cadenas ──
  'trono.losa': { n: 5, f: losas(1, '#0b0810', ['#221b2b', '#2b2336', '#362d43'], (x, y, _p, _q, v, c) => (v === 4 && grieta(x, y, v) ? '#7a1a2c' : c)) },
  'trono.hierro': { n: 3, f: (x, y, px, py, v) => { const c = g3(['#30343c', '#3a3f48', '#474d57'], azar(px, py, v)); if (x < 0.06 || y < 0.06) return '#0b0810'; if ((Math.abs(x - 0.16) < 0.05 || Math.abs(x - 0.88) < 0.05) && (Math.abs(y - 0.16) < 0.05 || Math.abs(y - 0.88) < 0.05)) return PAL.steel2; return c; } },
  'trono.ascua': { n: 4, f: losas(1, '#8e1c2c', ['#221b2b', '#2b2336', '#362d43']) },
};
/** Fuera de los muros: lo que se ve alrededor de las salas. */
export const FUERA: Record<string, Suelo> = {
  'fuera.bosque': { n: 5, f: tierra(['#161f16', '#1b261a', '#212e1f'], ['#263423', '#2d3c26', '#1f1812'], 0.3) },
  'fuera.tejado': { n: 3, f: (x, y, _p, _q, v) => { const f = Math.floor(y * 5), k = (x * 4 + (f % 2) * 0.5) % 1; return y * 5 - f < 0.2 || k < 0.12 ? '#141110' : g3(['#2a211d', '#332824', '#3d302a'], azar(Math.floor(x * 4 + (f % 2) * 0.5), f, v)); } },
  'fuera.roca': { n: 4, f: tierra(['#101312', '#151918', '#1b201e'], ['#222926', '#0c0f0e'], 0.22) },
  'fuera.hueso': { n: 4, f: (_x, _y, px, py, v) => { const n = azar(Math.floor(px / 3), Math.floor(py / 2), v); return n > 0.8 ? '#5d584c' : n > 0.6 ? '#3d3931' : '#1d1b18'; } },
  'fuera.aguanegra': { n: 4, f: agua('#0a1b22', '#10303a', '#2c6b78') },
  'fuera.jardin': { n: 3, f: losas(2, '#1d1b22', ['#34313b', '#3d3945', '#474250']) },
  'fuera.sangre': { n: 4, f: agua('#28070d', '#430c16', '#8e1c2c') },
  'fuera.sima': { n: 4, f: (_x, _y, px, py, v) => { const o = Math.sin(px * 0.2 + v * 2) + Math.cos(py * 0.6 + px * 0.1 + v * 3); return o > 1.75 ? '#c4501b' : o > 1.55 ? '#6a2410' : azar(px, py, v) > 0.93 ? '#1d1312' : '#0d0809'; } },
  'fuera.lava': { n: 4, f: lava('#4a160b', '#a5380d', '#e0681f', '#ffc957', 0.34) },
  'fuera.abismo': { n: 4, f: (_x, _y, px, py, v) => { const n = azar(px, py, v); return n > 0.985 ? '#5c1a2c' : n > 0.93 ? '#17111f' : '#0b0810'; } },
};
export const ALFOMBRAS: Record<string, [Col, Col, Col]> = { roja: ['#7a1c22', '#8e2830', PAL.gold1], quemada: ['#4a1a1c', '#5a2224', '#6b4a12'], morada: ['#4a2f5c', '#5a3b70', PAL.gold2], negra: ['#2a1218', '#3a1820', '#8e1c2c'], azul: ['#2b3f6b', '#35507f', PAL.gold1] };

export function pintaSuelo(clave: string, v: number): HTMLCanvasElement {
  const s = SUELOS[clave] ?? FUERA[clave], p = new Lienzo(32, 16, 16, 8);
  p.suelo(-0.5, -0.5, 0.5, 0.5, (gx, gy, px, py) => s.f(gx + 0.5, gy + 0.5, px + 16, py + 8, v)); return p.c;
}
/** Alfombra con su ribete: bits 1 norte, 2 este, 4 sur, 8 oeste. */
export function pintaAlfombra(tipo: string, borde: number): HTMLCanvasElement {
  const [a, b, oro] = ALFOMBRAS[tipo], p = new Lienzo(32, 16, 16, 8);
  p.suelo(-0.5, -0.5, 0.5, 0.5, (gx, gy, px, py) => {
    const x = gx + 0.5, y = gy + 0.5, d = Math.min(borde & 1 ? y : 1, borde & 2 ? 1 - x : 1, borde & 4 ? 1 - y : 1, borde & 8 ? x : 1);
    if (d < 0.05) return shade(a, -0.45); if (d > 0.13 && d < 0.21) return oro;
    if (tipo === 'quemada' && azar(Math.floor(px / 4), Math.floor(py / 3), borde + 3) < 0.2) return '#1a1413';
    const m = Math.abs(((x + y) * 2) % 1 - 0.5) < 0.09 && Math.abs(((x - y + 2) * 2) % 1 - 0.5) < 0.2; return m ? shade(b, 0.12) : azar(px, py, 7) > 0.75 ? b : a;
  }); return p.c;
}
export const TIPOS_ALFOMBRA = Object.keys(ALFOMBRAS);
