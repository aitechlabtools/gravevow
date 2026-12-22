// 21/12 (progresión 1–15): qué mercaderes conoces. Empiezas con cuatro; cada uno de los demás te lo presenta otro
// al terminar cierto capítulo de su historia. Plan: docs/plan-progresion-mercaderes.md.
import type { Profile } from './types';
import type { VendorId } from './data/vendors';
import { STORY } from './data/storyChains';
import { isDone } from './quests';
import { refugeOf } from './refuge';
import { MODULES } from './data/refuge';

/** Los que conoces desde el principio: curarte y vender (21/12: Vesper y Nira). */
export const STARTERS: VendorId[] = ['vesper', 'nira'];

/** Quién te presenta a quién: al terminar el capítulo `chapter` de su historia (sin contar el de reconstruir),
 *  o al reconstruir su estación (`build`). */
export const INTRO: Partial<Record<VendorId, { by: VendorId; chapter: number; build?: boolean }>> = {
  orik: { by: 'nira', chapter: 1 },
  garth: { by: 'orik', chapter: 0, build: true },
  grizk: { by: 'nira', chapter: 3 },
  brand: { by: 'garth', chapter: 3 },
  valerius: { by: 'brand', chapter: 5 }, // 21/12: hacia el nivel 12 (con el 2 llegaba a la vez que Brand)
  eldrin: { by: 'vesper', chapter: 4 },
};

/** Lo que dice quien te presenta a cada uno (22/12). */
export const INTRO_LINE: Partial<Record<VendorId, string>> = {
  orik: 'Ya que te ganas el pan, te presento a alguien. Orik trabaja la madera y el metal como nadie; dile que vas de mi parte.',
  garth: 'Con el banco en pie ya puedo pensar en comer. Garth cocina lo que caza: pásate a verlo y no bajes con el estómago vacío.',
  grizk: 'Hay cosas raras que yo no sé tasar. Grizk sí, y también conoce a gente que pelea por dinero. Cuenta las monedas dos veces.',
  brand: 'Con ese filo no cortas ni mi pan. Ve a ver a Maese Brand: gruñe mucho, pero sus armas no fallan.',
  valerius: 'Yo forjo lo que corta. Valerius, lo que aguanta. Ya es hora de que alguien te tome medidas.',
  eldrin: 'Hay males que mis vendas no cierran. Eldrin sabe de pociones y de runas. Escúchalo, pero no toques sus frascos.',
};

/** A partir de este nivel los conoces a todos (red de seguridad). */
export const ALL_MET_LEVEL = 15;

/** Capítulos de historia terminados con un mercader (sin contar el de reconstruir su estación). */
export function chaptersDone(p: Profile, v: VendorId): number {
  return STORY[v].filter((q) => q.type !== 'build' && isDone(p, q.id)).length;
}

/** Estación propia del mercader (el catre de Grizk ya empieza montado: no cuenta). */
function stationOf(v: VendorId): string | null {
  const e = Object.entries(MODULES).find(([id, m]) => m.by === v && id !== 'cot');
  return e ? e[0] : null;
}

export function vendorMet(p: Profile, v: VendorId, seen = new Set<VendorId>()): boolean {
  if (STARTERS.includes(v) || p.character.level >= ALL_MET_LEVEL) return true;
  // 22/12: son de la cuenta: quien te presentaron con un personaje, lo conocen todos (reputación y misiones, de cada uno)
  if (p.acct?.vendors.includes(v)) return true;
  // Partidas de antes: lo que ya usabas no se cierra (estación reconstruida o alguna misión suya)
  const st = stationOf(v);
  if (st && ((refugeOf(p) as unknown as Record<string, number>)[st] ?? 0) >= 1) return true;
  if (p.quests.some((q) => (q.accepted || q.claimed) && q.id.startsWith(`s_${v}_`) && q.id !== `s_${v}_0`)) return true;
  const i = INTRO[v];
  if (!i || seen.has(v)) return false;
  seen.add(v);
  if (!vendorMet(p, i.by, seen)) return false;
  return i.build ? isDone(p, `s_${i.by}_0`) : chaptersDone(p, i.by) >= i.chapter;
}

export function metVendors(p: Profile): VendorId[] {
  return (Object.keys(STORY) as VendorId[]).filter((v) => vendorMet(p, v));
}

/** Presentaciones nuevas entre dos momentos: [quién presenta, a quién]. */
export function newIntros(before: Profile, after: Profile): [VendorId, VendorId][] {
  const was = new Set(metVendors(before));
  return metVendors(after).filter((v) => !was.has(v)).map((v) => [INTRO[v]?.by ?? v, v]);
}
