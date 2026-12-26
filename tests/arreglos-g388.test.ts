import { describe, expect, it } from 'vitest';
import { createProfile } from '../src/core/profile';
import { abandonQuest, acceptQuest, activeQuests, afterClaim, boardQuests, canReroll, isGenerated, questDef, rerollOffer } from '../src/core/quests';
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

describe('no se ofrece un encargo que ya llevas (g429)', () => {
  it('ni en la misma tanda ni en las siguientes, y al aceptar, cobrar o dejar uno los demás no se mueven', () => {
    let boards = 0, holes = 0;
    for (let s = 0; s < 12; s++) for (const level of [15, 35, 65]) for (const v of VENDOR_ORDER) {
      let p = make(s, level);
      for (let r = 0; r < 14; r++) {
        const b = gen(p, v), mine = activeQuests(p, v).filter((q) => isGenerated(q.id)).map((q) => q.id);
        const all = [...b, ...mine].map(key);
        expect(new Set([...b.map(key)]).size, `${v} repite en el tablón`).toBe(b.length);
        for (const k of b.map(key)) expect(mine.map(key), `${v} nivel ${level}: ya lo llevas`).not.toContain(k);
        expect(new Set([...b, ...mine].map((x) => questDef(x).name)).size).toBe(all.length);
        boards++; if (new Set([...b, ...mine].map(slot)).size < 3) holes++;
        const others = (q: Profile, id: string) => gen(q, v).filter((x) => slot(x) !== slot(id));
        if (r % 3 === 0 && b.length && mine.length < 3) { const id = b[r % b.length], a = acceptQuest(p, id); if (!a.ok) throw new Error(a.error); expect(others(a.profile, id)).toEqual(b.filter((x) => x !== id)); p = a.profile; }
        else if (r % 3 === 1) p = { ...p, questRuns: (p.questRuns ?? 0) + 3 };
        else if (mine.length) { const id = mine[0], q = r % 2 ? afterClaim(p, id) : abandonQuest(p, id); expect(others(q, id)).toEqual(b.filter((x) => slot(x) !== slot(id))); p = q; }
      }
    }
    expect(boards).toBeGreaterThan(3000);
    expect(holes, 'siempre queda otro encargo que poner').toBe(0);
  });
});
