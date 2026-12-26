// Salas de la web con el arte del juego (g437): mismo suelo, muros, objetos y luz de cada subzona (src/game/decor).
// Lo cargan bajo demanda la cabecera (Diorama) y «Las profundidades» (ZoneRoom), para no retrasar la primera pintura de la página.
import * as Art from '../shared/art';
import { SHOWCASE_GEAR } from '../shared/gearLook';
import { azar, Lienzo, pie } from '../game/decor/lienzo';
import { pintaAlfombra, pintaSuelo, SUELOS } from '../game/decor/suelos';
import { pintaMuro, VARIANTES } from '../game/decor/muros';
import { pintaProp } from '../game/decor/pinta';
import { GRUPOS, PROPS, ZONAS } from '../game/decor/zonas';

type Zona = keyof typeof ZONAS;
interface Def {
  zona: Zona; n: number; m: number; muro: string; suelo: (x: number, y: number) => string;
  tira?: [tipo: string, x: number, y: number, ancho: number, largo: number];
  /** Grupos de zonas.ts en su casilla; con `1`, reflejados para el muro oeste. */
  g: [string, number, number, 1?][]; p?: [string, number, number][]; w: [string, number, 'n' | 'o'][]; antorchas: [number, 'n' | 'o'][];
  seres: [string, number, number, 1?][]; portal: [number, number]; cofre?: [number, number]; zocalo: string; tono: number;
}
export type SalaId = 'portada' | 'mazmorra' | 'cripta' | 'infierno';
const SALAS: Record<SalaId, Def> = {
  portada: { zona: 'afueras', n: 10, m: 9, muro: 'muralla', zocalo: '#2a2018', tono: 0.6, suelo: (x, y) => (Math.abs(x - y - 1) < 2 ? 'afueras.camino' : azar(x, y, 3) < 0.35 ? 'afueras.barro' : azar(x, y, 8) < 0.3 ? 'afueras.losa' : 'afueras.hierba'),
    g: [['carro_roto', 1, 0], ['campamento', 3, 4], ['arboleda', 8, 0], ['derrumbe', 5, 0], ['heno_esquina', 0, 7]], p: [['farol', 0.5, 3.4], ['charco_barro', 2.4, 7.6], ['hojas', 8.4, 3], ['huellas', 5, 2.6]],
    w: [['escudo', 4, 'n'], ['cadenas_muro', 2, 'o']], antorchas: [[7, 'n'], [4, 'o']], seres: [['heroe', 5.5, 5.3], ['rival', 6.8, 4, 1], ['mago', 4.1, 6.8], ['skeleton', 1.6, 2.7]], portal: [8, 7], cofre: [7.1, 1.3] },
  mazmorra: { zona: 'castillo', n: 8, m: 7, muro: 'salon', zocalo: '#2b2723', tono: 0.68, suelo: (x, y) => ((x + y) & 1 ? 'castillo.damero#1' : 'castillo.damero#0'), tira: ['roja', 3, 1, 2, 6],
    g: [['hogar', 0, 0], ['banquete', 5, 1.6], ['estatua', 7, 0], ['lampara', 1, 5]], w: [['ventanal', 4, 'n'], ['tapiz', 5, 'n'], ['ventanal', 3, 'o'], ['tapiz_quemado', 5, 'o']], antorchas: [[6, 'n'], [1, 'o']],
    seres: [['hollow_armor', 1.6, 3.6], ['skeleton', 2.9, 1.9, 1]], portal: [6.4, 5.2] },
  cripta: { zona: 'catacumbas', n: 8, m: 7, muro: 'arcos', zocalo: '#1d333c', tono: 0.6, suelo: (x, y) => (x + y < 5 ? 'catacumbas.tablas' : azar(x, y, 4) < 0.25 ? 'catacumbas.hundida' : 'catacumbas.agua'),
    g: [['embarcadero', 1, 0], ['llorona', 4, 3], ['hongos', 0, 3], ['deriva', 1, 5], ['hongos', 7, 0]], w: [['chorro', 5, 'n'], ['nicho_ahogado', 6, 'n'], ['raices_muro', 5, 'o'], ['chorro', 1, 'o']], antorchas: [[4, 'n'], [4, 'o']],
    seres: [['drowned', 5.7, 1.8, 1], ['wraith', 2.6, 3.6]], portal: [6.5, 5.2] },
  infierno: { zona: 'rios', n: 8, m: 7, muro: 'orilla', zocalo: '#3a2a26', tono: 0.56, suelo: (x, y) => (azar(x, y, 3) < 0.4 ? 'rios.costra' : y > 4 ? 'rios.roca' : 'rios.ceniza'),
    g: [['varada', 1, 0], ['bosque_quemado', 5, 0], ['ruina', 0, 3, 1]], w: [['lavafall', 3, 'n'], ['lavafall', 2, 'o']], p: [['charco_lava', 2.4, 5.9], ['fumarola', 6.7, 2.6]], antorchas: [],
    seres: [['magma_elemental', 3.3, 3.2], ['imp', 5.8, 2.4, 1]], portal: [6.5, 5.2] },
};
const iso = (x: number, y: number) => [Math.round((x - y) * 16), Math.round((x + y) * 8)] as const;
interface Dib { c: HTMLCanvasElement; ax: number; ay: number }
export interface Sala { c: HTMLCanvasElement; /** Centro del suelo dentro del lienzo. */ cx: number; cy: number; pinta: (cuadro: number, quieta: boolean) => void }

