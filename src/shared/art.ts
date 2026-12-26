// ════════════════════════════════════════════════════════════════════
// Generador de pixel art procedural de Gravevow.
// Todo el arte de la demo se dibuja por código: es original, no depende de
// archivos externos y se comparte entre el juego (Phaser), la interfaz y la web.
// Son placeholders coherentes: ver docs/ASSETS.md para su sustitución.
// ════════════════════════════════════════════════════════════════════
import { VENDOR_DETAIL } from './vendorDetail';
import { PAL, shade, CLOAK_COLORS, SKIN_COLORS } from './palette';
import type { Appearance, ClassId, Equipment } from '../core/types';
import { EQUIP_SLOTS } from '../core/types';
import { lookOf, lookSignature, starterEquipment } from './gearLook';
import { HAIR_COLORS, HAIR_STYLES, BEARDS, fullLook, type HairStyle, type Beard } from '../core/data/appearance';
import { SKINS, anchorFor, LAYER_ORDER, type View } from '../core/data/skins';

export type Canvas = HTMLCanvasElement;

function canvas(w: number, h: number): [Canvas, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  // 11/12 (B25): los sprites se leen píxel a píxel (contorno, recortes): lienzo pensado para leer a menudo
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

/** Hash determinista para ruido de texturas. */
function hash(x: number, y: number, s: number): number {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

class Pix {
  c: Canvas;
  ctx: CanvasRenderingContext2D;
  constructor(public w: number, public h: number) {
    [this.c, this.ctx] = canvas(w, h);
  }
  px(x: number, y: number, col: string) {
    this.ctx.fillStyle = col;
    this.ctx.fillRect(x, y, 1, 1);
  }
  rect(x: number, y: number, w: number, h: number, col: string) {
    this.ctx.fillStyle = col;
    this.ctx.fillRect(x, y, w, h);
  }
  /** 20/12: volumen. Luz de arriba a la izquierda: aclara los bordes de arriba/izquierda y oscurece los de abajo/derecha. Respeta los colores que brillan (ojos, lava, fuego). */
  /** 20/12: limpieza de forma. Quita píxeles sueltos (sin vecinos) y tapa agujeros de 1 px dentro del dibujo. Respeta brillos (ojos, chispas). */
  tidy() {
    const img = this.ctx.getImageData(0, 0, this.w, this.h); const d = img.data; const W = this.w, H = this.h;
    const on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 0;
    const del: number[] = [], fill: [number, number, number][] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = (y * W + x) * 4, n = [on(x - 1, y), on(x + 1, y), on(x, y - 1), on(x, y + 1)].filter(Boolean).length;
      if (d[k + 3] && n === 0 && !on(x - 1, y - 1) && !on(x + 1, y - 1) && !on(x - 1, y + 1) && !on(x + 1, y + 1)) { if (Math.max(d[k], d[k + 1], d[k + 2]) < 200) del.push(k); }
      else if (!d[k + 3] && n === 4) { const j = (y * W + x - 1) * 4; fill.push([k, j, 0]); }
    }
    for (const k of del) d[k + 3] = 0;
    for (const [k, j] of fill) { d[k] = d[j]; d[k + 1] = d[j + 1]; d[k + 2] = d[j + 2]; d[k + 3] = 255; }
    this.ctx.putImageData(img, 0, 0); return this;
  }
  volume(light = 0.14, dark = 0.22) {
    const img = this.ctx.getImageData(0, 0, this.w, this.h);
    const d = img.data;
    const solid = (x: number, y: number) => { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false; const k = (y * this.w + x) * 4; return d[k + 3] > 0 && d[k] + d[k + 1] + d[k + 2] >= 40; }; // el contorno cuenta como vacío
    const hex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
    const ops: [number, number, string][] = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (!solid(x, y)) continue;
      const k = (y * this.w + x) * 4; const r = d[k], g = d[k + 1], b = d[k + 2];
      if (Math.max(r, g, b) > 215 || (r > 200 && g > 120)) continue; // brillos propios
      const top = !solid(x, y - 1) || !solid(x - 1, y), bot = !solid(x, y + 1) || !solid(x + 1, y);
      const dim = r + g + b < 150; // criaturas oscuras: borde de luz más marcado para separarlas del suelo
      if (top && !bot) ops.push([x, y, shade(hex(r, g, b), dim ? light * 1.6 : light)]);
      else if (bot && !top) ops.push([x, y, shade(hex(r, g, b), -dark)]);
    }
    for (const [x, y, c] of ops) this.px(x, y, c);
    return this;
  }
  /** Contorno oscuro de 1px alrededor de los píxeles opacos. */
  outline(col = PAL.outline) {
    const img = this.ctx.getImageData(0, 0, this.w, this.h);
    const d = img.data;
    const solid = (x: number, y: number) => { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false; const k = (y * this.w + x) * 4; return d[k + 3] > 0 && d[k] + d[k + 1] + d[k + 2] >= 40; }; // el contorno cuenta como vacío
    const out: [number, number][] = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) out.push([x, y]);
    for (const [x, y] of out) this.px(x, y, col);
    return this;
  }
  mirror(): Canvas {
    const [c, ctx] = canvas(this.w, this.h);
    ctx.translate(this.w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(this.c, 0, 0);
    return c;
  }
}

// ── Personajes ────────────────────────────────────────────────────────

export interface HumanoidSpec {
  skin: string;
  hair?: string;
  torso: string;
  trim: string;
  legs: string;
  boots: string;
  cape?: string;
  head: 'helmet' | 'hood' | 'wizard' | 'hair' | 'skull' | 'crown' | 'hoodskull';
  headColor?: string;
  /** Cinta del sombrero. */
  hatTrim?: string;
  weapon: 'sword' | 'axe' | 'staff' | 'dagger' | 'mace' | 'greatsword' | 'pick' | 'sickle' | 'knife' | 'none';
  /** Color de la hoja (espadas, hachas, dagas) o del asta (báculos). */
  weaponColor?: string;
  orb?: string;
  offhand?: 'shield' | 'dagger' | 'tome' | 'none';
  shieldColor?: string;
  shieldRim?: string;
  shieldEmblem?: string;
  tomeColor?: string;
  /** Estilo del torso: túnica/jubón, cota de malla o túnica larga que tapa las piernas. */
  torsoStyle?: 'tunic' | 'mail' | 'robe' | 'shirt';
  /** Color de las manos si lleva guantes. */
  hands?: string;
  /** Colgante visible en el pecho. */
  amulet?: string;
  ribs?: boolean;
  /** Detalle de oficio pintado encima (retratos de mercader, vista frontal en reposo): src/shared/vendorDetail.ts. */
  detail?: [number, number, number, number, string][];
  /** Peinado (con la cabeza al aire, o asomando bajo el sombrero de mago). */
  hairStyle?: HairStyle;
  /** Barba: se ve siempre que la pieza de cabeza deje la cara al aire. */
  beard?: Beard;
  /** Rasgos de mujer: pestañas y labios. Mismo cuerpo y silueta, así sirve todo el equipo. */
  female?: boolean;
  /** Héroe: la capa asoma de frente por hombros, cuello y bordes. */
  capeFront?: boolean;
  eye?: string;
  /** Atuendo con sprites ya cargados: el cuerpo sale de su hoja (ver loadSkinSheets) en vez de dibujarse por código. */
  sheet?: string;
}

// ── Atuendos con sprites del usuario ──────────────────────────────────
// Hoja de 140×26: 7 fotogramas de 20×26 (frente: 4 de paso y ataque; espaldas: reposo y ataque). La piel de la cara va en
// #FF00FF (luz) y #B000B0 (sombra) y se cambia por el tono del jugador. Anclajes: hoja aparte con un píxel #FF0000 en la
// mano derecha y #0000FF en la izquierda de cada fotograma. Mientras no existan, el atuendo usa su marcador provisional.
const SHEETS = new Map<string, { img: CanvasImageSource }>();
const SHEET_FRAME: Record<View, (frame: number, pose: 'idle' | 'attack' | 'hurt') => number> = {
  front: (f, pose) => (pose === 'attack' ? 4 : f % 4),
  back: (_f, pose) => (pose === 'attack' ? 6 : 5),
};
/** Pinta el cuerpo desde la hoja de sprites del atuendo, cambiando la piel clave por la del jugador. */
function drawSheetBody(p: Pix, s: HumanoidSpec, id: string, frame: number, pose: 'idle' | 'attack' | 'hurt', view: View) {
  const sh = SHEETS.get(id);
  if (!sh) return;
  const i = SHEET_FRAME[view](frame, pose);
  p.ctx.drawImage(sh.img, i * HUM_W, 0, HUM_W, HUM_H, 0, 0, HUM_W, HUM_H);
  const img = p.ctx.getImageData(0, 0, HUM_W, HUM_H);
  const light = hexRgb(s.skin), dark = hexRgb(shade(s.skin, -0.25));
  for (let k = 0; k < img.data.length; k += 4) {
    const [r, g, b] = [img.data[k], img.data[k + 1], img.data[k + 2]];
    const to = r === 255 && g === 0 && b === 255 ? light : r === 176 && g === 0 && b === 176 ? dark : null;
    if (to) [img.data[k], img.data[k + 1], img.data[k + 2]] = to;
  }
  p.ctx.putImageData(img, 0, 0);
}
function hexRgb(h: string): [number, number, number] {
  const n = parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** Carga las hojas de los atuendos que tengan sprites (y sus anclajes). Sin sprites no hace nada. */
export async function loadSkinSheets(base = './skins/'): Promise<void> {
  if (typeof Image === 'undefined') return;
  const load = (src: string) => new Promise<HTMLImageElement>((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = src; });
  await Promise.all(Object.values(SKINS).filter((d) => d.sprites).map(async (d) => {
    try {
      const img = await load(base + d.sprites!.sheet);
      SHEETS.set(d.id, { img });
      if (d.sprites!.anchors) readSkinAnchors(d.id, await load(base + d.sprites!.anchors));
    } catch { /* sin hoja: se queda el marcador provisional */ }
  }));
}
/** Anclaje propio del atuendo para este fotograma (si su hoja de anclajes lo marca); si no, el de por defecto. */
function sheetAnchor(s: HumanoidSpec, view: View, frame: number, pose: 'idle' | 'attack' | 'hurt') {
  const a = s.sheet ? SKIN_ANCHORS.get(s.sheet)?.[SHEET_FRAME[view](frame, pose)] : undefined;
  if (!a) return null;
  const def = anchorFor(view, frame, pose);
  return { right: a.right ?? def.right, left: a.left ?? def.left };
}
/** Anclajes leídos de la hoja de anclajes del atuendo (fotograma → mano derecha/izquierda). */
export const SKIN_ANCHORS = new Map<string, ({ right?: { x: number; y: number }; left?: { x: number; y: number } })[]>();
function readSkinAnchors(id: string, img: HTMLImageElement) {
  const [c, ctx] = canvas(HUM_W * 7, HUM_H);
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, HUM_W * 7, HUM_H).data;
  const out: ({ right?: { x: number; y: number }; left?: { x: number; y: number } })[] = Array.from({ length: 7 }, () => ({}));
  for (let y = 0; y < HUM_H; y++) for (let x = 0; x < HUM_W * 7; x++) {
    const k = (y * HUM_W * 7 + x) * 4;
    if (d[k + 3] < 200) continue;
    const f = Math.floor(x / HUM_W), lx = x % HUM_W;
    if (d[k] === 255 && d[k + 1] === 0 && d[k + 2] === 0) out[f].right = { x: lx, y };
    if (d[k] === 0 && d[k + 1] === 0 && d[k + 2] === 255) out[f].left = { x: lx, y };
  }
  void c;
  SKIN_ANCHORS.set(id, out);
}

export const HUM_W = 20;
export const HUM_H = 26;

/** Dibuja un humanoide frontal. frame 0 = reposo, 1/3 = paso, 2 = reposo alterno. */
export function drawHumanoid(s: HumanoidSpec, frame = 0, pose: 'idle' | 'attack' | 'hurt' = 'idle'): Canvas {
  const p = new Pix(HUM_W, HUM_H);
  const bob = frame === 1 || frame === 3 ? -1 : 0;
  const lLeg = frame === 1 ? -1 : 0;
  const rLeg = frame === 3 ? -1 : 0;
  const armSwing = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  const y0 = bob;
  const skinShade = shade(s.skin, -0.25);
  const anchor = sheetAnchor(s, 'front', frame, pose) ?? anchorFor('front', frame, pose);
  const ar = anchor.right, al = anchor.left;
  const layers: Record<'body' | 'offhand' | 'weapon', () => void> = {
    body: () => {

  // Capa (detrás)
  if (s.cape) {
    p.rect(6, 11 + y0, 8, 10, s.cape);
    p.rect(6, 20 + y0, 8, 1, shade(s.cape, -0.3));
    p.rect(13, 11 + y0, 1, 10, shade(s.cape, -0.25));
  }
  // Piernas
  const legCol = s.ribs ? s.skin : s.legs;
  const legW = s.ribs ? 1 : 2;
  p.rect(7 + (s.ribs ? 1 : 0), 18 + y0 + lLeg, legW, 5 - lLeg - y0, legCol);
  p.rect(11, 18 + y0 + rLeg, legW, 5 - rLeg - y0, legCol);
  p.rect(7, 22 + lLeg, 2, 2, s.boots);
  p.rect(11, 22 + rLeg, 2, 2, s.boots);
  // Torso
  if (s.torsoStyle === 'robe' && !s.ribs) {
    p.rect(6, 17 + y0, 8, 5 - y0, s.torso);
    p.rect(13, 17 + y0, 1, 5 - y0, shade(s.torso, -0.3));
    p.rect(6, 21, 8, 1, shade(s.torso, -0.2));
    p.rect(9, 17 + y0, 1, 5 - y0, s.trim);
  }
  if (s.ribs) {
    p.rect(9, 11 + y0, 2, 8, s.skin); // columna
    for (let r = 0; r < 3; r++) p.rect(7, 12 + r * 2 + y0, 6, 1, s.skin);
    p.rect(7, 18 + y0, 6, 1, skinShade); // pelvis
    if (s.torso !== s.skin) {
      p.rect(6, 11 + y0, 8, 2, s.torso); // hombreras / harapos
      p.rect(6, 16 + y0, 8, 2, s.torso);
    }
  } else {
    p.rect(6, 11 + y0, 8, 8, s.torso);
    p.rect(6, 11 + y0, 1, 8, shade(s.torso, 0.15));
    p.rect(13, 11 + y0, 1, 8, shade(s.torso, -0.3));
    p.rect(7, 11 + y0, 6, 1, s.trim);
    p.rect(6, 17 + y0, 8, 1, s.trim);
    p.px(10, 17 + y0, PAL.gold2);
    if (s.torsoStyle === 'mail') {
      // Anillas: punteado claro sobre el metal
      for (let yy = 12; yy < 17; yy++) for (let xx = 7; xx < 13; xx++) if ((xx + yy) % 2 === 0) p.px(xx, yy + y0, shade(s.torso, 0.3));
    } else if (s.torsoStyle === 'robe') {
      p.rect(9, 12 + y0, 1, 5, s.trim);
    } else if (s.torsoStyle === 'shirt') {
      p.rect(9, 11 + y0, 2, 2, shade(s.torso, -0.25)); // cuello abierto
    }
    if (s.amulet) {
      p.px(8, 12 + y0, PAL.gold1);
      p.px(11, 12 + y0, PAL.gold1);
      p.rect(9, 13 + y0, 2, 2, s.amulet);
      p.px(9, 13 + y0, shade(s.amulet, 0.45));
    }
  }
  // Brazos
  const sleeve = s.ribs ? s.skin : shade(s.torso, -0.1);
  const attackLift = pose === 'attack' ? -3 : 0;
  p.rect(5, 12 + y0 - armSwing, 1, 5, sleeve);
  p.rect(14, 12 + y0 + armSwing + attackLift, 1, 5, sleeve);
  const hand = s.hands ?? s.skin;
  p.px(5, 17 + y0 - armSwing, hand);
  p.px(14, 17 + y0 + armSwing + attackLift, hand);
  // Capa de frente: cae sobre los hombros, sube por el cuello y asoma por los bordes bajo las manos
  if (s.cape && s.capeFront) {
    const c = s.cape, cd = shade(s.cape, -0.3);
    p.rect(5, 11 + y0, 2, 1, c); p.rect(13, 11 + y0, 2, 1, cd);
    p.px(6, 10 + y0, c); p.px(13, 10 + y0, cd);
    p.rect(5, 18 + y0 - armSwing, 1, 3 + armSwing, c); p.rect(14, 18 + y0 + armSwing, 1, 3 - armSwing, cd);
    p.px(7, 11 + y0, PAL.gold2);
  }
  if (s.hands) {
    p.px(5, 16 + y0 - armSwing, shade(s.hands, -0.2));
    p.px(14, 16 + y0 + armSwing + attackLift, shade(s.hands, -0.2));
  }
  // Cabeza
  const hy = 5 + y0;
  p.rect(7, hy, 6, 6, s.skin);
  p.rect(12, hy, 1, 6, skinShade);
  const eye = s.eye ?? PAL.outline;
  if (s.head === 'skull' || s.head === 'crown' || s.head === 'hoodskull') {
    p.rect(8, hy + 2, 2, 2, PAL.outline);
    p.rect(11, hy + 2, 1, 2, PAL.outline);
    p.px(8, hy + 3, eye);
    p.px(11, hy + 3, eye);
    p.rect(8, hy + 5, 4, 1, skinShade);
    p.px(9, hy + 5, PAL.outline);
    p.px(11, hy + 5, PAL.outline);
  } else {
    p.px(8, hy + 3, eye);
    p.px(11, hy + 3, eye);
    p.px(10, hy + 4, skinShade);
    if (s.female) {
      p.px(7, hy + 2, shade(s.skin, -0.55)); p.px(12, hy + 2, shade(s.skin, -0.55)); // pestañas, suaves
      p.rect(9, hy + 5, 2, 1, mix(s.skin, '#8e2a3a', 0.3)); // labios
    }
  }
  const hc = s.headColor ?? s.hair ?? PAL.earth1;
  switch (s.head) {
    case 'hair':
      frontHair(p, s.hairStyle ?? 'short', hc, hy);
      break;
    case 'helmet':
      p.rect(6, hy - 2, 8, 4, hc);
      p.rect(6, hy + 2, 1, 4, hc);
      p.rect(13, hy + 2, 1, 4, shade(hc, -0.3));
      p.rect(7, hy - 2, 2, 1, shade(hc, 0.4));
      p.rect(8, hy + 2, 4, 1, PAL.outline);
      p.rect(10, hy + 2, 1, 3, hc);
      p.rect(13, hy - 2, 1, 4, shade(hc, -0.3));
      p.px(10, hy - 3, PAL.threat2);
      break;
    case 'hood':
    case 'hoodskull':
      p.rect(6, hy - 2, 8, 3, hc);
      p.rect(6, hy + 1, 1, 5, hc);
      p.rect(13, hy + 1, 1, 5, shade(hc, -0.3));
      p.rect(7, hy + 1, 6, 1, shade(s.skin, -0.5));
      p.px(9, hy - 3, hc);
      p.px(10, hy - 3, hc);
      break;
    case 'wizard':
      p.rect(5, hy, 10, 1, hc);
      p.rect(7, hy - 2, 6, 2, hc);
      p.rect(8, hy - 4, 4, 2, hc);
      p.rect(9, hy - 5, 2, 1, hc);
      p.px(11, hy - 6, hc);
      p.rect(7, hy - 1, 6, 1, s.hatTrim ?? s.trim);
      p.px(9, hy - 3, PAL.gold3);
      p.rect(12, hy - 2, 1, 2, shade(hc, -0.3));
      break;
    case 'crown':
      p.rect(7, hy - 2, 6, 2, PAL.gold2);
      p.px(7, hy - 3, PAL.gold2);
      p.px(9, hy - 3, PAL.gold2);
      p.px(12, hy - 3, PAL.gold2);
      p.px(10, hy - 2, PAL.threat2);
      p.rect(12, hy - 2, 1, 2, PAL.gold1);
      break;
    case 'skull':
      break;
  }
  // Pelo que asoma bajo el sombrero de mago (largo y recogido)
  if (s.head === 'wizard' && (s.hairStyle === 'long' || s.hairStyle === 'tied')) {
    const hcol = s.hair ?? PAL.bone1, n = s.hairStyle === 'long' ? 7 : 3;
    p.rect(6, hy + 1, 1, n, hcol); p.rect(13, hy + 1, 1, n, shade(hcol, -0.3));
  }
  if (s.beard && s.beard !== 'none' && s.head !== 'skull' && s.head !== 'hoodskull' && s.head !== 'crown') drawBeard(p, s.beard, s.hair ?? hc, hy);
    },
    weapon: () => {
  // Arma (mano derecha, x≈15)
  const wy = ar.y - 5; // la empuñadura queda en la mano derecha (ancla)
  switch (s.weapon) {
    case 'sword': {
      const blade = s.weaponColor ?? PAL.steel2;
      p.rect(ar.x + 1, wy - 7, 1, 10, blade);
      p.px(ar.x + 1, wy - 8, shade(blade, 0.4));
      p.rect(ar.x, wy + 3, 3, 1, PAL.gold1);
      p.rect(ar.x + 1, wy + 4, 1, 2, PAL.earth1);
      break;
    }
    case 'axe': {
      const head = s.weaponColor ?? PAL.steel2;
      p.rect(ar.x + 1, wy - 6, 1, 12, PAL.earth1);
      p.rect(ar.x + 2, wy - 6, 2, 4, head);
      p.rect(ar.x + 2, wy - 7, 1, 1, head);
      p.rect(ar.x + 2, wy - 2, 1, 1, head);
      p.px(ar.x + 3, wy - 5, shade(head, 0.4));
      break;
    }
    case 'greatsword':
      p.rect(ar.x + 1, wy - 10, 2, 13, PAL.bone1);
      p.rect(ar.x + 1, wy - 10, 1, 13, PAL.bone2);
      p.rect(ar.x - 1, wy + 3, 6, 1, PAL.magic1);
      p.rect(ar.x + 1, wy + 4, 2, 2, PAL.earth0);
      break;
    case 'staff':
      p.rect(ar.x + 1, wy - 9, 1, 19, s.weaponColor ?? PAL.earth2);
      p.rect(ar.x, wy - 12, 3, 3, s.orb ?? PAL.magic2);
      p.px(ar.x, wy - 12, PAL.bone3);
      break;
    case 'dagger':
      p.rect(ar.x + 1, wy - 2, 1, 4, s.weaponColor ?? PAL.steel2);
      p.px(ar.x + 1, wy - 3, shade(s.weaponColor ?? PAL.steel2, 0.4));
      p.rect(ar.x, wy + 2, 3, 1, PAL.earth1);
      break;
    case 'mace':
      p.rect(ar.x + 1, wy - 3, 1, 8, PAL.earth2);
      p.rect(ar.x, wy - 6, 3, 3, PAL.gold2);
      p.px(ar.x, wy - 6, PAL.gold3);
      break;    // 13/12 (oficios, fase 3B): herramientas en la mano mientras picas, cortas o desuellas (en lugar del arma)
    case 'pick':
      p.rect(ar.x + 1, wy - 5, 1, 10, PAL.earth2);
      p.px(ar.x + 1, wy + 5, PAL.earth1);
      p.rect(ar.x - 2, wy - 6, 7, 1, PAL.steel1);
      p.px(ar.x - 2, wy - 5, PAL.steel1); p.px(ar.x + 4, wy - 5, PAL.steel1);
      p.px(ar.x + 1, wy - 6, PAL.steel2);
      break;
    case 'sickle':
      p.rect(ar.x + 1, wy + 1, 1, 4, PAL.earth2);
      p.rect(ar.x + 1, wy - 5, 1, 6, '#9a7a5a');
      p.rect(ar.x + 2, wy - 6, 2, 1, '#9a7a5a');
      p.px(ar.x + 4, wy - 5, '#9a7a5a'); p.px(ar.x + 4, wy - 4, '#c8b090');
      break;
    case 'knife':
      p.rect(ar.x + 1, wy - 1, 1, 3, PAL.steel2);
      p.px(ar.x + 1, wy - 2, shade(PAL.steel2, 0.4));
      p.rect(ar.x + 1, wy + 2, 1, 2, PAL.earth1);
      break;
  }
    },
    offhand: () => {
  // Mano izquierda
  if (s.offhand === 'shield') {
    const sc = s.shieldColor ?? PAL.earth2;
    p.rect(al.x - 3, (al.y - 5), 4, 6, sc);
    p.rect(al.x - 3, (al.y - 5), 4, 1, s.shieldRim ?? PAL.steel1);
    p.rect(al.x - 2, (al.y), 2, 1, sc);
    p.px(al.x - 2, (al.y - 3), s.shieldEmblem ?? PAL.gold2);
    p.px(al.x - 1, (al.y - 3), s.shieldEmblem ?? PAL.gold2);
    p.rect(al.x - 3, (al.y - 4), 1, 4, shade(sc, 0.2));
    if (s.shieldRim) p.rect(al.x, (al.y - 4), 1, 4, s.shieldRim);
  } else if (s.offhand === 'tome') {
    const tc = s.tomeColor ?? PAL.magic1;
    p.rect(al.x - 3, (al.y - 3), 4, 4, tc);
    p.rect(al.x - 2, (al.y - 3), 3, 1, PAL.bone3);
    p.px(al.x - 2, (al.y - 1), PAL.gold2);
  } else if (s.offhand === 'dagger') {
    p.rect(al.x - 1, (al.y - 2), 1, 4, PAL.steel2);
  }
    },
  };
  // Cuerpo (armadura o atuendo) y, encima o debajo según la vista, la secundaria y el arma en sus anclajes
  if (s.sheet) drawSheetBody(p, s, s.sheet, frame, pose, 'front');
  for (const l of LAYER_ORDER.front) if (l !== 'body' || !s.sheet) layers[l]();
  if (pose === 'hurt') {
    const img = p.ctx.getImageData(0, 0, p.w, p.h);
    for (let i = 0; i < img.data.length; i += 4) {
      if (img.data[i + 3] === 0) continue;
      img.data[i] = Math.min(255, img.data[i] * 0.6 + 120);
      img.data[i + 1] *= 0.55;
      img.data[i + 2] *= 0.55;
    }
    p.ctx.putImageData(img, 0, 0);
  }
  p.outline();
  if (s.detail && frame === 0 && pose === 'idle') for (const [x, y, w, h, col] of s.detail) { p.ctx.fillStyle = col; p.ctx.fillRect(x, y, w, h); }
  return p.c;
}

/** El mismo personaje visto de espaldas (para el combate en primer plano): sin cara, con la capa y el pelo/casco por detrás. */
export function drawHumanoidBack(s: HumanoidSpec, pose: 'idle' | 'attack' | 'hurt' = 'idle'): Canvas {
  const p = new Pix(HUM_W, HUM_H);
  const attackLift = pose === 'attack' ? -3 : 0;
  const anchor = sheetAnchor(s, 'back', 0, pose) ?? anchorFor('back', 0, pose);
  const ar = anchor.right, al = anchor.left;
  const layers: Record<'body' | 'offhand' | 'weapon', () => void> = {
    weapon: () => {
  // Arma (sujeta en la mano derecha, que de espaldas queda a la derecha de la pantalla)
  const wy = ar.y - 5;
  const blade = s.weaponColor ?? PAL.steel2;
  switch (s.weapon) {
    case 'sword': p.rect(ar.x + 1, wy - 7, 1, 10, blade); p.px(ar.x + 1, wy - 8, shade(blade, 0.4)); p.rect(ar.x, wy + 3, 3, 1, PAL.gold1); break;
    case 'axe': p.rect(ar.x + 1, wy - 6, 1, 12, PAL.earth1); p.rect(ar.x + 2, wy - 6, 2, 4, shade(blade, -0.15)); break;
    case 'greatsword': p.rect(ar.x + 1, wy - 10, 2, 13, PAL.bone2); p.rect(ar.x - 1, wy + 3, 6, 1, PAL.magic1); break;
    case 'staff': p.rect(ar.x + 1, wy - 9, 1, 19, s.weaponColor ?? PAL.earth2); p.rect(ar.x, wy - 12, 3, 3, s.orb ?? PAL.magic2); break;
    case 'dagger': p.rect(ar.x + 1, wy - 2, 1, 4, blade); break;
    case 'mace': p.rect(ar.x + 1, wy - 3, 1, 8, PAL.earth2); p.rect(ar.x, wy - 6, 3, 3, PAL.gold2); break;
    case 'pick': p.rect(ar.x + 1, wy - 5, 1, 10, PAL.earth2); p.rect(ar.x - 2, wy - 6, 7, 1, PAL.steel1); break;
    case 'sickle': p.rect(ar.x + 1, wy - 5, 1, 10, PAL.earth2); break;
    case 'knife': p.rect(ar.x + 1, wy - 1, 1, 5, PAL.steel2); break;
  }
    },
    body: () => {
  // Piernas y botas
  const legCol = s.ribs ? s.skin : s.legs;
  p.rect(7, 18, 2, 5, legCol); p.rect(11, 18, 2, 5, legCol);
  p.rect(7, 22, 2, 2, shade(s.boots, -0.1)); p.rect(11, 22, 2, 2, shade(s.boots, -0.1));
  // Espalda
  p.rect(6, 11, 8, 8, shade(s.torso, -0.08));
  p.rect(6, 11, 1, 8, shade(s.torso, 0.1)); p.rect(13, 11, 1, 8, shade(s.torso, -0.3));
  if (s.torsoStyle === 'mail') for (let yy = 12; yy < 18; yy++) for (let xx = 7; xx < 13; xx++) if ((xx + yy) % 2 === 0) p.px(xx, yy, shade(s.torso, 0.22));
  if (s.torsoStyle === 'robe') { p.rect(6, 17, 8, 5, shade(s.torso, -0.08)); p.rect(13, 17, 1, 5, shade(s.torso, -0.3)); }
  p.rect(6, 17, 8, 1, s.trim);
  // Brazos
  const sleeve = shade(s.torso, -0.15);
  p.rect(5, 12, 1, 5, sleeve); p.rect(14, 12 + attackLift, 1, 5, sleeve);
  const hand = s.hands ?? s.skin;
  p.px(5, 17, hand); p.px(14, 17 + attackLift, hand);
  // Capa: de espaldas es lo que más se ve
  if (s.cape) {
    p.rect(7, 12, 6, 9, s.cape);
    p.rect(6, 14, 1, 7, s.cape); p.rect(13, 14, 1, 7, s.cape);
    p.rect(7, 12, 6, 1, shade(s.cape, 0.2));
    p.rect(9, 12, 1, 8, shade(s.cape, -0.18)); p.rect(12, 12, 1, 8, shade(s.cape, -0.18));
    p.rect(6, 20, 8, 1, shade(s.cape, -0.3));
    p.rect(13, 14, 1, 7, shade(s.cape, -0.28));
  }
  // Cabeza por detrás: nuca, pelo, casco, capucha o sombrero
  const hy = 5;
  const hc = s.headColor ?? s.hair ?? PAL.earth1;
  p.rect(7, hy, 6, 6, shade(s.skin, -0.2)); // nuca
  switch (s.head) {
    case 'helmet':
      p.rect(6, hy - 2, 8, 8, hc); p.rect(13, hy - 2, 1, 8, shade(hc, -0.3)); p.rect(7, hy - 2, 2, 1, shade(hc, 0.4));
      p.rect(9, hy - 1, 2, 6, shade(hc, -0.15)); p.px(10, hy - 3, PAL.threat2); p.px(10, hy - 4, PAL.threat2);
      break;
    case 'hood': case 'hoodskull':
      p.rect(6, hy - 2, 8, 8, hc); p.rect(13, hy - 1, 1, 7, shade(hc, -0.3)); p.rect(8, hy + 5, 4, 2, hc); p.px(9, hy - 3, hc); p.px(10, hy - 3, hc);
      break;
    case 'wizard':
      p.rect(7, hy + 1, 6, 4, s.hair ?? PAL.bone1);
      p.rect(5, hy, 10, 1, hc); p.rect(7, hy - 2, 6, 2, hc); p.rect(8, hy - 4, 4, 2, hc); p.rect(9, hy - 5, 2, 1, hc); p.px(8, hy - 6, hc);
      p.rect(7, hy - 1, 6, 1, s.hatTrim ?? s.trim); p.rect(12, hy - 2, 1, 2, shade(hc, -0.3));
      break;
    case 'crown':
      p.rect(7, hy, 6, 5, s.skin); p.rect(7, hy - 2, 6, 2, PAL.gold2); p.px(7, hy - 3, PAL.gold2); p.px(12, hy - 3, PAL.gold2);
      break;
    default: // pelo
      backHair(p, s.hairStyle ?? 'short', hc, hy);
  }
  if (s.head === 'wizard' && s.hairStyle === 'long') { const hcol = s.hair ?? PAL.bone1; p.rect(7, hy + 5, 6, 3, hcol); p.rect(12, hy + 5, 1, 3, shade(hcol, -0.3)); }
  if (s.beard === 'long' && s.head !== 'skull' && s.head !== 'crown' && s.head !== 'hoodskull') { const b = s.hair ?? hc; p.px(6, hy + 5, b); p.px(13, hy + 5, shade(b, -0.3)); }
    },
    offhand: () => {
  // Escudo o tomo por detrás (en la mano izquierda)
  if (s.offhand === 'shield') {
    const sc = shade(s.shieldColor ?? PAL.earth2, -0.25);
    p.rect(al.x - 3, al.y - 5, 4, 6, sc); p.rect(al.x - 3, al.y - 5, 4, 1, s.shieldRim ?? PAL.steel1); p.rect(al.x - 2, al.y, 2, 1, sc);
    p.rect(al.x - 2, al.y - 4, 2, 1, PAL.earth0); p.rect(al.x - 2, al.y - 2, 2, 1, PAL.earth0); // correas
  } else if (s.offhand === 'tome') {
    p.rect(al.x - 3, al.y - 3, 4, 4, shade(s.tomeColor ?? PAL.magic1, -0.2)); p.rect(al.x - 3, al.y - 3, 1, 4, PAL.gold1);
  } else if (s.offhand === 'dagger') {
    p.rect(al.x - 1, al.y - 2, 1, 4, PAL.steel2);
  }
    },
  };
  if (s.sheet) drawSheetBody(p, s, s.sheet, 0, pose, 'back');
  for (const l of LAYER_ORDER.back) if (l !== 'body' || !s.sheet) layers[l]();
  if (pose === 'hurt') {
    const img = p.ctx.getImageData(0, 0, p.w, p.h);
    for (let i = 0; i < img.data.length; i += 4) {
      if (img.data[i + 3] === 0) continue;
      img.data[i] = Math.min(255, img.data[i] * 0.6 + 120); img.data[i + 1] *= 0.55; img.data[i + 2] *= 0.55;
    }
    p.ctx.putImageData(img, 0, 0);
  }
  p.outline();
  return p.c;
}


/**
 * Aspecto del héroe a partir de lo que lleva equipado.
 * Sin equipo: camisa, pantalón, pelo al aire, manos vacías y sandalias.
 * Si no se indica equipo, se usa el equipo inicial de la clase.
 */
export function heroSpec(classId: ClassId, ap: Appearance, equipment?: Equipment, outfit?: string | null): HumanoidSpec {
  const eq = equipment ?? starterEquipment(classId);
  const cloak = CLOAK_COLORS[ap.cloak % CLOAK_COLORS.length];
  const skin = SKIN_COLORS[ap.skin % SKIN_COLORS.length];
  const lk = fullLook(classId, ap);
  const hairCol = HAIR_COLORS[lk.hair % HAIR_COLORS.length].color!;
  const spec: HumanoidSpec = {
    capeFront: true, female: lk.sex === 'f', hairStyle: HAIR_STYLES[lk.style % HAIR_STYLES.length].id, beard: BEARDS[lk.beard % BEARDS.length].id,
    skin, hair: hairCol, torso: '#8a7d68', trim: '#5c5244', legs: PAL.earth1, boots: '#3a2a1e',
    cape: cloak, head: 'hair', headColor: hairCol, weapon: 'none', offhand: 'none', torsoStyle: 'shirt',
  };
  for (const slot of EQUIP_SLOTS) {
    const it = eq[slot];
    const look = it ? lookOf(it.itemId) : null;
    if (!look) continue;
    switch (look.slot) {
      case 'mainHand':
        spec.weapon = look.shape;
        spec.weaponColor = look.color;
        spec.orb = look.orb;
        break;
      case 'offHand':
        if (look.shape === 'shield') Object.assign(spec, { offhand: 'shield', shieldColor: look.color, shieldRim: look.rim, shieldEmblem: look.emblem });
        else Object.assign(spec, { offhand: 'tome', tomeColor: look.color });
        break;
      case 'helmet':
        spec.head = look.shape;
        spec.headColor = look.color;
        spec.hatTrim = look.trim;
        break;
      case 'armor':
        spec.torsoStyle = look.style;
        spec.torso = look.color;
        spec.trim = look.trim;
        if (look.style === 'robe') spec.legs = shade(look.color, -0.3);
        break;
      case 'gloves':
        spec.hands = look.color;
        break;
      case 'boots':
        spec.boots = look.color;
        break;
      case 'amulet':
        spec.amulet = look.color;
        break;
    }
  }
  // Atuendo: sustituye TODO el cuerpo (cabeza, torso, manos, piernas, pies y capa). Se quedan la piel del jugador,
  // el arma y la secundaria, que se dibujan encima en sus anclajes.
  const sk = outfit ? SKINS[outfit] : null;
  if (sk) {
    const b = sk.body;
    // El atuendo respeta cara, piel, pelo y barba; su capa sustituye a la tuya solo si trae una
    const bare = b.head === 'hair';
    Object.assign(spec, { torso: b.torso, trim: b.trim, legs: b.legs, boots: b.boots, cape: b.cape ?? spec.cape, head: b.head, headColor: bare ? spec.headColor : b.headColor, hatTrim: b.hatTrim, torsoStyle: b.torsoStyle, hands: b.hands, amulet: b.amulet, eye: b.eye });
    if (SHEETS.has(sk.id)) spec.sheet = sk.id;
  }
  return spec;
}

