// Fondos de combate vistos de frente: un dibujo por estilo de muro, con los mismos materiales y colores que muros.ts.
// La pared va de y=0 a y=B. Los interiores se reparten en cinco huecos separados por pilastras: esquina, vano, centro, vano y esquina.
import { PAL, shade } from '../../shared/palette';
import { azar, lad, pie, tab, type Col, type Pinta } from './lienzo';
import type { Lamina } from './lamina';

export const ANCHO = 256, ALTO = 144, B = 74;
/** Centros de las pilastras y de los vanos donde se cuelga lo que lleve la sala. */
export const PILASTRAS = [48, 98, 158, 208], VANOS = [73, 183];
const C = 128;
type RGB = readonly [number, number, number];
export interface Opc { s: number; antorcha: RGB }
export interface Fondo { pinta: (f: Lamina, o: Opc) => void; /** Se pueden colgar cosas en los vanos. */ cuelga: boolean; /** Penumbra propia: los exteriores y el infierno se alumbran de otra manera. */ claro?: number }

const teja = (g: Pinta, x: number, y: number) => (typeof g === 'string' ? g : g(x, y));
const pared = (f: Lamina, g: Pinta, x0 = 0, x1 = ANCHO, y0 = 0, y1 = B) => f.r(x0, y0, x1 - x0, y1 - y0, (u, v) => teja(g, u + x0, v + y0));
/** Sillares grandes con canto de luz: la misma piedra que en el mapa, vista de cerca. */
const sillares = (c: Col, junta: Col, s: number, al = 8, an = 16, extra?: (x: number, y: number) => Col | null): Pinta => {
  const l = lad(c, junta, s, al, an) as (x: number, y: number) => Col; return (x, y) => { const e = extra?.(x, y); if (e) return e; const q = l(x, y); if (q === junta) return q; const yy = y % al, xx = (x + (Math.floor(y / al) % 2) * (an / 2)) % an; return yy === 0 || xx === 1 ? shade(q, 0.1) : yy === al - 2 || xx === an - 1 ? shade(q, -0.14) : azar(x, y, s) < 0.07 ? shade(q, -0.12) : q; };
};
const estrellas = (f: Lamina, s: number, hasta: number) => { for (let k = 0; k < 46; k++) f.p(azar(k, 1, s) * ANCHO, azar(k, 2, s) * hasta, azar(k, 3, s) > 0.8 ? '#e8e4d0' : '#5d6a8c', 1); };
/** Cielo de noche en tres bandas planas con el borde picado. */
const cielo = (f: Lamina, s: number, t: [Col, Col, Col] = ['#0b1020', '#121a30', '#1c2742'], hasta = B) => { f.r(0, 0, ANCHO, hasta, (x, y) => { const k = y + (((x >> 1) + y) & 1) * 3 + Math.sin(x * 0.05 + s) * 3; return k < hasta * 0.38 ? t[0] : k < hasta * 0.7 ? t[1] : t[2]; }, 1); };
const luna = (f: Lamina, x: number, y: number, r = 8) => { f.e(x, y, r, r, (u, v) => (azar((u + 20) >> 1, (v + 20) >> 1, 4) < 0.16 ? '#b9bfd0' : u > r * 0.45 ? '#c4c9d6' : '#e9e9e2'), 1); f.foco(x, y + 26, 58, [0.34, 0.42, 0.66], 0.55); };
const pino = (f: Lamina, x: number, y: number, h: number, c: Col) => { f.r(x, y - 3, 1, 3, '#0d0c10', 0.4); for (let j = 0; j < h; j++) { const w = Math.floor((j % 5) * 0.55 + (j / h) * h * 0.24) + (azar(j, x, 3) < 0.3 ? 1 : 0); f.r(x - w, y - 3 - h + j, w * 2 + 1, 1, j % 5 === 0 ? shade(c, 0.12) : c, 0.45); } };
const bosque = (f: Lamina, s: number, y: number) => { for (let k = 0; k < 24; k++) pino(f, k * 11 + azar(k, 1, s) * 8, y - 2, 20 + azar(k, 2, s) * 16, '#16213a'); for (let k = 0; k < 17; k++) pino(f, k * 16 + azar(k, 3, s) * 10, y + 2, 15 + azar(k, 4, s) * 14, '#111a22'); };
/** Silueta del Bastión a lo lejos, con una ventana encendida. */
const bastion = (f: Lamina, x: number, y: number) => { const c = '#1a1f36'; for (const [a, w, h] of [[0, 46, 14], [4, 9, 28], [18, 12, 36], [35, 8, 24]] as const) { f.r(x + a, y - h, w, h, c, 0.7); for (let i = 0; i < w; i += 3) f.r(x + a + i, y - h - 2, 2, 2, c, 0.7); } f.r(x + 23, y - 30, 2, 3, PAL.fire2, 1).r(x + 7, y - 20, 1, 2, PAL.fire1, 1); };
const llama = (f: Lamina, x: number, y: number, c: RGB, r = 50, t = 1) => {
  const roja = c[2] > 0.3 && c[1] < 0.6; f.r(x - 2, y - 3, 5, 3, PAL.fire1, 1).r(x - 1, y - 6, 3, 5, roja ? '#ff7a4a' : PAL.fire2, 1).r(x, y - 8, 1, 3, roja ? '#ff7a4a' : PAL.fire2, 1).r(x, y - 3, 1, 2, PAL.fire3, 1); f.foco(x, y - 2, r, c, t);
};
const antorcha = (f: Lamina, x: number, y: number, c: RGB, r = 50, t = 0.95) => { f.r(x - 2, y + 6, 5, 2, PAL.outline).r(x - 1, y, 3, 7, '#6b4429').r(x - 2, y, 5, 2, PAL.steel0).r(x - 1, y + 5, 3, 1, PAL.steel1); llama(f, x, y, c, r, t); };
const vela = (f: Lamina, x: number, y: number, h = 4, c: Col = PAL.bone2) => { f.r(x, y - h, 2, h, c, 0.35).p(x, y - h - 1, PAL.fire2, 1).p(x, y - h - 2, PAL.fire3, 1); };
/** Cadena de eslabones, vertical o en diagonal. */
const cadena = (f: Lamina, x0: number, y0: number, x1: number, y1: number, g: number, c: Col) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.floor(L / (g * 1.5))); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (i % 2) f.e(x, y, g * 0.35, g * 0.85, (u) => (u < 0 ? shade(c, 0.18) : c)); else { f.e(x, y, g * 0.8, g, (u, v) => ((u * u) / (g * g * 0.64) + (v * v) / (g * g) < 0.3 ? null : u + v < 0 ? shade(c, 0.22) : shade(c, -0.18))); } } };
const pilastra = (f: Lamina, x: number, w: number, c: Col, g?: Pinta, y0 = 0) => { f.r(x - w / 2 - 1, y0, w + 2, B - y0, PAL.outline); f.r(x - w / 2, y0, w, B - y0, (u, v) => { const q = g ? (teja(g, u, v + y0) as Col) : (teja(pie(c, x), u, v) as Col); return u === 0 ? shade(q, 0.2) : u >= w - 2 ? shade(q, -0.3) : q; }); f.bloque(x - w / 2 - 2, B - 5, w + 4, 5, shade(c, 0.08)); f.bloque(x - w / 2 - 2, y0 + 8, w + 4, 4, shade(c, 0.12)); };
/** Techo en sombra con vigas. */
const techo = (f: Lamina, c: Col, h = 6) => f.r(0, 0, ANCHO, h, (x, y) => (y === h - 1 ? PAL.outline : x % 32 < 7 ? shade(c, 0.12) : shade(c, -0.35)));
const estandarte = (f: Lamina, x: number, y: number, h: number, c: Col, roto = false) => { f.r(x - 7, y - 1, 14, 2, PAL.gold1); f.r(x - 6, y + 1, 12, h, (u, v) => { const corte = h - Math.abs(u - 5.5) * (roto ? 0 : 0.9) - (roto ? azar(u >> 1, 2, x) * 14 : 0); if (v > corte) return null; return u === 0 || u === 11 ? shade(c, -0.3) : u === 2 || u === 9 ? PAL.gold1 : v > corte - 2 && roto ? '#1a1210' : Math.abs(u - 5.5) + Math.abs(v - 10) < 3.6 ? PAL.gold2 : u % 4 === 1 ? shade(c, 0.1) : c; }); };
const calavera = (f: Lamina, x: number, y: number, c: Col = PAL.bone2) => f.r(x - 2, y - 4, 5, 3, c).r(x - 1, y - 1, 3, 1, shade(c, -0.18)).p(x - 1, y - 3, '#14110f').p(x + 1, y - 3, '#14110f').p(x, y - 1, '#14110f');
/** Ventanal con la noche detrás. */
const ventanal = (f: Lamina, x: number, y: number, w: number, y1: number, marco: Col, conLuna = false) => { f.arco(x, y - 2, w + 4, y1 + 2, (_u, v, b) => (b < 1 ? PAL.outline : v < 3 ? shade(marco, 0.2) : marco)); f.arco(x, y, w, y1, (u, v) => (u === 0 || v % 12 === 11 ? '#17161c' : azar(u + 40, v, 3) > 0.985 ? '#dfe4f2' : v < 14 ? '#1a2440' : '#26355a'), 0, 1); if (conLuna) f.e(x + 3, y + 10, 4, 4, '#e9e9e2', 1); f.r(x - w / 2 - 3, y1 + 2, w + 6, 2, shade(marco, 0.25)); f.foco(x, y + 18, 44, [0.36, 0.44, 0.72], 0.6); };
const reja = (f: Lamina, x: number, y: number, w: number, y1: number, paso = 4) => { for (let i = -Math.floor(w / 2) + 1; i < w / 2; i += paso) f.r(x + i, y, 1, y1 - y, PAL.steel1).r(x + i + 1, y, 1, y1 - y, '#1d2127'); for (let j = y + 6; j < y1; j += 14) f.r(x - w / 2, j, w, 2, (_u, v) => (v ? '#1d2127' : PAL.steel1)); };
const goteo = (f: Lamina, s: number, n: number, c: Col[], largo = 22, y0 = 0) => { for (let k = 0; k < n; k++) { const x = azar(k, 1, s) * ANCHO, h = 5 + azar(k, 2, s) * largo, w = azar(k, 4, s) > 0.7 ? 2 : 1; f.r(x, y0, w, h, c[Math.floor(azar(k, 3, s) * c.length)]).p(x, y0 + h + 1, c[0]); } };
/** Montón de escombros contra la pared. */
const escombro = (f: Lamina, x: number, w: number, h: number, c: Col, s: number) => { for (let k = 0; k < w * h * 0.16; k++) { const u = azar(k, 1, s), v = azar(k, 2, s), t = 3 + Math.floor(azar(k, 3, s) * 5), alto = h * (1 - Math.abs(u - 0.5) * 1.8); if (alto < 1) continue; f.r(x + u * w - 1, B - v * alto - t * 0.6 - 1, t + 2, t * 0.7 + 2, PAL.outline); f.bloque(x + u * w, B - v * alto - t * 0.6, t, Math.max(2, t * 0.7), shade(c, (azar(k, 5, s) - 0.5) * 0.3)); } };

