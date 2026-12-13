// Oficios (13/12, fase 3B): desuello, cuchillo inicial y bestias sin botín.
import { describe, expect, it } from 'vitest';
import { bestKnife, SKINNABLE, skinYield } from '../src/core/skinning';
import { getItem } from '../src/core/data/items';
import { getEnemy } from '../src/core/data/enemies';
import { makeRng } from '../src/core/rng';
import { createProfile, sanitizeProfile } from '../src/core/profile';
import { buyerOf } from '../src/core/sellRoutes';
import { VENDORS } from '../src/core/data/vendors';

const base = () => createProfile('Prueba', 'warrior', { sex: 'male', skin: 0, hair: 0, hairColor: 0, cloak: 0 } as never);

describe('desuello', () => {
  it('cada bestia desollable existe y da objetos que existen', () => {
    for (const [id, d] of Object.entries(SKINNABLE)) {
      expect(getEnemy(id).undead).toBe(false);
      expect(d.level).toBeGreaterThanOrEqual(1);
      for (const y of d.yield) expect(getItem(y.item).name).toBeTruthy();
      expect(skinYield(id, makeRng(1)).length).toBeGreaterThan(0);
    }
  });
  it('el lobo empieza en nivel 1', () => expect(SKINNABLE.starving_wolf.level).toBe(1));
  it('bestKnife encuentra el cuchillo y no el pico', () => {
    expect(bestKnife([{ itemId: 'miner_pick', qty: 1 } as never])).toBeNull();
    expect(bestKnife([null as never, { itemId: 'skinning_knife', qty: 1 } as never])?.index).toBe(1);
  });
});

describe('cuchillo', () => {
  it('el personaje nuevo empieza con uno', () => {
    expect(base().backpack.some((s) => s?.itemId === 'skinning_knife')).toBe(true);
  });
  it('las partidas antiguas reciben uno en el almacén, una sola vez', () => {
    const p = base(); p.backpack = p.backpack.map((s) => (s?.itemId === 'skinning_knife' ? null : s)); delete p.gotKnife;
    const q = sanitizeProfile(JSON.parse(JSON.stringify(p)))!;
    expect(q.stash.filter((s) => s?.itemId === 'skinning_knife').length).toBe(1);
    const r = sanitizeProfile(JSON.parse(JSON.stringify(q)))!;
    expect(r.stash.filter((s) => s?.itemId === 'skinning_knife').length).toBe(1);
  });
  it('lo vende y lo compra Garth', () => {
    expect(buyerOf('skinning_knife')).toBe('garth');
    expect(VENDORS.garth.stock.some((s) => s.itemId === 'skinning_knife')).toBe(true);
  });
});
