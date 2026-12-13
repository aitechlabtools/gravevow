import { SKINNABLE } from '../../core/skinning';
import { getEnemy } from '../../core/data/enemies';
// Avisos de oficios (13/12): experiencia, primera vez, subida de nivel y nuevo rango.
import { CRAFT_CFG, CRAFTS } from '../../config/crafts';
import { recipesAt, type CraftGain } from '../../core/crafts';
import { toast } from './internals';
import { PLANTS } from '../../core/gathering';

const VEINS: Record<string, string> = { copper: 'la veta de cobre', iron: 'la veta de hierro', silver: 'la veta de plata', obsidian: 'la veta de obsidiana', sulfur: 'la veta de azufre' };

/** Qué se abre entre dos niveles, en una frase corta. */
function opened(g: CraftGain): string {
  if (g.id === 'mining') {
    const v = Object.entries(CRAFT_CFG.veinLevel).filter(([, l]) => l > g.levelFrom && l <= g.levelTo).map(([k]) => VEINS[k]);
    return v.length ? ` Ya puedes picar ${v.join(' y ')}.` : '';
  }
  if (g.id === 'skin') {
    const b = Object.entries(SKINNABLE).filter(([, x]) => x.level > g.levelFrom && x.level <= g.levelTo).map(([id]) => getEnemy(id).name.toLowerCase());
    return b.length ? ` Ya puedes desollar: ${b.join(', ')}.` : '';
  }
  if (g.id === 'gather') {
    const p = Object.values(PLANTS).filter((x) => x.level > g.levelFrom && x.level <= g.levelTo).map((x) => x.name.toLowerCase());
    return p.length ? ` Ya puedes cortar: ${p.join(', ')}.` : '';
  }
  const n = recipesAt(g.id, g.levelFrom, g.levelTo);
  return n ? ` Se ${n === 1 ? 'abre 1 receta nueva' : `abren ${n} recetas nuevas`}.` : '';
}

/** Texto corto de la experiencia ganada (para añadirlo a otro aviso). */
export function craftXpText(g: CraftGain): string {
  // 13/12: más discreto, sin «¡primera vez!» (el doble ya va en la cifra)
  return g.xp > 0 ? ` +${g.xp} XP de ${CRAFTS[g.id].name}.` : '';
}

export function craftGainToasts(g: CraftGain, xpShown = false) {
  const name = CRAFTS[g.id].name;
  if (g.xp > 0 && !xpShown) toast(`+${g.xp} XP de ${name}.`, 'info');
  if (g.rankUp) toast(`¡Ya eres ${g.rankUp} de ${name}!${opened(g)}`, 'good');
  else if (g.levelTo > g.levelFrom) toast(`${name} sube a nivel ${g.levelTo}.${opened(g)}`, 'good');
}
