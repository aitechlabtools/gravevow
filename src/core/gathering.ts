// ════════════════════════════════════════════════════════════════════
// Recolección (oficios, fase 3, 13/12): plantas en el suelo de la mazmorra que se cortan con una hoz.
// Cada planta sale en unas subzonas y pide un nivel de Recolección. Diseño: docs/diseno-profesiones.md (4.2).
// ════════════════════════════════════════════════════════════════════
import type { Rng } from './rng';
import type { Grid, ItemStack } from './types';
import { getItem } from './data/items';
import { makeUid } from './rng';
import { usesLeft } from './mining';

export type PlantId = 'bitter' | 'mushroom' | 'honey' | 'moss' | 'lily' | 'root' | 'ash';

export interface PlantDef { id: PlantId; name: string; item: string; min: number; max: number; level: number; subzones: [number, number] }

export const PLANTS: Record<PlantId, PlantDef> = {
  bitter: { id: 'bitter', name: 'Mata de hierba amarga', item: 'bitter_herb', min: 1, max: 2, level: 1, subzones: [1, 3] },
  mushroom: { id: 'mushroom', name: 'Corro de setas de galería', item: 'cave_mushroom', min: 2, max: 3, level: 3, subzones: [1, 3] },
  honey: { id: 'honey', name: 'Panal en la grieta', item: 'wild_honey', min: 1, max: 1, level: 8, subzones: [2, 3] },
  moss: { id: 'moss', name: 'Musgo de osario', item: 'ossuary_moss', min: 1, max: 2, level: 15, subzones: [3, 4] },
  lily: { id: 'lily', name: 'Lirio de tumba', item: 'grave_lily', min: 1, max: 1, level: 24, subzones: [5, 6] },
  root: { id: 'root', name: 'Raíz de azufre', item: 'sulfur_root', min: 1, max: 1, level: 36, subzones: [7, 8] },
  ash: { id: 'ash', name: 'Flor de ceniza', item: 'ash_flower', min: 1, max: 1, level: 45, subzones: [9, 10] },
};

/** Plantas que pueden salir en una subzona (por su número, 1–10). */
export function plantsFor(subzoneIndex: number): PlantId[] {
  return (Object.values(PLANTS)).filter((p) => subzoneIndex >= p.subzones[0] && subzoneIndex <= p.subzones[1]).map((p) => p.id);
}

export function pickPlant(rng: Rng, subzoneIndex: number): PlantId | null {
  const pool = plantsFor(subzoneIndex);
  return pool.length ? pool[rng.int(0, pool.length - 1)] : null;
}

export function plantYield(plant: PlantId, rng: Rng): ItemStack[] {
  const p = PLANTS[plant];
  return [{ uid: makeUid(), itemId: p.item, qty: rng.int(p.min, p.max) }];
}

/** La mejor hoz de la mochila (la más rápida; a igualdad, la más gastada). */
export function bestSickle(grid: Grid): { index: number; stack: ItemStack } | null {
  let best: { index: number; stack: ItemStack } | null = null;
  grid.forEach((s, index) => {
    if (!s || !getItem(s.itemId).sickleTime || usesLeft(s) <= 0) return;
    if (!best) { best = { index, stack: s }; return; }
    const a = getItem(s.itemId).sickleTime!, b = getItem(best.stack.itemId).sickleTime!;
    if (a < b || (a === b && usesLeft(s) < usesLeft(best.stack))) best = { index, stack: s };
  });
  return best;
}

export const hasBrokenSickle = (grid: Grid) => grid.some((s) => s && getItem(s.itemId).sickleTime && usesLeft(s) <= 0);
