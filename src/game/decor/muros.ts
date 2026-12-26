// Muros de la nueva identidad: tres alturas por estilo. «alto»: muro de fondo, dos pisos y remate, como en los dioramas de la web.
// «medio»: un piso (cuando detrás hay otra sala). «bajo»: muro de delante, recortado para que se vea la sala.
import { PAL, shade } from '../../shared/palette';
import { Lienzo, azar, lad, pie, tab, car, type Caras, type Col, type Pinta } from './lienzo';

export type Alzado = 'alto' | 'medio' | 'bajo';
export const VARIANTES = 6;
type Dibujo = (p: Lienzo, a: Alzado, v: number) => void;
const dosCaras = (t: Pinta, f: (der: boolean) => Pinta): Caras => ({ t, i: f(false), d: f(true) });
const som = (f: Pinta, k = 0.24): Pinta => (u, v) => { const c = typeof f === 'string' ? f : f(u, v); return c && shade(c, -k); };
/** Añade algo a una cara: g devuelve un color o null para dejar lo de abajo. */
const con = (f: Pinta, g: (u: number, v: number) => Col | null): Pinta => (u, v) => g(u, v) ?? (typeof f === 'string' ? f : f(u, v));
const H: Record<Alzado, number> = { alto: 42, medio: 24, bajo: 9 };
const almenas = (p: Lienzo, c: Col, junta: Col, z: number, faltan: number, v: number) => {
  const q = [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] as const;
  q.forEach(([x, y], i) => { if (azar(i, v, 71) < faltan) return; p.cj(0.3, 0.3, 7, { t: pie(shade(c, 0.16), v), i: pie(c, v + 1), d: pie(shade(c, -0.26), v + 2) }, x, y, z); }); void junta;
};
/** Muro de sillares con musgo, grietas y ladrillos caídos. */
const sillar = (c: Col, junta: Col, o: { al?: number; an?: number; pie?: Col; prob?: number; hueco?: boolean } = {}) => (v: number): Caras => {
  const b = lad(c, junta, v * 13 + 1, o.al ?? 5, o.an ?? 8);
  const f = con(b, (u, y) => (o.pie && y > 12 && azar(u, y, v + 5) < (o.prob ?? 0.05) * (y / 14) ? o.pie : azar(Math.floor(u / 4), Math.floor(y / 5), v + 61) < 0.02 ? shade(junta, 0.05) : null));
  return dosCaras(pie(shade(c, 0.14), v), (d) => (d ? som(f) : f));
};

