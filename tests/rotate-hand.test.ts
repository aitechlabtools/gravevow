import { describe, it, expect } from 'vitest';
import { rotateAt, moveRotated, ROTATE_HAND, LAYOUTS, placeAt, stackSize, canRotate } from '../src/core/inventory';
import { ITEMS } from '../src/core/data/items';

const id = Object.keys(ITEMS).find((k) => canRotate(k))!;
const L = LAYOUTS.backpack!;
function bag() { const g = Array(L.cols * 6).fill(null); return g; }
const C = (g: unknown[]) => ({ backpack: g, stash: [], shared: [], loot: [], pocket: [], equipment: {} }) as never;

describe('girar sin hueco', () => {
  it('busca el hueco más cercano o pide la mano', () => {
    const s = { uid: 'a', itemId: id, qty: 1 };
    const f = stackSize(s);
    const g = bag();
    const col = L.cols - f.w;           // pegado al borde derecho: girado no cabe ahí
    placeAt(g, L, col, s);
    const r = rotateAt(C(g), { kind: 'grid', container: 'backpack', index: col });
    expect(r.ok).toBe(true);
    // Rejilla llena salvo el objeto: no hay hueco → mano
    const full = g.map((x, i) => x ?? { uid: 'f' + i, itemId: 'zz', qty: 1 });
    const r2 = rotateAt(C(full), { kind: 'grid', container: 'backpack', index: col });
    if (f.w !== f.h && f.h <= 6) expect(!r2.ok && r2.error === ROTATE_HAND).toBe(true);
    const r3 = moveRotated(C(g), { kind: 'grid', container: 'backpack', index: col }, { kind: 'grid', container: 'backpack', index: L.cols * 3 });
    expect(r3.ok).toBe(true);
  });
});
