// 23/12: qué se cuenta de un objeto. Fuente única: la ficha (ui/ItemFicha.tsx) solo pinta lo que sale de aquí, así que
// un objeto dice lo mismo en la tienda, la mazmorra, el alijo, la venta, el taller, el seguro y la fabricación.
import type { ClassId, EquipSlot, Equipment, ItemDef, ItemStack, Profile, Stats } from './types';
import { STAT_KEYS } from './types';
import { getItem, RARITY_INFO } from './data/items';
import { CLASSES, STAT_LABELS } from './data/classes';
import { AFFIXES, specialMods, stackName, stackRarity, stackStats } from './data/rarity';
import { basicAttackOf, isTwoHanded, itemSpecials } from './data/weapons';
import { getSkill } from './data/skills';
import { QUALITIES } from './data/forge';
import { CRAFT_RECIPES } from './data/crafting';
import { WEAR_COLOR } from '../config/durability';
import { durability, isBroken, maxDurability, wearLevel } from './durability';
import { stackSize } from './inventory';
import { fmtWeight, stackWeight } from './carry';
import { capacityOf, isCoins } from './gold';
import { runeNames } from './runes';
import { vendorSellPrice } from './economy';
import { BUYER_NAME, sellable, whoBuys } from './sellRoutes';
import type { VendorId } from './data/vendors';

export const SLOT_LABELS: Record<EquipSlot, string> = {
  mainHand: 'Arma', offHand: 'Secundaria', helmet: 'Cabeza', armor: 'Torso', gloves: 'Manos', boots: 'Pies', ring: 'Anillo', amulet: 'Amuleto',
};

const KIND: Record<string, string> = {
  potion: 'Consumible', material: 'Material', relic: 'Reliquia', jewel: 'Joya', key: 'Llave', quest: 'Objeto de misión', coin: 'Moneda', gold: 'Oro',
  container: 'Saco de oro', weapon: 'Arma', shield: 'Escudo', tool: 'Herramienta', blueprint: 'Plano', bag: 'Mochila',
  helmet: 'Cabeza', armor: 'Torso', gloves: 'Manos', boots: 'Pies', ring: 'Anillo', amulet: 'Amuleto', cover: 'Objeto',
};

/** Qué es: la parte del cuerpo si se equipa; si no, su tipo. */
export function kindName(def: ItemDef): string {
  if (def.slot) return SLOT_LABELS[def.slot] + (def.slot === 'mainHand' && isTwoHanded(def) ? ' a dos manos' : '');
  if (def.use?.kind === 'need') return def.use.hyd && !def.use.sat ? 'Bebida' : 'Comida';
  if (def.use?.kind === 'bomb') return 'Bomba';
  return KIND[def.category] ?? 'Objeto';
}

/** Nombre de un atributo; el recurso se llama como el de tu clase (Ímpetu o Maná). */
export const statName = (k: keyof Stats, classId?: ClassId): string => (k === 'maxMp' && classId ? CLASSES[classId].resourceName : STAT_LABELS[k]);
/** «+7 Ataque · +2 Crítico %»: los atributos en una línea (filas de la tienda). */
export const statsLine = (stats: Partial<Stats>, classId?: ClassId): string =>
  STAT_KEYS.filter((k) => stats[k]).map((k) => `${stats[k]! > 0 ? '+' : ''}${stats[k]} ${statName(k, classId)}`).join(' · ');

/** Compara una pieza con la que llevas puesta en su ranura (con rareza y atributos). null si no es equipable. */
export function compareWithEquipped(stack: ItemStack, equipment: Equipment | undefined) {
  const def = getItem(stack.itemId);
  if (!def.slot || !equipment) return null;
  const worn = equipment[def.slot];
  if (worn && worn.uid === stack.uid) return null;
  const a = stackStats(stack, def);
  const b = worn ? stackStats(worn, getItem(worn.itemId)) : ({} as Partial<Stats>);
  const diffs = STAT_KEYS.map((k) => [k, (a[k] ?? 0) - (b[k] ?? 0)] as const).filter(([, d]) => d !== 0);
  const better = diffs.filter(([, d]) => d > 0).length, worse = diffs.filter(([, d]) => d < 0).length;
  return { worn, wornName: worn ? stackName(worn, getItem(worn.itemId)) : null, diffs, better, worse };
}

