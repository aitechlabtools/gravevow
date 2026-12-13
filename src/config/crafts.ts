// ════════════════════════════════════════════════════════════════════
// Oficios (13/12, fase 2 del diseño en docs/diseno-profesiones.md). Todo editable.
//  · Nueve oficios, niveles 1–50, cinco rangos con los colores de rareza.
//  · Suben solo practicando (recoger y fabricar). El rango cambia solo en 11, 21, 31 y 41.
// ════════════════════════════════════════════════════════════════════
import type { Rarity } from '../core/types';

export type CraftId = 'mining' | 'gather' | 'skin' | 'weapons' | 'armor' | 'tanning' | 'enchant' | 'herb' | 'cook';

export interface CraftDef {
  /** En qué consiste, en dos frases (tarjeta de Oficios). */
  desc: string;
  id: CraftId;
  name: string;
  group: 'gather' | 'make';
  /** Dónde se practica (recuadro de la pestaña Oficios). */
  where: string;
  /** Icono 12×12 de un color (provisional). */
  icon: string[];
}

/** 13/12: imagen de la ficha: estación y artesano (fabricación) o herramienta (recolección). */
export const CRAFT_LOOK: Record<CraftId, { station?: 'forge' | 'armory' | 'tannery' | 'alchemy' | 'kitchen'; vendor?: string; tool?: string }> = {
  mining: { tool: 'miner_pick' }, gather: { tool: 'sickle_rusty' }, skin: { tool: 'skinning_knife' },
  weapons: { station: 'forge', vendor: 'brand' }, armor: { station: 'armory', vendor: 'valerius' }, tanning: { station: 'tannery', vendor: 'nira' },
  enchant: { station: 'alchemy', vendor: 'eldrin' }, herb: { station: 'alchemy', vendor: 'eldrin' }, cook: { station: 'kitchen', vendor: 'garth' },
};

export const CRAFT_ORDER: CraftId[] = ['mining', 'gather', 'skin', 'weapons', 'armor', 'tanning', 'enchant', 'herb', 'cook'];

export const CRAFTS: Record<CraftId, CraftDef> = {
  mining: { id: 'mining', desc: 'Pica vetas y geodas en las paredes de la mazmorra. Da menas para las forjas y gemas para el Encantamiento.', name: 'Minería', group: 'gather', where: 'En la mazmorra, con pico',
    icon: ['...XXXXXX...', '.XXXXXXXXXX.', 'XXX..XX..XXX', 'XX...XX...XX', 'X....XX....X', '.....XX.....', '.....XX.....', '.....XX.....', '.....XX.....', '.....XX.....', '.....XX.....', '.....XX.....'] },
  gather: { id: 'gather', desc: 'Corta plantas, setas y panales con la hoz. Da lo que usan la Herboristería y la Cocina.', name: 'Recolección', group: 'gather', where: 'En la mazmorra, con hoz',
    icon: ['...XXXXX....', '.XXX...XXX..', 'XX.......XX.', 'X.........X.', '..........XX', '.........XX.', '........XX..', '.......XX...', '......XXX...', '.....XXX....', '....XXX.....', '....XX......'] },
  skin: { id: 'skin', desc: 'Desuella las bestias que matas con el cuchillo. Da pieles para la Curtiduría y carne para la Cocina.', name: 'Desuello', group: 'gather', where: 'En la mazmorra, con cuchillo de desollar',
    icon: ['..........XX', '.........XXX', '........XXX.', '.......XXX..', '......XXX...', '.....XXX....', '....XXX.....', '...XX.......', '..XXX.......', '.XXX........', 'XXX.........', 'XX..........'] },
  weapons: { id: 'weapons', desc: 'Funde lingotes y forja armas, piezas y herramientas. Lo entrena Maese Brand en su Forja.', name: 'Forja de armas', group: 'make', where: 'Forja de Brand (y Banco de Orik para las piezas)',
    icon: ['.........XXX', '........XXXX', '.......XXXX.', '......XXXX..', '.....XXXX...', '....XXXX....', '.X.XXXX.....', '.XXXXX......', '..XXX.......', '.XXXXX......', 'XXX.XX......', 'XX..........'] },
  armor: { id: 'armor', desc: 'Forja yelmos, corazas, guanteletes y escudos de metal. Lo entrena Valerius.', name: 'Forja de armaduras', group: 'make', where: 'Forja de armaduras de Valerius',
    icon: ['.XX......XX.', 'XXXX....XXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', '.XXXX..XXXX.', '..XXXXXXXX..', '..XXXXXXXX..', '..XXX..XXX..', '..XXXXXXXX..', '..XXXXXXXX..', '...XXXXXX...', '............'] },
  tanning: { id: 'tanning', desc: 'Curte pieles y teje telas para la ropa, las botas y las mochilas. Lo entrena Nira.', name: 'Curtiduría', group: 'make', where: 'Curtiduría de Nira',
    icon: ['X..........X', '.XXXXXXXXXX.', '.XXXXXXXXXX.', 'XXXXXXXXXXXX', '.XXXXXXXXXX.', '..XXXXXXXX..', '..XXXXXXXX..', '.XXXXXXXXXX.', 'XXXXXXXXXXXX', '.XXXXXXXXXX.', '.XXXXXXXXXX.', 'X..........X'] },
  enchant: { id: 'enchant', desc: 'Talla gemas, hace runas y crea anillos, báculos y reliquias. Con más nivel, tus runas salen más fuertes.', name: 'Encantamiento', group: 'make', where: 'Laboratorio de Eldrin',
    icon: ['....XXXX....', '...X.XX.X...', '....XXXX....', '.....XX.....', '...XXXXXX...', '..XX....XX..', '.XX......XX.', '.X........X.', '.X........X.', '.XX......XX.', '..XX....XX..', '...XXXXXX...'] },
  herb: { id: 'herb', desc: 'Prepara pociones, vendas y remedios con plantas. Se hace en el Laboratorio de Eldrin.', name: 'Herboristería', group: 'make', where: 'Rincón de cura de Vesper',
    icon: ['....XXXX....', '.....XX.....', '.....XX.....', '....XXXX....', '...XX..XX...', '..XX....XX..', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '..XXXXXXXX..', '...XXXXXX...'] },
  cook: { id: 'cook', desc: 'Cocina platos y bebidas que sacian y dan beneficios en la mazmorra. Lo entrena Garth.', name: 'Cocina', group: 'make', where: 'Cocina de Garth',
    icon: ['..X..X..X...', '...X..X..X..', '..X..X..X...', '............', 'XXXXXXXXXXXX', 'X.XXXXXXXX.X', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '..XXXXXXXX..', '..X......X..', '............'] },
};