const ser = async (id: string): Promise<CanvasImageSource & { width: number; height: number }> => {
  if (id === 'heroe') return Art.drawHumanoid(Art.heroSpec('warrior', { cloak: 0, skin: 0 }, SHOWCASE_GEAR.warrior), 0); if (id === 'mago') return Art.drawHumanoid(Art.heroSpec('mage', { cloak: 3, skin: 1 }, SHOWCASE_GEAR.mage), 0);
  if (id === 'rival') return Art.drawHumanoid(Art.MONSTER_SPECS.rival, 0); const i = new Image(); i.src = Art.monsterUrl(id, 1); await i.decode(); return i;
};

export async function montaSala(id: SalaId): Promise<Sala> {
  const D = SALAS[id], Z = ZONAS[D.zona], { n, m } = D, W = (n + m + 2) * 16 + 8, H = (n + m) * 8 + 96, ox = (m + 1) * 16 + 4, oy = 78;
  const lienzo = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const c = lienzo(), g = c.getContext('2d')!, noche = lienzo(), l = noche.getContext('2d')!, fondo = lienzo(), f = fondo.getContext('2d')!; f.translate(ox, oy);
  // Lo quieto del suelo se pinta una vez
  const pon = (q: CanvasRenderingContext2D, d: Dib, x: number, y: number, esp?: 1) => { if (!esp) { q.drawImage(d.c, x - d.ax, y - d.ay); return; } q.save(); q.translate(x, y); q.scale(-1, 1); q.drawImage(d.c, -d.ax, -d.ay); q.restore(); };
  const cz = D.zocalo; for (let k = 0; k < Math.max(n, m); k++) for (const [x, y] of [[k, m - 1], [n - 1, k]]) if (x < n && y < m) { const p = new Lienzo(64, 64, 32, 24), [px, py] = iso(x + 0.5, y + 0.5); p.cj(1, 1, 7, { t: cz, i: pie(cz, k), d: pie(cz, k + 9) }, 0, 0, -7); pon(f, p.corta(), px, py); }
  const t = D.tira, en = (x: number, y: number) => !!t && x >= t[1] && x < t[1] + t[3] && y >= t[2] && y < t[2] + t[4];
  for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const [px, py] = iso(x + 0.5, y + 0.5), [k, v] = D.suelo(x, y).split('#'); f.drawImage(en(x, y) ? pintaAlfombra(t![0], (en(x, y - 1) ? 0 : 1) | (en(x + 1, y) ? 0 : 2) | (en(x, y + 1) ? 0 : 4) | (en(x - 1, y) ? 0 : 8)) : pintaSuelo(k, v ? +v : Math.floor(azar(x, y, 9) * SUELOS[k].n)), px - 16, py - 8); }
  const q: { d: number; f: (cuadro: number) => void }[] = [], luz: { x: number; y: number; r: number; c: readonly number[]; k: number; sin?: boolean }[] = [];
  const mete = (d: number, dib: Dib, x: number, y: number, esp?: 1) => q.push({ d, f: () => pon(g, dib, x, y, esp) });
  for (let k = -1; k < Math.max(n, m); k++) for (const [x, y, s] of [[k, -1, 1], [-1, k, 2]]) if (x < n && y < m && !(x === -1 && y === -1 && s === 2)) mete((x + y + 1) * 10, pintaMuro(D.muro, k > (s === 1 ? n : m) - 2 ? 'medio' : 'alto', Math.floor(azar(k, s, 5) * VARIANTES)), ...iso(x + 0.5, y + 0.5));
  const alumbra = (p: string, x: number, y: number) => { const L = PROPS[p].luz; if (L && p !== 'menhir') luz.push({ x, y: y - (L.z ?? 0), r: L.r, c: L.c, k: luz.length }); };
  const todos = [...D.g.flatMap(([G, x0, y0, esp]) => GRUPOS[G].partes.map(([p, x, y]) => [p, x0 + (esp ? y : x), y0 + (esp ? x : y), esp] as const)), ...([['circulo_salida', D.portal[0], D.portal[1]], ['menhir', D.portal[0] - 1.2, D.portal[1] + 0.9], ['menhir', D.portal[0] + 1, D.portal[1] - 1.3], ...(D.p ?? [])] as [string, number, number][]).map(([p, x, y]) => [p, x, y, undefined] as const)];
  for (const [p, x, y, esp] of todos) { const d = pintaProp(p), [px, py] = iso(x, y); if (PROPS[p].tipo === 'suelo') pon(f, d, px, py, esp); else mete((x + y) * 10, d, px, py, esp); alumbra(p, px, py); }
  for (const [p, k, mu] of D.w) { const [px, py] = mu === 'n' ? iso(k, 0) : iso(0, k); mete(k * 10 + 1, pintaProp(p, mu), px, py); const L = PROPS[p].luz; if (L) luz.push({ x: px + (mu === 'n' ? 8 : -8), y: py - (L.z ?? 10), r: L.r, c: L.c, k: luz.length }); }
  const teas = [0, 1, 2].map(Art.drawTorch), puerta = [0, 1, 2, 3, 4, 5].map(Art.drawPortal), sombra = Art.drawShadow();
  for (const [k, mu] of D.antorchas) { const [px, py] = mu === 'n' ? iso(k + 0.5, 0) : iso(0, k + 0.5); q.push({ d: k * 10 + 6, f: (u) => g.drawImage(teas[(u + k) % 3], px - 4, py - 24) }); luz.push({ x: px, y: py - 16, r: 4.4, c: Z.antorcha, k: luz.length }); }
  if (D.cofre) { const [px, py] = iso(...D.cofre), im = Art.drawChest('boss', true); q.push({ d: (D.cofre[0] + D.cofre[1]) * 10, f: () => g.drawImage(im, px - 10, py - 15) }); luz.push({ x: px, y: py - 6, r: 2, c: [0.7, 0.4, 1], k: luz.length }); }
  for (const [s, x, y, esp] of D.seres) { const im = await ser(s), [px, py] = iso(x, y); q.push({ d: (x + y) * 10 + 2, f: () => { g.drawImage(sombra, px - 7, py - 3); g.save(); g.translate(px, py + 2); if (esp) g.scale(-1, 1); g.drawImage(im, -Math.round(im.width / 2), -im.height); g.restore(); } }); luz.push({ x: px, y: py - 10, r: 2.4, c: [1, 1, 1], k: luz.length, sin: true }); }
  { const [px, py] = iso(...D.portal); q.push({ d: (D.portal[0] + D.portal[1]) * 10, f: (u) => g.drawImage(puerta[Math.floor(u / 2) % 6], px - 14, py - 36) }); luz.push({ x: px, y: py - 14, r: 3.4, c: [0.5, 0.25, 0.95], k: luz.length }); }
  q.sort((a, b) => a.d - b.d);
  const am = Z.ambiente.map((v) => Math.round(v * 26)).join(','), motas = Array.from({ length: Z.motas.n * 2 }, (_, k) => ({ x: azar(k, 1, 7) * W, y: azar(k, 2, 7) * H, v: 0.25 + azar(k, 3, 7) * 0.4 }));
  const foco = (h: CanvasRenderingContext2D, x: number, y: number, r: number, a: string, b: string) => { const k = h.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, a); k.addColorStop(1, b); h.fillStyle = k; h.fillRect(x - r, y - r, r * 2, r * 2); };
  const pinta = (u: number, quieta: boolean) => {
    const fl = (k: number) => (quieta ? 1 : 0.95 + Math.sin(u / 2.3 + k) * 0.05);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.drawImage(fondo, 0, 0); g.translate(ox, oy); for (const e of q) e.f(u); g.setTransform(1, 0, 0, 1, 0, 0);
    l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, W, H); l.fillStyle = `rgba(${am},${D.tono})`; l.fillRect(0, 0, W, H); l.globalCompositeOperation = 'destination-out'; for (const e of luz) foco(l, e.x + ox, e.y + oy, e.r * 21 * fl(e.k), 'rgba(0,0,0,.95)', 'rgba(0,0,0,0)');
    // Solo sobre lo dibujado: el fondo de la página queda limpio
    g.globalCompositeOperation = 'source-atop'; g.drawImage(noche, 0, 0); for (const e of luz) if (!e.sin) { const rgb = e.c.map((v) => Math.round(v * 200)).join(','); foco(g, e.x + ox, e.y + oy, e.r * 15 * fl(e.k), `rgba(${rgb},.26)`, `rgba(${rgb},0)`); }
    g.fillStyle = Z.motas.color; for (const e of motas) g.fillRect(Math.round(e.x + Math.sin(u / 20 + e.y) * 3), Math.round((((e.y + (Z.motas.sube ? -1 : 1) * u * e.v) % H) + H) % H), 1, 1); g.globalCompositeOperation = 'source-over';
  };
  const [ix, iy] = iso(n / 2, m / 2); return { c, cx: ox + ix, cy: oy + iy, pinta };
}
