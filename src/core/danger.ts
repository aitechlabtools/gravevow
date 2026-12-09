// 09/12: calavera de peligro sobre los enemigos. Antes de cada encuentro se simulan unas cuantas peleas sencillas
// (tú y tu compañero a vida completa contra ese enemigo, sin pociones; tus turnos los juega la IA del combate) y se mira
// cuántas ganas. Solo es un aviso: no cambia cómo luchan ni cuánto pegan.
import { createCombat, runAITurn, type Combatant, type CombatState } from './combat';
import { DANGER } from '../config/danger';

export type Danger = 'none' | 'deadly';

/** Parte de las peleas simuladas que ganas (0..1). */
export function winRate(allies: Combatant[], foes: Combatant[], runs = DANGER.runs): number {
  let wins = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const list = [...allies, ...foes].map((c) => ({ ...c, potions: 0, statuses: [...c.statuses] }));
    let s: CombatState = createCombat(list, seed * 7919 + 17, { canFlee: false });
    let guard = 0;
    while (!s.outcome && guard++ < DANGER.maxTurns) s = runAITurn(s);
    if (s.outcome === 'victory') wins++;
  }
  return wins / runs;
}

/** Calavera roja: lo normal es que pierdas. */
export function dangerOf(allies: Combatant[], foes: Combatant[], runs = DANGER.runs): Danger {
  return winRate(allies, foes, runs) < DANGER.deadlyBelow ? 'deadly' : 'none';
}
