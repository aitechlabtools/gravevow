// La landing dice «+350 objetos» y «+50 enemigos» (src/landing/collection.tsx): el juego debe tener siempre más.
import { expect, test } from 'vitest';
import { ITEMS } from '../src/core/data/items';
import { ENEMIES } from '../src/core/data/enemies';
import { FOES, POOL, MIN_ENEMIES, MIN_ITEMS } from '../src/landing/collection';

test('el juego tiene más objetos y enemigos de los que dice la landing', () => {
  expect(Object.keys(ITEMS).length).toBeGreaterThan(MIN_ITEMS);
  expect(Object.keys(ENEMIES).length).toBeGreaterThan(MIN_ENEMIES);
});
test('cada icono del mosaico existe en el juego con esa rareza y no se repite', () => {
  const rar = { c: 'common', u: 'uncommon', r: 'rare', e: 'epic', l: 'legendary' } as const, real = new Set(Object.values(ITEMS).map((i) => `${i.icon}|${i.rarity}`)), seen = new Set<string>();
  for (const [r, l] of Object.entries(POOL)) for (const k of l.split(' ')) { expect(real.has(`${k}|${rar[r as keyof typeof rar]}`), k).toBe(true); expect(seen.has(k), k).toBe(false); seen.add(k); }
});
test('los enemigos del bestiario existen y no se enseña ningún jefe', () => {
  const by = new Map(Object.values(ENEMIES).map((e) => [e.sprite, e]));
  for (const f of FOES) { const e = by.get(f.replace('^', '')); expect(e, f).toBeTruthy(); expect(!!e!.boss, f).toBe(false); }
  expect(new Set(FOES).size).toBe(FOES.length);
});
