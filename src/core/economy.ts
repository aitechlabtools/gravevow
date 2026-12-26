import { isDone } from './quests';
import { RARITY_RULES } from './data/rarity';
import type { ItemStack } from './types';
import type { Profile } from './types';
import { getItem } from './data/items';
import { SELL_RATIO } from './data/merchant';
import './vendors'; // añade los planos raros a las tiendas
import { VENDORS, type VendorId } from './data/vendors';
import { REP_RANKS, rankOf } from '../config/reputation';
import { addToGrid, anchorIndex, cloneGrid, isCover, LAYOUTS, removeAt } from './inventory';
import { BAG_SIZES, COIN_ID, COLLECTOR_PRICE_MULT, CONTAINER_CAPACITY, GOLD_SCALE } from '../config/gold';
import { earnGold, NOT_ENOUGH, placeNewBag, spendGold } from './wallet';
import { makeUid } from './rng';
import { markSold, SHOP_REFRESH_RUNS, shopStock, unitsLeft } from './shopRotation';
import { buyerOf, SPECIALIST_BONUS, whoBuys, wrongBuyerText } from './sellRoutes';

/** `bag`: dónde ha quedado un saquito o saco recién comprado y cuántas monedas lleva dentro. */
export type EconomyResult = { ok: true; profile: Profile; bag?: { where: 'stash' | 'backpack'; gold: number } } | { ok: false; error: string };

/** Precio de compra: el valor del objeto, con el descuento del rango de reputación con ese vendedor. */
export function buyPrice(itemId: string, rep = 0): number {
  return Math.max(1, Math.round(getItem(itemId).value * GOLD_SCALE * (1 - REP_RANKS[rankOf(rep)].discount)));
}

/** Precio de venta. Un ejemplar de rareza superior a la de su ficha vale más (y uno con atributos, un poco más). */
export function sellPrice(itemId: string, stack?: Pick<ItemStack, 'rarity' | 'affixes'>): number {
  const def = getItem(itemId);
  const k = stack?.rarity ? RARITY_RULES[stack.rarity].statMult / RARITY_RULES[def.rarity].statMult : 1;
  const extra = 1 + 0.1 * (stack?.affixes?.length ?? 0);
  return Math.max(1, Math.floor(def.value * GOLD_SCALE * SELL_RATIO * k * k * extra));
}

export function buy(p: Profile, itemId: string, vendorId: VendorId = 'nira'): EconomyResult {
  const entry = VENDORS[vendorId].stock.find((s) => s.itemId === itemId);
  if (!entry) return { ok: false, error: 'Este vendedor no vende eso.' };
  const rep = p.reputation?.[vendorId] ?? 0;
  if (entry.story && !isDone(p, `s_${vendorId}_10`)) return { ok: false, error: `Termina la historia de ${VENDORS[vendorId].name} para comprarlo.` };
  if (rankOf(rep) < entry.rank) return { ok: false, error: `Necesitas el rango «${REP_RANKS[entry.rank].name}» con ${VENDORS[vendorId].name}.` };
  if (!shopStock(p, vendorId).includes(itemId)) return { ok: false, error: `Ahora no lo tiene. La tienda cambia cada ${SHOP_REFRESH_RUNS} bajadas.` };
  if (unitsLeft(p, vendorId, itemId) < 1) return { ok: false, error: 'Agotado hasta que cambie la tienda.' };
  const price = buyPrice(itemId, rep);
  if (p.gold < price) return { ok: false, error: NOT_ENOUGH };
  // Mochilas: si es más grande que la tuya, te la pones al momento y la vieja pasa a tu mochila (para venderla o dársela a otro)
  if (BAG_SIZES[itemId] && BAG_SIZES[itemId] > (BAG_SIZES[p.bag?.itemId] ?? 24)) {
    const paidBag = spendGold(p, price);
    if (!paidBag.ok) return paidBag;
    const q = paidBag.profile;
    const size = BAG_SIZES[itemId];
    let backpack = [...q.backpack, ...Array(Math.max(0, size - q.backpack.length)).fill(null)];
    const old = q.bag;
    const r0 = addToGrid(backpack, old, LAYOUTS.backpack);
    if (r0.leftover) return { ok: false, error: 'Tu mochila está llena.' };
    backpack = r0.grid;
    return { ok: true, profile: markSold({ ...q, backpack, bag: { uid: makeUid(), itemId, qty: 1 } }, vendorId, itemId) };
  }
  // Saquitos y sacos: llegan ya con las monedas sueltas dentro
  if (CONTAINER_CAPACITY[itemId]) {
    const paidSack = spendGold(p, price);
    if (!paidSack.ok) return paidSack;
    const b = placeNewBag(paidSack.profile, itemId);
    if (!b) return { ok: false, error: 'Tu mochila está llena.' };
    return { ok: true, profile: markSold(b.profile, vendorId, itemId), bag: { where: b.where, gold: b.gold } };
  }
  const r = addToGrid(p.backpack, { uid: makeUid(), itemId, qty: 1 }, LAYOUTS.backpack);
  if (r.leftover) return { ok: false, error: 'Tu mochila está llena.' };
  const paid = spendGold({ ...p, backpack: r.grid }, price);
  return paid.ok ? { ok: true, profile: markSold(paid.profile, vendorId, itemId) } : paid;
}

