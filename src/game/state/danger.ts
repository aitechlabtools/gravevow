// 09/12: peligro de cada enemigo del mapa para ti (calavera roja). Se guarda por enemigo y se recalcula si cambia
// tu equipo, tu nivel o tu compañero.
import { dangerOf, type Danger } from '../../core/danger';
import { enemyCombatant, playerCombatant, rivalCombatant } from '../../core/combatants';
import { mercCombatant } from '../../core/mercenaries';
import { getEnemy } from '../../core/data/enemies';
import { combatLevel, enemyLevel, state } from './internals';

const cache = new Map<string, Danger>();

export function enemyDanger(entityId: string, enemyId: string): Danger {
  const s = state;
  if (!s.profile || !s.expedition || s.tutorial) return 'none';
  const ch = s.profile.character;
  const ally = s.merc?.alive ? `m:${s.merc.id}` : s.rival.disposition === 'allied' ? `r:${s.rival.who}` : '';
  const gear = Object.values(s.expedition.equipment).map((x) => (x ? `${x.itemId}${x.dur ?? ''}` : '-')).join(',');
  const key = `${entityId}|${ch.level}|${gear}|${ally}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const lvl = combatLevel();
  const allies = [playerCombatant(ch, s.expedition.equipment, 99999, 99999, {}, s.profile.classSkills.equipped, { foodBuffs: s.expedition.foodBuffs })];
  if (s.merc?.alive) allies.push(mercCombatant({ ...s.merc, hp: 99999 }, 'A', lvl));
  else if (s.rival.disposition === 'allied') allies.push(rivalCombatant(s.rival.who, 99999, 'A', 0, lvl));
  const foe = enemyCombatant(getEnemy(enemyId).id, entityId, 'B', enemyLevel(entityId));
  const d = dangerOf(allies, [foe]);
  cache.set(key, d);
  return d;
}
