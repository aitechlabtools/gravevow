# Sprites únicos · inventario (paso 0)

Generado del código el 11/12. «Forma» es la plantilla de 12×12 de `ICON_SHAPES`; «icono» es la variante de color de `ICONS` (`src/shared/art.ts`).

## Fase 1 · Comida y bebida (10)

| id | Nombre | Icono (forma) | Comparte con |
|---|---|---|---|
| ration | Ración de viaje | ration (bread) | misma forma, otro color (2): stale_bread, aged_cheese |
| water | Odre de agua | water (skin) | misma forma, otro color (3): watered_wine, goat_milk, sour_wine |
| stale_bread | Pan duro | stale_bread (bread) | misma forma, otro color (2): ration, aged_cheese |
| wrinkled_apple | Manzana arrugada | wrinkled_apple (orb) | misma forma, otro color (7): murky_orb, ossuary_orb, queens_veil, magma_orb, abyss_eye … |
| jerky | Cecina | jerky (meat) | misma forma, otro color (1): salted_meat |
| aged_cheese | Queso curado | aged_cheese (bread) | misma forma, otro color (2): ration, stale_bread |
| watered_wine | Vino aguado | watered_wine (skin) | misma forma, otro color (3): water, goat_milk, sour_wine |
| bitter_tea | Té de raíz amarga | bitter_tea (chalice) | misma forma, otro color (3): golden_chalice, gilded_skull, infernal_crown_shard |
| hearty_stew | Guiso del Bastión | stew (bowl) | misma forma, otro color (1): spiced_broth |
| spiced_broth | Caldo especiado | broth (bowl) | misma forma, otro color (1): hearty_stew |

Hacen falta: **10** de 10.

## Fase 1 · Curas (10)

| id | Nombre | Icono (forma) | Comparte con |
|---|---|---|---|
| health_potion | Poción de vida | potion_red (potion) | mismo icono: demon_blood; misma forma, otro color (9): mana_potion, focus_tonic, antidote, hemostatic, painkiller … |
| mana_potion | Poción de maná | potion_blue (potion) | misma forma, otro color (10): health_potion, focus_tonic, antidote, hemostatic, painkiller … |
| focus_tonic | Tónico de concentración | potion_orange (potion) | misma forma, otro color (10): health_potion, mana_potion, antidote, hemostatic, painkiller … |
| antidote | Antídoto amargo | potion_green (potion) | misma forma, otro color (10): health_potion, mana_potion, focus_tonic, hemostatic, painkiller … |
| bandage | Venda | bandage (bandage) | misma forma, otro color (4): ragged_cloth, woven_cloth, shroud_cloth, ash_silk |
| hemostatic | Hemostático | hemostatic (potion) | misma forma, otro color (10): health_potion, mana_potion, focus_tonic, antidote, painkiller … |
| tourniquet | Torniquete | tourniquet (strap) | misma forma, otro color (5): leather_scrap, grip, strap, tanned_leather, fireproof_leather |
| splint | Férula | splint (splint) | único |
| painkiller | Analgésico alquímico | painkiller (potion) | misma forma, otro color (10): health_potion, mana_potion, focus_tonic, antidote, hemostatic … |
| surgery_kit | Equipo de cirugía | surgery_kit (medkit) | único |

Hacen falta: **8** de 10.

## Fase 2 · Materiales (42)

