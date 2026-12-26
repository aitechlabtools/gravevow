// Tiendas rotatorias (22/12): cada mercader enseña una parte de su mercancía, con pocas unidades, y la cambia cada
// SHOP_REFRESH_RUNS bajadas, a la vez que los tablones de misiones. No hay nada fijo: lo que falta se fabrica o se busca abajo.
// Dentro de cada familia se reparte por turnos: todo acaba saliendo y nada se repite antes de tiempo.
import './vendors'; // añade los planos y lo exclusivo a las tiendas
import { VENDORS, type VendorId } from './data/vendors';
import { getItem } from './data/items';
import { QUEST_REFRESH_RUNS } from './data/questTemplates';
import { rankOf } from '../config/reputation';
import { CRAFT_RECIPES, recipeFor } from './crafting';
import { isDone } from './quests';
import { vendorMet } from './intro';
import type { Profile } from './types';

export const SHOP_REFRESH_RUNS = QUEST_REFRESH_RUNS;
/** 25/12: piezas de tu clase y nivel que hay siempre, sumando a todos los mercaderes que conoces. `near`: niveles por debajo del
 *  tuyo que aún cuentan como tuyos; `pool`: si hay menos que eso, se completa con las más altas que puedas ponerte. */
export const SHOP_MINE = { pieces: 2, near: 12, pool: 4 };
/** Unidades por tanda: piezas, planos y herramientas · consumibles y materiales · ingredientes que casi solo se consiguen comprando. */
export const SHOP_UNITS = { piece: 1, supply: 3, ingredient: 10 };
/** Productos a la vez: un 60 % de lo que tiene, entre 2 y 6 (8 si tiene más de 16). */
const sizeFor = (n: number) => Math.min(n, n > 16 ? 8 : 6, Math.max(2, Math.ceil(n * 0.6)));

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Se usa en alguna receta y no se puede fabricar (harina, agua, brea…). */
let ingredients: Set<string> | null = null;
export function isIngredient(itemId: string): boolean {
  ingredients ??= new Set(CRAFT_RECIPES.flatMap((r) => r.ingredients.map((i) => i.itemId)));
  return ingredients.has(itemId) && !recipeFor(itemId);
}

/** Familias: cada tanda trae algo de las que tienen sitio (Vesper, alguna cura; Garth, algún ingrediente; Brand, armas y planos). */
function family(itemId: string): string {
  const d = getItem(itemId);
  if (isIngredient(itemId)) return 'ingrediente';
  if (d.use?.kind === 'treat') return 'cura';
  if (d.slot) return 'equipo';
  return d.category === 'blueprint' || d.category === 'material' || d.category === 'potion' ? d.category : 'util';
}

export const shopEpoch = (p: Pick<Profile, 'questRuns'>) => Math.floor((p.questRuns ?? 0) / SHOP_REFRESH_RUNS);
/** Bajadas que faltan para que cambie. */
export const shopRunsLeft = (p: Pick<Profile, 'questRuns'>) => SHOP_REFRESH_RUNS - ((p.questRuns ?? 0) % SHOP_REFRESH_RUNS);

/** Lo que ya te puede vender (rango e historia). */
function openIds(p: Profile, v: VendorId): string[] {
  const rank = rankOf(p.reputation?.[v] ?? 0);
  return VENDORS[v].stock.filter((s) => rank >= s.rank && (!s.story || isDone(p, `s_${v}_10`))).map((s) => s.itemId);
}

/** Las piezas reservadas de esta tanda: de tu clase, lo más cerca posible de tu nivel y para dos huecos distintos. Van rotando. */
export function minePieces(p: Profile): [VendorId, string][] {
  const { classId, level } = p.character;
  const all = (Object.keys(VENDORS) as VendorId[]).filter((v) => vendorMet(p, v)).flatMap((v) => openIds(p, v).map((id) => ({ v, id, d: getItem(id) })))
    .filter(({ d }) => d.slot && (!d.classes || d.classes.includes(classId)) && (d.levelReq ?? 1) <= level)
    .sort((a, b) => (b.d.levelReq ?? 1) - (a.d.levelReq ?? 1) || a.id.localeCompare(b.id));
  const near = all.filter((x) => (x.d.levelReq ?? 1) >= level - SHOP_MINE.near).length;
  const seed = `${p.character.name}|mine|`;
  const pool = all.slice(0, Math.max(near, SHOP_MINE.pool)).sort((a, b) => hash(seed + a.id) - hash(seed + b.id));
  const from = shopEpoch(p) * SHOP_MINE.pieces, out: typeof pool = [];
  for (let k = 0; k < pool.length && out.length < SHOP_MINE.pieces; k++) { const x = pool[(from + k) % pool.length]; if (!out.some((y) => y.d.slot === x.d.slot)) out.push(x); }
  return out.map((x) => [x.v, x.id]);
}