export const CRAFT_CFG = {
  maxLevel: 50,
  /** Experiencia para pasar de n a n+1: round(base + mult × n^exp). */
  curve: { base: 30, mult: 1.2, exp: 1.84 },
  ranks: [
    { name: 'Aprendiz', from: 1, rarity: 'common' as Rarity },
    { name: 'Oficial', from: 11, rarity: 'uncommon' as Rarity },
    { name: 'Experto', from: 21, rarity: 'rare' as Rarity },
    { name: 'Maestro', from: 31, rarity: 'epic' as Rarity },
    { name: 'Gran maestro', from: 41, rarity: 'legendary' as Rarity },
  ],
  /** Recoger: base + porNivel × nivel del recurso. */
  gatherXp: { base: 35, perLevel: 4 },
  /** Fabricar (por unidad): base + porNivel × nivel de la receta; ×equip si es equipable. */
  makeXp: { base: 10, perLevel: 2, equip: 1.5 },
  /** Primera vez que recoges un recurso o fabricas una receta. */
  firstMult: 2,
  /** Dificultad: diferencia (tu nivel − nivel del recurso) hasta la que vale cada color, y su experiencia. */
  colors: [
    { id: 'orange', upTo: 2, mult: 1 },
    { id: 'yellow', upTo: 7, mult: 0.75 },
    { id: 'green', upTo: 12, mult: 0.35 },
    { id: 'grey', upTo: Infinity, mult: 0 },
  ],
  /** Nivel de oficio de cada veta (docs/diseno-profesiones.md, 4.1). */
  veinLevel: { copper: 1, iron: 6, quartz: 12, silver: 18, amethyst: 24, obsidian: 31, sulfur: 34, blood: 44 } as Record<string, number>,
  /** Nivel de las recetas sin nivel de objeto, según el nivel de estación que piden. */
  recipeLevelByStation: [1, 1, 12, 24],
  /** Recetas que no son de ningún oficio (se fabrican como hoy, sin experiencia). */
  // 13/12 (fase 4): las bombas, la brea, la pólvora y la antorcha ya no se fabrican (las vende Orik); quedan el farol y el escudo de madera, que se deciden en el balance
  noCraft: [] as string[],
};

export const RANK_COLOR: Record<Rarity, string> = { common: '#9a9a9a', uncommon: '#5fbf4a', rare: '#4a8fe0', epic: '#a35ae0', legendary: '#e8b33a' };
export const DIFF_COLOR: Record<string, string> = { orange: '#ff9a3c', yellow: '#e8d24a', green: '#5fbf4a', grey: '#8c8693' };
