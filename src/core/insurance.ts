// Seguro de equipo por bajada (24/11). Lógica pura: qué se puede asegurar, cuánto cuesta, qué queda pendiente al caer
// y cómo se recoge. Cifras en config/insurance.ts; reglas en docs/plan-seguro-equipo.md.
import { INSURANCE, INSURE_ORDER } from '../config/insurance';
import { GOLD_SCALE } from '../config/gold';
import { RARITY_RULES } from './data/rarity';
import { getItem } from './data/items';
import type { VendorId } from './data/vendors';
import type { Equipment, EquipSlot, ItemStack, Profile } from './types';
import { stationLevel } from './crafting';
import { addToGrid, LAYOUTS } from './inventory';
import { earnGold, spendGold } from './wallet';

import { reforgeLost, reforgerFor, type Reforged } from './insuranceLoss';
export { reforgeLost, type Reforged };

/** Valor del ejemplar en monedas: el de su ficha, ajustado por su rareza y sus atributos, más sus runas. */
export function stackValue(s: ItemStack): number {
  const def = getItem(s.itemId);
  const k = s.rarity ? RARITY_RULES[s.rarity].statMult / RARITY_RULES[def.rarity].statMult : 1;
  const runes = (s.runes ?? []).reduce((n, r) => n + (r ? getItem(r).value * GOLD_SCALE : 0), 0);
  return def.value * GOLD_SCALE * k * k * (1 + 0.1 * (s.affixes?.length ?? 0)) + runes;
}

/** Lo que cuesta asegurar esta pieza una bajada. */
export function insuranceCost(s: ItemStack): number {
  return Math.max(INSURANCE.min, Math.round(stackValue(s) * INSURANCE.rate));
}

/** Estado de una ranura para la ventana del seguro. */
export type SlotInsure = { slot: EquipSlot; item: ItemStack | null; cost: number; vendor: VendorId; locked: boolean };

/** Las ocho ranuras con su pieza, su coste y si su mercader ya puede reforjarla (estación reconstruida). El equipo de recluta no cuenta. */
export function insurableSlots(p: Profile, eq: Equipment = p.equipment): SlotInsure[] {
  return INSURE_ORDER.map((slot) => {
    const it = eq[slot];
    const item = it && !getItem(it.itemId).recruit ? it : null;
    const r = reforgerFor(slot, item);
    return { slot, item, cost: item ? insuranceCost(item) : 0, vendor: r.vendor, locked: stationLevel(p, r.station) < 1 };
  });
}

/** ¿Hay algo que se pueda asegurar ahora? (si no, la ventana no sale) */
export function canInsureAny(p: Profile): boolean {
  return insurableSlots(p).some((s) => s.item && !s.locked);
}

/** Ranuras que de verdad se aseguran de una lista (con pieza y con su estación reconstruida). */
export function validSlots(p: Profile, slots: EquipSlot[]): SlotInsure[] {
  return insurableSlots(p).filter((s) => s.item && !s.locked && slots.includes(s.slot));
}

/** Paga el seguro de las ranuras elegidas. Devuelve el perfil cobrado y los `uid` asegurados. */
export function payInsurance(p: Profile, slots: EquipSlot[]): { ok: true; profile: Profile; uids: string[]; cost: number } | { ok: false; error: string } {
  const list = validSlots(p, slots);
  const cost = list.reduce((n, s) => n + s.cost, 0);
  const plan = { ...p, insurePlan: slots };
  if (!cost) return { ok: true, profile: plan, uids: [], cost: 0 };
  const paid = spendGold(plan, cost);
  if (!paid.ok) return paid;
  return { ok: true, profile: paid.profile, uids: list.map((s) => s.item!.uid), cost };
}

/** Piezas pendientes de un mercader. */
export function pendingFor(p: Profile, vendor: VendorId): Reforged[] {
  // Todo se recoge en Valerius (también lo guardado a nombre de Brand o de Eldrin en partidas anteriores)
  return vendor === 'valerius' ? [...(p.reforged ?? [])] : [];
}

