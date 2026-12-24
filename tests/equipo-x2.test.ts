import { describe, expect, it } from 'vitest';
import { CHEST_TABLES, rollLoot } from '../src/core/loot';
import { ENEMIES } from '../src/core/data/enemies';
import { ITEMS, getItem, maxStack } from '../src/core/data/items';
import { makeRng } from '../src/core/rng';
import { addToGrid, countItem, emptyGrid, isCover, isMulti, LAYOUTS, lootGrid } from '../src/core/inventory';
import { createProfile, sanitizeProfile } from '../src/core/profile';
import { buyPrice } from '../src/core/economy';
import { maxDurability, repairCost, withDurability } from '../src/core/durability';
import { VENDORS } from '../src/core/data/vendors';
import type { Grid, Profile } from '../src/core/types';

const dobles = (g: Grid) => g.filter((s) => s && !isCover(s) && s.qty > maxStack(s.itemId)).map((s) => `${s!.itemId}×${s!.qty}`);
const uids = (g: Grid) => g.filter((s) => s && !isCover(s)).map((s) => s!.uid);

describe('equipo «×2» en una casilla (BUG-16)', () => {
  it('ningún cofre ni criatura junta dos piezas de equipo, y lo apilable se sigue sumando', () => {
    const rng = makeRng(7); let repes = 0;
    for (const t of [...Object.values(CHEST_TABLES), ...Object.values(ENEMIES).map((e) => e.loot)]) for (let i = 0; i < 300; i++) {
      const l = rollLoot(t, rng).items;
      const eq = l.filter((s) => getItem(s.itemId).slot);
      for (const s of eq) expect(s.qty, s.itemId).toBe(1);
      if (new Set(eq.map((s) => s.itemId)).size < eq.length) repes++;
      const ap = l.filter((s) => maxStack(s.itemId) > 1).map((s) => s.itemId);
      expect(new Set(ap).size).toBeGreaterThanOrEqual(ap.length - (t.always?.length ?? 0));
      const g = lootGrid(l); expect(dobles(g)).toEqual([]);
      for (const s of l) expect(countItem(g, s.itemId)).toBe(l.filter((x) => x.itemId === s.itemId).reduce((n, x) => n + x.qty, 0));
    }
    expect(repes).toBeGreaterThan(50); // siguen saliendo piezas repetidas, pero sueltas
  });

  it('una pieza que ocupa varias casillas tampoco entra junta', () => {
    const id = Object.values(ITEMS).find((i) => i.slot === 'mainHand' && isMulti({ uid: 'x', itemId: i.id, qty: 1 }))!.id;
    const r = addToGrid(emptyGrid(24), { uid: 'a', itemId: id, qty: 2 }, LAYOUTS.backpack);
    expect(r.leftover).toBeNull(); expect(countItem(r.grid, id)).toBe(2); expect(dobles(r.grid)).toEqual([]);
    expect(new Set(uids(r.grid)).size).toBe(2);
    const lleno = addToGrid(emptyGrid(6), { uid: 'a', itemId: id, qty: 9 }, { cols: 6 });
    expect(countItem(lleno.grid, id) + (lleno.leftover?.qty ?? 0)).toBe(9); // lo que no cabe se devuelve entero
  });

  it('las partidas guardadas separan lo que estaba junto sin perder nada, ni rareza ni atributos', () => {
    const p = createProfile('Aldric', 'warrior', { cloak: 0, skin: 0 }) as Profile;
    const x2 = (uid: string, itemId: string) => ({ uid, itemId, qty: 2, rarity: 'rare' as const, affixes: ['sturdy'] });
    p.equipment.helmet = x2('h', 'iron_helm'); p.backpack = emptyGrid(24); p.backpack[0] = x2('g', 'leather_gloves'); p.backpack[1] = { uid: 'v', itemId: 'health_potion', qty: 4 };
    p.stash = emptyGrid(p.stash.length); p.stash = p.stash.map((_, i) => ({ uid: 's' + i, itemId: i ? 'copper_ring' : 'iron_shield', qty: i ? 1 : 1 })); // almacén lleno
    p.stash = [...p.stash]; p.pocket[0] = x2('r', 'copper_ring');
    const q = sanitizeProfile(JSON.parse(JSON.stringify(p)))!;
    const todo = [...Object.values(q.equipment), ...q.backpack, ...q.stash, ...q.pocket];
    expect(dobles(todo)).toEqual([]);
    expect(q.equipment.helmet!.qty).toBe(1);
    expect(countItem(todo, 'iron_helm')).toBe(2); expect(countItem(todo, 'leather_gloves')).toBe(2);
    for (const s of todo) if (s && ['iron_helm', 'leather_gloves'].includes(s.itemId)) expect([s.rarity, s.affixes]).toEqual(['rare', ['sturdy']]);
    expect(countItem(q.backpack, 'health_potion')).toBe(4);
    expect(new Set(uids(todo)).size).toBe(uids(todo).length);
    expect(sanitizeProfile(JSON.parse(JSON.stringify(q)))!.stash).toEqual(q.stash); // la segunda carga no cambia nada
  });
});

describe('precio de reparar (BUG-07)', () => {
  it('reparar una pieza rota nunca cuesta más que comprarla nueva, y casi siempre mucho menos', () => {
    const venta = new Set(Object.values(VENDORS).flatMap((v) => v.stock.map((s) => s.itemId))); let n = 0;
    for (const id of venta) {
      const st = { uid: 'x', itemId: id, qty: 1 }; if (!getItem(id).slot || !maxDurability(st)) continue;
      const c = repairCost(withDurability(st, 0)), nueva = buyPrice(id); n++;
      expect(c, id).toBeLessThanOrEqual(nueva); if (nueva >= 10) expect(c / nueva, id).toBeLessThan(0.45);
    }
    expect(n).toBeGreaterThan(30);
    expect(repairCost(withDurability({ uid: 'x', itemId: 'knight_sword', qty: 1 }, 0))).toBeLessThanOrEqual(5);
  });
});