export const MONSTER_SPECS: Record<string, HumanoidSpec> = {
  skeleton: { skin: PAL.bone2, torso: PAL.earth1, trim: PAL.earth1, legs: PAL.bone2, boots: PAL.bone1, head: 'skull', weapon: 'sword', offhand: 'shield', shieldColor: PAL.earth1, ribs: true, eye: PAL.threat3 },
  boss: { skin: PAL.bone2, torso: PAL.magic0, trim: PAL.magic1, legs: PAL.bone2, boots: PAL.bone1, cape: PAL.threat0, head: 'crown', weapon: 'greatsword', ribs: true, eye: PAL.magic3 },
  rival: { skin: SKIN_COLORS[1], torso: PAL.earth1, trim: PAL.earth3, legs: PAL.stone1, boots: PAL.earth0, cape: PAL.moss0, head: 'hood', headColor: PAL.moss1, weapon: 'dagger', offhand: 'dagger', eye: PAL.gold3 },
  // ── Vendedores del refugio ──
  vendor_orvel: { skin: SKIN_COLORS[0], torso: PAL.earth2, trim: PAL.gold1, legs: PAL.earth1, boots: PAL.earth0, cape: PAL.earth1, head: 'hair', headColor: PAL.bone1, weapon: 'none', torsoStyle: 'tunic', amulet: PAL.gold2 },
  vendor_vesper: { skin: SKIN_COLORS[0], torso: PAL.night1, trim: PAL.bone2, legs: PAL.night1, boots: PAL.night0, cape: PAL.bone1, head: 'hood', headColor: PAL.bone2, weapon: 'staff', weaponColor: PAL.bone1, orb: PAL.ice, torsoStyle: 'robe', eye: PAL.ice },
  vendor_garra: { skin: SKIN_COLORS[1], torso: PAL.steel1, trim: PAL.threat2, legs: PAL.stone2, boots: PAL.earth0, cape: PAL.threat1, head: 'hair', headColor: PAL.threat1, weapon: 'sword', weaponColor: PAL.steel3, offhand: 'shield', shieldColor: PAL.threat1, shieldRim: PAL.steel2, torsoStyle: 'mail' },
  // Marcador de Grizk (duende; antes, el Coleccionista): piel verde y túnica morada. Sprite definitivo pendiente (lo diseña el usuario).
  vendor_collector: { skin: '#5d8f3c', torso: '#6a3aa8', trim: PAL.gold1, legs: PAL.earth1, boots: PAL.earth0, head: 'hair', headColor: '#3f6b2a', weapon: 'none', torsoStyle: 'tunic', amulet: PAL.gold2 },
  vendor_brand: { detail: VENDOR_DETAIL.vendor_brand, skin: SKIN_COLORS[2], torso: PAL.earth1, trim: PAL.fire1, legs: PAL.stone1, boots: PAL.earth0, head: 'hair', headColor: PAL.outline, weapon: 'mace', torsoStyle: 'tunic', hands: PAL.steel1 },
  // Mercaderes de la Fase 5b (marcadores provisionales hasta el arte definitivo)
  vendor_garth: { detail: VENDOR_DETAIL.vendor_garth, skin: SKIN_COLORS[2], torso: PAL.bone1, trim: PAL.earth2, legs: PAL.earth1, boots: PAL.earth0, head: 'hair', headColor: PAL.earth0, weapon: 'dagger', weaponColor: PAL.steel2, torsoStyle: 'shirt', hands: PAL.bone2 },
  vendor_nira: { detail: VENDOR_DETAIL.vendor_nira, skin: SKIN_COLORS[0], torso: PAL.earth2, trim: PAL.gold1, legs: PAL.earth1, boots: PAL.earth0, cape: PAL.moss0, head: 'hood', headColor: PAL.earth2, weapon: 'none', torsoStyle: 'tunic', amulet: PAL.gold2, eye: PAL.gold3 },
  vendor_orik: { detail: VENDOR_DETAIL.vendor_orik, skin: SKIN_COLORS[1], torso: PAL.stone2, trim: PAL.steel2, legs: PAL.stone1, boots: PAL.earth0, head: 'hair', headColor: PAL.bone1, weapon: 'mace', weaponColor: PAL.steel1, torsoStyle: 'shirt', hands: PAL.earth2 },
  vendor_valerius: { skin: SKIN_COLORS[0], torso: PAL.steel2, trim: PAL.gold1, legs: PAL.steel1, boots: PAL.stone1, cape: PAL.night1, head: 'helmet', headColor: PAL.steel2, weapon: 'none', offhand: 'shield', shieldColor: PAL.steel1, shieldRim: PAL.gold1, torsoStyle: 'mail' },
  vendor_eldrin: { detail: VENDOR_DETAIL.vendor_eldrin, skin: SKIN_COLORS[0], torso: PAL.magic0, trim: PAL.magic2, legs: PAL.night1, boots: PAL.night0, head: 'wizard', headColor: PAL.magic1, hatTrim: PAL.gold1, weapon: 'staff', weaponColor: PAL.earth2, orb: PAL.fire2, torsoStyle: 'robe' },
  // ── Mercenarios de Grizk ──
  merc_bram: { skin: SKIN_COLORS[1], torso: PAL.moss1, trim: PAL.earth1, legs: PAL.earth1, boots: PAL.earth0, head: 'hair', headColor: PAL.earth3, weapon: 'axe', weaponColor: PAL.steel2, torsoStyle: 'shirt', hands: PAL.earth2 },
  merc_lysa: { skin: SKIN_COLORS[0], torso: PAL.earth2, trim: PAL.moss2, legs: PAL.stone2, boots: PAL.earth0, cape: PAL.moss0, head: 'hood', headColor: PAL.moss1, weapon: 'dagger', weaponColor: PAL.steel3, offhand: 'dagger', torsoStyle: 'tunic', eye: PAL.gold3 },
  merc_tobias: { skin: SKIN_COLORS[0], torso: PAL.earth1, trim: PAL.fire1, legs: PAL.earth1, boots: PAL.earth0, head: 'wizard', headColor: PAL.earth2, hatTrim: PAL.fire1, weapon: 'staff', weaponColor: PAL.earth2, orb: PAL.fire2, torsoStyle: 'robe' },
  merc_ysolde: { skin: SKIN_COLORS[0], torso: '#cfd8e3', trim: PAL.ice, legs: PAL.steel1, boots: PAL.steel0, cape: PAL.night1, head: 'helmet', headColor: '#dfe5ec', weapon: 'sword', weaponColor: '#e8ecf2', offhand: 'shield', shieldColor: '#cfd8e3', shieldRim: PAL.gold2, shieldEmblem: PAL.ice, torsoStyle: 'mail' },
  merc_corvin: { skin: SKIN_COLORS[2], torso: '#2f3542', trim: PAL.bone2, legs: '#2a3240', boots: PAL.night0, cape: '#3d4a5c', head: 'hood', headColor: '#3d4a5c', weapon: 'axe', weaponColor: '#b9c7d6', torsoStyle: 'tunic', eye: PAL.ice },
  merc_mirra: { skin: SKIN_COLORS[1], torso: '#e8ecf2', trim: PAL.gold2, legs: '#e8ecf2', boots: PAL.earth0, head: 'hood', headColor: '#e8ecf2', weapon: 'mace', weaponColor: PAL.gold2, offhand: 'tome', tomeColor: PAL.gold1, torsoStyle: 'robe', amulet: PAL.gold3 },
  merc_draven: { skin: SKIN_COLORS[1], torso: '#4a1a1a', trim: PAL.fire1, legs: PAL.stone1, boots: '#2a1010', cape: '#3a0a0a', head: 'hair', headColor: PAL.outline, weapon: 'greatsword', weaponColor: '#3a2a3a', torsoStyle: 'mail', eye: PAL.fire2 },
  merc_nyx: { skin: SKIN_COLORS[0], torso: '#3a1418', trim: PAL.fire2, legs: '#2a1010', boots: PAL.night0, cape: PAL.fire0, head: 'hair', headColor: PAL.fire1, weapon: 'staff', weaponColor: PAL.earth0, orb: PAL.fire2, offhand: 'tome', tomeColor: PAL.fire0, torsoStyle: 'robe', eye: PAL.fire2 },
  merc_ulric: { skin: SKIN_COLORS[2], torso: PAL.stone2, trim: '#6b6672', legs: PAL.stone1, boots: PAL.earth0, head: 'hair', headColor: PAL.stone1, weapon: 'mace', weaponColor: '#6b6672', torsoStyle: 'shirt', hands: '#6b6672' },
  // ── Mazmorra ──
  bandit: { skin: SKIN_COLORS[0], torso: PAL.earth2, trim: PAL.earth0, legs: PAL.stone2, boots: PAL.earth0, head: 'hood', headColor: PAL.threat1, weapon: 'dagger', offhand: 'none', torsoStyle: 'tunic', eye: PAL.outline },
  archer: { skin: SKIN_COLORS[1], torso: PAL.moss1, trim: PAL.earth1, legs: PAL.earth1, boots: PAL.earth0, cape: PAL.moss0, head: 'hood', headColor: PAL.moss2, weapon: 'staff', weaponColor: PAL.earth2, orb: PAL.earth1, torsoStyle: 'tunic' },
  captain: { skin: SKIN_COLORS[0], torso: PAL.steel1, trim: PAL.threat1, legs: PAL.stone2, boots: PAL.earth0, cape: PAL.threat1, head: 'hair', headColor: PAL.earth0, weapon: 'sword', weaponColor: PAL.steel3, offhand: 'shield', shieldColor: PAL.threat1, shieldRim: PAL.gold1, torsoStyle: 'mail' },
  // ── Cripta ──
  wraith: { skin: '#b9c7d6', torso: '#5c6b80', trim: '#8fa8c8', legs: '#3d4a5c', boots: '#2a3240', cape: '#3d4a5c', head: 'hoodskull', headColor: '#6f7f96', weapon: 'none', torsoStyle: 'robe', eye: PAL.ice },
  ghoul: { skin: '#7d8f6a', torso: PAL.stone2, trim: PAL.stone1, legs: '#7d8f6a', boots: PAL.stone1, head: 'skull', weapon: 'none', ribs: true, eye: PAL.threat3, hands: '#5a6b48' },
  tomb_guardian: { skin: PAL.bone1, torso: PAL.steel0, trim: PAL.gold0, legs: PAL.steel0, boots: PAL.stone1, head: 'helmet', headColor: PAL.steel1, weapon: 'axe', weaponColor: PAL.steel2, offhand: 'shield', shieldColor: PAL.stone3, shieldRim: PAL.steel2, shieldEmblem: PAL.bone2, torsoStyle: 'mail', eye: PAL.ice },
  necro_priest: { skin: PAL.bone2, torso: PAL.night1, trim: PAL.magic2, legs: PAL.night0, boots: PAL.night0, head: 'hoodskull', headColor: PAL.night0, weapon: 'staff', weaponColor: PAL.bone1, orb: PAL.moss2, torsoStyle: 'robe', eye: '#7cff9a' },
  bone_archer: { skin: PAL.bone1, torso: PAL.earth0, trim: PAL.earth1, legs: PAL.bone1, boots: PAL.bone0, head: 'skull', weapon: 'staff', weaponColor: PAL.bone0, orb: PAL.bone1, ribs: true, eye: PAL.ice },
  tomb_knight: { skin: PAL.bone2, torso: PAL.steel1, trim: PAL.ice, legs: PAL.bone2, boots: PAL.steel0, cape: PAL.night1, head: 'helmet', headColor: PAL.steel2, weapon: 'greatsword', ribs: true, eye: PAL.ice },
  veiled_queen: { skin: '#cfd8e3', torso: '#e8ecf2', trim: PAL.ice, legs: '#cfd8e3', boots: '#9fb0c4', cape: '#6f7f96', head: 'crown', weapon: 'staff', weaponColor: '#9fb0c4', orb: PAL.ice, torsoStyle: 'robe', eye: PAL.ice },
  // ── Infierno ──
  imp: { skin: PAL.threat2, torso: PAL.threat1, trim: PAL.fire1, legs: PAL.threat1, boots: PAL.threat0, head: 'skull', weapon: 'dagger', weaponColor: PAL.fire2, eye: PAL.fire3, hands: PAL.threat0 },
  temptress: { skin: '#c9786a', torso: PAL.threat0, trim: PAL.gold2, legs: '#c9786a', boots: PAL.threat0, cape: PAL.threat1, head: 'hair', headColor: '#1a0e14', weapon: 'dagger', weaponColor: PAL.threat2, torsoStyle: 'robe', eye: PAL.fire2 },
  hell_knight: { skin: PAL.threat1, torso: '#2a1414', trim: PAL.fire1, legs: '#2a1414', boots: PAL.outline, cape: PAL.threat0, head: 'helmet', headColor: '#3a1a1a', weapon: 'sword', weaponColor: PAL.fire1, offhand: 'shield', shieldColor: '#3a1a1a', shieldRim: PAL.fire1, shieldEmblem: PAL.fire2, torsoStyle: 'mail', eye: PAL.fire2 },
  sulfur_caller: { skin: '#d9c06a', torso: '#4a3a10', trim: '#e8d24a', legs: '#2a2008', boots: '#1a1404', head: 'hood', headColor: '#6b5a14', weapon: 'staff', weaponColor: PAL.earth0, orb: '#e8d24a', torsoStyle: 'robe', eye: '#ffef6a' },
  chain_warden: { skin: PAL.stone3, torso: PAL.steel0, trim: PAL.fire1, legs: PAL.stone2, boots: PAL.outline, head: 'helmet', headColor: PAL.stone2, weapon: 'mace', offhand: 'shield', shieldColor: PAL.stone2, shieldRim: PAL.steel1, torsoStyle: 'mail', eye: PAL.fire2 },
  // ── Mercenarios errantes ──
  wand_brann: { skin: SKIN_COLORS[1], torso: PAL.earth1, trim: PAL.gold1, legs: PAL.stone2, boots: PAL.earth0, cape: PAL.earth2, head: 'hair', headColor: PAL.earth3, weapon: 'staff', weaponColor: PAL.earth2, orb: PAL.steel2, torsoStyle: 'tunic', eye: PAL.outline },
  wand_sela: { skin: SKIN_COLORS[0], torso: PAL.night1, trim: PAL.threat2, legs: PAL.night0, boots: PAL.outline, cape: PAL.night0, head: 'hood', headColor: PAL.night1, weapon: 'dagger', weaponColor: PAL.steel3, offhand: 'dagger', torsoStyle: 'tunic', eye: PAL.outline },
  wand_odo: { skin: SKIN_COLORS[0], torso: '#d8d0b8', trim: PAL.gold1, legs: '#d8d0b8', boots: PAL.earth0, head: 'hood', headColor: '#c8c0a8', weapon: 'staff', weaponColor: PAL.earth2, orb: PAL.gold3, torsoStyle: 'robe', eye: PAL.outline },
  wand_varga: { skin: SKIN_COLORS[2], torso: PAL.earth1, trim: PAL.steel1, legs: PAL.stone2, boots: PAL.earth0, head: 'hair', headColor: PAL.threat1, weapon: 'mace', weaponColor: PAL.steel1, torsoStyle: 'shirt', hands: PAL.earth1, eye: PAL.outline },
  wand_malek: { skin: SKIN_COLORS[1], torso: '#2a2228', trim: PAL.fire1, legs: '#2a2228', boots: PAL.outline, cape: PAL.threat0, head: 'hair', headColor: PAL.stone3, weapon: 'sword', weaponColor: '#3a2a3a', offhand: 'shield', shieldColor: '#2a2228', shieldRim: PAL.fire1, torsoStyle: 'mail', hands: PAL.steel0, eye: PAL.fire3 },
  wand_iskra: { skin: SKIN_COLORS[0], torso: PAL.fire0, trim: PAL.fire2, legs: '#3a1410', boots: PAL.outline, cape: PAL.fire1, head: 'hair', headColor: PAL.fire2, weapon: 'staff', weaponColor: PAL.earth0, orb: PAL.fire3, torsoStyle: 'robe', eye: PAL.outline },
  wand_osric: { skin: SKIN_COLORS[0], torso: PAL.earth2, trim: PAL.earth0, legs: PAL.stone1, boots: PAL.earth0, head: 'hair', headColor: PAL.earth0, weapon: 'dagger', weaponColor: PAL.steel2, torsoStyle: 'shirt', eye: PAL.outline },
  // ── Subzonas (criaturas nuevas; marcadores hasta el arte definitivo) ──
  mordrek: { skin: SKIN_COLORS[1], torso: PAL.steel0, trim: PAL.threat1, legs: PAL.stone2, boots: PAL.earth0, cape: PAL.threat0, head: 'hair', headColor: PAL.outline, weapon: 'sword', weaponColor: PAL.steel2, offhand: 'shield', shieldColor: PAL.threat0, shieldRim: PAL.steel1, torsoStyle: 'mail', eye: PAL.threat3 },
  hollow_armor: { skin: PAL.outline, torso: PAL.steel1, trim: PAL.steel2, legs: PAL.steel0, boots: PAL.steel0, head: 'helmet', headColor: PAL.steel1, weapon: 'sword', weaponColor: PAL.steel2, offhand: 'shield', shieldColor: PAL.steel0, shieldRim: PAL.steel2, torsoStyle: 'mail', eye: PAL.ice, hands: PAL.steel1 },
  hanged_servant: { skin: '#8a9478', torso: PAL.bone1, trim: PAL.stone2, legs: PAL.stone2, boots: PAL.stone1, head: 'hair', headColor: PAL.stone1, weapon: 'none', torsoStyle: 'shirt', eye: PAL.threat3, hands: '#6b745c' },
  fallen_guard_knight: { skin: PAL.bone1, torso: PAL.steel1, trim: PAL.gold1, legs: PAL.steel0, boots: PAL.steel0, cape: PAL.threat0, head: 'helmet', headColor: PAL.steel2, weapon: 'greatsword', weaponColor: PAL.steel3, torsoStyle: 'mail', ribs: true, eye: PAL.ice },
  burned_seneschal: { skin: PAL.fire0, torso: PAL.outline, trim: PAL.fire1, legs: PAL.stone1, boots: PAL.outline, cape: PAL.fire0, head: 'crown', weapon: 'mace', weaponColor: PAL.fire2, torsoStyle: 'robe', eye: PAL.fire3, hands: PAL.fire0 },
  torturer: { skin: SKIN_COLORS[0], torso: PAL.earth0, trim: PAL.earth1, legs: PAL.stone1, boots: PAL.earth0, head: 'hood', headColor: PAL.outline, weapon: 'mace', weaponColor: PAL.steel1, torsoStyle: 'shirt', eye: PAL.threat3, hands: PAL.earth1 },
  mad_prisoner: { skin: SKIN_COLORS[0], torso: PAL.bone0, trim: PAL.earth1, legs: PAL.bone0, boots: SKIN_COLORS[0], head: 'hair', headColor: PAL.bone1, weapon: 'none', torsoStyle: 'shirt', eye: PAL.threat3 },
  executioner: { skin: SKIN_COLORS[1], torso: PAL.outline, trim: PAL.threat1, legs: PAL.stone1, boots: PAL.outline, head: 'hood', headColor: PAL.outline, weapon: 'axe', weaponColor: PAL.steel2, torsoStyle: 'shirt', eye: PAL.threat3, hands: PAL.earth0 },
  bone_colossus: { skin: PAL.bone2, torso: PAL.bone1, trim: PAL.bone0, legs: PAL.bone2, boots: PAL.bone1, head: 'skull', weapon: 'mace', weaponColor: PAL.bone2, ribs: true, eye: PAL.magic3, hands: PAL.bone1 },
  ossuary_monk: { skin: PAL.bone2, torso: PAL.earth1, trim: PAL.bone1, legs: PAL.earth0, boots: PAL.earth0, head: 'hoodskull', headColor: PAL.earth1, weapon: 'staff', weaponColor: PAL.bone1, orb: PAL.magic2, torsoStyle: 'robe', eye: PAL.magic3 },
  bone_abbot: { skin: PAL.bone3, torso: PAL.bone1, trim: PAL.gold1, legs: PAL.bone1, boots: PAL.bone0, cape: PAL.earth1, head: 'crown', weapon: 'staff', weaponColor: PAL.bone2, orb: PAL.magic2, torsoStyle: 'robe', ribs: true, eye: PAL.magic3 },
  drowned: { skin: '#6f8f88', torso: '#2f4a4a', trim: '#4a6b66', legs: '#2f4a4a', boots: '#1f3434', head: 'hair', headColor: '#1a2a2a', weapon: 'none', torsoStyle: 'shirt', eye: PAL.ice, hands: '#5a7a74' },
  mourner: { skin: '#cfd8e3', torso: PAL.outline, trim: PAL.stone2, legs: PAL.outline, boots: PAL.outline, head: 'hood', headColor: PAL.stone0, weapon: 'none', torsoStyle: 'robe', eye: PAL.ice },
  water_lady: { skin: '#a8d0d8', torso: '#1f4a5a', trim: PAL.ice, legs: '#1f4a5a', boots: '#13303a', cape: '#2a6070', head: 'hair', headColor: '#3a8a9a', weapon: 'staff', weaponColor: '#5aa0b0', orb: PAL.ice, torsoStyle: 'robe', eye: PAL.ice },
  black_ferryman: { skin: PAL.bone2, torso: '#13303a', trim: PAL.ice, legs: '#0e2028', boots: PAL.outline, cape: '#0e2028', head: 'hoodskull', headColor: '#13303a', weapon: 'greatsword', weaponColor: PAL.bone1, torsoStyle: 'robe', eye: PAL.ice },
  embalmed_noble: { skin: PAL.bone2, torso: PAL.bone2, trim: PAL.gold2, legs: PAL.bone1, boots: PAL.gold0, cape: PAL.magic0, head: 'crown', weapon: 'sword', weaponColor: PAL.gold2, torsoStyle: 'tunic', eye: PAL.gold3, hands: PAL.bone1 },
  marble_gargoyle: { skin: '#d8d4cc', torso: '#bfbab0', trim: '#e8e4dc', legs: '#a8a398', boots: '#8a857a', head: 'helmet', headColor: '#d8d4cc', weapon: 'none', torsoStyle: 'mail', eye: PAL.gold2, hands: '#bfbab0' },
  spectral_duelist: { skin: '#b9c7d6', torso: '#3d4a5c', trim: '#8fa8c8', legs: '#2a3240', boots: '#1f2630', cape: '#5c6b80', head: 'hair', headColor: '#6f7f96', weapon: 'sword', weaponColor: '#dfe8f2', offhand: 'dagger', torsoStyle: 'tunic', eye: PAL.ice },
  flame_cultist: { skin: SKIN_COLORS[0], torso: PAL.threat1, trim: PAL.fire1, legs: PAL.threat0, boots: PAL.outline, head: 'hood', headColor: PAL.threat0, weapon: 'dagger', weaponColor: PAL.fire2, torsoStyle: 'robe', eye: PAL.fire3 },
  bleeding_ghoul: { skin: '#8f4a44', torso: PAL.threat0, trim: PAL.threat1, legs: '#8f4a44', boots: PAL.threat0, head: 'skull', weapon: 'none', ribs: true, eye: PAL.fire3, hands: '#6b3430' },
  flayed_penitent: { skin: '#b0544a', torso: '#b0544a', trim: PAL.threat0, legs: PAL.earth0, boots: PAL.outline, head: 'hood', headColor: PAL.earth0, weapon: 'dagger', weaponColor: PAL.steel1, torsoStyle: 'shirt', eye: PAL.threat3 },
  umbral_priest: { skin: PAL.bone2, torso: PAL.threat0, trim: PAL.gold2, legs: PAL.threat0, boots: PAL.outline, cape: PAL.threat1, head: 'hoodskull', headColor: PAL.threat0, weapon: 'staff', weaponColor: PAL.gold1, orb: PAL.threat3, torsoStyle: 'robe', eye: PAL.fire3 },
  vharok: { skin: PAL.threat1, torso: PAL.outline, trim: PAL.threat2, legs: PAL.outline, boots: PAL.outline, cape: PAL.threat0, head: 'helmet', headColor: PAL.threat0, weapon: 'greatsword', weaponColor: PAL.threat3, torsoStyle: 'mail', eye: PAL.fire3, hands: PAL.outline },
  magma_elemental: { skin: PAL.fire1, torso: '#3a1a10', trim: PAL.fire2, legs: '#3a1a10', boots: PAL.fire0, head: 'skull', weapon: 'none', torsoStyle: 'mail', eye: PAL.fire3, hands: PAL.fire1 },
  obsidian_gargoyle: { skin: '#2a2230', torso: '#1a1420', trim: PAL.magic1, legs: '#1a1420', boots: PAL.outline, head: 'helmet', headColor: '#2a2230', weapon: 'none', torsoStyle: 'mail', eye: PAL.fire2, hands: '#2a2230' },
  hound_master: { skin: SKIN_COLORS[2], torso: '#3a1a10', trim: PAL.fire1, legs: PAL.stone1, boots: PAL.outline, cape: PAL.threat0, head: 'hair', headColor: PAL.outline, weapon: 'mace', weaponColor: PAL.steel1, torsoStyle: 'mail', eye: PAL.fire3, hands: PAL.earth0 },
  ignaroth: { skin: PAL.fire0, torso: '#2a1408', trim: PAL.fire2, legs: '#2a1408', boots: PAL.outline, cape: PAL.fire0, head: 'hair', headColor: PAL.fire1, weapon: 'mace', weaponColor: PAL.steel1, torsoStyle: 'mail', eye: PAL.fire3, hands: PAL.steel0 },
  flayer: { skin: '#c9786a', torso: PAL.threat0, trim: PAL.bone1, legs: PAL.earth0, boots: PAL.outline, head: 'hair', headColor: PAL.outline, weapon: 'axe', weaponColor: PAL.bone2, torsoStyle: 'shirt', eye: PAL.fire3, hands: PAL.threat1 },
  burning_soul: { skin: PAL.fire2, torso: PAL.fire1, trim: PAL.fire3, legs: PAL.fire0, boots: PAL.fire0, cape: PAL.fire0, head: 'hoodskull', headColor: PAL.fire1, weapon: 'none', torsoStyle: 'robe', eye: PAL.fire3 },
  pit_lord: { skin: PAL.threat1, torso: PAL.outline, trim: PAL.fire1, legs: '#2a1414', boots: PAL.outline, head: 'crown', weapon: 'axe', weaponColor: PAL.fire1, torsoStyle: 'mail', eye: PAL.fire3, hands: PAL.threat0 },
  chained_herald: { skin: PAL.stone3, torso: PAL.stone1, trim: PAL.steel1, legs: PAL.stone1, boots: PAL.outline, head: 'hood', headColor: PAL.stone1, weapon: 'mace', weaponColor: PAL.steel1, torsoStyle: 'shirt', eye: PAL.fire2, hands: PAL.steel0 },
  soul_devourer: { skin: PAL.magic2, torso: PAL.magic0, trim: PAL.magic2, legs: PAL.magic0, boots: PAL.outline, cape: PAL.magic1, head: 'hoodskull', headColor: PAL.magic0, weapon: 'none', torsoStyle: 'robe', eye: PAL.magic3 },
  belzar_herald: { skin: PAL.threat1, torso: '#1a0a0a', trim: PAL.gold1, legs: '#2a1010', boots: PAL.outline, cape: PAL.gold0, head: 'helmet', headColor: '#2a1010', weapon: 'sword', weaponColor: PAL.fire2, offhand: 'shield', shieldColor: '#2a1010', shieldRim: PAL.gold1, torsoStyle: 'mail', eye: PAL.fire3, hands: PAL.outline },
  belzar: { skin: PAL.threat1, torso: '#1a0a0a', trim: PAL.gold2, legs: '#2a1010', boots: PAL.outline, cape: PAL.threat0, head: 'crown', weapon: 'greatsword', torsoStyle: 'mail', eye: PAL.fire3, hands: PAL.outline },
};

/** Criaturas de cuatro patas (rata, can del abismo): 4 fotogramas de trote. */
export const BEAST_SPECS: Record<string, { body: string; belly: string; eye: string; big: boolean }> = {
  rat: { body: '#5a4a44', belly: '#8a7a6c', eye: PAL.threat3, big: false },
  hound: { body: '#3a1414', belly: PAL.fire1, eye: PAL.fire3, big: true },
  starving_wolf: { body: '#5c5a5e', belly: '#8a8690', eye: PAL.gold3, big: false },
  pit_worm: { body: '#b8a08a', belly: '#d8c4ae', eye: PAL.threat3, big: false },
  crypt_leech: { body: '#6a2434', belly: '#8a3a4a', eye: PAL.ice, big: false },
  abyss_spawn: { body: PAL.magic0, belly: PAL.magic2, eye: PAL.fire3, big: true },
  sulfur_beast: { body: '#6b5a14', belly: '#e8d24a', eye: PAL.fire3, big: true },
};

/** Criaturas voladoras (murciélago, cuervo): mismo dibujo con otra paleta. */
export const FLYER_SPECS: Record<string, { body: string; wing: string; wingLight: string; eye: string; beak?: string }> = {
  bat: { body: '#3b2a3a', wing: '#2a1d2c', wingLight: '#4e3a50', eye: PAL.threat3 },
  carrion_crow: { body: '#3a3741', wing: '#2a2830', wingLight: '#625d69', eye: PAL.gold3, beak: PAL.bone1 },
};
export function drawBeast(kind: string, frame: number, hurt = false): Canvas {
  if (UNIQUE_BEASTS.has(kind)) return drawUniqueBeast(kind, frame, hurt ? 'hurt' : 'walk', hurt);
  const b = BEAST_SPECS[kind] ?? BEAST_SPECS.rat;
  const p = new Pix(24, 18);
  const body = hurt ? PAL.threat2 : b.body, belly = hurt ? PAL.threat3 : b.belly;
  const h = b.big ? 7 : 5, w = b.big ? 14 : 11, x0 = 5, y0 = 17 - 3 - h;
  const step = frame % 2 === 0 ? 0 : 1;
  // patas
  for (const [lx, ph] of [[x0 + 1, step], [x0 + 3, 1 - step], [x0 + w - 4, 1 - step], [x0 + w - 2, step]] as const) p.rect(lx, 17 - 3 + ph, 1, 3 - ph, shade(body, -0.25));
  // cuerpo y vientre
  p.rect(x0, y0, w, h, body);
  p.rect(x0 + 1, y0 + h - 1, w - 2, 1, belly);
  p.rect(x0, y0, w, 1, shade(body, 0.2));
  // cabeza
  const hx = x0 + w - 1, hy = y0 - (b.big ? 3 : 1);
  p.rect(hx, hy, b.big ? 5 : 4, b.big ? 5 : 4, body);
  p.rect(hx + (b.big ? 4 : 3), hy + 2, 2, 2, shade(body, 0.1));
  p.px(hx + (b.big ? 3 : 2), hy + 1, b.eye);
  p.px(hx + 1, hy - 1, shade(body, -0.2));
  if (b.big) { p.px(hx + 3, hy - 1, shade(body, -0.2)); p.px(hx + 5, hy + 4, PAL.bone3); }
  // cola
  p.rect(x0 - 3, y0 + 1 + step, 3, 1, b.big ? belly : '#c49a8a');
  p.outline();
  return p.c;
}

/** 20/12 (sprites únicos, fase 1): pinta un dibujo de texto («.» transparente) con su leyenda. */
function paintMap(p: Pix, rows: string[], legend: Record<string, string>, ox = 0, oy = 0) {
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = legend[r[x]]; if (c) p.px(ox + x, oy + y, c); } });
}
export type BeastPose = 'walk' | 'windup' | 'attack' | 'hurt' | 'dying' | 'dead';
/** Bestias con dibujo propio (fase 1). El resto sigue con la plantilla de cuadrúpedo. */
export const UNIQUE_BEASTS = new Set(['starving_wolf', 'rat', 'pit_worm', 'crypt_leech', 'sulfur_beast', 'bat', 'carrion_crow', 'hound', 'abyss_spawn', 'marble_gargoyle', 'obsidian_gargoyle', 'magma_elemental', 'wraith', 'burning_soul', 'soul_devourer']);
/** Alto del lienzo de una criatura con dibujo propio (para escalarla en combate); null si usa plantilla. */
const UH = new Map<string, number>();
export function uniqueHeight(sprite: string): number | null {
  if (!UNIQUE_BEASTS.has(sprite)) return null;
  if (!UH.has(sprite)) UH.set(sprite, drawUniqueBeast(sprite, 0).height); // alto del lienzo con margen: así cada píxel sale al mismo tamaño que en los humanoides de plantilla
  return UH.get(sprite)!;
}

function legendFor(b: { body: string; belly: string; eye: string }, hurt: boolean, extra: Record<string, string> = {}) {
  const body = hurt ? PAL.threat2 : b.body, belly = hurt ? PAL.threat3 : b.belly;
  return { B: body, L: belly, D: shade(body, -0.3), H: shade(body, 0.18), E: b.eye, N: PAL.outline, W: PAL.bone3, ...extra };
}

/** Lobo famélico: alto y flaco, hocico largo, orejas de punta, costillas y cola peluda. Trote de 4 fotogramas. */
function drawWolf(frame: number, pose: BeastPose, hurt: boolean): Canvas {
  const p = new Pix(26, 20);
  const L = legendFor(BEAST_SPECS.starving_wolf, hurt, { T: shade(hurt ? PAL.threat2 : BEAST_SPECS.starving_wolf.body, 0.1), M: PAL.threat1 });
  if (pose === 'dead') {
    paintMap(p, [
      '..........................',
      '..TTT.....................',
      '.TTTTBBBBBBBBBBBBBBBB.....',
      '..TTBBBBBBBBBBBBBBBBBBB...',
      '....BDBDBDBDBBBBBBBBDBBBN.',
      '....LLLLLLLLLLLLBBBBBBBBB.',
      '.....BB..BB..BB..BB.......',
    ], L, 0, 12);
    p.outline(); return p.c;
  }
  const head = pose === 'attack'
    ? ['..........D.D.......', '..........BDB.......', '.........BBBBB......', '........BBBEBBBBBN..', '........BBBBBWMMM...', '.........BBBWBBBN...']
    : ['...........D.D......', '...........BDB......', '..........BBBBB.....', '.........BBBEBBBBN..', '.........BBBBBLLL...', '..........BBBB......'];
  const up = frame === 1 || frame === 3 ? -1 : 0;
  const ax = pose === 'attack' ? 2 : 0;
  paintMap(p, head, L, 6 + ax, 1 + up);
  paintMap(p, [
    '.TT................',
    'TTTT...........BB..',
    '.TTTBBBBBBBBBBBBB..',
    '..TTBBBBBBBBBBBBB..',
    '....BHBDBDBDBBBBB..',
    '....LLBLLLLLLLBBB..',
  ], L, 1 + ax, 5 + up);
  const legsA = ['....BB.........BB..', '....B.B........B.B.', '....B..B.......B..B', '...B...B......B...B', '...B...B......B...B', '..DD...DD....DD...DD'];
  const legsB = ['....BB.........BB..', '....BB.........BB..', '.....B.........B...', '.....BB.......BB...', '.....B.B.....B.B...', '....DD.DD...DD.DD..'];
  const legs = pose === 'attack' ? legsA : frame % 2 === 0 ? legsA : legsB;
  paintMap(p, frame === 2 ? legs.map((r) => r) : legs, L, 1 + ax, 11 + up);
  p.outline();
  return p.c;
}

/** Rata de osario: baja, ancha y encorvada, orejas redondas, cola larga y pelada, con un hueso en la boca. */
function drawRat(frame: number, pose: BeastPose, hurt: boolean): Canvas {
  const p = new Pix(26, 20);
  const L = legendFor(BEAST_SPECS.rat, hurt, { R: '#b86a6a', P: '#d9a3a0', T: '#c49a8a' });
  if (pose === 'dead') {
    paintMap(p, ['..........RR..........', '.....BBBBBBBBBBB......', '....BBBBBBBBBBBBBN....', 'TT..LLLLLLLLLLLBB.....', '..TTTT.D.D..D.D.......'], L, 2, 14);
    p.outline(); return p.c;
  }
  const w = frame % 2;
  const tail = w ? ['...........', 'TT.........', '..TT.......', '....TTTT...'] : ['...........', '...........', 'TTT........', '...TTTTT...'];
  paintMap(p, tail, L, 0, 13);
  const ax = pose === 'attack' ? 2 : 0;
  paintMap(p, [
    '..........RR........',
    '......BBBBRPB.......',
    '....BBBBBBBBBB......',
    '...BBBBBBBBBBEB.....',
    '..BBBBBBBBBBBBBBPN..',
    '..BBBBBBBBBBBBBBB...',
    '..BBBBBBBBBBBBLLWWW.',
    '..BLLLLLLLLLLLL.....',
  ], L, 6 + ax, 9 + (pose === 'attack' ? -1 : 0));
  paintMap(p, w ? ['..BB.B......BB.B..', '...D..D.....D..D..'] : ['..B.BB......B.BB..', '..D..D......D..D..'], L, 6 + ax, 17);
  p.outline();
  return p.c;
}

/** Gusano de pozo: sin patas, anillos, sale de un agujero con la boca redonda de dientes. Ondula. */
function drawWorm(frame: number, pose: BeastPose, hurt: boolean): Canvas {
  const p = new Pix(24, 24);
  const b = BEAST_SPECS.pit_worm;
  const body = hurt ? PAL.threat2 : b.body, ring = shade(body, -0.22), hi = shade(body, 0.15);
  // agujero
  for (let x = 3; x < 21; x++) { const d = Math.abs(x - 11.5) / 9; const h = Math.round(3 * Math.sqrt(Math.max(0, 1 - d * d))); for (let y = 0; y < h; y++) p.px(x, 21 - y + 1, y === h - 1 ? PAL.earth0 : '#0b0a0c'); }
  if (pose === 'dead') {
    for (let x = 4; x < 20; x++) for (let y = 17; y < 20; y++) p.px(x, y, (x % 3 === 0) ? ring : body);
    p.px(19, 18, PAL.threat1); p.outline(); return p.c;
  }
  const top = pose === 'attack' ? 1 : 4 + (frame % 2);
  const ph = frame * (Math.PI / 2);
  let cx = 12;
  for (let y = 20; y >= top + 5; y--) {
    const k = (20 - y) / 14;
    cx = 12 + Math.round(2 * Math.sin(y * 0.45 + ph) * k);
    const w = 7 - Math.round(k * 1.5);
    const col = (y % 3 === 0) ? ring : body;
    for (let x = 0; x < w; x++) p.px(cx - Math.floor(w / 2) + x, y, x === 1 ? hi : col);
  }
  // cabeza: boca redonda de cara, con dientes
  const r = pose === 'attack' ? 5 : 4;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.hypot(x, y);
    if (d > r + 0.3) continue;
    p.px(cx + x, top + r + y, d > r - 1 ? body : d > r - 2.2 ? (((x + y) & 1) ? PAL.bone3 : PAL.bone1) : d > 1 ? PAL.threat0 : '#1a0606');
  }
  p.outline();
  return p.c;
}

/** Sanguijuela de cripta: babosa plana y anillada con ventosa delante. Avanza encogiéndose y estirándose. */
function drawLeech(frame: number, pose: BeastPose, hurt: boolean): Canvas {
  const p = new Pix(24, 14);
  const b = BEAST_SPECS.crypt_leech;
  const body = hurt ? PAL.threat2 : b.body, belly = hurt ? PAL.threat3 : b.belly, ring = shade(body, -0.25), back = hurt ? PAL.threat3 : '#b0566a'; // lomo claro
  const arch = pose === 'dead' ? 0 : pose === 'attack' ? 3 : [0, 2, 3, 2][frame % 4];
  const len = 18 - arch;
  const x0 = Math.round((24 - len) / 2);
  for (let i = 0; i < len; i++) {
    const t = i / (len - 1);
    const lift = Math.round(arch * Math.sin(Math.PI * t));
    const h = 4 + (t > 0.15 && t < 0.9 ? 1 : 0) + (t > 0.35 && t < 0.7 ? 1 : 0); // 20/12: más alta para que se vea en la penumbra
    const base = 12 - lift;
    for (let y = 0; y < h; y++) p.px(x0 + i, base - y, y === 0 ? belly : y === h - 1 ? back : (i % 3 === 0 ? ring : body));
  }
  // ventosa delante y ojitos
  const fx = x0 + len - 1, fy = 12 - 3;
  p.rect(fx, fy - 1, 2, 3, ring); p.px(fx + 1, fy, '#1a0606'); p.px(fx - 2, fy - 2, b.eye);
  if (pose === 'dead') { p.px(fx - 2, fy - 2, ring); }
  p.outline();
  return p.c;
}

