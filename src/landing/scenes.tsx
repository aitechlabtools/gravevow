// Tres escenas isométricas de «Forja tu propio destino» (23/12): la misma línea gráfica que el diorama de la portada, con las baldosas,
// los muros, las criaturas, las estaciones y los mercaderes reales del juego. Todo va por código, a escala entera y solo se anima a la vista.
import { useEffect, useRef } from 'react';
import * as Art from '../shared/art';
import { SHOWCASE_GEAR } from '../shared/gearLook';
import { stationArtUrl, stationIconUrl } from '../game/ui/stationArt';
import type { ModuleId } from '../core/data/refuge';
import { getItem } from '../core/data/items';

export type SceneId = 'explora' | 'crea' | 'construye';
type Ctx = CanvasRenderingContext2D;
type Img = HTMLCanvasElement | HTMLImageElement;
interface Item { d: number; f: () => void }
interface Light { x: number; y: number; z?: number; r: number; c: string; a?: number; still?: boolean }
interface Kit { ctx: Ctx; put: (d: number, f: () => void) => void; sprite: (im: Img, gx: number, gy: number, o?: { flip?: boolean; z?: number; dz?: number; shadow?: boolean; dx?: number }) => void; wall: (im: Img, x: number, y: number, z?: number) => void; frame: number; spark: (x: number, y: number, c: string, s?: number) => void }
interface Stage { floor: (x: number, y: number) => Img; draw: (k: Kit) => void; lights: Light[]; dark: number }

// Suelo de 6 × 6 casillas: 192 px de ancho y sitio arriba para torres, humo y portal
const N = 6, CW = N * 32 + 8, TOP = 72, CH = TOP + N * 16 + 14, OX = CW / 2, OY = TOP;
const iso = (gx: number, gy: number) => ({ x: Math.round((gx - gy) * 16), y: Math.round((gx + gy) * 8) });
/** Contorno negro de 1 px, como el resto de criaturas y objetos (los dibujos de las estaciones no lo llevan). */
function outlined(im: Img): HTMLCanvasElement { const c = document.createElement('canvas'); c.width = im.width + 2; c.height = im.height + 1; const g = c.getContext('2d')!; for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 1]]) g.drawImage(im, x, y); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0b0a0f'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.drawImage(im, 1, 1); return c; }
const station = (id: ModuleId, level: number) => load(stationArtUrl(id, false, level)).then(outlined);
/** Muros sin el remate dorado del suelo, para poder apilarlos. Cada piso sube 20 px: las hiladas de ladrillo casan. */
const plainWalls = (ts: Art.Tileset) => { const w: Art.Tileset = { ...ts, w: [ts.w[0], ts.w[1], ts.w[2], ts.w[3], ts.w[1]] }; return [0, 1].map((v) => Art.drawWallTs(v, w)); };
const load = (src: string): Promise<HTMLImageElement> => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
const hero = (f: number) => Art.drawHumanoid(Art.heroSpec('warrior', { cloak: 0, skin: 0 }, SHOWCASE_GEAR.warrior), f);
/** El mismo aventurero, sin casco ni escudo y con la maza por martillo. */
const smithSpec = () => Art.heroSpec('warrior', { cloak: 0, skin: 0 }, { ...SHOWCASE_GEAR.warrior, helmet: null, offHand: null, mainHand: { uid: 'm', itemId: 'iron_mace', qty: 1 } });
const item = (id: string) => Art.drawIcon(getItem(id).icon);

