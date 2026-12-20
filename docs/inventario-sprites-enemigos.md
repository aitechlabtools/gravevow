# Sprites de enemigos: inventario (paso 0)

20/12. **Fases 1, 2 y 3 integradas el 20/12** (la 3: los 26 humanoides normales). **Fase 4 descartada (20/12):** jefes y élites se quedan con su sprite de siempre, que el usuario prefiere por limpio y nítido (lobo, rata, gusano, sanguijuela y las 10 criaturas no humanoides, con animaciones de ataque, daño y muerte). Estado de partida para el rediseño de los sprites de enemigos (silueta única y fiel a lo que es). Nada implementado aún.

## 1. Cómo están hechos ahora

- **Formato:** no hay imágenes. Todos los enemigos se dibujan por código, píxel a píxel, en `src/shared/art.ts` (clase `Pix`), con colores planos de la paleta `PAL` y un contorno de 1 px oscuro (`p.outline()`). La mazmorra los registra como texturas en `src/game/engine/textures.ts`; el Bestiario, el combate y las fichas usan `monsterUrl(sprite, escala, pose)`.
- **Tres familias, una plantilla cada una:**
  1. **Humanoides** (`drawHumanoid` + `MONSTER_SPECS`): cuadrícula de **20 × 26**. Todos comparten el mismo cuerpo; solo cambian colores y unas piezas: cabeza (`hair`, `hood`, `helmet`, `skull`, `hoodskull`, `crown`, `wizard`), arma, mano izquierda, torso (`tunic`, `shirt`, `mail`, `robe`), capa y costillas.
  2. **Cuadrúpedos** (`drawBeast` + `BEAST_SPECS`): cuadrícula de **24 × 18**. Un único dibujo (rectángulo de cuerpo, cabeza cuadrada, 4 patas y cola) con tres colores y un interruptor `big` (más grande).
  3. **Voladores** (`drawBat` + `FLYER_SPECS`): cuadrícula de **22 × 16**. Un único dibujo de murciélago; el cuervo solo añade pico.
- **Fotogramas:**
  - humanoides: 4 de andar o reposo (balanceo, piernas y brazos), más las poses «ataque» y «daño» en combate;
  - cuadrúpedos: 2 de trote reales (patas alternas, cola); «ataque» es el segundo fotograma y «daño» es el mismo dibujo en rojo;
  - voladores: 3 de aleteo.
  - **Morir:** no hay animación. En la mazmorra el sprite se gira 90° y se oscurece (cadáver); en combate desaparece.
- **Direcciones:** una sola vista frontal (o de perfil en las bestias). Para ir a la izquierda o a la derecha se voltea en horizontal (`setFlipX`). No hay vistas isométricas propias; la espalda solo existe para los aliados.
- **Escala en la mazmorra:** normal ×1, élite ×1,25, jefe ×1,6 y diablillo ×0,85 (`DungeonScene`, al crear el enemigo). Los voladores flotan 10 px.

## 2. Siluetas del Bestiario

`src/game/ui/BestiaryTab.tsx` dibuja la misma imagen de `monsterUrl` con el filtro CSS `brightness(0)` (y opacidad 0,6 si aún no lo has visto). **Se actualizan solas** con cualquier sprite nuevo: no hay que tocar nada.

## 3. Lista de enemigos (60)

Tipos: H = humanoide, NM = no muerto, B = bestia, A = alimaña, V = volador, D = demonio, E = elemental o constructo. «Plantilla» es el dibujo que usa ahora.