// ── Fase 2 (20/12): resto de criaturas no humanoides (v2: volumen, formas orgánicas y más detalle) ──
/** Elipse rellena (para cuerpos redondeados). */
function ell(p: Pix, cx: number, cy: number, rx: number, ry: number, col: string) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) p.px(x, y, col);
  }
}
/** Línea de 1 px (grietas, tentáculos, huesos de ala). */
function line(p: Pix, x0: number, y0: number, x1: number, y1: number, col: string) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) p.px(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), col);
}
export const UNIQUE_CREATURES = new Set(['sulfur_beast', 'bat', 'carrion_crow', 'hound', 'abyss_spawn', 'marble_gargoyle', 'obsidian_gargoyle', 'magma_elemental', 'wraith', 'burning_soul', 'soul_devourer']);
const hurtCol = (hurt: boolean, c: string, alt = PAL.threat2) => (hurt ? alt : c);
const finish = (p: Pix) => { p.tidy(); p.volume(); p.outline(); return p.c; };

/** Murciélago: alas de membrana festoneadas con dedos y garra, orejas de punta y colmillos. */
function drawBatNew(frame: number, pose: BeastPose, hurt: boolean): Canvas {
  const p = new Pix(28, 20);
  const body = hurtCol(hurt, '#4a3346'), wing = hurtCol(hurt, '#2e1f30', PAL.threat1), bone = '#6e5670', mem = '#3a2a3c';
  if (pose === 'dead') { ell(p, 14, 17, 4, 2, body); line(p, 4, 17, 9, 16, wing); line(p, 19, 16, 24, 17, wing); p.px(15, 16, PAL.bone3); return finish(p); }
  const ph = pose === 'attack' ? 0 : pose === 'windup' ? 2 : [0, 1, 2, 1][frame % 4]; // en picado, alas recogidas arriba
  const tipY = [2, 8, 14][ph], cy = 9 + (ph === 2 ? 1 : ph === 0 ? -1 : 0);
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = 14 + dir * (3 + i), t = i / 7;
      const top = Math.round(cy - 2 + (tipY - cy + 2) * t);
      const scal = [0, 1, 2, 1][i % 4];                       // borde de salida festoneado
      const bot = Math.round(cy + 3 - t * 2.5) + scal - (ph === 0 ? 0 : 1);
      for (let y = Math.min(top, bot); y <= Math.max(top, bot); y++) p.px(x, y, (i % 4 === 3) ? bone : y > top + 1 ? mem : wing);
    }
    line(p, 14 + dir * 3, cy - 1, 14 + dir * 10, tipY, bone);   // brazo
    p.px(14 + dir * 7, Math.round(cy - 1 + (tipY - cy + 1) * 0.4) - 1, PAL.bone2); // garra del codo
  }
  ell(p, 14, cy + 1, 3, 3.6, body);
  p.px(12, cy - 3, body); p.px(12, cy - 4, body); p.px(11, cy - 5, body); p.px(16, cy - 3, body); p.px(16, cy - 4, body); p.px(17, cy - 5, body); // orejas de punta
  p.px(13, cy, PAL.threat3); p.px(15, cy, PAL.threat3);
  p.px(13, cy + 3, PAL.bone3); p.px(15, cy + 3, PAL.bone3);    // colmillos
  return finish(p);
}

/** Cuervo carroñero: de perfil, pico ganchudo de dos tonos, plumas en capas, cola deshilachada y garras. */
function drawCrow(frame: number, pose: BeastPose, hurt: boolean): Canvas {
  const p = new Pix(28, 20);
  const body = hurtCol(hurt, '#2e2c35'), wing = hurtCol(hurt, '#1d1b24', PAL.threat1), hi = '#5b5866', sheen = '#4b4e6a';
  if (pose === 'dead') { ell(p, 13, 16, 6, 2, body); line(p, 19, 15, 22, 16, PAL.bone1); line(p, 3, 15, 7, 14, wing); p.px(10, 13, PAL.bone1); p.px(11, 12, PAL.bone1); return finish(p); }
  const ph = pose === 'attack' ? 0 : pose === 'windup' ? 2 : [0, 1, 2, 1][frame % 4], ax = pose === 'attack' ? 2 : 0;
  const peck = pose === 'attack', hb = peck ? 3 : pose === 'windup' ? -2 : [0, 1, 0, -1][frame % 4], hx = peck ? 3 : pose === 'windup' ? -1 : 0; // cabeza que cabecea y picotea
  // cola de plumas irregulares
  for (const [x, y, l] of [[2, 8, 5], [1, 10, 6], [2, 12, 5], [4, 13, 3]] as const) line(p, x + ax, y, x + l + ax, y, y % 4 === 0 ? hi : wing);
  ell(p, 13 + ax, 10, 6.5, 3.2, body);
  for (let x = 9; x < 18; x += 2) p.px(x + ax, 9 + (x % 3 ? 0 : 1), sheen);                // brillo del plumaje
  const X = 19 + ax + hx, Y = 7 + hb;
  line(p, 17 + ax, 9, X, Y + 1, body);                                                    // cuello
  ell(p, X, Y, 2.8, 2.5, body); p.px(X - 2, Y - 2, body); p.px(X - 1, Y - 3, body);       // cabeza con cresta
  line(p, X + 2, Y - 1, X + 6, Y + (peck ? 1 : 0), '#8a8070'); line(p, X + 2, Y + (peck ? 2 : 0), X + 5, Y + (peck ? 3 : 1), PAL.bone1); p.px(X + 6, Y + (peck ? 2 : 1), '#8a8070'); // pico (abierto al picar)
  p.px(X, Y - 1, PAL.gold3); p.px(X + 1, Y - 1, '#fff0a0');
  // ala en capas
  const W = [[[9, 2], [10, 3], [11, 4], [12, 5], [13, 6], [14, 7]], [[6, 8], [7, 8], [8, 9], [9, 8], [10, 9], [11, 8], [12, 9]], [[8, 15], [9, 14], [10, 13], [11, 12], [12, 11], [13, 10]]][ph];
  W.forEach(([x, y], i) => { p.rect(x + ax, y, 2, 2, wing); if (i % 2) p.px(x + ax, y, hi); });
  // patas con garras
  if (pose !== 'attack') { for (const lx of [11, 15]) { line(p, lx, 13, lx, 15, PAL.bone1); p.px(lx - 1, 16, PAL.bone1); p.px(lx + 1, 16, PAL.bone1); } }
  else { line(p, 13, 13, 17, 15, PAL.bone1); p.px(18, 16, PAL.bone1); p.px(16, 16, PAL.bone1); }
  return finish(p);
}

/** Can del abismo: postura de ataque (cabeza baja), mandíbula grande con dientes, ojos incandescentes, cuernos y cresta de llamas. */
function drawHound(frame: number, pose: BeastPose, hurt: boolean): Canvas {
  const p = new Pix(34, 26);
  const body = hurtCol(hurt, '#3a1414'), dark = shade(body, -0.3), hi = shade(body, 0.25), belly = hurt ? PAL.threat3 : PAL.fire0;
  if (pose === 'dead') { ell(p, 16, 22, 12, 2.5, body); for (let x = 8; x < 24; x += 3) p.px(x, 19, PAL.fire1); p.px(28, 21, PAL.bone3); return finish(p); }
  const up = pose === 'windup' ? 2 : frame === 1 || frame === 3 ? -1 : 0, ax = pose === 'attack' ? 3 : 0;
  // patas (traseras más altas: lomo inclinado hacia delante)
  const st = frame % 2;
  const legs: [number, number, number][] = st ? [[6, 13, 0], [10, 14, 1], [21, 15, 1], [25, 15, 0]] : [[5, 13, 1], [11, 14, 0], [20, 15, 0], [26, 15, 1]];
  for (const [lx, ly, bend] of legs) { line(p, lx + ax, ly + up, lx + ax + (bend ? -1 : 1), 22, dark); line(p, lx + 1 + ax, ly + up, lx + 1 + ax + (bend ? -1 : 1), 22, body); p.rect(lx + ax - 1 + (bend ? -1 : 1), 23, 3, 1, PAL.outline); }
  // cuerpo: cuartos traseros altos, pecho ancho
  ell(p, 9 + ax, 9 + up, 6, 4.5, body); ell(p, 17 + ax, 10 + up, 7, 5, body); ell(p, 23 + ax, 11 + up, 4.5, 5, body);
  line(p, 6 + ax, 13 + up, 24 + ax, 15 + up, belly);
  for (let i = 0; i < 6; i++) p.px(10 + i * 2 + ax, 12 + up, dark);                         // costillas
  // cresta de llamas irregular
  for (let i = 0; i < 9; i++) { const x = 6 + i * 2 + ax, h = 2 + ((i * 7 + frame * 3) % 4); line(p, x, 5 + up + Math.floor(i / 3), x + (i % 2), 5 + up + Math.floor(i / 3) - h, i % 3 ? PAL.fire2 : PAL.fire3); }
  // cola de látigo con punta de llama
  line(p, 3 + ax, 7 + up, 0 + ax, 4 + up + st, body); p.px(0 + ax, 3 + up + st, PAL.fire2);
  // cabeza baja, mandíbula abierta
  const hx = 26 + ax, hy = 12 + up;
  ell(p, hx + 2, hy, 4.2, 3.6, body); p.rect(hx + 3, hy, 5, 3, body); p.rect(hx + 6, hy + 1, 2, 1, dark);                    // cráneo y hocico
  p.rect(hx + 2, hy + 3 + (pose === 'attack' ? 3 : 0), 6, 2, dark); if (pose === 'attack') p.rect(hx + 3, hy + 3, 5, 3, '#2a0606'); // fauces abiertas                          // mandíbula
  for (let x = hx + 3; x < hx + 8; x += 2) { p.px(x, hy + 3, PAL.bone3); p.px(x + 1, hy + 2 + (pose === 'attack' ? 4 : 1), PAL.bone3); }
  p.px(hx + 7, hy + 1, PAL.outline);
  p.px(hx + 3, hy - 1, PAL.fire3); p.px(hx + 4, hy - 1, '#fff0a0'); p.px(hx + 5, hy - 2, PAL.fire2); // ojo incandescente con brillo
  line(p, hx + 1, hy - 2, hx - 1, hy - 5, PAL.bone2); line(p, hx + 3, hy - 2, hx + 4, hy - 5, PAL.bone2); // cuernos
  p.px(hx, hy + 1, hi);
  return finish(p);
}

/** Engendro del abismo: masa deforme y asimétrica, ojos de tamaños distintos, boca dentada y tentáculos irregulares. */
function drawSpawn(frame: number, pose: BeastPose, hurt: boolean): Canvas {
  const p = new Pix(30, 26);
  const body = hurtCol(hurt, '#3a1f52'), dark = shade(body, -0.32), flesh = hurt ? PAL.threat3 : '#7a3a6a', vein = '#9a4a8a';
  if (pose === 'dead') { ell(p, 15, 22, 12, 3, body); ell(p, 9, 21, 3, 1.5, flesh); p.px(19, 21, PAL.fire3); line(p, 3, 23, 0, 24, dark); return finish(p); }
  const pulse = pose === 'attack' ? 1.2 : [0, 0.5, 1, 0.5][frame % 4];
  const TT = [[4, 6, 9, 0], [8, 5, 7, 1], [13, 4, 10, 2], [18, 5, 8, 3], [23, 6, 9, 4], [26, 4, 6, 5]];
  for (const [bx, w0, len, i] of TT) {                       // tentáculos de largo y grosor distintos
    let x = bx;
    for (let y = 15; y < 15 + len; y++) {
      x += Math.round(Math.sin(frame * 1.4 + i * 1.7 + y * 0.6) * 0.8);
      const w = Math.max(1, Math.round(w0 / 2 - (y - 15) / 3));
      p.rect(x, y, w, 1, (y + i) % 3 ? body : dark);
      if (y === 14 + len) p.px(x, y, flesh);
    }
  }
  const st = pose === 'attack' ? 4 : pose === 'windup' ? -2 : 0; // se estira hacia delante al atacar
  if (pose === 'attack') for (const [y, l] of [[9, 6], [12, 5]] as const) { line(p, 24, y, 24 + l, y - 2, body); p.px(24 + l, y - 3, flesh); }
  ell(p, 13 + st / 2, 10, 9 + pulse + Math.abs(st) / 2, 7 + pulse * 0.5 - st / 4, body); ell(p, 20 + st, 8, 6, 5 + pulse * 0.5, body); ell(p, 8, 7 + (frame % 2), 4, 3, body); // masa asimétrica
  ell(p, 18, 11, 3, 2, flesh); line(p, 6, 5, 11, 9, vein); line(p, 21, 4, 24, 9, vein);
  for (const [x, y, r] of [[9, 8, 2.3], [17, 5, 1.6], [22, 10, 1.2], [13, 4, 1], [6, 12, 0.9]] as const) { ell(p, x, y, r, r, '#e8d8a0'); p.px(Math.round(x), Math.round(y), r > 1.5 ? PAL.fire3 : PAL.threat2); }
  const open = pose === 'attack' ? 3 : 1 + (frame % 2);
  p.rect(11, 14, 9, open, '#14060e');
  for (let x = 11; x < 20; x++) { if (x % 2) p.px(x, 14, PAL.bone3); if (x % 3 === 0) p.px(x, 13 + open, PAL.bone2); }
  return finish(p);
}

/** Gárgolas. Mármol: agazapada en su peana, alas de piedra plegadas con nervios, músculos y grietas. Obsidiana: erguida, alas abiertas, roca volcánica moteada y grietas violetas que brillan. */
function drawGargoyle(kind: string, frame: number, pose: BeastPose, hurt: boolean): Canvas {
  const obs = kind === 'obsidian_gargoyle';
  const p = new Pix(32, 32);
  const body = hurtCol(hurt, obs ? '#3e3450' : '#b4b0a8'), dark = shade(body, obs ? -0.3 : -0.42), hi = shade(body, 0.25), crack = obs ? ['#7a3ac0', PAL.magic2, PAL.magic3, PAL.magic2][frame % 4] : '#5a5650'; // grietas que laten
  if (pose === 'dead') {
    for (const [x, y, w, h] of [[5, 27, 7, 3], [13, 26, 6, 4], [20, 28, 7, 2], [10, 24, 3, 2], [24, 25, 2, 2]] as const) { p.rect(x, y, w, h, body); p.px(x + 1, y + 1, crack); }
    return finish(p);
  }
  const up = frame === 1 || frame === 3 ? -1 : 0, ax = pose === 'attack' ? 2 : 0, flap = pose === 'attack' ? -3 : pose === 'windup' ? 2 : [0, -1, -2, -1][frame % 4];
  if (obs) {
    for (const d of [-1, 1]) {                                       // alas abiertas, irregulares
      for (let i = 0; i < 10; i++) { const x = 16 + d * (5 + i); const top = 5 + Math.floor(i * 0.6) + up + Math.round(flap * i / 9), bot = 17 - Math.floor(i / 2) + [0, 1, 0, 2][i % 4] + up; for (let y = top; y < bot; y++) p.px(x, y, i % 3 === 0 && y < top + 2 ? hi : dark); }
      line(p, 16 + d * 5, 6 + up, 16 + d * 14, 10 + up + flap, hi);
    }
    p.rect(12, 9 + up, 9, 10, body); ell(p, 16, 11 + up, 5, 3, body);       // torso ancho
    p.rect(12, 19 + up, 3, 7, body); p.rect(18, 19 + up, 3, 7, body); p.rect(11, 26, 4, 2, dark); p.rect(18, 26, 4, 2, dark);
    for (const [x, y] of [[11, 27], [14, 27], [18, 27], [21, 27]] as const) p.px(x, y + 1, PAL.bone1); // garras
    ell(p, 16, 6 + up, 3.5, 3, body); line(p, 13, 4 + up, 11, 0 + up, hi); line(p, 19, 4 + up, 21, 0 + up, hi); // cabeza y cuernos curvos
    for (let i = 0; i < 10; i++) { const x = 12 + Math.floor(hash(i, 3, 7) * 9), y = 9 + Math.floor(hash(i, 5, 9) * 17); p.px(x, y + up, hash(i, 1, 2) > 0.5 ? hi : dark); } // roca volcánica
    let cx = 16; for (let y = 9; y < 24; y++) { cx += Math.round(hash(y, 2, 4) * 2 - 1); p.px(cx, y + up, crack); } // grieta violeta en zigzag
    line(p, 13, 13 + up, 15, 15 + up, crack);
    p.px(15, 6 + up, PAL.magic3); p.px(17, 6 + up, PAL.magic3);
    const reach = pose === 'attack' ? 3 : 0;
    p.rect(8 - reach, 14 + up, 4, 3, body); p.rect(21 + reach, 14 + up, 4, 3, body); p.px(7 - reach, 17 + up, PAL.bone1); p.px(25 + reach, 17 + up, PAL.bone1);
  } else {
    p.rect(6, 29, 22, 3, PAL.stone2); p.rect(6, 29, 22, 1, PAL.stone3);     // peana
    // ala de piedra plegada con nervios
    for (let y = 6; y < 24; y++) { const w = 3 + Math.floor((y - 6) / 3); p.rect(9 - Math.floor(w / 3) + ax, y + up, w, 1, dark); }
    for (const y of [9, 13, 17, 21]) line(p, 8 + ax, y + up, 11 + ax, y + 2 + up, hi);
    for (const [x, y] of [[7, 5], [9, 3], [11, 4]] as const) line(p, x + ax, y + up + (pose === 'attack' ? -2 : 0), x + 1 + ax, y + 3 + up, dark); // puntas del ala de piedra
    ell(p, 17 + ax, 19 + up, 7, 6, body);                                   // lomo agazapado
    ell(p, 22 + ax, 12 + up, 3.8, 3.4, body);                               // cabeza
    p.px(20 + ax, 8 + up, hi); p.px(19 + ax, 7 + up, hi); p.px(24 + ax, 8 + up, hi); p.px(25 + ax, 7 + up, hi); // cuernos
    p.rect(24 + ax, 13 + up, 4, 2, body); p.px(27 + ax, 15 + up, PAL.bone3); p.px(25 + ax, 15 + up, PAL.bone3); // hocico y colmillos
    p.px(23 + ax, 11 + up, PAL.fire2);
    ell(p, 23 + ax, 20 + up, 2.5, 3, hi); p.rect(23 + ax, 22 + up, 4, 3, body);     // hombro y brazo musculado
    p.rect(12, 24, 5, 5, body); p.rect(20, 24, 5, 5, body); p.px(12, 28, PAL.stone1); p.px(24, 28, PAL.stone1);
    line(p, 4, 26, 8, 24, dark); p.px(3, 27, dark);                         // cola
    line(p, 15 + ax, 15 + up, 18 + ax, 20 + up, crack); line(p, 18 + ax, 20 + up, 16 + ax, 23 + up, crack); line(p, 21 + ax, 10 + up, 23 + ax, 12 + up, crack); // grietas
  }
  return finish(p);
}

/** Elemental de magma: rocas sueltas con lava incandescente entre ellas; sin cuello y con puños de roca. */
function drawMagma(frame: number, pose: BeastPose, hurt: boolean): Canvas {
  const p = new Pix(32, 32);
  const rock = hurtCol(hurt, '#3a2418'), dark = shade(rock, -0.3), hi = shade(rock, 0.3);
  const lava = hurt ? PAL.threat3 : frame % 2 ? PAL.fire2 : PAL.fire3, lava2 = PAL.fire1;
  if (pose === 'dead') { ell(p, 16, 28, 11, 2, lava2); for (let x = 5; x < 27; x += 4) { p.rect(x, 25 + (x % 3), 3, 3 - (x % 2), rock); p.px(x + 1, 25 + (x % 3), hi); } return finish(p); }
  const up = frame === 1 || frame === 3 ? -1 : 0;
  const arms = pose === 'windup' ? -10 : pose === 'attack' ? 5 : 0, ao = pose === 'attack' ? 3 : 0; // brazos arriba al prepararse; puñetazo contra el suelo
  // núcleo de lava (se ve entre las rocas)
  ell(p, 16, 13 + up, 8, 8, lava2); ell(p, 6 - ao, 18 + up + arms, 3, 5, lava2); ell(p, 26 + ao, 18 + up + arms, 3, 5, lava2);
  p.rect(10, 20 + up, 5, 8, lava2); p.rect(18, 20 + up, 5, 8, lava2);
  // rocas sueltas, cada una con su sombra
  const R: [number, number, number, number][] = [[12, 9, 4, 3.5], [20, 9, 4, 3.5], [16, 4, 4, 3], [11, 15, 3.5, 3], [20, 15, 3.5, 3], [16, 17, 3, 2.5], [5, 14, 3, 3], [27, 14, 3, 3], [5, 21, 3.5, 3], [27, 21, 3.5, 3], [12, 23, 2.5, 3], [20, 23, 2.5, 3], [11, 28, 3, 1.6], [21, 28, 3, 1.6]];
  R.forEach(([x, y, rx, ry], i) => { const arm = i >= 6 && i <= 9; const dx = arm ? (i % 2 ? ao : -ao) : 0, dy = arm ? arms : 0; ell(p, x + dx, y + up + dy, rx - 0.4 + (arm && pose === 'attack' ? 0.8 : 0), ry - 0.4, i % 3 ? rock : dark); });
  if (pose === 'attack') for (let i = 0; i < 6; i++) p.px(2 + i * 5, 30 - (i % 2), i % 2 ? PAL.fire2 : rock); // cascotes del golpe
  p.px(15, 4 + up, PAL.fire3); p.px(17, 4 + up, PAL.fire3);
  for (let i = 0; i < 3; i++) p.px(10 + Math.floor(hash(i, frame, 3) * 12), 20 + Math.floor(hash(i, 4, frame) * 8) + up, lava); // goteo
  for (let i = 0; i < 2; i++) p.px(11 + i * 8, 3 - ((frame + i) % 3), i % 2 ? PAL.fire3 : PAL.fire2); // brasas que suben
  return finish(p);
}

/** Almas. Espectro: túnica hecha jirones, máscara pálida con ojos huecos, brazos etéreos que se deshacen. Alma ardiente: lenguas de fuego irregulares y brasas. Devorador: mandíbula enorme con dientes desiguales y cola espectral. */
/** Pix que dibuja reducido (para bajar de tamaño un dibujo sin rehacer sus medidas). Al terminar se fija k = 1. */
class ShrinkPix extends Pix {
  k: number; ox: number; oy: number;
  constructor(w: number, h: number, k: number, ox = 0, oy = 0) { super(w, h); this.k = k; this.ox = ox; this.oy = oy; }
  px(x: number, y: number, col: string) { return super.px(Math.round(x * this.k) + this.ox, Math.round(y * this.k) + this.oy, col); }
  rect(x: number, y: number, w: number, h: number, col: string) { if (this.k === 1) return super.rect(x, y, w, h, col); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, col); return this; }
}
function drawSoul(kind: string, frame: number, pose: BeastPose, hurt: boolean): Canvas {
  // 20/12: las almas, a la altura de un humanoide (antes eran tan grandes como un jefe)
  const p = new ShrinkPix(24, 27, 0.8, 1, 1);
  const finish = (q: Pix) => { p.k = 1; p.ox = 0; p.oy = 0; q.tidy(); q.volume(); q.outline(); return q.c; };
  const bob = [0, -1, -2, -1][frame % 4];
  if (kind === 'wraith') {
    const c = hurtCol(hurt, '#4a5468'), d = shade(c, -0.3), l = '#8a96aa', glow = PAL.ice;
    if (pose === 'dead') { ell(p, 14, 28, 9, 2, d); p.px(10, 27, l); p.px(17, 28, l); return finish(p); }
    ell(p, 14, 8 + bob, 5.5, 5.5, c); ell(p, 14, 9 + bob, 3.5, 3.5, '#e0e6ec');      // capucha y máscara pálida
    p.rect(12, 8 + bob, 2, 2, '#0d0c12'); p.rect(15, 8 + bob, 2, 2, '#0d0c12'); p.px(12, 8 + bob, glow); p.px(16, 8 + bob, glow);
    p.rect(13, 11 + bob, 3, 2, '#0d0c12');                                         // boca que grita
    for (let y = 13; y < 26; y++) { const w = 4 + Math.floor((y - 13) / 2.3); const sh = Math.round(Math.sin(y * 0.6 + frame) * 1); p.rect(14 - w + sh, y + bob, w * 2, 1, (y + frame) % 4 === 0 ? d : c); }
    for (let x = 6; x < 23; x++) { const l2 = Math.floor(hash(x, frame, 11) * 5); if (x % 2) line(p, x, 26 + bob, x + (frame % 2 ? 1 : -1), 26 + l2 + bob, x % 3 ? c : d); } // jirones de largo desigual
    const raise = pose === 'attack' ? -3 : pose === 'windup' ? 2 : 0;
    if (pose === 'attack') p.rect(13, 11 + bob, 3, 4, '#0d0c12'); // grito
    for (const [sx, dir] of [[8, -1], [20, 1]] as const) {                          // brazos etéreos, se deshacen en puntos
      line(p, sx, 14 + bob, sx + dir * 3, 6 + bob + raise, c); line(p, sx + dir, 14 + bob, sx + dir * 4, 7 + bob + raise, l);
      p.px(sx + dir * 4, 4 + bob + raise, l); p.px(sx + dir * 5, 3 + bob + raise, c); p.px(sx + dir * 3, 2 + bob + raise, l);
    }
  } else if (kind === 'burning_soul') {
    const f1 = hurt ? PAL.threat2 : PAL.fire0, f2 = PAL.fire1, f3 = PAL.fire2, f4 = PAL.fire3;
    if (pose === 'dead') { ell(p, 14, 29, 5, 1.5, PAL.stone1); p.px(13, 28, f3); p.px(15, 29, f2); return finish(p); }
    // lenguas de fuego de alto distinto que cambian cada fotograma
    const tongues = [[7, 10], [10, 4], [13, 1], [16, 3], [19, 8], [21, 12]].map(([x, top]) => [x, top + Math.floor(hash(x, frame, 5) * 3)]);
    for (const [x, top] of tongues) for (let y = top; y < 26; y++) { const t = (y - top) / (26 - top); const w = Math.round(1 + 3 * Math.sin(Math.PI * Math.min(1, t * 1.1))); const sh = Math.round(Math.sin(y * 0.5 + frame * 1.7 + x) * (1 - t) * 1.5); p.rect(x - w + sh, y + bob, w * 2, 1, t < 0.25 ? f4 : t < 0.55 ? f3 : t < 0.8 ? f2 : f1); }
    for (let i = 0; i < 2; i++) p.px(8 + i * 11, 2 + ((frame + i) % 3) + bob, f3); // brasas
    ell(p, 14, 16 + bob, 4, 4, PAL.bone2); p.rect(12, 15 + bob, 2, 2, '#1a0606'); p.rect(15, 15 + bob, 2, 2, '#1a0606'); p.px(12, 15 + bob, f4); p.px(16, 15 + bob, f4);
    for (let x = 12; x < 17; x++) p.px(x, 19 + bob, x % 2 ? '#1a0606' : PAL.bone3);
  } else {
    const c = hurtCol(hurt, '#2e1440'), d = shade(c, -0.3), hi = '#6a3a8a';
    if (pose === 'dead') { ell(p, 14, 28, 10, 2, d); for (let x = 7; x < 21; x += 3) p.px(x, 27, PAL.bone3); return finish(p); }
    const open = pose === 'attack' ? 8 : pose === 'windup' ? 0 : 1 + (frame % 2);
    ell(p, 14, 8 + bob - (pose === 'attack' ? 2 : 0), 7, 5.5, c);                                                   // cráneo-capucha
    p.px(10, 6 + bob, PAL.magic3); p.px(17, 6 + bob, PAL.magic3); p.px(9, 5 + bob, hi); p.px(18, 5 + bob, hi);
    // mandíbula enorme que sobresale hacia abajo y adelante
    p.rect(5, 11 + bob, 18, 3 + open, '#14060e'); ell(p, 14, 15 + open + bob, 9, 3, c);
    const teeth = [2, 3, 1, 3, 2, 4, 2, 1, 3];
    teeth.forEach((h, i) => { const x = 6 + i * 2; line(p, x, 11 + bob, x, 11 + h + bob, PAL.bone3); line(p, x + 1, 13 + open + bob, x + 1, 13 + open - Math.max(1, h - 1) + bob, PAL.bone2); });
    // cuerpo espectral que acaba en cola de humo
    for (let y = 18 + open; y < 30; y++) { const w = Math.max(1, 6 - Math.floor((y - 18) / 2)); const sh = Math.round(Math.sin(y * 0.7 + frame * 1.3) * 2.5); p.rect(14 - w + sh, y + bob, w * 2, 1, y % 3 ? c : d); }
    // brazos largos y finos con garras
    for (const [sx, dir] of [[5, -1], [22, 1]] as const) { line(p, sx, 13 + bob, sx + dir * 2, 24 + bob, c); p.px(sx + dir * 2, 25 + bob, PAL.bone2); p.px(sx + dir * 3, 26 + bob, PAL.bone2); p.px(sx + dir, 26 + bob, PAL.bone2); }
  }
  return finish(p);
}

// ── Fase 3 (20/12): humanoides con silueta propia sobre la plantilla (tamaño, postura y piezas nuevas) ──
interface HumPlus {
  base: string;                // spec de MONSTER_SPECS (con retoques en `spec`)
  spec?: Partial<HumanoidSpec>;
  tall?: number; wide?: number; small?: number; hunch?: number; float?: boolean;
  back?: (q: HumDraw) => void;  // detrás del cuerpo
  front?: (q: HumDraw) => void; // delante
  death?: 'collapse' | 'shatter' | 'fade' | 'melt' | 'burst' | 'bones';
}
interface HumDraw { p: Pix; T: (x: number, y: number) => [number, number]; px: (x: number, y: number, c: string) => void; rect: (x: number, y: number, w: number, h: number, c: string) => void; ln: (x0: number, y0: number, x1: number, y1: number, c: string) => void; frame: number; pose: BeastPose; b: number; rh: [number, number]; lh: [number, number]; atk: boolean }
const HM = 5, HTOP = 7;
const bow = (q: HumDraw, wood = PAL.earth2, str = PAL.bone1) => { const [x, y] = q.lh; const d = q.atk ? -1 : 0; for (let i = -6; i <= 6; i++) q.px(x - 2 + Math.round(Math.abs(i) * Math.abs(i) / 18) + d, y + i - 1, Math.abs(i) > 4 ? shade(wood, 0.2) : wood); q.ln(x - 2 + 2 + d, y - 7, x + (q.atk ? 3 : 0), y - 1, str); q.ln(x + (q.atk ? 3 : 0), y - 1, x + d, y + 5, str); if (q.atk) q.ln(x - 4, y - 1, x + 3, y - 1, PAL.bone2); };
const quiver = (q: HumDraw) => { q.rect(12, 9 + q.b, 2, 7, PAL.earth1); for (const [x, c] of [[12, PAL.threat2], [13, PAL.bone2], [14, PAL.threat2]] as const) q.ln(x, 6 + q.b, x, 8 + q.b, c); };
const chain = (q: HumDraw, x: number, y: number, len: number, dx = 0) => { for (let i = 0; i < len; i++) q.px(x + Math.round((dx * i) / len), y + i, i % 2 ? PAL.stone3 : PAL.stone2); };
const horns = (q: HumDraw, c = PAL.bone2, big = false) => { q.ln(7, 6 + q.b, 5, (big ? 0 : 2) + q.b, c); q.ln(12, 6 + q.b, 14, (big ? 0 : 2) + q.b, c); if (big) { q.px(4, 1 + q.b, c); q.px(15, 1 + q.b, c); } };
const flames = (q: HumDraw, x: number, y: number, h = 3) => { for (let i = 0; i < 3; i++) { const hh = h - ((q.frame + i) % 3 === 0 ? 1 : 0); q.ln(x - 1 + i, y, x - 1 + i + (i === 1 ? 0 : (q.frame % 2 ? 1 : -1)), y - hh + (i === 1 ? 0 : 1), i === 1 ? PAL.fire3 : PAL.fire2); } };
const drips = (q: HumDraw, xs: number[], y: number, c: string) => xs.forEach((x, i) => q.px(x, y + ((q.frame + i) % 3), c));
const wings = (q: HumDraw, c: string, span = 6) => { const f = [0, -1, -2, -1][q.frame % 4] + (q.atk ? -2 : 0); for (const d of [-1, 1]) { const sx = d < 0 ? 6 : 13; for (let i = 1; i <= span; i++) { const x = sx + d * i, top = 9 + q.b + f + Math.floor(i / 2) - (i === span ? 1 : 0), bot = 13 + q.b + Math.floor(i / 3) + [0, 1, 0, 2][i % 4]; for (let y = top; y < bot; y++) q.px(x, y, i % 3 === 0 && y === top ? shade(c, 0.25) : c); } } };
const tail = (q: HumDraw, c: string) => { q.ln(12, 18 + q.b, 16, 20 + q.b, c); q.ln(16, 20 + q.b, 17, 17 + q.b + (q.frame % 2), c); q.px(17, 16 + q.b + (q.frame % 2), c); q.px(18, 16 + q.b + (q.frame % 2), c); };

export const HUM_PLUS: Record<string, HumPlus> = {
  bandit: { base: 'bandit', hunch: 2, front: (q) => { q.rect(8, 9 + q.b, 4, 2, PAL.earth0); q.px(7, 9 + q.b, PAL.earth0); } , death: 'collapse' },
  archer: { base: 'archer', spec: { weapon: 'none' }, back: quiver, front: (q) => bow(q), death: 'collapse' },
  skeleton: { base: 'skeleton', front: (q) => { q.px(8, 21 + q.b, PAL.bone1); q.px(12, 15 + q.b, PAL.outline); }, death: 'bones' },
  hollow_armor: { base: 'hollow_armor', tall: 2, front: (q) => { q.rect(8, 7 + q.b, 4, 2, '#0a0a10'); q.px(8, 8 + q.b, PAL.ice); q.px(11, 8 + q.b, PAL.ice); q.rect(6, 18 + q.b, 8, 1, '#0a0a10'); } , death: 'shatter' },
  hanged_servant: { base: 'hanged_servant', float: true, hunch: 1, front: (q) => { q.ln(10, 0, 10, 10 + q.b, PAL.earth2); q.rect(8, 10 + q.b, 4, 1, PAL.earth2); q.px(12, 6 + q.b, shade(PAL.bone1, -0.3)); }, death: 'fade' },
  torturer: { base: 'torturer', wide: 3, small: 1, front: (q) => { q.rect(7, 15 + q.b, 8, 5, '#5a3a2a'); q.px(9, 17 + q.b, PAL.threat1); q.px(12, 16 + q.b, PAL.threat1); chain(q, q.lh[0], q.lh[1] + 1, 5, -1); }, death: 'collapse' },
  mad_prisoner: { base: 'mad_prisoner', hunch: 2, front: (q) => { for (const [x, y] of [q.lh, q.rh]) { q.rect(x - 1, y - 1, 3, 1, PAL.stone2); chain(q, x, y + 1, 3, x < 10 ? -1 : 1); } q.ln(6, 4 + q.b, 4, 6 + q.b, PAL.bone1); q.ln(13, 4 + q.b, 15, 7 + q.b, PAL.bone1); }, death: 'collapse' },
  bone_colossus: { base: 'bone_colossus', tall: 4, wide: 3, front: (q) => { q.ln(6, 12 + q.b, 4, 10 + q.b, PAL.bone2); q.ln(15, 12 + q.b, 17, 10 + q.b, PAL.bone2); q.px(10, 3 + q.b, PAL.bone3); for (let y = 12; y < 18; y += 2) q.ln(7, y + q.b, 14, y + q.b, PAL.bone2); }, death: 'bones' },
  ossuary_monk: { base: 'ossuary_monk', hunch: 2, spec: { weapon: 'none' }, front: (q) => { const [x, y] = q.lh; const sw = [0, 1, 0, -1][q.frame % 4]; q.ln(x, y, x + sw, y + 3, PAL.stone2); q.rect(x - 1 + sw, y + 4, 3, 3, PAL.gold1); q.px(x + sw, y + 5, PAL.fire2); q.px(x + sw + (q.frame % 2), y + 3 - 1, PAL.stone3); q.rect(9, 13 + q.b, 2, 2, PAL.bone2); }, death: 'fade' },
  drowned: { base: 'drowned', wide: 1, spec: { skin: '#9ab8bc', torso: '#3a6058' }, front: (q) => { q.ln(7, 5 + q.b, 6, 13 + q.b, '#2a3a30'); q.ln(12, 5 + q.b, 14, 14 + q.b, '#2a3a30'); q.px(9, 16 + q.b, PAL.moss1); q.px(11, 18 + q.b, PAL.moss1); drips(q, [6, 9, 13], 19 + q.b, '#6fb4d0'); }, death: 'melt' },
  mourner: { base: 'mourner', float: true, spec: { torso: '#3a3a52', legs: '#2e2e44', headColor: '#2e2e44' }, front: (q) => { q.rect(7, 4 + q.b, 6, 3, PAL.night0); q.ln(8, 9 + q.b, 8, 12 + q.b + (q.frame % 2), PAL.ice); q.ln(11, 9 + q.b, 11, 11 + q.b + ((q.frame + 1) % 2), PAL.ice); for (let x = 6; x < 14; x += 2) q.px(x, 22 + q.b + (x % 4 ? 1 : 0), shade(PAL.night1, 0.2)); }, death: 'fade' },
  ghoul: { base: 'ghoul', hunch: 3, wide: 1, front: (q) => { for (const [x, y] of [q.lh, q.rh]) for (const k of [-1, 0, 1]) q.ln(x + k, y + 1, x + k * 2, y + 3, PAL.bone1); }, death: 'collapse' },
  tomb_guardian: { base: 'tomb_guardian', tall: 2, front: (q) => { const [x, y] = q.lh; q.rect(x - 3, y - 8, 5, 11, PAL.stone2); q.rect(x - 3, y - 8, 5, 1, PAL.stone3); q.px(x - 1, y - 3, PAL.bone2); q.px(x - 1, y - 4, PAL.bone2); }, death: 'shatter' },
  necro_priest: { base: 'necro_priest', tall: 2, front: (q) => { const [x, y] = q.rh; q.rect(x - 1, y - 9, 3, 3, PAL.bone2); q.px(x - 1, y - 8, PAL.outline); q.px(x + 1, y - 8, PAL.outline); const g = q.frame % 2 ? '#7aff9a' : '#4ad16a'; q.px(x, y - 10, g); q.px(x - 2, y - 9 + (q.frame % 2), g); q.px(x + 2, y - 8, g); }, death: 'fade' },
  bone_archer: { base: 'bone_archer', spec: { weapon: 'none' }, back: quiver, front: (q) => bow(q, PAL.bone1, PAL.stone3), death: 'bones' },
  embalmed_noble: { base: 'embalmed_noble', spec: { head: 'hair' }, front: (q) => { for (let y = 5; y < 11; y++) q.ln(7, y + q.b, 12, y + q.b + (y % 2), y % 2 ? '#c8b890' : '#a8987a'); q.px(8, 8 + q.b, PAL.threat3); q.px(11, 8 + q.b, PAL.threat3); q.rect(6, 11 + q.b, 8, 1, PAL.gold2); q.ln(6, 19 + q.b, 4, 22 + q.b, '#c8b890'); }, death: 'collapse' },
  flame_cultist: { base: 'flame_cultist', tall: 2, spec: { torsoStyle: 'robe' }, front: (q) => { flames(q, q.rh[0], q.rh[1] - 3, 5); flames(q, q.lh[0], q.lh[1] - 3, 5); q.rect(9, 13 + q.b, 2, 2, PAL.fire1); }, death: 'burst' },
  bleeding_ghoul: { base: 'bleeding_ghoul', tall: 3, small: 0, front: (q) => { q.ln(q.lh[0], q.lh[1], q.lh[0] - 1, q.lh[1] + 6, PAL.bone1); q.ln(q.rh[0], q.rh[1], q.rh[0] + 1, q.rh[1] + 6, PAL.bone1); drips(q, [8, 11, 9], 15 + q.b, PAL.threat1); q.px(10, 13 + q.b, PAL.threat1); }, death: 'melt' },
  flayed_penitent: { base: 'flayed_penitent', spec: { skin: '#a04a42' }, front: (q) => { const [x, y] = q.rh; const s2 = q.atk ? -1 : 1; for (const k of [0, 1, 2]) q.ln(x, y, x + s2 * (2 + k), y + 4 - k * 2 + (q.frame % 2), PAL.earth1); for (let x2 = 7; x2 < 13; x2 += 2) q.px(x2, 4 + q.b, PAL.earth0); q.ln(7, 13 + q.b, 12, 16 + q.b, PAL.threat0); }, death: 'collapse' },
  imp: { base: 'imp', small: 4, back: (q) => { wings(q, '#5a1a1a', 4); tail(q, PAL.threat1); }, front: (q) => { horns(q, PAL.bone1); flames(q, q.rh[0], q.rh[1] - 2, 3); }, death: 'burst' },
  temptress: { base: 'temptress', back: (q) => { wings(q, '#3a1030', 7); tail(q, '#7a2050'); }, front: (q) => { horns(q, '#2a1020'); q.ln(7, 6 + q.b, 6, 15 + q.b, '#1a0a14'); q.ln(12, 6 + q.b, 14, 15 + q.b, '#1a0a14'); }, death: 'fade' },
  hell_knight: { base: 'hell_knight', tall: 1, front: (q) => { horns(q, PAL.bone2, true); q.px(8, 8 + q.b, PAL.fire3); q.px(11, 8 + q.b, PAL.fire3); const [x, y] = q.lh; for (const k of [-4, 0, 3]) q.px(x - 3, y + k - 2, PAL.bone2); q.px(6, 11 + q.b, PAL.bone2); q.px(13, 11 + q.b, PAL.bone2); }, death: 'collapse' },
  sulfur_caller: { base: 'sulfur_caller', front: (q) => { const [x, y] = q.rh; for (let i = 0; i < 6; i++) { const a = (i + q.frame) * 1.05; q.px(x + Math.round(Math.cos(a) * 3), y - 10 + Math.round(Math.sin(a) * 2), i % 2 ? '#e8d84a' : '#b0a030'); } q.rect(x - 1, y - 10, 2, 2, '#f8ee7a'); }, death: 'burst' },
  flayer: { base: 'flayer', wide: 2, tall: 1, spec: { weapon: 'axe' }, front: (q) => { q.rect(7, 15 + q.b, 8, 6, '#6a4a3a'); q.px(9, 16 + q.b, PAL.threat1); q.px(12, 18 + q.b, PAL.threat1); q.px(8, 19 + q.b, PAL.threat1); for (const x of [6, 14]) { q.ln(x, 10 + q.b, x, 12 + q.b, PAL.stone3); q.px(x + (x < 10 ? -1 : 1), 12 + q.b, PAL.stone3); } }, death: 'collapse' },
  pit_lord: { base: 'pit_lord', tall: 3, wide: 2, spec: { head: 'hair' }, back: (q) => tail(q, '#4a0a0a'), front: (q) => { horns(q, PAL.bone2, true); q.px(8, 8 + q.b, PAL.fire3); q.px(11, 8 + q.b, PAL.fire3); q.rect(8, 10 + q.b, 4, 1, PAL.bone3); }, death: 'burst' },
  chained_herald: { base: 'chained_herald', tall: 3, spec: { torso: '#4a4652', headColor: '#3a3644' }, front: (q) => { for (let i = 0; i < 9; i++) q.px(6 + i, 12 + Math.floor(i / 2) + q.b, i % 2 ? PAL.stone3 : PAL.stone2); for (let i = 0; i < 9; i++) q.px(14 - i, 15 + Math.floor(i / 2) + q.b, i % 2 ? PAL.stone3 : PAL.stone2); chain(q, 5, 13 + q.b, 11, -1); chain(q, 14, 13 + q.b, 11, 1); q.rect(9, 20 + q.b + (q.frame % 2), 2, 2, PAL.gold1); }, death: 'collapse' },
};