/** Tanda nueva: guarda lo que tenías abierto al empezarla (así subir de rango no baraja la tienda) y pone a cero lo comprado. */
export function newShopTurn(p: Profile): NonNullable<Profile['shop']> {
  return { epoch: shopEpoch(p), open: Object.fromEntries((Object.keys(VENDORS) as VendorId[]).map((v) => [v, openIds(p, v)])), sold: {}, mine: minePieces(p) };
}
/** Tras una bajada: si toca, cambia la tanda. */
export function refreshShop(p: Profile): Profile {
  return p.shop?.epoch === shopEpoch(p) ? p : { ...p, shop: newShopTurn(p) };
}

function rotate(p: Profile, v: VendorId, open: string[]): string[] {
  const e = shopEpoch(p), size = sizeFor(open.length);
  const fam = new Map<string, string[]>();
  for (const id of open) { const f = family(id); fam.set(f, [...(fam.get(f) ?? []), id]); }
  const groups = [...fam.values()].sort((a, b) => b.length - a.length);
  // Una familia de un solo objeto saldría siempre: se junta con la más pequeña, para que rote también
  while (groups.length > 1 && groups[groups.length - 1].length < 2) { const one = groups.pop()!; groups[groups.length - 1] = [...groups[groups.length - 1], ...one]; }
  const seats = groups.slice(0, size).map(() => 1);
  // Cada sitio, para la familia que más tarda en dar la vuelta
  for (let left = size - seats.length; left > 0; left--) {
    let best = 0;
    seats.forEach((n, i) => { if (groups[i].length / n > groups[best].length / seats[best]) best = i; });
    seats[best]++;
  }
  const seed = `${p.character?.name ?? ''}|${v}|`;
  return seats.flatMap((n, i) => {
    const g = [...groups[i]].sort((a, b) => hash(seed + a) - hash(seed + b));
    return Array.from({ length: Math.min(n, g.length) }, (_, k) => g[(e * n + k) % g.length]);
  });
}

/** Lo que vende ahora un mercader, en el orden de su mercancía. Lo que abres a media tanda (rango o historia) se añade en el momento. */
export function shopStock(p: Profile, v: VendorId): string[] {
  const open = openIds(p, v);
  const saved = p.shop?.epoch === shopEpoch(p) ? p.shop.open[v] : undefined;
  const base = saved ? saved.filter((id) => open.includes(id)) : open;
  const mine: [string, string][] = saved ? p.shop!.mine ?? [] : minePieces(p);
  const now = new Set([...rotate(p, v, base), ...mine.filter(([w]) => w === v).map(([, id]) => id), ...open.filter((id) => !base.includes(id))]);
  return open.filter((id) => now.has(id));
}

export function unitsPerTurn(itemId: string): number {
  if (isIngredient(itemId)) return SHOP_UNITS.ingredient;
  const d = getItem(itemId);
  return !d.slot && (d.category === 'potion' || d.category === 'material') ? SHOP_UNITS.supply : SHOP_UNITS.piece;
}
const key = (v: VendorId, itemId: string) => `${v}:${itemId}`;
/** Unidades que le quedan en esta tanda. */
export function unitsLeft(p: Profile, v: VendorId, itemId: string): number {
  const sold = p.shop?.epoch === shopEpoch(p) ? p.shop.sold[key(v, itemId)] ?? 0 : 0;
  return Math.max(0, unitsPerTurn(itemId) - sold);
}
/** Apunta una unidad vendida. */
export function markSold(p: Profile, v: VendorId, itemId: string): Profile {
  const s = refreshShop(p).shop!;
  return { ...p, shop: { ...s, sold: { ...s.sold, [key(v, itemId)]: (s.sold[key(v, itemId)] ?? 0) + 1 } } };
}

/** Al cargar: descarta datos raros; sin tanda guardada, se abre una. */
export function sanitizeShop(p: Profile): Profile {
  const s = p.shop as Profile['shop'] | null;
  const ok = !!s && typeof s === 'object' && typeof s.epoch === 'number' && !!s.open && typeof s.open === 'object' && Object.values(s.open).every(Array.isArray) && !!s.sold && typeof s.sold === 'object' && Object.values(s.sold).every((n) => typeof n === 'number' && n >= 0);
  if (!ok) return refreshShop({ ...p, shop: undefined });
  // Tandas guardadas antes del 25/12 (o con datos raros): se les añaden las piezas reservadas
  const m = s!.mine, good = Array.isArray(m) && m.every((x) => Array.isArray(x) && x.length === 2 && x.every((y) => typeof y === 'string'));
  return refreshShop(good ? p : { ...p, shop: { ...s!, mine: minePieces(p) } });
}
