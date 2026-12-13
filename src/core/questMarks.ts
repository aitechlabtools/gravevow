// 13/12 (g295): qué cuenta para una misión activa sin cumplir, para el «!» dorado del mapa. Solo lee; no cambia las misiones.
import { activeQuests, questDef, questProgress } from './quests';
import type { Profile } from './types';

type Exp = { kills?: Record<string, number>; chestsOpened?: Record<string, number>; veinsMined?: number } | null | undefined;

/** Valor: true si alguna misión fijada lo pide; false si solo lo piden misiones sin fijar. */
export function questTargets(s: { profile: Profile | null; expedition?: Exp }): { enemies: Map<string, boolean>; chests: Map<string, boolean>; veins: boolean | undefined } {
  const enemies = new Map<string, boolean>(), chests = new Map<string, boolean>();
  let veins: boolean | undefined;
  if (!s.profile) return { enemies, chests, veins };
  const e = s.expedition;
  const add = (m: Map<string, boolean>, k: string, pin: boolean) => m.set(k, (m.get(k) ?? false) || pin);
  for (const p of activeQuests(s.profile)) {
    const q = questDef(p.id), pin = !!p.pinned;
    const live = questProgress(p, s.profile) + (q.type === 'kill' || q.type === 'kill_boss' ? e?.kills?.[q.target!] ?? 0 : q.type === 'open_chest' ? e?.chestsOpened?.[q.target!] ?? 0 : q.type === 'mine' ? e?.veinsMined ?? 0 : 0);
    if (live >= q.count) continue;
    if ((q.type === 'kill' || q.type === 'kill_boss') && q.target) add(enemies, q.target, pin);
    if (q.type === 'open_chest' && q.target) add(chests, q.target, pin);
    if (q.type === 'mine') veins = (veins ?? false) || pin;
  }
  return { enemies, chests, veins };
}
