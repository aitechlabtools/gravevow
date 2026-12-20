// Planos de los mercaderes y migración de la reputación de los antiguos (Fase 5b).
import { VENDORS, type VendorId } from './data/vendors';
import { vendorBlueprints } from './craftDrops';

// 20/12 (misiones, fase 5): lo que desbloquea terminar la historia de cada mercader (capítulo 10)
export const STORY_UNLOCK: Record<VendorId, string[]> = {
  nira: ['hellhound_hide', 'sulfur_pelt'], brand: ['hellforged_blade'], valerius: ['bone_bulwark'], grizk: ['blood_gem'],
  vesper: ['greater_health_potion'], garth: ['garth_feast'], orik: ['obsidian_pick'], eldrin: ['rune_executioner'],
};
for (const [v, ids] of Object.entries(STORY_UNLOCK) as [VendorId, string[]][]) {
  for (const itemId of ids) if (!VENDORS[v].stock.some((s) => s.itemId === itemId)) VENDORS[v].stock.push({ itemId, rank: 0, story: true });
}

// 20/12 (reputación con usos): «Aliado» abre un objeto exclusivo también en Vesper y Garth (los demás ya lo tenían)
for (const [v, itemId] of [['vesper', 'lily_elixir'], ['garth', 'bastion_mead']] as const) {
  if (!VENDORS[v].stock.some((s) => s.itemId === itemId)) VENDORS[v].stock.push({ itemId, rank: 3 });
}

/** 20/12: regalo de «De confianza»: un plano de su oficio (se aprende al momento) o, si no tiene planos, algo suyo. */
export const REP_GIFT: Record<VendorId, { blueprint?: string; items?: { itemId: string; qty: number }[] }> = {
  nira: { blueprint: 'bp_swift_boots' }, brand: { blueprint: 'bp_knight_sword' }, valerius: { blueprint: 'bp_knight_helm' },
  eldrin: { blueprint: 'bp_frost_staff' }, orik: { blueprint: 'bp_infernal_torch' },
  vesper: { items: [{ itemId: 'hemostatic', qty: 3 }] }, garth: { items: [{ itemId: 'hunter_pie', qty: 3 }] }, grizk: { items: [{ itemId: 'gilded_skull', qty: 1 }] },
};
export const GIFT_RANK = 2;

// Bloque 2, fase 4: Brand, Valerius y Eldrin venden planos raros con reputación alta.
for (const v of ['brand', 'valerius', 'eldrin'] as const) {
  const have = new Set(VENDORS[v].stock.map((s) => s.itemId));
  for (const b of vendorBlueprints(v)) if (!have.has(b.itemId)) VENDORS[v].stock.push(b);
}

/** Reputación de los mercaderes que se fueron: la de Orvel pasa a Nira y la de Garra Roja a Grizk (se queda la
 *  mayor); la del Coleccionista se pierde. Idempotente. */
export function migrateReputation(rep: Record<string, number>): Record<string, number> {
  const r = { ...rep };
  const move = (from: string, to: VendorId) => {
    if (typeof r[from] === 'number') r[to] = Math.max(r[to] ?? 0, r[from]);
    delete r[from];
  };
  move('orvel', 'nira');
  move('garra', 'grizk');
  delete r.coleccionista;
  return r;
}
