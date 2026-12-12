// 12/12: beneficios temporales de la comida y la bebida elaboradas.
import { describe, expect, it } from 'vitest';
import { addBuffStats, buffFx, buffLine, buffPulses, hasBuff, replacing, slotOf, startBuff, tickBuffs, expStats } from '../src/core/foodBuffs';
import { FOOD } from '../src/config/food';
import { getItem } from '../src/core/data/items';
import { CRAFT_RECIPES as RECIPES } from '../src/core/data/crafting';
import { bleedTick, fullBody, addBleed } from '../src/core/anatomy';
import { createProfile } from '../src/core/profile';
import { computeStats } from '../src/core/stats';
import { playerCombatant, enemyCombatant } from '../src/core/combatants';
import { createCombat, currentActor, getCombatant, performAction, runAITurn, type CombatState, type Combatant } from '../src/core/combat';

const NEW = ['honey_bread', 'roast_strips', 'herb_infusion', 'trail_stew', 'smoked_fish', 'bone_broth', 'spiced_wine', 'hunter_pie', 'ember_liquor', 'garth_feast', 'bastion_mead'];

describe('12/12: datos de la comida con beneficio', () => {
  it('lo común y los platos del Bastión no dan beneficio; lo nuevo sí, con su rareza y receta', () => {
    for (const id of ['ration', 'water', 'stale_bread', 'jerky', 'hearty_stew', 'spiced_broth']) expect(hasBuff(id)).toBe(false);
    for (const id of NEW) {
      expect(hasBuff(id)).toBe(true);
      expect(getItem(id).rarity).not.toBe('common');
      expect(RECIPES.some((r) => r.result === id && r.station === 'kitchen')).toBe(true);
    }
  });
  it('la duración sale de la rareza: verde 40, azul 80, morado y dorado 120', () => {
    expect(buffPulses('honey_bread')).toBe(40);
    expect(buffPulses('trail_stew')).toBe(80);
    expect(buffPulses('hunter_pie')).toBe(120);
    expect(buffPulses('garth_feast')).toBe(120);
  });
  it('las bebidas van a su ranura y la descripción dice el beneficio', () => {
    expect(slotOf('spiced_wine')).toBe('drink');
    expect(slotOf('trail_stew')).toBe('food');
    expect(buffLine('trail_stew')).toBe('Durante 80 pulsos: +12 vida máxima');
    expect(FOOD.spiced_wine.buff?.atk).toBe(2);
  });
});

describe('12/12: ranuras, duración y atributos', () => {
  it('una de comida y una de bebida conviven; otra comida reemplaza solo la de comida', () => {
    let b = startBuff(undefined, 'trail_stew');
    b = startBuff(b, 'spiced_wine');
    expect(b.food?.itemId).toBe('trail_stew');
    expect(b.drink?.itemId).toBe('spiced_wine');
    expect(replacing(b, 'hunter_pie')?.itemId).toBe('trail_stew');
    expect(replacing(b, 'ration')).toBeNull();
    b = startBuff(b, 'hunter_pie');
    expect(b.food?.itemId).toBe('hunter_pie');
    expect(b.drink?.itemId).toBe('spiced_wine');
  });
  it('cada pulso resta uno y al llegar a cero se acaba', () => {
    let b: ReturnType<typeof startBuff> | undefined = startBuff(undefined, 'honey_bread');
    let ended: string[] = [];
    for (let i = 0; i < 40; i++) { const t = tickBuffs(b); b = t.buffs; ended = ended.concat(t.ended); }
    expect(b).toBeUndefined();
    expect(ended).toEqual(['honey_bread']);
  });
  it('la sopa regenera 1 cada 4 pulsos y no pasa de 15', () => {
    let b: ReturnType<typeof startBuff> | undefined = startBuff(undefined, 'bone_broth');
    let heal = 0;
    for (let i = 0; i < 80; i++) { const t = tickBuffs(b); b = t.buffs; heal += t.heal; }
    expect(heal).toBe(15);
  });
  it('el pan con miel da +1 de recurso cada 2 rondas, solo en combate', () => {
    let b: ReturnType<typeof startBuff> | undefined = startBuff(undefined, 'honey_bread');
    let mp = 0, mpOut = 0;
    for (let i = 0; i < 10; i++) { const t = tickBuffs(b, true); b = t.buffs; mp += t.mp; mpOut += tickBuffs(b).mp; }
    expect(mp).toBe(5);
    expect(mpOut).toBe(0);
  });
  it('suman a los atributos y lo máximo (dos morados) no rompe nada', () => {
    const p = createProfile('Aldric', 'warrior', { cloak: 0, skin: 0 });
    const base = computeStats('warrior', 1, p.equipment);
    const b = startBuff(startBuff(undefined, 'hunter_pie'), 'ember_liquor');
    const st = addBuffStats(base, b);
    expect(st.maxHp - base.maxHp).toBe(18);
    expect(st.def - base.def).toBe(2);
    expect(st.atk - base.atk).toBe(3);
    expect(st.spd - base.spd).toBe(1);
    expect(expStats('warrior', 1, { equipment: p.equipment, foodBuffs: b }).maxHp).toBe(st.maxHp);
  });
  it('la infusión recorta el daño del sangrado', () => {
    const body = addBleed(fullBody(200), 'armL', 2);
    let a = body, c = body, full = 0, cut = 0;
    for (let i = 0; i < 8; i++) { const r1 = bleedTick(a); a = r1.body; full += r1.dealt; const r2 = bleedTick(c, 1 - (buffFx(startBuff(undefined, 'herb_infusion')).bleedCut ?? 0)); c = r2.body; cut += r2.dealt; }
    expect(cut).toBeLessThan(full);
  });
});