| id | Nombre | Icono (forma) | Comparte con |
|---|---|---|---|
| salted_meat | Carne en salazón | salted_meat (meat) | misma forma, otro color (1): jerky |
| cave_mushroom | Setas de galería | cave_mushroom (shroom) | único |
| scrap_metal | Chatarra | scrap_metal (scrap) | único |
| leather_scrap | Retales de cuero | leather_scrap (strap) | misma forma, otro color (5): tourniquet, grip, strap, tanned_leather, fireproof_leather |
| arcane_shard | Esquirla arcana | arcane_shard (gem) | misma forma, otro color (9): blood_gem, obsidian_shard, cut_crystal, ecto_crystal, sulfur_crystal … |
| copper_ore | Mena de cobre | ore_copper (ore) | misma forma, otro color (2): iron_ore, silver_ore |
| iron_ore | Mena de hierro | ore_iron (ore) | misma forma, otro color (2): copper_ore, silver_ore |
| silver_ore | Mena de plata | ore_silver (ore) | misma forma, otro color (2): copper_ore, iron_ore |
| bone_dust | Polvo de hueso | dust (dust) | mismo icono: ectoplasm, ancient_bone, sulfur; misma forma, otro color (2): bitter_herb, bone_powder |
| bat_wing | Ala de murciélago | wing (wing) | único |
| blessed_silver | Plata bendita | coin (coin) | mismo icono: old_coin |
| ectoplasm | Ectoplasma | dust (dust) | mismo icono: bone_dust, ancient_bone, sulfur; misma forma, otro color (2): bitter_herb, bone_powder |
| ancient_bone | Hueso antiguo | dust (dust) | mismo icono: bone_dust, ectoplasm, sulfur; misma forma, otro color (2): bitter_herb, bone_powder |
| obsidian_shard | Esquirla de obsidiana | gem_red (gem) | mismo icono: blood_gem; misma forma, otro color (8): arcane_shard, cut_crystal, ecto_crystal, sulfur_crystal, rune_vampire … |
| sulfur | Azufre | dust (dust) | mismo icono: bone_dust, ectoplasm, ancient_bone; misma forma, otro color (2): bitter_herb, bone_powder |
| demon_blood | Sangre de demonio | potion_red (potion) | mismo icono: health_potion; misma forma, otro color (9): mana_potion, focus_tonic, antidote, hemostatic, painkiller … |
| old_wood | Madera vieja | old_wood (stick) | misma forma, otro color (1): haft |
| ragged_cloth | Tela raída | ragged_cloth (bandage) | misma forma, otro color (4): bandage, woven_cloth, shroud_cloth, ash_silk |
| bitter_herb | Hierba amarga | bitter_herb (dust) | misma forma, otro color (5): bone_dust, ectoplasm, ancient_bone, sulfur, bone_powder |
| flour | Harina | flour (pouch) | misma forma, otro color (1): gold_pouch |
| goat_milk | Leche de cabra | goat_milk (skin) | misma forma, otro color (3): water, watered_wine, sour_wine |
| sour_wine | Vino agrio | sour_wine (skin) | misma forma, otro color (3): water, watered_wine, goat_milk |
| scrap_bar | Barra de chatarra | ingot_scrap (ingot) | misma forma, otro color (5): copper_ingot, iron_ingot, silver_ingot, obsidian_ingot, hellsteel |
| copper_ingot | Lingote de cobre | ingot_copper (ingot) | misma forma, otro color (5): scrap_bar, iron_ingot, silver_ingot, obsidian_ingot, hellsteel |
| iron_ingot | Lingote de hierro | ingot_iron (ingot) | misma forma, otro color (5): scrap_bar, copper_ingot, silver_ingot, obsidian_ingot, hellsteel |
| silver_ingot | Lingote de plata | ingot_silver (ingot) | misma forma, otro color (5): scrap_bar, copper_ingot, iron_ingot, obsidian_ingot, hellsteel |
| obsidian_ingot | Lingote de obsidiana | ingot_obsidian (ingot) | misma forma, otro color (5): scrap_bar, copper_ingot, iron_ingot, silver_ingot, hellsteel |
| hellsteel | Acero infernal | ingot_hell (ingot) | misma forma, otro color (5): scrap_bar, copper_ingot, iron_ingot, silver_ingot, obsidian_ingot |
| grip | Empuñadura | grip (strap) | misma forma, otro color (5): tourniquet, leather_scrap, strap, tanned_leather, fireproof_leather |
| strap | Correa | strap_tan (strap) | misma forma, otro color (5): tourniquet, leather_scrap, grip, tanned_leather, fireproof_leather |
| haft | Asta | haft (stick) | misma forma, otro color (1): old_wood |
| tanned_leather | Cuero curtido | leather_tan (strap) | misma forma, otro color (5): tourniquet, leather_scrap, grip, strap, fireproof_leather |
| fireproof_leather | Cuero ignífugo | leather_fire (strap) | misma forma, otro color (5): tourniquet, leather_scrap, grip, strap, tanned_leather |
| woven_cloth | Tela tejida | cloth (bandage) | misma forma, otro color (4): bandage, ragged_cloth, shroud_cloth, ash_silk |
| shroud_cloth | Paño de sudario | cloth_shroud (bandage) | misma forma, otro color (4): bandage, ragged_cloth, woven_cloth, ash_silk |
| ash_silk | Seda de ceniza | cloth_ash (bandage) | misma forma, otro color (4): bandage, ragged_cloth, woven_cloth, shroud_cloth |
| cut_crystal | Cristal tallado | crystal (gem) | misma forma, otro color (9): arcane_shard, blood_gem, obsidian_shard, ecto_crystal, sulfur_crystal … |
| ecto_crystal | Cristal de ectoplasma | crystal_ecto (gem) | misma forma, otro color (9): arcane_shard, blood_gem, obsidian_shard, cut_crystal, sulfur_crystal … |
| sulfur_crystal | Cristal de azufre | crystal_sulfur (gem) | misma forma, otro color (9): arcane_shard, blood_gem, obsidian_shard, cut_crystal, ecto_crystal … |
| parchment | Pergamino | parchment (scroll) | misma forma, otro color (87): bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass … |
| pitch | Brea | pitch (potion) | misma forma, otro color (10): health_potion, mana_potion, focus_tonic, antidote, hemostatic … |
| bone_powder | Pólvora de hueso | powder (dust) | misma forma, otro color (5): bone_dust, ectoplasm, ancient_bone, sulfur, bitter_herb |

Hacen falta: **39** de 42.

## Fase 3 · Armaduras (46)

