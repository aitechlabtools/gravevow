// ════════════════════════════════════════════════════════════════════
// Los ocho mercaderes del Bastión (plan maestro, sección 13). Cada uno tiene su lugar, su mercancía (con el rango de
// reputación que pide), sus misiones (data/quests.ts → vendor) y su propia reputación. Todos están desde el
// principio. Cada uno vende solo lo de su oficio, lo mismo que compra (core/sellRoutes.ts). Todo es editable.
// ════════════════════════════════════════════════════════════════════
export type VendorId = 'vesper' | 'garth' | 'nira' | 'orik' | 'grizk' | 'brand' | 'valerius' | 'eldrin';
export type PlaceId = 'enfermeria' | 'cocina' | 'mercado' | 'taller' | 'lonja' | 'forja' | 'armeria' | 'laboratorio';

export interface VendorDef {
  id: VendorId;
  name: string;
  role: string;
  blurb: string;
  /** Sprite del retrato (art.ts → MONSTER_SPECS). */
  sprite: string;
  color: string;
  /** Lugar del Bastión donde se le encuentra. */
  place: PlaceId;
  /** Lo que vende: objeto y rango mínimo de reputación (0 = desde el principio). */
  /** `story`: solo al terminar su historia (capítulo 10). */
  stock: { itemId: string; rank: number; story?: boolean }[];
  /** Puede comprar lo que le vendas. */
  buysItems: boolean;
}

export const PLACES: Record<PlaceId, { name: string; blurb: string }> = {
  enfermeria: { name: 'La enfermería', blurb: 'Huele a vinagre y a sangre vieja.' },
  cocina: { name: 'La cocina', blurb: 'El único fuego del Bastión que no quema a nadie.' },
  mercado: { name: 'El mercado', blurb: 'Tenderetes bajo la muralla rota.' },
  taller: { name: 'El taller', blurb: 'Chatarra ordenada por alguien que sabe lo que vale.' },
  lonja: { name: 'La lonja', blurb: 'Aquí se pesa el oro y se alquilan espadas.' },
  forja: { name: 'La forja', blurb: 'Yunques que no descansan.' },
  armeria: { name: 'La armería', blurb: 'Placas colgadas como pellejos de caballeros que ya no vuelven.' },
  laboratorio: { name: 'El laboratorio', blurb: 'Redomas, azufre y humo de colores.' },
};

