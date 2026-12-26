import { describe, expect, it } from 'vitest';
import { createCombat, currentActor, performAction, runAITurn, type CombatState } from '../src/core/combat';
import { enemyCombatant, playerCombatant } from '../src/core/combatants';
import { createProfile } from '../src/core/profile';
import { getSkill } from '../src/core/data/skills';
import { ENEMIES } from '../src/core/data/enemies';
import { MERCENARIES } from '../src/core/data/mercenaries';

/** 25/12 (g435): las habilidades de apoyo del Guerrero duran lo que dicen y no se pierde el turno al usarlas. */
const pelea = (skill: string, hp = 9999): CombatState => {
  const p = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
  const me = playerCombatant({ ...p.character, level: 30 }, p.equipment, hp, 999, {}, skill);
  const foe = enemyCombatant('mordrek', 'e', 'B', 1); foe.stats = { ...foe.stats, maxHp: 99999, eva: 0, atk: 1, spd: 1 }; foe.hp = 99999;
  return createCombat([me, foe], 7, { canFlee: false });
};
const yo = (s: CombatState) => s.combatants.find((c) => c.control === 'player')!;
const miTurno = (s0: CombatState) => { let s = s0, g = 0; while (!s.outcome && currentActor(s)?.control !== 'player' && g++ < 20) s = runAITurn(s); return s; };
/** Usa la habilidad y cuenta en cuántos turnos tuyos siguientes sigue activo el estado. */
const turnosCon = (skill: string, estado: string) => {
  let s = miTurno(pelea(skill)); s = miTurno(performAction(s, { type: 'skill', skillId: skill, targetId: 'e' }));
  let n = 0; while (n < 9 && yo(s).statuses.some((x) => x.id === estado && x.turns > 0)) { n++; s = miTurno(performAction(s, { type: 'defend' })); }
  return n;
};

describe('Apoyo del Guerrero', () => {
  it('Grito de guerra golpea y mejora los 3 turnos siguientes', () => {
    const s = miTurno(pelea('war_cry')), r = performAction(s, { type: 'skill', skillId: 'war_cry', targetId: 'e' });
    expect(r.combatants.find((c) => c.id === 'e')!.hp).toBeLessThan(99999);
    expect(turnosCon('war_cry', 'empower')).toBe(3);
  });
  it('Aguantar la línea cubre 2 rondas y cura; Último bastión, 2 rondas, 3 golpes y cura', () => {
    expect(turnosCon('hold_line', 'protect')).toBe(2); expect(turnosCon('hold_line', 'endure')).toBe(2);
    expect(turnosCon('last_bastion', 'endure')).toBe(2); expect(turnosCon('last_bastion', 'empower')).toBe(3);
    for (const [id, pct] of [['hold_line', 0.12], ['last_bastion', 0.15]] as const) {
      const s = miTurno(pelea(id, 60)), antes = yo(s).hp, d = yo(performAction(s, { type: 'skill', skillId: id })).hp - antes;
      expect(d / yo(s).stats.maxHp).toBeCloseTo(pct, 1);
    }
  });
  it('ni el coste ni la recarga cambian, y enemigos y mercenarios siguen con el grito de antes', () => {
    expect([getSkill('war_cry').cost, getSkill('war_cry').cooldown]).toEqual([getSkill('npc_war_cry').cost, getSkill('npc_war_cry').cooldown]);
    expect(getSkill('npc_war_cry')).toMatchObject({ target: 'self', applies: [{ status: 'empower', turns: 3 }] }); expect(getSkill('npc_war_cry').power).toBeUndefined();
    for (const x of [...Object.values(ENEMIES), ...Object.values(MERCENARIES)]) expect(x.skills, x.id).not.toContain('war_cry');
  });
});