const troncos = (f: Lamina, s: number, y0: number) => {
  for (let i = 0, x = -3; x < ANCHO; i++, x += 9) { const y = y0 + Math.floor(azar(i, 1, s) * 7), c = shade('#5c4128', (azar(i, 2, s) - 0.5) * 0.22); for (let j = 0; j < 7; j++) f.r(x + 4 - Math.ceil(j * 0.62), y - 7 + j, Math.ceil(j * 0.62) * 2, 1, j < 3 ? '#a8855a' : '#7a5a38'); f.r(x, y, 9, B - y, (u, v) => (u === 8 ? '#140e0a' : u === 0 ? shade(c, 0.22) : u > 5 ? shade(c, -0.26) : azar(u, v >> 2, i) < 0.16 ? shade(c, -0.2) : c)); }
  for (const y of [y0 + 13, B - 13]) f.r(0, y, ANCHO, 4, (x, v) => (v === 3 ? '#140e0a' : v === 0 ? '#9a7448' : x % 9 === 4 ? '#c9b48a' : '#6b4d30'));
};
/** Marco de vigas de un túnel. */
const entibado = (f: Lamina, x: number, w: number) => { const v = (X: number) => f.r(X - 1, 12, 8, B - 12, PAL.outline).r(X, 12, 6, B - 12, tab('#7a5230', 6, true)).r(X, 12, 1, B - 12, '#a06d42'); v(x - w / 2); v(x + w / 2 - 6); f.r(x - w / 2 - 5, 9, w + 10, 8, PAL.outline).r(x - w / 2 - 4, 10, w + 8, 6, tab('#8f5f37', 9)).l(x - w / 2 + 6, 26, x - w / 2 + 15, 16, '#54361f', 2).l(x + w / 2 - 8, 26, x + w / 2 - 17, 16, '#54361f', 2); };
/** Muro de calaveras en hileras, separadas por filas de fémures. */
const osamenta = (s: number): Pinta => (x, y) => { const f = Math.floor(y / 8), yy = y % 8, X = x + (f % 2) * 4, i = Math.floor(X / 8), u = X % 8, n = azar(i, f, s);
  if (f % 3 === 2) return yy === 0 || yy === 7 ? '#211e1a' : (x >> 1) % 4 === 0 ? '#5d5646' : yy < 3 ? '#a49c86' : yy < 5 ? '#8a8371' : '#6e6756';
  if (n < 0.06) return '#14110f'; const c = n > 0.7 ? PAL.bone2 : n > 0.35 ? '#bdb59f' : '#a49c86'; if (u === 0 || yy === 7) return '#211e1a'; if (yy === 0) return u > 1 && u < 7 ? shade(c, 0.12) : '#211e1a'; if ((yy === 3 || yy === 4) && (u === 2 || u === 3 || u === 5 || u === 6)) return '#1c1a17'; if (yy === 5 && u === 4) return '#3a352c'; if (yy === 6) return u < 2 || u > 6 ? '#211e1a' : u % 2 ? '#4c473e' : shade(c, -0.1); return u === 7 ? shade(c, -0.25) : c; };

