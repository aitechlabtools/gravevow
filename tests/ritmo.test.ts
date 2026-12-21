// 21/12: ritmo de la progresión 1–15. Si haces cada capítulo en cuanto su nivel lo permite, ¿a qué nivel conoces a cada mercader?
import { describe, expect, it } from 'vitest';
import { createProfile } from '../src/core/profile';
import { vendorMet, metVendors } from '../src/core/intro';
import { STORY } from '../src/core/data/storyChains';
import type { Profile } from '../src/core/types';
import type { VendorId } from '../src/core/data/vendors';

/** Nivel al que conoces a cada uno, haciendo todo lo posible en cada nivel. */
export function metAt(): Record<string, number> {
  let p: Profile = createProfile('R', 'warrior', { cloak: 0, skin: 0 });
  const at: Record<string, number> = {};
  for (let lv = 1; lv <= 15; lv++) {
    p = { ...p, character: { ...p.character, level: lv } };
    for (let pass = 0; pass < 10; pass++) {
      let changed = false;
      for (const v of metVendors(p)) {
        for (const q of STORY[v]) {
          if (p.quests.some((x) => x.id === q.id && x.claimed)) continue;
          if ((q.minLevel ?? 1) > lv) break; // en orden: el siguiente espera
          p = { ...p, quests: [...p.quests, { id: q.id, progress: q.count, accepted: true, claimed: true }] }; changed = true;
        }
      }
      if (!changed) break;
    }
    for (const v of Object.keys(STORY) as VendorId[]) if (at[v] === undefined && vendorMet(p, v)) at[v] = lv;
  }
  return at;
}

describe('Ritmo de presentaciones (21/12)', () => {
  it('a nivel 15 los conoces a todos, de uno en uno', () => {
    const at = metAt();
    console.log('Nivel al que conoces a cada mercader:', JSON.stringify(at));
    expect(at.vesper).toBe(1); expect(at.nira).toBe(1);
    for (const v of Object.keys(STORY)) expect(at[v], v).toBeLessThanOrEqual(15);
    // Uno cada pocos niveles, sin coincidir: Grizk, Brand, Eldrin y Valerius
    expect(at.grizk).toBeLessThan(at.brand); expect(at.brand).toBeLessThan(at.eldrin); expect(at.eldrin).toBeLessThan(at.valerius);
  });
});
