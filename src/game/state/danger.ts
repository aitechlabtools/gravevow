// 09/12: peligro de cada enemigo del mapa para ti (core/danger.ts). Se guarda por enemigo y se recalcula si cambia tu equipo,
// tu nivel o tu compañero. 25/12: también con tu vida, tus heridas y el segundo enemigo que entraría en la pelea.
import { dangerOf, type Danger } from '../../core/danger';
import { DANGER } from '../../config/danger';
import { enemyCombatant, playerCombatant, rivalCombatant } from '../../core/combatants';
import { mercCombatant } from '../../core/mercenaries';
import { getEnemy } from '../../core/data/enemies';
import { restoreBoss, type Combatant } from '../../core/combat';
import { needsOf } from '../../core/needs';
import { prepMods } from '../../core/refuge';
import { REGIONS, regionMaxes } from '../../core/anatomy';
import { combatLevel, enemyLevel, loadNow, state, subzoneDepth } from './internals';
import { headHitsHere } from './medicalActions';

const cache = new Map<string, Danger>();

/** Tú, tal como entrarías ahora mismo en una pelea (lo usa también el combate de verdad). */
export function playerNow(): Combatant {
  const s = state, x = s.expedition!, p = s.profile!;
  return playerCombatant(p.character, x.equipment, x.hp, x.mp, x.cooldowns, p.classSkills.equipped, { body: x.body, headHits: headHitsHere(), depth: subzoneDepth(), noInjuries: !!s.tutorial, unbreakable: !!s.tutorial, needs: s.tutorial ? undefined : needsOf(x.needs), restExtra: loadNow()?.restExtra ?? 0, prepMods: prepMods(x.prep), pact: x.pact ?? null, foodBuffs: s.tutorial ? undefined : x.foodBuffs });
}

/** Lo que cambia el resultado, en tramos gruesos: así no se repite el cálculo a cada punto de vida. */
function condition(me: Combatant): string {
  const x = state.expedition!, b = x.body;
  const max = b ? regionMaxes(b.total) : null;
  const wounds = b && max ? REGIONS.map((r) => `${Math.ceil((b.parts[r].hp / max[r]) * 4)}${b.parts[r].fracture ? 'f' : ''}${b.parts[r].bleed > 0 ? 's' : ''}`).join('') : '';
  const gear = Object.values(x.equipment).map((i) => (i ? `${i.uid}${Math.ceil((i.dur ?? 100) / 10)}` : '-')).join(',');
  return [state.profile!.character.level, gear, Math.ceil((me.hp / me.stats.maxHp) * DANGER.hpSteps), Math.ceil((me.mp / Math.max(1, me.stats.maxMp)) * 4), wounds, Object.keys(x.cooldowns ?? {}).join(), state.profile!.classSkills.equipped, x.pact ?? ''].join('|');
}

/** `mate`: el otro enemigo que entraría en la misma pelea (el mapa sabe quién está al lado). */
export function enemyDanger(entityId: string, enemyId: string, mate?: { id: string; enemyId: string } | null): Danger {
  const s = state;
  if (!s.profile || !s.expedition || s.tutorial) return 'none';
  const lvl = combatLevel(), me = playerNow();
  const ally = s.merc?.alive ? mercCombatant(s.merc, 'A', lvl) : s.rival.disposition === 'allied' ? rivalCombatant(s.rival.who, s.rival.hp, 'A', s.rival.potions, lvl) : null;
  const mem = s.expedition.bosses?.[entityId];
  const key = [entityId, mate?.id ?? '', mem ? Math.round(mem.hp / 20) : '', condition(me), ally ? `${ally.ref ?? ally.name}${Math.ceil((ally.hp / ally.stats.maxHp) * DANGER.hpSteps)}` : ''].join('|');
  const hit = cache.get(key);
  if (hit) return hit;
  const foe = enemyCombatant(getEnemy(enemyId).id, entityId, 'B', enemyLevel(entityId));
  const foes = [mem ? restoreBoss(foe, mem) : foe];
  if (mate) foes.push(enemyCombatant(mate.enemyId, mate.id, 'B', enemyLevel(mate.id)));
  const d = dangerOf(ally ? [me, ally] : [me], foes);
  if (cache.size > 600) cache.clear();
  cache.set(key, d);
  return d;
}