| id | Nombre | Icono (forma) | Comparte con |
|---|---|---|---|
| leather_hood | Capucha de cuero | hood (hood) | mismo icono: mourner_hood, ash_cowl, sentinel_cap; misma forma, otro color (2): jailer_hood, cult_hood |
| iron_helm | Yelmo de hierro | helm (helm) | mismo icono: guard_helm; misma forma, otro color (5): knight_helm, silver_helm, hellsteel_helm, bone_mask, obsidian_helm |
| knight_helm | Yelmo del caballero | helm_knight (helm) | mismo icono: silver_helm, hellsteel_helm; misma forma, otro color (4): iron_helm, guard_helm, bone_mask, obsidian_helm |
| wizard_hat | Sombrero del erudito | hat (hat) | único |
| recruit_doublet | Jubón de recluta | tunic (tunic) | mismo icono: padded_tunic; misma forma, otro color (7): chainmail, bastion_plate, silver_plate, hellsteel_plate, demonblood_plate … |
| recruit_robe | Túnica de recluta | robe (robe) | mismo icono: linen_robe; misma forma, otro color (5): shadow_robe, archmage_robe, shroud_robe, ash_robe, soaked_robe |
| padded_tunic | Jubón acolchado | tunic (tunic) | mismo icono: recruit_doublet; misma forma, otro color (7): chainmail, bastion_plate, silver_plate, hellsteel_plate, demonblood_plate … |
| chainmail | Cota de malla | chainmail (tunic) | misma forma, otro color (8): recruit_doublet, padded_tunic, bastion_plate, silver_plate, hellsteel_plate … |
| bastion_plate | Coraza del Bastión | plate (tunic) | mismo icono: silver_plate, hellsteel_plate, demonblood_plate; misma forma, otro color (5): recruit_doublet, padded_tunic, chainmail, dried_blood_cuirass, chain_cuirass |
| linen_robe | Túnica de lino | robe (robe) | mismo icono: recruit_robe; misma forma, otro color (5): shadow_robe, archmage_robe, shroud_robe, ash_robe, soaked_robe |
| shadow_robe | Túnica de las sombras | robe_dark (robe) | mismo icono: shroud_robe; misma forma, otro color (5): recruit_robe, linen_robe, archmage_robe, ash_robe, soaked_robe |
| archmage_robe | Túnica del archimago | robe_gold (robe) | mismo icono: ash_robe; misma forma, otro color (5): recruit_robe, linen_robe, shadow_robe, shroud_robe, soaked_robe |
| leather_gloves | Guantes de cuero | gloves (gloves) | mismo icono: leather_bracers; misma forma, otro color (5): gauntlets, silver_gauntlets, demon_gauntlets, funeral_silk_gloves, forge_gauntlets |
| gauntlets | Guanteletes de acero | gauntlets (gloves) | mismo icono: silver_gauntlets, demon_gauntlets; misma forma, otro color (4): leather_gloves, leather_bracers, funeral_silk_gloves, forge_gauntlets |
| worn_boots | Botas gastadas | boots (boots) | mismo icono: courtyard_boots, silt_boots; misma forma, otro color (4): swift_boots, grave_boots, cinder_boots, ash_boots |
| swift_boots | Botas del correveidile | boots_swift (boots) | mismo icono: grave_boots, cinder_boots; misma forma, otro color (4): worn_boots, courtyard_boots, silt_boots, ash_boots |
| silver_helm | Yelmo de plata bendita | helm_knight (helm) | mismo icono: knight_helm, hellsteel_helm; misma forma, otro color (4): iron_helm, guard_helm, bone_mask, obsidian_helm |
| mourner_hood | Capucha del plañidero | hood (hood) | mismo icono: leather_hood, ash_cowl, sentinel_cap; misma forma, otro color (2): jailer_hood, cult_hood |
| silver_plate | Coraza de plata bendita | plate (tunic) | mismo icono: bastion_plate, hellsteel_plate, demonblood_plate; misma forma, otro color (5): recruit_doublet, padded_tunic, chainmail, dried_blood_cuirass, chain_cuirass |
| shroud_robe | Túnica de sudario | robe_dark (robe) | mismo icono: shadow_robe; misma forma, otro color (5): recruit_robe, linen_robe, archmage_robe, ash_robe, soaked_robe |
| silver_gauntlets | Guanteletes de plata | gauntlets (gloves) | mismo icono: gauntlets, demon_gauntlets; misma forma, otro color (4): leather_gloves, leather_bracers, funeral_silk_gloves, forge_gauntlets |
| grave_boots | Botas del sepulturero | boots_swift (boots) | mismo icono: swift_boots, cinder_boots; misma forma, otro color (4): worn_boots, courtyard_boots, silt_boots, ash_boots |
| hellsteel_helm | Yelmo de acero infernal | helm_knight (helm) | mismo icono: knight_helm, silver_helm; misma forma, otro color (4): iron_helm, guard_helm, bone_mask, obsidian_helm |
| ash_cowl | Capucha de ceniza | hood (hood) | mismo icono: leather_hood, mourner_hood, sentinel_cap; misma forma, otro color (2): jailer_hood, cult_hood |
| hellsteel_plate | Armadura de acero infernal | plate (tunic) | mismo icono: bastion_plate, silver_plate, demonblood_plate; misma forma, otro color (5): recruit_doublet, padded_tunic, chainmail, dried_blood_cuirass, chain_cuirass |
| ash_robe | Túnica de ceniza | robe_gold (robe) | mismo icono: archmage_robe; misma forma, otro color (5): recruit_robe, linen_robe, shadow_robe, shroud_robe, soaked_robe |
| demon_gauntlets | Garras del demonio | gauntlets (gloves) | mismo icono: gauntlets, silver_gauntlets; misma forma, otro color (4): leather_gloves, leather_bracers, funeral_silk_gloves, forge_gauntlets |
| cinder_boots | Botas de brasa | boots_swift (boots) | mismo icono: swift_boots, grave_boots; misma forma, otro color (4): worn_boots, courtyard_boots, silt_boots, ash_boots |
| demonblood_plate | Coraza de sangre demoníaca | plate (tunic) | mismo icono: bastion_plate, silver_plate, hellsteel_plate; misma forma, otro color (5): recruit_doublet, padded_tunic, chainmail, dried_blood_cuirass, chain_cuirass |
| sentinel_cap | Gorro de centinela | hood (hood) | mismo icono: leather_hood, mourner_hood, ash_cowl; misma forma, otro color (2): jailer_hood, cult_hood |
| leather_bracers | Brazales de cuero | gloves (gloves) | mismo icono: leather_gloves; misma forma, otro color (5): gauntlets, silver_gauntlets, demon_gauntlets, funeral_silk_gloves, forge_gauntlets |
| guard_helm | Yelmo de la guardia | helm (helm) | mismo icono: iron_helm; misma forma, otro color (5): knight_helm, silver_helm, hellsteel_helm, bone_mask, obsidian_helm |
| courtyard_boots | Botas de patio | boots (boots) | mismo icono: worn_boots, silt_boots; misma forma, otro color (4): swift_boots, grave_boots, cinder_boots, ash_boots |
| jailer_hood | Capucha de carcelero | hood_dark (hood) | misma forma, otro color (5): leather_hood, mourner_hood, ash_cowl, sentinel_cap, cult_hood |
| bone_mask | Máscara de hueso | helm_bone (helm) | misma forma, otro color (6): iron_helm, knight_helm, silver_helm, hellsteel_helm, guard_helm … |
| soaked_robe | Túnica empapada | robe_sea (robe) | misma forma, otro color (6): recruit_robe, linen_robe, shadow_robe, archmage_robe, shroud_robe … |
| silt_boots | Botas de cieno | boots (boots) | mismo icono: worn_boots, courtyard_boots; misma forma, otro color (4): swift_boots, grave_boots, cinder_boots, ash_boots |
| dukes_crown | Corona del duque | crown (crown) | misma forma, otro color (1): belzar_broken_crown |
| funeral_silk_gloves | Guantes de seda fúnebre | gloves_silk (gloves) | misma forma, otro color (6): leather_gloves, gauntlets, silver_gauntlets, demon_gauntlets, leather_bracers … |
| dried_blood_cuirass | Coraza de sangre seca | plate_blood (tunic) | misma forma, otro color (8): recruit_doublet, padded_tunic, chainmail, bastion_plate, silver_plate … |
| cult_hood | Capucha del culto | hood_blood (hood) | misma forma, otro color (5): leather_hood, mourner_hood, ash_cowl, sentinel_cap, jailer_hood |
| obsidian_helm | Yelmo de obsidiana | helm_obsidian (helm) | misma forma, otro color (6): iron_helm, knight_helm, silver_helm, hellsteel_helm, guard_helm … |
| forge_gauntlets | Guanteletes de forja | gauntlets_fire (gloves) | misma forma, otro color (6): leather_gloves, gauntlets, silver_gauntlets, demon_gauntlets, leather_bracers … |
| ash_boots | Botas de ceniza | boots_ash (boots) | misma forma, otro color (6): worn_boots, swift_boots, grave_boots, cinder_boots, courtyard_boots … |
| chain_cuirass | Coraza de cadenas | plate_chain (tunic) | misma forma, otro color (8): recruit_doublet, padded_tunic, chainmail, bastion_plate, silver_plate … |
| belzar_broken_crown | Corona rota de Belzar | crown_dark (crown) | misma forma, otro color (1): dukes_crown |

