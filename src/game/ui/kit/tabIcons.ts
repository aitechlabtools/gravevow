// Iconos de las pestañas de la barra superior (fase 1 del plan de interfaz, 19/11).
// Siluetas de un solo color en 12×12, en la misma línea que Apoyar y Discord (shared/community.tsx). Se dibujan con PixelIcon
// a escala entera (24 px = ×2). Provisionales hasta que haya arte definitivo; para cambiar uno, cambia sus filas («X» = píxel).
export const TAB_ICONS: Record<string, string[]> = {
  // Jugar: puerta en arco con escalones que bajan
  play: ['...XXXXXX...', '..XXXXXXXX..', '.XXX....XXX.', '.XX......XX.', 'XX........XX', 'XX........XX', 'XX......XXXX', 'XX......XXXX', 'XX....XXXXXX', 'XX....XXXXXX', 'XX..XXXXXXXX', 'XXXXXXXXXXXX'],
  // Habilidades: rombo doble (el de la habilidad de clase)
  character: ['.....XX.....', '....XXXX....', '...XX..XX...', '..XX....XX..', '.XX..XX..XX.', 'XX..XXXX..XX', 'XX..XXXX..XX', '.XX..XX..XX.', '..XX....XX..', '...XX..XX...', '....XXXX....', '.....XX.....'],
  // Oficios (13/12): martillo y pico cruzados
  crafts: ['XXXX....XXX.', 'XXXX...XX.XX', 'XXXXX.XX...X', '..XXXXX.....', '....XXX.....', '...XXXXX....', '..XX..XXX...', '.XX....XXX..', 'XX......XXX.', 'X........XXX', '..........XX', '...........X'],
  // Alijo: cofre
  stash: ['............', '..XXXXXXXX..', '.XX......XX.', 'XX........XX', 'XXXXXXXXXXXX', 'XXXXX..XXXXX', 'XXXXX..XXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XX........XX', '............'],
  // Estado: cruz de hierro con remaches (no la de la Cruz Roja: brazos que se ensanchan y centro hueco)
  estado: ['...XXXXXX...', '....XXXX....', '....XXXX....', 'X...XXXX...X', 'XXXXX..XXXXX', 'XXXX....XXXX', 'XXXX....XXXX', 'XXXXX..XXXXX', 'X...XXXX...X', '....XXXX....', '....XXXX....', '...XXXXXX...'],
  // Bastión: torre almenada
  merchants: ['XX.XX..XX.XX', 'XXXXXXXXXXXX', '.XXXXXXXXXX.', '.XXXX..XXXX.', '.XXX....XXX.', '.XXXX..XXXX.', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '.XXXX..XXXX.', '.XXX....XXX.', '.XXX....XXX.', 'XXXXXXXXXXXX'],
  // Misiones: nota clavada
  quests: ['.....XX.....', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '.XX......XX.', '.XXXXXXXXXX.', '.XX.....XXX.', '.XXXXXXXXXX.', '.XX......XX.', '.XXXXXXXXXX.', '.XX....XXXX.', '.XXXXXXXXXX.', '.XXXXXXXXXX.'],
  // Bestiario: calavera
  bestiary: ['...XXXXXX...', '..XXXXXXXX..', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '.XX..XX..XX.', '.XX..XX..XX.', '.XXXXXXXXXX.', '..XXX..XXX..', '...XXXXXX...', '...X.XX.X...', '...XXXXXX...', '............'],
  // Tienda (atuendos): túnica
  shop: ['...XX..XX...', '..XXXXXXXX..', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XX.XXXXXX.XX', '...XXXXXX...', '...XXXXXX...', '...XXXXXX...', '..XXXXXXXX..', '..XXXXXXXX..', '.XXXXXXXXXX.', '.XXXXXXXXXX.'],
};

/** Pestañas del interior de un mercader (fase 2, 19/11). Mismo estilo: 12×12, un color. */
export const VENDOR_TAB_ICONS: Record<string, string[]> = {
  // Seguro: escudo con una marca (24/11)
  insure: ['XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', '.XXXXXXXXXX.', '..XXXXXXXX..', '...XXXXXX...', '....XXXX....', '.....XX.....'],
  // Tienda: bolsa con cordón
  shop: ['....XXXX....', '.....XX.....', '....XXXX....', '...XX..XX...', '..XXXXXXXX..', '.XXXXXXXXXX.', 'XXXXX..XXXXX', 'XXXX.XX.XXXX', 'XXXXX..XXXXX', 'XXXXXXXXXXXX', '.XXXXXXXXXX.', '..XXXXXXXX..'],
  // Vender: monedas apiladas
  sell: ['....XXXXXX..', '...XXXXXXXX.', '....XXXXXX..', '...XXXXXXXX.', '............', '..XXXXXX....', '.XXXXXXXX...', '..XXXXXX....', '.XXXXXXXX...', '..XXXXXX....', '.XXXXXXXX...', '............'],
  // Misiones: nota clavada
  quests: TAB_ICONS.quests,
  // Contratos: pergamino enrollado
  contracts: ['.XXXXXXXXX..', 'XX.......XX.', '.XXXXXXXXXX.', '..X......X..', '..X.XXXX.X..', '..X......X..', '..X.XXXX.X..', '..X......X..', '..X.XXX..X..', '.XXXXXXXXXX.', 'XX.......XX.', '.XXXXXXXXX..'],
  // Reparar: martillo
  repair: ['.XXXXXXX....', 'XXXXXXXXX...', 'XXXXXXXXX...', '.XXXXXXX....', '....XX......', '.....XX.....', '......XX....', '.......XX...', '........XX..', '.........XX.', '..........XX', '...........X'],
  // Enfermería: cruz
  infirmary: ['....XXXX....', '....XXXX....', '....XXXX....', '....XXXX....', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', '....XXXX....', '....XXXX....', '....XXXX....', '....XXXX....'],
  // Desguace: engranaje
  scrap: ['.....XX.....', '..X.XXXX.X..', '.XXXXXXXXXX.', '..XXX..XXX..', '.XXX....XXX.', 'XXX......XXX', 'XXX......XXX', '.XXX....XXX.', '..XXX..XXX..', '.XXXXXXXXXX.', '..X.XXXX.X..', '.....XX.....'],
  // Estación: yunque
  station: ['............', 'XXXXXXXXXXX.', '.XXXXXXXXXXX', '..XXXXXXXXX.', '....XXXXX...', '.....XXX....', '.....XXX....', '....XXXXX...', '...XXXXXXX..', '..XXXXXXXXX.', '..XXXXXXXXX.', '............'],
};

/** Silueta del Bastión para la tarjeta «Volver al Bastión» (32×16, fase 2). */
export const BASTION_SKYLINE: string[] = [
  '..............X.X...............',
  '..............XXX...............',
  '...X.X.X......XXX......X.X.X....',
  '...XXXXX.....XXXXX.....XXXXX....',
  '...XX.XX.....XX.XX.....XX.XX....',
  '...XXXXX.....XXXXX.....XXXXX....',
  '...XXXXXX.X.XXXXXXX.X.XXXXXX....',
  'X.X.XXXXXXXXXXXXXXXXXXXXXXXX.X.X',
  'XXXXXXXXXXXXXX.X.XXXXXXXXXXXXXXX',
  'XXXX.XXXXXXXXX...XXXXXXXXX.XXXXX',
  'XXXXXXXXXXXXX.....XXXXXXXXXXXXXX',
  'XXXXXXXXXXXXX.....XXXXXXXXXXXXXX',
  'XXXXXXXXXXXXX.....XXXXXXXXXXXXXX',
  'XXXXXXXXXXXXX.....XXXXXXXXXXXXXX',
  'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
  'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
];

/** Ordenar (inventario): flecha hacia arriba y barras que crecen hacia abajo. */
export const SORT_ICON: string[] = ['.XX.........', 'XXXX........', 'XXXX....XXXX', '.XX.....XXXX', '.XX.........', '.XX...XXXXXX', '.XX...XXXXXX', '.XX.........', '.XX..XXXXXXX', '.XX..XXXXXXX', '.XX.........', '.XX.XXXXXXXX'];
/** Vaciar: flecha que baja a un cofre (pasa la mochila al almacén). */
export const EMPTY_ICON: string[] = ['.....XX.....', '.....XX.....', '.....XX.....', '...XXXXXX...', '....XXXX....', '.....XX.....', '............', 'XXXXXXXXXXXX', 'X..........X', 'X...XXXX...X', 'X..........X', 'XXXXXXXXXXXX'];
/** Mochila (selector Mochila / Almacén). */
export const BAG_ICON: string[] = ['....XXXX....', '...X....X...', '...X....X...', '.XXXXXXXXXX.', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XX........XX', 'XXXXXXXXXXXX', 'XXXX....XXXX', 'XXXX....XXXX', 'XXXXXXXXXXXX', '.XXXXXXXXXX.'];
/** Ataques (Habilidades): espada en diagonal. */
export const SWORD_ICON: string[] = ['..........XX', '.........XXX', '........XXX.', '.......XXX..', '......XXX...', '.X...XXX....', '.XX.XXX.....', '..XXXX......', '..XXX.......', '.XX.XX......', 'XX...X......', 'X...........'];
/** Limpiar: papelera. */
export const TRASH_ICON: string[] = ['....XXXX....', '.XXXXXXXXXX.', '............', '..XXXXXXXX..', '..X.X..X.X..', '..X.X..X.X..', '..X.X..X.X..', '..X.X..X.X..', '..X.X..X.X..', '..X.X..X.X..', '..XXXXXXXX..', '............'];
// 03/12: iconos de la barra de Vender (marcar todo, comunes, ordenar por precio, solo vendibles)
export const MARK_ALL_ICON: string[] = ['............', 'XXXXX.XXXXX.', 'X...X.X...X.', 'X.X.X.X.X.X.', 'XX..X.XX..X.', 'XXXXX.XXXXX.', '............', 'XXXXX.XXXXX.', 'X...X.X...X.', 'X.X.X.X.X.X.', 'XX..X.XX..X.', 'XXXXX.XXXXX.'];

/** 11/12: mapa plegado (abrir el mapa de zonas). 12×12. */
export const MAP_ICON = [
  '............',
  '.XX...XX....',
  'X.XXXX.XXX..',
  'X.X..X.X.XX.',
  'X.X..X.X..X.',
  'X.X..X.X..X.',
  'X.X..X.X..X.',
  'X.X..X.X..X.',
  'X.XX.X.XX.X.',
  'XX..XXX..XX.',
  '.X....X...X.',
  '............',
];
