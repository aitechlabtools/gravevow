// 25/12: las monedas entran solas en los saquitos y sacos al pasar al almacén y al comprar uno.
import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { Object.assign(globalThis, { innerWidth: 1440, innerHeight: 900 }); });
import 'fake-indexeddb/auto';
import { onSale } from './tienda.ayuda';
import { actions, getState } from '../src/game/state/store';
import { set } from '../src/game/state/internals';
import { buy } from '../src/core/economy';
import { gridGold, isCoins } from '../src/core/gold';
import { emptyGrid, isCover } from '../src/core/inventory';
import { createProfile } from '../src/core/profile';
import type { Grid, ItemStack, Profile } from '../src/core/types';

let n = 0;
const coin = (qty: number): ItemStack => ({ uid: 'c' + n++, itemId: 'gold_coins', qty });
const pouch = (gold: number): ItemStack => ({ uid: 'p' + n++, itemId: 'gold_pouch', qty: 1, gold });
const grid = (size: number, ...s: ItemStack[]): Grid => { const g = emptyGrid(size); s.forEach((x, i) => (g[i] = x)); return g; };
const many = (k: number) => Array.from({ length: k }, () => coin(10));
const loose = (g: Grid) => g.filter(isCoins).reduce((a, s) => a + s!.qty, 0);
const used = (g: Grid) => g.filter(Boolean).length;
const bags = (g: Grid, id: string) => g.filter((s) => s?.itemId === id && !isCover(s));
const make = (stash: ItemStack[], bp: ItemStack[] = []): Profile => {
  const p0 = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
  const st = grid(120, ...stash);
  return { ...p0, character: { ...p0.character, level: 25 }, stash: st, backpack: grid(24, ...bp), gold: gridGold(st) };
};
const total = (p: Profile) => gridGold(p.stash) + gridGold(p.backpack) + gridGold(p.pocket) + gridGold(p.shared ?? []);

describe('comprar un saquito o un saco', () => {
  it('se llena con las sueltas del almacén y se queda allí: el oro para pagar no baja de más', () => {
    const p = make(many(32)); // 320 en 32 casillas
    const r = buy(onSale(p, 'gold_sack', 'grizk'), 'gold_sack', 'grizk');
    if (!r.ok) throw new Error(r.error);
    expect(r.bag).toEqual({ where: 'stash', gold: 250 });
    expect(r.profile.gold).toBe(295); expect(gridGold(r.profile.stash)).toBe(295);
    expect(bags(r.profile.stash, 'gold_sack')).toHaveLength(1);
    expect(loose(r.profile.stash)).toBe(45); expect(used(r.profile.stash)).toBe(4 + 5);
  });
  it('con el almacén lleno de monedas también cabe: el hueco lo dejan ellas', () => {
    const p = make(many(120));
    const r = buy(onSale(p, 'gold_sack', 'grizk'), 'gold_sack', 'grizk');
    expect(r.ok && r.bag?.gold).toBe(250); expect(r.ok && r.profile.gold).toBe(1175);
  });
  it('completa con las de la mochila, y sin sueltas en ningún lado llega vacío a la mochila', () => {
    const p = make([pouch(50), coin(10), coin(5)], [coin(10), coin(10)]);
    const r = buy(onSale(p, 'gold_pouch', 'grizk'), 'gold_pouch', 'grizk');
    expect(r.ok && r.bag).toEqual({ where: 'stash', gold: 30 }); expect(r.ok && loose(r.profile.backpack)).toBe(0);
    const q = make([pouch(50)]);
    const r2 = buy(onSale(q, 'gold_pouch', 'grizk'), 'gold_pouch', 'grizk');
    expect(r2.ok && r2.bag).toEqual({ where: 'backpack', gold: 0 }); expect(r2.ok && r2.profile.gold).toBe(45);
  });
  it('no crea ni pierde monedas en 400 repartos al azar', () => {
    for (let k = 0; k < 400; k++) {
      const rnd = (m: number) => Math.floor(Math.random() * m);
      const p = make([pouch(rnd(51)), pouch(25 + rnd(26)), ...Array.from({ length: rnd(60) }, () => coin(1 + rnd(10)))], Array.from({ length: rnd(20) }, () => coin(1 + rnd(10))));
      const id = k % 2 ? 'gold_sack' : 'gold_pouch', cost = k % 2 ? 25 : 5, before = total(p);
      const r = buy(onSale(p, id, 'grizk'), id, 'grizk');
      if (!r.ok) { expect(p.gold).toBeLessThan(cost); continue; }
      expect(total(r.profile)).toBe(before - cost); expect(r.profile.gold).toBe(gridGold(r.profile.stash)); expect(r.profile.gold).toBeGreaterThanOrEqual(p.gold - cost);
    }
  });
});

describe('pasar monedas al almacén', () => {
  const load = (p: Profile) => set({ profile: p, screen: 'lobby', stashPage: 0, expedition: null } as never);
  const me = () => getState().profile!;
  beforeEach(() => load(make([])));
  it('«Al almacén» llena el saquito y deja suelto lo que no cabe', () => {
    load(make([pouch(45)], [coin(10)]));
    actions.quickMove({ kind: 'grid', container: 'backpack', index: 0 }, 'stash');
    expect(bags(me().stash, 'gold_pouch')[0]!.gold).toBe(50); expect(loose(me().stash)).toBe(5); expect(used(me().backpack)).toBe(0); expect(me().gold).toBe(55);
  });
  it('arrastrarlas a una casilla libre hace lo mismo; dentro del almacén se quedan donde las pongas', () => {
    load(make([pouch(0)], [coin(10)]));
    actions.transfer({ kind: 'grid', container: 'backpack', index: 0 }, { kind: 'grid', container: 'stash', index: 30 });
    expect(bags(me().stash, 'gold_pouch')[0]!.gold).toBe(10); expect(me().stash[30]).toBeNull();
    load(make([pouch(0), coin(10)]));
    actions.transfer({ kind: 'grid', container: 'stash', index: 1 }, { kind: 'grid', container: 'stash', index: 30 });
    expect(me().stash[30]?.qty).toBe(10);
  });
  it('«Vaciar» lleva antes los sacos: las monedas que van detrás entran en ellos', () => {
    load(make([], [...many(4), pouch(0), coin(7)]));
    actions.emptyBackpack();
    expect(bags(me().stash, 'gold_pouch')[0]!.gold).toBe(47); expect(loose(me().stash)).toBe(0); expect(used(me().backpack)).toBe(0); expect(me().gold).toBe(47);
  });
  it('un saquito en otra página del almacén también vale', () => {
    const p = make([], [coin(10)]); p.stash = [...p.stash, ...grid(120, pouch(20))]; p.gold = 20; load(p);
    actions.quickMove({ kind: 'grid', container: 'backpack', index: 0 }, 'stash');
    expect(me().stash[120]?.gold).toBe(30); expect(loose(me().stash)).toBe(0);
  });
});