for (const k of Object.keys(HUM_PLUS)) UNIQUE_BEASTS.add(k);

/** Dibuja un humanoide de la fase 3: plantilla + tamaño/postura + piezas, con volumen. */
function drawHumPlus(id: string, frame: number, pose: BeastPose): Canvas {
  const H = HUM_PLUS[id];
  const spec = { ...MONSTER_SPECS[H.base], ...(H.spec ?? {}) } as HumanoidSpec;
  const hp: 'idle' | 'attack' | 'hurt' = pose === 'attack' ? 'attack' : 'idle';
  const fr = pose === 'windup' ? 1 : frame % 4;
  const src = read(drawHumanoid(spec, fr, hp));
  const tall = H.tall ?? 0, wide = H.wide ?? 0, small = H.small ?? 0, hunch = H.hunch ?? 0;
  const W = src.w + wide + HM * 2, Hh = src.h + tall - small + HTOP;
  const p = new Pix(W, Hh);
  const dupRows = [14, 20, 16, 21, 13, 19].slice(0, tall), dropRows = [13, 15, 19, 21, 17].slice(0, small);
  const rowMap = (y: number) => { let ny = y < 12 ? y + hunch : y; ny += dupRows.filter((r) => r < y).length; ny -= dropRows.filter((r) => r < y).length; return ny; };
  const T = (x: number, y: number): [number, number] => [HM + x + (x >= 10 ? wide : 0), HTOP + rowMap(y) + (H.float ? -2 : 0)];
  const b = fr === 1 || fr === 3 ? -1 : 0;
  const swing = fr === 1 ? 1 : fr === 3 ? -1 : 0, lift = hp === 'attack' ? -3 : 0;
  const q: HumDraw = { p, T, frame: fr, pose, b, atk: pose === 'attack', rh: [14, 17 + b + swing + lift], lh: [5, 17 + b - swing],
    px: (x, y, c) => { const [a, bb] = T(x, y); p.px(a, bb, c); }, rect: (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) q.px(x + i, y + j, c); },
    ln: (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) q.px(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c); } };
  H.back?.(q);
  // cuerpo de la plantilla, con filas o columnas repetidas o quitadas
  const put = (x: number, y: number, k: number) => { const [a, bb] = T(x, y); p.ctx.fillStyle = `rgba(${src.d[k]},${src.d[k + 1]},${src.d[k + 2]},${src.d[k + 3] / 255})`; p.ctx.fillRect(a, bb, 1, 1); };
  const order = [...Array(src.h).keys()]; if (hunch) order.sort((m, n) => (m < 12 ? 1 : 0) - (n < 12 ? 1 : 0)); // con joroba, la cabeza va encima del torso
  for (const y of order) {
    if (dropRows.includes(y)) continue;
    for (let x = 0; x < src.w; x++) {
      const k = (y * src.w + x) * 4; if (!src.d[k + 3]) continue;
      put(x, y, k);
      if (wide && x === 9) for (let i = 1; i <= wide; i++) { const [a, bb] = T(9, y); p.ctx.fillStyle = `rgba(${src.d[k]},${src.d[k + 1]},${src.d[k + 2]},1)`; p.ctx.fillRect(a + i, bb, 1, 1); }
      if (dupRows.includes(y)) { const [a, bb] = T(x, y); p.ctx.fillStyle = `rgba(${src.d[k]},${src.d[k + 1]},${src.d[k + 2]},1)`; p.ctx.fillRect(a, bb + 1, 1, 1); }
    }
  }
  H.front?.(q);
  p.tidy(); p.volume(); p.outline();
  return p.c;
}
/** Montón de huesos con la calavera encima (esqueletos). */
function boneRest(id: string): Canvas {
  const live = drawHumPlus(id, 0, 'walk'); const p = new Pix(live.width, live.height); const y = live.height - 3, cx = Math.round(live.width / 2);
  for (const [dx, dy, l, d] of [[-7, 0, 5, 0], [-2, 0, 6, 0], [3, -1, 4, 1], [-5, -1, 3, 1]] as const) line(p, cx + dx, y + dy, cx + dx + l, y + dy - d, PAL.bone2);
  ell(p, cx + 1, y - 3, 2.6, 2.2, PAL.bone2); p.px(cx, y - 3, PAL.outline); p.px(cx + 2, y - 3, PAL.outline);
  p.volume(); p.outline(); return p.c;
}
function humDead(id: string): Canvas { // tendido: el cuerpo girado
  const live = drawHumPlus(id, 0, 'walk');
  const [c, x] = canvas(live.height, live.width);
  x.imageSmoothingEnabled = false; x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(live, 0, 0);
  const [o, ox] = canvas(live.width, live.height); ox.drawImage(c, Math.round((live.width - c.width) / 2), live.height - c.height + 4); return o;
}

/** La Bestia de Azufre: mole con joroba, cuernos curvos de carnero y chimeneas de azufre en el lomo. Plana y limpia, como los demás jefes. */
function drawSulfurBeast(frame: number, pose: BeastPose, hurt: boolean): Canvas {
  const p = new Pix(36, 26);
  const B = hurtCol(hurt, '#6a5a22'), D = shade(B, -0.32), Y = '#e8d84a', H = PAL.bone2;
  if (pose === 'dead') { ell(p, 17, 22, 14, 3, B); ell(p, 17, 21, 10, 2, D); p.rect(28, 21, 4, 2, H); p.tidy(); p.outline(); return p.c; }
  const up = pose === 'windup' ? 1 : frame === 1 || frame === 3 ? -1 : 0, ax = pose === 'attack' ? 3 : 0, st = frame % 2;
  for (const [x, o] of [[7, st], [12, 1 - st], [22, st], [27, 1 - st]] as const) { p.rect(x + ax, 15 + up, 3, 8 - up - o, x % 2 ? B : D); p.rect(x - 1 + ax, 23 - o, 4, 1, PAL.outline); }
  ell(p, 16 + ax, 12 + up, 12, 6, B); ell(p, 13 + ax, 8 + up, 7, 5, B);            // cuerpo y joroba
  ell(p, 18 + ax, 15 + up, 9, 2, D);                                                  // vientre en sombra
  for (const x of [9, 14, 19]) { p.rect(x + ax, 3 + up, 2, 3, H); p.px(x + ax, 2 + up - ((frame + x) % 2), Y); } // chimeneas de azufre
  const hx = 28 + ax, hy = 13 + up;                                                   // cabeza baja con cuernos de carnero
  ell(p, hx, hy, 4, 3.5, B); p.rect(hx + 2, hy + (pose === 'attack' ? 1 : 0), 4, 3, B);
  line(p, hx - 2, hy - 3, hx - 4, hy - 6, H); line(p, hx - 4, hy - 6, hx - 1, hy - 7, H); line(p, hx - 1, hy - 7, hx, hy - 5, H);
  p.px(hx + 1, hy - 1, Y); p.px(hx + 5, hy + 2, PAL.outline);
  if (pose === 'attack') { p.rect(hx + 2, hy + 3, 4, 2, '#2a1a06'); p.px(hx + 3, hy + 3, PAL.bone3); p.px(hx + 5, hy + 3, PAL.bone3); }
  line(p, 4 + ax, 10 + up, 1 + ax, 8 + up + st, D);                                  // cola
  p.tidy(); p.outline(); return p.c;                                                  // sin sombreado extra: limpia como los jefes
}

export function drawUniqueCreature(kind: string, frame: number, pose: BeastPose = 'walk', hurt = false): Canvas {
  if (kind === 'bat') return drawBatNew(frame, pose, hurt);
  if (kind === 'carrion_crow') return drawCrow(frame, pose, hurt);
  if (kind === 'hound') return drawHound(frame, pose, hurt);
  if (kind === 'sulfur_beast') return drawSulfurBeast(frame, pose, hurt);
  if (kind === 'abyss_spawn') return drawSpawn(frame, pose, hurt);
  if (kind === 'magma_elemental') return drawMagma(frame, pose, hurt);
  if (kind === 'marble_gargoyle' || kind === 'obsidian_gargoyle') return drawGargoyle(kind, frame, pose, hurt);
  return drawSoul(kind, frame, pose, hurt);
}

function baseUnique(kind: string, frame: number, pose: BeastPose = 'walk', hurt = false): Canvas {
  if (HUM_PLUS[kind]) return pose === 'dead' ? (HUM_PLUS[kind].death === 'bones' ? boneRest(kind) : humDead(kind)) : drawHumPlus(kind, frame, pose);
  if (UNIQUE_CREATURES.has(kind)) return drawUniqueCreature(kind, frame, pose, hurt);
  if (kind === 'starving_wolf') return drawWolf(frame, pose, hurt);
  if (kind === 'rat') return drawRat(frame, pose, hurt);
  if (kind === 'pit_worm') return drawWorm(frame, pose, hurt);
  return drawLeech(frame, pose, hurt);
}

// ── Animaciones (20/12, v3): preparación, golpe, recuperación, destello de daño y muertes propias ──
const PAD = { x: 5, top: 7 };
type Img = { w: number; h: number; d: Uint8ClampedArray };
const read = (c: Canvas): Img => ({ w: c.width, h: c.height, d: c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data });
function blank(w: number, h: number): [Canvas, ImageData] { const [c, x] = canvas(w, h); return [c, x.createImageData(w, h)]; }
/** Copia el dibujo en un lienzo con margen (para que los movimientos no se corten), desplazado dx, dy. */
function framed(src: Canvas, dx = 0, dy = 0, map?: (x: number, y: number, k: number, s: Img) => [number, number] | null): Canvas {
  const s = read(src); const W = s.w + PAD.x * 2, H = s.h + PAD.top;
  const [c, out] = blank(W, H);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const k = (y * s.w + x) * 4; if (!s.d[k + 3]) continue;
    const m = map ? map(x, y, k, s) : [x, y]; if (!m) continue;
    const tx = m[0] + PAD.x + dx, ty = m[1] + PAD.top + dy; if (tx < 0 || ty < 0 || tx >= W || ty >= H) continue;
    const o = (ty * W + tx) * 4; out.data[o] = s.d[k]; out.data[o + 1] = s.d[k + 1]; out.data[o + 2] = s.d[k + 2]; out.data[o + 3] = s.d[k + 3];
  }
  c.getContext('2d')!.putImageData(out, 0, 0); return c;
}
function tint(c: Canvas, fn: (r: number, g: number, b: number, x: number, y: number) => [number, number, number, number] | null): Canvas {
  const x = c.getContext('2d')!; const im = x.getImageData(0, 0, c.width, c.height); const d = im.data;
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const p = (i / 4); const r = fn(d[i], d[i + 1], d[i + 2], p % c.width, Math.floor(p / c.width)); if (!r) { d[i + 3] = 0; continue; } [d[i], d[i + 1], d[i + 2], d[i + 3]] = r; }
  x.putImageData(im, 0, 0); return c;
}
function dots(c: Canvas, pts: [number, number, string][]) { const x = c.getContext('2d')!; for (const [px, py, col] of pts) { x.fillStyle = col; x.fillRect(px, py, 1, 1); } return c; }
const isOutline = (r: number, g: number, b: number) => r + g + b < 40;
const FLYING = new Set(['bat', 'carrion_crow', 'wraith', 'burning_soul', 'soul_devourer', 'hanged_servant', 'mourner']);
const DEATH: Record<string, 'fall' | 'tumble' | 'collapse' | 'sink' | 'melt' | 'shatter' | 'fade' | 'burst'> = {
  sulfur_beast: 'collapse',
  bat: 'fall', carrion_crow: 'tumble', starving_wolf: 'collapse', rat: 'collapse', hound: 'collapse', crypt_leech: 'melt', abyss_spawn: 'melt', pit_worm: 'sink',
  marble_gargoyle: 'shatter', obsidian_gargoyle: 'shatter', magma_elemental: 'shatter', wraith: 'fade', soul_devourer: 'fade', burning_soul: 'burst',
};
/** 21/12: copia con margen y baja el dibujo hasta que su píxel más bajo toque el borde inferior (sin flotar). */
function grounded(src: Canvas): Canvas {
  const s = read(src); let low = -1;
  for (let y = s.h - 1; y >= 0 && low < 0; y--) for (let x = 0; x < s.w; x++) if (s.d[(y * s.w + x) * 4 + 3]) { low = y; break; }
  return framed(src, 0, low < 0 ? 0 : s.h - 1 - low);
}
/** Muerte en 4 tiempos; el último es el cadáver (o lo que queda). */
function deathFrame(kind: string, f: number): Canvas {
  const ht = HUM_PLUS[kind]?.death;
  const type = DEATH[kind] ?? (ht === 'bones' ? 'shatter' : ht) ?? 'collapse';
  const live = baseUnique(kind, 0, 'walk'), rest = baseUnique(kind, 0, 'dead');
  if (f >= 3 && type !== 'fade' && type !== 'burst') return grounded(rest); // 21/12: el cadáver, apoyado en el suelo
  const H = live.height, W = live.width, cx = W / 2, cy = H / 2;
  switch (type) {
    case 'fall': case 'tumble': { // cae dando vueltas
      const rot = type === 'fall' ? [0, 2, 2][f] : [1, 2, 3][f];
      const drop = [1, 3, 5][f];
      return framed(live, f, drop, (x, y) => (rot === 0 ? [x, y] : rot === 1 ? [Math.round(cx - (y - cy)), Math.round(cy + (x - cx))] : rot === 2 ? [W - 1 - x, H - 1 - y] : [Math.round(cx + (y - cy)), Math.round(cy - (x - cx))]));
    }
    case 'collapse': { // se le doblan las patas y cae de lado
      if (f === 0) return tint(framed(live, -2, 1), (r, g, b) => [Math.min(255, r + 40), g, b, 255]);
      // se encoge hacia el suelo (cada fila baja en proporción) y se ladea
      const k = f === 1 ? 0.7 : 0.45;
      return framed(live, f === 1 ? -1 : -2, 0, (x, y) => [x + (f === 2 && y < H / 2 ? 1 : 0), Math.round(H - 1 - (H - 1 - y) * k)]);
    }
    case 'sink': { const d = [4, 9, 14][f]; return framed(live, 0, d, (x, y) => (y + d > H - 4 && y < H - 4 ? null : [x, y])); }
    case 'melt': { // se derrite y gotea
      const t = (f + 1) / 4;
      return framed(live, 0, 0, (x, y) => { const drop = Math.round(t * (H - y) * (0.5 + hash(x, 7, 3) * 0.7)); return [x + (hash(x, y, 1) > 0.8 ? 1 : 0), Math.min(H - 1, y + drop)]; });
    }
    case 'shatter': { // se parte en trozos que caen y se separan
      const t = (f + 1) * 1.2;
      const c = framed(live, 0, 0, (x, y) => { const bx = Math.floor(x / 4), by = Math.floor(y / 4); const vx = (hash(bx, by, 5) - 0.5) * 2 + (bx * 4 + 2 - cx) / 6, vy = hash(bx, by, 9) * 1.5; /* cada trozo de 4×4 se mueve entero */ const ox = Math.round(vx * t), oy = Math.round(vy * t + 0.3 * t * t); return [x + ox, Math.min(H - 1, y + oy)]; });
      return dots(c, [0, 1, 2, 3, 4, 5].map((i) => [PAD.x + Math.round(cx + (hash(i, f, 3) - 0.5) * W), PAD.top + Math.round(H - 2 - hash(i, f, 4) * 6 * (3 - f)), i % 2 ? PAL.stone3 : PAL.stone2] as [number, number, string]));
    }
    case 'fade': { // se deshace hacia arriba
      const t = (f + 1) / 4;
      return framed(live, 0, -Math.round(t * 5), (x, y) => (hash(x, y, 13) < t * 1.05 ? null : [x + (hash(x, y, 2) > 0.7 ? Math.round(t * 2) : 0), y - Math.round(hash(x, 3, y) * t * 4)]));
    }
    case 'burst': { // estalla en chispas y queda ceniza
      if (f === 0) return tint(framed(live), (r, g, b) => (isOutline(r, g, b) ? [r, g, b, 255] : [255, Math.min(255, g + 60), Math.min(255, b + 80), 255]));
      const t = f * 3.2;
      const c = framed(live, 0, 0, (x, y) => (hash(x, y, 21) > (f === 3 ? 0.05 : 0.45) ? null : [Math.round(x + (x - cx) * t * 0.35), Math.round(y + (y - cy) * t * 0.35)]));
      if (f === 3) dots(c, [[PAD.x + Math.round(cx) - 2, PAD.top + H - 2, PAL.stone1], [PAD.x + Math.round(cx), PAD.top + H - 2, PAL.stone2], [PAD.x + Math.round(cx) + 1, PAD.top + H - 3, PAL.fire1]]);
      return c;
    }
  }
  return grounded(rest);
}
/** Ataque en 3 tiempos: preparación (hacia atrás), golpe (exagerado, hacia delante) y recuperación. */
function attackFrame(kind: string, f: number): Canvas {
  const fly = FLYING.has(kind);
  if (f === 0) return kind === 'magma_elemental' ? framed(baseUnique(kind, 0, 'windup')) : framed(baseUnique(kind, 1, 'windup'), -3, fly ? -4 : 0);
  if (f === 1) {
    // 21/12: sin estela de puntos (se veían como píxeles sueltos)
    return framed(baseUnique(kind, 0, 'attack'), kind === 'magma_elemental' ? 0 : 3, kind === 'bat' ? 5 : fly ? 2 : 0);
  }
  return framed(baseUnique(kind, 2, 'walk'), 1, 0);
}
/** Daño en 2 tiempos: destello blanco breve y retroceso (sin teñir de rojo). */
function hurtFrame(kind: string, f: number): Canvas {
  const live = baseUnique(kind, 0, 'walk');
  if (f === 0) return tint(framed(live), (r, g, b) => (isOutline(r, g, b) ? [r, g, b, 255] : [255, 246, 228, 255]));
  return framed(live, -3, FLYING.has(kind) ? -2 : 0); // 21/12: sin chispas sueltas
}
/** Criatura con dibujo propio. Poses: walk (4), attack (3: preparación, golpe, recuperación), hurt (2: destello y retroceso), dying (4), dead (cadáver). */
export function drawUniqueBeast(kind: string, frame: number, pose: BeastPose = 'walk', hurt = false): Canvas {
  if (pose === 'attack') return attackFrame(kind, frame === 0 ? 1 : frame); // por defecto, el golpe
  if (pose === 'windup') return attackFrame(kind, 0);
  if (pose === 'hurt') return hurtFrame(kind, hurt && frame === 0 ? 1 : frame);
  if (pose === 'dying') return deathFrame(kind, frame);
  if (pose === 'dead') return deathFrame(kind, 3);
  return framed(baseUnique(kind, frame, 'walk'));
}
/** Secuencias para animar: fotogramas de cada pose. */
export const UNIQUE_SEQ = { walk: 4, attack: 3, hurt: 2, dying: 4 } as const;
export function uniqueFrame(kind: string, pose: keyof typeof UNIQUE_SEQ, f: number): Canvas {
  if (pose === 'attack') return attackFrame(kind, f);
  if (pose === 'hurt') return hurtFrame(kind, f);
  if (pose === 'dying') return deathFrame(kind, f);
  return framed(baseUnique(kind, f, 'walk'));
}

/** Murciélago: 3 fotogramas de aleteo. */
export function drawBat(frame: number, hurt = false, kind = 'bat'): Canvas {
  const f = FLYER_SPECS[kind] ?? FLYER_SPECS.bat;
  const p = new Pix(22, 16);
  const body = hurt ? PAL.threat2 : f.body;
  const wing = hurt ? PAL.threat1 : f.wing;
  const wingL = f.wingLight;
  p.rect(9, 6, 4, 5, body);
  p.rect(9, 5, 1, 1, body);
  p.rect(12, 5, 1, 1, body);
  p.px(10, 7, f.eye);
  p.px(11, 7, f.eye);
  if (f.beak) { p.px(10, 9, f.beak); p.px(11, 9, f.beak); p.px(11, 10, f.beak); } else p.px(10, 9, PAL.bone3);
  const up = frame === 0, mid = frame === 1;
  for (let i = 0; i < 8; i++) {
    const yy = up ? 6 - Math.floor(i / 2) : mid ? 7 : 7 + Math.floor(i / 3);
    const hgt = up ? 2 + (i % 3 === 0 ? 1 : 0) : mid ? 2 : 2 + (i % 2);
    p.rect(8 - i, yy, 1, hgt, i % 3 === 0 ? wingL : wing);
    p.rect(13 + i, yy, 1, hgt, i % 3 === 0 ? wingL : wing);
  }
  p.outline();
  return p.c;
}

// ── Escenario isométrico ─────────────────────────────────────────────

export const TILE_W = 32;
export const TILE_H = 16;
export const WALL_H = 22;

function inDiamond(x: number, y: number, w = TILE_W, h = TILE_H): boolean {
  const dx = Math.abs(x + 0.5 - w / 2) / (w / 2);
  const dy = Math.abs(y + 0.5 - h / 2) / (h / 2);
  return dx + dy <= 1;
}

function stoneColor(n: number): string {
  if (n < 0.15) return PAL.stone1;
  if (n < 0.7) return PAL.stone2;
  if (n < 0.93) return PAL.stone3;
  return PAL.stone4;
}

export function drawFloor(variant: number): Canvas {
  const p = new Pix(TILE_W, TILE_H);
  for (let y = 0; y < TILE_H; y++) {
    for (let x = 0; x < TILE_W; x++) {
      if (!inDiamond(x, y)) continue;
      const a = (x / 16 + y / 8) / 2;
      const b = (x / 16 - y / 8) / 2 + 0.5;
      const seam = Math.abs(a - 0.5) < 0.035 || Math.abs(b - 0.5) < 0.035;
      const edge = a < 0.06 || b < 0.06 || a > 0.96 || b > 0.96;
      const stone = (a > 0.5 ? 1 : 0) + (b > 0.5 ? 2 : 0);
      const n = hash(x, y, variant * 7 + stone);
      let col = stoneColor(n * 0.6 + hash(stone, variant, 3) * 0.4);
      if (seam || edge) col = PAL.stone1;
      if (!seam && variant === 2 && stone === 1 && n > 0.55) col = n > 0.8 ? PAL.moss2 : PAL.moss1;
      if (!seam && variant === 3 && Math.abs(a - b + 0.1) < 0.03 && stone === 3) col = PAL.stone0;
      p.px(x, y, col);
    }
  }
  return p.c;
}

interface BlockOpts {
  height: number;
  top: (x: number, y: number) => string;
  left: (u: number, v: number) => string;
  right: (u: number, v: number) => string;
}

function drawBlock(o: BlockOpts): Canvas {
  const H = o.height;
  const p = new Pix(TILE_W, TILE_H + H);
  for (let x = 0; x < TILE_W; x++) {
    const topEdge = x < 16 ? 8 + x * 0.5 : 16 - (x - 16) * 0.5;
    for (let y = 0; y < TILE_H + H; y++) {
      if (inDiamond(x, y)) {
        p.px(x, y, o.top(x, y));
      } else if (y >= Math.floor(topEdge) && y < topEdge + H) {
        const v = y - Math.floor(topEdge);
        if (x < 16) p.px(x, y, o.left(x, v));
        else p.px(x, y, o.right(x - 16, v));
      }
    }
  }
  return p.c;
}

function brick(u: number, v: number, light: string, mid: string, dark: string, mortar: string, seed: number) {
  const row = Math.floor(v / 5);
  if (v % 5 === 4) return mortar;
  if ((u + (row % 2) * 4) % 8 === 0) return mortar;
  const n = hash(Math.floor((u + (row % 2) * 4) / 8), row, seed);
  return n < 0.25 ? dark : n > 0.85 ? light : mid;
}

export function drawWall(variant: number): Canvas {
  return drawBlock({
    height: WALL_H,
    top: (x, y) => {
      const n = hash(x, y, 91 + variant);
      return n > 0.85 ? PAL.stone5 : n < 0.2 ? PAL.stone3 : PAL.stone4;
    },
    left: (u, v) => {
      const c = brick(u, v, PAL.stone4, PAL.stone3, PAL.stone2, PAL.stone1, variant * 13);
      if (variant === 1 && v > WALL_H - 6 && hash(u, v, 5) > 0.6) return PAL.moss1;
      return v === WALL_H - 1 ? PAL.stone1 : c;
    },
    right: (u, v) => {
      const c = brick(u, v, PAL.stone3, PAL.stone2, PAL.stone1, PAL.stone0, variant * 17 + 1);
      return v === WALL_H - 1 ? PAL.stone0 : c;
    },
  });
}

export function drawDoor(): Canvas {
  const wood = (u: number, v: number, base: string) => {
    if (v === 3 || v === 14) return PAL.steel1;
    if (u % 4 === 0) return PAL.earth0;
    return hash(u, v, 77) > 0.85 ? shade(base, 0.15) : base;
  };
  return drawBlock({
    height: WALL_H - 2,
    top: () => PAL.earth2,
    left: (u, v) => (u === 8 && v === 9 ? PAL.gold2 : wood(u, v, PAL.earth2)),
    right: (u, v) => wood(u, v, PAL.earth1),
  });
}

export function drawPillar(): Canvas {
  const H = 34;
  const p = new Pix(TILE_W, TILE_H + H);
  const cx = 16;
  // base
  for (let y = 0; y < TILE_H; y++) for (let x = 6; x < 26; x++) if (inDiamond(x - 6, y + 2, 20, 12)) p.px(x, y + H - 2, PAL.stone2);
  for (let y = 4; y < H + 8; y++) {
    for (let x = cx - 6; x <= cx + 6; x++) {
      const t = (x - (cx - 6)) / 12;
      const ring = y % 9 === 0;
      let col = t < 0.25 ? PAL.stone4 : t < 0.6 ? PAL.stone3 : t < 0.85 ? PAL.stone2 : PAL.stone1;
      if (ring) col = PAL.stone1;
      if (hash(x, y, 4) > 0.94) col = PAL.stone1;
      p.px(x, y, col);
    }
  }
  for (let x = cx - 7; x <= cx + 7; x++) {
    p.px(x, 3, PAL.stone5);
    p.px(x, 4, PAL.stone4);
  }
  p.outline(PAL.stone0);
  return p.c;
}

export function drawTrap(armed: boolean): Canvas {
  const p = new Pix(TILE_W, TILE_H);
  for (let y = 0; y < TILE_H; y++) for (let x = 0; x < TILE_W; x++) if (inDiamond(x, y)) {
    const inner = Math.abs(x + 0.5 - 16) / 12 + Math.abs(y + 0.5 - 8) / 6 <= 1;
    if (inner) p.px(x, y, hash(x, y, 9) > 0.5 ? PAL.stone1 : PAL.stone0);
  }
  const spikes: [number, number][] = [[12, 6], [19, 6], [12, 10], [19, 10], [16, 5], [16, 11], [9, 8], [22, 8]];
  for (const [x, y] of spikes) {
    if (armed) {
      p.px(x, y - 2, PAL.steel3);
      p.px(x, y - 1, PAL.steel2);
      p.px(x, y, PAL.steel1);
    } else {
      p.px(x, y, PAL.steel0);
    }
  }
  return p.c;
}

// ── Fase 7: accesos especiales, altar y trampa desarmada ──

/** Puerta cerrada con llave: madera con flejes de hierro y un cerrojo dorado bien visible. */
export function drawLockedDoor(): Canvas {
  const face = (u: number, v: number, base: string) => {
    if (v === 3 || v === 9 || v === 15) return PAL.steel1;
    if (u % 4 === 0) return PAL.earth0;
    return hash(u, v, 71) > 0.85 ? shade(base, 0.15) : base;
  };
  return drawBlock({
    height: WALL_H - 2,
    top: () => PAL.earth1,
    left: (u, v) => ((u >= 7 && u <= 9 && v >= 10 && v <= 13) ? (v === 10 || u === 8 && v === 12 ? PAL.gold3 : PAL.gold1) : face(u, v, PAL.earth2)),
    right: (u, v) => face(u, v, PAL.earth1),
  });
}

/** Rastrillo de un atajo: barrotes de hierro sobre la oscuridad. */
export function drawGate(): Canvas {
  const bars = (u: number, v: number, lit: boolean) => {
    if (v === 2 || v === 12) return lit ? PAL.steel2 : PAL.steel1;
    if (u % 3 === 1) return v === WALL_H - 3 ? PAL.steel3 : lit ? PAL.steel2 : PAL.steel1;
    return PAL.void;
  };
  return drawBlock({ height: WALL_H - 2, top: () => PAL.steel0, left: (u, v) => bars(u, v, true), right: (u, v) => bars(u, v, false) });
}

/** Marcas de un muro con secreto (se dibujan encima del muro normal): arañazos claros y una corriente de aire. */
export function drawSecretMarks(): Canvas {
  const p = new Pix(TILE_W, TILE_H + WALL_H);
  const marks: [number, number][] = [[6, 14], [7, 15], [8, 16], [6, 18], [7, 19], [8, 20], [10, 15], [10, 16], [10, 17], [10, 18], [4, 22], [5, 23], [6, 24]];
  for (const [x, y] of marks) p.px(x, y, PAL.bone2);
  for (const [x, y] of [[20, 18], [22, 17], [24, 18], [21, 21], [23, 20]] as [number, number][]) p.px(x, y, PAL.ice);
  return p.c;
}

/** Altar de piedra con dos velas y una mancha de sangre: el pacto se ve de lejos. */
export function drawAltar(used: boolean): Canvas {
  const p = new Pix(TILE_W, TILE_H + 16);
  for (let y = 0; y < TILE_H; y++) for (let x = 4; x < 28; x++) if (inDiamond(x - 4, y + 2, 24, 14)) p.px(x, y + 14, PAL.stone2);
  for (let y = 6; y < 20; y++) for (let x = 8; x < 24; x++) p.px(x, y, y === 6 ? PAL.stone5 : x < 16 ? PAL.stone4 : PAL.stone3);
  for (let x = 11; x < 21; x++) p.px(x, 7, used ? PAL.stone2 : PAL.threat1);
  if (!used) { p.px(14, 8, PAL.threat2); p.px(17, 8, PAL.threat2); }
  for (const cx of [9, 22]) {
    p.rect(cx, 2, 1, 4, PAL.bone2);
    if (!used) { p.px(cx, 1, PAL.fire2); p.px(cx, 0, PAL.fire3); }
  }
  return p.c;
}

/** Trampa desarmada o ya disparada: las púas dobladas y una marca en el suelo. */
export function drawTrapSpent(): Canvas {
  const p = new Pix(TILE_W, TILE_H);
  for (let y = 0; y < TILE_H; y++) for (let x = 0; x < TILE_W; x++) if (inDiamond(x, y)) {
    const inner = Math.abs(x + 0.5 - 16) / 12 + Math.abs(y + 0.5 - 8) / 6 <= 1;
    if (inner) p.px(x, y, hash(x, y, 9) > 0.5 ? PAL.stone2 : PAL.stone1);
  }
  for (const [x, y] of [[12, 7], [13, 8], [19, 7], [18, 8], [16, 10]] as [number, number][]) p.px(x, y, PAL.steel0);
  return p.c;
}

/** Afloramiento de roca con vetas de mineral, apoyado en la pared. Agotada: solo roca. */
export function drawVein(color: string, glint: string, depleted: boolean): Canvas {
  const p = new Pix(18, 16);
  const rock = [PAL.stone2, PAL.stone3, PAL.stone4];
  // Silueta irregular de la roca
  const rows: [number, number][] = [[7, 11], [5, 13], [4, 14], [3, 15], [2, 15], [2, 16], [1, 16], [1, 17], [1, 17], [1, 17], [2, 16], [2, 16]];
  rows.forEach(([a, b], i) => { for (let x = a; x < b; x++) p.px(x, 3 + i, rock[(x * 3 + i * 5) % 3]); });
  for (let x = 2; x < 16; x++) p.px(x, 14, PAL.stone1);
  if (!depleted) {
    for (const [x, y] of [[6, 6], [7, 7], [10, 5], [11, 6], [12, 9], [4, 10], [5, 11], [9, 11], [13, 12], [8, 9]] as const) p.px(x, y, color);
    for (const [x, y] of [[7, 6], [11, 5], [5, 10], [13, 11]] as const) p.px(x, y, glint);
  } else {
    for (const [x, y] of [[6, 7], [10, 9], [5, 11]] as const) p.px(x, y, PAL.stone1);
  }
  p.outline();
  return p.c;
}

/** Oficios, fase 3 (13/12): planta en el suelo de la mazmorra = su icono sobre un poco de tierra (cortada: solo los tallos). */
export function drawPlant(icon: string | null): Canvas {
  const p = new Pix(16, 16);
  for (const [y, a, b] of [[12, 3, 13], [13, 2, 14], [14, 3, 13]] as const) for (let x = a; x < b; x++) p.px(x, y, (x + y) % 3 ? PAL.earth1 : PAL.earth0);
  if (!icon) { for (const x of [5, 7, 9, 11]) { p.px(x, 11, PAL.moss1); p.px(x, 10, PAL.moss0); } }
  p.outline();
  if (icon) p.c.getContext('2d')!.drawImage(drawIcon(icon), 2, 0);
  return p.c;
}

export function drawChest(kind: 'common' | 'rich' | 'boss', open: boolean): Canvas {
  const p = new Pix(20, 18);
  const wood = kind === 'boss' ? PAL.magic1 : kind === 'rich' ? PAL.threat1 : PAL.earth2;
  const woodD = shade(wood, -0.35);
  const band = kind === 'common' ? PAL.steel1 : PAL.gold2;
  // cuerpo
  p.rect(3, 9, 14, 7, wood);
  p.rect(3, 15, 14, 1, woodD);
  p.rect(15, 9, 2, 7, woodD);
  p.rect(5, 9, 1, 7, band);
  p.rect(14, 9, 1, 7, band);
  if (open) {
    p.rect(3, 4, 14, 4, woodD);
    p.rect(4, 5, 12, 2, shade(wood, -0.55));
    p.rect(4, 8, 12, 1, PAL.gold3);
    p.px(7, 7, PAL.gold3);
    p.px(11, 7, PAL.gold2);
    p.px(9, 6, PAL.gold3);
    p.rect(3, 8, 14, 1, PAL.gold2);
  } else {
    p.rect(3, 5, 14, 4, shade(wood, 0.1));
    p.rect(4, 4, 12, 1, shade(wood, 0.1));
    p.rect(3, 8, 14, 1, band);
    p.rect(5, 4, 1, 5, band);
    p.rect(14, 4, 1, 5, band);
    p.rect(9, 8, 2, 3, PAL.gold2);
    p.px(9, 10, PAL.outline);
  }
  p.outline();
  return p.c;
}

