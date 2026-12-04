import { describe, expect, it } from 'vitest';
import { createProfile } from '../src/core/profile';
import { makeUid } from '../src/core/rng';
import { setGoldExactly } from '../src/core/wallet';
import { refugeOf } from '../src/core/refuge';
import { buyInsurance, consumeInsurance, isPaid, refundInsurance, unpaidSlots } from '../src/core/insurance';
import type { ItemStack, Profile } from '../src/core/types';

// 04/12: el seguro se paga al momento y queda pegado a la pieza.
const piece = (itemId: string): ItemStack => ({ uid: makeUid(), itemId, qty: 1 });
function rich(): Profile {
  const p = createProfile('Sim', 'warrior', { cloak: 0, skin: 0 });
  return setGoldExactly({ ...p, refuge: { ...refugeOf(p), forge: 1, armory: 1 } as Profile['refuge'], equipment: { ...p.equipment, mainHand: piece('iron_sword'), helmet: piece('iron_helm') } }, 100);
}

describe('seguro pagado al momento', () => {
  it('cobra al asegurar y devuelve lo mismo al quitarlo', () => {
    const p = rich();
    const b = buyInsurance(p, ['mainHand', 'helmet']); if (!b.ok) throw new Error(b.error);
    expect(b.profile.gold).toBe(100 - b.cost);
    expect(isPaid(b.profile, p.equipment.helmet!.uid)).toBe(true);
    expect(unpaidSlots(b.profile).map((s) => s.slot)).not.toContain('helmet');
    const r = refundInsurance(b.profile, [p.equipment.helmet!.uid]); if (!r.ok) throw new Error(r.error);
    expect(r.profile.gold).toBe(100 - b.cost + r.back);
    expect(isPaid(r.profile, p.equipment.helmet!.uid)).toBe(false);
  });
  it('no cobra dos veces la misma pieza', () => {
    const b = buyInsurance(rich(), ['mainHand']); if (!b.ok) throw new Error(b.error);
    const c = buyInsurance(b.profile, ['mainHand']); if (!c.ok) throw new Error(c.error);
    expect(c.cost).toBe(0);
  });
  it('al bajar se gasta solo lo que llevas puesto; la pieza quitada conserva su seguro', () => {
    const p = rich();
    const b = buyInsurance(p, ['mainHand', 'helmet']); if (!b.ok) throw new Error(b.error);
    const swapped = { ...b.profile, equipment: { ...b.profile.equipment, helmet: piece('iron_helm') } };
    const used = consumeInsurance(swapped);
    expect(used.uids).toEqual([p.equipment.mainHand!.uid]);
    expect(isPaid(used.profile, p.equipment.helmet!.uid)).toBe(true);
    expect(isPaid(used.profile, p.equipment.mainHand!.uid)).toBe(false);
  });
});