/** Recoge las piezas de un mercader (una por su `uid`, o todas): a la mochila y, si no cabe, al almacén. Lo que no quepa sigue pendiente. */
export function collectReforged(p: Profile, vendor: VendorId, uid?: string): { profile: Profile; taken: number; left: number } {
  let backpack = p.backpack, stash = p.stash, taken = 0;
  const keep: Reforged[] = [];
  for (const r of p.reforged ?? []) {
    if (vendor !== 'valerius' || (uid && r.item.uid !== uid)) { keep.push(r); continue; }
    const a = addToGrid(backpack, r.item, LAYOUTS.backpack);
    if (!a.leftover) { backpack = a.grid; taken++; continue; }
    const b = addToGrid(stash, r.item, LAYOUTS.stash);
    if (!b.leftover) { stash = b.grid; taken++; continue; }
    keep.push(r);
  }
  const left = vendor === 'valerius' ? keep.length : 0;
  return { profile: { ...p, backpack, stash, reforged: keep }, taken, left };
}

// ── Pago al momento (04/12) ──────────────────────────────────────────────────────────
// El seguro se compra en Valerius y queda pegado a la pieza (uid). Dura la próxima bajada en que la lleves puesta.
// 11/12: si te la quitas, el seguro sigue en la pieza hasta que bajes con ella puesta. Se puede quitar desde su ficha
// (se devuelve lo pagado) y se devuelve solo si la pieza deja de ser tuya (vendida, desguazada, destruida o perdida).

/** ¿Esta pieza tiene el seguro pagado? */
export const isPaid = (p: Profile, uid: string | undefined): boolean => !!uid && !!p.insuredPaid?.some((x) => x.uid === uid);

/** Ranuras puestas, válidas y aún sin pagar. */
export function unpaidSlots(p: Profile): SlotInsure[] {
  return insurableSlots(p).filter((s) => s.item && !s.locked && !isPaid(p, s.item.uid));
}

/** Paga el seguro de estas ranuras ahora (solo las válidas y no pagadas). */
export function buyInsurance(p: Profile, slots: EquipSlot[]): { ok: true; profile: Profile; cost: number } | { ok: false; error: string } {
  const list = unpaidSlots(p).filter((s) => slots.includes(s.slot));
  const cost = list.reduce((n, s) => n + s.cost, 0);
  if (!cost) return { ok: true, profile: p, cost: 0 };
  const paid = spendGold(p, cost);
  if (!paid.ok) return paid;
  return { ok: true, profile: { ...paid.profile, insuredPaid: [...(p.insuredPaid ?? []), ...list.map((s) => ({ uid: s.item!.uid, cost: s.cost }))] }, cost };
}

/** Quita el seguro de estas piezas (uid) y devuelve lo que costaron. */
export function refundInsurance(p: Profile, uids: string[]): { ok: true; profile: Profile; back: number } | { ok: false; error: string } {
  const out = (p.insuredPaid ?? []).filter((x) => uids.includes(x.uid));
  const back = out.reduce((n, x) => n + x.cost, 0);
  const keep = (p.insuredPaid ?? []).filter((x) => !uids.includes(x.uid));
  if (!back) return { ok: true, profile: { ...p, insuredPaid: keep }, back: 0 };
  const r = earnGold(p, back);
  if (!r.ok) return r;
  return { ok: true, profile: { ...r.profile, insuredPaid: keep }, back };
}

/** Al bajar: lo pagado que llevas puesto (y su estación en pie) cubre esta bajada y se gasta; lo demás sigue guardado. */
export function consumeInsurance(p: Profile): { profile: Profile; uids: string[] } {
  const worn = insurableSlots(p).filter((s) => s.item && !s.locked && isPaid(p, s.item.uid)).map((s) => s.item!.uid);
  if (!worn.length) return { profile: p, uids: [] };
  return { profile: { ...p, insuredPaid: (p.insuredPaid ?? []).filter((x) => !worn.includes(x.uid)) }, uids: worn };
}
