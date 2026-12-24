// Menú de acciones de la mazmorra (BUG-05, 24/12): qué sale cuando hay algo al alcance. Lógica pura.

/** Dibujo de la acción: `item:<icono>`, `tex:<textura de la escena>`, `npc:<sprite>`, `door` o `portal`. */
export type ActionIcon = string;

/** Lo que enseña el botón: icono, verbo grande y nombre en pequeño. */
export interface ActionLook { verb: string; name: string; icon: ActionIcon }

export interface NearOption extends ActionLook {
  /** Frase entera: para los lectores de pantalla y para saber qué cosas son iguales. */
  label: string;
  dist: number;
  run: () => void;
  /** No se puede hacer ahora (falta herramienta, nivel o llave): el nombre dice qué hace falta. */
  blocked?: boolean;
  /** Se gasta al usarlo (cadáver, planta, veta, trampa): las iguales van en una línea y se hacen seguidas, de la más cercana a la más lejana. */
  once?: boolean;
  /** Sale siempre, pero no cuenta como «otra cosa que hacer»: tu aliado, que te sigue, o un cofre o una puerta sin su llave. */
  always?: boolean;
}

/** Una línea del menú. `n`: cuántas iguales se harán seguidas; `key`: para encontrar la siguiente. */
export interface NearAction extends ActionLook { label: string; run: () => void; blocked: boolean; n: number; key: string }

/** Ordena por cercanía, esconde lo que no se puede hacer si hay algo que sí, y deja cada línea distinta de las demás. */
export function nearOptions(all: NearOption[]): NearAction[] {
  const useful = all.some((o) => !o.blocked && !o.always);
  const list = all.filter((o) => !o.blocked || o.always || !useful).sort((a, b) => a.dist - b.dist);
  const total = new Map<string, number>(), seen = new Map<string, number>();
  for (const o of list) total.set(o.label, (total.get(o.label) ?? 0) + 1);
  const out: NearAction[] = [];
  for (const o of list) {
    const n = total.get(o.label)!, k = (seen.get(o.label) ?? 0) + 1;
    seen.set(o.label, k);
    const base = { label: o.label, verb: o.verb, name: o.name, icon: o.icon, run: o.run, blocked: !!o.blocked, n: 1, key: o.label };
    if (n === 1) out.push(base);
    else if (o.blocked || o.once) { if (k === 1) out.push(o.blocked ? base : { ...base, n, label: `${o.label} (${n})` }); }
    else {
      // Cofres, sacos y puertas iguales: cada uno en su línea, porque dentro puede haber cosas distintas
      const which = k === 1 ? 'el más cercano' : k === 2 ? 'otro' : `otro (${k})`;
      out.push({ ...base, label: `${o.label} · ${which}`, name: `${o.name} · ${which}` });
    }
  }
  return out;
}

/** La siguiente de una tanda: la más cercana igual, si de verdad queda una menos que antes (si no, algo falló y se para). */
export function nextInChain(all: NearOption[], key: string, before: number): NearOption | null {
  const same = all.filter((o) => o.label === key && o.once && !o.blocked).sort((a, b) => a.dist - b.dist);
  return same.length && same.length < before ? same[0] : null;
}
