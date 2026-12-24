import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { Object.assign(globalThis, { innerWidth: 1440, innerHeight: 900 }); });
import 'fake-indexeddb/auto';
import { actions, getState } from '../src/game/state/store';
import { set } from '../src/game/state/internals';
import { emptyGrid, isCover, LAYOUTS, placeAt } from '../src/core/inventory';
import type { ItemStack } from '../src/core/types';

/** BUG-04: todo lo vendido se puede recomprar, se venda como se venda, y vuelve igual y al mismo precio. */
const CUERO: ItemStack = { uid: 'cu', itemId: 'leather_scrap', qty: 5 };
const GORRO: ItemStack = { uid: 'go', itemId: 'leather_hood', qty: 1, rarity: 'rare', affixes: ['vampire'], dur: 9 };
const pon = (...xs: [number, ItemStack][]) => { const g = emptyGrid(24); for (const [i, s] of xs) placeAt(g, LAYOUTS.backpack, i, { ...s }); set({ profile: { ...getState().profile!, backpack: g } }); };
const lleva = () => getState().profile!.backpack.filter((x): x is ItemStack => !!x && !isCover(x));

describe('recomprar', () => {
  beforeEach(async () => {
    for (const r of getState().roster) await actions.deleteCharacterById(r.id);
    await actions.createCharacter('Aldric', 'warrior', { cloak: 0, skin: 0 }, true, 0);
    actions.clearBuyback(); actions.setActiveVendor('nira');
  });
  it('lo vendido suelto (Mayús + clic o el botón de la ficha) se recupera entero', () => {
    pon([0, GORRO]);
    const oro = getState().profile!.gold;
    actions.sell('backpack', 0, true);
    expect(lleva()).toEqual([]);
    expect(getState().profile!.gold).toBeGreaterThan(oro);
    actions.buyBack(0);
    expect(lleva()).toEqual([GORRO]);
    expect(getState().profile!.gold).toBe(oro);
    expect(getState().buyback).toEqual([]);
  });
  it('una unidad de una pila: vuelve a la pila, sin duplicar nada', () => {
    pon([0, CUERO]);
    actions.sell('backpack', 0);
    expect(lleva()[0].qty).toBe(4);
    expect(getState().buyback[0].stack.uid).not.toBe('cu');
    actions.buyBack(0);
    expect(lleva()).toEqual([CUERO]);
  });
  it('guarda todas las ventas, no solo las 5 últimas, aunque cambies de pestaña', () => {
    pon(...Array.from({ length: 8 }, (_, i): [number, ItemStack] => [i, { ...CUERO, uid: 'c' + i, qty: 1 + i }]));
    actions.sellMany(Array.from({ length: 8 }, (_, index) => ({ container: 'backpack' as const, index })));
    actions.setActiveVendor(null); actions.setActiveVendor('nira');
    expect(getState().buyback.length).toBe(8);
    actions.clearBuyback();
    expect(getState().buyback).toEqual([]);
  });
});