async function explora(): Promise<Stage> {
  const ts = Art.TILESETS.calabozos, floors = [0, 1, 2, 3].map((v) => Art.drawFloorTs(v, ts)), walls = plainWalls(ts);
  const torch = [0, 1, 2].map(Art.drawTorch), portal = [0, 1, 2, 3, 4, 5].map(Art.drawPortal), chest = Art.drawChest('rich', true), pillar = Art.drawPillar();
  const h = [0, 1, 2, 3].map((f) => hero(f)), skel = [0, 1, 2, 3].map((f) => Art.drawHumanoid(Art.MONSTER_SPECS.skeleton, f)), bat = [0, 1, 2].map((f) => Art.drawBat(f));
  const wolf = await load(Art.monsterUrl('starving_wolf', 1)), bones = Art.drawDecor('bones'), skull = Art.drawDecor('skull'), barrel = Art.drawDecor('barrel');
  return {
    floor: (x, y) => floors[(x * 7 + y * 13) % 4], dark: 0.3,
    lights: [{ x: 2.5, y: 0.5, z: 16, r: 58, c: '150,78,18' }, { x: 0.5, y: 3.5, z: 16, r: 54, c: '150,78,18' }, { x: 4.7, y: 2.1, z: 16, r: 78, c: '126,58,210', a: 0.54 }, { x: 3.1, y: 4, z: 8, r: 60, c: '120,104,150', a: 0.13, still: true }],
    draw: ({ put, sprite, wall, frame, ctx, spark }) => {
      for (let k = 0; k < N; k++) for (const [x, y] of k ? [[k, 0], [0, k]] : [[0, 0]]) { wall(walls[(x * 3 + y) % 5 === 0 ? 1 : 0], x, y); if (x !== 4 && y !== 5 && x !== 5) wall(walls[0], x, y, y === 4 ? 10 : 20); }
      { const p = iso(2.5, 1), q = iso(1, 3.5); put(3.02, () => ctx.drawImage(torch[frame % 3], p.x - 4, p.y - 26)); put(4.02, () => ctx.drawImage(torch[(frame + 1) % 3], q.x - 4, q.y - 26)); }
      sprite(barrel, 1.5, 1.6); sprite(skull, 1.6, 5.5); sprite(bones, 5.5, 4.4); sprite(pillar, 1.5, 4.5, { z: -5 }); sprite(chest, 2.8, 1.6);
      sprite(portal[Math.floor(frame / 2) % 6], 4.9, 2.3, { z: 2 + Math.round(Math.sin(frame / 6) * 1.5) });
      sprite(h[Math.floor(frame / 5) % 2 ? 2 : 0], 4.3, 4.1, { shadow: true, flip: true });
      sprite(skel[Math.floor(frame / 6 + 0.5) % 2 ? 2 : 0], 2.5, 3.5, { shadow: true }); sprite(wolf, 3.1, 5.4, { shadow: true, dz: frame % 14 < 2 ? 1 : 0 });
      sprite(bat[frame % 3], 3.1, 2.4, { z: 36 + Math.round(Math.sin(frame / 3) * 3), dx: Math.round(Math.sin(frame / 11) * 10) });
      for (let k = 0; k < 5; k++) { const t = ((frame + k * 9) % 45) / 45, p = iso(4.9, 2.3); spark(p.x + Math.sin(k * 2.4 + t * 4) * 12, p.y - 6 - t * 34, `rgba(190,130,255,${(1 - t) * 0.9})`); }
    },
  };
}