export const VENDORS: Record<VendorId, VendorDef> = {
  vesper: {
    id: 'vesper', name: 'Hermana Vesper', role: 'Sanadora de la orden', sprite: 'vendor_vesper', color: '#bfe0ff', place: 'enfermeria', buysItems: true,
    blurb: 'La orden cose a los que vuelven del fondo. Vendas, pociones y remedios: lo que te mantenga en pie hasta volver.',
    stock: [
      { itemId: 'health_potion', rank: 0 }, { itemId: 'mana_potion', rank: 0 }, { itemId: 'focus_tonic', rank: 0 }, { itemId: 'antidote', rank: 0 }, { itemId: 'painkiller', rank: 0 },
      { itemId: 'bandage', rank: 0 }, { itemId: 'tourniquet', rank: 0 }, { itemId: 'splint', rank: 0 }, { itemId: 'bitter_herb', rank: 0 },
      { itemId: 'hemostatic', rank: 1 }, { itemId: 'surgery_kit', rank: 1 },
    ],
  },
  garth: {
    id: 'garth', name: 'Garth', role: 'Cocinero y cazador', sprite: 'vendor_garth', color: '#d9a066', place: 'cocina', buysItems: true,
    blurb: 'Abajo nadie te da de comer. Tráeme pieles y colmillos de lo que cazas y no volverás con el estómago vacío.',
    stock: [{ itemId: 'ration', rank: 0 }, { itemId: 'water', rank: 0 }, { itemId: 'stale_bread', rank: 0 }, { itemId: 'wrinkled_apple', rank: 0 }, { itemId: 'watered_wine', rank: 0 }, { itemId: 'aged_cheese', rank: 0 }, { itemId: 'jerky', rank: 0 }, { itemId: 'bitter_tea', rank: 0 }, { itemId: 'salted_meat', rank: 0 }, { itemId: 'cave_mushroom', rank: 0 }, { itemId: 'flour', rank: 0 }, { itemId: 'goat_milk', rank: 0 }, { itemId: 'sour_wine', rank: 0 }, { itemId: 'skinning_knife', rank: 0 },
      // 12/12: lo elaborado con beneficio. Verde de entrada, azul con más confianza; morado y dorado solo se cocinan o se encuentran
      { itemId: 'honey_bread', rank: 0 }, { itemId: 'roast_strips', rank: 0 }, { itemId: 'herb_infusion', rank: 0 },
      { itemId: 'trail_stew', rank: 1 }, { itemId: 'smoked_fish', rank: 1 }, { itemId: 'bone_broth', rank: 1 }, { itemId: 'spiced_wine', rank: 1 }],
  },
  nira: {
    id: 'nira', name: 'Nira', role: 'Curtidora y tendera', sprite: 'vendor_nira', color: '#e8b33a', place: 'mercado', buysItems: true,
    blurb: 'Cuero, telas, capas y mochilas. Te compro lo que sea de mi oficio: lo demás, llévaselo a quien lo trabaja.',
    stock: [
      { itemId: 'leather_hood', rank: 0 }, { itemId: 'padded_tunic', rank: 0 }, { itemId: 'leather_gloves', rank: 0 }, { itemId: 'worn_boots', rank: 0 }, { itemId: 'wizard_hat', rank: 0 }, { itemId: 'linen_robe', rank: 0 },
      { itemId: 'backpack_30', rank: 0 }, { itemId: 'backpack_36', rank: 0 }, { itemId: 'ragged_cloth', rank: 0 },
      { itemId: 'courtyard_boots', rank: 0 }, // 25/12: piezas poco comunes de nivel 12 a 46 para poder reponerse
      { itemId: 'shadow_robe', rank: 1 }, { itemId: 'swift_boots', rank: 1 }, { itemId: 'jailer_hood', rank: 1 }, { itemId: 'bone_mask', rank: 1 }, { itemId: 'soaked_robe', rank: 1 }, { itemId: 'silt_boots', rank: 1 },
      { itemId: 'mourner_hood', rank: 2 }, { itemId: 'grave_boots', rank: 2 },
      { itemId: 'ash_cowl', rank: 3 }, { itemId: 'cinder_boots', rank: 3 },
    ],
  },
  orik: {
    id: 'orik', name: 'Orik', role: 'Chatarrero del taller', sprite: 'vendor_orik', color: '#9fb4c8', place: 'taller', buysItems: true,
    blurb: 'Lo que tú llamas basura, yo lo llamo piezas. Algún día este Bastión tendrá muros de verdad.',
    stock: [
      { itemId: 'miner_pick', rank: 0 }, { itemId: 'sickle_rusty', rank: 0 }, { itemId: 'repair_kit', rank: 0 }, { itemId: 'bone_dust', rank: 0 }, { itemId: 'old_wood', rank: 0 },
      // 13/12 (oficios, fase 4): sin oficio de Artefactos, las bombas, la brea, la pólvora y la antorcha las vende Orik
      { itemId: 'pitch', rank: 0 }, { itemId: 'bone_powder', rank: 0 }, { itemId: 'pitch_torch', rank: 0 }, { itemId: 'nail_bomb', rank: 0 }, { itemId: 'pitch_flask', rank: 0 },
      { itemId: 'silver_shrapnel', rank: 1 }, { itemId: 'sulfur_flask', rank: 2 },
      { itemId: 'ancient_bone', rank: 1 },
      { itemId: 'steel_pick', rank: 2 }, { itemId: 'blessed_silver', rank: 2 },
      { itemId: 'obsidian_shard', rank: 3 },
    ],
  },
  grizk: {
    id: 'grizk', name: 'Grizk', role: 'Coleccionista y contratista', sprite: 'vendor_collector', color: '#7fd65a', place: 'lonja', buysItems: true,
    blurb: '¿Brilla y no se lleva puesto? Entonces lo colecciono: gemas, tesoros, llaves. ¿Necesitas espadas? Se contratan, no se regalan. Y llévate un saco: el oro pesa.',
    stock: [
      { itemId: 'gold_pouch', rank: 0 }, { itemId: 'gold_sack', rank: 0 }, { itemId: 'iron_key', rank: 0 },
      { itemId: 'bone_key', rank: 2 },
      { itemId: 'sulfur_key', rank: 3 }, { itemId: 'relic_key', rank: 3 },
    ],
  },
  brand: {
    id: 'brand', name: 'Maese Brand', role: 'Herrero de armas', sprite: 'vendor_brand', color: '#ff8a3a', place: 'forja', buysItems: true,
    blurb: 'Tráeme metal del fondo y te haré algo que no se rompa. Cuanto más confíe en ti, mejores planos te enseño.',
    stock: [
      { itemId: 'rusty_sword', rank: 0 }, { itemId: 'iron_sword', rank: 0 }, { itemId: 'battle_axe', rank: 0 }, { itemId: 'apprentice_staff', rank: 0 }, { itemId: 'ember_staff', rank: 0 },
      { itemId: 'parry_dagger', rank: 0 }, { itemId: 'war_mace', rank: 0 },
      { itemId: 'vertebra_wand', rank: 1 }, { itemId: 'femur_spear', rank: 1 },
      { itemId: 'knight_sword', rank: 1 }, { itemId: 'executioner_axe', rank: 1 }, { itemId: 'frost_staff', rank: 1 },
      { itemId: 'sepulchral_sword', rank: 2 }, { itemId: 'headsman_axe', rank: 2 }, { itemId: 'ossuary_staff', rank: 2 },
      { itemId: 'obsidian_sword', rank: 3 }, { itemId: 'sulfur_staff', rank: 3 },
    ],
  },
  valerius: {
    id: 'valerius', name: 'Valerius', role: 'Armero de placas', sprite: 'vendor_valerius', color: '#c8ccd8', place: 'armeria', buysItems: true,
    blurb: 'Una espada mata una vez. Un buen escudo te salva cien. Elige bien lo que llevas encima.',
    stock: [
      { itemId: 'wooden_shield', rank: 0 }, { itemId: 'iron_shield', rank: 0 }, { itemId: 'iron_helm', rank: 0 }, { itemId: 'chainmail', rank: 0 }, { itemId: 'gauntlets', rank: 0 }, { itemId: 'guard_helm', rank: 0 },
      { itemId: 'bastion_shield', rank: 1 }, { itemId: 'knight_helm', rank: 1 },
      { itemId: 'headstone_shield', rank: 2 }, { itemId: 'silver_helm', rank: 2 }, { itemId: 'silver_gauntlets', rank: 2 },
      { itemId: 'demonscale_shield', rank: 3 }, { itemId: 'demon_gauntlets', rank: 3 },
      { itemId: 'hellsteel_helm', rank: 4 },
    ],
  },
  eldrin: {
    id: 'eldrin', name: 'Eldrin', role: 'Alquimista', sprite: 'vendor_eldrin', color: '#b58cff', place: 'laboratorio', buysItems: true,
    blurb: 'El fuego de abajo no se apaga con agua. Con azufre, paciencia y la mezcla justa, quizá.',
    stock: [
      { itemId: 'arcane_tome', rank: 0 }, { itemId: 'copper_ring', rank: 0 }, { itemId: 'bone_amulet', rank: 0 }, { itemId: 'murky_orb', rank: 0 },
      { itemId: 'sulfur', rank: 1 }, { itemId: 'ring_of_embers', rank: 1 },
      { itemId: 'ember_ring', rank: 2 }, { itemId: 'reliquary_amulet', rank: 2 },
      { itemId: 'heart_of_umbravel', rank: 4 }, { itemId: 'veiled_ring', rank: 4 },
    ],
  },
};
export const VENDOR_ORDER: VendorId[] = ['vesper', 'garth', 'nira', 'orik', 'grizk', 'brand', 'valerius', 'eldrin'];
