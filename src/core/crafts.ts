import { PLANTS } from './gathering';
import { SKINNABLE } from './skinning';
import { getEnemy } from './data/enemies';
import { VEINS, type VeinId } from './mining';
// Oficios (fase 2): niveles, experiencia, rangos, colores y a qué oficio da experiencia cada receta. Lógica pura.
// Diseño en docs/diseno-profesiones.md; números en config/crafts.ts.
import { CRAFT_CFG, CRAFT_ORDER, CRAFTS, type CraftId } from '../config/crafts';
import { CRAFT_RECIPES, type CraftRecipe } from './data/crafting';
import { getItem } from './data/items';
import type { Profile } from './types';

export type CraftState = { level: number; xp: number };
export type Crafts = Partial<Record<CraftId, CraftState>>;

/** Experiencia para pasar del nivel n al n+1 (0 en el máximo). */
export function xpNext(n: number): number {
  if (n >= CRAFT_CFG.maxLevel) return 0;
  const c = CRAFT_CFG.curve;
  return Math.round(c.base + c.mult * Math.pow(n, c.exp));
}

export function craftOf(p: Pick<Profile, 'crafts'>, id: CraftId): CraftState {
  const c = p.crafts?.[id];
  return c && c.level >= 1 ? c : { level: 1, xp: 0 };
}

/** Rango de un nivel (0 Aprendiz … 4 Gran maestro). */
export function rankIndex(level: number): number {
  let r = 0;
  CRAFT_CFG.ranks.forEach((x, i) => { if (level >= x.from) r = i; });
  return r;
}
export const rankOf = (level: number) => CRAFT_CFG.ranks[rankIndex(level)];

/** Color de dificultad de algo de nivel `req` para quien tiene `level`. */
export function diffColor(level: number, req: number) {
  const d = level - req;
  return CRAFT_CFG.colors.find((c) => d <= c.upTo)!;
}

// ── A qué oficio da experiencia cada receta y qué nivel pide ──
/** Oficio de una receta (null: se fabrica sin oficio). Las estaciones no cambian. */
export function recipeCraft(r: CraftRecipe): CraftId | null {
  if (CRAFT_CFG.noCraft.includes(r.id)) return null;
  const cat = getItem(r.result).category;
  switch (r.station) {
    case 'kitchen': return 'cook';
    case 'infirmary': return 'herb';
    case 'armory': return 'armor';
    case 'tannery': return 'tanning';
    case 'bench': return 'weapons';
    case 'forge': return cat === 'jewel' ? 'enchant' : 'weapons';
    case 'alchemy': return cat === 'potion' ? 'herb' : 'enchant';
    default: return null;
  }
}

/** Nivel «en bruto»: el del objeto entre 2; sin nivel de objeto, según el nivel de estación que pide. */
function rawLevel(r: CraftRecipe): number {
  const lr = getItem(r.result).levelReq ?? 0;
  if (lr > 0) return Math.max(1, Math.min(CRAFT_CFG.maxLevel, Math.ceil(lr / 2)));
  return CRAFT_CFG.recipeLevelByStation[Math.min(3, r.level)] ?? 1;
}
let offsets: Partial<Record<CraftId, number>> | null = null;
/** Cada oficio empieza en 1: si su receta más baja pide más (Forja de armaduras: 4), se resta la diferencia a todas. */
function offsetOf(id: CraftId): number {
  if (!offsets) {
    offsets = {};
    for (const r of CRAFT_RECIPES) { const c = recipeCraft(r); if (c && !r.craftLevel) offsets[c] = Math.min(offsets[c] ?? 99, rawLevel(r)); }
  }
  return Math.max(0, (offsets[id] ?? 1) - 1);
}
/** Nivel de oficio que pide una receta. */
export function recipeCraftLevel(r: CraftRecipe): number {
  const id = recipeCraft(r);
  if (r.craftLevel) return r.craftLevel;
  return Math.max(1, rawLevel(r) - (id ? offsetOf(id) : 0));
}

/** null si el oficio te deja; si no, el motivo exacto. */
export function craftLevelLock(p: Pick<Profile, 'crafts'>, r: CraftRecipe): string | null {
  const id = recipeCraft(r);
  if (!id) return null;
  const need = recipeCraftLevel(r);
  return craftOf(p, id).level >= need ? null : `Necesitas ${CRAFTS[id].name} ${need}.`;
}

// ── Experiencia ──
export interface CraftGain { id: CraftId; xp: number; first: boolean; levelFrom: number; levelTo: number; rankUp: string | null }

/** Suma experiencia (con color y primera vez) y devuelve el perfil y lo que pasó, para los avisos. */
export function addCraftXp(p: Profile, id: CraftId, baseXp: number, reqLevel: number, firstKey?: string): { profile: Profile; gain: CraftGain } {
  const cur = craftOf(p, id);
  const seen = p.craftSeen ?? [];
  const first = !!firstKey && !seen.includes(firstKey);
  const mult = diffColor(cur.level, reqLevel).mult * (first ? CRAFT_CFG.firstMult : 1);
  const xp = Math.round(baseXp * mult);
  let { level } = cur;
  let rest = cur.xp + xp;
  while (level < CRAFT_CFG.maxLevel && rest >= xpNext(level)) { rest -= xpNext(level); level++; }
  if (level >= CRAFT_CFG.maxLevel) rest = 0;
  const rankUp = rankIndex(level) > rankIndex(cur.level) ? rankOf(level).name : null;
  const profile: Profile = { ...p, crafts: { ...(p.crafts ?? {}), [id]: { level, xp: rest } }, ...(first ? { craftSeen: [...seen, firstKey!] } : {}) };
  return { profile, gain: { id, xp, first, levelFrom: cur.level, levelTo: level, rankUp } };
}