export function drawTorch(frame: number): Canvas {
  const p = new Pix(8, 16);
  p.rect(3, 9, 2, 6, PAL.earth2);
  p.rect(2, 9, 4, 1, PAL.steel1);
  const flick = [0, 1, -1][frame % 3];
  p.rect(2, 5, 4, 4, PAL.fire1);
  p.rect(3 + (flick > 0 ? 1 : 0), 3, 2, 3, PAL.fire2);
  p.px(3 + flick, 2, PAL.fire2);
  p.rect(3, 6, 2, 3, PAL.fire3);
  p.outline(PAL.fire0);
  return p.c;
}

/** Decorado alto (de pie): se ordena en profundidad con los personajes. */
export const TALL_DECOR = new Set(['barrel', 'stake', 'crate', 'banner', 'cage', 'statue', 'coffin', 'brazier', 'crystal', 'urn', 'candles']);

export function drawDecor(kind: string): Canvas {
  if (!['bones', 'skull', 'barrel', 'rubble'].includes(kind)) return drawDecorExtra(kind);
  const p = new Pix(16, 14);
  if (kind === 'bones') {
    p.rect(3, 10, 8, 1, PAL.bone2);
    p.px(2, 9, PAL.bone2); p.px(2, 11, PAL.bone2); p.px(11, 9, PAL.bone2); p.px(11, 11, PAL.bone2);
    p.rect(6, 8, 1, 5, PAL.bone1);
    p.rect(9, 12, 4, 1, PAL.bone1);
  } else if (kind === 'skull') {
    p.rect(5, 7, 6, 5, PAL.bone2);
    p.rect(6, 12, 4, 1, PAL.bone1);
    p.px(6, 9, PAL.outline); p.px(9, 9, PAL.outline);
    p.rect(10, 7, 1, 5, PAL.bone1);
  } else if (kind === 'barrel') {
    p.rect(4, 2, 8, 11, PAL.earth2);
    p.rect(4, 2, 8, 1, PAL.earth3);
    p.rect(4, 4, 8, 1, PAL.steel1);
    p.rect(4, 10, 8, 1, PAL.steel1);
    p.rect(10, 2, 2, 11, PAL.earth1);
  } else {
    p.rect(3, 10, 4, 3, PAL.stone3);
    p.rect(8, 9, 3, 4, PAL.stone2);
    p.rect(11, 11, 3, 2, PAL.stone4);
  }
  p.outline();
  return p.c;
}

export function drawPortal(frame: number): Canvas {
  const W = 28, H = 40;
  const p = new Pix(W, H);
  const cx = W / 2, cy = H / 2;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = (x + 0.5 - cx) / (W / 2 - 1);
      const dy = (y + 0.5 - cy) / (H / 2 - 1);
      const r = Math.sqrt(dx * dx + dy * dy);
      if (r > 1) continue;
      const ang = Math.atan2(dy, dx);
      const swirl = Math.sin(ang * 3 + r * 9 - frame * (Math.PI / 3));
      let col: string;
      if (r > 0.86) col = PAL.magic2;
      else if (r > 0.78) col = PAL.magic3;
      else if (swirl > 0.55) col = PAL.magic3;
      else if (swirl > -0.1) col = PAL.magic2;
      else if (r < 0.3) col = '#f3e6ff';
      else col = PAL.magic1;
      p.px(x, y, col);
    }
  }
  p.outline(PAL.magic0);
  return p.c;
}

