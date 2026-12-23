import { describe, expect, it } from 'vitest';
import { createProfile } from '../src/core/profile';
import { acceptQuest, afterClaim, boardQuests, canReroll, isGenerated, questDef, rerollOffer } from '../src/core/quests';
import { VENDOR_ORDER, type VendorId } from '../src/core/data/vendors';
import type { Profile } from '../src/core/types';

const slot = (id: string) => id.split(':')[4], key = (id: string) => id.split(':')[1];
const make = (s: number, level: number): Profile => { const p = createProfile(`S${s}`, 'warrior', { cloak: 0, skin: 0 }); return { ...p, character: { ...p.character, level }, reputation: Object.fromEntries(VENDOR_ORDER.map((v) => [v, 150])) as Profile['reputation'], questRuns: s, refuge: p.refuge }; };
const gen = (p: Profile, v: VendorId) => boardQuests(p, v).filter((x) => isGenerated(x.id)).map((x) => x.id);

describe('tablón de encargos', () => {
  it('regenerar cambia solo esa misión, por otra distinta de las que se ven', () => {
    let n = 0;
    for (let s = 0; s < 25; s++) for (const level of [15, 35, 65]) for (const v of VENDOR_ORDER) {
      let p = make(s, level);
      for (let r = 0; r < 4; r++) {
        const a = gen(p, v); expect(new Set(a.map(key)).size, `${v} repite`).toBe(a.length);
        const id = a[r % a.length]; expect(canReroll(p, id), `${v} nivel ${level}`).toBe(true);
        p = rerollOffer(p, id); const b = gen(p, v); n++;
        expect(b.filter((x) => slot(x) !== slot(id))).toEqual(a.filter((x) => x !== id));
        const now = b.find((x) => slot(x) === slot(id))!;
        expect(a.map(key)).not.toContain(key(now)); expect(questDef(now).name).not.toBe(questDef(id).name);
      }
    }
    expect(n).toBeGreaterThan(1000);
  });
  it('cobrar una trae otra a su hueco sin mover las demás', () => {
    const p = make(3, 15), a = gen(p, 'nira'), r = acceptQuest(p, a[1]);
    if (!r.ok) throw new Error(r.error);
    const b = gen(afterClaim(r.profile, a[1]), 'nira');
    expect(b.filter((x) => slot(x) !== slot(a[1]))).toEqual(a.filter((x) => x !== a[1]));
    expect(b).toHaveLength(a.length); expect(b).not.toContain(a[1]);
  });
  it('en la tanda siguiente se renueva todo', () => {
    const p = make(0, 15), q = rerollOffer(p, gen(p, 'nira')[0]);
    expect(gen({ ...q, questRuns: 3 }, 'nira')).toEqual(gen({ ...p, questRuns: 3 }, 'nira'));
  });
});
