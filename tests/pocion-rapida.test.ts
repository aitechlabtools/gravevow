import { beforeEach, describe, expect, it, vi } from 'vitest';
import 'fake-indexeddb/auto';
vi.hoisted(() => { Object.assign(globalThis, { innerWidth: 1440, innerHeight: 900 }); });
import { actions, getState } from '../src/game/state/store';
import { HEAL_POTIONS, POTION_SHORT, quickPotion, resourcePotions } from '../src/core/quickPotion';
import { ITEMS } from '../src/core/data/items';
import { composeProfile, applyProfile, emptySave, addCharacter } from '../src/core/save';
import type { Grid } from '../src/core/types';

const bolsa = (...l: [string, number][]): Grid => [...l.map(([itemId, qty], i) => ({ uid: 'p' + i, itemId, qty })), null, null];

describe('poción rápida (BUG-02)', () => {
  it('conoce todas las pociones del juego, de la más floja a la más fuerte, y todas tienen nombre corto', () => {
    expect(HEAL_POTIONS).toEqual(['health_potion', 'greater_health_potion', 'lily_elixir', 'ash_potion']);
    expect(resourcePotions('impetus')).toEqual(['focus_tonic', 'greater_focus_tonic', 'sulfur_tonic', 'ash_tonic']);
    expect(resourcePotions('mana')).toEqual(['mana_potion', 'greater_mana_potion', 'lily_mana_elixir', 'ash_mana_elixir']);
    for (const i of Object.values(ITEMS)) if (i.use?.kind === 'heal' || i.use?.kind === 'mana') expect(POTION_SHORT[i.id], i.id).toBeTruthy();
  });
  it('sin elegir, la más floja que lleve; elegida, esa; si se acaba, vuelve a la más floja y la recuerda', () => {
    const b = bolsa(['ash_potion', 1], ['greater_health_potion', 2]);
    expect(quickPotion(b, null)).toMatchObject({ itemId: 'greater_health_potion', qty: 2, auto: true });
    expect(quickPotion(b, 'ash_potion')).toMatchObject({ itemId: 'ash_potion', qty: 1, auto: false });
    expect(quickPotion(b, 'lily_elixir')).toMatchObject({ itemId: 'greater_health_potion', auto: true, chosen: 'lily_elixir' });
    expect(quickPotion(b, 'focus_tonic')).toMatchObject({ itemId: 'greater_health_potion', chosen: null });
    expect(quickPotion(bolsa(['focus_tonic', 3]), null).itemId).toBeNull();
  });
});

describe('Q en la mazmorra', () => {
  beforeEach(async () => {
    for (const r of getState().roster) await actions.deleteCharacterById(r.id);
    await actions.createCharacter('Aldric', 'warrior', { cloak: 0, skin: 0 }, true, 0);
    await actions.enterDungeon('mazmorra');
    const e = getState().expedition!;
    e.backpack = bolsa(['lily_elixir', 2], ['greater_health_potion', 1]);
    const body = JSON.parse(JSON.stringify(e.body)); // herido: todas las regiones a la mitad
    for (const r of Object.values(body.parts) as { hp?: number }[]) if (typeof r?.hp === 'number') r.hp = Math.ceil(r.hp / 2);
    e.body = body; e.hp = Math.round(e.hp / 2);
  });
  const quedan = () => getState().expedition!.backpack.filter(Boolean).map((s) => `${s!.itemId}:${s!.qty}`);

  it('bebe una poción mayor aunque no lleve ninguna normal', () => {
    actions.drinkPotion();
    expect(quedan()).toEqual(['lily_elixir:2']);
  });
  it('bebe la elegida, y solo se pueden elegir pociones de vida', () => {
    actions.setQuickPotion('lily_elixir');
    actions.setQuickPotion('focus_tonic');
    expect(getState().profile!.quickPotion).toBe('lily_elixir');
    actions.drinkPotion();
    expect(quedan()).toEqual(['lily_elixir:1', 'greater_health_potion:1']);
  });
  it('se guarda con cada personaje', () => {
    actions.setQuickPotion('ash_potion');
    const { save, id } = addCharacter(emptySave(), getState().profile!)!;
    expect(composeProfile(applyProfile(save, getState().profile!, id), id)!.quickPotion).toBe('ash_potion');
  });
});
