// 22/12: las nueve pestañas del Bastión se ven siempre; lo que va poco a poco es la explicación. Solo una lleva el «!»:
// la primera de esta lista cuyo mini tutorial no has visto. Al verlo, el aviso pasa a la siguiente.
export type TabId = 'play' | 'character' | 'crafts' | 'stash' | 'estado' | 'merchants' | 'quests' | 'bestiary' | 'shop';

/** Orden en que se explican: primero lo que hace falta para jugar. (Jugar y Alijo los cuenta la bienvenida.) */
export const GUIDE_ORDER: TabId[] = ['merchants', 'quests', 'estado', 'character', 'crafts', 'bestiary', 'shop'];

export function dotTab(pending: Set<string>): TabId | null {
  return GUIDE_ORDER.find((t) => pending.has(`tab-${t}`)) ?? null;
}