export function drawShadow(w = 14, h = 6): Canvas {
  const [c, ctx] = canvas(w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

export function drawGlow(size: number, color: string): Canvas {
  const [c, ctx] = canvas(size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

export function drawBag(): Canvas {
  const p = new Pix(12, 12);
  p.rect(3, 4, 6, 7, PAL.earth2);
  p.rect(2, 6, 8, 4, PAL.earth2);
  p.rect(8, 5, 2, 6, PAL.earth1);
  p.rect(4, 2, 4, 2, PAL.earth3);
  p.rect(4, 4, 4, 1, PAL.gold1);
  p.px(4, 6, PAL.earth3);
  p.outline();
  return p.c;
}

/** Cadenas y grilletes en el suelo, para los prisioneros. */
export function drawChains(): Canvas {
  const p = new Pix(28, 10);
  // Argolla clavada al suelo y dos tramos de cadena
  p.rect(12, 6, 4, 3, PAL.stone2);
  p.rect(13, 7, 2, 1, PAL.stone4);
  for (let i = 0; i < 5; i++) { p.rect(2 + i * 2, 4 + (i % 2), 2, 1, i % 2 ? PAL.steel1 : PAL.steel2); p.rect(16 + i * 2, 4 + ((i + 1) % 2), 2, 1, i % 2 ? PAL.steel1 : PAL.steel2); }
  p.rect(0, 2, 3, 3, PAL.steel2); p.px(1, 3, PAL.outline);
  p.rect(25, 2, 3, 3, PAL.steel2); p.px(26, 3, PAL.outline);
  p.outline();
  return p.c;
}


// ── Iconos de objetos (12x12, con contorno automático) ───────────────

const ICON_SHAPES: Record<string, string[]> = {
  // Oficios, fase 3 (13/12): hoz y plantas nuevas de Recolección
  skinning_knife: ['............', '.........ha.', '........haA.', '.......haA..', '......haA...', '.....haA....', '....bA......', '...bB.......', '..bB........', '.bB.........', '............', '............'],
  raw_meat: ['............', '....aaaa....', '..aahhaaa...', '.aahhaaaaa..', '.aaaaagaaaA.', '.aaagggaaaA.', '..aaaggaaAA.', '...aaaaaAA..', '....AAAAA...', '............', '............', '............'],
  wolf_fang: ['............', '....aaa.....', '....ahaa....', '.....haa....', '.....haA....', '......aA....', '......aA....', '.......A....', '............', '............', '............', '............'],
  crow_feather: ['..........a.', '.........aa.', '........aha.', '.......aha..', '......aha...', '.....aha....', '....aaa.....', '...aaA......', '..aAA.......', '..b.........', '.b..........', '............'],
  rat_hide: ['............', '..a......a..', '..aaaaaaaa..', '..ahaaaaaa..', '..aaaaagaa..', '..aaaagaaa..', '..aaaaaaaA..', '..aaaaaaaA..', '..aAAAAAAA..', '.a........A.', '............', '............'],
  worm_mucus: ['............', '.....a......', '....aha.....', '...ahhaa....', '...aaaaa....', '..aahaaaA...', '..aaaaaaA...', '..aaaaaAA...', '...AAAAA....', '............', '............', '............'],
  slimy_hide: ['............', '..aaaaaaaa..', '.aahaaagaaa.', '.aaaaaaaaaa.', '.aagaaaahaa.', '.aaaaaaaaaA.', '.aaahaaaaaA.', '.aaaaaagaAA.', '..AAAAAAAA..', '..h....h....', '............', '............'],
  hellhound_hide: ['............', '.a........a.', '.aaaaaaaaaa.', '.ahaagaaaaa.', '.aaaaaaagaa.', '.aagaaaaaaA.', '.aaaaaahaaA.', '.aaaaaaaaAA.', '.aAAAAAAAAA.', 'a..........A', '............', '............'],
  ember_scales: ['............', '....a..a....', '...aha.aha..', '...aAa.aAa..', '.a..aha..a..', 'aha.aAa.aha.', 'aAa..a..aAa.', '.a..aha..a..', '....aAa.....', '.....a......', '............', '............'],
  sulfur_pelt: ['............', '.a........a.', '.aaaaaaaaaa.', '.ahaaaagaaa.', '.aagaaaaaga.', '.aaaaahaaaA.', '.agaaaaagaA.', '.aaaagaaaAA.', '.aAAAAAAAAA.', 'a..........A', '............', '............'],
  sickle_rusty: ['....aaaa....', '..aah...a...', '.ah......a..', '.a........a.', '..........a.', '.........aA.', '........bA..', '.......bB...', '......bB....', '.....bB.....', '....bB......', '............'],
  ossuary_moss: ['............', '............', '....aaaa....', '..aahaaaa...', '.aahaagaaaA.', '.aaaaaaagaA.', 'aaagaaaaaaAA', 'AaaaaaaaaAAA', '.AAAAAAAAAA.', '............', '............', '............'],
  grave_lily: ['....h..h....', '...hah.hah..', '....aaaa....', '...ahaaha...', '....aAAa....', '.....gg.....', '.....g......', '....gg..gg..', '..gg.g.gg...', '.....g......', '.....g......', '.....G......'],
  sulfur_root: ['.....aa.....', '....aAAa....', '....aAa.....', '...aAa......', '..aAaaa.....', '..aA..aa....', '.aA....aa...', '.a......a...', 'aA.......a..', 'a.........a.', '............', '............'],
  ash_flower: ['............', '.....gg.....', '...g.hh.g...', '..ghhaahhg..', '...haaaah...', '..ghaaaahg..', '...ghhhhg...', '.....bb.....', '.....b......', '....bb......', '.....b......', '............'],
  // Landing (23/12): Forja, Misiones y Bastión con volumen, como el resto de iconos
  m_forge: ['............', '.....oyyo...', '..hhhhhhhhh.', 'hhaaaaaaaaA.', '.aaaaaaaaAA.', '...AaaaAA...', '....haaA....', '....haaA....', '...haaaAA...', '..eebbbbbB..', '..ebBbbBbB..', '............'],
  m_quest: ['............', '..hhhhhhhh..', '.hAaaaaaaAh.', '..AaaaaaaA..', '...hbbbba...', '...haaaaa...', '...hbbbaa...', '...haaaaa...', '...hbbrRa...', '..hhhrRRRh..', '.hAaarRRaAh.', '............'],
  m_bastion: ['.....grr....', '.....gr.....', '....h.a.A...', '....haaaA...', '.h.ahayaA.A.', '.haahayaAaA.', '.hyahaaaAyA.', '.haahabbAaA.', '.haahbBBAaA.', '.haahbBBAaA.', '.AAAABBBAAA.', '............'],
  sword: ['............', '..........w.', '.........wa.', '........wa..', '.......wa...', '......wa....', '..g..wa.....', '...gwa......', '...Bg.......', '..B..g......', '.B..........', '............'],
  axe: ['............', '......aaa...', '.....aaaaa..', '....bBwaaaa.', '....bB.waaa.', '....bB..aa..', '....bB......', '....bB......', '....bB......', '....bB......', '....gg......', '............'],
  staff: ['............', '......ha....', '.....haaa...', '.....aaaA...', '......AA....', '......bB....', '.....bB.....', '.....bB.....', '....bB......', '....bB......', '...bB.......', '............'],
  dagger: ['............', '............', '........w...', '.......wa...', '......wa....', '.....wa.....', '...g.a......', '....g.......', '...B.g......', '..B.........', '............', '............'],
  shield: ['............', '..gggggggg..', '..gaaaaaAg..', '..gaaaaaAg..', '..gaaggaAg..', '..gaaggaAg..', '..gaaaaaAg..', '...gaaaAg...', '....gaAg....', '.....gg.....', '............', '............'],
  tome: ['............', '...AAAAAAA..', '..Aaaaaaaw..', '..Aaagaaaw..', '..Aaggga.w..', '..Aaagaaaw..', '..Aaaaaaaw..', '..Aaaaaaaw..', '..AAAAAAAw..', '...wwwwwww..', '............', '............'],
  hood: ['............', '....aaaa....', '...aaaaaa...', '..aaAkkAaa..', '..aaAkkkAa..', '..aAkkkkAa..', '..aAkkkkAa..', '..aaAkkAaa..', '..aaaaaaaa..', '...aaaaaa...', '............', '............'],
  helm: ['............', '....aaaa....', '...awaaaa...', '..awaaaaaA..', '..aaaaaaaA..', '..aakkkkaA..', '..aaaakaaA..', '..aa.ak.aA..', '..aA.aA.aA..', '............', '............', '............'],
  hat: ['............', '........a...', '.......aa...', '......aaA...', '.....aaaA...', '.....aaaA...', '....aaaaaA..', '....ggggg...', '..aaaaaaaaA.', '...AAAAAAA..', '............', '............'],
  tunic: ['............', '...aa..aa...', '..aaawwaaa..', '.aaaaaaaaaA.', '.aa.aaaa.aA.', '....aaaaA...', '....aaaaA...', '....ggggg...', '....aaaaA...', '....aaaaA...', '............', '............'],
  robe: ['............', '....a..a....', '...aaaaaa...', '..aaagaaaA..', '..a.agaa.A..', '....agaaA...', '...aagaaaA..', '...aagaaaA..', '..aaagaaaaA.', '..aaaaaaaaA.', '............', '............'],
  gloves: ['............', '............', '...a.a.a....', '...a.a.a.a..', '...aaaaaaa..', '...aaaaaaA..', '..aaaaaaaA..', '..aaaaaaA...', '...AaaaaA...', '....gggg....', '....aaaa....', '............'],
  boots: ['............', '....aaaA....', '....aaaA....', '....aaaA....', '....aaaA....', '....aaaaA...', '....aaaaaaA.', '...gggggggg.', '...AAAAAAAA.', '............', '............', '............'],
  ring: ['............', '............', '.....aa.....', '....ahaa....', '....gaag....', '...g....g...', '...g....g...', '...g....g...', '....g..g....', '.....gg.....', '............', '............'],
  amulet: ['............', '..g......g..', '...g....g...', '....g..g....', '.....gg.....', '....gaag....', '...gahaag...', '...gaaaag...', '....gaag....', '.....gg.....', '............', '............'],
  potion: ['............', '.....bb.....', '.....ww.....', '.....ww.....', '....waaw....', '...wahaaw...', '...waaaaw...', '...waaaaw...', '...wAaaAw...', '....wwww....', '............', '............'],
  dust: ['............', '............', '............', '............', '............', '.....e......', '....eeE.....', '...eewEE....', '..eeeeeEE...', '.EEEEEEEEE..', '............', '............'],
  wing: ['............', '..a.........', '..aa........', '..aAa.......', '..aAaa......', '..aAAaa.....', '..aAaAaa....', '..aaAaAaa...', '...a.a.aaa..', '............', '............', '............'],
  coin: ['............', '............', '....gggg....', '...gyyyyG...', '..gyygGyyG..', '..gygGgyyG..', '..gyygGyyG..', '..gyyyyyyG..', '...gGGGGG...', '............', '............', '............'],
  sack: ['....bbbb....', '.....ee.....', '...aaaaaa...', '..aaaaaaaa..', '.aahhaaaaaA.', '.aahaagggaA.', '.aaaaagyyaA.', '.aaaaaggGaA.', '.aaaaaaaaaA.', '..AaaaaaaA..', '...AAAAAA...', '............'],
  coins1: ['............', '............', '............', '............', '............', '............', '....gggg....', '...gyyyyG...', '..gyyGyyyG..', '...gGGGGG...', '............', '............'],
  coins2: ['............', '............', '............', '.....gggg...', '....gyyyyG..', '..ggggGGGG..', '.gyyyyGgggg.', '..gGGGGyyyyG', '...gggggGGG.', '..gyyyyyyyG.', '...gGGGGGG..', '............'],
  coins3: ['............', '.....gggg...', '....gyyyyG..', '...ggGGGGg..', '..gyyyyGyyG.', '.ggGGGGgGG..', 'gyyyyGgyyyG.', '.gGGGGyyyyyG', 'ggggggGGGGG.', 'gyyyyyyyyyG.', '.gGGGGGGGG..', '............'],
  bag1: ['............', '....bbbb....', '...b....b...', '..aaaaaaaa..', '..ahhaaaaA..', '..aaaaaaaA..', '..agggggaA..', '..aaaaaaaA..', '..aaaaaaaA..', '..AAAAAAAA..', '............', '............'],
  pouch: ['............', '....bbbb....', '.....ee.....', '....aaaa....', '...aaaaaa...', '..aahaaaaA..', '..ahaaggaA..', '..aaaagyaA..', '..aaaaaaaA..', '...AaaaaA...', '....AAAA....', '............'],
  chalice: ['............', '..gggggggg..', '..gyrrrryG..', '..gyyyyyyG..', '...gyyyyG...', '....gyyG....', '.....gG.....', '.....gG.....', '....gyyG....', '...gggggG...', '............', '............'],
  gem: ['............', '............', '....aaaa....', '...ahhaaA...', '..ahaaaaAA..', '..aaaaaaAA..', '...aaaaAA...', '....aaAA....', '.....AA.....', '............', '............', '............'],
  mace: ['............', '.......aaa..', '......ahaaA.', '......aaaaA.', '.......aAA..', '......bB....', '.....bB.....', '.....bB.....', '....bB......', '....bB......', '...gg.......', '............'],
  ore: ['............', '............', '............', '....AAA.....', '...AahAA....', '..AaaahaA...', '..AaghaaaA..', '.AaaaagaaA..', '.AaaaaaaaA..', '..AAAAAAA...', '............', '............'],
  bread: ['............', '............', '............', '....aaaa....', '..aahhhhaa..', '.ahhaaaaaaA.', '.aaaaAaaAaA.', '.aAAaaAAaaA.', '..AAAAAAAA..', '...gggggg...', '............', '............'],
  skin: ['............', '.....kk.....', '.....ee.....', '....aaaa....', '...aahhaa...', '..aahhaaaA..', '..ahaaaaaA..', '..aaaaaaaA..', '..aaaaaaAA..', '...aaaAAA...', '....AAAA....', '............'],
  bandage: ['............', '............', '...aaaaaa...', '..aaaaaaaa..', '..ahaaaaaA..', '..ahaggaaA..', '..ahaggaaA..', '..ahaaaaaA..', '..aaaaaaaa.a', '...AAAAAAaa.', '............', '............'],
  splint: ['............', '..bb....bb..', '..bB....bB..', '..bBaaaabB..', '..bBaaaabB..', '..bB....bB..', '..bB....bB..', '..bBaaaabB..', '..bBaaaabB..', '..bB....bB..', '..BB....BB..', '............'],
  strap: ['............', '...aaaaaa...', '..aA....Aa..', '.aA......Aa.', '.a........a.', '.a...gg...a.', '.aA..gg..Aa.', '..aAaggaAa..', '...aaggaa...', '.....aa.....', '.....aa.....', '............'],
  medkit: ['............', '....aaaa....', '....a..a....', '.bbbbbbbbbb.', '.bBBBggBBBb.', '.bBBBggBBBb.', '.bBggggggBb.', '.bBBBggBBBb.', '.bBBBggBBBb.', '.bbbbbbbbbb.', '............', '............'],
  kit: ['............', '....aaaa....', '....a..a....', '.bbbbbbbbbb.', '.bBBBBBBBBb.', '.bBgBBBBgBb.', '.bBBBBBBBBb.', '.bBBBBBBBBb.', '.bbbbbbbbbb.', '............', '............', '............'],
  pick: ['............', '..aaaa......', '.a....aa....', '......bAa...', '.....bB..a..', '....bB....a.', '...bB......', '..bB........', '.bB.........', 'bB..........', '............', '............'],
  // ── Formas nuevas (C4, provisionales hasta que estén los iconos definitivos) ──
  spear: ['...........h', '..........ha', '.........aaA', '........bA..', '.......bB...', '......bB....', '.....bB.....', '....bB......', '...bB.......', '..bB........', '.bB.........', '............'],
  wand: ['............', '............', '.........h..', '........hah.', '.........h..', '.......bB...', '......bB....', '.....bB.....', '....bB......', '...gg.......', '............', '............'],
  orb: ['............', '............', '....AAAA....', '...AhaaaA...', '..AhhaaaaA..', '..AhaaaaaA..', '..AaaaaaAA..', '...AaaaAA...', '....AAAA....', '...gggggG...', '..gGGGGGGG..', '............'],
  torch: ['............', '.....h......', '....hah.....', '....aAa.....', '.....A......', '....bbB.....', '.....bB.....', '.....bB.....', '.....bB.....', '.....bB.....', '.....bB.....', '............'],
  lantern: ['............', '.....gg.....', '....g..g....', '....gggg....', '...gAAAAg...', '...gAhaAg...', '...gAaaAg...', '...gAAAAg...', '....gggg....', '............', '............', '............'],
  greatsword: ['...........w', '..........wa', '.........wa.', '........wa..', '.......wa...', '......wa....', '.....wa.....', '..g.wa......', '...gaG......', '...Bg.g.....', '..B.........', '.B..........'],
  crown: ['............', '............', '............', '..g..g..g...', '..gg.gg.gg..', '..gaggagg...', '..ggggggg...', '..gyyyyyG...', '..GGGGGGG...', '............', '............', '............'],
  chain: ['............', '.aa.........', 'a..a........', '.aa.aa......', '....a..a....', '.....aa.aa..', '........a..a', '.........aa.', '............', '............', '............', '............'],
  hammer: ['............', '.....aaaaa..', '.....ahaaA..', '.....aaaaA..', '......AAA...', '.......bB...', '......bB....', '.....bB.....', '....bB......', '...bB.......', '..gg........', '............'],
  // ── Fase 9: desguace y cocina ──
  ingot: ['............', '............', '............', '....hhhhh...', '...haaaaaA..', '..haaaaaaAA.', '..aaaaaaAAA.', '..AAAAAAAA..', '............', '............', '............', '............'],
  scroll: ['............', '..ghhhhhhg..', '..gaaaaaag..', '...a.AA.a...', '...aaaaaa...', '...aAAA.a...', '...aaaaaa...', '...a.AAAa...', '...aaaaaa...', '..gaaaaaag..', '..ghhhhhhg..', '............'],
  stick: ['............', '..........a.', '.........aA.', '........aA..', '.......aA...', '......aA....', '.....aA.....', '....aA......', '...aA.......', '..aA........', '.aA.........', '............'],
  scrap: ['............', '............', '..aa........', '..aAa...hh..', '...aA..haA..', '.......aA...', '....aaa.....', '...ahaAa..a.', '...aaAA..aA.', '.aA.....aA..', '.aA.........', '............'],
  meat: ['............', '............', '....aaaa....', '...ahhaaa...', '..aahaaaaA..', '..aaaaaaaA..', '..AaaaaaAA..', '...AAAAAA.e.', '.........eEe', '..........e.', '............', '............'],
  shroom: ['............', '...aaaa.....', '..ahhaaa....', '.aaaaaaaA...', '.AAAAAAAA...', '....ee..aaa.', '....eE.ahaaA', '....eE.AAAA.', '....eE...eE.', '...eeEE..eE.', '..........E.', '............'],
  bowl: ['............', '....h..h....', '.....h..h...', '....h..h....', '..gggggggg..', '.gaaaaaaaaG.', '.gaahaaaaaG.', '..gaaaaaaG..', '...gggggG...', '....GGGG....', '............', '............'],
  // ── Sprites únicos, fase 1 (11/12): curas, comida y bebida ──
  flask_round: ['............', '.....BB.....', '.....bb.....', '.....ww.....', '....wwww....', '...wahaaw...', '..wahaaaaw..', '..waaaaaaw..', '..waaaaaaw..', '...waaaAw...', '....wwww....', '............'],
  flask_tall: ['............', '.....BB.....', '.....ww.....', '....wwww....', '....wahw....', '....wahw....', '....wahw....', '....waaw....', '....waaw....', '....wAAw....', '....wwww....', '............'],
  flask_cone: ['............', '.....BB.....', '.....ww.....', '.....ww.....', '....waaw....', '....wahw....', '...wahaaw...', '...waaaaw...', '..wahaaaaw..', '..waaaaaAw..', '..wwwwwwww..', '............'],
  flask_gourd: ['.......gg...', '.....BBg....', '....waaw....', '....wahw....', '.....ww.....', '...wwaaww...', '..wahaaaaw..', '..waaaaaaw..', '..waaaaaaw..', '...waaaAw...', '....wwww....', '............'],
  salve_jar: ['............', '............', '..BBBBBBBB..', '..bbbbbbbb..', '...aaaaaa...', '..ahaagaaA..', '..ahaggaaA..', '..ahggggaA..', '..ahggggaA..', '..aaaggaaA..', '...AAAAAA...', '............'],
  pills: ['............', '........aaa.', '.......ahaa.', '......ahaaA.', '.....wwhaA..', '....whwwA...', '...whwwW....', '...wwwW.....', '....WW......', '..hh........', '.haah.......', '..hh........'],
  roll: ['............', '............', '....aaaa....', '...ahhhhA...', '..ahAAAAhA..', '..ahAkkAhA..', '..ahAkkAhA..', '..ahAAAAhA..', '...aAhhAAgg.', '....AAAAggg.', '.........g..', '............'],
  windlass: ['.....b......', '.....bB.....', '...aabBaa...', '..aA.bB.Aa..', '.aA..bB..Aa.', '.a...bB...a.', '.a...bB...a.', '.aA..bB..Aa.', '..aA.bB.Aa..', '...aabBaa...', '.....bB.gg..', '.....BB.g...'],
  parcel: ['............', '.....gg.....', '....g..g....', '..aaaagaaa..', '.ahhhhghhaA.', '.ahaaagaaaA.', '.gggggggggA.', '.aaaaagaaaA.', '.aaaaagaaaA.', '.AAAAAgAAAA.', '............', '............'],
  apple: ['............', '......B.gg..', '......Bggg..', '...aa.B.aa..', '..ahhaaaaaA.', '.ahhaaaaaaA.', '.ahaaaaaaaA.', '.aaaAaaaaaA.', '.aaaaaaAaaA.', '..aaaaaaaA..', '...AA..AA...', '............'],
  strips: ['............', '..ah........', '..aAh..ah...', '...aAh.aAh..', '...aaA..aAh.', '....aAh.aaA.', '....aaA..aAh', '.....aAh.aaA', '.....aaA..aA', '......aA..a.', '............', '............'],
  wedge: ['............', '............', '.........ha.', '.......hhaA.', '.....hhhaaA.', '...hhhaaaaA.', '.ahaaaaAaaA.', '.aaAaaaaaaA.', '.aaaaaAaaAA.', '.aAaaaaaaAA.', '.AAAAAAAAAA.', '............'],
  jug: ['............', '....hhhh....', '....aAAa....', '.....aa.....', '....aaaaa...', '...ahaaaaAA.', '..ahaaaaaA.A', '..ahaaaaaA.A', '..aaaaaaaAA.', '...aaaaaA...', '....AAAA....', '............'],
  mug: ['.....h......', '....h..h....', '.....h..h...', '..gggggggg..', '..gaaaaaaG..', '..ghaaaaaGGG', '..ghaaaaaG.G', '..gaaaaaaGGG', '..gaaaaaaG..', '...GGGGGG...', '............', '............'],
  bowl_spoon: ['.........ww.', '........ww..', '.......ww...', '..ggggwwggg.', '.gahaawaaaG.', '.gaaahaaaaG.', '..gaaaaaaG..', '...gggggG...', '....GGGG....', '............', '............', '............'],
  pot: ['....h..h....', '.....h..h...', '....h..h....', '..gggggggg..', '.GgaaaaaaGG.', '.G.gahaaaG.G', '.GGgaaaaaGGG', '...gaaaaaG..', '...ggggggG..', '....GGGGG...', '............', '............'],
  // ── Sprites únicos, fase 2 (11/12): materiales ──
  ore_round: ['............', '............', '....AAAA....', '...AaahaA...', '..AaghaaaA..', '.AaaaagaahA.', '.AahaaaaaaA.', '.AaaagahaaA.', '..AaaaaaaA..', '...AAAAAA...', '............', '............'],
  ore_spike: ['............', '......h.....', '.....hh..h..', '.....hy.hh..', '..h..hy.hy..', '..hh.AAAAA..', '..AAAaaaaaA.', '.AaaaahaaaA.', '.AaahaaaaaA.', '..AAAAAAAA..', '............', '............'],
  ingot_lumpy: ['............', '............', '............', '...hh.hhh...', '..haahaaaA..', '.haaAaaaaAA.', '.aaaaaAaaAA.', '..AAAaAAAA..', '.....AA.....', '............', '............', '............'],
  ingot_trap: ['............', '............', '....hhhh....', '...haaaaA...', '...haaaaA...', '..haaggaaA..', '..haaaaaaA..', '.haaaaaaaaA.', '.AAAAAAAAAA.', '............', '............', '............'],
  ingot_stack: ['............', '............', '....hhhh....', '...haaaaA...', '...AAAAAA...', '.hhhh.hhhh..', '.haaaAhaaaA.', '.haaaAhaaaA.', '.AAAAAAAAAA.', '............', '............', '............'],
  ingot_bar: ['............', '............', '............', '....hhhhhhh.', '...haaaaaaA.', '..haaahaaA..', '.haaaaaaA...', '.AAAAAAA....', '............', '............', '............', '............'],
  ingot_flame: ['............', '....y...y...', '...yg..yg.y.', '...g.y.g.yg.', '...hhghhghh.', '..haaaaaaaA.', '.haaraaraaAA', '.aaaaaaaaAAA', '.AAAAAAAAAA.', '............', '............', '............'],
  patches: ['............', '............', '.aaaa.......', '.ahhaa......', '.aha.gaaaa..', '.aaa.gahhaa.', '..aAgaha.aa.', '...AAgaaaaA.', '.....gaaaAA.', '......AAAA..', '............', '............'],
  hide_roll: ['............', '............', '............', '..aaaaaaAA..', '.ahhghhgAhA.', '.aaagaagAaA.', '.aaagaagAhA.', '..AAgAAgAA..', '............', '............', '............', '............'],
  pelt: ['............', '.a........a.', '.aa.aaaa.aa.', '..aaaaaaaa..', '...ahaagA...', '...ahaagA...', '...aaaagA...', '..aaaaaaaa..', '.aa.aaaa.aA.', '.a...aa...A.', '............', '............'],
  belt_coil: ['............', '............', '...aaaaa....', '..aAAAAAa...', '.aA.aaa.Aa..', '.aA.aAa.Aggg', '.aA.aaa.Ag.g', '.aAA...AAggg', '..aAAAAAa...', '...aaaaa....', '............', '............'],
  wrap: ['.....gg.....', '....gGGg....', '....haAA....', '....hAaa....', '....haAA....', '....hAaa....', '....haAA....', '....hAaa....', '....haAA....', '....gGGg....', '.....gg.....', '............'],
  plank: ['............', '............', '............', '...w........', '.aaWaaaa.a..', '.ahhhhhhhaa.', '.aaaaaaaaaA.', '.aAaaaaAaA..', '.AAAAAAAAA..', '............', '............', '............'],
  rag: ['............', '..aaaa......', '..ahaaaa....', '..ahaaaaaa..', '..aaa.aaaaA.', '..aaaaaaaAA.', '...aaaa.aA..', '....aaaaAA..', '.....aAA.a..', '......A.....', '............', '............'],
  cloth_stack: ['............', '............', '..hhhhhhhh..', '.haaaaaaaaA.', '.AAAAAAAAAA.', '.hhhhhhhhhh.', '.haaaaaaaaA.', '.AAAAAAAAAA.', '.hhhhhhhhhh.', '.AAAAAAAAAA.', '............', '............'],
  drape: ['.gggggggggg.', '..aaaaaaaa..', '..ahaaaaaA..', '..ahaaaaaA..', '..aaaaaaaA..', '..aahaaaaA..', '..aaaaaaaA..', '..a.aa.aaA..', '..a..a..aA..', '.h...h...h..', '............', '............'],
  spool: ['............', '..BBBBBBBB..', '..bbbbbbbb..', '...aaaaaa...', '...hhhhhh...', '...aaaaaa...', '...hhhhhh...', '...aaaaaa...', '..bbbbbbbb..', '..BBBBBBBBg.', '..........g.', '............'],
  shard_small: ['............', '.....h......', '....hhA.....', '....haA.....', '...hhaAA....', '...haaAA....', '...haaaA....', '...haaAA....', '....aaA.....', '....AA......', '............', '............'],
  shard_jag: ['............', '.....hA.....', '....haAA....', '....haaA....', '...haaaAA...', '...haAaaA...', '..haaaaaAA..', '..haaaAaaA..', '...haaaaA...', '....haaA....', '.....hA.....', '............'],
  cluster: ['............', '.....h......', '....ha......', '.h..haA..h..', '.ha.haA.haA.', '.haAhaAhaA..', '..haaaaaA...', '..AAAAAAA...', '............', '............', '............', '............'],
  cube: ['............', '............', '.....hh.....', '...hhhhhh...', '.hhhhhhhhhh.', '.aaaahhAAAA.', '.aaaaaAAAAA.', '.aaaaaAAAAA.', '.aaaaaAAAAA.', '...aaaAAA...', '.....aA.....', '............'],
  lumps: ['............', '............', '............', '......hh....', '.....haaA...', '..hh.aaAA...', '.haaA.AA.hh.', '.aaaA...haaA', '..AA....aaAA', '.........AA.', '............', '............'],
  goo: ['............', '............', '....hhhh....', '...haaaaA...', '..haakaakA..', '..haaaaaaA..', '..aaaaaaaA..', '..aAaaAaaA..', '..A.aA.aA...', '....A..A....', '.......A....', '............'],
  bone: ['............', '........hh..', '.......haah.', '........haA.', '.......haA..', '......haA...', '.....haA....', '....haA.....', '..hhaA......', '.haaaA......', '..hA........', '............'],
  horn: ['............', '.........gg.', '........gGG.', '.......aaA..', '......aaA...', '....aahaA...', '..aahaaA....', '.ahaaAA.....', '.aaAA.......', '.gG.........', '............', '............'],
  herbs: ['............', '..g.g..g....', '.ggggg.gg...', '..gGgggGg...', '...gGgGgg...', '....bbbb....', '....bbbB....', '....yyyy....', '....bbbB....', '....bbbB....', '.....bB.....', '............'],
  holy_cross: ['............', '.y...h...y..', '.....h......', '....hah.....', '..hhhaahh...', '..aaaaaaaA..', '..AAAaaAAA..', '....aaA.....', '....aaA.....', '....aaA.....', '....AAA.....', '............'],
  test_tube: ['............', '.........Bb.', '........wBw.', '.......wa.w.', '......wahw..', '.....wa.w...', '....wa.hw...', '...wahaw....', '...waaw.....', '...www......', '............', '............'],
  tar: ['............', '....bb......', '....bB......', '..aaaaaa....', '.ahaaaaaa...', '.aaahaaaaa..', '.aaaaaaaaaA.', '..aAaa.aAA..', '..A..a.AA...', '.....a......', '.....A......', '............'],
  inkwell: ['........hh..', '.......hh...', '......hh....', '.....hh.....', '..wwbBww....', '..waBaaw....', '.waaaaaaw...', '.wahaaaaw...', '.waaaaaaw...', '..wwwwww....', '............', '............'],
  flour_sack: ['....aaa.....', '...aaahh....', '....gg......', '...aaaaa....', '..ahhaaaA...', '..ahaaaaaA..', '..aaaaaaaA..', '..aaaaaaaA..', '..aaaaaaaA..', '...AAAAAA.hh', '.........hhh', '............'],
  pail: ['............', '..ggggggg...', '.g.......g..', '.g.......g..', '.bhhhhhhhB..', '.baaaaaaaB..', '.BbBbBbBbB..', '.bbbbbbbbB..', '.BbBbBbBbB..', '..bbbbbbB...', '..BBBBBBB...', '............'],
  cask: ['............', '............', '...aaaaaa...', '..aAAAAAAa..', '.aaaaaaaaaa.', '.ggggggggggG', '.aahaaaaaaA.', '.aahaaaaaaA.', '.ggggggggggG', '.aaaaaaaaaA.', '..AAAAAAAA..', '............'],
  // ── Sprites únicos, fase 3 (11/12): armas y armaduras (una forma por objeto) ──
  rusty_sword: ['............', '..........w.', '.........wa.', '........wr..', '.......wa...', '......wr....', '...g.wa.....', '....g.......', '...B.g......', '..b.........', '.g..........', '............'],
  recruit_sword: ['............', '..........w.', '.........w..', '........w...', '.......w....', '......w.....', '...g.w......', '....g.......', '...B.g......', '..b.........', '.g..........', '............'],
  short_sword: ['............', '..........w.', '.........wa.', '........wa..', '.......wa...', '....g.wa....', '.....g......', '....B.g.....', '...b........', '..g.........', '............', '............'],
  iron_sword: ['............', '..........w.', '.........wa.', '........wa..', '.......wa...', '......wa....', '.....wa.....', '..g.wa......', '...g........', '..B.g.......', '.b..........', 'g...........'],
  tempered_sword: ['............', '..........w.', '.........wa.', '........wh..', '.......wh...', '......wh....', '.....wh.....', '..g.wa......', '...g........', '..B.g.......', '.b..........', 'y...........'],
  knight_sword: ['............', '..........w.', '.........wa.', '........wh..', '.......wh...', '......wh....', '.....wh.....', 'g...wh......', '.g.wa.......', '..g.........', '.B.g........', 'b...g.......'],
  sepulchral_sword: ['............', '..........w.', '.........wa.', '........wa..', '.......wa...', '......wa....', '.....wa.....', '..g.wa......', '..ggg.......', '..B.g.......', '.b..........', 'e...........'],
  silver_forged_sword: ['............', '..........w.', '.........wa.', '........wa..', '.......wa...', '......wa....', '.....wa.....', '....wa......', '.g.wa.......', '.ggg........', '.Bgg........', 'b...........'],
  gravewarden_blade: ['............', '..........w.', '.........wa.', '........wa..', '.......waA..', '......waA...', '.....waA....', '....waA.....', '.g.waA......', '..g.A.......', '.B.g........', 'b...........'],
  dukes_rapier: ['............', '..........w.', '.........w..', '........w...', '.......w....', '......w.....', '.....w......', '....w.......', '.g.w........', '.ggg........', '.Bgg........', 'b...........'],
  dread_blade: ['............', '..........w.', '........wwa.', '........wa..', '......wwa...', '......wa....', '....wwa.....', '.Gg.wa......', '...g........', '..B.gG......', '.b..........', 'e...........'],
  hellforged_blade: ['............', '..........y.', '.........ya.', '........wa..', '.......waA..', '......waA...', '.....waA....', '.Gg.waA.....', '...g.A......', '..B.gG......', '.b..........', 'g...........'],
  obsidian_sword: ['............', '..........w.', '........wwa.', '........wa..', '......wwa...', '......wa....', '....wwa.....', '..g.wa......', '..ggg.......', '..B.g.......', '.b..........', 'g...........'],
  obsidian_greatblade: ['............', '..........w.', '........wwa.', '........wa..', '......wwaA..', '......waA...', '....wwaA....', 'g...waA.....', '.gwwaA......', '..g.A.......', '.B.g........', 'b...g.......'],
  jailer_greatsword: ['............', '..........w.', '.........wa.', '........wa..', '.......waA..', '......waA...', '.....waA....', '....waA.....', '...waA......', 'g.waA.......', '.g.A........', 'B.g.........'],
  throne_greatsword: ['............', '..........y.', '.........ya.', '........wa..', '.......waA..', '......waA...', '.....waA....', '....waA.....', '...waA......', 'g.waA.......', '.g.A........', 'B.gG........'],
  bone_dagger: ['............', '..........w.', '.........wa.', '........wa..', '.......wa...', '......g.....', '.....B......', '....b.......', '..ee........', '..ee........', '............', '............'],
  keen_dagger: ['............', '..........w.', '.........w..', '........w...', '.....g.w....', '......g.....', '.....B.g....', '....b.......', '...g........', '............', '............', '............'],
  parry_dagger: ['............', '..........w.', '.........wa.', '....g...wa..', '.....g.wa...', '......g.....', '.....B.g....', '....g...g...', '............', '............', '............', '............'],
  umbral_ritual_dagger: ['............', '..........w.', '.........wa.', '........wr..', '.....g.wa...', '.....ggg....', '.....B.g....', '....b.......', '..gy........', '...g........', '............', '............'],
  battle_axe: ['............', '....bB.aaa..', '....bBaaaaa.', '....bwaaaaa.', '....bw.aaa..', '....bw..a...', '....bB......', '....bB......', '....bB......', '....bB......', '....gg......', '............'],
  tempered_axe: ['............', '....baaa....', '....baaaa...', '....bwaaa...', '....bw.aA...', '....bB......', '....bB......', '....bB......', '....bB......', '....bB......', '....gg......', '............'],
  executioner_axe: ['............', '....baaaaa..', '....baaaaa..', '....bwaaaa..', '....bwaaaa..', '....bwAAAA..', '....bB......', '....bB......', '....bB......', '....bB......', '....gg......', '............'],
  headsman_axe: ['............', '....baaaa...', '....baaaaa..', '....bwaaaaa.', '....bwaaaaa.', '....bw.aaaa.', '....bw...aa.', '....bB......', '....bB......', '....bB......', '....gg......', '............'],
  chain_axe: ['............', '....bBa.a...', '....baaaaa..', '....bwaaaa..', '...Gbwaaa...', '..G.bw.a.a..', '...GbB......', '..G.bB......', '....bB......', '....bB......', '....gg......', '............'],
  bonereaver: ['............', '...eeB...a..', '...ebB.aaa..', '....bBaaaa..', '....bwaaaa..', '....bw.aaa..', '....bw...a..', '....bB......', '....bB......', '....bB......', '....gg......', '............'],
  requiem_axe: ['............', '...eeaaa....', '...ebaaaa...', '....bwaaaa..', '....bw.aaa..', '....bw..aa..', '....bw...a..', '....bB......', '....bB......', '....bB......', '....gg......', '............'],
  sulfur_greataxe: ['....bB......', '..a.bBa.....', '..aabaa.....', '..aaaaa.....', '..aabaa.....', '..a.bBa.....', '....bB......', '....bB......', '....bB......', '....bB......', '....gg......', '............'],
  iron_mace: ['.......aaa..', '......aahaa.', '......aaaaA.', '......aaaaA.', '.......AAA..', '.......B....', '......b.....', '.....B......', '....b.......', '...B........', '..b.........', '.B..........'],
  war_mace: ['......a.a.a.', '......aaaaa.', '.......aha..', '......aaaaa.', '......a.a.a.', '.......B....', '......b.....', '.....B......', '....b.......', '...B........', '..b.........', '.B..........'],
  blessed_mace: ['......a...a.', '.......aya..', '.......yyy..', '.......aya..', '......a...a.', '.......B....', '......b.....', '.....B......', '....b.......', '...B........', '..b.........', '.B..........'],
  blood_mace: ['........a...', '.......aaa..', '......aahaA.', '.......aAA..', '.......rAr..', '.......B....', '......b.....', '.....B......', '....b.......', '...B........', '..b.........', '.B..........'],
  ignaroth_hammer: ['......aaaaa.', '......ahaaA.', '......aaaaA.', '.......AAA..', '............', '.......B....', '......b.....', '.....g......', '....g.......', '...B........', '..b.........', '.B..........'],
  guard_spear: ['..........h.', '.........ha.', '........haA.', '........aA..', '.......B....', '....ggb.....', '.....g......', '....b.......', '...B........', '..b.........', '.B..........', 'b...........'],
  femur_spear: ['.........ee.', '........eEe.', '.........eE.', '........e...', '.......B....', '......b.....', '.....B......', '....b.......', '...B........', '..b.........', '.B..........', 'b...........'],
  drowned_trident: ['......h.h.h.', '......a.a.a.', '......aaaaa.', '........a...', '.......B....', '......b.....', '....GG......', '....G.......', '...B........', '..b.........', '.B..........', 'b...........'],
  recruit_staff: ['......hh....', '.....haaA...', '......AA....', '............', '......b.....', '......b.....', '.....b......', '.....b......', '....b.......', '....b.......', '...b........', '...b........'],
  apprentice_staff: ['......hh....', '.....haaa...', '.....aaaA...', '......AA....', '......b.....', '......b.....', '.....b......', '.....b......', '....b.......', '....b.......', '...b........', '...b........'],
  ash_staff: ['.....h.h....', '......a.a...', '......aa....', '.......a....', '......b.....', '......b.....', '.....b......', '.....b......', '....b.......', '....b.......', '...b........', '...b........'],
  ossuary_staff: ['.....eeee...', '.....ekek...', '.....eeee...', '......EE....', '......b.....', '......b.....', '.....b......', '.....b......', '....b.......', '....b.......', '...b........', '...b........'],
  cavern_staff: ['.......h....', '......hah...', '.....haaA...', '......aA....', '......bA....', '......b.....', '.....b......', '.....b......', '....b.......', '....b.......', '...b........', '...b........'],
  frost_staff: ['.....h.h.h..', '......aaa...', '.....haaah..', '......aAa...', '......b.....', '......b.....', '.....b......', '.....b......', '....b.......', '....b.......', '...b........', '...b........'],
  requiem_staff: ['......aa....', '.....a......', '.....a......', '......aa....', '......G.....', '......b.....', '.....G......', '.....b......', '....G.......', '....b.......', '...b........', '...b........'],
  ember_staff: ['......y.....', '.....yhy....', '.....hah....', '......a.....', '......b.....', '......b.....', '.....b......', '.....b......', '....b.......', '....b.......', '...b........', '...b........'],
  sulfur_staff: ['.....g.g....', '.....gaag...', '.....gaag...', '......gg....', '......b.....', '......b.....', '.....b......', '.....b......', '....b.......', '....b.......', '...b........', '...b........'],
  brimstone_scepter: ['.....h..h...', '.....a..a...', '......aa....', '.......a....', '......b.....', '......g.....', '.....b......', '.....b......', '....bg......', '....b.......', '...b........', '............'],
  runic_staff: ['.....aaaa...', '.....ahya...', '.....aaaA...', '.....AAAA...', '......b.....', '......g.....', '.....b......', '.....b......', '....bg......', '....b.......', '...b........', '...b........'],
  ecto_staff: ['......aa....', '.....a..a...', '.....a..a...', '......aa....', '......b..h..', '......b..h..', '.....b......', '.....b......', '....b.......', '....b.......', '...b........', '...b........'],
  shroud_staff: ['......aaa...', '.....a..a...', '.....a......', '......a.....', '......G.....', '......b.....', '.....G......', '.....b......', '....G.......', '....b.......', '...b........', '...b........'],
  abyss_scepter: ['......aa....', '.....akha...', '.....aaaA...', '......AA....', '......b.....', '......g.....', '.....b......', '.....b......', '....bg......', '....b.......', '...b........', '............'],
  jailer_greatstaff: ['......gg....', '.....gyyg...', '.....gyyg...', '......gg....', '......bB....', '......bB....', '.....bB.....', '.....bB.....', '....bB......', '....bB......', '...bB.......', '...bB.......'],
  abyss_greatstaff: ['.....a..a...', '.....a..a...', '......aa....', '......aa....', '......bB....', '......gB....', '.....bB.....', '.....bB.....', '....bg......', '....bB......', '...bB.......', '...bB.......'],
  birch_wand: ['............', '............', '.......h.h..', '........a.a.', '........aa..', '.......B.a..', '......b.....', '.....B......', '....b.......', '...B........', '..b.........', '............'],
  ash_wand: ['............', '............', '........y...', '.......yhy..', '.......hah..', '.......Ba...', '......b.....', '.....g......', '....b.......', '...B........', '..b.........', '............'],
  vertebra_wand: ['............', '............', '.......eeee.', '.......ekek.', '.......eeee.', '.......BEE..', '......b.....', '.....B......', '....b.......', '...B........', '..b.........', '............'],
  wooden_shield: ['............', '....aaaa....', '..aahaaaaA..', '..ahaaaaaA..', '.aaaagGaaaA.', '.aaagyyGaaA.', '.aaaaGgaaaA.', '..aaaaaaaA..', '..aAaaaaAA..', '....AAAA....', '............', '............'],
  plank_shield: ['............', '.gaaagaaag..', '.ahaAahaAa..', '.ahaAahaAa..', '.gggggggggg.', '.ahaAahaAa..', '.aaaAaaaAa..', '.gggggggggg.', '.aaaAaaaAa..', '.AAAAAAAAA..', '............', '............'],
  iron_shield: ['............', '..gggggggg..', '..gaaaaaAg..', '..gaaaaaAg..', '..gaaggaAg..', '..gaaggaAg..', '..gaaaaaAg..', '...gaaaAg...', '....gaAg....', '.....gg.....', '............', '............'],
  bastion_shield: ['............', '.gggggggggg.', '.gaaayaaaAg.', '.gaaayaaaAg.', '.gyyyyyyyAg.', '.gaaayaaaAg.', '..gaayaaAg..', '...gayaAg...', '....gyAg....', '.....gg.....', '............', '............'],
  bone_bulwark: ['..eeeeeeee..', '.eaaaaaaaaE.', '.eaeaaeaaaE.', '.eaeeeeaaaE.', '.eaeaaeaaaE.', '.eaaaaaaaaE.', '.eaeaaeaaaE.', '.eaeeeeaaaE.', '.eaeaaeaaaE.', '.eaaaaaaaaE.', '.EEEEEEEEEE.', '............'],
  headstone_shield: ['............', '....aaaa....', '..aaaaaaaa..', '.aahaAAaaaA.', '.ahaaAAaaaA.', '.aaAAAAAAaA.', '.aaaaAAaaaA.', '.aaaaAAaaaA.', '.aaaaaaaaaA.', '.AAAAAAAAAA.', '............', '............'],
  demonscale_shield: ['.g........g.', '.gg......gg.', '..gaaaaaAg..', '..ahAhAhAA..', '..aAhAhAhA..', '..ahAhAhAA..', '..aAhAhAhA..', '...ahAhAA...', '....aAhA....', '.....gg.....', '.....g......', '............'],
  chain_shield: ['............', '....aaaa....', '..aaaaaaaa..', '.aghgaaaaaA.', '.aaaghgaaaA.', '.aaaaaghgaA.', '.aaaaaaaghg.', '..aaaaaaaA..', '..aAaaaaAA..', '....AAAA....', '............', '............'],
  worn_grimoire: ['............', '...AAAAAAA..', '..Aaaaaaaw..', '..Aa.aaaaw..', '..Aaaaa.aw.w', '..Aaaaaaaw..', '..Aa.aaaaw.w', '..Aaaaaaaw..', '..AAAAAAAw..', '...ww.www...', '............', '............'],
  arcane_tome: ['............', '...AAAAAAA..', '..Aaaaaaaag.', '..Aaagaaaag.', '..Aaggga.ag.', '..Aaagaaaag.', '..Aaaaaaaag.', '..Aaaaaaaag.', '..AAAAAAAAg.', '...wwwwwww..', '............', '............'],
  eclipse_grimoire: ['............', '...AAAAAAA..', '..Aaaaaaaaw.', '..Aaagggaaw.', '..AagkkgGaw.', '..AagkkgGaw.', '..AaagGGaaw.', '..Aaaaaaaaw.', '..AAAAAAAAw.', '...wwwwwww..', '............', '............'],
  funeral_grimoire: ['............', '...AAAAAAA..', '..Aaaaaaaaw.', '..Aaeeeeaaw.', '..Aaekekaaw.', '..Aaeeeeaaw.', '..AaaeEaaaw.', '..Aaaaaaaaw.', '..AAAAAAAAw.', '...wwwwwww..', '............', '............'],
  burning_tome: ['....y..y....', '...yg.yg.y..', '...AgAAgAg..', '..Aaaaaaaaw.', '..Aaagaaaaw.', '..Aaggga.aw.', '..Aaagaaaaw.', '..Aaaaaaaaw.', '..AAAAAAAAw.', '...wwwwwww..', '............', '............'],
  murky_orb: ['............', '............', '....AAAA....', '...AhaaaA...', '..AhhaaaaA..', '..AhaaaaaA..', '..AaaaaaAA..', '...AaaaAA...', '....AAAA....', '...gggggG...', '..gGGGGGGG..', '............'],
  ossuary_orb: ['............', '....eeee....', '...eaaaaE...', '..eakaakaE..', '..eaaaaaaE..', '..eaaEEaaE..', '...eaaaaE...', '....eEeE....', '...gggggG...', '..gGGGGGGG..', '............', '............'],
  queens_veil: ['.....hh.....', '....haah....', '...haaaaA...', '..haaaaaaA..', '..haAaaAaA..', '..haaaaaaA..', '.hahaaaaAaA.', '.ha.aaaa.aA.', '.h..a..a..A.', '...gggggG...', '..gGGGGGGG..', '............'],
  magma_orb: ['............', '............', '....AAAA....', '...AayaaA...', '..AaayyaaA..', '..AyaaayaA..', '..AaaayyaA..', '...AyaaAA...', '....AAAA....', '..g.ggg.G...', '.gGGGGGGGGG.', '............'],
  abyss_eye: ['............', '..r......r..', '...AAAAAA...', '..AaaaaaaA..', '.AaagkkgaaA.', '.AaagkkgaaA.', '..AaaaaaaA..', '...AAAAAA...', '..r......r..', '...gggggG...', '..gGGGGGGG..', '............'],
  pitch_torch: ['............', '.....h......', '....hah.....', '....aAa.....', '.....A......', '....bbB.....', '.....bB.....', '.....bB.....', '.....bB.....', '.....bB.....', '.....bB.....', '............'],
  infernal_torch: ['...h...h....', '...hh.hah...', '..hahhaah...', '..haaaaAh...', '..gGgGgGg...', '...gGGGg....', '....bbB.....', '.....bB.....', '.....bB.....', '.....bB.....', '.....bB.....', '............'],
  ferryman_lantern: ['............', '.....gg.....', '....g..g....', '....gggg....', '...gAAAAg...', '...gAhaAg...', '...gAaaAg...', '...gAAAAg...', '....gggg....', '............', '............', '............'],
  leather_hood: ['............', '....aaaa....', '...aaaaaa...', '..aaAkkAaa..', '..aaAkkkAa..', '..aAkkkkAa..', '..aAkkkkAa..', '..aaAkkAaa..', '..aaaaaaaa..', '...aaaaaa...', '............', '............'],
  sentinel_cap: ['............', '............', '....aaaa....', '...ahaaaA...', '..ahaaaaaA..', '..aaaaaaaA..', '.gggggggggg.', '.GGGGGGGGGG.', '............', '............', '............', '............'],
  mourner_hood: ['............', '....aaaa....', '...aaaaaa...', '..aaAkkAaa..', '..aaAkkkAa..', '..aahhhhha..', '..aahhhhha..', '..aahhhhhA..', '..aahhhhhA..', '...h.h.h....', '............', '............'],
  ash_cowl: ['.......aa...', '......aaA...', '....aaaaA...', '...aaaaaaa..', '..aaAkkAaa..', '..aaAkkkAa..', '..aAkkkkAa..', '..aaAkkAaa..', '.aaaaaaaaaa.', '..aaaaaaaa..', '............', '............'],
  cult_hood: ['.....a......', '.....aa.....', '....aaaA....', '....aaaA....', '...aaaaaA...', '...akaakA...', '..aaaaaaaA..', '..aaaaaaaA..', '..aaaaaaaA..', '..AAAAAAAA..', '............', '............'],
  jailer_hood: ['............', '...aaaaaa...', '..aaaaaaaA..', '..aaaaaaaA..', '..akkaakkA..', '..aaaaaaaA..', '..aaaaaaaA..', '..aaaaaaaA..', '.aaaaaaaaaA.', '..AAAAAAAA..', '............', '............'],
  iron_helm: ['............', '....aaaa....', '...awaaaa...', '..awaaaaaA..', '..aaaaaaaA..', '..aakkkkaA..', '..aaaakaaA..', '..aa.ak.aA..', '..aA.aA.aA..', '............', '............', '............'],
  guard_helm: ['............', '............', '....aaaa....', '...awaaaA...', '...awaaaA...', '...aaaaaA...', '.gggggggggg.', '.GGkkkkkkGG.', '...aaaaaA...', '............', '............', '............'],
  knight_helm: ['......gg....', '.....gyg....', '....aaaa....', '...awaaaA...', '..awaaaaaA..', '..aakkkkaA..', '..aaaaaaaA..', '..aakkkkaA..', '..aaaaaaaA..', '..AAAAAAAA..', '............', '............'],
  silver_helm: ['............', '....aaaa....', '...awaaaA...', '..awayaaaA..', '..ayyyyyaA..', '..aakykkaA..', '..aaayaaaA..', '..aaaaaaaA..', '..aaaaaaaA..', '..AAAAAAAA..', '............', '............'],
  hellsteel_helm: ['.a........a.', '.aa......aa.', '..aaaaaaaa..', '..aawaaaaA..', '..awaaaaaA..', '..aakkkkaA..', '..aayaayaA..', '..aaaaaaaA..', '..aA.aA.aA..', '............', '............', '............'],
  obsidian_helm: ['.....a......', '....aaa.....', '...a.a.a....', '..aaaaaaa...', '..awaaaaaA..', '..aaaaaaaA..', '..akkaakkA..', '..aaaaaaaA..', '...aAaaAA...', '....a..a....', '............', '............'],
  bone_mask: ['............', '...aaaaaa...', '..aaaaaaaa..', '..akkaakkA..', '..akkaakkA..', '..aaaaaaaA..', '..aaaAAaaA..', '...aaaaaA...', '...aEaEaA...', '....aaaA....', '............', '............'],
  dukes_crown: ['............', '............', '............', '..g..g..g...', '..gg.gg.gg..', '..gaggagg...', '..ggggggg...', '..gyyyyyG...', '..GGGGGGG...', '............', '............', '............'],
  belzar_broken_crown: ['............', '............', '...g........', '..gg..g.g...', '..gag.gg.g..', '..gagg..gg..', '..ggggg.gg..', '..gyyyy.yG..', '..GGGGG.GG..', '.......g....', '............', '............'],
  wizard_hat: ['............', '........a...', '.......aa...', '......aaA...', '.....aaaA...', '.....aaaA...', '....aaaaaA..', '....ggggg...', '..aaaaaaaaA.', '...AAAAAAA..', '............', '............'],
  recruit_doublet: ['............', '...aa..aa...', '..aaawwaaa..', '.aaaaaaaaaA.', '.aa.aaaa.aA.', '....aaaaA...', '....aaaaA...', '....ggggg...', '....aaaaA...', '....aaaaA...', '............', '............'],
  padded_tunic: ['............', '...aa..aa...', '..aaawwaaa..', '.aaAaAaAaaA.', '.aa.aAaa.aA.', '....AaAaA...', '....aAaAA...', '....ggggg...', '....aAaAA...', '....AaAaA...', '............', '............'],
  chainmail: ['............', '...aa..aa...', '..aAaAaAaA..', '.aAaAaAaAaA.', '.aA.AaAa.aA.', '....aAaAa...', '....AaAaA...', '....aAaAa...', '....AaAaA...', '....aAaAa...', '............', '............'],
  linen_robe: ['............', '....a..a....', '...aaaaaa...', '..aaagaaaA..', '..a.agaa.A..', '....agaaA...', '...aagaaaA..', '...aagaaaA..', '..aaagaaaaA.', '..aaaaaaaaA.', '............', '............'],
  recruit_robe: ['............', '....a..a....', '...aaaaaa...', '..aaaaaaaA..', '..a.aaaa.A..', '....aaaaA...', '...ggggggg..', '...aaaagaA..', '..aaaaagaaA.', '..aaaaaaaaA.', '............', '............'],
  shadow_robe: ['....aaaa....', '...aakkaa...', '...akkkaA...', '..aaaaaaaA..', '..a.agaa.A..', '....agaaA...', '...aagaaaA..', '...aagaaaA..', '..aaagaaaaA.', '..aaaaaaaaA.', '............', '............'],
  shroud_robe: ['............', '....a..a....', '...aaaaaa...', '..aaagaaaA..', '..a.agaa.A..', '....agaaA...', '...aagaaaA..', '...aagaaaA..', '..aa.ga.aaA.', '..a..a...aA.', '.....a......', '............'],
  soaked_robe: ['............', '....a..a....', '...aaaaaa...', '..aaagaaaA..', '..a.agaa.A..', '..h.agaah...', '...aagaaaA..', '..haagaaaA..', '..aaagaaaah.', '..aaaaaaaaA.', '...h....h...', '............'],
  archmage_robe: ['...g....g...', '...gaaaag...', '...aaaaaa...', '..aayaaaaA..', '..a.agaa.A..', '....agayA...', '...aagaaaA..', '...ayg.aaA..', '..aaagaayaA.', '..gggggggggg', '............', '............'],
  ash_robe: ['............', '....a..a....', '...aaaaaa...', '..aagaaaaA..', '..a.agaa.A..', '....aagaA...', '...aaaagaA..', '...ahaaagA..', '..aaaahaaaA.', '..aaaaaaaaA.', '............', '............'],
  bastion_plate: ['............', '.aaa....aaa.', 'aaahwwwwhaaA', '.A.awaaaA.A.', '...aaaaaA...', '...aagaaA...', '...aaaaaA...', '...ggggggg..', '...aaaaaA...', '...AAAAAA...', '............', '............'],
  chain_cuirass: ['............', '...aa..aa...', '..aaawwaaa..', '.aaaaaaaaaA.', '.aagaaaagaA.', '...agaagA...', '...aaggaA...', '...agaagA...', '...gaaaag...', '...AAAAAA...', '............', '............'],
  demonblood_plate: ['.a........a.', '.aa......aa.', '.aaa.ww.aaa.', '.aaaaaaaaaA.', '.A.aagaaA.A.', '...aagaaA...', '...aagaaA...', '...ggggggg..', '...aaaaaA...', '...AAAAAA...', '............', '............'],
  dried_blood_cuirass: ['............', '....a..a....', '...aawwaa...', '..aaaaaaaA..', '..aagaaaaA..', '..aaaagaaA..', '..aagaaaaA..', '...aaaaaA...', '...ggggggg..', '...aaaaaA...', '............', '............'],
  hellsteel_plate: ['............', '.aa......aa.', '.aahwwwwhaA.', '.aaaaaaaaaA.', '.A.aagGaA.A.', '...aggGGA...', '...aagGaA...', '...ggggggg..', '...aaaaaA...', '...AA..AA...', '............', '............'],
  silver_plate: ['............', '.aaa....aaa.', '.aahwwwwhaA.', '.A.aayaaA.A.', '...ayyyaA...', '...aayaaA...', '...aayaaA...', '...ggggggg..', '..gaaaaaAg..', '..g.AAAA.g..', '............', '............'],
  leather_gloves: ['............', '............', '...a.a.a....', '...a.a.a.a..', '...aaaaaaa..', '...aaaaaaA..', '..aaaaaaaA..', '..aaaaaaA...', '...AaaaaA...', '....gggg....', '....aaaa....', '............'],
  leather_bracers: ['............', '............', '....aaaa....', '...ahaaaA...', '...gggggg...', '...ahaaaA...', '...ahaaaA...', '...gggggg...', '...ahaaaA...', '...aaaaaA...', '....AAAA....', '............'],
  gauntlets: ['............', '...aaaaa....', '..ahahahA...', '..aAaAaAA...', '..aaaaaaA...', '..aaaaaaAa..', '..aaaaaAAa..', '...aaaaA....', '..gggggggg..', '..aaaaaaaA..', '..AAAAAAAA..', '............'],
  silver_gauntlets: ['............', '...aaaaa....', '..ahahahA...', '..aaaaaaA...', '..aaayaaAa..', '..aayyyaAa..', '...aayaAA...', '.gggggggggg.', '..aaaaaaaA..', '.aaaaaaaaaA.', '.AAAAAAAAAA.', '............'],
  demon_gauntlets: ['..h.h.h.....', '..a.a.a.....', '..aaaaa.....', '..aaaaaA....', '..aaaaaAh...', '..aaaaaaa...', '...aaaaA....', '..gggggg....', '..aaaaaA....', '..AAAAAA....', '............', '............'],
  forge_gauntlets: ['............', '..aaaaaa....', '.aaaaaaaA...', '.ahaaaaaA...', '.aaaaaaaAa..', '.aaaaaaaAaa.', '.aaaaaaaAAa.', '..aaaaaaA...', '.gggggggggg.', '.aaaaaaaaaA.', '.AAAAAAAAAA.', '............'],
  funeral_silk_gloves: ['...a.a......', '...a.a.a....', '...aaaaa....', '...aaaaaA...', '...aaaaA....', '....aaaA....', '....aaaA....', '....gggg....', '....aaaA....', '....aaaA....', '....AAAA....', '............'],
  worn_boots: ['............', '....aaaA....', '....aaaA....', '....aakA....', '....aaaA....', '....aaaaA...', '....aaaaaaA.', '...ggg.gggg.', '...AAAAAAAA.', '............', '............', '............'],
  courtyard_boots: ['............', '............', '............', '............', '....aaaA....', '....aaaaA...', '....aaaaaaA.', '...gggggggg.', '...AAAAAAAA.', '............', '............', '............'],
  silt_boots: ['...aaaaA....', '...ahaaA....', '...aaaaA....', '...aaaaA....', '...aaaaA....', '...aaaaA....', '...aaaaaA...', '...aaaaaaaA.', '...gggggggg.', '...AAAAAAAA.', '............', '............'],
  swift_boots: ['............', '.g..aaaA....', '.gg.aaaA....', '..g.aaaA....', '....aaaA....', '....aaaaA...', '....aaaaaaA.', '...gggggggg.', '...AAAAAAAA.', '............', '............', '............'],
  grave_boots: ['............', '....aaaA....', '....ggggg...', '....aaaA....', '....ggggg...', '....aaaaA...', '....aaaaaaA.', '...gggggggg.', '...AAAAAAAA.', '............', '............', '............'],
  cinder_boots: ['....y.y.....', '...ygyg.....', '....aaaA....', '....aaaA....', '....aaaA....', '....aaaaA...', '....aaaaaaA.', '...gggggggg.', '...AAAAAAAA.', '............', '............', '............'],
  ash_boots: ['............', '....aaaA....', '....aaaA....', '....aaaA....', '....aaaA....', '....aaaaA...', '....aaaaaaaA', '...ggggggggg', '...AAAAAAAAg', '............', '............', '............'],
  // ── Sprites únicos, fase 4 (11/12): joyas, runas, bombas, llaves, herramientas y mochilas ──
  copper_ring: ['............', '............', '............', '....gggg....', '...g....g...', '..g......g..', '..g......G..', '..g......G..', '...g....G...', '....GGGG....', '............', '............'],
  ring_of_embers: ['............', '.....y......', '....yay.....', '....aaa.....', '...gaAAg....', '..g.....g...', '..g.....G...', '..g.....G...', '...g...G....', '....GGG.....', '............', '............'],
  veiled_ring: ['............', '....hhh.....', '...hahah....', '...h.a.h....', '...gaaag....', '..g.....g...', '..g.....G...', '..g.....G...', '...g...G....', '....GGG.....', '............', '............'],
  ember_ring: ['......h.....', '.....h......', '....yay.....', '...yaaay....', '...ggggg....', '..g.....g...', '..g.....G...', '...g...G....', '....GGG.....', '............', '............', '............'],
  broken_shackles: ['............', '............', '...gggg.....', '..g....g....', '.g......g...', '.g.......g..', '.g......h.h.', '..g.....h...', '...GGGG.....', '............', '............', '............'],
  black_coral_ring: ['............', '..h.h.h.....', '..hahah.....', '...aaa......', '...gaag.....', '..g....g....', '..g....G....', '..g....G....', '...g..G.....', '....GG......', '............', '............'],
  condemned_ring: ['............', '....eeee....', '...ekeeke...', '...eeeeee...', '....eEEe....', '...g....g...', '..g......g..', '..g......G..', '...g....G...', '....GGGG....', '............', '............'],
  bone_amulet: ['..g......g..', '...g....g...', '....g..g....', '.....gg.....', '.....ee.....', '....eeeE....', '....eeeE....', '.....eeE....', '.....eE.....', '......E.....', '............', '............'],
  heart_of_umbravel: ['..g......g..', '...g....g...', '....g..g....', '.....gg.....', '...aa..aa...', '..ahaaaaaA..', '..aaaaaaaA..', '...aaaaaA...', '....aaaA....', '.....aA.....', '............', '............'],
  reliquary_amulet: ['..g......g..', '...g....g...', '....g..g....', '.....gg.....', '...gggggg...', '...gaeeeG...', '...gaeEaG...', '...gaeEaG...', '...gaaaaG...', '...GGGGGG...', '............', '............'],
  heart_of_belzar: ['..g......g..', '...g....g...', '....g..g....', '...gggggg...', '..gaagaaaG..', '..gahgaaaG..', '..ggggggGG..', '...gaagaG...', '....gagG....', '.....gG.....', '............', '............'],
  phalanx_rosary: ['...e.e.e....', '..e.....e...', '.e.......e..', '.e.......e..', '..e.....e...', '...e.e.e....', '.....e......', '....eee.....', '.....e......', '.....e......', '............', '............'],
  sulfur_amulet: ['..g......g..', '...g....g...', '....g..g....', '.....gg.....', '....gaag....', '...ahhaaA...', '...ahaaaA...', '....aaaA....', '.....aA.....', '............', '............', '............'],
  blood_gem: ['............', '............', '...aaaaaa...', '..ahhaaaaA..', '.ahaaaaaaAA.', '.aaaaaaaAAA.', '..aaaaaAAA..', '...aaaAAA...', '....aAAA....', '.....AA.....', '............', '............'],
  gilded_skull: ['............', '...gggggg...', '..gyyyyyyG..', '..gyyyyyyG..', '..gkkyykkG..', '..gkkyykkG..', '..gyyykyyG..', '...gyyyyG...', '...gGgGgG...', '....G.G.....', '............', '............'],
  infernal_crown_shard: ['............', '............', '..g.........', '..gg..g.....', '..gag.gg....', '..gaggag....', '..ggggggg...', '..yyrryyG...', '...GGGGGG...', '.....GG.....', '............', '............'],
  rune_vampire: ['............', '....aaaa....', '...aAAAAa...', '..aAhAAhAa..', '..aAAhhAAa..', '..aAAhhAAa..', '..aAAAAAAa..', '..aAhAAhAa..', '...aAAAAa...', '....aaaa....', '............', '............'],
  rune_stone: ['............', '..aaaaaaaa..', '..aAAAAAAa..', '..aAhhhhAa..', '..aAhAAhAa..', '..aAhAAhAa..', '..aAhhhhAa..', '..aAAAAAAa..', '..aaaaaaaa..', '............', '............', '............'],
  rune_hermit: ['............', '.....aa.....', '....aAAa....', '...aAhAAa...', '..aAAhAAAa..', '.aAAhhhAAAa.', '..aAAhAAAa..', '...aAhAAa...', '....aAAa....', '.....aa.....', '............', '............'],
  rune_swift: ['............', '......aaa...', '....aaAAa...', '...aAhAAa...', '..aAAhhAa...', '.aAAAAhAa...', '.aAAhhAAa...', '.aAAAAAa....', '.aaaaaa.....', '............', '............', '............'],
  nail_bomb: ['.......y....', '......y.....', '.....bb.....', '....aBBa....', '...aaaaaa...', '..ahawaaaA..', '.wahaaaaawA.', '..aaaawaaA..', '..aawaaaaA..', '...AAAAAA...', '.....w......', '............'],
  pitch_flask: ['....h.......', '...hyh......', '....ee......', '....eE......', '....ww......', '...waaw.....', '..waaaaw....', '..wahaaw....', '..waaaaw....', '...wwww.....', '............', '............'],
  silver_shrapnel: ['........y...', '.......y.y..', '......b.....', '.....bB.....', '...aaaaa....', '..ahhaaaA...', '..ahaaaaA...', '..aaaaaaA...', '..aaaaaAA...', '...AAAAA....', '............', '............'],
  sulfur_flask: ['...h...h....', '..hyh.hyh...', '...eeeee....', '...ww.ww....', '..waaaaaw...', '.wahaaaaaw..', '.waaaaaaaw..', '.waaaaaaaw..', '..waaaaaw...', '...wwwww....', '............', '............'],
  iron_key: ['............', '............', '.gggg.......', '.g..g.......', '.g..gggggggg', '.gggg...g..g', '.........g..', '............', '............', '............', '............', '............'],
  bone_key: ['............', '..eee.......', '.e.k.e......', '.ek.ke......', '.e.k.eeeeee.', '..eee...e.e.', '.........e..', '............', '............', '............', '............', '............'],
  sulfur_key: ['............', '..y.y.......', '.gggg.......', '.g..g.......', '.g..gggggg..', '.gggg.g.g.g.', '.......g....', '............', '............', '............', '............', '............'],
  relic_key: ['............', '..gyg.......', '.gyyyg......', '.gyryyg.....', '.gyyyggggggg', '..gyg...g.gg', '.........g..', '............', '............', '............', '............', '............'],
  steel_pick: ['............', '.aaaaaaaaa..', 'a....bB...a.', '.....bB.....', '.....bB.....', '.....bB.....', '.....bB.....', '.....bB.....', '.....bB.....', '.....gg.....', '............', '............'],
  repair_kit: ['............', '....aaaa....', '....a..a....', '.bbbbbbbbbb.', '.bBBBBBBBBb.', '.bBhhhhBwBb.', '.bBBbbBBwBb.', '.bBBBBBBBBb.', '.bbbbbbbbbb.', '............', '............', '............'],
  backpack_basic: ['............', '....bbbb....', '...b....b...', '..aaaaaaaa..', '..ahhaaaaA..', '..aaaaaaaA..', '..agggggaA..', '..aaaaaaaA..', '..aaaaaaaA..', '..AAAAAAAA..', '............', '............'],
  backpack_30: ['............', '....bbbb....', '...b....b...', '..gaaaaaag..', '..ahhaaaaA..', '..aaaaaaaA..', '..agggggaA..', '..aaaaaaaA..', '..aaaaaaaA..', '..gAAAAAAg..', '............', '............'],
  backpack_36: ['...hhhhhh...', '..hAAAAAAh..', '..hhhhhhhh..', '..aaaaaaaa..', '..ahhaaaaA..', '.gaaaaaaaAg.', '.gagggggaAg.', '.gaaaaaaaAg.', '..aaaaaaaA..', '..AAAAAAAA..', '............', '............'],
  // ── Comida y bebida con beneficio e ingredientes (12/12) ──
  honey_bread: ['............', '............', '....yyyy....', '..yyhhhhyy..', '.ahyyyyyyyA.', '.aaayaaayaA.', '.aaaaAaaAaA.', '.aAAaaAAaaA.', '..AAAAAAAA..', '...gggggg...', '............', '............'],
  roast_strips: ['..........b.', '.........bB.', '.......aaB..', '......ahaA..', '......aaAb..', '....aaaBA...', '....ahaA....', '....aaAb....', '..aahbB.....', '..aaBA......', '.bB.........', 'bB..........'],
  herb_infusion: ['....h..g....', '...h..gg....', '....h.gG....', '..bbbbbbbb..', '..baaaaagb..', '..baahaaaB..', '...baaaaB...', '...bbbbbB...', '....BBBB....', '............', '............', '............'],
  trail_stew: ['............', '....h..h....', '...h..h.....', '..aaaaaaaa..', '.ahrrrrrrhA.', '.ahrgrrgrhA.', '.aahhhhhhaA.', '.aaaaaaaaaA.', '..aaaaaaaA..', '...AAAAAA...', '............', '............'],
  smoked_fish: ['.....g......', '.....g......', '....aaa.....', '...ahhaA....', '...ahkaA....', '...aaaaA....', '...ahaaA....', '...aaaaA....', '....aaA.....', '...aA.aA....', '..aA...aA...', '............'],
  bone_broth: ['........ee..', '.......eEe..', '..h...eE....', '...h.eE.....', '..ggeEgggg..', '.gaeEaaaaaG.', '.gaahaaaaaG.', '..gaaaaaaG..', '...gggggG...', '....GGGG....', '............', '............'],
  spiced_wine: ['.....BB.....', '.....bb.....', '.....aa.....', '....aaaa....', '....ahaA....', '...ahaaaA...', '...ahgaaA...', '...aaggaA...', '...aaaaaA...', '....AAAA....', '............', '............'],
  hunter_pie: ['............', '............', '...hhhhhh...', '..hahahahA..', '.hhhhhhhhhA.', '.ahahahahaA.', '.aaaaaaaaaA.', '.gggggggggG.', '..GGGGGGGG..', '............', '............', '............'],
  ember_liquor: ['.....y......', '....yh......', '.....gg.....', '...ggggg....', '...gaaagG...', '...gahaaG...', '...gahaaG...', '...gaaaaG...', '...ggggggG..', '....GGGG....', '............', '............'],
  garth_feast: ['............', '.......ee...', '......eEEe..', '.....aaeE...', '...aahaaa...', '..ahhaaaaA..', '..ahaaaaaA..', '..aaaaaaAA..', '.gggggggggg.', '..GGGGGGGG..', '............', '............'],
  bastion_mead: ['............', 'gg..........', 'gaag........', '.gaaaa......', '..gahaaa....', '...gaaaaa...', '....aaaaaa..', '.....aaaaA..', '......aaAA..', '.......AA...', '............', '............'],
  wild_honey: ['............', '...aaaaaa...', '..ahhaahaa..', '.aaAaaAaaaA.', '.ahaaAaahaA.', '.aaAaaAaaaA.', '.ahaaAaahaA.', '..aAaaAaaA..', '...AAAyAAA..', '.......y....', '............', '............'],
  blind_fish: ['............', '............', '............', '..aaaa.....a', '.ahhhhaa..aa', 'awkhaaaaaaaA', '.aaaaaaaa.aA', '..AAAAAa...A', '............', '............', '............', '............'],
  beast_heart: ['............', '..ee..ee....', '..aE..Ea....', '..aaaaaaa...', '.aahaaaaaA..', '.ahaarraaA..', '.aaaraaaaA..', '..aaaaaaA...', '...aaaaA....', '....aaA.....', '.....A......', '............'],
  key: ['............', '............', '..ggg.......', '.g...g......', '.g...gggggg.', '.g...g..g.g.', '..ggg...g.g.', '............', '............', '............', '............', '............'],
};

/** `x`: letras de paleta de más para una forma concreta (por ejemplo `G` o `W`). */
interface IconVariant { shape: string; a: string; A?: string; h?: string; g?: string; x?: Record<string, string> }

/** Formas de cristal: la `w` es vidrio claro, como en `potion`. */
const GLASS_SHAPES = new Set(['potion', 'flask_round', 'flask_tall', 'flask_cone', 'flask_gourd', 'pills']);

const ICONS: Record<string, IconVariant> = {
  m_forge: { shape: 'm_forge', a: PAL.steel1, A: PAL.steel0, h: PAL.steel3, x: { o: PAL.fire1, y: PAL.fire3, e: PAL.earth3 } },
  m_quest: { shape: 'm_quest', a: '#e0d0a8', A: '#a07c50', h: '#fbf2da', x: { b: '#7a5a3a', r: PAL.threat3, R: PAL.threat1 } },
  m_bastion: { shape: 'm_bastion', a: '#8f8896', A: PAL.stone3, h: '#c9c3cc', x: { r: PAL.threat2, y: PAL.fire2 } },
  skinning_knife: { shape: 'skinning_knife', a: '#b8bcc4', A: '#6a6e78', h: '#e8ecf0', x: { b: PAL.earth2, B: PAL.earth1 } },
  raw_meat: { shape: 'raw_meat', a: '#b84a4a', A: '#6a2020', h: '#e08a8a', g: '#e8d8c0' },
  wolf_fang: { shape: 'wolf_fang', a: '#d8ccb0', A: '#8a7a5a', h: '#f4ecd8' },
  crow_feather: { shape: 'crow_feather', a: '#30303c', A: '#16161e', h: '#5a5a70', x: { b: '#8a8070' } },
  rat_hide: { shape: 'rat_hide', a: '#8a7060', A: '#4a3a30', h: '#b09888', g: '#6a5444' },
  worm_mucus: { shape: 'worm_mucus', a: '#a0b860', A: '#5a6a30', h: '#d8e8a0' },
  slimy_hide: { shape: 'slimy_hide', a: '#5a7a6a', A: '#2a3a34', h: '#9ac0b0', g: '#3a5a4a' },
  hellhound_hide: { shape: 'hellhound_hide', a: '#6a2a20', A: '#2a1010', h: '#c05030', g: '#e08040' },
  ember_scales: { shape: 'ember_scales', a: '#d06020', A: '#6a2010', h: '#ffc060' },
  sulfur_pelt: { shape: 'sulfur_pelt', a: '#c0a830', A: '#5a4a10', h: '#f0e070', g: '#8a7a20' },
  steel_knife: { shape: 'skinning_knife', a: '#c8d0dc', A: '#707888', h: '#f4f8fc', x: { b: PAL.earth1, B: PAL.earth0 } },
  obsidian_knife: { shape: 'skinning_knife', a: '#4a3a5a', A: '#1e1628', h: '#9a80c0', x: { b: PAL.earth1, B: PAL.earth0 } },
  iron_sickle: { shape: 'sickle_rusty', a: '#a8b0bc', A: '#5a6270', h: '#e0e6ee', x: { b: PAL.earth2, B: PAL.earth1 } },
  silver_sickle: { shape: 'sickle_rusty', a: '#d8dce4', A: '#8a90a0', h: '#ffffff', x: { b: PAL.earth2, B: PAL.earth1 } },
  obsidian_pick: { shape: 'steel_pick', a: '#4a3a5a', A: '#9a80c0' },
  wolf_skewers: { shape: 'roast_strips', a: '#a8582a', A: '#5a2410', h: '#e0a050' },
  moss_infusion: { shape: 'mug', a: '#5a7a4a', A: '#2a3a24', h: '#a0c090', g: PAL.earth3, x: { G: PAL.earth1 } },
  fresh_meat_stew: { shape: 'garth_feast', a: '#b85a3a', A: '#5a2014', h: '#e89a7a', g: PAL.steel1, x: { e: '#6a8a4a', E: '#3a5a2a', G: PAL.steel0 } },
  lily_tea: { shape: 'mug', a: '#b0a0d0', A: '#5a4a80', h: '#f0e8ff', g: PAL.earth3, x: { G: PAL.earth1 } },
  hound_roast: { shape: 'roast_strips', a: '#6a2a1a', A: '#2a0a04', h: '#d0602a' },
  sulfur_root_broth: { shape: 'bone_broth', a: '#c8b030', A: '#6a5a10', h: '#f8ec90', g: PAL.earth2, x: { G: PAL.earth1, e: '#8a6a2a', E: '#4a3a10' } },
  ash_flower_bread: { shape: 'honey_bread', a: '#9a9a9a', A: '#4a4a4a', h: '#d8d8d8', g: PAL.earth2, x: { y: '#e06030' } },
  roast_heart: { shape: 'garth_feast', a: '#8a1a2a', A: '#3a0a10', h: '#d84a5a', g: PAL.steel1, x: { e: PAL.bone3, E: PAL.bone1, G: PAL.steel0 } },
  sickle_rusty: { shape: 'sickle_rusty', a: '#9a7a5a', A: '#5a4030', h: '#c8b090', x: { b: PAL.earth2, B: PAL.earth1 } },
  ossuary_moss: { shape: 'ossuary_moss', a: PAL.moss2, A: PAL.moss0, h: '#8aa060', g: PAL.bone2 },
  grave_lily: { shape: 'grave_lily', a: PAL.bone3, A: PAL.bone1, h: '#ffffff', g: PAL.moss2, x: { G: PAL.moss1 } },
  sulfur_root: { shape: 'sulfur_root', a: '#e8d24a', A: '#9a7a1a' },
  ash_flower: { shape: 'ash_flower', a: PAL.fire1, h: PAL.fire2, g: PAL.stone4, x: { b: PAL.stone2 } },
  sword: { shape: 'sword', a: PAL.steel2 },
  axe: { shape: 'axe', a: PAL.steel2, g: PAL.gold2 },
  axe_exec: { shape: 'axe', a: PAL.steel3, A: PAL.steel1, g: PAL.threat2 },
  axe_bone: { shape: 'axe', a: PAL.bone2, A: PAL.bone0, g: PAL.magic2 },
  sword_knight: { shape: 'sword', a: PAL.steel3, g: PAL.gold3 },
  sword_dread: { shape: 'sword', a: PAL.threat2, A: PAL.threat0, g: PAL.magic2 },
  staff_frost: { shape: 'staff', a: PAL.ice, h: '#ffffff', A: '#3d7be0' },
  mace: { shape: 'mace', a: PAL.gold2, A: PAL.gold1, h: PAL.gold3 },
  shield_steel: { shape: 'shield', a: PAL.steel2, A: PAL.steel1, g: PAL.steel0 },
  tome_dark: { shape: 'tome', a: PAL.outline, A: PAL.magic0, g: PAL.magic2 },
  helm_knight: { shape: 'helm', a: PAL.steel3, A: PAL.gold1 },
  plate: { shape: 'tunic', a: PAL.steel3, A: PAL.steel1, g: PAL.gold2 },
  robe_gold: { shape: 'robe', a: PAL.night1, A: PAL.night0, g: PAL.gold2 },
  staff: { shape: 'staff', a: PAL.ice, h: PAL.bone3 },
  staff_fire: { shape: 'staff', a: PAL.fire1, h: PAL.fire3, A: PAL.fire0 },
  staff_rune: { shape: 'staff', a: PAL.magic2, h: PAL.magic3, A: PAL.magic1 },
  dagger: { shape: 'dagger', a: PAL.bone2, g: PAL.bone1 },
  shield: { shape: 'shield', a: PAL.earth2, A: PAL.earth1, g: PAL.steel1 },
  shield_iron: { shape: 'shield', a: PAL.steel1, A: PAL.steel0, g: PAL.gold2 },
  tome: { shape: 'tome', a: PAL.magic1, A: PAL.magic0, g: PAL.gold2 },
  hood: { shape: 'hood', a: PAL.earth2, A: PAL.earth1 },
  helm: { shape: 'helm', a: PAL.steel2, A: PAL.steel1 },
  hat: { shape: 'hat', a: PAL.night2, A: PAL.night1, g: PAL.gold2 },
  tunic: { shape: 'tunic', a: PAL.earth3, A: PAL.earth2, g: PAL.earth1 },
  chainmail: { shape: 'chainmail', a: PAL.steel2, A: PAL.steel1, g: PAL.steel0 },
  robe: { shape: 'robe', a: PAL.bone1, A: PAL.bone0, g: PAL.night2 },
  robe_dark: { shape: 'robe', a: PAL.magic1, A: PAL.magic0, g: PAL.magic3 },
  gloves: { shape: 'gloves', a: PAL.earth3, A: PAL.earth2, g: PAL.earth1 },
  gauntlets: { shape: 'gauntlets', a: PAL.steel2, A: PAL.steel1, g: PAL.gold1 },
  boots: { shape: 'boots', a: PAL.earth2, A: PAL.earth1, g: PAL.earth0 },
  boots_swift: { shape: 'boots', a: PAL.night2, A: PAL.night1, g: PAL.ice },
  ring: { shape: 'ring', a: PAL.moss2, h: PAL.bone3, g: '#b8763a' },
  ring_red: { shape: 'ring', a: PAL.threat2, h: PAL.threat3, g: PAL.gold2 },
  amulet: { shape: 'amulet', a: PAL.bone2, h: PAL.bone3, g: PAL.bone1 },
  amulet_heart: { shape: 'amulet', a: PAL.threat2, h: PAL.threat3, g: PAL.gold2 },
  greater_health_potion: { shape: 'flask_round', a: '#c02030', A: '#701018', h: '#ff8090' },
  lily_elixir: { shape: 'flask_round', a: '#d0a0e0', A: '#704080', h: '#fff0ff' },
  ash_potion: { shape: 'flask_round', a: '#e06030', A: '#602010', h: '#ffd0a0' },
  greater_mana_potion: { shape: 'flask_tall', a: '#2a5ad0', A: '#102a70', h: '#a0c0ff' },
  lily_mana_elixir: { shape: 'flask_tall', a: '#8a70e0', A: '#3a2a80', h: '#e0d8ff' },
  ash_mana_elixir: { shape: 'flask_tall', a: '#5a5a8a', A: '#202040', h: '#c0c0e8' },
  greater_focus_tonic: { shape: 'flask_cone', a: '#d07020', A: '#703010', h: '#ffc080' },
  sulfur_tonic: { shape: 'flask_cone', a: '#c8b030', A: '#6a5a10', h: '#f8ec90' },
  ash_tonic: { shape: 'flask_cone', a: '#a0a0a0', A: '#404040', h: '#ff9050' },
  murky_quartz: { shape: 'gem', a: '#c8c0b0', A: '#6a6458', h: '#ffffff' },
  amethyst: { shape: 'gem', a: '#8a4ac0', A: '#3a1a5a', h: '#e8c0ff' },
  cut_quartz: { shape: 'gem', a: '#d8d0c0', A: '#7a7468', h: '#ffffff' },
  cut_amethyst: { shape: 'gem', a: '#9a5ad0', A: '#3a1a5a', h: '#f0d0ff' },
  cut_blood_gem: { shape: 'gem', a: '#b01a2a', A: '#4a0a10', h: '#ff8090' },
  potion_red: { shape: 'flask_round', a: PAL.threat2, A: PAL.threat1, h: PAL.threat3 },
  demon_blood: { shape: 'test_tube', a: PAL.threat2, A: PAL.threat0, h: PAL.threat3, x: { w: '#c9d6e3' } },
  potion_blue: { shape: 'flask_tall', a: '#3d7be0', A: '#1f3f80', h: PAL.ice },
  potion_orange: { shape: 'flask_cone', a: '#e08a3d', A: '#80461f', h: '#ffd29a' },
  potion_green: { shape: 'flask_gourd', a: PAL.moss2, A: PAL.moss1, h: '#c8f0a0', g: '#7fbf5a' },
  dust: { shape: 'dust', a: PAL.bone2 },
  wing: { shape: 'wing', a: '#4e3a50', A: '#2a1d2c' },
  coin: { shape: 'coin', a: PAL.gold2 },
  chalice: { shape: 'chalice', a: PAL.gold2 },
  sack: { shape: 'sack', a: '#8a5a2b', A: '#5e3b1a', h: '#a87240' },
  coins1: { shape: 'coins1', a: PAL.gold2 },
  coins2: { shape: 'coins2', a: PAL.gold2 },
  coins3: { shape: 'coins3', a: PAL.gold2 },
  bag1: { shape: 'bag1', a: '#8a5a2b', A: '#5e3b1a', h: '#a87240' },
  bag2: { shape: 'bag1', a: '#6b6f7a', A: '#3c3f47', h: '#a8b4c0' },
  bag3: { shape: 'bag1', a: '#3f6b2a', A: '#25401a', h: '#7fbf5a', g: PAL.gold2 },
  pouch: { shape: 'pouch', a: '#8a5a2b', A: '#5e3b1a', h: '#a87240' },
  gem_red: { shape: 'gem', a: PAL.threat2, A: PAL.threat1, h: '#ff9aa8' },
  key: { shape: 'key', a: PAL.steel2, g: PAL.steel2 },
  ore_copper: { shape: 'ore_round', a: PAL.stone3, A: PAL.stone1, h: '#e08a4a', g: '#5fbf8a' },
  ore_iron: { shape: 'ore', a: PAL.stone2, A: PAL.stone0, h: '#a8b4c0', g: '#6a4a3a' },
  ore_silver: { shape: 'ore_spike', a: PAL.stone3, A: PAL.stone1, h: '#f2f6fa', x: { y: '#cfd8e3' } },
  // ── Armas y equipo de las subzonas (C4): marcadores provisionales ──
  spear: { shape: 'spear', a: PAL.steel2, h: PAL.steel3 },
  spear_bone: { shape: 'spear', a: PAL.bone2, h: PAL.bone3 },
  spear_sea: { shape: 'spear', a: '#5fb3a8', h: '#bff0e8' },
  wand: { shape: 'wand', a: PAL.ice, h: '#ffffff' },
  wand_bone: { shape: 'wand', a: '#7cff9a', h: PAL.bone3 },
  wand_fire: { shape: 'wand', a: PAL.fire1, h: PAL.fire3 },
  torch: { shape: 'torch', a: PAL.fire1, A: PAL.fire0, h: PAL.fire3 },
  torch_hell: { shape: 'torch', a: PAL.threat2, A: PAL.threat0, h: '#ffef6a' },
  lantern: { shape: 'lantern', a: '#7cff9a', A: '#2a5a3a', h: '#d8ffe0', g: PAL.steel1 },
  orb: { shape: 'orb', a: '#6f7f96', A: '#2f3542', h: '#cfd8e3' },
  orb_bone: { shape: 'orb', a: PAL.bone2, A: PAL.bone0, h: PAL.bone3 },
  orb_veil: { shape: 'orb', a: PAL.ice, A: '#3d7be0', h: '#ffffff', g: PAL.gold2 },
  orb_fire: { shape: 'orb', a: PAL.fire1, A: PAL.fire0, h: PAL.fire3 },
  orb_eye: { shape: 'orb', a: PAL.threat2, A: PAL.threat0, h: '#ffef6a', g: PAL.outline },
  mace_iron: { shape: 'mace', a: PAL.steel2, A: PAL.steel1, h: PAL.steel3 },
  mace_blood: { shape: 'mace', a: PAL.threat2, A: PAL.threat0, h: PAL.bone3 },
  hammer_fire: { shape: 'hammer', a: '#3a2a3a', A: PAL.outline, h: PAL.fire2 },
  chain: { shape: 'chain', a: PAL.steel1, A: PAL.steel0 },
  dagger_steel: { shape: 'dagger', a: PAL.steel3, g: PAL.gold2 },
  dagger_blood: { shape: 'dagger', a: PAL.threat2, g: PAL.bone2 },
  greatsword: { shape: 'greatsword', a: PAL.steel2, g: PAL.steel1 },
  greatsword_dark: { shape: 'greatsword', a: '#3a2a3a', A: PAL.outline, g: PAL.fire2 },
  greataxe: { shape: 'axe', a: '#e8d24a', A: '#8a6a1a', g: PAL.earth1 },
  greatstaff: { shape: 'staff', a: PAL.steel2, h: PAL.ice, A: PAL.steel0 },
  greatstaff_dark: { shape: 'staff', a: PAL.outline, h: PAL.fire2, A: PAL.threat0 },
  sword_noble: { shape: 'sword', a: '#e8ecf2', g: PAL.gold3 },
  shield_chain: { shape: 'shield', a: PAL.steel1, A: PAL.outline, g: PAL.fire1 },
  hood_dark: { shape: 'hood', a: '#2a2830', A: PAL.outline },
  hood_blood: { shape: 'hood', a: PAL.threat1, A: PAL.threat0 },
  helm_bone: { shape: 'helm', a: PAL.bone2, A: PAL.bone0 },
  helm_obsidian: { shape: 'helm', a: '#3a2a3a', A: PAL.outline },
  crown: { shape: 'crown', a: '#cfd8e3', g: '#cfd8e3' },
  crown_dark: { shape: 'crown', a: PAL.threat2, g: '#3a2a3a' },
  robe_sea: { shape: 'robe', a: '#3d6a6a', A: '#1f3a3a', g: '#7cd0c0' },
  plate_blood: { shape: 'tunic', a: PAL.threat1, A: PAL.threat0, g: PAL.bone2 },
  plate_chain: { shape: 'tunic', a: PAL.steel1, A: PAL.outline, g: PAL.fire2 },
  gloves_silk: { shape: 'gloves', a: '#e8ecf2', A: '#9aa4b0', g: PAL.night1 },
  gauntlets_fire: { shape: 'gloves', a: '#3a2a3a', A: PAL.outline, g: PAL.fire2 },
  boots_ash: { shape: 'boots', a: '#5a5458', A: '#2a2628', g: PAL.fire1 },
  ring_sea: { shape: 'ring', a: '#2a2830', h: '#7cd0c0', g: '#5fb3a8' },
  ring_dark: { shape: 'ring', a: PAL.outline, h: PAL.threat3, g: PAL.steel1 },
  amulet_sulfur: { shape: 'amulet', a: '#e8d24a', h: '#fff4a0', g: PAL.earth1 },
  pick: { shape: 'pick', a: PAL.steel2, A: PAL.steel1 },
  pick_steel: { shape: 'pick', a: PAL.steel3, A: PAL.ice },
  repair_kit: { shape: 'repair_kit', a: PAL.steel2, h: PAL.steel2, x: { w: PAL.steel3 } },
  ration: { shape: 'parcel', a: '#a89070', A: '#6a5640', h: '#d0bc98', g: PAL.bone2 },
  water: { shape: 'skin', a: '#7a5a3a', A: '#3a2a1a', h: '#4f8fc9' },
  bandage: { shape: 'roll', a: '#e9e1cc', A: '#a89f88', h: '#ffffff', g: PAL.threat2 },
  painkiller: { shape: 'pills', a: '#b48ad8', A: '#5a3a78', h: '#ecd8ff', x: { W: PAL.bone1 } },
  hemostatic: { shape: 'salve_jar', a: PAL.bone2, A: PAL.bone1, h: PAL.bone3, g: PAL.threat2 },
  tourniquet: { shape: 'windlass', a: '#8a7a52', A: '#4a4028', h: '#b8a878', g: PAL.threat2 },
  splint: { shape: 'splint', a: '#e9e1cc' },
  scrap_metal: { shape: 'scrap', a: PAL.steel2, A: PAL.steel0, h: PAL.steel3 },
  leather_scrap: { shape: 'patches', a: '#8a5a32', A: '#4a2e1a', h: '#b07a4a', g: PAL.bone2 },
  arcane_shard: { shape: 'shard_small', a: PAL.magic2, A: PAL.magic0, h: '#e8d8ff' },
  salted_meat: { shape: 'meat', a: '#a8492a', A: '#5a2014', h: '#e08a6a' },
  cave_mushroom: { shape: 'shroom', a: '#6a5a8a', A: '#3a2e50', h: '#b8a8d8' },
  stew: { shape: 'bowl_spoon', a: '#8a4a1a', A: '#4a2e1a', h: '#e08a4a', g: PAL.earth2, x: { G: PAL.earth1 } },
  broth: { shape: 'pot', a: '#c9a03a', A: '#4a2e1a', h: PAL.bone2, g: PAL.steel0, x: { G: PAL.stone0 } },
  stale_bread: { shape: 'bread', a: '#9a7a4a', A: '#5a4428', h: '#c8a878', g: '#7a5a3a' },
  wrinkled_apple: { shape: 'apple', a: '#a8402a', A: '#5a1e14', h: '#e0906a', g: PAL.moss2 },
  jerky: { shape: 'strips', a: '#7a3a20', A: '#3a160c', h: '#b8683a' },
  aged_cheese: { shape: 'wedge', a: '#e0b84a', A: '#8a6a1a', h: '#f8e08a' },
  watered_wine: { shape: 'jug', a: '#a8603a', A: '#5a2e1a', h: '#d89060' },
  bitter_tea: { shape: 'mug', a: '#7a8a4a', A: '#3a4424', h: PAL.bone2, g: PAL.earth3, x: { G: PAL.earth1 } },
  // ── Crafteo (bloque 2): materias nuevas, intermedios y planos ──
  old_wood: { shape: 'plank', a: '#8a5a32', A: '#4a2e1a', h: '#b07a4a', x: { W: PAL.steel1 } },
  haft: { shape: 'stick', a: '#b07a4a', A: '#6a4a2a' },
  ragged_cloth: { shape: 'rag', a: '#8a8270', A: '#5a5444', h: '#b0a890' },
  cloth: { shape: 'cloth_stack', a: '#c8bea0', A: '#8a8270', h: '#ece2c8' },
  cloth_shroud: { shape: 'drape', a: '#9ad8c8', A: '#4a8878', h: '#e0fff8', g: PAL.steel1 },
  cloth_ash: { shape: 'spool', a: '#6a6458', A: '#3a3630', h: '#e8d24a', g: PAL.fire1 },
  bitter_herb: { shape: 'herbs', a: PAL.moss2, g: PAL.moss2, x: { G: PAL.moss1, y: PAL.gold2 } },
  goat_milk: { shape: 'pail', a: '#f0ece0', h: '#ffffff', g: PAL.steel1 },
  sour_wine: { shape: 'cask', a: PAL.earth3, A: PAL.earth1, h: '#b07a4a', g: PAL.steel0, x: { G: PAL.stone0 } },
  ingot_scrap: { shape: 'ingot_lumpy', a: PAL.steel1, A: PAL.steel0, h: PAL.steel2 },
  ingot_copper: { shape: 'ingot_trap', a: '#c8763a', A: '#7a4020', h: '#f0a870', g: '#9a5a2a' },
  ingot_iron: { shape: 'ingot', a: PAL.steel2, A: PAL.steel1, h: PAL.steel3 },
  ingot_silver: { shape: 'ingot_stack', a: '#cfd8e3', A: '#8a94a0', h: '#ffffff' },
  ingot_obsidian: { shape: 'ingot_bar', a: '#3a2a3a', A: '#140f18', h: '#8a5a8a' },
  ingot_hell: { shape: 'ingot_flame', a: PAL.threat1, A: PAL.threat0, h: PAL.threat2, g: PAL.fire2, x: { y: PAL.fire3, r: PAL.fire2 } },
  grip: { shape: 'wrap', a: '#6a4a32', A: '#3a281a', h: '#b07a4a', g: PAL.steel2, x: { G: PAL.steel1 } },
  strap_tan: { shape: 'belt_coil', a: '#a8703a', A: '#5a3a1a', g: PAL.steel2 },
  leather_tan: { shape: 'hide_roll', a: '#a8703a', A: '#5a3a1a', h: '#d8a060', g: PAL.earth1 },
  leather_fire: { shape: 'pelt', a: '#7a4a2a', A: '#3a2010', h: '#a87040', g: '#e8d24a' },
  crystal: { shape: 'gem', a: PAL.magic2, A: PAL.magic0, h: '#ffffff' },
  crystal_ecto: { shape: 'cluster', a: '#7cd0c0', A: '#2a6a5a', h: '#e0fff8' },
  crystal_sulfur: { shape: 'cube', a: '#e8d24a', A: '#8a6a1a', h: '#fff4a0' },
  parchment: { shape: 'scroll', a: '#e0d0a8', A: '#a89070', h: '#f8ecd0', g: '#8a6a4a' },
  ink: { shape: 'inkwell', a: '#2a2440', A: '#14101e', h: PAL.bone2, x: { w: '#c9d6e3' } },
  pitch: { shape: 'tar', a: '#3a3028', A: '#18120e', h: '#8a7a6a' },
  powder: { shape: 'horn', a: PAL.bone2, A: PAL.bone0, h: PAL.bone3, g: PAL.steel1, x: { G: PAL.steel0 } },
  bomb_nails: { shape: 'orb', a: '#5a5650', A: '#26231f', h: '#b8b0a0' },
  flask_pitch: { shape: 'potion', a: '#3a2a1a', A: '#140c06', h: '#e8752b' },
  bomb_silver: { shape: 'orb', a: '#a8b4c4', A: '#4a5260', h: '#f0f4fa' },
  flask_sulfur: { shape: 'potion', a: '#e8d24a', A: '#8a6a1a', h: '#ff8a3a' },
  blueprint: { shape: 'scroll', a: '#3d6a9a', A: '#1f3a5a', h: '#a8c8f0', g: '#e9e1cc' },
  blueprint_gold: { shape: 'scroll', a: '#3a2a1a', A: '#1a120a', h: PAL.gold3, g: PAL.gold2 },
  surgery_kit: { shape: 'medkit', a: PAL.steel2, g: PAL.threat2 },
  // fase 2: claves propias de objetos que compartían icono
  obsidian_shard: { shape: 'shard_jag', a: '#3a2a3a', A: '#140f18', h: PAL.threat2 },
  sulfur: { shape: 'lumps', a: '#e8d24a', A: '#8a6a1a', h: '#fff4a0' },
  ectoplasm: { shape: 'goo', a: '#7cd0c0', A: '#2a6a5a', h: '#e0fff8', x: { k: '#1f3a3a' } },
  ancient_bone: { shape: 'bone', a: PAL.bone2, A: PAL.bone0, h: PAL.bone3 },
  blessed_silver: { shape: 'holy_cross', a: '#cfd8e3', A: '#8a94a0', h: '#ffffff', x: { y: PAL.gold3 } },
  flour_sack: { shape: 'flour_sack', a: '#e8e0cc', A: '#a89f88', h: '#ffffff', g: PAL.earth3 },
  // fase 3: una clave por arma y pieza de armadura
  rusty_sword: { shape: 'rusty_sword', a: '#8a6a5a', x: { w: '#b0a090' } },
  recruit_sword: { shape: 'recruit_sword', a: PAL.steel1 },
  short_sword: { shape: 'short_sword', a: PAL.steel2 },
  iron_sword: { shape: 'iron_sword', a: PAL.steel2 },
  tempered_sword: { shape: 'tempered_sword', a: PAL.steel2, h: PAL.steel3 },
  knight_sword: { shape: 'knight_sword', a: PAL.steel3, g: PAL.gold3 },
  sepulchral_sword: { shape: 'sepulchral_sword', a: PAL.steel3, g: PAL.gold3 },
  silver_forged_sword: { shape: 'silver_forged_sword', a: '#cfd8e3', g: PAL.gold3, x: { w: '#ffffff' } },
  gravewarden_blade: { shape: 'gravewarden_blade', a: PAL.steel1, g: PAL.bone1 },
  dukes_rapier: { shape: 'dukes_rapier', a: '#e8ecf2', g: PAL.gold3 },
  dread_blade: { shape: 'dread_blade', a: PAL.threat2, A: PAL.threat0, g: PAL.magic2 },
  hellforged_blade: { shape: 'hellforged_blade', a: PAL.threat1, A: PAL.threat0, g: '#3a2a3a', x: { w: PAL.threat3, y: PAL.fire3 } },
  obsidian_sword: { shape: 'obsidian_sword', a: '#3a2a3a', A: '#140f18', g: PAL.threat2, x: { w: '#8a5a8a' } },
  obsidian_greatblade: { shape: 'obsidian_greatblade', a: '#3a2a3a', A: '#140f18', g: PAL.threat2, x: { w: '#8a5a8a' } },
  jailer_greatsword: { shape: 'jailer_greatsword', a: PAL.steel2, g: PAL.steel1 },
  throne_greatsword: { shape: 'throne_greatsword', a: '#3a2a3a', A: PAL.outline, g: PAL.fire2, x: { y: PAL.fire2 } },
  bone_dagger: { shape: 'bone_dagger', a: PAL.bone2, g: PAL.bone1, x: { w: PAL.bone3 } },
  keen_dagger: { shape: 'keen_dagger', a: PAL.bone2, g: PAL.bone1 },
  parry_dagger: { shape: 'parry_dagger', a: PAL.steel3, g: PAL.gold2 },
  umbral_ritual_dagger: { shape: 'umbral_ritual_dagger', a: PAL.threat2, g: PAL.bone2 },
  battle_axe: { shape: 'battle_axe', a: PAL.steel2, g: PAL.gold2 },
  tempered_axe: { shape: 'tempered_axe', a: PAL.steel3, A: PAL.steel1, g: PAL.gold2 },
  executioner_axe: { shape: 'executioner_axe', a: PAL.steel3, A: PAL.steel1, g: PAL.threat2 },
  headsman_axe: { shape: 'headsman_axe', a: PAL.steel1, A: PAL.steel0, g: PAL.threat2 },
  chain_axe: { shape: 'chain_axe', a: PAL.steel3, A: PAL.steel1, g: PAL.threat2 },
  bonereaver: { shape: 'bonereaver', a: PAL.bone2, A: PAL.bone0, g: PAL.magic2 },
  requiem_axe: { shape: 'requiem_axe', a: PAL.bone1, A: PAL.bone0, g: PAL.magic2 },
  sulfur_greataxe: { shape: 'sulfur_greataxe', a: '#e8d24a', A: '#8a6a1a', g: PAL.earth1 },
  iron_mace: { shape: 'iron_mace', a: PAL.steel1, A: PAL.steel0, h: PAL.steel2 },
  war_mace: { shape: 'war_mace', a: PAL.steel2, A: PAL.steel1, h: PAL.steel3 },
  blessed_mace: { shape: 'blessed_mace', a: '#cfd8e3', A: '#8a94a0', h: '#ffffff', x: { y: PAL.gold3 } },
  blood_mace: { shape: 'blood_mace', a: PAL.threat2, A: PAL.threat0, h: PAL.bone3 },
  ignaroth_hammer: { shape: 'ignaroth_hammer', a: '#3a2a3a', A: PAL.outline, h: PAL.fire2 },
  guard_spear: { shape: 'guard_spear', a: PAL.steel2, h: PAL.steel3 },
  femur_spear: { shape: 'femur_spear', a: PAL.bone2, h: PAL.bone3 },
  drowned_trident: { shape: 'drowned_trident', a: '#5fb3a8', h: '#bff0e8' },
  recruit_staff: { shape: 'recruit_staff', a: PAL.earth3, h: '#b07a4a' },
  apprentice_staff: { shape: 'apprentice_staff', a: PAL.ice, h: PAL.bone3 },
  ash_staff: { shape: 'ash_staff', a: PAL.moss2, h: '#8fb070' },
  ossuary_staff: { shape: 'ossuary_staff', a: PAL.bone2, h: PAL.bone3 },
  cavern_staff: { shape: 'cavern_staff', a: PAL.ice, A: '#3d7be0', h: '#ffffff' },
  frost_staff: { shape: 'frost_staff', a: PAL.ice, A: '#3d7be0', h: '#ffffff' },
  requiem_staff: { shape: 'requiem_staff', a: '#cfd8e3', A: '#3d7be0', h: '#ffffff' },
  ember_staff: { shape: 'ember_staff', a: PAL.fire1, A: PAL.fire0, h: PAL.fire3 },
  sulfur_staff: { shape: 'sulfur_staff', a: '#e8d24a', A: '#8a6a1a', h: PAL.fire3, g: PAL.steel0 },
  brimstone_scepter: { shape: 'brimstone_scepter', a: PAL.fire1, A: PAL.fire0, h: PAL.fire3 },
  runic_staff: { shape: 'runic_staff', a: PAL.magic2, A: PAL.magic1, h: PAL.magic3, x: { y: PAL.magic3 } },
  ecto_staff: { shape: 'ecto_staff', a: '#7cd0c0', A: PAL.magic1, h: '#e0fff8' },
  shroud_staff: { shape: 'shroud_staff', a: '#9ad8c8', A: PAL.magic1, h: PAL.magic3, x: { G: '#4a8878' } },
  abyss_scepter: { shape: 'abyss_scepter', a: PAL.magic1, A: PAL.magic1, h: PAL.threat2, x: { k: PAL.outline } },
  jailer_greatstaff: { shape: 'jailer_greatstaff', a: PAL.steel2, A: PAL.steel0, h: PAL.ice, g: PAL.steel0, x: { y: PAL.ice } },
  abyss_greatstaff: { shape: 'abyss_greatstaff', a: PAL.magic0, A: PAL.threat0, h: PAL.fire2 },
  birch_wand: { shape: 'birch_wand', a: PAL.bone2, h: PAL.bone3 },
  ash_wand: { shape: 'ash_wand', a: PAL.fire1, h: PAL.fire3 },
  vertebra_wand: { shape: 'vertebra_wand', a: '#7cff9a', h: PAL.bone3 },
  wooden_shield: { shape: 'wooden_shield', a: PAL.earth3, A: PAL.earth1, h: '#b07a4a', g: PAL.steel1, x: { y: PAL.steel2 } },
  plank_shield: { shape: 'plank_shield', a: PAL.earth2, A: PAL.earth1, h: PAL.earth3, g: PAL.steel0 },
  iron_shield: { shape: 'iron_shield', a: PAL.steel2, A: PAL.steel1, g: PAL.steel0 },
  bastion_shield: { shape: 'bastion_shield', a: PAL.night2, A: PAL.night1, g: PAL.steel2, x: { y: PAL.gold2 } },
  bone_bulwark: { shape: 'bone_bulwark', a: PAL.bone1, A: PAL.bone0, g: PAL.gold2 },
  headstone_shield: { shape: 'headstone_shield', a: PAL.stone5, A: PAL.stone2, h: '#a8a2ae', g: PAL.gold2 },
  demonscale_shield: { shape: 'demonscale_shield', a: PAL.threat1, A: PAL.threat0, h: PAL.threat2, g: '#3a2a3a' },
  chain_shield: { shape: 'chain_shield', a: PAL.steel0, A: PAL.stone0, h: PAL.steel2, g: PAL.steel1 },
  worn_grimoire: { shape: 'worn_grimoire', a: PAL.earth2, A: PAL.earth1, g: PAL.gold2 },
  arcane_tome: { shape: 'arcane_tome', a: PAL.magic1, A: PAL.magic0, g: PAL.gold2 },
  eclipse_grimoire: { shape: 'eclipse_grimoire', a: PAL.magic0, A: PAL.outline, g: PAL.gold2, x: { G: PAL.gold1, k: PAL.outline } },
  funeral_grimoire: { shape: 'funeral_grimoire', a: PAL.night1, A: PAL.outline, g: PAL.magic2 },
  burning_tome: { shape: 'burning_tome', a: PAL.threat1, A: PAL.threat0, g: PAL.fire1, x: { y: PAL.fire3 } },
  murky_orb: { shape: 'murky_orb', a: '#6f7f96', A: '#2f3542', h: '#cfd8e3' },
  ossuary_orb: { shape: 'ossuary_orb', a: PAL.bone2, A: PAL.bone0, h: PAL.bone3, x: { e: PAL.bone1, E: PAL.bone0 } },
  queens_veil: { shape: 'queens_veil', a: PAL.ice, A: '#3d7be0', h: '#ffffff', g: PAL.gold2 },
  magma_orb: { shape: 'magma_orb', a: '#3a2a2a', A: '#140f18', h: PAL.fire3, g: PAL.steel0, x: { y: PAL.fire2, G: PAL.stone0 } },
  abyss_eye: { shape: 'abyss_eye', a: PAL.threat2, A: PAL.threat0, h: '#ffef6a', g: PAL.steel0, x: { G: PAL.stone0, r: PAL.threat1 } },
  pitch_torch: { shape: 'pitch_torch', a: PAL.fire1, A: PAL.fire0, h: PAL.fire3 },
  infernal_torch: { shape: 'infernal_torch', a: PAL.threat2, A: PAL.threat0, h: '#ffef6a', g: '#3a2a3a', x: { G: PAL.outline } },
  ferryman_lantern: { shape: 'ferryman_lantern', a: '#7cff9a', A: '#2a5a3a', h: '#d8ffe0', g: PAL.steel1 },
  leather_hood: { shape: 'leather_hood', a: PAL.earth2, A: PAL.earth1 },
  sentinel_cap: { shape: 'sentinel_cap', a: PAL.earth2, A: PAL.earth1, g: PAL.earth3, x: { G: PAL.earth1 } },
  mourner_hood: { shape: 'mourner_hood', a: PAL.stone1, A: PAL.earth1, h: PAL.stone3 },
  ash_cowl: { shape: 'ash_cowl', a: '#5a5458', A: '#2a2628' },
  cult_hood: { shape: 'cult_hood', a: PAL.threat1, A: PAL.threat0 },
  jailer_hood: { shape: 'jailer_hood', a: PAL.stone1, A: PAL.outline },
  iron_helm: { shape: 'iron_helm', a: PAL.steel2, A: PAL.steel1 },
  guard_helm: { shape: 'guard_helm', a: PAL.steel2, A: PAL.steel1, g: PAL.steel2, x: { G: PAL.steel1 } },
  knight_helm: { shape: 'knight_helm', a: PAL.steel3, A: PAL.gold1, g: PAL.threat2, x: { y: PAL.threat3 } },
  silver_helm: { shape: 'silver_helm', a: '#cfd8e3', A: '#8a94a0', x: { y: PAL.gold2 } },
  hellsteel_helm: { shape: 'hellsteel_helm', a: '#3a2a3a', A: PAL.outline, x: { y: PAL.fire2, w: '#8a5a8a' } },
  obsidian_helm: { shape: 'obsidian_helm', a: '#3a2a3a', A: PAL.outline },
  bone_mask: { shape: 'bone_mask', a: PAL.bone2, A: PAL.bone0, x: { E: PAL.bone1 } },
  dukes_crown: { shape: 'dukes_crown', a: '#cfd8e3', g: '#cfd8e3' },
  belzar_broken_crown: { shape: 'belzar_broken_crown', a: PAL.threat2, g: '#3a2a3a', x: { G: PAL.outline, y: PAL.threat2 } },
  wizard_hat: { shape: 'wizard_hat', a: PAL.night2, A: PAL.night1, g: PAL.gold2 },
  recruit_doublet: { shape: 'recruit_doublet', a: PAL.earth2, A: PAL.earth1, g: PAL.earth0 },
  padded_tunic: { shape: 'padded_tunic', a: PAL.earth3, A: PAL.earth2, g: PAL.earth1 },
  linen_robe: { shape: 'linen_robe', a: PAL.bone1, A: PAL.bone0, g: PAL.night2 },
  recruit_robe: { shape: 'recruit_robe', a: PAL.stone5, A: PAL.stone3, g: PAL.earth3 },
  shadow_robe: { shape: 'shadow_robe', a: PAL.stone1, A: PAL.outline, g: PAL.magic1 },
  shroud_robe: { shape: 'shroud_robe', a: '#9ad8c8', A: '#4a8878', g: '#e0fff8' },
  soaked_robe: { shape: 'soaked_robe', a: '#3d6a6a', A: '#1f3a3a', g: '#7cd0c0' },
  archmage_robe: { shape: 'archmage_robe', a: PAL.night2, A: PAL.night1, g: PAL.gold2, x: { y: PAL.gold3 } },
  ash_robe: { shape: 'ash_robe', a: '#5a5458', A: '#2a2628', h: PAL.fire2, g: PAL.fire1 },
  bastion_plate: { shape: 'bastion_plate', a: PAL.steel2, A: PAL.steel1, g: PAL.night2 },
  chain_cuirass: { shape: 'chain_cuirass', a: PAL.steel1, A: PAL.outline, g: PAL.fire2 },
  demonblood_plate: { shape: 'demonblood_plate', a: PAL.threat1, A: PAL.threat0, g: '#3a2a3a' },
  dried_blood_cuirass: { shape: 'dried_blood_cuirass', a: PAL.threat1, A: PAL.threat0, g: '#3a281a' },
  hellsteel_plate: { shape: 'hellsteel_plate', a: '#3a2a3a', A: PAL.outline, h: '#8a5a8a', g: PAL.fire1, x: { G: PAL.fire2 } },
  silver_plate: { shape: 'silver_plate', a: '#cfd8e3', A: '#8a94a0', h: '#ffffff', g: PAL.night2, x: { y: PAL.gold2 } },
  leather_gloves: { shape: 'leather_gloves', a: PAL.earth3, A: PAL.earth2, g: PAL.earth1 },
  leather_bracers: { shape: 'leather_bracers', a: PAL.earth3, A: PAL.earth1, h: '#b07a4a', g: '#3a281a' },
  silver_gauntlets: { shape: 'silver_gauntlets', a: '#cfd8e3', A: '#8a94a0', h: '#ffffff', g: PAL.night2, x: { y: PAL.gold2 } },
  blackglass_helm: { shape: 'hellsteel_helm', a: '#2a2238', A: PAL.outline, x: { y: '#9a80c0', w: '#c8b8e8' } },
  sulfurhide_gauntlets: { shape: 'demon_gauntlets', a: '#8a7a2a', A: '#4a3a10', h: '#2a2238', g: '#c0a830' },
  bastion_aegis: { shape: 'bastion_shield', a: '#2a2238', A: PAL.outline, g: PAL.gold2, x: { y: '#9a80c0' } },
  demon_gauntlets: { shape: 'demon_gauntlets', a: PAL.threat1, A: PAL.threat0, h: PAL.steel3, g: '#3a2a3a' },
  forge_gauntlets: { shape: 'forge_gauntlets', a: '#3a2a3a', A: PAL.outline, g: PAL.fire2 },
  funeral_silk_gloves: { shape: 'funeral_silk_gloves', a: '#e8ecf2', A: '#9aa4b0', g: PAL.night1 },
  worn_boots: { shape: 'worn_boots', a: PAL.earth2, A: PAL.earth1, g: PAL.earth0 },
  courtyard_boots: { shape: 'courtyard_boots', a: PAL.earth3, A: PAL.earth1, g: PAL.earth0 },
  silt_boots: { shape: 'silt_boots', a: '#4d5a3a', A: PAL.moss0, h: '#7a8a5a', g: PAL.stone1 },
  swift_boots: { shape: 'swift_boots', a: PAL.night2, A: PAL.night1, g: PAL.ice },
  grave_boots: { shape: 'grave_boots', a: PAL.stone1, A: PAL.outline, g: PAL.steel2 },
  cinder_boots: { shape: 'cinder_boots', a: '#3a2a3a', A: PAL.outline, g: PAL.fire1, x: { y: PAL.fire3 } },
  ash_boots: { shape: 'ash_boots', a: '#5a5458', A: '#2a2628', g: PAL.fire1 },
  // fase 4: una clave por objeto
  copper_ring: { shape: 'copper_ring', a: PAL.moss2, h: PAL.bone3, g: '#c8763a', x: { G: '#7a4020' } },
  ring_of_embers: { shape: 'ring_of_embers', a: PAL.threat2, h: PAL.threat3, g: PAL.gold2, x: { y: PAL.fire2 } },
  veiled_ring: { shape: 'veiled_ring', a: PAL.ice, h: '#cfd8e3', g: PAL.steel2, x: { G: PAL.steel1 } },
  ember_ring: { shape: 'ember_ring', a: PAL.fire1, h: PAL.steel1, g: PAL.steel0, x: { y: PAL.fire2, G: PAL.stone0 } },
  broken_shackles: { shape: 'broken_shackles', a: PAL.moss2, h: PAL.steel2, g: PAL.steel1, x: { G: PAL.steel0 } },
  black_coral_ring: { shape: 'black_coral_ring', a: PAL.stone1, h: '#7cd0c0', g: '#5fb3a8', x: { G: '#2a6a5a' } },
  condemned_ring: { shape: 'condemned_ring', a: PAL.outline, h: PAL.threat3, g: PAL.steel0, x: { G: PAL.stone0 } },
  bone_amulet: { shape: 'bone_amulet', a: PAL.bone2, h: PAL.bone3, g: PAL.earth2 },
  heart_of_umbravel: { shape: 'heart_of_umbravel', a: PAL.threat2, A: PAL.threat1, h: PAL.threat3, g: PAL.gold2 },
  reliquary_amulet: { shape: 'reliquary_amulet', a: PAL.earth1, h: PAL.bone3, g: PAL.gold2, x: { G: PAL.gold1 } },
  heart_of_belzar: { shape: 'heart_of_belzar', a: PAL.fire1, h: PAL.fire3, g: PAL.steel0, x: { G: PAL.stone0 } },
  phalanx_rosary: { shape: 'phalanx_rosary', a: PAL.bone2, h: PAL.bone3, g: PAL.bone1 },
  sulfur_amulet: { shape: 'sulfur_amulet', a: '#e8d24a', A: '#8a6a1a', h: '#fff4a0', g: PAL.earth2 },
  blood_gem: { shape: 'blood_gem', a: PAL.threat2, A: PAL.threat1, h: '#ff9aa8' },
  gilded_skull: { shape: 'gilded_skull', a: PAL.gold2 },
  infernal_crown_shard: { shape: 'infernal_crown_shard', a: PAL.gold2, g: PAL.gold2, x: { y: PAL.fire1, r: PAL.threat2 } },
  nail_bomb: { shape: 'nail_bomb', a: '#8a6a4a', A: '#4a3a2a', h: '#b09070', x: { w: PAL.steel2, y: PAL.fire2 } },
  pitch_flask: { shape: 'pitch_flask', a: '#3a2a1a', A: '#140c06', h: PAL.fire1, x: { w: '#c9d6e3', e: PAL.bone2, E: PAL.bone1, y: PAL.fire3 } },
  silver_shrapnel: { shape: 'silver_shrapnel', a: '#a8b4c4', A: '#4a5260', h: '#f0f4fa', x: { y: PAL.fire2 } },
  sulfur_flask: { shape: 'sulfur_flask', a: '#e8d24a', A: '#8a6a1a', h: PAL.fire1, x: { w: '#c9d6e3', y: PAL.fire3, e: PAL.bone2 } },
  iron_key: { shape: 'iron_key', a: PAL.steel2, g: PAL.steel1 },
  bone_key: { shape: 'bone_key', a: PAL.steel2, g: PAL.steel2, x: { e: PAL.bone2 } },
  sulfur_key: { shape: 'sulfur_key', a: PAL.steel2, g: '#e8d24a', x: { y: PAL.fire1 } },
  relic_key: { shape: 'relic_key', a: PAL.steel2, g: PAL.gold2, x: { y: PAL.gold3, r: PAL.threat2 } },
  steel_pick: { shape: 'steel_pick', a: PAL.steel3, A: PAL.ice },
  backpack_basic: { shape: 'backpack_basic', a: '#8a5a2b', A: '#5e3b1a', h: '#a87240', g: PAL.gold2 },
  backpack_30: { shape: 'backpack_30', a: '#6b6f7a', A: '#3c3f47', h: '#a8b4c0', g: PAL.steel2 },
  backpack_36: { shape: 'backpack_36', a: '#3f6b2a', A: '#25401a', h: '#7fbf5a', g: PAL.gold2 },
  // comida y bebida con beneficio e ingredientes (12/12)
  honey_bread: { shape: 'honey_bread', a: '#c9873a', A: '#7a4a1a', h: '#e8b86a', g: PAL.earth2, x: { y: PAL.gold2 } },
  roast_strips: { shape: 'roast_strips', a: '#8a3a1a', A: '#4a1a0a', h: '#c8683a' },
  herb_infusion: { shape: 'herb_infusion', a: '#7a8a4a', h: PAL.bone2, g: PAL.moss2, x: { G: PAL.moss1 } },
  trail_stew: { shape: 'trail_stew', a: '#c9873a', A: '#7a4a1a', h: '#e8b86a', g: PAL.moss2, x: { r: '#8a3a1a' } },
  smoked_fish: { shape: 'smoked_fish', a: '#9a6a3a', A: '#5a3a1a', h: '#c8a070', g: PAL.earth2, x: { k: PAL.outline } },
  bone_broth: { shape: 'bone_broth', a: '#d9b86a', A: '#8a6a2a', h: '#f8e8b0', g: PAL.earth2, x: { G: PAL.earth1, e: PAL.bone3, E: PAL.bone1 } },
  spiced_wine: { shape: 'spiced_wine', a: '#8a3a3a', A: '#4a1a1a', h: '#b86a5a', g: PAL.gold2 },
  hunter_pie: { shape: 'hunter_pie', a: '#c9873a', A: '#7a4a1a', h: '#e8b86a', g: PAL.steel1, x: { G: PAL.steel0 } },
  ember_liquor: { shape: 'ember_liquor', a: PAL.fire1, h: PAL.fire2, g: PAL.steel1, x: { y: PAL.fire3, G: PAL.steel0 } },
  garth_feast: { shape: 'garth_feast', a: '#a8492a', A: '#5a2014', h: '#e08a6a', g: PAL.steel1, x: { e: PAL.bone3, E: PAL.bone1, G: PAL.steel0 } },
  bastion_mead: { shape: 'bastion_mead', a: '#e8c87a', A: '#8a6a2a', h: '#fff4c0', g: PAL.gold2 },
  wild_honey: { shape: 'wild_honey', a: PAL.gold2, A: PAL.gold1, h: PAL.gold3, x: { y: PAL.fire1 } },
  blind_fish: { shape: 'blind_fish', a: '#cfd8e3', A: '#8a94a0', h: '#ffffff', x: { w: '#ffffff', k: PAL.outline } },
  beast_heart: { shape: 'beast_heart', a: PAL.threat1, A: PAL.threat0, h: PAL.threat2, x: { r: PAL.threat3, e: PAL.threat2, E: PAL.threat1 } },
  rune_vampire: { shape: 'rune_vampire', a: PAL.stone2, A: PAL.stone1, h: PAL.threat2 },
  rune_might: { shape: 'rune_stone', a: '#a84a2a', A: '#5a2010', h: '#ffc0a0' },
  rune_keen: { shape: 'rune_swift', a: '#c0c8d8', A: '#5a6070', h: '#ffffff' },
  rune_ward: { shape: 'rune_hermit', a: '#4a6ab0', A: '#1a2a5a', h: '#c0d8ff' },
  rune_frost: { shape: 'rune_swift', a: '#6ac0e0', A: '#1a5a7a', h: '#e0f8ff' },
  rune_executioner: { shape: 'rune_vampire', a: '#5a1a1a', A: '#200808', h: '#ff6050' },
  rune_sage: { shape: 'rune_hermit', a: '#8a7ac0', A: '#3a2a6a', h: '#fff0a0' },
  rune_stone: { shape: 'rune_stone', a: PAL.stone5, A: PAL.stone3, h: PAL.bone2 },
  rune_hermit: { shape: 'rune_hermit', a: PAL.moss1, A: PAL.moss0, h: '#b8e0a0' },
  rune_swift: { shape: 'rune_swift', a: PAL.night2, A: PAL.night1, h: PAL.ice },
};

/** Plano: hoja azul (dorada si es legendario) con la silueta del objeto que fabrica (sprites únicos, fase 4). */
function drawBlueprint(resultKey: string, gold: boolean): Canvas {
  const [paper, edge, fill, line, mid, dark] = gold
    ? ['#2a1e12', '#140c06', '#5a4220', '#f8dc7a', '#b8903a', '#3a2a14']
    : ['#1f3a5a', '#0f1f33', '#3d6a9a', '#cfe4ff', '#7fa8d8', '#2a4a70'];
  const p = new Pix(12, 12);
  p.rect(0, 0, 12, 12, paper);
  p.rect(0, 0, 12, 1, edge); p.rect(0, 11, 12, 1, edge); p.rect(0, 0, 1, 12, edge); p.rect(11, 0, 1, 12, edge);
  p.ctx.clearRect(11, 0, 1, 1); p.px(10, 0, edge); p.px(11, 1, edge); p.px(10, 1, line);
  const src = drawIcon(resultKey).getContext('2d')!.getImageData(0, 0, 12, 12).data;
  const out = parseInt(PAL.outline.slice(1), 16);
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 12; x++) {
      const i = (y * 12 + x) * 4;
      if (!src[i + 3]) continue;
      const r = src[i], g = src[i + 1], b = src[i + 2];
      if (((r << 16) | (g << 8) | b) === out) { p.px(x, y, line); continue; }
      const lum = 0.3 * r + 0.59 * g + 0.11 * b;
      p.px(x, y, lum > 140 ? mid : lum < 60 ? dark : fill);
    }
  return p.c;
}

export function drawIcon(key: string): Canvas {
  if (key.startsWith('bp:') || key.startsWith('bpg:')) return drawBlueprint(key.slice(key.indexOf(':') + 1), key.startsWith('bpg:'));
  const v = ICONS[key] ?? ICONS.coin;
  const shape = ICON_SHAPES[v.shape];
  const pal: Record<string, string> = {
    a: v.a, A: v.A ?? shade(v.a, -0.35), h: v.h ?? shade(v.a, 0.45), g: v.g ?? PAL.gold2, G: PAL.gold1, y: PAL.gold3,
    w: PAL.steel3, b: PAL.earth2, B: PAL.earth1, k: PAL.outline, r: PAL.threat1, e: PAL.bone2, E: PAL.bone1,
  };
  if (GLASS_SHAPES.has(v.shape)) pal.w = '#c9d6e3';
  if (v.x) Object.assign(pal, v.x);
  const p = new Pix(12, 12);
  shape.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && p.px(x, y, pal[ch] ?? v.a)));
  p.outline();
  return p.c;
}

// ── Caché de imágenes para la interfaz (React) ───────────────────────

const urlCache = new Map<string, string>();

export function scaled(c: Canvas, scale: number): Canvas {
  const [o, ctx] = canvas(c.width * scale, c.height * scale);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, 0, 0, o.width, o.height);
  return o;
}