Hacen falta: **45** de 46.

## Fase 3 · Armas y secundarias (77)

| id | Nombre | Icono (forma) | Comparte con |
|---|---|---|---|
| rusty_sword | Espada oxidada | sword (sword) | mismo icono: iron_sword, short_sword, recruit_sword, tempered_sword; misma forma, otro color (9): knight_sword, dread_blade, sepulchral_sword, gravewarden_blade, obsidian_sword … |
| iron_sword | Espada de hierro | sword (sword) | mismo icono: rusty_sword, short_sword, recruit_sword, tempered_sword; misma forma, otro color (9): knight_sword, dread_blade, sepulchral_sword, gravewarden_blade, obsidian_sword … |
| knight_sword | Espada del caballero | sword_knight (sword) | mismo icono: sepulchral_sword, gravewarden_blade, silver_forged_sword; misma forma, otro color (10): rusty_sword, iron_sword, dread_blade, short_sword, recruit_sword … |
| dread_blade | Hoja del Pavor | sword_dread (sword) | mismo icono: obsidian_sword, hellforged_blade, obsidian_greatblade; misma forma, otro color (10): rusty_sword, iron_sword, knight_sword, short_sword, recruit_sword … |
| battle_axe | Hacha de batalla | axe (axe) | mismo icono: tempered_axe; misma forma, otro color (6): executioner_axe, bonereaver, headsman_axe, requiem_axe, chain_axe … |
| executioner_axe | Hacha del verdugo | axe_exec (axe) | mismo icono: headsman_axe, chain_axe; misma forma, otro color (5): battle_axe, bonereaver, requiem_axe, tempered_axe, sulfur_greataxe |
| bonereaver | Segadora de huesos | axe_bone (axe) | mismo icono: requiem_axe; misma forma, otro color (6): battle_axe, executioner_axe, headsman_axe, chain_axe, tempered_axe … |
| apprentice_staff | Báculo de aprendiz | staff (staff) | mismo icono: ash_staff, recruit_staff, ossuary_staff; misma forma, otro color (12): ember_staff, frost_staff, runic_staff, requiem_staff, shroud_staff … |
| ember_staff | Báculo de brasas | staff_fire (staff) | mismo icono: sulfur_staff, brimstone_scepter; misma forma, otro color (13): apprentice_staff, frost_staff, runic_staff, ash_staff, recruit_staff … |
| frost_staff | Báculo del invierno eterno | staff_frost (staff) | mismo icono: requiem_staff, cavern_staff; misma forma, otro color (13): apprentice_staff, ember_staff, runic_staff, ash_staff, recruit_staff … |
| runic_staff | Bastón rúnico de Umbravel | staff_rune (staff) | mismo icono: shroud_staff, abyss_scepter, ecto_staff; misma forma, otro color (12): apprentice_staff, ember_staff, frost_staff, ash_staff, recruit_staff … |
| bone_dagger | Daga de hueso | dagger (dagger) | mismo icono: keen_dagger; misma forma, otro color (2): parry_dagger, umbral_ritual_dagger |
| blessed_mace | Maza bendita | mace (mace) | mismo icono: iron_mace; misma forma, otro color (2): war_mace, blood_mace |
| wooden_shield | Escudo de madera | shield (shield) | mismo icono: plank_shield; misma forma, otro color (6): iron_shield, bastion_shield, headstone_shield, demonscale_shield, bone_bulwark … |
| iron_shield | Escudo de hierro | shield_steel (shield) | misma forma, otro color (7): wooden_shield, bastion_shield, plank_shield, headstone_shield, demonscale_shield … |
| bastion_shield | Escudo del Bastión | shield_iron (shield) | mismo icono: headstone_shield, demonscale_shield, bone_bulwark; misma forma, otro color (4): wooden_shield, iron_shield, plank_shield, chain_shield |
| arcane_tome | Tomo arcano | tome (tome) | mismo icono: worn_grimoire; misma forma, otro color (3): eclipse_grimoire, funeral_grimoire, burning_tome |
| eclipse_grimoire | Grimorio del eclipse | tome_dark (tome) | mismo icono: funeral_grimoire, burning_tome; misma forma, otro color (2): arcane_tome, worn_grimoire |
| short_sword | Espada corta | sword (sword) | mismo icono: rusty_sword, iron_sword, recruit_sword, tempered_sword; misma forma, otro color (9): knight_sword, dread_blade, sepulchral_sword, gravewarden_blade, obsidian_sword … |
| ash_staff | Báculo de fresno | staff (staff) | mismo icono: apprentice_staff, recruit_staff, ossuary_staff; misma forma, otro color (12): ember_staff, frost_staff, runic_staff, requiem_staff, shroud_staff … |
| keen_dagger | Daga afilada | dagger (dagger) | mismo icono: bone_dagger; misma forma, otro color (2): parry_dagger, umbral_ritual_dagger |
| iron_mace | Maza de hierro | mace (mace) | mismo icono: blessed_mace; misma forma, otro color (2): war_mace, blood_mace |
| recruit_sword | Espada de recluta | sword (sword) | mismo icono: rusty_sword, iron_sword, short_sword, tempered_sword; misma forma, otro color (9): knight_sword, dread_blade, sepulchral_sword, gravewarden_blade, obsidian_sword … |
| plank_shield | Escudo de tablas | shield (shield) | mismo icono: wooden_shield; misma forma, otro color (6): iron_shield, bastion_shield, headstone_shield, demonscale_shield, bone_bulwark … |
| recruit_staff | Bastón de recluta | staff (staff) | mismo icono: apprentice_staff, ash_staff, ossuary_staff; misma forma, otro color (12): ember_staff, frost_staff, runic_staff, requiem_staff, shroud_staff … |
| worn_grimoire | Grimorio gastado | tome (tome) | mismo icono: arcane_tome; misma forma, otro color (3): eclipse_grimoire, funeral_grimoire, burning_tome |
| sepulchral_sword | Espada sepulcral | sword_knight (sword) | mismo icono: knight_sword, gravewarden_blade, silver_forged_sword; misma forma, otro color (10): rusty_sword, iron_sword, dread_blade, short_sword, recruit_sword … |
| gravewarden_blade | Hoja del guardián | sword_knight (sword) | mismo icono: knight_sword, sepulchral_sword, silver_forged_sword; misma forma, otro color (10): rusty_sword, iron_sword, dread_blade, short_sword, recruit_sword … |
| headsman_axe | Hacha del verdugo real | axe_exec (axe) | mismo icono: executioner_axe, chain_axe; misma forma, otro color (5): battle_axe, bonereaver, requiem_axe, tempered_axe, sulfur_greataxe |
| requiem_axe | Segur del réquiem | axe_bone (axe) | mismo icono: bonereaver; misma forma, otro color (6): battle_axe, executioner_axe, headsman_axe, chain_axe, tempered_axe … |
| ossuary_staff | Báculo del osario | staff (staff) | mismo icono: apprentice_staff, ash_staff, recruit_staff; misma forma, otro color (12): ember_staff, frost_staff, runic_staff, requiem_staff, shroud_staff … |
| requiem_staff | Báculo del réquiem | staff_frost (staff) | mismo icono: frost_staff, cavern_staff; misma forma, otro color (13): apprentice_staff, ember_staff, runic_staff, ash_staff, recruit_staff … |
| shroud_staff | Cetro del sudario | staff_rune (staff) | mismo icono: runic_staff, abyss_scepter, ecto_staff; misma forma, otro color (12): apprentice_staff, ember_staff, frost_staff, ash_staff, recruit_staff … |
| headstone_shield | Escudo de lápida | shield_iron (shield) | mismo icono: bastion_shield, demonscale_shield, bone_bulwark; misma forma, otro color (4): wooden_shield, iron_shield, plank_shield, chain_shield |
| funeral_grimoire | Grimorio fúnebre | tome_dark (tome) | mismo icono: eclipse_grimoire, burning_tome; misma forma, otro color (2): arcane_tome, worn_grimoire |
| obsidian_sword | Espada de obsidiana | sword_dread (sword) | mismo icono: dread_blade, hellforged_blade, obsidian_greatblade; misma forma, otro color (10): rusty_sword, iron_sword, knight_sword, short_sword, recruit_sword … |
| hellforged_blade | Hoja forjada en el abismo | sword_dread (sword) | mismo icono: dread_blade, obsidian_sword, obsidian_greatblade; misma forma, otro color (10): rusty_sword, iron_sword, knight_sword, short_sword, recruit_sword … |
| chain_axe | Hacha de cadenas | axe_exec (axe) | mismo icono: executioner_axe, headsman_axe; misma forma, otro color (5): battle_axe, bonereaver, requiem_axe, tempered_axe, sulfur_greataxe |
| sulfur_staff | Báculo de azufre | staff_fire (staff) | mismo icono: ember_staff, brimstone_scepter; misma forma, otro color (13): apprentice_staff, frost_staff, runic_staff, ash_staff, recruit_staff … |
| abyss_scepter | Cetro del abismo | staff_rune (staff) | mismo icono: runic_staff, shroud_staff, ecto_staff; misma forma, otro color (12): apprentice_staff, ember_staff, frost_staff, ash_staff, recruit_staff … |
| demonscale_shield | Escudo de escama demoníaca | shield_iron (shield) | mismo icono: bastion_shield, headstone_shield, bone_bulwark; misma forma, otro color (4): wooden_shield, iron_shield, plank_shield, chain_shield |
| burning_tome | Tomo ardiente | tome_dark (tome) | mismo icono: eclipse_grimoire, funeral_grimoire; misma forma, otro color (2): arcane_tome, worn_grimoire |
| tempered_sword | Espada templada | sword (sword) | mismo icono: rusty_sword, iron_sword, short_sword, recruit_sword; misma forma, otro color (9): knight_sword, dread_blade, sepulchral_sword, gravewarden_blade, obsidian_sword … |
| tempered_axe | Hacha templada | axe (axe) | mismo icono: battle_axe; misma forma, otro color (6): executioner_axe, bonereaver, headsman_axe, requiem_axe, chain_axe … |
| cavern_staff | Báculo de cristal de caverna | staff_frost (staff) | mismo icono: frost_staff, requiem_staff; misma forma, otro color (13): apprentice_staff, ember_staff, runic_staff, ash_staff, recruit_staff … |
| silver_forged_sword | Espada de plata forjada | sword_knight (sword) | mismo icono: knight_sword, sepulchral_sword, gravewarden_blade; misma forma, otro color (10): rusty_sword, iron_sword, dread_blade, short_sword, recruit_sword … |
| ecto_staff | Báculo de ectoplasma | staff_rune (staff) | mismo icono: runic_staff, shroud_staff, abyss_scepter; misma forma, otro color (12): apprentice_staff, ember_staff, frost_staff, ash_staff, recruit_staff … |
| bone_bulwark | Baluarte de hueso antiguo | shield_iron (shield) | mismo icono: bastion_shield, headstone_shield, demonscale_shield; misma forma, otro color (4): wooden_shield, iron_shield, plank_shield, chain_shield |
| obsidian_greatblade | Gran hoja de obsidiana | sword_dread (sword) | mismo icono: dread_blade, obsidian_sword, hellforged_blade; misma forma, otro color (10): rusty_sword, iron_sword, knight_sword, short_sword, recruit_sword … |
| brimstone_scepter | Cetro de azufre forjado | staff_fire (staff) | mismo icono: ember_staff, sulfur_staff; misma forma, otro color (13): apprentice_staff, frost_staff, runic_staff, ash_staff, recruit_staff … |
| guard_spear | Lanza de la guardia | spear (spear) | misma forma, otro color (2): femur_spear, drowned_trident |
| birch_wand | Varita de abedul | wand (wand) | misma forma, otro color (2): vertebra_wand, ash_wand |
| pitch_torch | Antorcha de brea | torch (torch) | misma forma, otro color (1): infernal_torch |
| war_mace | Maza de armas | mace_iron (mace) | misma forma, otro color (3): blessed_mace, iron_mace, blood_mace |
| parry_dagger | Daga de parada | dagger_steel (dagger) | misma forma, otro color (3): bone_dagger, keen_dagger, umbral_ritual_dagger |
| murky_orb | Orbe turbio | orb (orb) | misma forma, otro color (7): wrinkled_apple, ossuary_orb, queens_veil, magma_orb, abyss_eye … |
| jailer_greatsword | Mandoble del verdugo | greatsword (greatsword) | misma forma, otro color (1): throne_greatsword |
| jailer_greatstaff | Báculo mayor del carcelero | greatstaff (staff) | misma forma, otro color (15): apprentice_staff, ember_staff, frost_staff, runic_staff, ash_staff … |
| femur_spear | Lanza de fémur | spear_bone (spear) | misma forma, otro color (2): guard_spear, drowned_trident |
| vertebra_wand | Varita de vértebra | wand_bone (wand) | misma forma, otro color (2): birch_wand, ash_wand |
| ossuary_orb | Orbe del osario | orb_bone (orb) | misma forma, otro color (7): wrinkled_apple, murky_orb, queens_veil, magma_orb, abyss_eye … |
| drowned_trident | Tridente del ahogado | spear_sea (spear) | misma forma, otro color (2): guard_spear, femur_spear |
| ferryman_lantern | Farol del barquero | lantern (lantern) | único |
| dukes_rapier | Estoque de los duques | sword_noble (sword) | misma forma, otro color (13): rusty_sword, iron_sword, knight_sword, dread_blade, short_sword … |
| queens_veil | Velo de la Reina | orb_veil (orb) | misma forma, otro color (7): wrinkled_apple, murky_orb, ossuary_orb, magma_orb, abyss_eye … |
| blood_mace | Maza de sangre | mace_blood (mace) | misma forma, otro color (3): blessed_mace, iron_mace, war_mace |
| umbral_ritual_dagger | Daga ritual del Umbral | dagger_blood (dagger) | misma forma, otro color (3): bone_dagger, keen_dagger, parry_dagger |
| ignaroth_hammer | Martillo de Ignaroth | hammer_fire (hammer) | único |
| magma_orb | Orbe de magma | orb_fire (orb) | misma forma, otro color (7): wrinkled_apple, murky_orb, ossuary_orb, queens_veil, abyss_eye … |
| chain_shield | Escudo de cadenas | shield_chain (shield) | misma forma, otro color (7): wooden_shield, iron_shield, bastion_shield, plank_shield, headstone_shield … |
| sulfur_greataxe | Gran hacha de azufre | greataxe (axe) | misma forma, otro color (7): battle_axe, executioner_axe, bonereaver, headsman_axe, requiem_axe … |
| ash_wand | Varita de ceniza | wand_fire (wand) | misma forma, otro color (2): birch_wand, vertebra_wand |
| infernal_torch | Antorcha infernal | torch_hell (torch) | misma forma, otro color (1): pitch_torch |
| belzar_chain | Cadena de Belzar | chain (chain) | único |
| throne_greatsword | Mandoble del Trono | greatsword_dark (greatsword) | misma forma, otro color (1): jailer_greatsword |
| abyss_eye | Ojo del Abismo | orb_eye (orb) | misma forma, otro color (7): wrinkled_apple, murky_orb, ossuary_orb, queens_veil, magma_orb … |
| abyss_greatstaff | Báculo mayor del abismo | greatstaff_dark (staff) | misma forma, otro color (15): apprentice_staff, ember_staff, frost_staff, runic_staff, ash_staff … |

