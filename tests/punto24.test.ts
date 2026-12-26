import { describe, expect, it } from 'vitest';
import { createCombat, currentActor, performAction, runAITurn, type CombatState } from '../src/core/combat';
import { enemyCombatant, playerCombatant } from '../src/core/combatants';
import { createProfile } from '../src/core/profile';
import { getSkill } from '../src/core/data/skills';
import { getEnemy } from '../src/core/data/enemies';
import { MERCENARIES } from '../src/core/data/mercenaries';

/** 26/12 (g441, punto 24 del QA). */
const pelea = (skill: string, hp = 9999, foeHp = 99999): CombatState => {
  const p = createProfile('M', 'mage', { cloak: 0, skin: 0 }), me = playerCombatant({ ...p.character, level: 30 }, p.equipment, hp, 999, { spark: 3 }, 'mana_shield'); me.skills = [...new Set([...me.skills, skill])]; me.stats = { ...me.stats, spd: 99, crit: 0 };
  const foe = enemyCombatant('mordrek', 'e', 'B', 1); foe.stats = { ...foe.stats, maxHp: foeHp, eva: 0, atk: 1, spd: 1 }; foe.hp = foeHp; return createCombat([me, foe], 7, { canFlee: false });
};
const yo = (s: CombatState) => s.combatants.find((c) => c.control === 'player')!, el = (s: CombatState) => s.combatants.find((c) => c.id === 'e')!;
const miTurno = (s0: CombatState) => { let s = s0, g = 0; while (!s.outcome && currentActor(s)?.control !== 'player' && g++ < 20) s = runAITurn(s); return s; };

describe('Pacto de sangre', () => {
  it('golpea, cura la mitad del daño, cobra un 10 % de vida y pone a cero las otras recargas', () => {
    const s = miTurno(pelea('blood_pact', 60)), antes = yo(s).hp, r = performAction(s, { type: 'skill', skillId: 'blood_pact', targetId: 'e' });
    const golpe = 99999 - el(r).hp, max = yo(s).stats.maxHp; expect(golpe).toBeGreaterThan(0);
    expect(yo(r).hp - antes).toBeCloseTo(golpe * 0.5 - max * 0.1, -1); expect(yo(r).cooldowns).toEqual({ blood_pact: getSkill('blood_pact').cooldown });
  });
  it('pagarlo nunca mata', () => { const s = miTurno(pelea('blood_pact', 1)), r = performAction(s, { type: 'skill', skillId: 'blood_pact', targetId: 'e' }); expect(yo(r).hp).toBeGreaterThanOrEqual(1); });
});
describe('Duran los turnos que dicen', () => {
  for (const [id, st, n] of [['mana_shield', 'ward', 3], ['blink', 'empower', 2], ['focus', 'empower', 2], ['keep_at_bay', 'protect', 2], ['veil_lament', 'protect', 2], ['arcane_barrier', 'protect', 3], ['iron_wall', 'protect', 3], ['iron_wall', 'regen', 2]] as const)
    it(`${id}: ${st}`, () => { // la regeneración ya cura en el turno de usarla: 3 curas en total
      let s = miTurno(performAction(miTurno(pelea(id)), { type: 'skill', skillId: id, targetId: 'e' })), k = 0; while (k < 9 && yo(s).statuses.some((x) => x.id === st && x.turns > 0)) { k++; if (st === 'ward') yo(s).shield = 999; s = miTurno(performAction(s, { type: 'defend' })); } expect(k).toBe(n);
    });
  it('los mercenarios siguen con el Muro de hierro de antes', () => {
    for (const m of Object.values(MERCENARIES)) expect(m.skills).not.toContain('iron_wall'); expect(getSkill('npc_iron_wall').cooldown).toBe(getSkill('iron_wall').cooldown); expect(getSkill('npc_iron_wall').applies!.some((a) => a.lasting)).toBe(false);
  });
});
it('Trono: menos defensa física y la misma resistencia', () => { for (const [id, def, res] of [['pit_lord', 8, 10], ['chained_herald', 5, 8], ['abyss_spawn', 4, 7], ['soul_devourer', 4, 12]] as const) expect([getEnemy(id).stats.def, getEnemy(id).stats.res]).toEqual([def, res]); });