async function crea(): Promise<Stage> {
  const ts = Art.TILESETS.castillo, floors = [0, 1].map((v) => Art.drawFloorTs(v, ts)), walls = plainWalls(ts);
  const [forge, anvil, bench, armory] = await Promise.all([station('forge', 3), load(stationIconUrl('forge')).then(outlined), station('bench', 3), station('armory', 1)]);
  const torch = [0, 1, 2].map(Art.drawTorch), barrel = Art.drawDecor('barrel'), crate = Art.drawDecor('crate'), vein = Art.drawVein('#e8752b', '#ffe08a', false);
  const smith = [0, 2].map((f) => Art.drawHumanoid(smithSpec(), f)).concat(Art.drawHumanoid(smithSpec(), 0, 'attack')), ore = item('iron_ore'), ingot = item('iron_ingot'), pick = item('steel_pick'), wood = item('old_wood');
  return {
    floor: (x, y) => floors[(x + y) % 2], dark: 0.4,
    lights: [{ x: 1.9, y: 3, z: 6, r: 96, c: '230,108,22', a: 0.34 }, { x: 3.4, y: 3.6, z: 6, r: 52, c: '232,130,40', a: 0.2 }, { x: 4.5, y: 0.5, z: 16, r: 50, c: '150,78,18' }],
    draw: ({ put, sprite, wall, frame, ctx, spark }) => {
      for (let k = 0; k < N; k++) for (const [x, y] of k ? [[k, 0], [0, k]] : [[0, 0]]) { wall(walls[(x * 3 + y) % 5 === 0 ? 1 : 0], x, y); if (k < 4) wall(walls[0], x, y, k < 3 ? 20 : 10); }
      { const p = iso(4.5, 1); put(5.02, () => ctx.drawImage(torch[frame % 3], p.x - 4, p.y - 22)); }
      sprite(forge, 1.7, 2.9); sprite(bench, 3, 1.5); sprite(armory, 5.4, 2); sprite(anvil, 3.3, 3.5);
      sprite(barrel, 1.6, 4.5); sprite(crate, 1.7, 5.5); sprite(vein, 5.3, 5.2); sprite(ore, 2.7, 5.5); sprite(wood, 1.5, 3.9); sprite(ingot, 4, 5.3); sprite(pick, 5.5, 3.7);
      // El golpe de martillo: levanta, cae y salta la chispa
      const b = frame % 16, hit = b >= 12 && b < 15; sprite(hit ? smith[2] : smith[b > 6 ? 1 : 0], 4.3, 3.3, { shadow: true, flip: true });
      const a = iso(3.3, 3.5); if (b >= 13 || b < 5) { const t = ((b + 3) % 16) / 8; for (let k = 0; k < 9; k++) { const g = k * 2.399; spark(a.x + Math.cos(g) * 17 * t, a.y - 17 - Math.abs(Math.sin(g)) * 15 * t + 15 * t * t, `rgba(255,${200 - t * 90},${110 - t * 80},${1 - t * 0.85})`); } }
      for (let k = 0; k < 6; k++) { const t = ((frame + k * 8) % 48) / 48, p = iso(1.7, 2.9); spark(p.x - 5 + Math.sin(k + t * 5) * 4 + t * 7, p.y - 27 - t * 34, `rgba(150,140,150,${(1 - t) * 0.3})`, 2 + Math.round(t * 3)); }
      for (let k = 0; k < 5; k++) { const t = ((frame + k * 7) % 35) / 35, p = iso(1.7, 3.1); spark(p.x - 2 + Math.sin(k * 3 + t * 6) * 9, p.y - 8 - t * 30, `rgba(255,${170 - t * 60},60,${1 - t})`); }
    },
  };
}

