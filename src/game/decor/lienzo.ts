// Lienzo de pixel art para los objetos del decorado: coordenadas relativas al punto de apoyo en el suelo (0,0) e isometría de 32×16.
// Mismos recursos que shared/art.ts: colores planos, luz de arriba a la izquierda y contorno negro de 1 px.
import { PAL, shade } from '../../shared/palette';

export type Col = string;
export type Pinta = Col | ((u: number, v: number) => Col | null);
export interface Caras { t: Pinta; i: Pinta; d: Pinta }

export function azar(x: number, y: number, s: number): number {
  let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const usa = (c: Pinta, u: number, v: number) => (typeof c === 'string' ? c : c(u, v));

export class Lienzo {
  c: HTMLCanvasElement; g: CanvasRenderingContext2D;
  constructor(public W = 176, public H = 176, public ox = 88, public oy = 128) {
    this.c = document.createElement('canvas'); this.c.width = W; this.c.height = H;
    this.g = this.c.getContext('2d', { willReadFrequently: true })!;
  }
  p(x: number, y: number, c: Col | null) { if (c) { this.g.fillStyle = c; this.g.fillRect(Math.round(x) + this.ox, Math.round(y) + this.oy, 1, 1); } return this; }
  r(x: number, y: number, w: number, h: number, c: Col) { this.g.fillStyle = c; this.g.fillRect(Math.round(x) + this.ox, Math.round(y) + this.oy, w, h); return this; }
  /** Varios rectángulos seguidos: [x, y, ancho, alto, color]. */
  rs(...l: [number, number, number, number, Col][]) { for (const a of l) this.r(...a); return this; }
  l(x0: number, y0: number, x1: number, y1: number, c: Col, t = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.r(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, t, t, c);
    return this;
  }
  /** Línea quebrada. */
  ls(c: Col, t: number, ...q: [number, number][]) { for (let i = 1; i < q.length; i++) this.l(q[i - 1][0], q[i - 1][1], q[i][0], q[i][1], c, t); return this; }
  e(cx: number, cy: number, rx: number, ry: number, c: Pinta) {
    for (let y = Math.floor(-ry); y <= Math.ceil(ry); y++) for (let x = Math.floor(-rx); x <= Math.ceil(rx); x++)
      if ((x * x) / (rx * rx + 0.01) + (y * y) / (ry * ry + 0.01) <= 1) this.p(cx + x, cy + y, usa(c, x, y));
    return this;
  }
  /** Caja isométrica. a × b casillas de base, h píxeles de alto, centrada en (gx,gy) casillas del apoyo y levantada z px. */
  cj(a: number, b: number, h: number, c: Caras, gx = 0, gy = 0, z = 0) {
    const nx = (gx - gy) * 16 - (a - b) * 8, ny = (gx + gy) * 8 - (a + b) * 4 - z;
    for (let px = Math.floor(nx - b * 16) - 1; px <= nx + a * 16 + 1; px++) for (let py = Math.floor(ny - h) - 1; py <= ny + (a + b) * 8 + 1; py++) {
      const X = px + 0.5 - nx, Y = py + 0.5 - ny, Yt = Y + h;
      const u = (X / 16 + Yt / 8) / 2, v = (Yt / 8 - X / 16) / 2;
      if (u >= 0 && u < a && v >= 0 && v < b) { this.p(px, py, usa(c.t, Math.floor(u * 16), Math.floor(v * 16))); continue; }
      const gi = X / 16 + b, zi = 8 * (gi + b) - Y;
      if (gi >= 0 && gi < a && zi >= 0 && zi < h) { this.p(px, py, usa(c.i, Math.floor(gi * 16), Math.floor(h - zi))); continue; }
      const gd = a - X / 16, zd = 8 * (a + gd) - Y;
      if (gd >= 0 && gd < b && zd >= 0 && zd < h) this.p(px, py, usa(c.d, Math.floor((b - gd) * 16), Math.floor(h - zd)));
    }
    return this;
  }
  /** Pinta sobre el plano del suelo: f recibe casillas (gx,gy) respecto al apoyo. */
  suelo(x0: number, y0: number, x1: number, y1: number, f: (gx: number, gy: number, px: number, py: number) => Col | null) {
    const L = (x0 - y1) * 16, R = (x1 - y0) * 16, T = (x0 + y0) * 8, B = (x1 + y1) * 8;
    for (let py = Math.floor(T); py < B; py++) for (let px = Math.floor(L); px < R; px++) {
      const X = (px + 0.5) / 16, Y = (py + 0.5) / 8, gx = (X + Y) / 2, gy = (Y - X) / 2;
      if (gx >= x0 && gx < x1 && gy >= y0 && gy < y1) { const c = f(gx, gy, px, py); if (c) this.p(px, py, c); }
    }
    return this;
  }
  img(c: HTMLCanvasElement, x: number, y: number, flip = false) {
    this.g.save(); this.g.translate(Math.round(x) + this.ox + (flip ? c.width : 0), Math.round(y) + this.oy); if (flip) this.g.scale(-1, 1); this.g.drawImage(c, 0, 0); this.g.restore(); return this;
  }
  /** Textura: aclara y oscurece píxeles sueltos de lo ya dibujado. */
  tex(s = 1, k = 0.12, prob = 0.28) {
    const m = this.g.getImageData(0, 0, this.W, this.H), d = m.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) {
      const n = azar((i / 4) % this.W, Math.floor(i / 4 / this.W), s); if (n > prob) continue;
      const f = n < prob / 2 ? 1 + k : 1 - k; for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, d[i + j] * f);
    }
    this.g.putImageData(m, 0, 0); return this;
  }
  /** Volumen: borde de luz arriba a la izquierda y sombra abajo a la derecha (respeta lo que brilla). */
  vol(luz = 0.16, som = 0.24) {
    const m = this.g.getImageData(0, 0, this.W, this.H), d = m.data, W = this.W, on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < this.H && d[(y * W + x) * 4 + 3] > 0;
    const q: [number, number][] = [];
    for (let y = 0; y < this.H; y++) for (let x = 0; x < W; x++) if (on(x, y)) {
      const k = (y * W + x) * 4; if (Math.max(d[k], d[k + 1], d[k + 2]) > 225) continue;
      const a = !on(x, y - 1) || !on(x - 1, y), b = !on(x, y + 1) || !on(x + 1, y); if (a && !b) q.push([k, luz]); else if (b && !a) q.push([k, -som]);
    }
    for (const [k, f] of q) for (let j = 0; j < 3; j++) d[k + j] = f > 0 ? d[k + j] + (255 - d[k + j]) * f : d[k + j] * (1 + f);
    this.g.putImageData(m, 0, 0); return this;
  }
  con(col: Col = PAL.outline) {
    const d = this.g.getImageData(0, 0, this.W, this.H).data, W = this.W, on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < this.H && d[(y * W + x) * 4 + 3] > 0;
    this.g.fillStyle = col;
    for (let y = 0; y < this.H; y++) for (let x = 0; x < W; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) this.g.fillRect(x, y, 1, 1);
    return this;
  }
  /** Recorta al dibujo: imagen y posición del apoyo dentro de ella. */
  corta(): { c: HTMLCanvasElement; ax: number; ay: number } {
    const d = this.g.getImageData(0, 0, this.W, this.H).data; let x0 = this.W, y0 = this.H, x1 = 0, y1 = 0;
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) if (d[(y * this.W + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (x1 < x0) { x0 = y0 = x1 = y1 = 0; }
    const c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1; c.getContext('2d')!.drawImage(this.c, -x0, -y0);
    return { c, ax: this.ox - x0, ay: this.oy - y0 };
  }
}

// ── Materiales para las caras de las cajas ──
export const osc = (c: Col, k = 0.24) => shade(c, -k);
export const cla = (c: Col, k = 0.14) => shade(c, k);
/** Piedra con grano. */
export const pie = (c: Col, s = 1): Pinta => (u, v) => { const n = azar(u, v, s); return n < 0.16 ? shade(c, -0.14) : n > 0.88 ? shade(c, 0.12) : c; };
/** Tablones: juntas cada `p` px a lo largo de u (o de v si `h`). */
export const tab = (c: Col, p = 4, h = false, s = 3): Pinta => (u, v) => { const k = h ? v : u; if (((k % p) + p) % p === 0) return shade(c, -0.34); const n = azar(Math.floor(k / p), h ? Math.floor(u / 5) : Math.floor(v / 4), s); return n < 0.25 ? shade(c, -0.12) : n > 0.8 ? shade(c, 0.1) : c; };
/** Ladrillo. */
export const lad = (c: Col, junta: Col, s = 5, al = 5, an = 8): Pinta => (u, v) => { const f = Math.floor(v / al); if (v % al === al - 1 || (u + (f % 2) * (an / 2)) % an === 0) return junta; const n = azar(Math.floor((u + (f % 2) * (an / 2)) / an), f, s); return n < 0.25 ? shade(c, -0.2) : n > 0.82 ? shade(c, 0.12) : c; };
export const car = (c: Col, f: (c: Col) => Pinta = (x) => pie(x)): Caras => ({ t: f(shade(c, 0.12)), i: f(c), d: f(shade(c, -0.26)) });
export const madera = (c: Col = PAL.earth2, p = 4): Caras => ({ t: tab(shade(c, 0.12), p, true), i: tab(c, p, true), d: tab(shade(c, -0.28), p, true) });

export interface Luz { c: [number, number, number]; r: number; z?: number; f?: number }
export interface Prop {
  dibuja: (p: Lienzo) => void;
  /** Casillas que ocupa y bloquea (a × b). Sin valor, no choca. */
  solido?: [number, number];
  tipo: 'pie' | 'suelo' | 'muro';
  /** Solo muro: ancho en casillas. */
  an?: number;
  luz?: Luz;
  /** Sin contorno negro (marcas pintadas en el muro). */
  sinBorde?: boolean;
  /** De dónde sale el dibujo. */
  de: string;
  nombre: string;
}
export type Props = Record<string, Prop>;