/** ¿Lo compra este mercader? Cada uno, lo de su oficio; lo de un especialista sin estación, Nira (ver core/sellRoutes.ts). */
export function buysThis(vendor: VendorId, itemId: string, p: Pick<Profile, 'refuge'>): boolean {
  return whoBuys(p, itemId) === vendor;
}
/** Precio que paga ese mercader: el especialista, un 10 % más; Grizk, su ×1,25; Nira por cuenta de otro, el de siempre. */
export function vendorSellPrice(vendor: VendorId, itemId: string, stack?: Pick<ItemStack, 'rarity' | 'affixes'>): number {
  const base = sellPrice(itemId, stack);
  const price = vendor === 'grizk' ? Math.max(1, Math.round(base * COLLECTOR_PRICE_MULT))
    : buyerOf(itemId) === vendor ? Math.max(1, Math.round(base * SPECIALIST_BONUS)) : base;
  return belowBuy(price, itemId, stack);
}

/** Lo que se vende en alguna tienda (un objeto se compra al precio más bajo, con la mejor reputación). */
const ON_SALE = new Set(Object.values(VENDORS).flatMap((v) => v.stock.map((s) => s.itemId)));
/** 11/12 (B10): vender da siempre menos que comprar. Un objeto tal como se compra (sin rareza mejor ni atributos)
 *  se paga, como mucho, una moneda menos que su precio más barato; lo que cuesta 1 no se compra (0). */
function belowBuy(price: number, itemId: string, stack?: Pick<ItemStack, 'rarity' | 'affixes'>): number {
  if (!ON_SALE.has(itemId)) return price;
  if ((stack?.rarity && stack.rarity !== getItem(itemId).rarity) || stack?.affixes?.length) return price;
  return Math.min(price, buyPrice(itemId, Number.MAX_SAFE_INTEGER) - 1);
}

/** Vende una unidad (o toda la pila si all=true) desde la mochila o el almacén. */
/** `n`: cuántas unidades vender de una pila (sin `all`). */
export function sell(p: Profile, container: 'backpack' | 'stash', index: number, all = false, vendor: VendorId = 'nira', n = 1): EconomyResult {
  const grid = cloneGrid(p[container]);
  index = anchorIndex(grid, index); // una casilla tapada por un saco vende el saco
  const s = index >= 0 ? grid[index] : null;
  if (!s || isCover(s)) return { ok: false, error: 'No hay nada que vender.' };
  if (s.itemId === COIN_ID) return { ok: false, error: 'Las monedas ya son oro: no se venden.' };
  if ((s.gold ?? 0) > 0) return { ok: false, error: 'Vacía el saco antes de venderlo.' };
  if (getItem(s.itemId).recruit) return { ok: false, error: 'Es equipo de recluta: el Bastión te lo presta, no se vende.' };
  if (s.locked) return { ok: false, error: 'Está protegido: quítale el candado para venderlo.' };
  const qty = all ? s.qty : Math.max(1, Math.min(s.qty, Math.floor(n)));
  if (!buysThis(vendor, s.itemId, p)) return { ok: false, error: wrongBuyerText(VENDORS[vendor].name, p, s.itemId) };
  const unit = vendorSellPrice(vendor, s.itemId, s);
  if (unit <= 0) return { ok: false, error: 'No vale nada: cuesta una moneda nueva y nadie te la paga de vuelta.' };
  const gain = unit * qty;
  if (s.qty - qty <= 0) removeAt(grid, index);
  else grid[index] = { ...s, qty: s.qty - qty };
  // El oro de la venta entra en el almacén (primero en los sacos con hueco). Sin sitio, la venta no se hace.
  const after = { ...p, [container]: grid } as Profile;
  const got = earnGold(after, gain);
  return got.ok ? { ok: true, profile: got.profile } : got;
}

/** Ampliaciones del almacén ya compradas (según su tamaño actual). */