async function construye(): Promise<Stage> {
  const ground = Art.TILESETS.afueras, stone = Art.TILESETS.castillo, mud = [0, 1, 2].map((v) => Art.drawFloorTs(v, ground)), flag = [0, 1].map((v) => Art.drawFloorTs(v, stone)), walls = plainWalls(stone), merlon = drawMerlon(stone), slit = '#ffb347';
  const torch = [0, 1, 2].map(Art.drawTorch), door = Art.drawDoor(), banner = Art.drawDecor('banner'), crate = Art.drawDecor('crate'), barrel = Art.drawDecor('barrel'), brazier = Art.drawDecor('brazier');
  const spec = (id: string) => [0, 2].map((f) => Art.drawHumanoid(Art.MONSTER_SPECS[id], f)), vesper = spec('vendor_vesper'), nira = spec('vendor_nira'), h = [hero(0), hero(2)];
  const tannery = await station('tannery', 1);
  return {
    floor: (x, y) => (x === 3 || (y === 3 && x < 3) ? flag[(x + y) % 2] : mud[(x * 7 + y * 5) % 3]), dark: 0.34,
    lights: [{ x: 2.4, y: 1.7, z: 20, r: 60, c: '190,104,26', a: 0.36 }, { x: 4.6, y: 1.7, z: 20, r: 52, c: '190,104,26', a: 0.36 }, { x: 3.5, y: 3.6, z: 6, r: 90, c: '240,168,62', a: 0.31 }, { x: 0.6, y: 3.6, z: 20, r: 46, c: '150,78,18' }],
    draw: ({ put, sprite, wall, frame, ctx, spark }) => {
      // Puerta entre dos torres y muralla baja a los lados: bloques de muro del juego apilados, con almenas y saeteras encendidas
      const col = (x: number, y: number, ...z: number[]) => { z.forEach((h, k) => wall(walls[(x * 3 + y + k) % 5 === 0 ? 1 : 0], x, y, h)); const top = z[z.length - 1] + 22, b = iso(x + 1, y + 1); put(x + y + 1.02, () => { for (const [i, j] of [[0, 0], [2, 0], [0, 2], [2, 2]]) { const p = iso(i / 3, j / 3); ctx.drawImage(merlon, b.x + p.x - 6, b.y - top - 16 + p.y - 5); } }); };
      const window_ = (x: number, z: number) => { const b = iso(x + 0.5, 1); put(x + 1.03, () => { ctx.fillStyle = '#0b0a0f'; ctx.fillRect(b.x - 2, b.y - z - 8, 4, 9); ctx.fillStyle = (frame + x * 5) % 23 < 2 ? '#e8902e' : slit; ctx.fillRect(b.x - 1, b.y - z - 7, 2, 7); }); };
      col(0, 0, 0, 10); col(1, 0, 0, 10); col(2, 0, 0, 20, 40); col(4, 0, 0, 20, 40); col(5, 0, 0, 10); col(0, 1, 0, 10); col(0, 2, 0, 10); col(0, 3, 0, 10); col(0, 4, 0, 10); col(0, 5, 0, 20);
      wall(door, 3, 0); wall(walls[0], 3, 0, 20); { const b = iso(4, 1); put(4.02, () => { for (const i of [0, 2]) { const p = iso(i / 3, 0.67); ctx.drawImage(merlon, b.x + p.x - 6, b.y - 42 - 16 + p.y - 5); } }); }
      window_(2, 38); window_(4, 38);
      flagPole(put, ctx, 2, 0, 62, frame); flagPole(put, ctx, 4, 0, 62, frame + 5);
      for (const [x, k] of [[2, 0], [4, 1]] as const) { const p = iso(x + 0.5, 1); put(x + 1.04, () => ctx.drawImage(torch[(frame + k) % 3], p.x - 4, p.y - 22)); }
      sprite(banner, 1.5, 1.3); sprite(tannery, 1.6, 2.9); sprite(crate, 1.6, 5.4); sprite(barrel, 5.5, 1.7); sprite(brazier, 3.3, 3.2);
      sprite(vesper[Math.floor(frame / 7) % 2], 4.9, 2.9, { shadow: true, flip: true }); sprite(nira[Math.floor(frame / 8) % 2], 2.2, 4.4, { shadow: true }); sprite(h[Math.floor(frame / 6) % 2], 4.6, 4.9, { shadow: true, flip: true });
      for (let k = 0; k < 6; k++) { const t = ((frame + k * 7) % 42) / 42, p = iso(3.3, 3.2); spark(p.x + Math.sin(k * 2 + t * 5) * 6, p.y - 18 - t * 32, `rgba(255,${180 - t * 70},70,${1 - t})`); }
    },
  };
}
/** Almena: un bloque pequeño de la misma piedra que el muro. */
function drawMerlon(ts: Art.Tileset): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 12; c.height = 13; const g = c.getContext('2d')!, H = 6;
  for (let x = 0; x < 12; x++) { const e = x < 6 ? x / 2 : (11 - x) / 2, t = Math.floor(3 - e), b = Math.floor(3 + e); g.fillStyle = ts.w[0]; g.fillRect(x, t, 1, b - t + 1); g.fillStyle = x < 6 ? ts.w[1] : ts.w[2]; g.fillRect(x, b + 1, 1, H); g.fillStyle = ts.w[3]; g.fillRect(x, b + H, 1, 1); }
  return c;
}
/** Bandera roja ondeando sobre una torre. */
function flagPole(put: Kit['put'], ctx: Ctx, x: number, y: number, z: number, frame: number) {
  const p = iso(x + 0.5, y + 0.5); put(x + y + 1.03, () => { const top = p.y - z - 20; ctx.fillStyle = '#5a3a1e'; ctx.fillRect(p.x, top, 1, 20); for (let k = 0; k < 11; k++) { const w = Math.round(Math.sin(frame / 2.6 - k / 1.7) * (k / 7)); ctx.fillStyle = k > 8 ? '#7a1c22' : Math.sin(frame / 2.6 - k / 1.7) > 0.3 ? '#c4283b' : '#a02230'; ctx.fillRect(p.x + 1 + k, top + 1 + w, 1, k > 8 ? 4 : 7); } });
}
const STAGES: Record<SceneId, () => Promise<Stage>> = { explora, crea, construye };