Hacen falta: **74** de 77.

## Fase 4 · Joyas (17)

| id | Nombre | Icono (forma) | Comparte con |
|---|---|---|---|
| copper_ring | Anillo de cobre | ring (ring) | mismo icono: broken_shackles; misma forma, otro color (5): ring_of_embers, veiled_ring, ember_ring, black_coral_ring, condemned_ring |
| ring_of_embers | Anillo de ascuas | ring_red (ring) | mismo icono: veiled_ring, ember_ring; misma forma, otro color (4): copper_ring, broken_shackles, black_coral_ring, condemned_ring |
| bone_amulet | Amuleto de hueso | amulet (amulet) | mismo icono: reliquary_amulet, phalanx_rosary; misma forma, otro color (3): heart_of_umbravel, heart_of_belzar, sulfur_amulet |
| heart_of_umbravel | Corazón de Umbravel | amulet_heart (amulet) | mismo icono: heart_of_belzar; misma forma, otro color (4): bone_amulet, reliquary_amulet, phalanx_rosary, sulfur_amulet |
| golden_chalice | Cáliz dorado | chalice (chalice) | mismo icono: gilded_skull, infernal_crown_shard; misma forma, otro color (1): bitter_tea |
| blood_gem | Gema de sangre | gem_red (gem) | mismo icono: obsidian_shard; misma forma, otro color (8): arcane_shard, cut_crystal, ecto_crystal, sulfur_crystal, rune_vampire … |
| reliquary_amulet | Amuleto relicario | amulet (amulet) | mismo icono: bone_amulet, phalanx_rosary; misma forma, otro color (3): heart_of_umbravel, heart_of_belzar, sulfur_amulet |
| veiled_ring | Anillo de la Reina Velada | ring_red (ring) | mismo icono: ring_of_embers, ember_ring; misma forma, otro color (4): copper_ring, broken_shackles, black_coral_ring, condemned_ring |
| gilded_skull | Cráneo dorado | chalice (chalice) | mismo icono: golden_chalice, infernal_crown_shard; misma forma, otro color (1): bitter_tea |
| ember_ring | Anillo de brasa | ring_red (ring) | mismo icono: ring_of_embers, veiled_ring; misma forma, otro color (4): copper_ring, broken_shackles, black_coral_ring, condemned_ring |
| heart_of_belzar | Corazón de Belzar | amulet_heart (amulet) | mismo icono: heart_of_umbravel; misma forma, otro color (4): bone_amulet, reliquary_amulet, phalanx_rosary, sulfur_amulet |
| infernal_crown_shard | Fragmento de corona infernal | chalice (chalice) | mismo icono: golden_chalice, gilded_skull; misma forma, otro color (1): bitter_tea |
| broken_shackles | Grilletes rotos | ring (ring) | mismo icono: copper_ring; misma forma, otro color (5): ring_of_embers, veiled_ring, ember_ring, black_coral_ring, condemned_ring |
| phalanx_rosary | Rosario de falanges | amulet (amulet) | mismo icono: bone_amulet, reliquary_amulet; misma forma, otro color (3): heart_of_umbravel, heart_of_belzar, sulfur_amulet |
| black_coral_ring | Anillo de coral negro | ring_sea (ring) | misma forma, otro color (6): copper_ring, ring_of_embers, veiled_ring, ember_ring, broken_shackles … |
| sulfur_amulet | Amuleto de azufre | amulet_sulfur (amulet) | misma forma, otro color (5): bone_amulet, heart_of_umbravel, reliquary_amulet, heart_of_belzar, phalanx_rosary |
| condemned_ring | Anillo del condenado | ring_dark (ring) | misma forma, otro color (6): copper_ring, ring_of_embers, veiled_ring, ember_ring, broken_shackles … |