const hero = (foodBuffs?: ReturnType<typeof startBuff>) => {
  const p = createProfile('Aldric', 'warrior', { cloak: 0, skin: 0 });
  const base = playerCombatant({ ...p.character, level: 6 }, p.equipment, 999, 999);
  return playerCombatant({ ...p.character, level: 6 }, p.equipment, 999, 999, {}, undefined, { body: fullBody(base.stats.maxHp), foodBuffs, needs: { sat: 100, hyd: 100, rest: 100 } });
};
const foe = (id: string, moves: string[], hpMult = 4): Combatant => {
  const c = enemyCombatant(id, 'e', 'B', 4);
  return { ...c, stats: { ...c.stats, eva: 0, maxHp: c.stats.maxHp * hpMult }, hp: c.stats.maxHp * hpMult, skillChance: 0, pattern: { every: 1, moves } };
};
const toPlayer = (s: CombatState) => { for (let g = 0; g < 20 && !s.outcome && currentActor(s)!.control !== 'player'; g++) s = runAITurn(s); return s; };

describe('12/12: en combate', () => {
  it('los beneficios suben los atributos del luchador y se gastan por ronda', () => {
    const plain = hero();
    const fed = hero(startBuff(undefined, 'spiced_wine'));
    expect(fed.stats.atk - plain.stats.atk).toBe(2);
    let s = toPlayer(createCombat([fed, foe('bandit', ['heavy_blow'])], 3));
    const left0 = getCombatant(s, 'player').foodBuffs!.drink!.left;
    for (let g = 0; g < 3 && !s.outcome; g++) s = toPlayer(performAction(s, { type: 'defend' }));
    expect(getCombatant(s, 'player').foodBuffs!.drink!.left).toBeLessThan(left0);
  });
  it('comer en combate con la barra llena empieza el beneficio y suma el ataque al momento', () => {
    let s = toPlayer(createCombat([hero(), foe('bandit', ['heavy_blow'])], 4));
    const atk0 = getCombatant(s, 'player').stats.atk;
    s = performAction(s, { type: 'item', itemId: 'spiced_wine' });
    const me = getCombatant(s, 'player');
    expect(me.foodBuffs?.drink?.itemId).toBe('spiced_wine');
    expect(me.stats.atk).toBe(atk0 + 2);
  });
  it('Temple: el primer golpe anunciado hace la mitad (solo una vez)', () => {
    const run = (buffs?: ReturnType<typeof startBuff>) => {
      let s = toPlayer(createCombat([hero(buffs), foe('bandit', ['heavy_blow'])], 11));
      for (let g = 0; g < 6 && !getCombatant(s, 'e').intent; g++) s = toPlayer(performAction(s, { type: 'attack', targetId: 'e' }));
      s = performAction(s, { type: 'attack', targetId: 'e' });
      const hp0 = getCombatant(s, 'player').hp;
      s = runAITurn(s);
      return { lost: hp0 - getCombatant(s, 'player').hp, used: !!getCombatant(s, 'player').temperUsed };
    };
    const a = run(); const b = run(startBuff(undefined, 'bastion_mead'));
    expect(b.used).toBe(true);
    expect(b.lost).toBeLessThan(a.lost);
  });
  it('Segundo aliento: al bajar del 25 % recupera vida una vez por combate', () => {
    const me = hero(startBuff(undefined, 'garth_feast'));
    let s = toPlayer(createCombat([me, foe('bandit', ['heavy_blow'], 8)], 5));
    for (let g = 0; g < 40 && !s.outcome && !getCombatant(s, 'player').windUsed; g++) s = toPlayer(performAction(s, { type: 'attack', targetId: 'e' }));
    expect(getCombatant(s, 'player').windUsed).toBe(true);
    expect(s.log.some((l) => l.startsWith('Segundo aliento'))).toBe(true);
  });
});