export const gatherXp = (resourceLevel: number) => CRAFT_CFG.gatherXp.base + CRAFT_CFG.gatherXp.perLevel * resourceLevel;
export function makeXp(r: CraftRecipe, units: number): number {
  const c = CRAFT_CFG.makeXp;
  const each = (c.base + c.perLevel * recipeCraftLevel(r)) * (getItem(r.result).slot ? c.equip : 1);
  return Math.round(each * units);
}

/** Lo siguiente que desbloquea un oficio (para el recuadro de la pestaña Oficios). */
export function nextUnlock(p: Pick<Profile, 'crafts'>, id: CraftId): { level: number; name: string; itemId?: string } | null {
  const lv = craftOf(p, id).level;
  if (id === 'mining') {
    const v = Object.entries(CRAFT_CFG.veinLevel).filter(([, l]) => l > lv).sort((a, b) => a[1] - b[1])[0];
    return v ? { level: v[1], name: VEINS[v[0] as VeinId]?.name ?? v[0], itemId: VEINS[v[0] as VeinId]?.item } : null;
  }
  // 13/12: recolección y desuello también dicen qué se abre (planta o bestia)
  if (id === 'gather') {
    const pl = Object.values(PLANTS).filter((x) => x.level > lv).sort((a, b) => a.level - b.level)[0];
    return pl ? { level: pl.level, name: pl.name, itemId: pl.item } : null;
  }
  if (id === 'skin') {
    const b = Object.entries(SKINNABLE).filter(([, x]) => x.level > lv).sort((a, b) => a[1].level - b[1].level)[0];
    return b ? { level: b[1].level, name: getEnemy(b[0]).name, itemId: b[1].yield[0].item } : null;
  }
  const next = CRAFT_RECIPES.filter((r) => recipeCraft(r) === id && recipeCraftLevel(r) > lv)
    .sort((a, b) => recipeCraftLevel(a) - recipeCraftLevel(b))[0];
  return next ? { level: recipeCraftLevel(next), name: getItem(next.result).name, itemId: next.result } : null;
}

/** Cuántas recetas de un oficio se abren justo en ese nivel (aviso de rango). */
export function recipesAt(id: CraftId, from: number, to: number): number {
  return CRAFT_RECIPES.filter((r) => recipeCraft(r) === id && recipeCraftLevel(r) > from && recipeCraftLevel(r) <= to).length;
}

/** Lo que se abre entre dos niveles, con su icono (aviso de rango nuevo): recetas, vetas, plantas o bestias. */
export function unlocksBetween(id: CraftId, from: number, to: number): { itemId: string; name: string; level: number }[] {
  const inside = (l: number) => l > from && l <= to;
  const list = id === 'mining' ? Object.entries(CRAFT_CFG.veinLevel).filter(([, l]) => inside(l)).map(([v, level]) => ({ itemId: VEINS[v as VeinId].item, name: VEINS[v as VeinId].name, level }))
    : id === 'gather' ? Object.values(PLANTS).filter((x) => inside(x.level)).map((x) => ({ itemId: x.item, name: x.name, level: x.level }))
    : id === 'skin' ? Object.entries(SKINNABLE).filter(([, x]) => inside(x.level)).map(([e, x]) => ({ itemId: x.yield[0].item, name: getEnemy(e).name, level: x.level }))
    : CRAFT_RECIPES.filter((r) => recipeCraft(r) === id && inside(recipeCraftLevel(r))).map((r) => ({ itemId: r.result, name: getItem(r.result).name, level: recipeCraftLevel(r) }));
  return list.filter((x, i) => list.findIndex((y) => y.itemId === x.itemId && y.name === x.name) === i).sort((a, b) => b.level - a.level);
}

// ── Partidas antiguas ──
/**
 * Los oficios empiezan en el nivel de lo que ya hacías (docs/diseno-profesiones.md, 10):
 *  · fabricación: el nivel de la receta más alta que ya podías hacer (estación y plano);
 *  · Minería: el de la veta más alta de las zonas a las que ya has bajado.
 * Solo se aplica si el perfil aún no tiene oficios.
 */
export function migrateCrafts(p: Profile, canMake: (r: CraftRecipe) => boolean, deepestZone: 'mazmorra' | 'cripta' | 'infierno' | null): Profile {
  if (p.crafts) return p;
  const crafts: Crafts = {};
  for (const r of CRAFT_RECIPES) {
    const id = recipeCraft(r);
    if (!id || !canMake(r)) continue;
    const need = recipeCraftLevel(r);
    if (need > (crafts[id]?.level ?? 1)) crafts[id] = { level: need, xp: 0 };
  }
  const veinByZone = { mazmorra: 'iron', cripta: 'silver', infierno: 'sulfur' } as const;
  if (deepestZone) { const l = CRAFT_CFG.veinLevel[veinByZone[deepestZone]]; if (l > 1) crafts.mining = { level: l, xp: 0 }; }
  for (const id of CRAFT_ORDER) if (!crafts[id]) crafts[id] = { level: 1, xp: 0 };
  return { ...p, crafts };
}
