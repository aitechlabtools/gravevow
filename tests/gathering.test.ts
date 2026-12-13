// Oficios (13/12, fase 3A): plantas, hoz y vetas con nivel de Minería.
import { describe, expect, it } from 'vitest';
import { bestSickle, PLANTS, pickPlant, plantsFor, plantYield } from '../src/core/gathering';
import { generateDungeon } from '../src/core/dungeonGen';
import { makeRng } from '../src/core/rng';
import { getItem } from '../src/core/data/items';
import { CRAFT_CFG } from '../src/config/crafts';

describe('plantas', () => {
  it('cada subzona tiene alguna planta y todas dan objetos que existen', () => {
    for (let s = 1; s <= 10; s++) expect(plantsFor(s).length).toBeGreaterThan(0);
    for (const p of Object.values(PLANTS)) {
      expect(getItem(p.item).name).toBeTruthy();
      const y = plantYield(p.id, makeRng(7));
      expect(y.length).toBeGreaterThan(0);
      expect(y.every((x) => x.qty >= 1)).toBe(true);
    }
  });
  it('pickPlant solo saca plantas de esa subzona', () => {
    const r = makeRng(3);
    for (let i = 0; i < 50; i++) { const p = pickPlant(r, 1); if (p) expect(plantsFor(1)).toContain(p); }
  });
  it('las mazmorras generan plantas', () => {
    let n = 0;
    for (let s = 1; s < 20; s++) n += generateDungeon(s).entities.filter((e) => e.kind === 'plant').length;
    expect(n).toBeGreaterThan(0);
  });
});

describe('hoz', () => {
  it('bestSickle encuentra la hoz con usos y no el pico', () => {
    expect(bestSickle([{ itemId: 'miner_pick', qty: 1 } as never, null as never])).toBeNull();
    const g = bestSickle([null as never, { itemId: 'sickle_rusty', qty: 1 } as never]);
    expect(g?.index).toBe(1);
    expect(getItem('sickle_rusty').sickleTime).toBeGreaterThan(0);
  });
});

describe('vetas con nivel', () => {
  it('el cobre empieza en 1 y los niveles suben con la rareza', () => {
    const v = CRAFT_CFG.veinLevel as Record<string, number>;
    expect(v.copper).toBe(1);
    expect(v.copper < v.iron && v.iron < v.silver && v.silver < v.obsidian).toBe(true);
  });
});
