// ════════════════════════════════════════════════════════════════════
// Desuello (oficios, fase 3B, 13/12): las bestias muertas dejan su cadáver en el mapa; con un cuchillo
// de desollar se saca lo suyo (pieles, carne, partes). Las bestias desollables no sueltan botín ni oro
// (los jefes sí). Diseño: docs/diseno-profesiones.md (4.3).
// ════════════════════════════════════════════════════════════════════
import type { Rng } from './rng';
import type { Grid, ItemStack } from './types';
import { getItem } from './data/items';
import { makeUid } from './rng';
import { usesLeft } from './mining';

export interface SkinDef { level: number; yield: { item: string; min: number; max: number; chance?: number }[] }

export const SKINNABLE: Record<string, SkinDef> = {
  starving_wolf: { level: 1, yield: [{ item: 'leather_scrap', min: 1, max: 2 }, { item: 'raw_meat', min: 1, max: 1 }, { item: 'wolf_fang', min: 1, max: 1, chance: 0.3 }] },
  carrion_crow: { level: 2, yield: [{ item: 'crow_feather', min: 2, max: 3 }] },
  bat: { level: 5, yield: [{ item: 'bat_wing', min: 1, max: 2 }] },
  ossuary_rat: { level: 11, yield: [{ item: 'rat_hide', min: 1, max: 1 }] },
  pit_worm: { level: 16, yield: [{ item: 'worm_mucus', min: 1, max: 2 }] },
  crypt_leech: { level: 25, yield: [{ item: 'slimy_hide', min: 1, max: 1 }] },
  abyss_hound: { level: 33, yield: [{ item: 'hellhound_hide', min: 1, max: 1 }, { item: 'raw_meat', min: 1, max: 1 }] },
  ember_imp: { level: 36, yield: [{ item: 'ember_scales', min: 1, max: 2 }] },
  sulfur_beast: { level: 45, yield: [{ item: 'sulfur_pelt', min: 1, max: 1 }, { item: 'beast_heart', min: 1, max: 1 }] },
};

export const isSkinnable = (enemyId: string) => !!SKINNABLE[enemyId];

export function skinYield(enemyId: string, rng: Rng): ItemStack[] {
  const d = SKINNABLE[enemyId];
  if (!d) return [];
  return d.yield.filter((y) => y.chance === undefined || rng.chance(y.chance)).map((y) => ({ uid: makeUid(), itemId: y.item, qty: rng.int(y.min, y.max) }));
}

/** El mejor cuchillo de desollar de la mochila (el más rápido; a igualdad, el más gastado). */
export function bestKnife(grid: Grid): { index: number; stack: ItemStack } | null {
  let best: { index: number; stack: ItemStack } | null = null;
  grid.forEach((s, index) => {
    if (!s || !getItem(s.itemId).skinTime || usesLeft(s) <= 0) return;
    if (!best) { best = { index, stack: s }; return; }
    const a = getItem(s.itemId).skinTime!, b = getItem(best.stack.itemId).skinTime!;
    if (a < b || (a === b && usesLeft(s) < usesLeft(best.stack))) best = { index, stack: s };
  });
  return best;
}

export const hasBrokenKnife = (grid: Grid) => grid.some((s) => s && getItem(s.itemId).skinTime && usesLeft(s) <= 0);
