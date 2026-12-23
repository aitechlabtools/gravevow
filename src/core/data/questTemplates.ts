// 20/12 (misiones, fase 1): plantillas de encargos. Cada mercader enseña 3 encargos generados con ellas,
// acordes a tu zona (Mazmorra, Cripta, Infierno). Se renuevan cada QUEST_REFRESH_RUNS bajadas y al cobrar uno.
import type { VendorId } from './vendors';
import type { QuestDef } from './quests';

export type Tier = 0 | 1 | 2; // 0 Mazmorra (nivel 1+), 1 Cripta (30+), 2 Infierno (60+)
export const TIER_LEVEL = [1, 30, 60] as const;

export interface QuestTemplate {
  key: string;
  vendor: VendorId;
  type: QuestDef['type'];
  /** Objetivo por zona ('*' = cualquiera). */
  target: [string, string, string];
  /** Cantidades posibles por zona (se elige una). */
  counts: [number[], number[], number[]];
  name: string;
  /** {n} = cantidad, {t} = nombre del objetivo. */
  text: string;
  /** Nombre del objetivo por zona, para el texto. */
  label: [string, string, string];
}

/** Recompensa base por zona (con la cantidad más baja); sube hasta ×1,6 con las más altas. */
export const TIER_REWARD = [
  { gold: 5, xp: 50, rep: 40 },
  { gold: 20, xp: 600, rep: 120 },
  { gold: 50, xp: 2000, rep: 180 },
];
export const QUEST_REFRESH_RUNS = 3;
export const BOARD_SIZE = 3;
/** 20/12 (equilibrio): cambiar un encargo cuesta según su zona (Mazmorra, Cripta, Infierno): ~el 20 % de lo que paga. */
export const REROLL_GOLD = [5, 15, 40] as const;
export const rerollCost = (id: string) => REROLL_GOLD[Number(id.split(':')[3]) as Tier] ?? REROLL_GOLD[0];

const T = (key: string, vendor: VendorId, type: QuestDef['type'], name: string, text: string, target: [string, string, string], label: [string, string, string], counts: [number[], number[], number[]]): QuestTemplate => ({ key, vendor, type, name, text, target, label, counts });

