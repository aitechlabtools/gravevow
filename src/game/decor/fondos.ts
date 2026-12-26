// Fondos de combate (26/12, g438): la sala en la que estás, vista de frente. Salen de los mismos datos que el mapa (zonas.ts):
// su muro, su suelo, su alfombra, lo que cuelga de la pared y sus objetos. También ilustran las tarjetas del mapa de zonas.
import { shade } from '../../shared/palette';
import { SUBZONES, SUBZONE_ORDER, isSubzoneId, type SubzoneId } from '../../core/data/subzones';
import { azar, type Col } from './lienzo';
import { Lamina } from './lamina';
import { ALFOMBRAS, FUERA, SUELOS } from './suelos';
import { CHICA, ESPECIALES, GRUPOS, PROPS, TUTORIAL, ZONAS, type Escena } from './zonas';
import { ALTO, ANCHO, B, FONDOS, VANOS } from './fondos-muros';
import { pintaProp } from './pinta';

export { ALTO as FONDO_ALTO, ANCHO as FONDO_ANCHO, B as FONDO_BASE } from './fondos-muros';
/** La sala que representa a cada subzona en las tarjetas del menú. */
export const PORTADA: Record<SubzoneId, string> = {
  afueras: 'Camino Embarrado', castillo: 'Gran Salón', calabozos: 'Celdas de Castigo', osario: 'Cámara de las Velas', catacumbas: 'Embarcadero Podrido',
  panteon: 'Sala de los Sarcófagos', carmesi: 'Pozo del Umbral', puertas: 'Mirador de Lava', rios: 'Isla de Ceniza', trono: 'Sala de las Cadenas',
};
const hash = (t: string) => { let h = 7; for (const c of t) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return h; };

/** Qué sala se pinta: la del nombre; si es la del jefe, la suya; si no se conoce (pasillo, salida, tutorial), una de la subzona, siempre la misma. */
export function salaDe(sub: SubzoneId, sala: string, jefe = false): string {
  const Z = ZONAS[sub]; if (jefe) return SUBZONES[sub].bossRoom; if (Z.salas[sala] || ESPECIALES[sala] || (sub === 'afueras' && TUTORIAL[sala])) return sala;
  const l = SUBZONES[sub].roomNames.filter((n) => Z.salas[n]); return l[hash(sala) % l.length];
}
export const subzonaDe = (id: string | null | undefined, zona?: string | null): SubzoneId => (isSubzoneId(id) ? id : SUBZONE_ORDER.find((s) => SUBZONES[s].zone === zona) ?? 'afueras');

/** Foco de la cámara: a qué distancia (en casillas) está cada fila del suelo. */
const FUGA = 34, CERCA = 13, F = 104;
const casilla = (x: number, y: number): [number, number] => { const w = (CERCA * (y - FUGA)) / (B - FUGA); return [(x - ANCHO / 2) / w, F / w]; };

function suelo(f: Lamina, e: Escena, s: number) {
  const [k1, k2, prop = 0] = e.suelo as [string, string?, number?], tira = e.tira, media = (tira?.ancho ?? 0) * 0.75;
  for (let y = B; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
    const [gx, gz] = casilla(x + 0.5, y + 0.5), X = gx + 100.5, Z = gz + 100, i = Math.floor(X), j = Math.floor(Z), fx = X - i, fz = Z - j; let c: Col, b = 0;
    const px = Math.floor(fx * 16), py = Math.floor(fz * 16), en = tira && Math.abs(gx) < media;
    if (en && tira.alfombra) {
      const [a, q, oro] = ALFOMBRAS[tira.alfombra], d = media - Math.abs(gx), m = ((gz * 1.2) % 1) - 0.5; c = d < 0.06 ? shade(a, -0.45) : d < 0.2 && d > 0.12 ? oro : Math.abs(gx) + Math.abs(m) < 0.3 && Math.abs(gx) + Math.abs(m) > 0.18 ? shade(q, 0.14) : azar(px, py + j * 16, 7) > 0.8 ? q : a;
      if (tira.alfombra === 'quemada' && azar(Math.floor(X * 5), Math.floor(Z * 5), s) < 0.18) c = '#1a1413';
    } else {
      const mancha = k2 && azar(Math.floor(X / 1.4), Math.floor(Z / 1.4), s + 9) < prop && azar(i, j, s + 2) < 0.8, k = en && tira.suelo ? tira.suelo : mancha ? k2 : k1, m = SUELOS[k] ?? FUERA[k];
      c = m.f(fx, fz, px, py, k === 'castillo.damero' ? (i + j) & 1 : Math.floor(azar(i, j, s) * m.n)); if (/lava|ascua|costra|sangre/.test(k)) { const n = parseInt(c.slice(1), 16); if ((n >> 16) > 170) b = 0.85; }
    }
    f.p(x, y, y === B ? shade(c, -0.45) : y < B + 3 ? shade(c, -0.22) : c, b);
  }
}