export const FONDOS: Record<string, Fondo> = {
  talud: { cuelga: false, claro: 1.5, pinta: (f, { s, antorcha: a }) => {
    cielo(f, s); estrellas(f, s, 40); luna(f, 206, 29); bastion(f, 104, 46); bosque(f, s, 66);
    f.r(0, 60, ANCHO, 14, (x, y) => { const h = Math.floor(Math.sin(x * 0.045 + s) * 3 + azar(x >> 2, 1, s) * 2 + 4); if (y < h) return null; return y < h + 2 ? (azar(x, y, s) < 0.5 ? '#5a7444' : '#3c5130') : y < h + 4 + azar(x, 5, s) * 3 ? '#2f4026' : azar(Math.floor(x / 4), Math.floor(y / 3), s) > 0.82 ? '#6b665b' : azar(x, y, s) < 0.2 ? '#3a2819' : '#4a3524'; });
    for (const [x, m] of [[16, 1], [240, -1]] as const) { f.r(x - 3, 0, 8, B, (u, v) => (u === 0 || u === 7 ? PAL.outline : u < 3 ? '#5c4632' : azar(u, v >> 2, 3) < 0.3 ? '#2c2018' : '#3f2e20')); f.l(x, 26, x + m * 22, 10, '#3f2e20', 2).l(x + m * 12, 18, x + m * 18, 4, '#3f2e20', 1).l(x, 14, x - m * 16, 2, '#3f2e20', 2); }
    f.foco(C, 78, 70, a, 0.55);
  } },
  empalizada: { cuelga: false, claro: 1.4, pinta: (f, { s, antorcha: a }) => {
    cielo(f, s); estrellas(f, s, 28); luna(f, 222, 21, 6); bosque(f, s, 64);
    f.r(20, 6, 34, 3, '#8f5f37').r(22, 9, 2, 30, '#5c4128').r(50, 9, 2, 30, '#5c4128').r(22, 20, 30, 9, tab('#6b4d30', 4)).l(24, 38, 49, 29, '#4a3420', 1).r(18, 4, 38, 2, '#a8855a');
    troncos(f, s, 34); antorcha(f, 98, 46, a, 58); antorcha(f, 158, 46, a, 58);
    f.r(202, 38, 20, 25, (u, v) => (v > 24 - azar(u >> 1, 1, s) * 7 ? null : u === 0 ? '#5a1218' : azar(u, v, s) < 0.12 ? '#6b1820' : '#7a1c22')); for (const k of [0, 1, 2]) f.l(207 + k * 4, 44, 205 + k * 4, 55, '#d9d3c1', 1);
  } },
  muralla: { cuelga: true, claro: 1.35, pinta: (f, { s, antorcha: a }) => {
    cielo(f, s); estrellas(f, s, 26); luna(f, 222, 21, 6); bosque(f, s, 63);
    const g = sillares('#6a635a', '#2a2622', s, 8, 16, (x, y) => (y > 52 && azar(x >> 1, y >> 1, s) < 0.12 * ((y - 50) / 24) + 0.02 ? '#3c5130' : null)), br = (x: number) => 26 + (azar(1, 9, s) > 0.4 ? Math.max(0, 22 - Math.abs(x - 226) * 0.9) : 0) + azar(x >> 2, 3, s) * 2;
    f.r(0, 0, ANCHO, B, (x, y) => (y < br(x) ? null : y < br(x) + 2 ? '#a49a8a' : (teja(g, x, y) as Col)));
    for (let x = 0; x < 200; x += 18) if (azar(x, 4, s) > 0.12) { f.r(x, 16, 12, 11, PAL.outline).r(x + 1, 17, 10, 10, pie('#7a7268', x)).r(x + 1, 17, 10, 1, '#a49a8a').r(x + 1, 17, 1, 10, '#948a7c'); }
    f.r(0, 4, 38, 70, (x, y) => (x === 37 ? PAL.outline : x > 32 ? shade(teja(g, x, y + 4) as Col, -0.3) : y < 1 ? '#a49a8a' : (teja(g, x, y + 4) as Col))); for (let x = 0; x < 38; x += 11) f.r(x, 0, 7, 5, pie('#7a7268', x)); f.r(17, 26, 4, 14, '#0c0a0c').r(16, 25, 6, 1, '#948a7c');
    if (azar(1, 9, s) > 0.4) escombro(f, 200, 54, 13, '#6a635a', s);
    f.arco(C, 34, 34, B, (_x, _y, b) => (b < 3 ? (Math.floor(_y / 5) % 2 ? '#8b8072' : '#6e665a') : '#0d0b10')); reja(f, C, 38, 26, B, 5); antorcha(f, 98, 44, a, 56); antorcha(f, 158, 44, a, 56);
  } },
  salon: { cuelga: true, pinta: (f, { s, antorcha: a }) => {
    pared(f, sillares('#665e55', '#2b2723', s)); techo(f, '#5c3b24', 7);
    f.r(0, 52, ANCHO, 22, (x, y) => (y === 0 ? '#a06d42' : y === 1 ? '#8f5f37' : y === 21 ? '#1d130d' : x % 16 === 0 ? '#1d130d' : x % 16 === 1 ? '#7a4f30' : y > 4 && y < 18 && x % 16 > 3 && x % 16 < 14 ? (y === 5 || x % 16 === 4 ? '#3a2415' : '#4a2f1d') : '#5c3b24'));
    for (const x of [22, 234]) ventanal(f, x, 14, 20, 46, '#7a7066', x < 99); ventanal(f, C, 10, 30, 48, '#7a7066');
    for (const x of PILASTRAS) pilastra(f, x, 10, '#7a7066'); antorcha(f, 98, 36, a, 58); antorcha(f, 158, 36, a, 58);
  } },
  hollin: { cuelga: true, pinta: (f, { s, antorcha: a }) => {
    pared(f, sillares('#544c45', '#1f1b19', s, 8, 16, (x, y) => (azar(x >> 1, y >> 1, s) < 0.95 - y / 46 ? '#26211e' : null)));
    const hueco = (x: number) => 26 - Math.abs(x - 140) * 0.42 + azar(x >> 2, 1, s) * 7; f.r(60, 0, 150, 34, (u, y) => { const x = u + 60, h = hueco(x); return y > h ? null : y > h - 2 ? '#0f0c0b' : y > 13 ? '#1c2742' : '#121a30'; }, 0.9); for (let k = 0; k < 12; k++) { const x = 100 + azar(k, 1, s) * 80, y = azar(k, 2, s) * 14; if (y < hueco(x) - 4) f.p(x, y, '#e8e4d0', 1); }
    f.foco(140, 40, 60, [0.34, 0.42, 0.66], 0.6);
    for (const [x0, y0, x1, y1] of [[70, 0, 122, 72], [196, 4, 170, 74], [96, 6, 200, 12]] as const) f.l(x0, y0, x1, y1, PAL.outline, 7).l(x0 + 1, y0, x1 + 1, y1, '#2a1e17', 5).l(x0 + 1, y0, x1 + 1, y1, '#4a3324', 1);
    for (let k = 0; k < 26; k++) { const t = azar(k, 1, s + 3); f.p(71 + t * 52 + azar(k, 2, s) * 5, t * 72 + azar(k, 3, s) * 5, azar(k, 4, s) > 0.5 ? PAL.fire1 : PAL.fire2, 1); }
    escombro(f, 96, 64, 9, '#4d453f', s); for (const x of [48, 208]) { pilastra(f, x, 10, '#4d453f'); antorcha(f, x, 40, a, 54); }
  } },
  celda: { cuelga: true, claro: 1.15, pinta: (f, { s, antorcha: a }) => {
    pared(f, sillares('#4a564f', '#171c19', s, 11, 24)); goteo(f, s, 46, ['#3f5636', '#33472d', '#4d6a42'], 30);
    f.arco(C, 14, 46, B, (x, y, b) => (b < 4 ? (Math.floor((y + Math.abs(x)) / 6) % 2 ? '#5d6b62' : '#4a564f') : y > 26 && azar(x >> 1, y, 3) < 0.05 ? '#1a221e' : '#070a09')); for (const x of [118, 135]) f.p(x, 44, '#c9e07a', 1).p(x + 3, 44, '#c9e07a', 1); reja(f, C, 18, 38, B, 5);
    for (const x of [22, 234]) { f.r(x - 13, 24, 26, 50, PAL.outline).r(x - 12, 25, 24, 49, tab('#4a3423', 5)).r(x - 12, 32, 24, 3, PAL.steel0).r(x - 12, 60, 24, 3, PAL.steel0).r(x - 6, 37, 12, 8, '#070a09'); reja(f, x, 37, 12, 45, 3); f.r(x + 7, 50, 3, 4, PAL.steel1); }
    for (const x of PILASTRAS) pilastra(f, x, 10, '#55625a'); for (const x of [98, 158]) antorcha(f, x, 38, a, 58); cadena(f, 62, 0, 62, 30, 2.4, PAL.steel0); cadena(f, 196, 0, 196, 24, 2.4, PAL.steel0);
  } },
  tunel: { cuelga: false, claro: 1.2, pinta: (f, { s, antorcha: a }) => {
    pared(f, (x, y) => { const n = azar(Math.floor((x + Math.sin(y * 0.3) * 3) / 5), Math.floor(y / 4), s); return n > 0.85 ? '#6a5d4b' : n > 0.6 ? '#4c4334' : n < 0.25 ? '#2c251d' : '#40372c'; });
    f.arco(C, 18, 74, B, (_x, y, b) => (b < 6 + azar(y >> 2, 1, s) * 4 ? '#2c251d' : b < 12 + azar(y >> 2, 2, s) * 4 ? '#1f1a14' : '#0d0b08')); f.arco(C, 34, 28, B, (_x, _y, b) => (b < 3 ? '#2c251d' : '#171310')); entibado(f, C, 26); entibado(f, C, 96); f.r(C, 38, 1, 5, PAL.steel0).r(C - 1, 42, 4, 5, PAL.fire2, 1).r(C, 43, 2, 3, PAL.fire3, 1); f.foco(C, 46, 44, a, 0.9);
    for (let k = 0; k < 12; k++) f.l(azar(k, 1, s) * ANCHO, 0, azar(k, 1, s) * ANCHO + 4, 6 + azar(k, 2, s) * 10, '#5c4632', 1); for (const x of [28, 226]) antorcha(f, x, 40, a, 50);
  } },
  calaveras: { cuelga: false, pinta: (f, { s, antorcha: a }) => {
    pared(f, osamenta(s)); f.arco(C, 10, 56, B, (x, y, b) => (b < 5 ? (Math.floor((y + Math.abs(x) * 0.8) / 5) % 2 ? PAL.bone2 : '#8a8371') : b < 6 ? '#14110f' : '#100e10'));
    for (let k = 0; k < 9; k++) { const x = C - 18 + k * 4.4, h = 3 + azar(k, 1, s) * 5; vela(f, x, B - 2 - azar(k, 2, s) * 3, h); } calavera(f, C, 13, PAL.bone3); f.foco(C, 66, 58, a, 0.95);
    for (const x of [22, 234]) { f.arco(x, 26, 24, 60, (_u, _v, b) => (b < 2 ? PAL.bone1 : '#14110f')); f.r(x - 12, 58, 24, 3, '#8a8371'); calavera(f, x, 58, PAL.bone3); vela(f, x - 8, 58, 5); vela(f, x + 7, 58, 3); f.foco(x, 50, 36, a, 0.85); }
    for (const x of [48, 98, 158, 208]) { f.r(x - 6, 0, 12, B, PAL.outline); for (let y = 0; y < B; y += 9) { f.r(x - 3, y + 1, 6, 8, (u) => (u === 0 ? PAL.bone3 : u > 3 ? PAL.bone0 : PAL.bone1)).r(x - 5, y, 10, 3, (u, v) => (v === 0 ? PAL.bone3 : u > 7 ? PAL.bone0 : PAL.bone2)); } }
  } },
  cripta: { cuelga: true, pinta: (f, { s, antorcha: a }) => {
    pared(f, sillares('#6f6a5e', '#2f2c27', s, 7, 14)); f.r(0, 0, ANCHO, 5, '#1d1b1a').r(0, 5, ANCHO, 2, '#8a8371');
    for (const y of [15, 44]) for (const x of [12, 33, 223, 244]) { f.arco(x, y, 16, y + 21, (_u, _v, b) => (b < 1.5 ? '#a49c86' : '#171513')); f.r(x - 9, y + 21, 18, 2, '#a49c86'); const n = azar(x, y, s); if (n > 0.3) calavera(f, x, y + 21); if (n < 0.6) vela(f, x + 4, y + 21, 3); }
    for (const x of [22, 234]) f.foco(x, 44, 42, a, 0.7);
    f.arco(C, 10, 46, B, (x, y, b) => (b < 4 ? (Math.floor((y + Math.abs(x)) / 6) % 2 ? '#8a8371' : '#6f6a5e') : '#121013')); f.r(C - 15, 62, 30, 12, pie('#5d584c', 3)).r(C - 16, 60, 32, 3, '#8a8371'); for (let k = 0; k < 7; k++) vela(f, C - 13 + k * 4, 60, 3 + azar(k, 1, s) * 7); f.foco(C, 54, 54, a, 1);
    for (const x of PILASTRAS) pilastra(f, x, 10, '#7f7a6c');
  } },
  arcos: { cuelga: true, claro: 1.25, pinta: (f, { s, antorcha: a }) => {
    pared(f, sillares('#3b5562', '#14232a', s)); goteo(f, s, 30, ['#2a5f62', '#2f6a62'], 34);
    for (const [x, w] of [[22, 30], [C, 46], [234, 30]] as const) { f.arco(x, 12, w, B, (u, y, b) => (b < 4 ? (Math.floor((y + Math.abs(u)) / 6) % 2 ? '#5d7f8e' : '#446875') : y < 40 ? (azar(u, y, s) > 0.985 ? '#6ef0d7' : '#081419') : Math.sin(u * 0.5 + y * 1.4) > 0.6 ? '#2c7480' : '#103039')); f.foco(x, 58, w, [0.25, 0.85, 0.8], 0.7); }
    f.r(C - 12, 20, 6, 54, (u, y) => (azar(u, (y + u * 3) >> 2, s) > 0.6 ? '#a8e6ec' : '#4d97a3'), 0.5);
    for (const [x, y] of [[8, 62], [57, 60], [150, 58], [165, 64], [246, 60]] as const) { f.r(x, y - 4, 2, 5, '#c9d8c8').r(x - 3, y - 7, 8, 3, '#4fd8c0', 1).r(x - 1, y - 8, 4, 1, '#a8ffec', 1); f.foco(x, y - 4, 24, [0.3, 0.95, 0.85], 0.75); }
    for (const x of PILASTRAS) pilastra(f, x, 10, '#4a6876'); f.r(0, 68, ANCHO, 6, (x, y) => (azar(x, y, s) > 0.4 ? '#2f6a62' : y > 3 ? '#143640' : null)); antorcha(f, 158, 34, a, 46, 0.7);
  } },
  marmol: { cuelga: true, claro: 0.95, pinta: (f, { s, antorcha: a }) => {
    pared(f, sillares('#b3ab9f', '#7d776d', s, 14, 28, (x, y) => (Math.abs(Math.sin((x + y * 1.7 + s) * 0.13)) < 0.035 ? '#98917f' : null))); f.r(0, 0, ANCHO, 10, (x, y) => (y < 4 ? '#5d5866' : y < 6 ? PAL.gold2 : y < 7 ? PAL.gold0 : x % 6 < 3 ? '#d9d3c8' : '#a49c90')); f.r(0, 62, ANCHO, 12, (_x, y) => (y < 1 ? PAL.gold2 : y < 2 ? PAL.gold0 : '#3b3646'));
    for (const x of [22, 234]) { f.arco(x, 16, 24, 58, (_u, _v, b) => (b < 2 ? PAL.gold1 : '#1a1722')); f.arco(x, 19, 18, 56, (u, v) => { if (u === 0 || v % 9 === 8) return '#221c2e'; const n = Math.floor((v + Math.abs(u) * 1.4) / 5) % 3; return n === 0 ? '#8a5ad0' : n === 1 ? '#4a62b8' : '#e8b33a'; }, 0, 0.9); f.foco(x, 48, 44, [0.62, 0.5, 1], 0.75); }
    f.arco(C, 12, 44, B, (_u, _v, b) => (b < 1 ? PAL.gold0 : b < 3 ? PAL.gold2 : b < 5 ? '#d9d3c8' : '#1d1926')); f.r(C - 17, 14, 34, 60, (u, y) => { const m = Math.abs(u - 16.5), ab = 4 + (y / 60) * 9; if (m < ab || (y < 12 && m > 6 + y)) return null; return u % 5 === 0 ? '#3a2448' : u % 5 === 2 ? '#7a5296' : '#5a3b70'; }); f.foco(C, 50, 40, [0.7, 0.55, 1], 0.55);
    for (const x of PILASTRAS) { f.r(x - 7, 10, 14, 64, PAL.outline).r(x - 6, 12, 12, 60, (u) => (u === 0 ? '#fffaf0' : u % 3 === 0 ? '#a49c90' : u > 9 ? '#8f897e' : '#e4ded3')); f.bloque(x - 8, 10, 16, 4, PAL.gold2).bloque(x - 8, 68, 16, 6, '#c9c2b6'); }
    for (const x of [98, 158]) { f.r(x - 5, 40, 10, 2, PAL.gold2).r(x - 1, 42, 2, 6, PAL.gold1); for (const d of [-5, -1, 3]) vela(f, x + d, 40, 5); f.foco(x, 36, 46, a, 0.55); }
  } },
  capilla: { cuelga: true, claro: 1.1, pinta: (f, { s, antorcha: a }) => {
    pared(f, sillares('#54292c', '#1a0b0d', s, 7, 14)); goteo(f, s, 34, ['#8e1c2c', '#c4283b', '#6e1220'], 34);
    for (const x of [22, 234]) { f.arco(x, 10, 26, 60, (_u, _v, b) => (b < 2 ? '#8a4043' : '#12070a'), 1); f.arco(x, 14, 20, 58, (u, v) => (u === 0 || (v + Math.abs(u)) % 10 === 9 ? '#1a0508' : v > 26 ? '#e8452b' : '#a3182c'), 1, 0.9); f.foco(x, 46, 46, [1, 0.22, 0.2], 0.75); }
    f.arco(C, 4, 50, B, (_u, _v, b) => (b < 3 ? '#8a4043' : b < 4 ? '#1a0508' : '#160609'), 1); /* El ojo del culto: párpados, pupila y lágrimas de sangre */ f.r(C - 16, 28, 32, 34, (u, v) => { const x = u - 15.5, y = v - 12, p = 9 * (1 - (x * x) / 256), q = Math.abs(Math.abs(y) - p); return q < 1.1 && p > 0 ? '#ff4a3a' : Math.abs(y) < p && Math.hypot(x, y) < 4.6 ? (Math.abs(x) < 1.2 ? '#160609' : '#ff4a3a') : v < 3 && Math.abs(x) % 6 < 1.2 && Math.abs(x) < 13 ? '#c4283b' : y > p && Math.abs(Math.abs(x) - 6) < 0.8 && v < 28 ? '#c4283b' : Math.abs(x) < 0.8 && y > 9 && v < 33 ? '#ff4a3a' : null; }, 1); f.foco(C, 46, 56, [1, 0.2, 0.18], 0.95);
    for (const x of PILASTRAS) { pilastra(f, x, 10, '#6b3436'); f.r(x - 3, 0, 2, 26 + azar(x, 1, s) * 20, '#c4283b'); } for (const x of [98, 158]) { for (const d of [-4, 0, 4]) vela(f, x + d, 44, 5, '#2a1218'); f.r(x - 6, 44, 13, 2, PAL.steel0); f.foco(x, 40, 40, a, 0.7); }
  } },
  basalto: { cuelga: true, claro: 1.2, pinta: (f, { s, antorcha: a }) => {
    f.r(0, 0, ANCHO, B, (x, y) => { const k = y + (((x >> 1) + y) & 1) * 3; return k < 24 ? '#2a0f0e' : k < 44 ? '#5a1a10' : k < 60 ? '#a5380d' : '#e8752b'; }, 0.75);
    for (let i = 0, x = -4; x < ANCHO; i++) { const w = 9 + Math.floor(azar(i, 1, s) * 5), dc = Math.abs(x + w / 2 - C), y = dc < 34 ? 60 : 8 + azar(i, 2, s) * 20 - (dc > 90 ? 10 : 0), c = shade('#3a3138', (azar(i, 3, s) - 0.5) * 0.3); f.r(x, y, w, B - y, (u, v) => (u === 0 || u === w - 1 ? '#0d0a0c' : v < 2 ? '#7a6a72' : v + y > B - 9 && azar(u, v, s) > 0.5 ? (azar(u, v, 8) > 0.5 ? '#e8752b' : '#8e2a0e') : u < 3 ? shade(c, 0.2) : u > w - 4 ? shade(c, -0.28) : (v + i * 7) % 19 === 0 ? '#0d0a0c' : c)); x += w; }
    f.r(0, B - 3, ANCHO, 3, (x, y) => (azar(x >> 1, y, s) > 0.55 ? '#e8752b' : '#5a1a10'), 0.7);
    // La puerta: dos pilonos con cara y el resplandor detrás
    f.arco(C, 14, 52, B, (_u, y, b) => (b < 1 ? '#0d0a0c' : b < 5 ? (y % 9 === 8 ? '#0d0a0c' : '#4d4249') : null)); f.arco(C, 20, 40, B, (_u, y, b) => (b < 2 ? '#8e2a0e' : y < 14 ? '#a5380d' : y < 32 ? '#e8752b' : '#ffb347'), 0, 1); for (let i = -15; i < 20; i += 7) f.r(C + i, 20 + Math.abs(i) * 0.5, 2, 54, '#1a1318'); f.r(C - 20, 44, 40, 2, '#1a1318'); f.foco(C, 60, 86, a, 0.95);
    for (const x of [94, 162]) { f.r(x - 9, 10, 18, 64, PAL.outline).r(x - 8, 11, 16, 63, (u, v) => (u === 0 ? '#7a6a72' : u > 12 ? '#251d23' : v % 16 === 15 ? '#171217' : '#443942')); f.r(x - 5, 24, 4, 3, PAL.fire2, 1).r(x + 2, 24, 4, 3, PAL.fire2, 1).r(x - 4, 32, 9, 3, PAL.fire1, 1).r(x - 2, 32, 1, 3, '#251d23').r(x + 2, 32, 1, 3, '#251d23').r(x - 9, 6, 4, 8, '#5d5058').r(x + 5, 6, 4, 8, '#5d5058'); }
  } },
  orilla: { cuelga: false, claro: 1.25, pinta: (f, { s, antorcha: a }) => {
    f.r(0, 0, ANCHO, 52, (x, y) => { const k = y + (((x >> 1) + y) & 1) * 3 + Math.sin(x * 0.06 + s) * 3; return k < 16 ? '#2c1210' : k < 30 ? '#4d1a10' : k < 42 ? '#7a2a10' : '#b8420f'; }, 0.9);
    f.r(0, 0, ANCHO, 52, (x, y) => { const m1 = 50 - Math.max(0, 39 - Math.max(0, Math.abs(x - 150) - 8) * 0.68) - azar(x >> 1, 1, s) * 2, m2 = 48 - Math.max(0, 22 - Math.abs(x - 52) * 0.5) - azar(x >> 1, 2, s) * 2; return y < Math.min(m1, m2) ? null : y > m1 && Math.abs(x - 150 - Math.sin(y * 0.35) * 3) < 1.6 + (y - 12) * 0.05 && y > 12 ? (azar(x, y, s) > 0.5 ? '#ffd166' : '#e8752b') : y > m1 ? (x < 150 ? '#3a1a16' : '#28110f') : '#331512'; }, 0.85); f.r(143, 10, 15, 3, (u, v) => (v === 0 && (u < 3 || u > 11) ? null : v === 2 && (u < 2 || u > 12) ? '#e8752b' : '#ffd166'), 1);
    for (let k = 0; k < 9; k++) f.e(150 + (azar(k, 1, s) - 0.5) * (14 + k * 7), 7 - k * 0.8, 5 + k, 3 + k * 0.3, k % 2 ? '#3a2422' : '#2a1917', 0.6);
    f.r(0, 50, ANCHO, 17, (x, y) => { const o = Math.sin(x * 0.16 + y * 1.1 + s) + Math.sin(y * 1.9 - x * 0.07); return o > 1.3 ? '#fff1a8' : o > 0.5 ? '#ffb347' : o > -0.7 ? '#e8752b' : '#b8420f'; }, 1);
    for (const [x, w, h] of [[14, 18, 34], [70, 9, 13], [196, 12, 18], [240, 20, 40]] as const) for (let j = 0; j < h; j++) { const m = Math.max(1, (w * (j / h) ** 0.7) / 2 + azar(j >> 1, x, s) * 2); f.r(x - m, 66 - h + j, m * 2, 1, (u) => (u < m * 0.7 ? '#4a3a35' : '#2a1f1d')); if (j > h - 3) f.r(x - m, 66 - h + j, m * 2, 1, '#e8752b', 1); }
    f.r(0, 64, ANCHO, 10, (x, y) => { const h = Math.floor(2 + Math.sin(x * 0.07 + s) * 2 + azar(x >> 2, 4, s) * 2); return y < h ? null : y < h + 1 ? '#8a7468' : azar(x >> 2, y >> 1, s) > 0.7 ? '#5c4c46' : '#3a2c29'; }); f.foco(C, 58, 150, [1, 0.5, 0.2], 0.62); void a;
  } },
  cadenas: { cuelga: true, claro: 1.55, pinta: (f, { s, antorcha: a }) => {
    pared(f, sillares('#372e48', '#0c0912', s, 12, 26, (x, y) => (y % 12 === 3 && x % 26 === 5 ? PAL.steel1 : null))); f.r(0, 58, ANCHO, 3, (_x, y) => (y === 2 ? '#5a1224' : '#a32238'));
    for (const x of [22, 234]) { f.arco(x, 6, 20, 56, (_u, _v, b) => (b < 2 ? '#5d4f78' : '#0c0912'), 1); f.arco(x, 11, 12, 54, (u, v) => (u === 0 || v % 11 === 10 ? '#1a0810' : v > 24 ? '#ff4a5a' : '#c4283b'), 1, 1); f.foco(x, 42, 48, [1, 0.24, 0.32], 0.75); }
    f.arco(C, 4, 54, B, (_u, v, b) => (b < 3 ? (v % 8 === 7 ? '#0c0912' : '#5d4f78') : b < 4 ? '#0c0912' : '#120c1a'), 1); f.foco(C, 50, 60, [1, 0.22, 0.3], 0.8); for (let k = 0; k < 18; k++) f.p(C - 20 + azar(k, 1, s) * 40, 20 + azar(k, 2, s) * 50, '#ff4a5a', 1);
    cadena(f, 60, -6, 112, 48, 5, '#6d7580'); cadena(f, 196, -6, 144, 48, 5, '#6d7580'); cadena(f, C, -4, C, 26, 4, PAL.steel0);
    for (const x of PILASTRAS) { pilastra(f, x, 12, '#4a3f60', sillares('#4a3f60', '#0c0912', s, 14, 40)); f.r(x - 1, 20, 2, 30, '#a32238'); } for (const x of [98, 158]) antorcha(f, x, 40, a, 44, 0.8);
  } },
};
export { estandarte };