export function cachedUrl(key: string, make: () => Canvas, scale = 1): string {
  const k = `${key}@${scale}`;
  let u = urlCache.get(k);
  if (!u) {
    u = scaled(make(), scale).toDataURL();
    urlCache.set(k, u);
  }
  return u;
}

export function iconUrl(icon: string, scale = 3): string {
  return cachedUrl(`icon:${icon}`, () => drawIcon(icon), scale);
}

export function heroUrl(classId: ClassId, ap: Appearance, scale = 4, frame = 0, pose: 'idle' | 'attack' | 'hurt' = 'idle', equipment?: Equipment, skin?: string | null): string {
  const eq = equipment ?? starterEquipment(classId);
  return cachedUrl(`hero:${classId}:${lookKey(ap)}:${lookSignature(eq)}:${skin ?? ''}:${SHEETS.size}:${frame}:${pose}`, () => drawHumanoid(heroSpec(classId, ap, eq, skin), frame, pose), scale);
}

/** Héroe de espaldas (combate). */
export function heroBackUrl(classId: ClassId, ap: Appearance, scale = 4, pose: 'idle' | 'attack' | 'hurt' = 'idle', equipment?: Equipment, skin?: string | null): string {
  const eq = equipment ?? starterEquipment(classId);
  return cachedUrl(`heroback:${classId}:${lookKey(ap)}:${lookSignature(eq)}:${skin ?? ''}:${SHEETS.size}:${pose}`, () => drawHumanoidBack(heroSpec(classId, ap, eq, skin), pose), scale);
}