/** Sitios de la escena: el centro para la idea de la sala y los lados para lo demás. Los dos últimos caen detrás de los luchadores (x≈67 y x≈192): solo en las tarjetas. */
const SITIOS: [number, number][] = [[128, 80], [236, 84], [20, 84], [182, 78], [78, 78]];
function objetos(f: Lamina, e: Escena, sitios: number) {
  const L: { id: string; x: number; y: number }[] = []; let n = 0;
  for (const nombre of e.grupos) {
    if (n >= sitios) break; const G = GRUPOS[nombre]; if (!G || (n === 4 && G.en === 'centro')) continue; const [cx, cy] = SITIOS[n], q = n > 0 && CHICA[nombre] ? GRUPOS[CHICA[nombre]] : G, x0 = q.w / 2, lado = cx > 128 && n < 3 ? -1 : 1; n++;
    for (const [id, x, y] of q.partes) L.push({ id, x: cx + (x - x0) * 21 * lado, y: cy + Math.max(0, y - 0.5) * 9 });
  }
  const calcos = e.calcos ?? []; calcos.slice(0, 4).forEach((id, k) => { const d = pintaProp(id), x = [150, 96, 206, 44][k], y = [102, 114, 118, 100][k]; f.img(d.c, x - d.ax, y - d.ay, !!PROPS[id].luz); });
  for (const o of L.filter((q) => PROPS[q.id]?.tipo === 'suelo')) { const d = pintaProp(o.id); f.img(d.c, o.x - d.ax, o.y + 6 - d.ay, !!PROPS[o.id].luz); luz(f, o.id, o.x, o.y + 6); }
  for (const o of L.filter((q) => PROPS[q.id]?.tipo === 'pie').sort((a, b) => a.y - b.y)) { const d = pintaProp(o.id); f.sombra(o.x + 2, o.y + 2, Math.min(26, d.c.width * 0.5), 4); f.img(d.c, o.x - d.ax, o.y - d.ay, !!PROPS[o.id].luz); luz(f, o.id, o.x, o.y); }
}
const luz = (f: Lamina, id: string, x: number, y: number) => { const L = PROPS[id].luz; if (L) f.foco(x, y - (L.z ?? 0), L.r * 12, L.c, Math.min(1, 0.7 * (L.f ?? 1))); };

const hechos = new Map<string, string>();
/** Imagen del fondo (256×144) como dirección lista para <img>. Se dibuja una vez por sala. */
export function fondo(sub: SubzoneId, sala: string, tarjeta = false): string {
  const clave = `${sub}|${sala}|${tarjeta}`, ya = hechos.get(clave); if (ya) return ya;
  const url = pintaFondo(sub, sala, tarjeta).toDataURL(); hechos.set(clave, url); return url;
}
export function pintaFondo(sub: SubzoneId, sala: string, tarjeta = false): HTMLCanvasElement {
  const Z = ZONAS[sub], e: Escena = Z.salas[sala] ?? TUTORIAL[sala] ?? { ...Z.pasillo, ...ESPECIALES[sala] }, estilo = e.muro ?? Z.muro, M = FONDOS[estilo], s = hash(sub + sala) % 97 + 3, f = new Lamina(ANCHO, ALTO);
  M.pinta(f, { s, antorcha: Z.antorcha }); suelo(f, e, s);
  if (M.cuelga) (e.pared ?? []).slice(0, tarjeta ? 2 : 1).forEach((id, k) => { const d = pintaProp(id, 'f'); f.img(d.c, VANOS[k] - d.c.width / 2, 68 - d.ay, !!PROPS[id].luz); luz(f, id, VANOS[k], 48); });
  objetos(f, e, tarjeta ? 5 : 3);
  const k = (M.claro ?? 1) * 1.25; f.ilumina([Z.ambiente[0] * k, Z.ambiente[1] * k, Z.ambiente[2] * k], B);
  for (let i = 0; i < Z.motas.n * 3; i++) { const m = /(\d+),(\d+),(\d+)/.exec(Z.motas.color)!, c = '#' + [1, 2, 3].map((q) => (+m[q]).toString(16).padStart(2, '0')).join(''); f.p(azar(i, 1, s) * ANCHO, 10 + azar(i, 2, s) * 110, shade(c, -0.25), 1); }
  return f.lienzo();
}
