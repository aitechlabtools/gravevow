// 13/12 (g295): qué cuenta para una misión activa sin cumplir, para el «!» dorado del mapa. Solo lee; no cambia las misiones.
// 20/12: también plantas, cadáveres para desollar, vetas por tipo y cofres con un objeto de misión (claves por id o «*»).
import { activeQuests, questDef, questProgress } from './quests';
import { countItem } from './inventory';
import type { Grid, Profile } from './types';

type Exp = { kills?: Record<string, number>; chestsOpened?: Record<string, number>; veinsMined?: number; tally?: Record<string, number>; subzone?: string; backpack?: Grid; pocket?: Grid } | null | undefined;
type Marks = Map<string, boolean>;

/** Valor: true si alguna misión fijada lo pide; false si solo lo piden misiones sin fijar. */
export function questTargets(s: { profile: Profile | null; expedition?: Exp }): { enemies: Marks; chests: Marks; veins: boolean | undefined; veinsBy: Marks; plants: Marks; skins: Marks } {
  const enemies: Marks = new Map(), chests: Marks = new Map(), veinsBy: Marks = new Map(), plants: Marks = new Map(), skins: Marks = new Map();
  let veins: boolean | undefined;
  if (!s.profile) return { enemies, chests, veins, veinsBy, plants, skins };
  const e = s.expedition;
  const add = (m: Marks, k: string, pin: boolean) => m.set(k, (m.get(k) ?? false) || pin);
  const t = (k: string) => e?.tally?.[k] ?? 0;
  for (const p of activeQuests(s.profile)) {
    const q = questDef(p.id), pin = !!p.pinned;
    const extra = q.type === 'kill' || q.type === 'kill_boss' ? e?.kills?.[q.target!] ?? 0 : q.type === 'open_chest' ? e?.chestsOpened?.[q.target!] ?? 0
      : q.type === 'mine' ? (q.target ? t(`vein:${q.target}`) : e?.veinsMined ?? 0) : q.type === 'gather' ? t(`plant:${q.target ?? '*'}`) : q.type === 'skin' ? t(`skin:${q.target ?? '*'}`) : 0;
    if (questProgress(p, s.profile) + extra >= q.count) continue;
    if ((q.type === 'kill' || q.type === 'kill_boss') && q.target) add(enemies, q.target, pin);
    if (q.type === 'open_chest' && q.target) add(chests, q.target, pin);
    if (q.type === 'mine') { if (q.target) add(veinsBy, q.target, pin); else veins = (veins ?? false) || pin; }
    if (q.type === 'gather') add(plants, q.target ?? '*', pin);
    if (q.type === 'skin') add(skins, q.target ?? '*', pin);
    // Objeto de misión que aún no llevas: cualquier cofre (de su subzona) puede traerlo
    if (q.type === 'recover' && (!q.where || q.where === e?.subzone) && ![e?.backpack, e?.pocket, s.profile.stash].some((g) => g && countItem(g, q.target!) > 0)) add(chests, '*', pin);
  }
  return { enemies, chests, veins, veinsBy, plants, skins };
}

/** Marca de un objeto del mapa: la de su id o, si no, la de «*». */
export const markOf = (m: Marks, id: string): boolean | undefined => m.get(id) ?? m.get('*');