Hacen falta: **17** de 17.

## Fase 4 · Objetos mágicos (5)

| id | Nombre | Icono (forma) | Comparte con |
|---|---|---|---|
| rune_ink | Tinta rúnica | ink (potion) | misma forma, otro color (10): health_potion, mana_potion, focus_tonic, antidote, hemostatic … |
| rune_vampire | Runa del vampiro | rune_vampire (gem) | misma forma, otro color (9): arcane_shard, blood_gem, obsidian_shard, cut_crystal, ecto_crystal … |
| rune_stone | Runa de piedra | rune_stone (gem) | misma forma, otro color (9): arcane_shard, blood_gem, obsidian_shard, cut_crystal, ecto_crystal … |
| rune_hermit | Runa del ermitaño | rune_hermit (gem) | misma forma, otro color (9): arcane_shard, blood_gem, obsidian_shard, cut_crystal, ecto_crystal … |
| rune_swift | Runa veloz | rune_swift (gem) | misma forma, otro color (9): arcane_shard, blood_gem, obsidian_shard, cut_crystal, ecto_crystal … |

Hacen falta: **5** de 5.

## Fase 4 · Otros (15)

| id | Nombre | Icono (forma) | Comparte con |
|---|---|---|---|
| miner_pick | Pico de minero | pick (pick) | misma forma, otro color (1): steel_pick |
| steel_pick | Pico de acero | pick_steel (pick) | misma forma, otro color (1): miner_pick |
| repair_kit | Kit de reparación | repair_kit (kit) | único |
| old_coin | Moneda antigua | coin (coin) | mismo icono: blessed_silver |
| crypt_key | Llave de la cripta | key (key) | mismo icono: iron_key, bone_key, sulfur_key, relic_key |
| gold_coins | Monedas de oro | coins (coins1-3) | único |
| gold_pouch | Saquito de oro | pouch (pouch) | misma forma, otro color (1): flour |
| backpack_basic | Mochila de cuero | bag1 (bag1) | misma forma, otro color (2): backpack_30, backpack_36 |
| backpack_30 | Mochila reforzada | bag2 (bag1) | misma forma, otro color (2): backpack_basic, backpack_36 |
| backpack_36 | Mochila de explorador | bag3 (bag1) | misma forma, otro color (2): backpack_basic, backpack_30 |
| gold_sack | Saco de oro | sack (sack) | único |
| iron_key | Llave de hierro | key (key) | mismo icono: crypt_key, bone_key, sulfur_key, relic_key |
| bone_key | Llave de hueso | key (key) | mismo icono: crypt_key, iron_key, sulfur_key, relic_key |
| sulfur_key | Llave de azufre | key (key) | mismo icono: crypt_key, iron_key, bone_key, relic_key |
| relic_key | Llave de reliquia | key (key) | mismo icono: crypt_key, iron_key, bone_key, sulfur_key |