export interface FactRow { key: keyof Stats; label: string; /** Lo que da (0: no lo da, pero lo que llevas sí) */ value: number; diff: number }
export interface FactLine { key: string; label?: string; text: string; tone?: 'gold' | 'rune' | 'dim' }
export interface ItemFacts {
  itemId: string; qty: number; name: string; rarity: string; color: string; kind: string;
  level: number | null; tooHigh: boolean; classes: string | null; wrongClass: boolean;
  states: { key: string; text: string; color?: string }[];
  stats: FactRow[]; versus: string | null;
  lines: FactLine[];
  /** Para qué sirve (consumibles, planos, sacos…) */
  use: string | null; food: boolean;
  /** Texto de ambiente */
  lore: string | null;
  size: string; weight: string;
  /** Lo que te pagan hoy y quién. price 0: nadie da nada por él. null: no se vende */
  pay: { vendor: VendorId; name: string; price: number; each: boolean } | null;
}

const LORELESS = new Set(['container', 'bag', 'key', 'tool']); // su descripción explica para qué sirven

export function itemFacts(stack: ItemStack, ctx: { profile?: Profile | null; equipment?: Equipment; insured?: boolean } = {}): ItemFacts {
  const def = getItem(stack.itemId);
  const who = ctx.profile?.character;
  const rk = stackRarity(stack, def), r = RARITY_INFO[rk];
  const real = def.slot ? stackStats(stack, def) : {};
  const cmp = compareWithEquipped(stack, ctx.equipment);
  const diff = (k: keyof Stats) => cmp?.diffs.find(([x]) => x === k)?.[1] ?? 0;
  const hand = def.slot === 'mainHand' || def.slot === 'offHand';
  const specials = hand ? itemSpecials(def) : [];

  const states: ItemFacts['states'] = [];
  if (def.uses !== undefined) states.push({ key: 'uses', text: `Usos ${stack.uses ?? def.uses}/${def.uses}` });
  else if (maxDurability(stack) > 0) states.push({ key: 'dur', color: WEAR_COLOR[wearLevel(stack)], text: isBroken(stack) ? 'Rota: no da atributos ni especiales' : `Durabilidad ${durability(stack)}/${maxDurability(stack)}` });
  if (stack.quality !== undefined) {
    const q = QUALITIES[stack.quality];
    states.push({ key: 'quality', color: ['#9a9a9a', '#5fbf4a', '#e8b33a'][stack.quality], text: `Calidad ${q.name.toLowerCase()}${q.bonus ? ` +${Math.round(q.bonus * 100)} %` : ''}` });
  }
  if (capacityOf(stack) > 0) states.push({ key: 'gold', color: '#e8b33a', text: `Lleva ${stack.gold ?? 0}/${capacityOf(stack)} monedas` });
  if (ctx.insured) states.push({ key: 'insured', color: '#e8b33a', text: 'Asegurada' });
  if (stack.locked) states.push({ key: 'locked', text: 'Protegido' });

  const lines: FactLine[] = [];
  const spNames = specials.map((g) => getSkill(g).name).join(', ');
  if (def.slot === 'mainHand') lines.push({ key: 'skills', label: 'Ataque', text: basicAttackOf(def).name + (spNames ? ` · Especiales: ${spNames}` : '') });
  else if (spNames) lines.push({ key: 'skills', label: 'Especiales', text: spNames });
  const mods = Object.entries(specialMods(stack, def, specials));
  if (mods.length) lines.push({ key: 'mods', label: 'Mejoras', text: mods.map(([id, m]) => [getSkill(id).name, [m.cooldown ? `−${-m.cooldown} recarga` : '', m.power ? `+${Math.round(m.power * 100)}\u00a0%` : ''].filter(Boolean).join(' y ')].join(' ')).join(', ') });
  const wornSp = cmp?.worn && hand ? itemSpecials(getItem(cmp.worn.itemId)) : [];
  if (specials.length && wornSp.length && wornSp.join() !== specials.join()) lines.push({ key: 'worn', label: 'Ahora llevas', text: wornSp.map((g) => getSkill(g).name).join(', '), tone: 'dim' });
  if (stack.affixes?.length) lines.push({ key: 'affixes', text: stack.affixes.map((a) => AFFIXES[a]?.description).filter(Boolean).join(' '), tone: 'gold' });
  if (stack.runes?.some(Boolean)) lines.push({ key: 'runes', label: 'Runas', text: runeNames(stack), tone: 'rune' });
  if (stack.forgedBy) lines.push({ key: 'forged', label: 'Forjada por', text: stack.forgedBy, tone: 'dim' });
  if (def.mineTime || def.skinTime || def.sickleTime) lines.push({ key: 'speed', label: 'Tarda', text: `${String(def.mineTime ?? def.skinTime ?? def.sickleTime).replace('.', ',')} s` });

  // Para qué sirve, aparte del texto de ambiente
  const food = def.use?.kind === 'need';
  let use: string | null = null, lore: string | null = def.description || null;
  if (def.category === 'blueprint') {
    const rec = CRAFT_RECIPES.find((x) => x.blueprint === def.id);
    if (rec) use = `Te enseña a fabricar: ${getItem(rec.result).name}.${(ctx.profile?.blueprints ?? []).includes(def.id) ? ' Ya lo conoces.' : ''}`;
  } else if ((def.use && !food) || LORELESS.has(def.category)) { use = lore; lore = null; }

  // Lo que alimenta ya sale en su línea: fuera la frase repetida («Recupera 30 de Saciedad.»)
  if (food && lore) lore = lore.replace(/Recupera \d+ de \p{L}+(?:(?:, | y )\d+ de \p{L}+)*(\.| y, | y )(\p{L})?/gu, (_, end, c) => (end === '.' ? c ?? '' : (c ?? '').toUpperCase())).trim() || null;

  const p = ctx.profile;
  let pay: ItemFacts['pay'] = null;
  if (p && !isCoins(stack) && sellable(def.id)) {
    const v = whoBuys(p, def.id);
    pay = { vendor: v, name: BUYER_NAME[v], price: Math.max(0, vendorSellPrice(v, def.id, stack)), each: stack.qty > 1 };
  }
  const f = stackSize(stack);
  return {
    itemId: def.id, qty: stack.qty, name: stackName(stack, def), rarity: r.name, color: r.color, kind: kindName(def),
    level: def.slot && def.levelReq ? def.levelReq : null, tooHigh: !!(def.slot && who && def.levelReq && who.level < def.levelReq),
    classes: def.classes?.length ? def.classes.filter((c) => CLASSES[c].playable).map((c) => CLASSES[c].name).join(', ') || def.classes.map((c) => CLASSES[c].name).join(', ') : null,
    wrongClass: !!(who && def.classes && !def.classes.includes(who.classId)),
    states,
    // Lo que pierdes también sale (valor 0 con ▼), aunque la pieza no dé ese atributo
    stats: STAT_KEYS.filter((k) => real[k] || diff(k)).map((k) => ({ key: k, label: statName(k, who?.classId), value: real[k] ?? 0, diff: diff(k) })),
    versus: !cmp ? null : !cmp.wornName ? 'No llevas nada en esa ranura' : cmp.diffs.length ? `Frente a ${cmp.wornName}` : `Igual que ${cmp.wornName}`,
    lines, use, food, lore,
    size: `${f.w}×${f.h}`, weight: `Peso ${fmtWeight(stackWeight(stack))}`, pay,
  };
}
