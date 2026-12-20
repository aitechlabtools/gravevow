// 20/12: desde qué nivel se puede cumplir un objetivo (la subzona más baja donde sale). Para no ofrecer encargos
// imposibles y para comprobar que cada capítulo pide un nivel suficiente.
import { SUBZONES } from './data/subzones';
import { PLANTS, type PlantId } from './gathering';
import { ZONE_VEINS } from './mining';
import type { QuestDef } from './data/quests';

const SUBS = Object.values(SUBZONES);
const ZONE_LEVEL: Record<string, number> = { mazmorra: 1, cripta: 30, infierno: 60 };

function enemyLevel(id: string): number | null {
  const lv = SUBS.filter((s) => s.elite === id || s.boss === id || s.enemies.some((e) => e.id === id)).map((s) => s.levels[0]);
  return lv.length ? Math.min(...lv) : null;
}

/** Nivel mínimo para poder cumplirlo (1 si vale en cualquier sitio o no se sabe). */
export function targetLevel(q: Pick<QuestDef, 'type' | 'target' | 'where'>): number {
  const t = q.target ?? '';
  let lv = 1;
  if ((q.type === 'kill' || q.type === 'kill_boss' || q.type === 'skin') && t && t !== '*') lv = enemyLevel(t) ?? 1;
  else if (q.type === 'gather' && t && t !== '*') { const p = PLANTS[t as PlantId]; const s = p && SUBS.find((x) => x.index === p.subzones[0]); lv = s?.levels[0] ?? 1; }
  else if (q.type === 'mine' && t) { const z = Object.entries(ZONE_VEINS).filter(([, vs]) => vs.some((v) => v.id === t)).map(([z]) => ZONE_LEVEL[z] ?? 1); lv = z.length ? Math.min(...z) : 1; }
  else if (q.type === 'explore' && t) lv = SUBZONES[t as keyof typeof SUBZONES]?.levels[0] ?? 1;
  else if (q.type === 'extract_zone' && t) lv = ZONE_LEVEL[t] ?? 1;
  if (q.where) lv = Math.max(lv, SUBZONES[q.where as keyof typeof SUBZONES]?.levels[0] ?? 1);
  return lv;
}