| Zona / subzona | Id | Nombre | Tipo | Rango | Plantilla |
|---|---|---|---|---|---|
| Mazmorra | bandit | Bandido saqueador | H | normal | humanoide (capucha, daga) |
| Mazmorra | renegade_archer | Arquero renegado | H | normal | humanoide (capucha, **bastón como arco**) |
| Mazmorra | ossuary_rat | Rata de osario | A | normal | **cuadrúpedo** pequeño |
| Mazmorra | bandit_captain | Capitán de bandidos | H | élite | humanoide (pelo, espada y escudo, capa) |
| Mazmorra | skeleton | Esqueleto guerrero | NM | normal | humanoide (calavera, espada y escudo) |
| Mazmorra | bat | Murciélago cavernario | V | normal | **volador** |
| Mazmorra | ossuary_lord | Señor del Osario | NM | jefe | humanoide (corona, mandoble) |
| Bosque / camino | starving_wolf | Lobo famélico | B | normal | **cuadrúpedo** pequeño |
| Bosque / camino | carrion_crow | Cuervo carroñero | V | normal | **volador** (murciélago con pico) |
| Bosque / camino | mordrek | Mordrek el Desertor | H | jefe | humanoide (= capitán) |
| Castillo | hollow_armor | Armadura hueca | E | normal | humanoide (yelmo, espada y escudo) |
| Castillo | hanged_servant | Criado ahorcado | NM | normal | humanoide (pelo, sin arma) |
| Castillo | fallen_guard_knight | Caballero de la guardia caída | NM | élite | humanoide (yelmo, mandoble) |
| Castillo | burned_seneschal | El Senescal Quemado | NM | jefe | humanoide (corona, maza) |
| Calabozos | torturer | Torturador | H | normal | humanoide (capucha, maza) |
| Calabozos | mad_prisoner | Preso enloquecido | H | normal | humanoide (pelo, sin arma) |
| Calabozos | pit_worm | Gusano de pozo | A | normal | **cuadrúpedo** pequeño |
| Calabozos | executioner | El Verdugo | H | élite | humanoide (capucha, hacha) |
| Osario | bone_colossus | Coloso de huesos | NM | normal | humanoide (calavera, maza) |
| Osario | ossuary_monk | Monje del osario | NM | normal | humanoide (capucha y calavera, bastón) |
| Osario | bone_abbot | El Abad de los Huesos | NM | jefe | humanoide (corona, bastón) |
| Aguas negras | drowned | Ahogado | NM | normal | humanoide (pelo, sin arma) |
| Aguas negras | crypt_leech | Sanguijuela de cripta | A | normal | **cuadrúpedo** pequeño |
| Aguas negras | mourner | Plañidera | NM | normal | humanoide (capucha, túnica) |
| Aguas negras | water_lady | La Dama del Agua | NM | élite | humanoide (pelo, bastón) |
| Aguas negras | black_ferryman | El Barquero de las Aguas Negras | NM | jefe | humanoide (capucha y calavera, mandoble) |
| Cripta | wraith | Espectro lamentador | NM | normal | humanoide (capucha y calavera, túnica) |
| Cripta | ghoul | Necrófago | NM | normal | humanoide (calavera, costillas) |
| Cripta | tomb_guardian | Guardián de tumbas | NM | normal | humanoide (yelmo, hacha y escudo) |
| Cripta | necro_priest | Sacerdote no-muerto | NM | normal | humanoide (capucha y calavera, bastón) |
| Cripta | bone_archer | Arquero de hueso | NM | normal | humanoide (calavera, **bastón como arco**) |
| Cripta | tomb_knight | Caballero del sepulcro | NM | élite | humanoide (yelmo, mandoble) |
| Cripta | veiled_queen | La Reina Velada | NM | jefe | humanoide (corona, bastón) |
| Mausoleo | embalmed_noble | Noble embalsamado | NM | normal | humanoide (corona, espada) |
| Mausoleo | marble_gargoyle | Gárgola de mármol | E | normal | humanoide (yelmo, sin arma) |
| Mausoleo | spectral_duelist | Duelista espectral | NM | élite | humanoide (pelo, espada y daga) |
| Santuario | flame_cultist | Cultista de la Llama | H | normal | humanoide (capucha, daga) |
| Santuario | bleeding_ghoul | Necrófago sangrante | NM | normal | humanoide (= necrófago) |
| Santuario | flayed_penitent | Penitente desollado | H | normal | humanoide (capucha, daga) |
| Santuario | umbral_priest | Sumo sacerdote del Umbral | NM | élite | humanoide (capucha y calavera, bastón) |
| Santuario | vharok | Vharok, Guardián del Umbral | D | jefe | humanoide (yelmo, mandoble) |
| Infierno | ember_imp | Diablillo de brasas | D | normal | humanoide pequeño (×0,85) |
| Infierno | abyss_hound | Can del abismo | B | normal | **cuadrúpedo** grande |
| Infierno | pit_temptress | Tentadora del pozo | D | normal | humanoide (pelo, daga) |
| Infierno | hell_knight | Caballero infernal | D | normal | humanoide (yelmo, espada y escudo) |
| Infierno | sulfur_caller | Invocador de azufre | H | normal | humanoide (capucha, bastón) |
| Infierno | chain_warden | Carcelero de cadenas | D | élite | humanoide (yelmo, maza y escudo) |
| Infierno | belzar | Belzar, Señor de las Cadenas | D | jefe | humanoide (corona, mandoble) |
| Fragua | magma_elemental | Elemental de magma | E | normal | humanoide (calavera) |
| Fragua | obsidian_gargoyle | Gárgola de obsidiana | E | normal | humanoide (= gárgola de mármol) |
| Fragua | hound_master | Domador de canes | H | élite | humanoide (pelo, maza, capa) |
| Fragua | ignaroth | Ignaroth, Señor de la Fragua | D | jefe | humanoide (= domador) |
| Foso | flayer | Desollador | H | normal | humanoide (pelo, hacha) |
| Foso | burning_soul | Alma ardiente | NM | normal | humanoide (capucha y calavera, túnica) |
| Foso | sulfur_beast | La Bestia de Azufre | B | jefe | **cuadrúpedo** grande |
| Trono | pit_lord | Señor del foso | D | normal | humanoide (corona, hacha) |
| Trono | chained_herald | Heraldo encadenado | H | normal | humanoide (capucha, maza) |
| Trono | abyss_spawn | Engendro del abismo | D | normal | **cuadrúpedo** grande |
| Trono | soul_devourer | Devorador de almas | D | normal | humanoide (capucha y calavera, túnica) |
| Trono | belzar_herald | Heraldo de Belzar | D | élite | humanoide (yelmo, espada y escudo) |