export function IsoScene({ id, label }: { id: SceneId; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d')!, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, last = 0, frame = 4, on = false, dead = false, io: IntersectionObserver | undefined, stage: Stage | null = null;
    cv.width = CW; cv.height = CH;
    // Escala entera en píxeles de pantalla: el pixel art no se deforma
    const fit = () => { const d = window.devicePixelRatio || 1, w = cv.parentElement!.clientWidth, k = Math.max(1, Math.floor((w * d) / CW)); cv.style.width = `${(CW * k) / d}px`; cv.style.height = `${(CH * k) / d}px`; };
    fit(); const ro = new ResizeObserver(fit); ro.observe(cv.parentElement!);
    const night = document.createElement('canvas'); night.width = CW; night.height = CH; const l = night.getContext('2d')!, shadow = Art.drawShadow();
    const draw = () => {
      if (!stage) return; const s = stage; ctx.clearRect(0, 0, CW, CH); ctx.save(); ctx.translate(OX, OY);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = iso(x + 0.5, y + 0.5); ctx.drawImage(s.floor(x, y), p.x - 16, p.y - 8); }
      const q: Item[] = [], fx: (() => void)[] = [], put = (d: number, f: () => void) => { q.push({ d, f }); };
      s.draw({ ctx, frame, put,
        wall: (im, x, y, z = 0) => { const b = iso(x + 1, y + 1); put(x + y + 1 + z / 1e4, () => ctx.drawImage(im, b.x - 16, b.y - im.height - z)); },
        sprite: (im, gx, gy, o = {}) => { const p = iso(gx, gy); put(gx + gy, () => { if (o.shadow) ctx.drawImage(shadow, p.x - 7, p.y - 3); ctx.save(); ctx.translate(p.x + (o.dx ?? 0), p.y + 2 - (o.z ?? 0) - (o.dz ?? 0)); if (o.flip) ctx.scale(-1, 1); ctx.drawImage(im, -Math.round(im.width / 2), -im.height); ctx.restore(); }); },
        spark: (x, y, c, n = 1) => { fx.push(() => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), n, n); }); } });
      q.sort((a, b) => a.d - b.d).forEach((i) => i.f()); ctx.restore();
      // Penumbra y luces de color, solo sobre lo dibujado: el fondo de la página queda limpio
      const spots = s.lights.map((t, k) => { const p = iso(t.x, t.y); return { ...t, px: p.x + OX, py: p.y + OY - (t.z ?? 0), rad: t.r * (reduce || t.still ? 1 : 0.95 + Math.sin(frame / 2.3 + k * 1.7) * 0.04 + Math.sin(frame / 0.9 + k) * 0.02) }; });
      l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, CW, CH); l.fillStyle = `rgba(5,4,10,${s.dark})`; l.fillRect(0, 0, CW, CH); l.globalCompositeOperation = 'destination-out';
      for (const t of spots) { const g = l.createRadialGradient(t.px, t.py, 0, t.px, t.py, t.rad); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = g; l.fillRect(0, 0, CW, CH); }
      ctx.globalCompositeOperation = 'source-atop'; ctx.drawImage(night, 0, 0);
      for (const t of spots) { const g = ctx.createRadialGradient(t.px, t.py, 0, t.px, t.py, t.rad * 0.75); g.addColorStop(0, `rgba(${t.c},${t.a ?? 0.34})`); g.addColorStop(1, `rgba(${t.c},0)`); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH); }
      ctx.globalCompositeOperation = 'source-over'; ctx.save(); ctx.translate(OX, OY); fx.forEach((f) => f()); ctx.restore();
    };
    void STAGES[id]().then((s) => {
      if (dead) return; stage = s; draw(); cv.dataset.ready = '1'; if (reduce) return;
      const loop = (t: number) => { if (!on) return; raf = requestAnimationFrame(loop); if (t - last < 100) return; last = t; frame++; draw(); };
      io = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) raf = requestAnimationFrame(loop); }); io.observe(cv);
    });
    return () => { dead = true; on = false; cancelAnimationFrame(raf); io?.disconnect(); ro.disconnect(); };
  }, [id]);
  return <canvas ref={ref} className="pixelated" role="img" aria-label={label} data-testid={`scene-${id}`} />;
}
