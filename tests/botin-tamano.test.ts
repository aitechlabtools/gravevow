import { describe, expect, it } from 'vitest';
import { addToLoot, fitLoot, isCover, lootGrid, emptyGrid } from '../src/core/inventory';
import type { ItemStack } from '../src/core/types';

const st = (uid: string, itemId: string, qty = 1): ItemStack => ({ uid, itemId, qty });
const real = (g: (ItemStack | null)[]) => g.filter((x) => x && !isCover(x));

describe('botín con el tamaño real de los objetos', () => {
  it('un escudo ocupa sus casillas en el cofre', () => {
    const g = lootGrid([st('a', 'health_potion', 2), st('b', 'wooden_shield')]);
    expect(g.length % 6).toBe(0);
    expect(g.filter(isCover).length).toBeGreaterThan(0);
    expect(real(g).length).toBe(2);
  });
  it('si no cabe, el botín crece y no pierde nada', () => {
    const many = Array.from({ length: 8 }, (_, i) => st('s' + i, 'iron_shield'));
    const g = lootGrid(many, 12);
    expect(real(g).length).toBe(8);
    expect(g.length).toBeGreaterThan(12);
  });
  it('un botín guardado sin marcas se recoloca', () => {
    const old = emptyGrid(12); old[0] = st('x', 'wooden_shield'); old[1] = st('y', 'health_potion');
    const g = fitLoot(old);
    expect(real(g).length).toBe(2);
    expect(g.filter(isCover).length).toBeGreaterThan(0);
  });
  it('soltar en una bolsa llena la amplía', () => {
    let g = lootGrid([], 6);
    for (let i = 0; i < 5; i++) g = addToLoot(g, st('k' + i, 'iron_shield'));
    expect(real(g).length).toBe(5);
  });
});
