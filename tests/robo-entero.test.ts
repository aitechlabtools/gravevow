import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { Object.assign(globalThis, { innerWidth: 1440, innerHeight: 900 }); });
import 'fake-indexeddb/auto';
import { actions, getState } from '../src/game/state/store';
import { set } from '../src/game/state/internals';
import { emptyGrid, isCover, LAYOUTS, placeAt, robItems } from '../src/core/inventory';
import { initialRival } from '../src/core/social';
import { makeRng } from '../src/core/rng';
import type { Grid, ItemStack } from '../src/core/types';

/** BUG-06: lo que te roban en el Infierno vuelve tal como era y el robo no deja huecos inservibles. */
const ESPADON: ItemStack = { uid: 'gr', itemId: 'jailer_greatsword', qty: 1, rarity: 'epic', affixes: ['vampire'], dur: 31, locked: true };
const SACO: ItemStack = { uid: 'sa', itemId: 'gold_pouch', qty: 1, gold: 43 };
const POCION: ItemStack = { uid: 'po', itemId: 'health_potion', qty: 3 };
const mochila = (...xs: [number, ItemStack][]) => { const g = emptyGrid(24); for (const [i, s] of xs) placeAt(g, LAYOUTS.backpack, i, { ...s }); return g; };
const objetos = (g: Grid) => g.filter((x): x is ItemStack => !!x && !isCover(x));

describe('robar un objeto entero', () => {
  it('nunca coge media pieza: 300 robos, sin casillas sueltas y sin perder ni duplicar nada', () => {
    const tapadas = mochila([0, ESPADON]).filter((x) => isCover(x)).length;
    expect(tapadas).toBeGreaterThan(0);
    for (let seed = 1; seed <= 300; seed++) {
      const g = mochila([0, ESPADON], [22, SACO], [23, POCION]);
      const r = robItems(g, 1 + (seed % 2), makeRng(seed));
      expect(r.stolen.length).toBe(1 + (seed % 2));
      expect(r.stolen.some(isCover)).toBe(false);
      expect([...objetos(r.backpack), ...r.stolen].map((x) => x.uid).sort()).toEqual(['gr', 'po', 'sa']);
      expect(r.backpack.filter((x) => isCover(x)).length).toBe(r.backpack.some((x) => x?.uid === 'gr') ? tapadas : 0); // ninguna marca sin dueño
    }
  });
  it('con menos objetos que robos, se lleva lo que hay', () => {
    expect(robItems(mochila([0, ESPADON]), 2, makeRng(1)).stolen).toEqual([ESPADON]);
    expect(robItems(emptyGrid(24), 2, makeRng(1)).stolen).toEqual([]);
  });
});

describe('robo de Sela o Iskra en el Infierno', () => {
  beforeEach(async () => {
    for (const r of getState().roster) await actions.deleteCharacterById(r.id);
    await actions.createCharacter('Aldric', 'warrior', { cloak: 0, skin: 0 }, true, 0);
    await actions.enterDungeon('mazmorra');
  });
  /** Provoca la traición hasta que salga robo (la otra mitad de las veces ataca). */
  const roba = (who: string, extra: object = {}) => {
    const backpack = mochila([0, ESPADON]);
    for (let k = 0; k < 200; k++) {
      set({ combat: null, modal: null, dungeon: { ...getState().dungeon!, zone: 'infierno' }, expedition: { ...getState().expedition!, backpack }, rival: { ...initialRival(who, 'high'), disposition: 'allied', traitor: true, warned: true, alliedAt: 0, bagItemIds: [], ...extra } });
      actions.checkBetrayal(true);
      if (getState().rival.disposition === 'fleeing') return;
    }
    throw new Error('no roba');
  };
  const vence = () => {
    actions.startCombat('betrayal-by-rival', null);
    const cs = structuredClone(getState().combat!.state);
    cs.outcome = 'victory'; cs.events = []; cs.combatants.filter((c) => c.side === 'B').forEach((c) => (c.hp = 0));
    actions.afterCombatStep(cs);
    return Object.values(getState().bags).flatMap((b) => objetos(b.grid));
  };
  it.each(['sela', 'iskra'])('%s: al alcanzarla recuperas la misma pieza, una sola vez', (who) => {
    roba(who);
    expect(getState().expedition!.backpack.every((x) => !x)).toBe(true);
    const bolsa = vence();
    expect(bolsa.filter((x) => x.itemId === ESPADON.itemId)).toEqual([ESPADON]);
    expect(getState().rival.bagStacks).toEqual([]);
  });
  it('si llega al portal, se lo lleva', () => {
    roba('sela');
    actions.rivalEscaped();
    expect(getState().rival).toMatchObject({ disposition: 'departed', bagStacks: [] });
  });
  it('lo que le diste en un reparto también vuelve entero, y una bajada guardada antes no falla', () => {
    roba('iskra', { bagItemIds: ['iron_ore'], bagStacks: [SACO] });
    const bolsa = vence();
    expect(bolsa.find((x) => x.uid === 'sa')).toEqual(SACO);
    expect(bolsa.some((x) => x.itemId === 'iron_ore')).toBe(true);
  });
});
