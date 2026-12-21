// 21/12: progresión 1–15. Empiezas con Vesper, Garth, Nira y Orik; los demás te los presentan al avanzar en sus historias.
import { describe, expect, it } from 'vitest';
import { createProfile } from '../src/core/profile';
import { metVendors, newIntros, vendorMet, INTRO, ALL_MET_LEVEL } from '../src/core/intro';
import { STORY } from '../src/core/data/storyChains';
import { boardQuests, storyStep, questProgress } from '../src/core/quests';
import { upgradeBlock } from '../src/core/refuge';
import { whoBuys } from '../src/core/sellRoutes';
import type { Profile } from '../src/core/types';
import type { VendorId } from '../src/core/data/vendors';

const base = () => createProfile('A', 'warrior', { cloak: 0, skin: 0 });
/** Da por hechos los primeros n capítulos de historia (sin contar el de reconstruir) y el de reconstruir. */
const doneUpTo = (p: Profile, v: VendorId, n: number, build = true): Profile => {
  const ids = STORY[v].filter((q) => build && q.type === 'build').map((q) => q.id).concat(STORY[v].filter((q) => q.type !== 'build').slice(0, n).map((q) => q.id));
  return { ...p, quests: [...p.quests.filter((q) => !ids.includes(q.id)), ...ids.map((id) => ({ id, progress: 99, accepted: true, claimed: true }))] };
};

describe('Progresión de mercaderes (21/12)', () => {
  it('al empezar conoces a Vesper y Nira', () => {
    expect(metVendors(base()).sort()).toEqual(['nira', 'vesper']);
  });
  it('a los que no conoces: sin historia, sin tablón, sin estación y sin comprarte nada', () => {
    const p = base();
    for (const v of ['orik', 'garth', 'grizk', 'brand', 'valerius', 'eldrin'] as const) {
      expect(storyStep(p, v)).toBeNull();
      expect(boardQuests(p, v)).toHaveLength(0);
    }
    expect(upgradeBlock(p, 'forge')).toMatch(/no conoces a Maese Brand/);
    expect(whoBuys(p, 'golden_chalice')).toBe('nira');
  });
  it('cada uno te presenta al siguiente al terminar su capítulo', () => {
    let p = base();
    for (const [v, i] of Object.entries(INTRO) as [VendorId, { by: VendorId; chapter: number; build?: boolean }][]) {
      expect(vendorMet(p, v), `${v} antes`).toBe(false);
      const before = p;
      if (!i.build) { p = doneUpTo(p, i.by, i.chapter - 1, false); expect(vendorMet(p, v), `${v} un capítulo antes`).toBe(false); }
      p = doneUpTo(p, i.by, i.chapter);
      expect(vendorMet(p, v), `${v} después`).toBe(true);
      expect(newIntros(before, p)).toContainEqual([i.by, v]);
    }
  });
  it('el primer capítulo es reconstruir la estación, y cuenta aunque ya estuviera reconstruida', () => {
    const p = base();
    expect(storyStep({ ...p, character: { ...p.character, level: 15 } }, 'garth')!.id).toBe('s_garth_0');
    expect(questProgress({ id: 's_garth_0', progress: 0, accepted: true, claimed: false }, p)).toBe(0);
    const q = { ...p, refuge: { ...p.refuge!, kitchen: 1 } } as Profile;
    expect(questProgress({ id: 's_garth_0', progress: 0, accepted: true, claimed: false }, q)).toBe(1);
  });
  it('partidas de antes: nada se cierra (nivel alto, estación reconstruida o misiones suyas)', () => {
    const p = base();
    expect(vendorMet({ ...p, character: { ...p.character, level: ALL_MET_LEVEL } }, 'eldrin')).toBe(true);
    expect(vendorMet({ ...p, refuge: { ...p.refuge!, forge: 1 } } as Profile, 'brand')).toBe(true);
    expect(vendorMet({ ...p, quests: [...p.quests, { id: 's_valerius_3', progress: 0, accepted: true, claimed: false }] }, 'valerius')).toBe(true);
  });
});