export const MUROS: Record<string, Dibujo> = {
  /** Troncos afilados. */
  empalizada: (p, a, v) => {
    const h = a === 'alto' ? 34 : a === 'medio' ? 22 : 8, c = '#5c4128';
    p.cj(1, 1, h, dosCaras(tab('#6b4d30', 4), (d) => con(som(tab(c, 4, false, v), d ? 0.26 : 0), (_u, y) => (a !== 'bajo' && (y === 9 || y === 10) ? (d ? '#3e2a18' : '#8a6a42') : null))));
    const pun = (gx: number, gy: number, k: number, s: boolean) => { const x = (gx - gy) * 16, y = (gx + gy) * 8 - h, t = a === 'bajo' ? 2 : 4 + Math.floor(azar(k, v, 5) * 4); if (a !== 'bajo' && azar(k, v, 9) < 0.1) return; for (let i = 0; i < t; i++) { const w = i < t - 3 ? 3 : i < t - 1 ? 2 : 1; p.r(x - 1, y - i, w, 1, i === t - 1 ? '#a8855a' : s ? '#4a3420' : '#6e5133'); } };
    for (let k = 0; k < 4; k++) pun(-0.5 + (k + 0.5) / 4, -0.42, k, false); for (let k = 0; k < 4; k++) pun(-0.42, -0.5 + (k + 0.5) / 4, k + 4, false);
    for (let k = 0; k < 4; k++) pun(-0.5 + (k + 0.5) / 4, 0.42, k + 8, false); for (let k = 0; k < 4; k++) pun(0.42, -0.5 + (k + 0.5) / 4, k + 12, true);
  },
  /** Muralla de sillares con almenas, como el patio del castillo de la web. */
  muralla: (p, a, v) => { const h = a === 'alto' ? 36 + (v % 3) * 4 : H[a]; p.cj(1, 1, h, sillar('#6a635a', '#2a2622', { pie: '#3c5130', prob: 0.09 })(v)); almenas(p, '#7a7268', '#2a2622', h, a === 'bajo' ? 0.55 : 0.18, v); },
  /** Talud de tierra con hierba y raíces: los caminos del exterior. */
  talud: (p, a, v) => {
    const h = a === 'alto' ? 15 : a === 'medio' ? 13 : 6, t = pie('#33452a', v);
    p.cj(1, 1, h, { t, i: con(pie('#4a3524', v), (u, y) => (y < 2 + azar(u, v, 3) * 3 ? '#3c5130' : azar(Math.floor(u / 3), Math.floor(y / 3), v) > 0.85 ? '#6b665b' : null)), d: con(pie('#36261a', v), (u, y) => (y < 2 + azar(u, v, 4) * 3 ? '#2d3c24' : azar(Math.floor(u / 3), Math.floor(y / 3), v + 9) > 0.86 ? '#4d4940' : null)) });
    for (let k = 0; k < 7; k++) { const x = -12 + Math.floor(azar(k, v, 1) * 24), y = -h - 3 + Math.floor(azar(k, v, 2) * 7); p.r(x, y - 2, 1, 3, k % 2 ? '#5a7444' : '#4a6238'); }
  },
  /** Interior del castillo: zócalo de madera, sillares y cornisa. */
  salon: (p, a, v) => { const h = H[a]; p.cj(1, 1, h, dosCaras(pie('#7a7066', v), (d) => som(con(lad('#665e55', '#2b2723', v * 13 + 1), (u, y) => (y < 2 ? '#8b8072' : y === 2 ? '#2b2723' : y > h - 11 && a !== 'bajo' ? (y === h - 11 ? '#8f5f37' : u % 8 === 0 ? '#2a1c14' : u % 8 === 1 ? '#7a4f30' : '#553520') : null)), d ? 0.24 : 0))); },
  /** Interior quemado: hollín hacia arriba. */
  hollin: (p, a, v) => { const h = a === 'alto' ? 34 + (v % 4) * 4 : H[a]; p.cj(1, 1, h, dosCaras(pie('#3b342f', v), (d) => som(con(lad('#544c45', '#1f1b19', v * 13 + 1), (u, y) => (azar(u, y, v) < 1.05 - y / 20 ? '#26211e' : null)), d ? 0.24 : 0))); },
  /** Celdas: bloques grandes con verdín que chorrea. */
  celda: (p, a, v) => { const h = H[a]; p.cj(1, 1, h, dosCaras(pie('#444e47', v), (d) => som(con(lad('#3b453f', '#171c19', v * 13 + 1, 7, 16), (u, y) => (y < 4 + azar(u, v, 3) * 22 && azar(u, 0, v) > 0.72 ? '#3f5636' : y === h - 1 ? '#171c19' : null)), d ? 0.26 : 0))); },
  /** Túnel de tierra apuntalado con vigas. */
  tunel: (p, a, v) => {
    const h = a === 'alto' ? 34 : H[a]; p.cj(1, 1, h, dosCaras(pie('#3b3228', v), (d) => som((u, y) => { const n = azar(Math.floor(u / 3), Math.floor(y / 3), v + 29); return n > 0.82 ? '#5a4f40' : n < 0.3 ? '#2c251d' : '#40372c'; }, d ? 0.26 : 0)));
    if (a !== 'bajo' && v % 2 === 0) { p.cj(1, 0.12, 4, { t: '#8f5f37', i: tab('#7a5230', 6), d: '#4a2f1d' }, 0, 0.46, h - 6); p.cj(0.12, 1, 4, { t: '#8f5f37', i: '#7a5230', d: tab('#54361f', 6) }, 0.46, 0, h - 6); p.cj(0.2, 0.14, h - 6, { t: '#8f5f37', i: '#7a5230', d: '#4a2f1d' }, 0.36, 0.46); }
  },
  /** Muro de calaveras y fémures. */
  calaveras: (p, a, v) => {
    const h = a === 'alto' ? 38 + (v % 3) * 3 : H[a];
    const cara = (s: number): Pinta => (u, y) => { const f = Math.floor(y / 7), yy = y % 7, x = (u + (f % 2) * 3 + 60) % 6, n = azar(Math.floor((u + (f % 2) * 3) / 6), f, v + s); if (f % 3 === 2) return yy < 2 || yy > 5 ? '#2a2722' : (u + f) % 4 === 0 ? '#6e6756' : '#bdb59f'; if (n < 0.08) return '#1c1a17'; if (yy === 0 || x === 0) return '#2a2722'; if (yy === 3 && (x === 2 || x === 4)) return '#1c1a17'; if (yy === 5 && x % 2 === 1) return '#6e6756'; if (yy === 6) return x > 1 && x < 5 ? '#8a8371' : '#2a2722'; return n > 0.6 ? PAL.bone2 : '#c2baa4'; };
    p.cj(1, 1, h, dosCaras(pie('#8a8371', v), (d) => som(cara(d ? 5 : 1), d ? 0.3 : 0.06)));
  },
  /** Cripta clara de ladrillo con nichos y velas. */
  cripta: (p, a, v) => {
    const h = H[a], ni = a === 'alto' && v % 2 === 0;
    const cara = (d: boolean): Pinta => con(lad('#6f6a5e', '#2f2c27', v * 13 + (d ? 7 : 1)), (u, y) => { if (!ni) return y < 2 ? '#8a8371' : null; const x = u - 8, yy = y - 14; if (Math.abs(x) < 5 && yy > -Math.sqrt(Math.max(0, 25 - x * x)) && yy < 10) { if (yy > 4 && Math.abs(x) < 3 && yy < 9) return yy === 6 && Math.abs(x) === 1 ? '#1c1a17' : PAL.bone2; return '#1b1917'; } if (yy === 10 && Math.abs(x) < 6) return '#a49c86'; return y < 2 ? '#8a8371' : null; });
    p.cj(1, 1, h, dosCaras(pie('#7f7a6c', v), (d) => som(cara(d), d ? 0.24 : 0)));
  },
  /** Galería inundada: arcos ciegos, verdín en la línea del agua. */
  arcos: (p, a, v) => {
    const h = H[a], ar = a === 'alto' && v % 3 !== 2;
    const cara = (): Pinta => con(lad('#3b5562', '#14232a', v * 13 + 1), (u, y) => { const x = u - 8, yy = y - 16; if (y > h - 5) return azar(u, y, v) > 0.35 ? '#2f6a62' : '#1d4a48'; if (ar && Math.abs(x) < 6 && yy > -Math.sqrt(Math.max(0, 36 - x * x)) && yy < h) return Math.abs(x) >= 5 || yy < -4 ? '#507280' : '#0c181d'; if (azar(u, 0, v) > 0.86 && y > 8) return '#2a5f62'; return null; });
    p.cj(1, 1, h, dosCaras(pie('#4a6876', v), (d) => som(cara(), d ? 0.26 : 0)));
  },
  /** Mármol con pilastras y cornisa dorada. */
  marmol: (p, a, v) => { const h = H[a]; p.cj(1, 1, h, dosCaras(pie('#d9d3c8', v), (d) => som((u, y) => { if (y < 2) return PAL.gold2; if (y < 4) return PAL.gold0; if (y > h - 4) return '#8a8478'; if (v % 2 === 0 && u > 4 && u < 11 && a !== 'bajo') return y < 8 ? '#efeae0' : u === 5 || u === 8 ? '#e4ded3' : '#c9c2b6'; if (y % 14 === 13 || (v % 2 && u === 0)) return '#8f897e'; return Math.abs(Math.sin((u + y * 1.7 + v * 9) * 0.23)) < 0.08 ? '#a39c90' : '#b9b2a6'; }, d ? 0.24 : 0))); if (a === 'alto' && v === 0) p.cj(0.34, 0.34, 6, car(PAL.gold1), 0.2, 0.2, h); },
  /** Capilla roja: ladrillo oscuro, ojivas negras y sangre que resbala. */
  capilla: (p, a, v) => {
    const h = H[a], oj = a === 'alto' && v % 3 === 0;
    p.cj(1, 1, h, dosCaras(pie('#5a2c2e', v), (d) => som(con(lad('#482326', '#1a0b0d', v * 13 + 1), (u, y) => { const x = Math.abs(u - 8); if (oj && y > 9 && y < h - 5 && x < 5 && y - 9 > x * 1.8) return x === 4 || y - 11 < x * 1.8 ? '#7a3a3c' : y > 20 && x < 2 ? '#e8752b' : '#12070a'; if (azar(u, 1, v) > 0.8 && y < 8 + azar(u, 2, v) * 26) return azar(u, 1, v) > 0.92 ? '#c4283b' : '#8e1c2c'; return y < 2 ? '#6b3436' : null; }), d ? 0.26 : 0)));
    if (a === 'alto' && v % 2 === 1) { p.cj(0.2, 0.2, 9, car('#3a1a1c'), 0.3, 0.3, h); }
  },
  /** Columnas de basalto de distinta altura, con brasa en la base. */
  basalto: (p, a, v) => {
    const h = H[a]; for (const [i, x, y] of [[0, -0.25, -0.25], [1, 0.25, -0.25], [2, -0.25, 0.25], [3, 0.25, 0.25]] as const) {
      const k = Math.max(5, h - (a === 'bajo' ? 2 : 4) + Math.floor(azar(i, v, 3) * (a === 'bajo' ? 4 : 13)) - 4), f = (d: number): Pinta => (u, yy) => (u === 0 || u === 7 ? '#0d0a0c' : yy > k - 4 && azar(u, yy, v) > 0.45 ? (azar(u, yy, 8) > 0.5 ? '#e8752b' : '#8e2a0e') : u < 3 ? shade('#3a3138', -d + 0.1) : shade('#2c252b', -d)); p.cj(0.5, 0.5, k, { t: pie('#463c44', v + i), i: f(0), d: f(0.3) }, x, y);
    }
  },
  /** Orilla de roca: por delante, la sala es una isla sobre la lava. */
  orilla: (p, a, v) => {
    if (a === 'bajo') { p.cj(1, 1, 15, { t: pie('#4a3b37', v), i: (u, y) => (y > 10 + azar(u, v, 2) * 3 ? (y > 13 ? '#ffb347' : '#e8752b') : azar(Math.floor(u / 3), Math.floor(y / 3), v) > 0.7 ? '#4a3a35' : '#33262a'), d: (u, y) => (y > 10 + azar(u, v, 4) * 3 ? (y > 13 ? '#e8752b' : '#b8420f') : azar(Math.floor(u / 3), Math.floor(y / 3), v) > 0.7 ? '#352927' : '#241a1b') }, 0, 0, -11); return; }
    const h = a === 'alto' ? 26 + (v * 7) % 17 : 20, col = v === 2 && a === 'alto';
    p.cj(1, 1, h, dosCaras(pie('#5a4b46', v), (d) => som((u, y) => { if (col && Math.abs(u - 8 - Math.sin(y * 0.4) * 1.5) < 2.6) return Math.abs(u - 8) < 1.4 ? '#ffd166' : '#e8752b'; const n = azar(Math.floor(u / 4), Math.floor((y + u) / 5), v + 29); return n > 0.8 ? '#5c4c46' : n < 0.3 ? '#33282a' : '#453834'; }, d && !col ? 0.28 : 0)));
    if (a === 'alto') p.cj(0.5, 0.5, 6 + v, car('#4a3c38'), -0.2, -0.2, h);
  },
  /** Piedra negra con clavos de acero, veta carmesí y púas. */
  cadenas: (p, a, v) => {
    const h = H[a]; p.cj(1, 1, h, dosCaras(pie('#3a3148', v), (d) => som((u: number, y: number) => { if (y === 5 || y === 6) return a === 'bajo' ? '#2c2439' : '#a32238'; if (y % 13 === 12 || (u === 0 && Math.floor(y / 13) % 2 === v % 2) || (u === 8 && Math.floor(y / 13) % 2 !== v % 2)) return '#0c0912'; if (y % 13 === 2 && u % 8 === 3) return PAL.steel1; return azar(u, y, v) < 0.16 ? '#241d30' : '#2f273d'; }, d ? 0.28 : 0)));
    if (a === 'alto') for (const [x, y] of [[-0.25, 0.3], [0.25, 0.3], [0.3, -0.25]] as const) { const X = (x - y) * 16, Y = (x + y) * 8 - h, t = 8 + (v * 3) % 5; for (let i = 0; i < t; i++) p.r(X - (i < t - 4 ? 1 : 0), Y - i, i < t - 4 ? 3 : i < t - 1 ? 2 : 1, 1, i > t - 3 ? PAL.steel2 : i % 2 ? '#4a4f59' : PAL.steel0); }
  },
};
/** `falda`: lo que baja por delante cuando fuera hay agua, lava o vacío a menor altura. */
export function pintaMuro(estilo: string, a: Alzado, v: number, falda?: { z: number; c: Col }): { c: HTMLCanvasElement; ax: number; ay: number } {
  const p = new Lienzo(64, 136, 32, 96); if (falda) p.cj(1, 1, falda.z, { t: falda.c, i: (u, y) => (azar(Math.floor(u / 4), Math.floor(y / 4), v + 41) > 0.7 ? shade(falda.c, 0.16) : falda.c), d: (u, y) => shade(falda.c, azar(Math.floor(u / 4), Math.floor(y / 4), v + 43) > 0.7 ? -0.2 : -0.35) }, 0, 0, -falda.z);
  MUROS[estilo](p, a, v); return p.corta();
}