Hacen falta: **12** de 15.

## Fase 4 · Otros: bombas (4)

| id | Nombre | Icono (forma) | Comparte con |
|---|---|---|---|
| nail_bomb | Bomba de clavos | bomb_nails (orb) | misma forma, otro color (7): wrinkled_apple, murky_orb, ossuary_orb, queens_veil, magma_orb … |
| pitch_flask | Frasco de brea | flask_pitch (potion) | misma forma, otro color (10): health_potion, mana_potion, focus_tonic, antidote, hemostatic … |
| silver_shrapnel | Metralla de plata | bomb_silver (orb) | misma forma, otro color (7): wrinkled_apple, murky_orb, ossuary_orb, queens_veil, magma_orb … |
| sulfur_flask | Frasco incendiario de azufre | flask_sulfur (potion) | misma forma, otro color (10): health_potion, mana_potion, focus_tonic, antidote, hemostatic … |

Hacen falta: **4** de 4.

## Fase 4 · Otros: planos (87)

| id | Nombre | Icono (forma) | Comparte con |
|---|---|---|---|
| bp_shadow_robe | Plano: Túnica de las sombras | blueprint (scroll) | mismo icono: bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate, bp_ash_robe …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_bastion_plate | Plano: Coraza del Bastión | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate, bp_ash_robe …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_archmage_robe | Plano: Túnica del archimago | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate, bp_ash_robe …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_shroud_robe | Plano: Túnica de sudario | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_dried_blood_cuirass, bp_silver_plate, bp_ash_robe …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_dried_blood_cuirass | Plano: Coraza de sangre seca | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_silver_plate, bp_ash_robe …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_silver_plate | Plano: Coraza de plata bendita | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_ash_robe …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_ash_robe | Plano: Túnica de ceniza | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_chain_cuirass | Plano: Coraza de cadenas | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_hellsteel_plate | Plano: Armadura de acero infernal | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_demonblood_plate | Plano: Coraza de sangre demoníaca | blueprint_gold (scroll) | mismo icono: bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring, bp_heart_of_belzar, bp_queens_veil, bp_abyss_eye …; misma forma, otro color (77): parchment, bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe … |
| bp_backpack_36 | Plano: Mochila de explorador | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_swift_boots | Plano: Botas del correveidile | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_grave_boots | Plano: Botas del sepulturero | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_cinder_boots | Plano: Botas de brasa | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_ash_boots | Plano: Botas de ceniza | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_funeral_silk_gloves | Plano: Guantes de seda fúnebre | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_demon_gauntlets | Plano: Garras del demonio | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_forge_gauntlets | Plano: Guanteletes de forja | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_knight_helm | Plano: Yelmo del caballero | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_silver_helm | Plano: Yelmo de plata bendita | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_dukes_crown | Plano: Corona del duque | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_cult_hood | Plano: Capucha del culto | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_hellsteel_helm | Plano: Yelmo de acero infernal | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_obsidian_helm | Plano: Yelmo de obsidiana | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_belzar_broken_crown | Plano: Corona rota de Belzar | blueprint_gold (scroll) | mismo icono: bp_demonblood_plate, bp_heart_of_umbravel, bp_veiled_ring, bp_heart_of_belzar, bp_queens_veil, bp_abyss_eye …; misma forma, otro color (77): parchment, bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe … |
| bp_ring_of_embers | Plano: Anillo de ascuas | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_broken_shackles | Plano: Grilletes rotos | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_reliquary_amulet | Plano: Amuleto relicario | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_phalanx_rosary | Plano: Rosario de falanges | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_black_coral_ring | Plano: Anillo de coral negro | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_heart_of_umbravel | Plano: Corazón de Umbravel | blueprint_gold (scroll) | mismo icono: bp_demonblood_plate, bp_belzar_broken_crown, bp_veiled_ring, bp_heart_of_belzar, bp_queens_veil, bp_abyss_eye …; misma forma, otro color (77): parchment, bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe … |
| bp_ember_ring | Plano: Anillo de brasa | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_veiled_ring | Plano: Anillo de la Reina Velada | blueprint_gold (scroll) | mismo icono: bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_heart_of_belzar, bp_queens_veil, bp_abyss_eye …; misma forma, otro color (77): parchment, bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe … |
| bp_sulfur_amulet | Plano: Amuleto de azufre | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_condemned_ring | Plano: Anillo del condenado | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_heart_of_belzar | Plano: Corazón de Belzar | blueprint_gold (scroll) | mismo icono: bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring, bp_queens_veil, bp_abyss_eye …; misma forma, otro color (77): parchment, bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe … |
| bp_crypt_key | Plano: Llave de la cripta | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_iron_key | Plano: Llave de hierro | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_bone_key | Plano: Llave de hueso | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_relic_key | Plano: Llave de reliquia | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_sulfur_key | Plano: Llave de azufre | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_eclipse_grimoire | Plano: Grimorio del eclipse | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_funeral_grimoire | Plano: Grimorio fúnebre | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_ossuary_orb | Plano: Orbe del osario | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_ferryman_lantern | Plano: Farol del barquero | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_umbral_ritual_dagger | Plano: Daga ritual del Umbral | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_magma_orb | Plano: Orbe de magma | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_burning_tome | Plano: Tomo ardiente | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_infernal_torch | Plano: Antorcha infernal | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_queens_veil | Plano: Velo de la Reina | blueprint_gold (scroll) | mismo icono: bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring, bp_heart_of_belzar, bp_abyss_eye …; misma forma, otro color (77): parchment, bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe … |
| bp_abyss_eye | Plano: Ojo del Abismo | blueprint_gold (scroll) | mismo icono: bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring, bp_heart_of_belzar, bp_queens_veil …; misma forma, otro color (77): parchment, bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe … |
| bp_bastion_shield | Plano: Escudo del Bastión | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_headstone_shield | Plano: Escudo de lápida | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_bone_bulwark | Plano: Baluarte de hueso antiguo | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_demonscale_shield | Plano: Escudo de escama demoníaca | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_chain_shield | Plano: Escudo de cadenas | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_knight_sword | Plano: Espada del caballero | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_executioner_axe | Plano: Hacha del verdugo | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_frost_staff | Plano: Báculo del invierno eterno | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_tempered_sword | Plano: Espada templada | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_cavern_staff | Plano: Báculo de cristal de caverna | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_tempered_axe | Plano: Hacha templada | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_jailer_greatsword | Plano: Mandoble del verdugo | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_dread_blade | Plano: Hoja del Pavor | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_jailer_greatstaff | Plano: Báculo mayor del carcelero | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_bonereaver | Plano: Segadora de huesos | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_runic_staff | Plano: Bastón rúnico de Umbravel | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_gravewarden_blade | Plano: Hoja del guardián | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_requiem_staff | Plano: Báculo del réquiem | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_drowned_trident | Plano: Tridente del ahogado | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_silver_forged_sword | Plano: Espada de plata forjada | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_ecto_staff | Plano: Báculo de ectoplasma | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_blood_mace | Plano: Maza de sangre | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_requiem_axe | Plano: Segur del réquiem | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_shroud_staff | Plano: Cetro del sudario | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_chain_axe | Plano: Hacha de cadenas | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_ash_wand | Plano: Varita de ceniza | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_dukes_rapier | Plano: Estoque de los duques | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_sulfur_greataxe | Plano: Gran hacha de azufre | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_throne_greatsword | Plano: Mandoble del Trono | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_abyss_greatstaff | Plano: Báculo mayor del abismo | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_hellforged_blade | Plano: Hoja forjada en el abismo | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_abyss_scepter | Plano: Cetro del abismo | blueprint (scroll) | mismo icono: bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe, bp_dried_blood_cuirass, bp_silver_plate …; misma forma, otro color (12): parchment, bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring … |
| bp_obsidian_greatblade | Plano: Gran hoja de obsidiana | blueprint_gold (scroll) | mismo icono: bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring, bp_heart_of_belzar, bp_queens_veil …; misma forma, otro color (77): parchment, bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe … |
| bp_brimstone_scepter | Plano: Cetro de azufre forjado | blueprint_gold (scroll) | mismo icono: bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring, bp_heart_of_belzar, bp_queens_veil …; misma forma, otro color (77): parchment, bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe … |
| bp_ignaroth_hammer | Plano: Martillo de Ignaroth | blueprint_gold (scroll) | mismo icono: bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring, bp_heart_of_belzar, bp_queens_veil …; misma forma, otro color (77): parchment, bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe … |
| bp_belzar_chain | Plano: Cadena de Belzar | blueprint_gold (scroll) | mismo icono: bp_demonblood_plate, bp_belzar_broken_crown, bp_heart_of_umbravel, bp_veiled_ring, bp_heart_of_belzar, bp_queens_veil …; misma forma, otro color (77): parchment, bp_shadow_robe, bp_bastion_plate, bp_archmage_robe, bp_shroud_robe … |

Hacen falta: **87** de 87.

## Totales

| Fase | Familia | Nuevos o rediseñados | Objetos |
|---|---|---|---|
| 1 | Comida y bebida | 10 | 10 |
| 1 | Curas | 8 | 10 |
| 2 | Materiales | 39 | 42 |
| 3 | Armaduras | 45 | 46 |
| 3 | Armas y secundarias | 74 | 77 |
| 4 | Joyas | 17 | 17 |
| 4 | Objetos mágicos | 5 | 5 |
| 4 | Otros | 12 | 15 |
| 4 | Otros: bombas | 4 | 4 |
| 4 | Otros: planos | 87 | 87 |

## Decisiones

- 11/12: planos aprobados como pergamino con la miniatura del objeto que fabrica, compuestos por código (fase 4, después de la fase 3).
