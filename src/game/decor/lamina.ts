// Lámina de píxeles para los fondos de combate: color y «brillo» (cuánto se libra cada píxel de la penumbra). Colores planos; la luz, en escalones.
import { shade } from '../../shared/palette';
import { azar, type Col, type Pinta } from './lienzo';

const rgb = new Map<string, number>();
const num = (c: Col) => { let n = rgb.get(c); if (n === undefined) rgb.set(c, (n = parseInt(c.slice(1), 16))); return n; };
export interface Foco { x: number; y: number; r: number; c: readonly [number, number, number]; f?: number }
/** Trama de 4×4: reparte los escalones de luz sin degradados. */
const TRAMA = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);

export class Lamina {
  d: Uint8ClampedArray; b: Uint8Array; focos: Foco[] = [];
  constructor(public W: number, public H: number) { this.d = new Uint8ClampedArray(W * H * 4); this.b = new Uint8Array(W * H); }
  p(x: number, y: number, c: Col | null, b = 0) {
    x = Math.round(x); y = Math.round(y); if (!c || x < 0 || y < 0 || x >= this.W || y >= this.H) return this;
    const n = num(c), k = y * this.W + x, i = k * 4; this.d[i] = n >> 16; this.d[i + 1] = (n >> 8) & 255; this.d[i + 2] = n & 255; this.d[i + 3] = 255; this.b[k] = b * 255; return this;
  }
  r(x: number, y: number, w: number, h: number, c: Pinta, b = 0) {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, typeof c === 'string' ? c : c(i, j), b); return this;
  }
  /** Rectángulo con canto de luz a la izquierda y arriba y sombra a la derecha y abajo. */
  bloque(x: number, y: number, w: number, h: number, c: Col, b = 0) { return this.r(x, y, w, h, (u, v) => (u === 0 || v === 0 ? shade(c, 0.16) : u >= w - 1 || v === h - 1 ? shade(c, -0.34) : azar(u + x, v + y, 5) < 0.12 ? shade(c, -0.1) : c), b); }
  l(x0: number, y0: number, x1: number, y1: number, c: Col, t = 1, b = 0) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) this.r(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, t, t, c, b); return this;
  }
  e(cx: number, cy: number, rx: number, ry: number, c: Pinta, b = 0) {
    for (let y = Math.floor(-ry); y <= ry; y++) for (let x = Math.floor(-rx); x <= rx; x++) if ((x * x) / (rx * rx + 0.01) + (y * y) / (ry * ry + 0.01) <= 1) this.p(cx + x, cy + y, typeof c === 'string' ? c : c(x, y), b); return this;
  }
  /** Hueco con arco: `punta` 0 medio punto, 1 ojiva. f recibe (x desde el centro, y desde la clave, distancia al borde). */
  arco(cx: number, y0: number, w: number, y1: number, f: (x: number, y: number, borde: number) => Col | null, punta = 0, b = 0) {
    const R = w / 2; for (let y = y0; y < y1; y++) for (let x = Math.floor(-R); x < R; x++) {
      const yy = y - y0, ax = Math.abs(x + 0.5), alto = punta ? R * 1.5 : R, lim = yy >= alto ? R : punta ? R * Math.sqrt(yy / alto) : Math.sqrt(Math.max(0, R * R - (R - yy) * (R - yy)));
      if (ax <= lim) this.p(cx + x, y, f(x, yy, lim - ax), b);
    } return this;
  }
  /** Copia un dibujo. Si alumbra, sus píxeles claros no se apagan. */
  img(c: HTMLCanvasElement, x: number, y: number, luce: boolean) {
    if (!c.width || !c.height) return this; const m = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
      const k = (j * c.width + i) * 4, a = m[k + 3] / 255, X = x + i, Y = y + j; if (!a || X < 0 || Y < 0 || X >= this.W || Y >= this.H) continue;
      const q = Y * this.W + X, n = q * 4; for (let z = 0; z < 3; z++) this.d[n + z] = this.d[n + z] * (1 - a) + m[k + z] * a; this.d[n + 3] = 255;
      const mx = Math.max(m[k], m[k + 1], m[k + 2]); if (a > 0.6) this.b[q] = luce && mx > 200 ? 235 : luce && mx > 150 ? 120 : 0;
    } return this;
  }
  sombra(cx: number, cy: number, rx: number, ry: number) {
    for (let y = Math.floor(-ry); y <= ry; y++) for (let x = Math.floor(-rx); x <= rx; x++) { const X = Math.round(cx + x), Y = Math.round(cy + y); if ((x * x) / (rx * rx) + (y * y) / (ry * ry) > 1 || X < 0 || Y < 0 || X >= this.W || Y >= this.H) continue; const i = (Y * this.W + X) * 4; if (this.b[i / 4] > 100) continue; for (let z = 0; z < 3; z++) this.d[i + z] *= 0.55; } return this;
  }
  foco(x: number, y: number, r: number, c: readonly [number, number, number], f = 1) { this.focos.push({ x, y, r, c, f }); return this; }
  /** Penumbra, focos en escalones y bordes más oscuros. */
  ilumina(amb: readonly [number, number, number], base: number) {
    const { W, H, d, b } = this, P = 5;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x, i = k * 4, t = TRAMA[(y & 3) * 4 + (x & 3)]; let r = amb[0], g = amb[1], z = amb[2];
      for (const f of this.focos) { const dx = (x - f.x) / f.r, dy = (y - f.y) / (f.r * (y > base ? 0.62 : 0.9)), q = 1 - (dx * dx + dy * dy); if (q <= 0) continue; const s = (Math.floor(q * P + t) / P) * (f.f ?? 1); r += f.c[0] * s; g += f.c[1] * s; z += f.c[2] * s; }
      const vx = Math.abs(x / W - 0.5) * 2, vy = Math.max(0, base * 0.55 - y) / (base * 0.55), o = 1 - Math.floor(Math.max(0, vx * vx * 0.9 + vy * 0.7 - 0.35) * 4 + t) / 8, e = b[k] / 255, m = (v: number) => (Math.min(1.12, v) * o) * (1 - e) + e;
      d[i] *= m(r); d[i + 1] *= m(g); d[i + 2] *= m(z);
    } return this;
  }
  lienzo(): HTMLCanvasElement { const c = document.createElement('canvas'); c.width = this.W; c.height = this.H; const g = c.getContext('2d')!, m = g.createImageData(this.W, this.H); m.data.set(this.d); g.putImageData(m, 0, 0); return c; }
}