/** Kael de espaldas, cuando lucha a tu lado. */
export function rivalBackUrl(scale = 4, pose: 'idle' | 'attack' | 'hurt' = 'idle'): string {
  return cachedUrl(`rivalback:${pose}`, () => drawHumanoidBack(MONSTER_SPECS.rival, pose), scale);
}

/** Cualquier compañero humanoide (Kael, mercenarios) de espaldas. */
export function allyBackUrl(sprite: string, scale = 4, pose: 'idle' | 'attack' | 'hurt' = 'idle'): string {
  const spec = MONSTER_SPECS[sprite];
  if (!spec) return monsterUrl(sprite, scale, pose);
  return cachedUrl(`allyback:${sprite}:${pose}`, () => drawHumanoidBack(spec, pose), scale);
}

/** 20/12: fotograma de una criatura con dibujo propio (combate: reposo, ataque, daño y muerte). */
export function uniqueUrl(sprite: string, pose: keyof typeof UNIQUE_SEQ, f: number, scale = 4): string {
  return cachedUrl(`useq:${sprite}:${pose}:${f}`, () => uniqueFrame(sprite, pose, f), scale);
}

export function monsterUrl(sprite: string, scale = 4, pose: 'idle' | 'attack' | 'hurt' = 'idle', frame = 0): string {
  if (UNIQUE_BEASTS.has(sprite)) return cachedUrl(`ub:${sprite}:${pose}`, () => drawUniqueBeast(sprite, 0, pose === 'idle' ? 'walk' : pose, pose === 'hurt'), scale);
  if (FLYER_SPECS[sprite]) return cachedUrl(`fly:${sprite}:${pose}`, () => drawBat(pose === 'attack' ? 0 : 1, pose === 'hurt', sprite), scale);
  if (BEAST_SPECS[sprite]) return cachedUrl(`beast:${sprite}:${pose}`, () => drawBeast(sprite, pose === 'attack' ? 1 : 0, pose === 'hurt'), scale);
  const spec = MONSTER_SPECS[sprite] ?? MONSTER_SPECS.skeleton;
  return cachedUrl(`mon:${sprite}:${pose}${frame ? ':' + frame : ''}`, () => drawHumanoid(spec, frame, pose), scale);
}

// ── Baldosas por subzona ───────────────────────────────────────────────
// Marcadores hechos por código hasta que existan las baldosas definitivas (32×16 suelos, 32×38 muros).
// Cada subzona elige un estilo de suelo y de muro y su paleta.
export interface Tileset {
  floor: 'flag' | 'mud' | 'rug' | 'wet' | 'bone' | 'marble' | 'blood' | 'lava';
  wall: 'brick' | 'palisade' | 'bone' | 'marble' | 'rock';
  /** Suelo: junta, base oscura, base, base clara, acento. */
  f: [string, string, string, string, string];
  /** Muro: luz, medio, sombra, junta, acento. */
  w: [string, string, string, string, string];
}

export const TILESETS: Record<string, Tileset> = {
  afueras: { floor: 'mud', wall: 'palisade', f: ['#241a12', '#3a2a1c', '#4a3524', '#5c4430', '#3c5130'], w: ['#7a5a3a', '#5c4128', '#3e2a18', '#24170c', '#9a7a4a'] },
  castillo: { floor: 'rug', wall: 'brick', f: ['#2a2622', '#4a443e', '#5a534b', '#6e665c', '#7a1c22'], w: ['#7a7268', '#5e574f', '#46403a', '#2a2622', '#9a6b1a'] },
  calabozos: { floor: 'wet', wall: 'brick', f: [PAL.stone1, '#2e332e', '#3a403a', '#4a524a', '#2a4a4a'], w: ['#55605a', '#414a44', '#2e3530', '#1c211e', PAL.moss1] },
  osario: { floor: 'bone', wall: 'bone', f: ['#26241f', '#3e3a33', '#4d483f', '#5e584d', PAL.bone2], w: [PAL.bone2, PAL.bone1, PAL.bone0, '#3a362e', PAL.outline] },
  catacumbas: { floor: 'wet', wall: 'brick', f: ['#162024', '#22323a', '#2a3e48', '#355060', '#2f7f8f'], w: ['#3f5a66', '#2f4650', '#20333b', '#121e24', PAL.moss1] },
  panteon: { floor: 'marble', wall: 'marble', f: ['#8a857a', '#bfbab0', '#d0cbc1', '#e2ded6', PAL.gold1], w: ['#e8e4dc', '#c9c4ba', '#a49f95', '#6e6a62', PAL.gold2] },
  carmesi: { floor: 'blood', wall: 'brick', f: ['#1e0e10', '#3a1a1c', '#4a2224', '#5c2c2c', PAL.threat1], w: ['#6b3434', '#522628', '#3a1a1c', '#200c0e', PAL.fire1] },
  puertas: { floor: 'lava', wall: 'rock', f: ['#120c0c', '#241818', '#2e1f1e', '#3a2826', PAL.fire1], w: ['#3e302e', '#2e2220', '#1e1614', '#0e0a0a', PAL.fire1] },
  rios: { floor: 'lava', wall: 'rock', f: ['#140a08', '#2a1610', '#341c14', '#40241a', PAL.fire2], w: ['#4a2e22', '#36201a', '#241410', '#120a08', PAL.fire2] },
  trono: { floor: 'lava', wall: 'rock', f: ['#0e0a10', '#1e1620', '#281e2a', '#342636', PAL.threat2], w: ['#3a2e3e', '#2a2030', '#1a1420', '#0c0810', PAL.threat2] },
};

export function drawFloorTs(variant: number, ts: Tileset): Canvas {
  const p = new Pix(TILE_W, TILE_H);
  const [seamC, d, m, l, acc] = ts.f;
  for (let y = 0; y < TILE_H; y++) {
    for (let x = 0; x < TILE_W; x++) {
      if (!inDiamond(x, y)) continue;
      const a = (x / 16 + y / 8) / 2;
      const b = (x / 16 - y / 8) / 2 + 0.5;
      const n = hash(x, y, variant * 7 + 3);
      const stone = (a > 0.5 ? 1 : 0) + (b > 0.5 ? 2 : 0);
      const flagged = ts.floor !== 'mud' && ts.floor !== 'lava';
      const seam = flagged && (Math.abs(a - 0.5) < 0.035 || Math.abs(b - 0.5) < 0.035);
      const edge = a < 0.05 || b < 0.05 || a > 0.97 || b > 0.97;
      const t = n * 0.6 + hash(stone, variant, 3) * 0.4;
      let col = t < 0.2 ? d : t < 0.75 ? m : l;
      if (seam || (edge && flagged)) col = seamC;
      switch (ts.floor) {
        case 'mud':
          if (hash(Math.floor(x / 3), Math.floor(y / 2), variant + 11) > 0.72) col = n > 0.5 ? acc : shade(acc, -0.25);
          if (variant === 3 && Math.abs(a - b) < 0.06) col = shade(m, 0.12);
          break;
        case 'rug':
          if (variant >= 2 && Math.abs(b - 0.5) < 0.22 && !seam) col = Math.abs(b - 0.5) > 0.18 ? PAL.gold1 : n > 0.85 ? shade(acc, 0.15) : acc;
          break;
        case 'wet':
          if (variant === 1 && Math.hypot(a - 0.45, b - 0.55) < 0.22) col = n > 0.8 ? shade(acc, 0.35) : acc;
          if (variant === 2 && stone === 1 && n > 0.6) col = PAL.moss1;
          break;
        case 'bone':
          if (!seam && hash(x, y, variant + 41) > 0.9) col = n > 0.5 ? acc : shade(acc, -0.3);
          break;
        case 'marble':
          if (!seam && Math.abs(Math.sin((x + y * 2 + variant * 5) * 0.35)) < 0.08) col = shade(m, -0.25);
          if (variant === 3 && Math.abs(a - 0.5) < 0.06 && Math.abs(b - 0.5) < 0.06) col = acc;
          break;
        case 'blood':
          if (!seam && hash(Math.floor(x / 2), Math.floor(y / 2), variant + 17) > 0.8) col = acc;
          break;
        case 'lava': {
          const crack = Math.abs(Math.sin(x * 0.4 + variant) * 3 + y - 8) < 0.6 && variant === 1;
          if (crack) col = n > 0.5 ? acc : shade(acc, 0.3);
          else if (variant === 3 && Math.hypot(a - 0.5, b - 0.5) < 0.2) col = n > 0.4 ? acc : shade(acc, 0.4);
          break;
        }
        default:
          break;
      }
      p.px(x, y, col);
    }
  }
  return p.c;
}

export function drawWallTs(variant: number, ts: Tileset): Canvas {
  const [l, m, d, mortar, acc] = ts.w;
  const face = (u: number, v: number, right: boolean): string => {
    const dk = (c: string) => (right ? shade(c, -0.22) : c);
    if (v === WALL_H - 1) return mortar;
    switch (ts.wall) {
      case 'palisade': {
        if (u % 4 === 0) return mortar;
        const top = v < 3 && (u % 4 === 2) ? mortar : null;
        if (top) return top;
        const n = hash(Math.floor(u / 4), v, variant + 3);
        return dk(n > 0.85 ? l : n < 0.2 ? d : m);
      }
      case 'bone': {
        const c = brick(u, v, l, m, d, mortar, variant * 13 + (right ? 1 : 0));
        if (c !== mortar && hash(Math.floor(u / 4), Math.floor(v / 5), variant + 7) > 0.7 && (u % 4 === 1 || u % 4 === 2) && v % 5 === 2) return acc;
        return dk(c);
      }
      case 'marble': {
        const row = Math.floor(v / 7);
        if (v % 7 === 6 || (u + (row % 2) * 8) % 16 === 0) return mortar;
        if (v < 2) return dk(acc);
        return dk(Math.abs(Math.sin((u + v * 2) * 0.4)) < 0.1 ? d : m);
      }
      case 'rock': {
        const n = hash(Math.floor(u / 3), Math.floor(v / 3), variant + 29);
        if (v > WALL_H - 4 && hash(u, v, 61) > 0.55) return acc;
        return dk(n > 0.8 ? l : n < 0.3 ? d : m);
      }
      default: {
        const c = brick(u, v, l, m, d, mortar, variant * 13 + (right ? 1 : 0));
        if (variant === 1 && v > WALL_H - 6 && hash(u, v, 5) > 0.6) return acc;
        return dk(c);
      }
    }
  };
  return drawBlock({
    height: WALL_H,
    top: (x, y) => {
      const n = hash(x, y, 91 + variant);
      return ts.wall === 'palisade' ? (n > 0.6 ? l : m) : n > 0.85 ? l : n < 0.2 ? d : m;
    },
    left: (u, v) => face(u, v, false),
    right: (u, v) => face(u, v, true),
  });
}

/** Decorado de las subzonas (marcadores hasta el arte definitivo; 16×22 px como máximo). */
function drawDecorExtra(kind: string): Canvas {
  const p = new Pix(16, 22);
  const b = 21; // línea del suelo
  switch (kind) {
    case 'grass':
      for (const [x, h] of [[3, 3], [5, 5], [7, 4], [9, 6], [11, 3], [12, 4]]) p.rect(x, b - h, 1, h, h > 4 ? PAL.moss2 : PAL.moss1);
      break;
    case 'stake':
      p.rect(6, 6, 4, 15, PAL.earth2); p.rect(9, 6, 1, 15, PAL.earth1); p.rect(7, 4, 2, 2, PAL.earth3); p.px(7, 3, PAL.earth3);
      p.rect(5, 12, 6, 1, PAL.earth0);
      break;
    case 'puddle':
      p.rect(2, b - 2, 12, 2, '#2a4a5a'); p.rect(4, b - 3, 8, 1, '#2a4a5a'); p.rect(5, b - 2, 3, 1, '#4a7a8a');
      break;
    case 'crate':
      p.rect(3, 11, 10, 10, PAL.earth2); p.rect(3, 11, 10, 1, PAL.earth3); p.rect(11, 11, 2, 10, PAL.earth1);
      for (let i = 0; i < 8; i++) p.px(4 + i, 12 + i, PAL.earth1);
      break;
    case 'banner':
      p.rect(7, 1, 1, 20, PAL.earth1); p.rect(4, 2, 7, 1, PAL.gold1);
      p.rect(4, 3, 7, 10, PAL.threat1); p.rect(4, 13, 3, 2, PAL.threat1); p.rect(8, 13, 3, 2, PAL.threat1); p.rect(6, 6, 3, 3, PAL.gold2);
      break;
    case 'cage':
      for (const x of [3, 6, 9, 12]) p.rect(x, 6, 1, 15, PAL.steel1);
      p.rect(3, 5, 10, 1, PAL.steel2); p.rect(3, 13, 10, 1, PAL.steel0); p.rect(7, 2, 1, 3, PAL.steel0);
      p.rect(6, 17, 4, 3, PAL.bone2);
      break;
    case 'chain':
      for (let y = 4; y < 20; y += 3) { p.rect(7, y, 2, 2, PAL.steel1); p.px(8, y + 2, PAL.steel0); }
      p.rect(5, 19, 6, 2, PAL.steel0);
      break;
    case 'urn':
      p.rect(5, 13, 6, 8, PAL.earth2); p.rect(4, 15, 8, 4, PAL.earth2); p.rect(6, 11, 4, 2, PAL.earth1); p.rect(10, 14, 2, 6, PAL.earth1); p.px(6, 16, PAL.gold1);
      break;
    case 'candles':
      for (const [x, h] of [[4, 5], [7, 8], [10, 6]]) { p.rect(x, b - h, 2, h, PAL.bone2); p.px(x, b - h - 1, PAL.fire2); p.px(x + 1, b - h - 2, PAL.fire3); }
      p.rect(3, b - 1, 10, 1, PAL.bone1);
      break;
    case 'roots':
      for (let i = 0; i < 12; i++) p.px(2 + i, b - 1 - Math.round(Math.abs(Math.sin(i * 0.9)) * 3), PAL.earth1);
      p.rect(2, b - 1, 12, 1, PAL.earth0); p.px(6, b - 4, PAL.moss1);
      break;
    case 'statue':
      p.rect(4, 17, 8, 4, PAL.stone3); p.rect(5, 8, 6, 9, '#bfbab0'); p.rect(6, 4, 4, 4, '#d8d4cc'); p.rect(10, 8, 1, 9, '#8a857a'); p.px(7, 5, PAL.stone1); p.px(8, 5, PAL.stone1);
      break;
    case 'coffin':
      p.rect(3, 13, 10, 7, PAL.earth1); p.rect(4, 12, 8, 1, PAL.earth2); p.rect(3, 13, 10, 1, PAL.earth2); p.rect(7, 14, 2, 5, PAL.gold1); p.rect(6, 15, 4, 1, PAL.gold1);
      break;
    case 'lava':
      p.rect(2, b - 2, 12, 2, PAL.fire1); p.rect(4, b - 3, 7, 1, PAL.fire1); p.rect(5, b - 2, 4, 1, PAL.fire2); p.px(7, b - 3, PAL.fire3);
      break;
    case 'crystal':
      p.rect(6, 9, 3, 12, PAL.magic1); p.rect(7, 6, 1, 3, PAL.magic2); p.rect(9, 13, 3, 8, PAL.magic0); p.rect(4, 15, 2, 6, PAL.magic2); p.px(7, 10, PAL.magic3);
      break;
    case 'brazier':
      p.rect(7, 12, 2, 9, PAL.steel0); p.rect(4, 19, 8, 2, PAL.steel0); p.rect(4, 9, 8, 3, PAL.steel1);
      p.rect(5, 6, 6, 3, PAL.fire1); p.rect(6, 4, 4, 2, PAL.fire2); p.px(7, 3, PAL.fire3);
      break;
    case 'spikes':
      for (const x of [3, 6, 9, 12]) { p.rect(x, b - 3, 1, 3, PAL.steel1); p.px(x, b - 4, PAL.steel2); }
      p.rect(2, b - 1, 12, 1, PAL.stone2);
      break;
    default:
      p.rect(3, b - 3, 10, 3, PAL.stone3);
  }
  p.outline();
  return p.c;
}

/** 11/12: triángulo pequeño (7×4) apuntando hacia abajo, a la cabeza del aliado; su color es el riesgo de traición. */
export function riskArrowUrl(color: string, scale = 2): string {
  return cachedUrl('risk-arrow-' + color, () => drawRiskArrow(color), scale);
}
export function drawRiskArrow(color: string): Canvas {
  const p = new Pix(9, 6);
  for (let y = 0; y < 4; y++) p.rect(1 + y, 1 + y, 7 - y * 2, 1, color);
  p.outline();
  return p.c;
}

/** 09/12: calavera de peligro (9×9 px) sobre los enemigos muy fuertes para ti. */
export function drawDangerSkull(color: string): Canvas {
  const rows = ['..xxxxx..', '.xxxxxxx.', 'xxxxxxxxx', 'xx..x..xx', 'xx..x..xx', 'xxxxxxxxx', '.xxx.xxx.', '..x.x.x..', '..xxxxx..'];
  const p = new Pix(11, 11);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'x') p.px(x + 1, y + 1, color); }));
  p.outline();
  return p.c;
}

/** 25/12: pelea arriesgada, dos espadas cruzadas ámbar (9×9 px + borde). Otra forma que la calavera, para no depender del color. */
export function drawRiskMark(color = '#f0a030'): Canvas {
  const rows = ['x.......x', 'xx.....xx', '.xx...xx.', '..xx.xx..', '...xxx...', '..xx.xx..', 'x.x...x.x', '.x.....x.', 'x.x...x.x'];
  const p = new Pix(11, 11);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'x') p.px(x + 1, y + 1, color); }));
  p.outline();
  return p.c;
}
export function riskMarkUrl(scale = 2): string { return cachedUrl('risk-mark', () => drawRiskMark(), scale); }

/** 13/12 (g295): marcador de objetivo de misión, un «!» dorado con contorno (5×9 + borde). */
export function drawQuestMark(): Canvas {
  const rows = ['xxx', 'xxy', 'xxy', 'xxy', 'xyy', '.y.', '...', 'xxy', 'xyy'];
  const p = new Pix(5, 11);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') p.px(x + 1, y + 1, ch === 'x' ? '#f8dc7a' : '#e8b33a'); }));
  p.outline();
  return p.c;
}

/** La calavera de peligro como imagen (fichas del combate). */
export function dangerSkullUrl(scale = 2): string {
  return cachedUrl('danger-skull', () => drawDangerSkull('#e0283b'), scale);
}

/** Flecha dorada del tutorial (12×12 px), apunta hacia abajo. */
export function drawTutorialArrow(): Canvas {
  const p = new Pix(12, 12);
  p.rect(4, 0, 4, 6, PAL.gold2);
  for (let y = 0; y < 5; y++) p.rect(1 + y, 6 + y, 10 - y * 2, 1, y ? PAL.gold2 : PAL.gold3);
  p.rect(5, 0, 1, 6, PAL.gold3);
  p.outline();
  return p.c;
}

/** Clave de caché del aspecto (incluye los campos nuevos). */
function lookKey(ap: Appearance): string {
  return [ap.cloak, ap.skin, ap.sex ?? '', ap.hair ?? '', ap.style ?? '', ap.beard ?? ''].join(',');
}

function mix(a: string, b: string, t: number): string {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const c = (sh: number) => Math.round(((x >> sh) & 255) * (1 - t) + ((y >> sh) & 255) * t);
  return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1);
}

// ── Pelo y barba del héroe (provisionales: ver docs/ASSETS.md) ─────────
function frontHair(p: Pix, st: HairStyle, hc: string, hy: number) {
  const hl = shade(hc, 0.22), dk = shade(hc, -0.3);
  switch (st) {
    case 'short':
      p.rect(7, hy - 1, 6, 2, hc); p.rect(8, hy - 1, 3, 1, hl); p.px(7, hy + 1, hc); p.px(12, hy + 1, dk); p.rect(6, hy, 1, 4, hc);
      break;
    case 'long':
      p.rect(7, hy - 1, 6, 2, hc); p.rect(8, hy - 1, 3, 1, hl); p.px(7, hy + 1, hc); p.px(12, hy + 1, dk);
      p.rect(6, hy, 1, 8, hc); p.rect(13, hy, 1, 8, dk); p.px(7, hy + 6, hc); p.px(12, hy + 6, dk);
      break;
    case 'tied':
      p.rect(7, hy - 1, 6, 2, hc); p.rect(8, hy - 1, 4, 1, hl); p.px(12, hy + 1, dk); p.px(6, hy, hc); p.px(6, hy + 1, hc);
      p.rect(9, hy - 3, 2, 2, hc); p.px(9, hy - 3, hl); // moño
      break;
    case 'shaved':
      p.rect(7, hy, 6, 1, dk); p.px(8, hy, hc); p.px(10, hy, hc); p.px(6, hy + 1, dk);
      break;
  }
}
function backHair(p: Pix, st: HairStyle, hc: string, hy: number) {
  const hl = shade(hc, 0.25), dk = shade(hc, -0.3);
  switch (st) {
    case 'short':
      p.rect(6, hy - 1, 8, 6, hc); p.rect(7, hy - 1, 5, 1, hl); p.rect(13, hy, 1, 5, dk); p.rect(8, hy + 5, 4, 1, hc);
      break;
    case 'long':
      p.rect(6, hy - 1, 8, 9, hc); p.rect(7, hy - 1, 5, 1, hl); p.rect(13, hy, 1, 8, dk); p.rect(9, hy + 1, 1, 6, dk);
      break;
    case 'tied':
      p.rect(6, hy - 1, 8, 5, hc); p.rect(7, hy - 1, 5, 1, hl); p.rect(13, hy, 1, 4, dk);
      p.rect(9, hy - 3, 2, 2, hc); p.rect(9, hy + 4, 2, 4, hc); p.px(10, hy + 7, dk); // moño y coleta
      break;
    case 'shaved':
      p.rect(7, hy, 6, 2, dk); p.px(8, hy, hc); p.px(11, hy, hc);
      break;
  }
}
function drawBeard(p: Pix, b: Beard, hc: string, hy: number) {
  const dk = shade(hc, -0.3);
  if (b === 'short') { p.rect(7, hy + 4, 1, 2, hc); p.rect(12, hy + 4, 1, 2, dk); p.rect(8, hy + 5, 4, 1, hc); }
  if (b === 'long') { p.rect(7, hy + 4, 1, 2, hc); p.rect(12, hy + 4, 1, 2, dk); p.rect(8, hy + 5, 4, 2, hc); p.rect(9, hy + 7, 2, 1, hc); p.px(11, hy + 6, dk); }
}
