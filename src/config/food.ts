// COMIDA Y BEBIDA (Bloque 1, fase 7). Todo alimento es positivo: ninguno resta ni da náusea.
// Lo cocinado rinde más que lo crudo. La cocina del bloque 2 leerá estos mismos valores.
// `sat`, `hyd` y `rest`: puntos que recupera de cada barra (0–100). `dish`: plato del Refugio (solo en el Bastión).

/** Beneficio temporal de la comida y la bebida elaboradas (verde en adelante). Se suma a los atributos mientras dura. */
export interface BuffFx {
  maxHp?: number; atk?: number; def?: number; spd?: number;
  /** +1 de Ímpetu o Maná cada N rondas de combate. */
  mpEvery?: number;
  /** Parte del daño del sangrado que se evita (0–1). */
  bleedCut?: number;
  /** +1 de vida cada `every` pulsos, hasta `cap` en total. */
  regen?: { every: number; cap: number };
  /** Segundo aliento: la primera vez en cada combate que bajas de `below` (fracción de la vida), recuperas `heal`. */
  secondWind?: { below: number; heal: number };
  /** Temple: el primer golpe anunciado de cada combate te hace este multiplicador de daño. */
  temper?: number;
}

export interface FoodDef { sat?: number; hyd?: number; rest?: number; dish?: boolean; drink?: boolean; buff?: BuffFx }

/** Duración del beneficio según la rareza del alimento, en pulsos (6 s explorando o una ronda de combate). */
export const BUFF_PULSES: Record<string, number> = { uncommon: 40, rare: 80, epic: 120, legendary: 120 };
/** Último tramo del beneficio en el que el círculo avisa (fracción). */
export const BUFF_WARN = 0.2;

export const FOOD: Record<string, FoodDef> = {
  // Crudo o de viaje (Garth)
  stale_bread: { sat: 20 },
  wrinkled_apple: { sat: 10, hyd: 10 },
  ration: { sat: 30 },
  jerky: { sat: 35 },
  aged_cheese: { sat: 25, rest: 3 },
  // Bebidas
  water: { hyd: 30, drink: true },
  watered_wine: { hyd: 20, rest: 5, drink: true },
  bitter_tea: { hyd: 25, rest: 3, drink: true },
  // Cocinado en el Refugio: rinde más
  hearty_stew: { sat: 40, hyd: 10, dish: true },
  spiced_broth: { sat: 10, hyd: 30, dish: true, drink: true },
  // Elaborado en la Cocina de Garth (12/12): además de saciar o hidratar, da un beneficio temporal en la mazmorra
  honey_bread: { sat: 25, buff: { mpEvery: 2 } },
  roast_strips: { sat: 30, buff: { maxHp: 6 } },
  herb_infusion: { hyd: 25, drink: true, buff: { bleedCut: 0.25 } },
  trail_stew: { sat: 35, buff: { maxHp: 12 } },
  smoked_fish: { sat: 25, buff: { spd: 1 } },
  bone_broth: { hyd: 25, sat: 10, drink: true, buff: { bleedCut: 0.25, regen: { every: 4, cap: 15 } } },
  spiced_wine: { hyd: 20, drink: true, buff: { atk: 2 } },
  hunter_pie: { sat: 40, buff: { maxHp: 18, def: 2 } },
  ember_liquor: { hyd: 15, drink: true, buff: { atk: 3, spd: 1 } },
  garth_feast: { sat: 50, buff: { secondWind: { below: 0.25, heal: 20 } } },
  bastion_mead: { hyd: 30, drink: true, buff: { temper: 0.5 } },
  // 13/12 (oficios, fase 5): platos de Maestro y Gran maestro con carne de Desuello y plantas de Recolección
  wolf_skewers: { sat: 35, buff: { atk: 2, maxHp: 8 } },
  moss_infusion: { hyd: 30, drink: true, buff: { def: 2, bleedCut: 0.25 } },
  fresh_meat_stew: { sat: 45, buff: { maxHp: 20, def: 2 } },
  lily_tea: { hyd: 30, drink: true, buff: { regen: { every: 3, cap: 25 } } },
  hound_roast: { sat: 45, buff: { atk: 3, def: 2 } },
  sulfur_root_broth: { hyd: 30, sat: 10, drink: true, buff: { bleedCut: 0.5, mpEvery: 2 } },
  ash_flower_bread: { sat: 40, buff: { spd: 2, mpEvery: 2 } },
  roast_heart: { sat: 60, buff: { maxHp: 20, secondWind: { below: 0.3, heal: 30 } } },
};

/** Uso del objeto a partir de los datos de comida. */
export function foodUse(id: string) {
  const f = FOOD[id];
  return { kind: 'need' as const, sat: f.sat, hyd: f.hyd, rest: f.rest, ...(f.dish ? { dish: true } : {}) };
}
