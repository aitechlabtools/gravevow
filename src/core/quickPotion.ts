// Poción rápida (24/12): la que beben Q y el botón de poción. Se elige arrastrándola a su hueco; si no hay elegida
// (o se ha acabado), se bebe la más floja que quede. Los datos salen de la ficha de cada objeto: no hay lista fija.
import type { Grid, ResourceKind } from './types';
import { ITEMS, getItem } from './data/items';
import { countItem } from './inventory';

/** Pociones de vida, de la más floja a la más fuerte. */
export const HEAL_POTIONS: string[] = Object.values(ITEMS).filter((i) => i.use?.kind === 'heal').sort((a, b) => amountOf(a.id) - amountOf(b.id)).map((i) => i.id);
/** Pociones de recurso (ímpetu o maná), de la más floja a la más fuerte. */
export const resourcePotions = (res: ResourceKind): string[] => Object.values(ITEMS).filter((i) => i.use?.kind === 'mana' && i.resource === res).sort((a, b) => amountOf(a.id) - amountOf(b.id)).map((i) => i.id);

function amountOf(id: string): number { const u = getItem(id).use; return u?.kind === 'heal' || u?.kind === 'mana' ? u.amount : 0; }
export const isHealPotion = (id: string): boolean => HEAL_POTIONS.includes(id);

export interface QuickPotion {
  /** La que se bebería ahora; null si no queda ninguna. */
  itemId: string | null;
  /** Cuántas quedan de esa. */
  qty: number;
  /** La que eligió el jugador (aunque ahora no lleve); null = automático. */
  chosen: string | null;
  /** ¿Se bebe la más floja, por no haber elegida o por haberse acabado? */
  auto: boolean;
}

export function quickPotion(backpack: Grid, chosen: string | null | undefined): QuickPotion {
  const c = chosen && isHealPotion(chosen) ? chosen : null;
  const own = c ? countItem(backpack, c) : 0;
  if (own) return { itemId: c, qty: own, chosen: c, auto: false };
  const id = HEAL_POTIONS.find((x) => countItem(backpack, x) > 0) ?? null;
  return { itemId: id, qty: id ? countItem(backpack, id) : 0, chosen: c, auto: true };
}

/** Nombre corto para la mochila de combate: el dibujo y el color ya dicen que es una poción. */
export const POTION_SHORT: Record<string, string> = {
  health_potion: 'Vida', greater_health_potion: 'Vida mayor', lily_elixir: 'Lirio', ash_potion: 'Flor de ceniza',
  mana_potion: 'Maná', greater_mana_potion: 'Maná mayor', lily_mana_elixir: 'Lirio arcano', ash_mana_elixir: 'Ceniza arcana',
  focus_tonic: 'Ímpetu', greater_focus_tonic: 'Ímpetu mayor', sulfur_tonic: 'Azufre', ash_tonic: 'Ceniza',
};
