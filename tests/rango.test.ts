import { describe, expect, it } from 'vitest';
import { CRAFT_CFG, CRAFT_ORDER } from '../src/config/crafts';
import { nextUnlock, unlocksBetween } from '../src/core/crafts';

describe('cartel de rango nuevo', () => {
  it('siempre tiene algo que enseñar: lo que se abre o lo siguiente (salvo si ya está todo abierto)', () => {
    for (const id of CRAFT_ORDER) for (const r of CRAFT_CFG.ranks.slice(1)) {
      const news = unlocksBetween(id, r.from - 1, r.from);
      const next = nextUnlock({ crafts: { [id]: { level: r.from, xp: 0 } } }, id);
      for (const x of news) expect(x.level).toBe(r.from);
      if (next) expect(next.level).toBeGreaterThan(r.from);
    }
    expect(unlocksBetween('weapons', 0, 50).length).toBeGreaterThan(20);
  });
});