export const QUEST_TEMPLATES: QuestTemplate[] = [
  // Nira · mercado y curtiduría
  T('nira_skin', 'nira', 'skin', 'Pieles para el puesto', 'Desuella {n} criaturas.', ['*', '*', '*'], ['', '', ''], [[2, 3, 4], [3, 4, 5], [3, 4, 5]]),
  T('nira_value', 'nira', 'extract_value', 'Buen género', 'Extrae botín por valor de {n} monedas en una expedición.', ['', '', ''], ['', '', ''], [[30, 50], [150, 220], [400, 600]]),
  T('nira_chest', 'nira', 'open_chest', 'Cerraduras para vender', 'Abre {n} cofres de hierro.', ['rich', 'rich', 'rich'], ['', '', ''], [[1, 2], [2, 3], [2, 3]]),
  T('nira_coins', 'nira', 'deliver', 'Numismático', 'Entrega {n} monedas antiguas.', ['old_coin', 'old_coin', 'old_coin'], ['', '', ''], [[5, 10], [10, 15], [15, 20]]),
  // Maese Brand · forja
  T('brand_ore', 'brand', 'mine', 'Mena para la fragua', 'Pica {n} vetas de {t}.', ['iron', 'silver', 'obsidian'], ['hierro', 'plata', 'obsidiana'], [[2, 3], [2, 3], [2, 3]]),
  T('brand_mine', 'brand', 'mine', 'Manos a la roca', 'Pica {n} vetas de mineral.', ['*', '*', '*'], ['', '', ''], [[3, 4, 5], [4, 5], [4, 5]]),
  T('brand_forge', 'brand', 'craft', 'Trabajo de yunque', 'Fabrica {n} piezas en la Forja.', ['forge', 'forge', 'forge'], ['', '', ''], [[2, 3], [2, 3], [2, 3]]),
  T('brand_bone', 'brand', 'deliver', 'Polvo para el temple', 'Entrega {n} de polvo de hueso.', ['bone_dust', 'bone_dust', 'bone_dust'], ['', '', ''], [[6, 10], [10, 15], [15, 20]]),
  // Valerius · armería
  T('val_armory', 'valerius', 'craft', 'Encargo de la armería', 'Fabrica {n} piezas en la Armería.', ['armory', 'armory', 'armory'], ['', '', ''], [[1, 2], [2, 3], [2, 3]]),
  T('val_kill', 'valerius', 'kill', 'Probar el acero', 'Derrota a {n} {t}.', ['skeleton', 'tomb_knight', 'chain_warden'], ['esqueletos guerreros', 'caballeros del sepulcro', 'carceleros de cadenas'], [[3, 5], [1, 2], [1, 2]]),
  T('val_extract', 'valerius', 'extract', 'Volver de una pieza', 'Extrae con vida {n} veces.', ['', '', ''], ['', '', ''], [[1, 2], [2], [2]]),
  // Grizk · lonja y joyas
  T('grizk_gems', 'grizk', 'deliver', 'Brillo rojo', 'Entrega {n} gemas de sangre.', ['blood_gem', 'blood_gem', 'blood_gem'], ['', '', ''], [[1, 2], [2, 3], [3, 4]]),
  T('grizk_value', 'grizk', 'extract_value', 'Comisión del corredor', 'Extrae botín por valor de {n} monedas en una expedición.', ['', '', ''], ['', '', ''], [[50, 80], [200, 300], [500, 800]]),
  T('grizk_chest', 'grizk', 'open_chest', 'Cajas cerradas', 'Abre {n} cofres de hierro.', ['rich', 'rich', 'rich'], ['', '', ''], [[2, 3], [3, 4], [3, 4]]),
  // Hermana Vesper · enfermería
  T('ves_herb', 'vesper', 'gather', 'Hierbas para la enfermería', 'Recoge {n} plantas de {t}.', ['bitter', 'lily', 'root'], ['hierba amarga', 'lirio de tumba', 'raíz de azufre'], [[2, 3], [2, 3], [2, 3]]),
  T('ves_undead', 'vesper', 'kill', 'Descanso para los muertos', 'Derrota a {n} {t}.', ['skeleton', 'wraith', 'abyss_hound'], ['esqueletos guerreros', 'espectros lamentadores', 'canes del abismo'], [[3, 5], [4, 6], [4, 6]]),
  T('ves_ecto', 'vesper', 'deliver', 'Relicario vacío', 'Entrega {n} de ectoplasma.', ['bone_dust', 'ectoplasm', 'ectoplasm'], ['', '', ''], [[8], [4, 6], [8, 10]]),
  // Garth · cocina
  T('garth_skin', 'garth', 'skin', 'Carne para el caldero', 'Desuella {n} {t}.', ['starving_wolf', 'crypt_leech', 'ember_imp'], ['lobos famélicos', 'sanguijuelas de cripta', 'diablillos de brasa'], [[2, 3], [2, 3], [1, 2]]),
  T('garth_rats', 'garth', 'kill', 'Alimañas', 'Derrota a {n} {t}.', ['ossuary_rat', 'ghoul', 'abyss_hound'], ['ratas de osario', 'necrófagos', 'canes del abismo'], [[4, 6], [4, 6], [4, 6]]),
  T('garth_cook', 'garth', 'craft', 'Ayudante de cocina', 'Cocina {n} platos.', ['kitchen', 'kitchen', 'kitchen'], ['', '', ''], [[2, 3], [3, 4], [3, 4]]),
  T('garth_mush', 'garth', 'gather', 'Setas para el guiso', 'Recoge {n} plantas de {t}.', ['mushroom', 'moss', 'ash'], ['setas de galería', 'musgo de osario', 'flor de ceniza'], [[2, 3], [2, 3], [2, 3]]),
  // Orik · taller y desguace
  T('orik_bench', 'orik', 'craft', 'Piezas para el taller', 'Fabrica {n} piezas en el Banco de trabajo.', ['bench', 'bench', 'bench'], ['', '', ''], [[2, 3], [2, 3], [2, 3]]),
  T('orik_chest', 'orik', 'open_chest', 'Bisagras viejas', 'Abre {n} cofres de hierro.', ['rich', 'rich', 'rich'], ['', '', ''], [[1, 2], [2, 3], [2, 3]]),
  T('orik_copper', 'orik', 'mine', 'Cobre para remaches', 'Pica {n} vetas de {t}.', ['copper', 'iron', 'sulfur'], ['cobre', 'hierro', 'azufre'], [[2, 3], [2, 3], [3, 4]]),
  // Eldrin · laboratorio
  T('eld_alch', 'eldrin', 'craft', 'Matraces llenos', 'Prepara {n} mezclas en el Laboratorio.', ['alchemy', 'alchemy', 'alchemy'], ['', '', ''], [[2, 3], [2, 3], [2, 3]]),
  T('eld_gem', 'eldrin', 'mine', 'Cristales para runas', 'Pica {n} geodas de {t}.', ['quartz', 'amethyst', 'amethyst'], ['cuarzo', 'amatista', 'amatista'], [[1, 2], [1, 2], [2, 3]]),
  T('eld_herb', 'eldrin', 'gather', 'Muestras', 'Recoge {n} plantas.', ['*', '*', '*'], ['', '', ''], [[3, 4], [3, 5], [4, 5]]),
  // 20/12 (fase 2): explorar y retos. Se comprueban al salir con vida; si mueres no cuentan.
  T('nira_explore', 'nira', 'explore', 'Rutas nuevas', 'Sal con vida desde {t}.', ['calabozos', 'catacumbas', 'puertas'], ['Las mazmorras del Bastión', 'Las Catacumbas Ahogadas', 'Las Puertas del Abismo'], [[1], [1], [1]]),
  T('grizk_explore', 'grizk', 'explore', 'Mapas para vender', 'Sal con vida desde {t}.', ['castillo', 'panteon', 'rios'], ['El Bastión en ruinas', 'El Panteón de los Nobles', 'Los Ríos de Fuego'], [[1], [1], [1]]),
  T('ves_nopot', 'vesper', 'challenge', 'Penitencia', 'Sal con vida {n} veces sin beber pociones.', ['no_potion', 'no_potion', 'no_potion'], ['', '', ''], [[1, 2], [1, 2], [1, 2]]),
  T('val_heavy', 'valerius', 'challenge', 'Prueba de acero', 'Sal con vida {n} veces con armadura pesada puesta.', ['heavy', 'heavy', 'heavy'], ['', '', ''], [[1, 2], [1, 2], [1, 2]]),
  T('brand_crafted', 'brand', 'challenge', 'Filo de la casa', 'Sal con vida {n} veces con un arma forjada por ti en la mano.', ['crafted_weapon', 'crafted_weapon', 'crafted_weapon'], ['', '', ''], [[1, 2], [1, 2], [1, 2]]),
  // Recuperar: el objeto sale en un cofre de tu zona mientras llevas el encargo; si mueres con él, vuelve a salir en otra bajada
  T('nira_ledger', 'nira', 'recover', 'Cuentas perdidas', 'Recupera el libro de cuentas de Nira (sale en un cofre).', ['q_ledger', 'q_ledger', 'q_ledger'], ['', '', ''], [[1], [1], [1]]),
  T('ves_reliq', 'vesper', 'recover', 'El relicario', 'Recupera el relicario de la orden (sale en un cofre).', ['q_reliquary', 'q_reliquary', 'q_reliquary'], ['', '', ''], [[1], [1], [1]]),
  T('brand_hammer', 'brand', 'recover', 'El primer martillo', 'Recupera el martillo del maestro (sale en un cofre).', ['q_brand_hammer', 'q_brand_hammer', 'q_brand_hammer'], ['', '', ''], [[1], [1], [1]]),
  T('grizk_idol', 'grizk', 'recover', 'Asunto de familia', 'Recupera el ídolo de Grizk (sale en un cofre).', ['q_grizk_idol', 'q_grizk_idol', 'q_grizk_idol'], ['', '', ''], [[1], [1], [1]]),
  // 23/12: más variedad para que siempre haya por cuál cambiar (Orik solo tenía 3 y repetía)
  T('orik_scrap', 'orik', 'deliver', 'Chatarra al peso', 'Entrega {n} de chatarra.', ['scrap_metal', 'scrap_metal', 'scrap_metal'], ['', '', ''], [[4, 6], [8, 10], [10, 14]]),
  T('orik_vein', 'orik', 'mine', 'Metal sin nombre', 'Pica {n} vetas de mineral.', ['*', '*', '*'], ['', '', ''], [[3, 4], [4, 5], [4, 5]]),
  T('orik_test', 'orik', 'extract', 'Prueba de campo', 'Extrae con vida {n} veces.', ['', '', ''], ['', '', ''], [[1, 2], [2], [2]]),
  T('garth_larder', 'garth', 'gather', 'Verde para la olla', 'Recoge {n} plantas.', ['*', '*', '*'], ['', '', ''], [[3, 4], [3, 5], [4, 5]]),
  T('garth_meat', 'garth', 'skin', 'Lo que se deje cazar', 'Desuella {n} criaturas.', ['*', '*', '*'], ['', '', ''], [[2, 3], [3, 4], [3, 4]]),
  T('garth_stores', 'garth', 'open_chest', 'Provisiones selladas', 'Abre {n} cofres de hierro.', ['rich', 'rich', 'rich'], ['', '', ''], [[1, 2], [2, 3], [2, 3]]),
  T('ves_plants', 'vesper', 'gather', 'Botica vacía', 'Recoge {n} plantas.', ['*', '*', '*'], ['', '', ''], [[3, 4], [3, 5], [4, 5]]),
  T('ves_alive', 'vesper', 'extract', 'Una vela menos', 'Extrae con vida {n} veces.', ['', '', ''], ['', '', ''], [[1, 2], [2], [2]]),
  T('eld_dust', 'eldrin', 'deliver', 'Polvo blanco', 'Entrega {n} de polvo de hueso.', ['bone_dust', 'bone_dust', 'bone_dust'], ['', '', ''], [[5, 8], [10, 12], [12, 16]]),
  T('eld_sober', 'eldrin', 'challenge', 'Sin mezclas', 'Sal con vida {n} veces sin beber pociones.', ['no_potion', 'no_potion', 'no_potion'], ['', '', ''], [[1, 2], [1, 2], [1, 2]]),
  T('val_chest', 'valerius', 'open_chest', 'Arcas de la guardia', 'Abre {n} cofres de hierro.', ['rich', 'rich', 'rich'], ['', '', ''], [[1, 2], [2, 3], [2, 3]]),
  T('grizk_back', 'grizk', 'extract', 'Cliente vivo, cliente que paga', 'Extrae con vida {n} veces.', ['', '', ''], ['', '', ''], [[1, 2], [2], [2]]),
  // 20/12 (fase 4): fabricar con acabado fino (solo cuentan las piezas finas; solo el equipo puede salir fino)
  T('brand_fine', 'brand', 'craft', 'Obra de maestro', 'Forja {n} piezas con acabado fino.', ['forge+fine', 'forge+fine', 'forge+fine'], ['', '', ''], [[1], [1, 2], [2]]),
  T('val_fine', 'valerius', 'craft', 'Para la guardia', 'Fabrica {n} piezas con acabado fino en la Armería.', ['armory+fine', 'armory+fine', 'armory+fine'], ['', '', ''], [[1], [1, 2], [2]]),
  T('eld_fine', 'eldrin', 'craft', 'Joya pulida', 'Fabrica {n} anillos con acabado fino en el Laboratorio.', ['alchemy+fine', 'alchemy+fine', 'alchemy+fine'], ['', '', ''], [[1], [1, 2], [2]]),
];
