import { describe, expect, it } from 'vitest';
import { createCombat, currentActor, performAction, runAITurn } from '../src/core/combat';
import { enemyCombatant, playerCombatant } from '../src/core/combatants';
import { createProfile } from '../src/core/profile';
import { getEnemy } from '../src/core/data/enemies';

/** 26/12 (g440, punto 23 del QA). */
describe('Punto 23: Abad, Vharok y Guardia sin arma', () => {
  it('el báculo del Abad es físico: la armadura cuenta; el resto de su magia sigue igual', () => {
    const a = getEnemy('bone_abbot'); expect(a.basicAttack.kind).toBe('physical'); expect(a.stats.mag).toBe(22); expect(a.skills).toContain('grave_bolt');
  });
  it('Vharok resiste la magia menos que los golpes', () => { const v = getEnemy('vharok'); expect(v.stats.res).toBeLessThan(v.stats.def); expect(v.stats.atk).toBe(32); });
  it('«Guardia» sin arma sigue activa cuando pega el enemigo y quita un 40 %', () => {
    const golpe = (usar: boolean) => {
      const p = createProfile('A', 'warrior', { cloak: 0, skin: 0 }), me = playerCombatant({ ...p.character, level: 30 }, { ...p.equipment, offHand: null }, 9999, 999, {});
      me.skills = [...me.skills, 'brace']; me.stats = { ...me.stats, spd: 99, eva: 0, maxHp: 9999 }; me.hp = 9999;
      const foe = enemyCombatant('mordrek', 'e', 'B', 30); foe.stats = { ...foe.stats, maxHp: 99999, spd: 1, crit: 0, eva: 0 }; foe.hp = 99999; foe.skillChance = 0; foe.pattern = undefined;
      let total = 0; for (let k = 1; k <= 60; k++) {
        let s = createCombat([structuredClone(me), structuredClone(foe)], k * 13, { canFlee: false }); expect(currentActor(s)?.control).toBe('player');
        s = performAction(s, usar ? { type: 'skill', skillId: 'brace' } : { type: 'attack', targetId: 'e' }); const antes = s.combatants.find((c) => c.id === 'player')!.hp;
        s = runAITurn(s); total += antes - s.combatants.find((c) => c.id === 'player')!.hp;
      } return total;
    };
    const r = golpe(true) / golpe(false); expect(r).toBeGreaterThan(0.5); expect(r).toBeLessThan(0.7);
  });
});