(Los nombres de subzona son orientativos; la referencia es `src/core/data/zones/subzoneEnemies.ts`.)

## 4. Quién se parece a quién

Misma silueta (solo cambia el color o una pieza pequeña):

- **Cuadrúpedo único (7):** rata, lobo, gusano y sanguijuela (pequeños); can del abismo, engendro del abismo y Bestia de Azufre (grandes). Es el caso más grave: el gusano y la sanguijuela tienen patas.
- **Volador único (2):** murciélago y cuervo.
- **Humanoides idénticos de silueta:**
  - capitán de bandidos = Mordrek (pelo, espada, escudo y capa);
  - caballero infernal = Heraldo de Belzar; Armadura hueca casi igual (sin capa);
  - criado ahorcado = preso enloquecido = ahogado (pelo, sin arma, camisa);
  - gárgola de mármol = gárgola de obsidiana (y ambas son humanoides con yelmo, no gárgolas);
  - domador de canes = Ignaroth;
  - espectro lamentador = alma ardiente = devorador de almas (capucha y calavera, túnica y capa);
  - necrófago = necrófago sangrante;
  - sacerdote no-muerto = monje del osario; sumo sacerdote del Umbral igual con capa;
  - caballero del sepulcro, caballero de la guardia caída y Vharok (yelmo y mandoble);
  - Señor del Osario, Belzar y Señor del foso (corona y arma grande);
  - torturador ≈ verdugo ≈ heraldo encadenado (capucha, camisa y arma de golpe);
  - bandido ≈ cultista ≈ penitente desollado (capucha y daga).
- **Rasgos que no corresponden:** los arqueros (renegado y de hueso) llevan un bastón, no un arco; el elemental de magma y las gárgolas tienen cuerpo de persona; el coloso de huesos es del tamaño de un esqueleto normal.

## 5. Escala de tamaños propuesta

Alto del sprite en píxeles de la cuadrícula; el humanoide actual mide 26 y se toma como referencia «mediano».

| Tipo | Alto | Ejemplos |
|---|---|---|
| Alimaña pequeña | 8–10 | rata, sanguijuela, gusano (asomando) |
| Volador | 10–12 | murciélago, cuervo |
| Bestia mediana | 14–16 | lobo, can del abismo |
| Humanoide pequeño | 20 | diablillo |
| Humanoide | 26 | bandidos, esqueletos, sacerdotes |
| Humanoide grande / constructo | 30–32 | coloso de huesos, gárgolas, elemental, caballeros élite |
| Jefe | 34–40, en su propia cuadrícula | Bestia de Azufre, Belzar, Reina Velada |

Los multiplicadores de la mazmorra (élite ×1,25, jefe ×1,6) se mantienen. El tamaño real de cada criatura iría en el propio dibujo, no en un multiplicador nuevo.

## 6. Qué habría que revisar si cambia el tamaño

- **Barra de vida y marcas sobre el enemigo:** se colocan a «26 × escala» px sobre los pies (`DungeonScene`, marcador y «?»). Con alturas distintas hay que usar el alto real de cada textura.
- **Cadáver:** hoy se gira 90°. En bestias de perfil quedaría «de pie hacia arriba»; propongo un fotograma propio de «muerto» por familia.
- **Combate:** los voladores ya tienen colocación propia; las bestias más bajas pueden necesitar el mismo ajuste.
- **Bestiario:** la tarjeta calcula la escala por enteros; hay que confirmar que los sprites más anchos (lobo, gusano) caben.
- **Colisiones y casillas:** cada enemigo ocupa una casilla, sea cual sea su dibujo. No cambian.
- **Partidas y progreso:** no cambian ids ni datos, solo el dibujo. Nada que migrar.

## 7. Estimación por fases

| Fase | Qué | Sprites nuevos | Animaciones |
|---|---|---|---|
| 1 | Lobo, rata, gusano y sanguijuela (las alimañas y bestias pequeñas duplicadas) | 4 dibujos nuevos, cada uno con su plantilla | andar (4), ataque, daño, muerto: unos 28 fotogramas |
| 2 | Resto de no humanoides: murciélago, cuervo, can del abismo, engendro del abismo, gárgolas (2), elemental de magma, almas (espectro, alma ardiente, devorador) | 10 | unos 70 fotogramas |
| 3 | Humanoides normales: separar los grupos idénticos (presos, gárgolas aparte, necrófagos, sacerdotes, encapuchados) con piezas nuevas (arco de verdad, cadenas, soga, pelo mojado, postura encorvada, tamaño) | unas 30 variaciones sobre la plantilla humanoide | sobre todo piezas nuevas; la animación base se mantiene |
| 4 | Élites y jefes, incluidos los «Por derrotar»: silueta propia y más grande para cada uno | 15 (8 jefes y 7 élites) | unos 105 fotogramas |

Las fases 1, 2 y 4 son dibujos nuevos completos; la fase 3 amplía la plantilla humanoide con piezas nuevas en lugar de redibujar a cada humanoide desde cero, que es lo que mantiene el estilo.
