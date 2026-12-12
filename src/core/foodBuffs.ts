// ════════════════════════════════════════════════════════════════════
// Beneficios temporales de la comida y la bebida elaboradas (12/12, docs/plan-beneficios-comida.md).
// Una ranura de comida y otra de bebida. Duran pulsos (6 s explorando o una ronda de combate) y
// se pierden al salir de la mazmorra (viven en la expedición).
// ════════════════════════════════════════════════════════════════════
import { BUFF_PULSES, BUFF_WARN, FOOD, type BuffFx } from '../config/food';
import { getItem } from './data/items';
import { computeStats } from './stats';
import type { ClassId, Equipment, Stats } from './types';

export type BuffSlot = 'food' | 'drink';
export interface ActiveBuff { itemId: string; left: number; total: number; /** Vida ya recuperada (regeneración con tope). */ healed?: number }
export type FoodBuffs = Partial<Record<BuffSlot, ActiveBuff>>;

export const BUFF_SLOTS: BuffSlot[] = ['food', 'drink'];
export const SLOT_NAME: Record<BuffSlot, string> = { food: 'Comida', drink: 'Bebida' };

/** Da beneficio (y no es un plato del Bastión). */
export function hasBuff(itemId: string): boolean {
  const f = FOOD[itemId];
  return !!f?.buff && !f.dish;
}
export function slotOf(itemId: string): BuffSlot {
  return FOOD[itemId]?.drink ? 'drink' : 'food';
}
export function buffPulses(itemId: string): number {
  return BUFF_PULSES[getItem(itemId).rarity] ?? 40;
}
export function fxOf(itemId: string): BuffFx {
  return FOOD[itemId]?.buff ?? {};
}

/** Empieza (o reemplaza) el beneficio de su ranura. */
export function startBuff(buffs: FoodBuffs | undefined, itemId: string): FoodBuffs {
  const n = buffPulses(itemId);
  return { ...(buffs ?? {}), [slotOf(itemId)]: { itemId, left: n, total: n } };
}

/** Beneficio que se reemplazaría al comer o beber esto (si hay uno activo en su ranura). */
export function replacing(buffs: FoodBuffs | undefined, itemId: string): ActiveBuff | null {
  if (!hasBuff(itemId)) return null;
  return buffs?.[slotOf(itemId)] ?? null;
}

/** Efecto conjunto de lo activo. */
export function buffFx(buffs: FoodBuffs | undefined): BuffFx {
  const out: BuffFx = {};
  for (const b of Object.values(buffs ?? {})) {
    if (!b) continue;
    const f = fxOf(b.itemId);
    for (const k of ['maxHp', 'atk', 'def', 'spd'] as const) if (f[k]) out[k] = (out[k] ?? 0) + f[k]!;
    if (f.bleedCut) out.bleedCut = Math.min(0.5, (out.bleedCut ?? 0) + f.bleedCut);
    if (f.mpEvery) out.mpEvery = f.mpEvery;
    if (f.regen) out.regen = f.regen;
    if (f.secondWind) out.secondWind = f.secondWind;
    if (f.temper) out.temper = f.temper;
  }
  return out;
}

/** Atributos con los beneficios sumados. */
export function addBuffStats(stats: Stats, buffs: FoodBuffs | undefined): Stats {
  const f = buffFx(buffs);
  if (!f.maxHp && !f.atk && !f.def && !f.spd) return stats;
  return { ...stats, maxHp: stats.maxHp + (f.maxHp ?? 0), atk: stats.atk + (f.atk ?? 0), def: stats.def + (f.def ?? 0), spd: stats.spd + (f.spd ?? 0) };
}

/** Atributos en la mazmorra: clase, nivel, equipo y beneficios de comida y bebida. */
export function expStats(classId: ClassId, level: number, exp: { equipment: Equipment; foodBuffs?: FoodBuffs }): Stats {
  return addBuffStats(computeStats(classId, level, exp.equipment), exp.foodBuffs);
}

/** Un pulso: descuenta la duración, cuenta la regeneración y, en combate, el Ímpetu o Maná. */
export function tickBuffs(buffs: FoodBuffs | undefined, combat = false): { buffs: FoodBuffs | undefined; ended: string[]; heal: number; mp: number } {
  if (!buffs || !Object.values(buffs).some(Boolean)) return { buffs, ended: [], heal: 0, mp: 0 };
  const out: FoodBuffs = {};
  const ended: string[] = [];
  let heal = 0;
  let mp = 0;
  for (const slot of BUFF_SLOTS) {
    const b = buffs[slot];
    if (!b) continue;
    const f = fxOf(b.itemId);
    const left = b.left - 1;
    const done = b.total - left;
    let healed = b.healed ?? 0;
    if (f.regen && done % f.regen.every === 0 && healed < f.regen.cap) { heal += 1; healed += 1; }
    if (combat && f.mpEvery && done % f.mpEvery === 0) mp += 1;
    if (left <= 0) ended.push(b.itemId);
    else out[slot] = { ...b, left, ...(f.regen ? { healed } : {}) };
  }
  return { buffs: Object.keys(out).length ? out : undefined, ended, heal, mp };
}

/** En el último tramo (aviso suave en el círculo). */
export function buffEnding(b: ActiveBuff): boolean {
  return b.left <= Math.ceil(b.total * BUFF_WARN);
}

/** Texto del beneficio: «+12 vida máxima y +2 defensa». */
export function buffText(itemId: string): string {
  const f = fxOf(itemId);
  const p: string[] = [];
  if (f.maxHp) p.push(`+${f.maxHp} vida máxima`);
  if (f.atk) p.push(`+${f.atk} ataque`);
  if (f.def) p.push(`+${f.def} defensa`);
  if (f.spd) p.push(`+${f.spd} velocidad`);
  if (f.mpEvery) p.push(`+1 de Ímpetu o Maná cada ${f.mpEvery} rondas`);
  if (f.bleedCut) p.push(`sangras un ${Math.round(f.bleedCut * 100)} % menos`);
  if (f.regen) p.push(`+1 de vida cada ${f.regen.every} pulsos (máx. ${f.regen.cap})`);
  if (f.secondWind) p.push(`Segundo aliento: la primera vez en cada combate que bajas del ${Math.round(f.secondWind.below * 100)} % de vida, recuperas ${f.secondWind.heal}`);
  if (f.temper) p.push(`Temple: el primer golpe anunciado de cada combate te hace la mitad`);
  return p.length > 1 ? `${p.slice(0, -1).join(', ')} y ${p[p.length - 1]}` : p[0] ?? '';
}

/** «Durante 80 pulsos: +12 vida máxima». */
export function buffLine(itemId: string): string {
  return hasBuff(itemId) ? `Durante ${buffPulses(itemId)} pulsos: ${buffText(itemId)}` : '';
}
