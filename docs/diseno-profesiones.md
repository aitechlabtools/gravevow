# Diseño: sistema de oficios (profesiones) — fase 1

Estado: **aprobado el 13/12/2026** (decisiones en la sección 13). **Fase 2 hecha (g304)**: base técnica, pestaña Oficios, nivel de oficio en las recetas y experiencia al picar y fabricar. Ajuste: en cada oficio la receta más baja pide el nivel 1 (Forja de armaduras empezaba en 4). **Fase 3A hecha (g307)**: vetas con nivel de Minería, plantas y hoz (la vende Orik), experiencia de Recolección; sin iconos de herramienta sobre los recursos. **Fase 3B hecha (g308)**: desuello de cadáveres, bestias sin botín, cuchillo inicial (lo vende Garth), herramienta dibujada en la mano en lugar de animaciones y línea «Desollable» en el Bestiario. **Fase 4 hecha (g309)**: herramientas en la Forja con nivel fijo y bombas, brea, pólvora y antorcha en la tienda de Orik. **Fase 5 hecha (g310)**: Cocina con salar carne y 8 platos nuevos (Experto, Maestro y Gran maestro). **Fase 6 hecha (g311)**: Curtiduría con 5 recetas alternativas de cuero desde las pieles de Desuello. **Fase 7 hecha (g312)**: Forja de armaduras con 3 piezas de Gran maestro (yelmo, guanteletes y Égida del Bastión). **Fase 8 hecha (g313)**: Herboristería con 9 pociones nuevas (mayores, Maestro y Gran maestro). **Fase 9 hecha (g314)**: Encantamiento con gemas de la Minería, 10 runas con nivel (2 por rango), grabar con nivel y experiencia, y anillos en el Laboratorio. **Balance 1/2 hecho (g315)**: farol y escudo de madera en la Forja de armaduras; runas con grado según el Encantamiento. **Balance 2/2 hecho (g318)**: recoger da 35 + 4·nivel; 3–5 plantas por mapa; al 50 en unas 64 incursiones (Minería, Desuello) y 76 (Recolección); precios vigilados por las pruebas de economía; tutorial de Oficios actualizado. **Oficios terminados.** No se ha tocado ningún archivo del juego.

Cambios respecto a la primera versión del documento, por decisión de Pau:
- **Nueve oficios**: tres de recolección (**Minería**, **Recolección** y **Desuello**, separados) y seis de fabricación (**Forja de armas**, **Forja de armaduras**, **Curtiduría**, **Encantamiento**, **Herboristería** y **Cocina**). Se muestran en una cuadrícula de 3 × 3.
- **Artefactos desaparece**: Orik y Grizk son comerciantes, sin oficio. Las bombas solo se compran (a Orik).
- Los rangos suben **solos** al llegar a 11, 21, 31 y 41; no hay que visitar al entrenador.
- **Joyería pasa a ser Encantamiento**: la entrena **Eldrin** en su **Laboratorio**, con dos partes: encantar (runas) y crear objetos mágicos.
- Los oficios suben **solo practicando**: minar, recoger plantas, desollar y fabricar (objetos finales y componentes). Mejorar estaciones no da experiencia.
- Las bestias desollables **no sueltan botín**: todo lo suyo sale al desollarlas (los jefes conservan su botín).
- **Cuchillo inicial**: el personaje nuevo empieza con un Cuchillo de desollar; Garth vende más.
- **Interfaz simple**: la pestaña Oficios solo muestra qué oficios hay y cómo vas; las recetas se ven en la estación, y vetas, plantas y criaturas en la mazmorra y el Bestiario.
- Cada receta pide **nivel de oficio** (además del nivel de estación y, si lo pide hoy, el plano).

Maquetas: `mockups/profesiones/index.html`. Todo lo que no existe hoy en el juego va marcado como **Propuesta**.

---

## 0. Análisis de lo que ya existe

### 0.1 Materiales (hoy hay 328 objetos; 50 son materiales)

Datos sacados de `core/data/items.ts`, `core/data/crafting.ts` (materias y componentes), `core/mining.ts`, `config/craftDrops.ts` y `core/data/vendors.ts`.

| Material | Id | Rareza | De dónde sale hoy | Para qué se usa hoy |
|---|---|---|---|---|
| Chatarra | `scrap_metal` | común | cofres (subzonas 1–10), desguace | barras, armas básicas, mejoras de estaciones |
| Retales de cuero | `leather_scrap` | común | lobos y bandidos (45 %), desguace | cuero curtido, empuñaduras, pergamino, estaciones |
| Madera vieja | `old_wood` | común | cofres (1–6), Orik la vende | astas, escudo de madera, brea, antorchas |
| Tela raída | `ragged_cloth` | común | cofres (1–6), enemigos humanos (40 %), Nira | vendas, tela tejida |
| Hierba amarga | `bitter_herb` | común | cofres (1–3), Vesper la vende | poción de vida, hemostático |
| Setas de galería | `cave_mushroom` | común | Garth | pociones, cocina |
| Panal silvestre | `wild_honey` | común | botín de comunes de las subzonas 1–3 | cocina |
| Harina, Leche de cabra, Vino agrio | `flour`, `goat_milk`, `sour_wine` | común | Garth | cocina |
| Pez ciego | `blind_fish` | poco común | botín de la Cripta | cocina |
| Corazón de bestia | `beast_heart` | raro | jefes y élites | cocina (platos de beneficio) |
| Carne en salazón | `salted_meat` | común | Garth | cocina |
| Ala de murciélago | `bat_wing` | común | murciélagos, lobos | pólvora de hueso |
| Polvo de hueso | `bone_dust` | común | esqueletos, ratas, comunes 1–3; Orik | armas, pergamino, tinta, pólvora |
| Hueso antiguo | `ancient_bone` | común | Cripta; Orik (rango 1) | joyas y amuletos de hueso |
| Esquirla arcana | `arcane_shard` | poco común | cofres (1–10), desguace | cristales, pociones de maná |
| Mena de cobre / hierro / plata | `copper_ore`, `iron_ore`, `silver_ore` | común / poco común | **vetas** (pico) | lingotes, llave de la cripta, mejoras de estaciones |
| Esquirla de obsidiana | `obsidian_shard` | poco común | vetas del Infierno, enemigos 7–10, Orik (rango 3) | lingote de obsidiana |
| Azufre | `sulfur` | común | vetas del Infierno, enemigos | lingote de obsidiana, cristales, armas de azufre |
| Sangre de demonio | `demon_blood` | raro | enemigos 7–10, extra de vetas de obsidiana | acero infernal, armas y joyas épicas |
| Plata bendita | `blessed_silver` | poco común | Cripta, extra de vetas de plata, Orik | armas de plata |
| Ectoplasma | `ectoplasm` | poco común | espectros y Cripta | cristal de ectoplasma, armas y joyas de la Cripta |
| Gema de sangre | `blood_gem` | épico (joya) | solo jefes | colección (Grizk) |
| Componentes: Barra de chatarra, Lingotes (cobre, hierro, plata, obsidiana), Acero infernal, Empuñadura, Correa, Asta, Cuero curtido, Cuero ignífugo, Tela tejida, Paño de sudario, Seda de ceniza, Cristales (tallado, ectoplasma, azufre), Pergamino, Tinta rúnica, Brea, Pólvora de hueso | — | común a raro | **se fabrican** | recetas de nivel superior |
| Runas (vampiro, piedra, ermitaño, veloz) | `rune_*` | poco común a raro | Laboratorio | grabar runas en el equipo |

### 0.2 Fabricación que ya existe

- **197 recetas** en `core/data/crafting.ts` (`CRAFT_RECIPES`), repartidas en **7 estaciones** del Bastión (`config/stations.ts`, una por mercader). El Catre (Grizk) no fabrica.

| Estación | Encargado | Recetas | Qué hace |
|---|---|---|---|
| Forja (`forge`) | Maese Brand | 56 | armas, lingotes, llaves, anillos, picos |
| Laboratorio (`alchemy`) | Eldrin | 49 | báculos, reliquias (tomos y orbes), joyas de hueso, pociones, bombas, cristales, runas |
| Curtiduría (`tannery`) | Nira | 43 | yelmos y armaduras ligeras, botas, guantes, mochilas, cuero y tela |
| Forja de armaduras (`armory`) | Valerius | 18 | armaduras, yelmos, guantes y escudos de placas |
| Cocina (`kitchen`) | Garth | 19 | comida y bebida (minijuego de fuego) |
| Banco de trabajo (`bench`) | Orik | 7 | astas, empuñaduras, antorchas, kit de reparación, escudo de madera |
| Rincón de cura (`infirmary`) | Vesper | 5 | vendas, torniquete, férula, hemostático, equipo de cirugía |

- **Nivel de la estación (0–3)**: se mejora pagando materiales y oro al encargado. Da el **tamaño del lote** (5, 10, 20) y la **probabilidad de acabado fino** (una rareza más: 0 %, 10 %, 20 %, +25 % con material fino). Cada receta pide un nivel de estación (1–3).
- **Recetas**: 110 vienen con el nivel de la estación y **87 piden un plano**. Los planos caen de élites (15 %), jefes (40 %) y cofres con cerradura (10 %) de su subzona o las vecinas; los legendarios, solo en las subzonas 8–10. Brand, Valerius y Eldrin venden los planos raros con reputación (`craftDrops.ts`).
- Minijuegos: Cocina (`cooking`) y Forja y Laboratorio (`workshop`).

### 0.3 Mercaderes: qué venden, qué compran y su oficio

Desde el 24/11 cada mercader solo compra lo de su oficio (`docs/plan-venta-oficio.md`).

| Mercader | Vende hoy | Compra | Oficio propuesto | Encaje |
|---|---|---|---|---|
| Hermana Vesper | pociones, vendas, curas, hierba amarga | curas y pociones | Herboristería | bueno: ya tiene el Rincón de cura |
| Garth | comida, bebida, platos de beneficio | comida, bebida, pieles | Cocina | muy bueno: Cocina y minijuego; su texto ya pide pieles y colmillos |
| Nira | cuero, tela, mochilas, ropa ligera | cuero, tela, armadura ligera | Curtiduría | muy bueno: ya tiene la Curtiduría |
| Orik | pico, kit de reparación, hueso, madera | chatarra y piezas | ninguno (decidido) | chatarrero: desguace y venta; pasaría a vender bombas |
| Grizk | sacos de oro, llaves | joyas, reliquias, monedas (×1,25) | ninguno (decidido) | sigue como comprador de joyas y reliquias |
| Maese Brand | armas, báculos | armas | Forja de armas | muy bueno: Forja, repara |
| Valerius | armadura pesada, escudos, seguro | armadura pesada | Forja de armaduras | muy bueno |
| Eldrin | objetos mágicos | reliquias y mágicos | Encantamiento (decidido) | su Laboratorio ya fabrica báculos, joyas, runas y reliquias |

### 0.4 Mazmorra, zonas y dónde poner los recursos

- 3 zonas (Mazmorra, Cripta, Infierno) y **10 subzonas** con niveles de criatura de 1 a 100 (`core/data/subzones.ts`): Afueras 1–10, Bastión en ruinas 10–20, Mazmorras del Bastión 20–30, Osario 30–40, Catacumbas 40–50, Panteón 50–60, Cripta Carmesí 60–70, Puertas del Abismo 70–80, Ríos de Fuego 80–90, Trono de las Cadenas 90–100.
- Generación (`core/dungeonGen.ts`): salas y pasillos; ya coloca **3–5 vetas** por mapa, pegadas a paredes norte u oeste visibles, fuera de la sala de inicio y separadas 4 casillas. Las plantas usarían el mismo método (**Propuesta**: 2–4 por mapa, en suelo junto a paredes, con su propia tabla por subzona).
- Criaturas: cada subzona tiene 4 comunes, una élite y un jefe. Al morir dejan su botín en el sitio (bolsa o cadáver registrable). El desollado se añadiría a ese mismo cadáver.
- **Coincidencia útil**: 10 subzonas / 5 rangos = **2 subzonas por rango**. Rango 1 ↔ subzonas 1–2, rango 2 ↔ 3–4, rango 3 ↔ 5–6, rango 4 ↔ 7–8, rango 5 ↔ 9–10.

### 0.5 Herramientas y ranuras

- Ya existen **Pico de minero** (12 usos, 2,6 s) y **Pico de acero** (30 usos, 1,6 s), categoría `tool`. Van **en la mochila**, no en una ranura: se usa el mejor de la mochila (`bestPick`). Pierden un uso por veta; a 0 usos quedan rotos hasta repararlos (**Maese Brand** repara; el **Kit de reparación** también existe).
- Ranuras de equipo: mano principal, mano secundaria, yelmo, armadura, guantes, botas, anillo y amuleto. No hay ranura de herramienta.
- No existen hoz ni cuchillo de desollar.

### 0.6 Animaciones del personaje

- El héroe se dibuja por código (`shared/art.ts`, `drawHumanoid`): **20 × 26 px**, vista frontal, **4 fotogramas de andar** (0 reposo, 1 y 3 paso, 2 reposo alterno). La izquierda se hace con **espejo** (`setFlipX`). El combate usa la vista de espaldas (`drawHumanoidBack`) con posturas reposo, ataque y herido. Se escala por enteros.
- Para las tres acciones nuevas bastan **4 fotogramas frontales cada una** más el espejo.

### 0.7 Tiempo y turnos

- Explorando, un pulso son 6 s; en combate, una ronda (`plan-beneficios-comida.md`). La expedición dura 12 minutos.
- Las acciones largas usan una **canalización** con barra («Picando… no te muevas»): picar dura lo que el pico (2,6 o 1,6 s); desarmar trampas, 3 s. Moverse la corta. No hay sistema de ruido: los enemigos se mueven igual mientras canalizas.

### 0.8 Menú principal de pestañas

- Componente `kit/PillBar.tsx` (iconos 12×12 de un color en `kit/tabIcons.ts`, a ×2 = 24 px). Hoy hay **8 pestañas**: Jugar, Habilidades, Alijo, Estado, Bastión, Misiones, Bestiario y Atuendos. La que pides llamar «Tienda» hoy se llama **Atuendos**.
- La barra mide el sitio y cambia de modo sola: **completo** (icono y nombre), **justo** (solo la activa con nombre) y **pelado** (solo iconos).

| Dispositivo | Hoy (8) | Con 9 sin tocar nada | Con 9 y la propuesta (medido) |
|---|---|---|---|
| Escritorio 1920 | icono y nombre en línea, 40 px de alto (ratón); ocupan 1219 px | caben: 1364 de 1486 | igual, sin cambios |
| Tableta 1180 | icono encima del nombre, 47 px; 756 de 758 | **no caben** (845 de 758): pasaría a «justo» | caben con nombre (697 de 758): relleno lateral de 12 → 6 px y hueco de 4 px |
| Móvil 844 × 390 | solo iconos y la activa con nombre (lo que pides) | **no cabe la activa con nombre** (500–552 de 499): todas pasan a solo icono | caben (451–497 de 499): inactivas de 44 × 44 justos, 2 px de hueco, activa más compacta (11 px) |

En móvil el caso más justo es Habilidades activa (497 de 499). Si con otras fuentes no cabe, la alternativa es pasar el botón «?» (Guía) a Ajustes en el móvil, que libera 46 px.

### 0.9 Choques con el código actual

1. **Eldrin sin oficio** pero con la estación con más recetas (49). *Resuelto*: su oficio es Encantamiento; las pociones pasan a Herboristería; las bombas, la brea y la pólvora dejan de fabricarse (las vende Orik).
2. **Grizk sin estación**. *Resuelto*: Grizk no tiene oficio; no hace falta estación nueva.
3. **Los anillos se forjan hoy con Brand**. *Resuelto*: pasan a Encantamiento, en el Laboratorio.
4. **Las bestias ya tienen botín** (las de las subzonas 1–3 sueltan monedas antiguas, polvo de hueso, panal, pociones y llaves de la tabla de su subzona; los lobos, además, retales de cuero al 45 %). *Decidido*: las bestias desollables dejan de soltar botín y oro; lo suyo sale solo al desollarlas. Los bandidos siguen soltando cuero (llevan ropa de cuero).
5. Las recetas ya dependen del **nivel de la estación**; el oficio añade un segundo requisito. Hay que explicar bien las dos cosas (la estación mejora el lote y el acabado; el oficio desbloquea y da calidad).
6. **Las vetas ya existen sin nivel**: al meter Minería, la veta de plata pediría nivel 18 y el jugador que hoy la pica dejaría de poder. Se resuelve migrando: en las partidas antiguas Minería empieza en el nivel de las vetas que ya picaba (Propuesta, sección 10).
7. **Planos ya aprendidos** (`profile.blueprints`) se conservan; lo que cambia es que además piden nivel de oficio.
8. El minijuego de la Cocina y el de la Forja y el Laboratorio ya dan calidad; el oficio no debe duplicarlo (sección 5.2).

---

## 1. Resumen

Nueve oficios con niveles 1–50 en cinco rangos de color (los de rareza). **Minería** (pico), **Recolección** (hoz) y **Desuello** (cuchillo) se suben en la mazmorra. Los seis de **fabricación** se suben fabricando en las estaciones del Bastión. El rango sube solo al llegar a 11, 21, 31 y 41. Cada receta pide un nivel de oficio, además del nivel de estación de hoy. Los recursos de cada rango están en las dos subzonas de ese rango. La pestaña nueva, **Oficios** (después de Habilidades), muestra los nueve en una cuadrícula de 3 × 3 con nivel y experiencia.

## 2. Los 9 oficios

| Oficio | Qué hace / produce | Usa | Mercader | Dónde | Se cruza con |
|---|---|---|---|---|---|
| Minería | pica menas, piedras y gemas | pico | — | mazmorra | Forja de armas, Forja de armaduras, Encantamiento |
| Recolección | plantas, setas y panales | hoz | — | mazmorra | Herboristería, Cocina, Encantamiento (tinta) |
| Desuello | pieles, carne y partes de bestias muertas | cuchillo de desollar | — | mazmorra | Curtiduría, Cocina |
| Forja de armas | lingotes, armas, piezas (astas, empuñaduras), llaves, kit de reparación y herramientas (picos, hoces, cuchillos) | menas, lingotes, madera | Maese Brand | Forja (y Banco de trabajo de Orik para las piezas) | Minería; Curtiduría (empuñaduras); da lingotes a Forja de armaduras y Encantamiento |
| Forja de armaduras | armadura pesada, yelmos, guantes y escudos de placas | lingotes, cuero curtido | Valerius | Forja de armaduras | Minería; Forja de armas (lingotes); Curtiduría |
| Curtiduría | cuero, tela, armadura ligera, botas, guantes, mochilas | pieles, retales, tela | Nira | Curtiduría | Desuello (pieles); da correas y cuero a las dos forjas y a Encantamiento |
| Encantamiento | runas; báculos, anillos, amuletos, tomos y orbes; cristales | gemas, lingotes de plata, esquirla arcana, ectoplasma, hueso antiguo | Eldrin | Laboratorio | Minería (gemas); Forja de armas (lingotes); Curtiduría (correas); Recolección (tinta) |
| Herboristería | pociones, curas, ungüentos, vendas | plantas, setas, agua, tela | Hermana Vesper | Rincón de cura | Recolección (plantas); Curtiduría (correas) |
| Cocina | comida y bebida, también la de beneficios | carne, setas, plantas, harina, pescado | Garth | Cocina | Desuello (carne); Recolección (plantas y setas) |

**Las estaciones no cambian.** Cada receta se sigue fabricando donde se fabrica hoy; lo nuevo es a qué oficio da experiencia y qué nivel de oficio pide. Por eso las piezas del Banco de trabajo de Orik (astas, empuñaduras, kit de reparación) siguen en su banco, pero cuentan para Forja de armas.

Dependencias: las flechas indican «da material a».

```
Minería ────► Forja de armas ──► (lingotes) ──► Forja de armaduras
   │               │                               ▲
   │               └──► (lingotes) ──► Encantamiento ◄── (correas) ── Curtiduría ◄── Desuello (pieles)
   └──► (gemas) ──────────────────────► Encantamiento                     │
Recolección ──► Herboristería, Cocina                                       └──► (cuero) ──► las dos forjas
Desuello ─────► Cocina (carne)
```

**Encantamiento (decidido): dos partes.**
1. **Encantar**: fabricar runas y grabarlas en armas, armaduras y amuletos para darles un atributo especial. Ya existe el **Atril rúnico** (Laboratorio nivel 3, `core/runes.ts`, `data/runes.ts`): 4 runas (vampiro, piedra, ermitaño, veloz), huecos según rareza (1 común y poco común, 2 raro y épico, 0 legendario), la runa nueva sustituye a la vieja y no suben el precio de venta.
   - **Propuesta**: unas 2 runas nuevas por rango, cada una con su nivel de oficio (Aprendiz: piedra, ermitaño · Oficial: veloz, daño · Experto: vampiro, crítico · Maestro: resistencia al fuego, espinas · Gran maestro: runas con material de jefe).
   - **Propuesta**: el nivel del oficio mejora un poco la runa (p. ej. piedra +2 → +3), sin superar los atributos del botín; el Atril se abre con el oficio, no solo con el nivel 3 del Laboratorio.
   - Grabar da la misma experiencia que fabricar la runa, no más.
2. **Crear objetos mágicos**: báculos, varitas y cetros; anillos y amuletos; tomos, grimorios y orbes (45 recetas que ya existen). En la primera versión no se añaden objetos nuevos, solo runas.

**Laboratorio de Eldrin (decidido):** es la estación de **Encantamiento**. Se queda con báculos, joyas, reliquias, cristales y runas, y recibe los anillos de la Forja. Las pociones pasan a Herboristería. Las bombas, la brea y la pólvora dejan de fabricarse: las vende Orik. **Grizk** no tiene oficio: sigue comprando joyas, reliquias y monedas mejor que nadie, así que es a quien se venden las piezas de Encantamiento.

## 3. Progresión

### 3.1 Curva (Propuesta)

Experiencia para pasar del nivel *n* al *n+1* = **30 + 1,2 × n^1,84** (redondeado). Pensada para que cada rango cueste más o menos lo mismo que bajar sus dos subzonas.

| Nivel → siguiente | Experiencia | Acumulada | Nivel → siguiente | Experiencia | Acumulada |
|---|---|---|---|---|---|
| 1 → 2 | 31 | 31 | 26 → 27 | 512 | 5430 |
| 2 → 3 | 34 | 65 | 27 → 28 | 546 | 5976 |
| 3 → 4 | 39 | 104 | 28 → 29 | 582 | 6558 |
| 4 → 5 | 45 | 149 | 29 → 30 | 619 | 7177 |
| 5 → 6 | 53 | 202 | 30 → 31 | 657 | 7834 |
| 6 → 7 | 62 | 264 | 31 → 32 | 696 | 8530 |
| 7 → 8 | 73 | 337 | 32 → 33 | 736 | 9266 |
| 8 → 9 | 85 | 422 | 33 → 34 | 777 | 10043 |
| 9 → 10 | 98 | 520 | 34 → 35 | 819 | 10862 |
| 10 → 11 | 113 | 633 | 35 → 36 | 862 | 11724 |
| 11 → 12 | 129 | 762 | 36 → 37 | 907 | 12631 |
| 12 → 13 | 146 | 908 | 37 → 38 | 952 | 13583 |
| 13 → 14 | 165 | 1073 | 38 → 39 | 998 | 14581 |
| 14 → 15 | 184 | 1257 | 39 → 40 | 1046 | 15627 |
| 15 → 16 | 205 | 1462 | 40 → 41 | 1094 | 16721 |
| 16 → 17 | 227 | 1689 | 41 → 42 | 1144 | 17865 |
| 17 → 18 | 250 | 1939 | 42 → 43 | 1194 | 19059 |
| 18 → 19 | 275 | 2214 | 43 → 44 | 1246 | 20305 |
| 19 → 20 | 300 | 2514 | 44 → 45 | 1298 | 21603 |
| 20 → 21 | 327 | 2841 | 45 → 46 | 1352 | 22955 |
| 21 → 22 | 355 | 3196 | 46 → 47 | 1406 | 24361 |
| 22 → 23 | 384 | 3580 | 47 → 48 | 1462 | 25823 |
| 23 → 24 | 414 | 3994 | 48 → 49 | 1518 | 27341 |
| 24 → 25 | 446 | 4440 | 49 → 50 | 1576 | 28917 |
| 25 → 26 | 478 | 4918 | — | — | — |

Total de 1 a 50: **28917**. Por rango: Aprendiz 633, Oficial 2208, Experto 4993, Maestro 8887, Gran maestro 12196.

### 3.2 Experiencia por acción (Propuesta)

- **Recoger** (picar una veta, cortar una planta, desollar): **25 + 3 × nivel del recurso**. Una veta de cobre (nivel 1) da 28; una de azufre (34), 127.
- **Fabricar**: **10 + 2 × nivel de la receta** por unidad, ×1,5 si es un objeto equipable. Los componentes (lingotes, cuero curtido…) cuentan igual. En lote se cobra por unidad.
- **Primera vez** que recoges un recurso o fabricas una receta: **×2** (decidido; anima a probar cosas nuevas). Se avisa: «¡Primera vez! +56 de experiencia».
- **Minijuegos** (Cocina, Forja): resultado bueno +25 %, malo −25 %.

### 3.3 Dificultad por color (Propuesta)

Diferencia entre tu nivel y el del recurso o la receta:

| Color | Cuándo | Experiencia |
|---|---|---|
| Naranja | tu nivel ≤ nivel del recurso + 2 | 100 % |
| Amarillo | 3 a 7 niveles por encima | 75 % |
| Verde | 8 a 12 por encima | 35 % |
| Gris | 13 o más por encima | 0 % (se puede hacer, no sube) |

El color se ve en la lista de la pestaña y en el aviso al acercarte al recurso. Los colores de dificultad son distintos de los de rango: van en el número del nivel, no en el marco.

### 3.4 Pasar de rango (decidido)

- En los **nueve oficios** el rango cambia **solo** al llegar a 11, 21, 31 y 41.
- Se sube **solo practicando**: picando vetas, recogiendo plantas, desollando y fabricando, tanto objetos finales como componentes (lingotes, cuero curtido, empuñaduras, tinta…). Mejorar estaciones no da experiencia.
- La experiencia **no se para** nunca. No hay prueba, ni pago, ni visita al entrenador.
- Los entrenadores siguen importando: venden las recetas de su oficio y las herramientas, y su reputación desbloquea los planos raros (como hoy).

### 3.5 Tiempo estimado (Propuesta)

Con 3–5 vetas por mapa (hoy) y 2–4 plantas y 3–6 criaturas desollables (Propuesta):

| Rango | Minería (incursiones) | Recolección o Desuello (incursiones) | Un oficio de fabricación |
|---|---|---|---|
| Aprendiz | 4–5 | 3–4 | 30–40 unidades (6–8 lotes de 5) |
| Oficial | unas 8 | unas 6 | unas 60 unidades |
| Experto | unas 12 | unas 9 | unas 90 unidades |
| Maestro | unas 17 | unas 13 | unas 120 unidades |
| Gran maestro | unas 19 | unas 15 | unas 140 unidades |

Una incursión dura hasta 12 minutos. Subir Minería al 50 son unas 60 incursiones, más o menos lo que se tarda en bajar a las subzonas 9–10. La fabricación depende de los materiales: los lotes hacen que el ritmo lo marque la recolección, no los clics.

## 4. Recolección

### 4.1 Menas (Minería)

| Rango | Nivel | Recurso | Subzonas | Da | Estado |
|---|---|---|---|---|---|
| Aprendiz | 1 | Veta de cobre | 1–2 | Mena de cobre ×2–4 | existe (sin nivel) |
| Aprendiz | 6 | Veta de hierro | 1–3 | Mena de hierro ×1–3; 15 % Moneda antigua | existe |
| Oficial | 12 | Geoda de cuarzo | 3–4 | Cuarzo turbio ×1–2 (gema) | **Propuesta** |
| Oficial | 18 | Veta de plata | 4–5 | Mena de plata ×1–3; 20 % Plata bendita | existe |
| Experto | 24 | Geoda de amatista | 5–6 | Amatista ×1 | **Propuesta** |
| Maestro | 31 | Veta de obsidiana | 7–8 | Esquirla de obsidiana ×1–2; 10 % Sangre de demonio | existe |
| Maestro | 34 | Veta de azufre | 7–8 | Azufre ×2–3 | existe |
| Gran maestro | 44 | Veta sangrante | 9–10 | Gema de sangre ×1 (hoy solo de jefes) | **Propuesta** |

### 4.2 Plantas y setas (Recolección, con hoz)

| Rango | Nivel | Recurso | Subzonas | Da | Estado |
|---|---|---|---|---|---|
| Aprendiz | 1 | Mata de hierba amarga | 1–3 | Hierba amarga ×1–2 | el material existe; la planta es **Propuesta** |
| Aprendiz | 3 | Corro de setas de galería | 1–3 | Setas de galería ×2–3 | ídem |
| Aprendiz | 8 | Panal en la grieta | 2–3 | Panal silvestre ×1 | ídem |
| Oficial | 15 | Musgo de osario | 4–5 | Musgo de osario ×1–2 | **Propuesta** |
| Experto | 24 | Lirio de tumba | 5–6 | Lirio de tumba ×1 | **Propuesta** |
| Maestro | 36 | Raíz de azufre | 7–8 | Raíz de azufre ×1 | **Propuesta** |
| Gran maestro | 45 | Flor de ceniza | 9–10 | Flor de ceniza ×1 | **Propuesta** |

### 4.3 Criaturas desollables (Desuello, con cuchillo; enlazadas al Bestiario)

Solo bestias, no humanos ni no muertos. **Decidido: las bestias desollables no sueltan botín ni oro al morir**; todo lo suyo sale **al desollarlas**. Los **jefes** (La Bestia de Azufre) conservan su botín de jefe y además se pueden desollar. Cada cadáver se desuella una vez.

- Lo que hoy cae de esas bestias por la tabla de su subzona (monedas antiguas, panal, pociones, llaves…) deja de caer de ellas; sigue saliendo de cofres y de las demás criaturas.
- **Para no dejar sin nada a quien empieza** (decidido): el personaje nuevo empieza con un **Cuchillo de desollar** en la mochila, y Garth lo vende barato. Sin cuchillo, matar un lobo no da nada; el aviso lo explica. Las partidas antiguas reciben uno al cargar (Propuesta).

| Rango | Nivel | Criatura (Bestiario) | Subzona | Da | Estado |
|---|---|---|---|---|---|
| Aprendiz | 1 | Lobo famélico | 1 | Retales de cuero ×1–2 · Carne cruda · a veces Colmillo (Propuesta) | criatura y retales existen; carne y colmillo son **Propuesta** |
| Aprendiz | 2 | Cuervo carroñero | 1 | Plumas | **Propuesta** |
| Aprendiz | 5 | Murciélago cavernario | 2 | Ala de murciélago ×1–2 | existe (hoy cae del botín; pasa a desollar) |
| Oficial | 11 | Rata de osario | 3 | Piel de rata | **Propuesta** |
| Oficial | 16 | Gusano de pozo | 3 | Mucosa de gusano | **Propuesta** |
| Experto | 25 | Sanguijuela de cripta | 5 | Piel viscosa | **Propuesta** |
| Maestro | 33 | Can del abismo | 8 | Piel de can infernal | **Propuesta** |
| Maestro | 36 | Diablillo de brasas | 7 | Escamas de brasa | **Propuesta** |
| Gran maestro | 45 | La Bestia de Azufre (jefe) | 9 | Pellejo de azufre + Corazón de bestia | **Propuesta** |

En el Bestiario, cada criatura desollable lleva una línea «Desollable · Desuello N · da …» (ver maqueta).

### 4.4 Herramientas (Propuesta; el pico ya existe)

| Herramienta | Calidad | Usos | Velocidad | Dónde se consigue |
|---|---|---|---|---|
| Pico de minero | común | 12 | 2,6 s | Orik (existe) |
| Pico de acero | poco común | 30 | 1,6 s | Orik, rango 2 (existe); Forja de armas 15 |
| Pico de obsidiana | raro | 60 | 1,2 s | Forja de armas 32 (**Propuesta**) |
| Hoz oxidada / de hierro / de plata | común / poco común / raro | 15 / 40 / 70 | 2,0 / 1,5 / 1,1 s | Vesper vende la primera; Forja de armas 8 y 25 |
| Cuchillo de desollar / de acero / de obsidiana | común / poco común / raro | 15 / 40 / 70 | 3,0 / 2,2 / 1,6 s | Garth vende el primero; Forja de armas 6 y 30 |

- La calidad **no** decide qué puedes recoger (eso lo pone el nivel del oficio): solo la velocidad y los usos. Así una herramienta rota nunca te deja sin oficio, solo más lento.
- **Durabilidad**: un uso por acción, como el pico de hoy. A 0 usos queda rota en la mochila. Se repara con **Maese Brand** (servicio Reparar) o con el **Kit de reparación**.
- **Van en la mochila**, sin ranura nueva, como el pico de hoy: se usa la mejor que lleves. Ocupan una casilla (dilema de espacio con el botín, que es lo que pide un juego de extracción).

### 4.5 Coste de recoger en la mazmorra (Propuesta)

- **Tiempo**: una canalización como la de picar, con barra: lo que diga la herramienta (1,1–3,0 s). No cuesta pulsos extra.
- **Ruido**: no hay sistema de ruido y no lo inventaría ahora. Mientras canalizas, el mundo sigue: si un enemigo te ve, viene. Opcional para más adelante: picar se oye (las criaturas a 6 casillas se giran).
- **Interrupción**: moverse, que te ataquen o abrir un menú corta la canalización. No se gasta uso ni se recoge nada; se puede volver a intentar.
- **Cuántos**: cada veta, planta o cadáver, una vez por mapa.

### 4.6 Al morir

Se sigue la regla de extracción (`core/expedition.ts`): **lo recogido va a la mochila y se pierde si mueres**; se guarda si extraes o lo pones en el **bolsillo seguro**. Las herramientas en la mochila también se pierden; el **seguro** cubre solo lo equipado, como ahora. **La experiencia del oficio se conserva siempre**, igual que la del personaje.

## 5. Fabricación

### 5.1 Recetas por oficio

Las tablas completas, sacadas del juego con su nivel propuesto, están en el **Anexo A**. Resumen:

| Oficio | Aprendiz | Oficial | Experto | Maestro | Gran maestro | Total |
|---|---|---|---|---|---|---|
| Forja de armas | 23 | 11 | 9 | 5 | 4 | 52 |
| Forja de armaduras | 6 | 5 | 1 | 6 | 0 | 18 |
| Curtiduría | 18 | 7 | 8 | 7 | 3 | 43 |
| Encantamiento | 14 | 11 | 9 | 4 | 7 | 45 |
| Herboristería | 7 | 2 | 1 | 0 | 0 | 10 |
| Cocina | 7 | 7 | 5 | 0 | 0 | 19 |
| Sin oficio (se dejan de fabricar; las vende Orik) | 6 | 1 | 2 | 0 | 1 | 10 |

Las 10 recetas sin oficio son bombas, brea, pólvora, antorcha, farol y escudo de madera. **Decidido**: las bombas, la brea y la antorcha pasan a la tienda de Orik; el Farol del barquero (raro) y el escudo de madera se pueden seguir fabricando en el Banco de Orik sin dar experiencia (o quitarlos), a decidir en la fase de balance.

- **Nivel de cada receta (Propuesta)**: el del objeto entre 2 (los objetos van del 1 al 100; los oficios, del 1 al 50). Los que no tienen nivel (lingotes, pociones, comida) toman el nivel 1, 12 o 24 según pidan una estación de nivel 1, 2 o 3.
- **Huecos**: Herboristería y Cocina no tienen nada para los rangos Maestro y Gran maestro, y Forja de armaduras nada en Gran maestro. Hay que llenarlos con recetas nuevas, usando los materiales nuevos de Recolección y Minería.
- **Primera versión (decidido)**: las **187 recetas** que ya existen con oficio, más **3 por rango vacío**: unas 15 nuevas (Herboristería, Cocina y Forja de armaduras).
- **Requisitos de una receta**: nivel de oficio (nuevo) + nivel de estación (como hoy) + plano (solo las que lo piden hoy) + materiales. El nivel de personaje sigue siendo el requisito para **equipar** el objeto, no para fabricarlo. No se crean objetos de equipo nuevos; las recetas nuevas son consumibles (pociones, platos, bombas, trampas) y gemas talladas.

### 5.2 Cómo se consiguen las recetas (Propuesta)

| Vía | Qué | Cuánto |
|---|---|---|
| Al subir de nivel | las 110 recetas que hoy vienen con el nivel de la estación | unas 6 de cada 10 |
| Entrenador | los planos raros que ya venden Brand, Valerius y Eldrin, más los de Nira, Vesper, Garth y Orik | unas 2–3 de cada 10 |
| Botín | los planos épicos y legendarios: élites, jefes y cofres con cerradura (como ahora) | unas 1–2 de cada 10 |

### 5.3 Calidad

- Se suma al **acabado fino** que ya existe (nivel de estación y material fino). El oficio añade **+1 % por cada nivel que tengas por encima del de la receta, hasta +15 %**.
- El tope de rareza no cambia (`fineCap`): lo legendario solo sale de su propio plano.
- Los minijuegos (Cocina y Forja) siguen dando su calidad; el oficio solo da experiencia extra por un buen resultado (sección 3.2), para no duplicar el efecto.

### 5.4 Tiempo y estaciones

- Fabricar sigue siendo **inmediato**, con los minijuegos donde ya existen. No se añade espera.
- Las **mejoras de estación** siguen haciendo lo de hoy (lote y acabado fino) y siguen siendo requisito de las recetas de nivel 2 y 3. El oficio no sustituye a la estación: piden las dos cosas.

## 6. Economía

- **Los mercaderes siguen vendiendo** lo básico de su oficio, las herramientas de calidad común y poco común, y los planos raros (con reputación).
- **Solo se consigue fabricando o en la mazmorra**: lo épico y legendario (como hoy); las herramientas raras; las gemas talladas; los consumibles de los rangos Maestro y Gran maestro.
- **Precios**: no cambian las fórmulas (`valor × 0,1 × 0,4`, especialista +10 %). Los materiales recogidos tienen poco valor de venta, así que vender materia prima no da mucho; venderla fabricada, algo más.
- **Riesgos y cómo evitarlos**:
  1. *Inflación de material*: recoger añade mucha materia. Solución: rendimientos bajos (los de la tabla) y un uso de herramienta por acción.
  2. *Fabricar para vender*: que fabricar y vender sea más rentable que bajar. Solución: comprobar en pruebas que el valor de venta de lo fabricado nunca supere el coste de sus materiales comprados.
  3. *Equipo fabricado mejor que el botín*: el nivel del oficio (50) va por detrás del de las criaturas (100) a la mitad; los objetos siguen pidiendo su nivel de personaje.
  4. *Romper lo que ya funciona*: las bestias dejan de soltar botín. El cuero sigue saliendo de bandidos y desguace, y desollar da más que antes, así que el total de cuero no baja; el oro y las monedas de las bestias se compensan subiendo un poco el de los cofres de las subzonas 1–3 (se mide en la fase de balance).
- Las pruebas de economía que ya existen (por ejemplo `tests/gold.test.ts` y `tests/sellRoutes.test.ts`) se amplían con estas comprobaciones en la fase final.

## 7. Interfaz

### 7.1 Pestaña nueva

- **Nombre: «Oficios»** (recomendado). Tiene 7 letras frente a 11 («Profesiones»): ahorra unos 40 px en tableta y móvil y queda mejor en un mundo medieval. Además el juego ya dice «oficio» («venta por oficio», «te compro lo de mi oficio»).
- **Icono** (12×12, un color, como el resto): martillo y pico cruzados. Está en las maquetas; es provisional, como los demás iconos.
- **Orden**: Jugar, Habilidades, **Oficios**, Alijo, Estado, Bastión, Misiones, Bestiario, Atuendos (la que llamas «Tienda»).
- **Escritorio**: sin cambios; caben las 9 con icono y nombre.
- **Tableta**: icono encima del nombre, con menos relleno: 6 px a cada lado en vez de 12, y 4 px entre pestañas.
- **Móvil horizontal**: tu preferencia (solo iconos, nombre en la activa). Las inactivas miden 44 × 44 exactos, hay 2 px entre pestañas y la activa va a 11 px. Cabe con cualquier pestaña activa; en Habilidades quedan 2 px de margen.
- Ninguna pestaña táctil baja de 44 × 44 y no hay desplazamiento lateral (medido en las maquetas). En escritorio las pestañas miden 40 px de alto, igual que ahora (son para ratón).

### 7.2 Pantalla de Oficios (decidido)

Solo responde a «qué oficios hay y cómo voy en cada uno».

- **Cuadrícula de 3 × 3 a pantalla completa**, sin títulos de grupo: la primera fila es Minería, Recolección y Desuello; las otras dos, los seis de fabricación.
- **Cada casilla**, alineada a la izquierda: icono grande con el marco del color del rango; nombre; «Nivel N» (color del rango) a la izquierda y la experiencia «X/X» a la derecha; barra del color del rango.
- **Al tocarla** (o pasar el ratón): recuadro con el rango, la experiencia que falta, **lo siguiente que desbloqueas** («Siguiente: nivel 15 · Veta de plata») y dónde se practica («En la mazmorra, con pico», «Forja de Brand»). En móvil la casilla se da la vuelta y muestra esos datos en su sitio.
- **No hay pantallas de detalle**: las recetas se ven en la estación; vetas, plantas y criaturas, en la mazmorra (al acercarte) y en el Bestiario (línea «Desollable»).
- Medidas: no desplaza en ningún dispositivo; en móvil, casillas de unos 100 px de alto.

### 7.3 Recoger en la mazmorra

- **Indicador sobre el recurso**: el icono de la herramienta (pico, hoz o cuchillo) flotando encima. Va en dorado si puedes recogerlo y en gris si te falta algo. Se distingue del «!» de las misiones por la forma.
- **Usar**: con ratón, el aviso de siempre con la tecla E («Picar: Veta de cobre»); en táctil, encima del botón Usar.
- **Barra de canalización**: la misma de picar o del portal: «Picando la veta de cobre… no te muevas».
- **Si falta algo**, el aviso de interacción lo dice («Veta de plata · Necesitas Minería 18») y al pulsar Usar sale un aviso que dice exactamente qué falta y dónde conseguirlo:
  - «Necesitas Minería 18 para picar la veta de plata. Tienes 14.»
  - «Necesitas un pico. Lo vende Orik.»
  - «Necesitas un cuchillo de desollar. Lo vende Garth.»

### 7.4 Fabricar en las estaciones

- La estación sigue como hoy (Bastión → mercader → Estación). Arriba, una barra con el oficio, su nivel y su experiencia. Cada receta lleva una etiqueta «Oficio N» con el nivel que pide: verde si lo tienes, rojo si no. La ficha de la receta añade la experiencia que da.
- Al fabricar, aviso «+28 de experiencia de Forja de armas», y la barra del oficio sube en la propia estación.

### 7.5 Avisos

- **Subida de nivel**: aviso corto del color del rango, con el icono del oficio y qué desbloquea («Minería sube a nivel 11. Ya puedes picar geodas de cuarzo.»).
- **Nuevo rango** (automático, igual en los nueve): aviso más grande del color del rango nuevo, con lo que se abre («Forja de armas: ¡ya eres Oficial! Se abren 8 recetas nuevas.»).
- **Primera vez**: «¡Primera vez! +56 de experiencia» junto al aviso normal.

## 8. Animaciones nuevas (Propuesta)

Mismo formato que andar: héroe de 20×26 px dibujado por código, **4 fotogramas, vista frontal**, y el otro lado con espejo. No hace falta vista de espaldas (solo se usa en combate).

| Acción | Fotogramas | Reutiliza | Nuevo |
|---|---|---|---|
| Minar | 1 alza · 2 arriba · 3 golpe (cuerpo −1 px) · 4 rebote | cuerpo de reposo y anclas de mano (`sheetAnchor`) | brazos por encima de la cabeza; pico (12×8) en 3 ángulos |
| Recolectar | 1 se agacha · 2 hoz atrás · 3 corte · 4 recoge | piernas de paso (fotograma 1) para agacharse | postura agachada (−2 px); hoz (8×8) |
| Desollar | 1 se arrodilla · 2 cuchillo arriba · 3 corte · 4 tira | torso de reposo | rodilla en el suelo (−3/−4 px); cuchillo (6×6) |

A 6 fotogramas por segundo, en bucle mientras dura la canalización; el golpe del fotograma 3 coincide con la sacudida de cámara que ya hace picar. Bocetos en las maquetas.

## 9. Sprites y contenido nuevo (estimación)

Siguiendo el plan de sprites únicos (`docs/sprites-unicos-inventario.md`: cada objeto, su dibujo):

| Qué | Cuántos | Nota |
|---|---|---|
| Recursos en el mapa: geodas y veta sangrante | 3 | las 5 vetas de hoy ya existen |
| Plantas en el mapa | 7 | |
| Cadáver desollado (variante) | 1 genérico + tinte | se reutiliza el sprite de la criatura volteado |
| Herramientas (iconos) | 7 | 1 pico, 3 hoces, 3 cuchillos |
| Herramienta en la mano (para animar) | 3 | pico, hoz, cuchillo |
| Materiales nuevos | unos 14 | gemas, plantas, pieles y carne |
| Resultados de recetas nuevas | unos 27 | consumibles y gemas talladas |
| Iconos de oficio | 9 | 12×12, un color; provisionales en las maquetas (Desuello: cuchillo; Encantamiento: anillo con gema) |
| Icono de la pestaña | 1 | martillo y pico; en las maquetas |
| Indicadores de herramienta sobre el recurso | 3 | los mismos iconos con contorno |
| Insignias de rango | 0 | se usan los colores de rareza |
| Fotogramas de animación | 12 | 3 acciones × 4 |
| **Total** | **unos 90** | |

## 10. Guardado (Propuesta)

- Nuevo campo opcional en cada personaje (`Profile`): `crafts?: Record<OficioId, { level: number; xp: number }>` (el rango sale del nivel) y `craftSeen?: string[]` (recursos y recetas ya hechos, para el ×2 de la primera vez).
- `migrateProfile` lo rellena si falta: todo en nivel 1, rango Aprendiz. No hace falta subir `SAVE_VERSION`; las partidas antiguas cargan igual.
- **Excepción para no quitar nada a quien ya juega** (Propuesta):
  - Minería empieza en el nivel mínimo de la veta más alta que ya hayas picado; si no se sabe, en el nivel de la mejor veta de la zona más honda a la que hayas bajado.
  - Cada oficio de fabricación empieza en el nivel de la receta más alta que ya puedas hacer: estación y planos aprendidos.
- Los planos aprendidos (`profile.blueprints`) y los niveles de estación no se tocan.

## 11. Tutoriales (en esta fase solo se analizan)

Hacen falta, con el sistema de mini tutoriales que ya existe (`core/data/tutorials.ts`, disparadores por evento):

1. Primera visita a la pestaña Oficios (`tab:crafts`): los nueve oficios, cómo se suben (practicando) y los colores de rango.
2. Primera veta, planta o criatura desollable a la vista: qué herramienta hace falta.
3. Primera vez sin herramienta o sin nivel: dónde comprarla o qué nivel pedir.
4. Primera subida de nivel de un oficio.
5. Primer cambio de rango.
6. Primera fabricación con experiencia de oficio (en la estación).
7. Ajustar los que hablan de picar y de estaciones: `exp.*` de minería y `bastion.can-craft`; y los textos de estación de `STATION_FIRST_RECIPE`.

## 12. Plan por fases (Propuesta)

| Fase | Alcance | Esfuerzo |
|---|---|---|
| 2 | Base técnica: niveles, experiencia (×2 la primera vez), colores, rangos automáticos y guardado con migración; pestaña Oficios con el reajuste del menú (tableta y móvil); pantalla 3 × 3 con recuadro; barra del oficio y nivel de oficio en las estaciones; avisos de nivel y de rango. Sin contenido nuevo. | medio (2–3 entregas) |
| 3 | Recolección en la mazmorra: Minería con nivel en las vetas; hoz y cuchillo (y cuchillo inicial); plantas en el mapa; desollar cadáveres (bestias sin botín); tres animaciones; indicadores y avisos; Bestiario con «Desollable». | alto (3–4 entregas) |
| 4 | Forja de armas: recetas con nivel (incluidas las piezas del Banco de Orik); hoces, cuchillos y pico de obsidiana; bombas a la tienda de Orik. | medio |
| 5 | Cocina: carne de Desuello, plantas; platos para los huecos. | medio |
| 6 | Curtiduría: pieles de Desuello. | medio |
| 7 | Forja de armaduras y recetas para su hueco. | bajo |
| 8 | Herboristería: plantas nuevas, pociones Maestro y Gran maestro. | medio |
| 9 | Encantamiento: anillos desde la Forja, gemas, runas nuevas por rango y Atril rúnico ligado al oficio. | medio-alto |
| Final | Balance (curva, rendimientos, precios), pruebas de economía y tutoriales. | medio |

**Orden de fabricación y por qué**:
1. Forja de armas: muchas recetas (52), usa la Minería de la fase 3, tiene minijuego y fabrica las herramientas nuevas.
2. Cocina: minijuego hecho y beneficios recién terminados; usa carne y plantas.
3. Curtiduría: depende de Desuello y alimenta a las forjas.
4. Forja de armaduras: pocas recetas y depende de las anteriores.
5. Herboristería: necesita plantas nuevas para llenar huecos.
6. Encantamiento: el último, porque necesita las gemas nuevas de Minería y recibe recetas de la Forja.

## 13. Decisiones tomadas (13/12/2026)

1. La pestaña se llama **Oficios**.
2. Los oficios suben **solo practicando** (minar, recoger plantas, desollar y fabricar, también componentes); el rango cambia solo en 11, 21, 31 y 41. Mejorar estaciones no da experiencia.
3. **Nueve oficios**: Minería, Recolección y Desuello; Forja de armas, Forja de armaduras, Curtiduría, Encantamiento, Herboristería y Cocina. **Artefactos no existe**: las bombas se compran a Orik.
4. **Encantamiento** lo entrena **Eldrin** en su **Laboratorio**, con dos partes: encantar (runas) y crear objetos mágicos (báculos, anillos, amuletos, tomos y orbes).
5. No hay estación nueva. Grizk y Orik no tienen oficio.
6. Las herramientas van **en la mochila**; su calidad solo cambia **velocidad y usos**.
7. Las bestias desollables **no sueltan botín**: todo sale al desollarlas (los jefes conservan su botín). Los bandidos siguen soltando cuero.
8. Partidas antiguas: los oficios empiezan en el nivel de lo que ya hacías.
9. Recoger no hace ruido en la primera versión.
10. Primera versión: las 187 recetas de hoy con oficio, más unas 15 nuevas para llenar huecos.
11. La primera hoz la vende **Vesper**; el cuchillo, **Garth**, y el personaje nuevo **empieza con uno**.
12. La primera vez que recoges o fabricas algo da **experiencia doble**.
13. Cada receta pide **nivel de oficio**, además del nivel de estación y del plano (si lo pide hoy). El nivel de personaje sigue siendo para equipar.
14. **Interfaz**: Oficios en 3 × 3 con nivel y «X/X», recuadro al tocar, sin pantallas de detalle.
15. Recetas sin oficio: bombas, brea, pólvora y antorcha las vende Orik; Farol del barquero y escudo de madera se deciden en la fase de balance.

Tutoriales: revisados, sin cambios.

---

## Anexo A. Recetas que ya existen, asignadas a su oficio (Propuesta de nivel)

Generado desde `CRAFT_RECIPES`: rareza y materiales tal como están en el juego. «Nivel» = nivel de oficio propuesto. «Plano» = hoy pide plano (botín o entrenador). La estación no cambia.

#### Forja de armas — 52 recetas que ya existen

| Rango | Nivel (propuesta) | Resultado | Rareza | Materiales | Estación hoy | Cómo se consigue |
|---|---|---|---|---|---|---|
| Aprendiz | 1 | Asta | común | 2×Madera vieja | Banco de trabajo (nivel 1) | Nivel |
| Aprendiz | 1 | Barra de chatarra | común | 2×Chatarra | Forja (nivel 1) | Nivel |
| Aprendiz | 1 | Daga afilada | común | 2×Barra de chatarra, 1×Empuñadura | Forja (nivel 1) | Nivel |
| Aprendiz | 1 | Daga de hueso | poco común | 2×Barra de chatarra, 1×Empuñadura, 1×Polvo de hueso | Forja (nivel 1) | Nivel |
| Aprendiz | 1 | Empuñadura | común | 1×Madera vieja, 1×Retales de cuero | Banco de trabajo (nivel 1) | Nivel |
| Aprendiz | 1 | Espada corta | común | 3×Chatarra | Forja (nivel 1) | Nivel |
| Aprendiz | 1 | Espada oxidada | común | 2×Chatarra | Forja (nivel 1) | Nivel |
| Aprendiz | 1 | Kit de reparación | común | 3×Chatarra, 1×Barra de chatarra, 2×Correa | Banco de trabajo (nivel 1) | Nivel |
| Aprendiz | 1 | Lingote de cobre | poco común | 2×Mena de cobre | Forja (nivel 1) | Nivel |
| Aprendiz | 1 | Lingote de hierro | poco común | 2×Mena de hierro, 1×Chatarra | Forja (nivel 1) | Nivel |
| Aprendiz | 1 | Llave de hierro | poco común | 1×Lingote de hierro, 2×Chatarra | Forja (nivel 1) | Plano |
| Aprendiz | 1 | Maza bendita | común | 3×Chatarra | Forja (nivel 1) | Nivel |
| Aprendiz | 1 | Maza de hierro | común | 3×Chatarra | Forja (nivel 1) | Nivel |
| Aprendiz | 1 | Pico de minero | común | 2×Barra de chatarra, 2×Asta | Forja (nivel 1) | Nivel |
| Aprendiz | 3 | Lanza de la guardia | común | 2×Asta, 2×Barra de chatarra, 1×Correa | Forja (nivel 1) | Nivel |
| Aprendiz | 4 | Espada de hierro | poco común | 1×Lingote de hierro, 1×Empuñadura, 1×Chatarra | Forja (nivel 1) | Nivel |
| Aprendiz | 4 | Hacha de batalla | poco común | 2×Barra de chatarra, 2×Asta, 1×Chatarra | Forja (nivel 1) | Nivel |
| Aprendiz | 6 | Daga de parada | poco común | 2×Lingote de hierro, 2×Empuñadura, 2×Polvo de hueso | Forja (nivel 1) | Nivel |
| Aprendiz | 6 | Espada templada | raro | 3×Lingote de hierro, 2×Empuñadura, 2×Chatarra, 2×Polvo de hueso | Forja (nivel 1) | Plano |
| Aprendiz | 6 | Hacha templada | raro | 4×Lingote de hierro, 2×Asta, 2×Chatarra | Forja (nivel 1) | Plano |
| Aprendiz | 7 | Espada del caballero | raro | 2×Lingote de hierro, 2×Empuñadura, 2×Chatarra, 4×Polvo de hueso | Forja (nivel 1) | Plano |
| Aprendiz | 7 | Hacha del verdugo | raro | 3×Lingote de hierro, 2×Asta, 2×Chatarra | Forja (nivel 1) | Plano |
| Aprendiz | 7 | Maza de armas | poco común | 2×Lingote de hierro, 2×Empuñadura, 2×Chatarra, 4×Polvo de hueso | Forja (nivel 1) | Nivel |
| Oficial | 12 | Hoja del Pavor | épico | 8×Lingote de hierro, 2×Empuñadura, 2×Chatarra, 3×Polvo de hueso | Forja (nivel 1) | Plano |
| Oficial | 12 | Lingote de plata | poco común | 2×Mena de plata | Forja (nivel 2) | Nivel |
| Oficial | 12 | Llave de hueso | raro | 2×Lingote de plata, 2×Chatarra | Forja (nivel 2) | Plano |
| Oficial | 12 | Llave de la cripta | poco común | 1×Mena de plata | Forja (nivel 2) | Plano |
| Oficial | 12 | Llave de reliquia | épico | 4×Lingote de plata, 2×Chatarra | Forja (nivel 2) | Plano |
| Oficial | 12 | Pico de acero | poco común | 3×Lingote de plata, 2×Asta | Forja (nivel 2) | Nivel |
| Oficial | 12 | Segadora de huesos | épico | 8×Lingote de hierro, 2×Asta, 2×Chatarra, 5×Polvo de hueso | Forja (nivel 1) | Plano |
| Oficial | 13 | Mandoble del verdugo | raro | 8×Lingote de hierro, 2×Empuñadura, 4×Polvo de hueso | Forja (nivel 1) | Plano |
| Oficial | 15 | Espada sepulcral | poco común | 5×Lingote de hierro, 2×Empuñadura, 2×Chatarra | Forja (nivel 1) | Nivel |
| Oficial | 16 | Hacha del verdugo real | poco común | 4×Lingote de plata, 2×Asta, 2×Chatarra | Forja (nivel 2) | Nivel |
| Oficial | 18 | Lanza de fémur | poco común | 8×Asta, 2×Lingote de plata, 2×Correa, 3×Ectoplasma | Forja (nivel 2) | Nivel |
| Experto | 21 | Espada de plata forjada | épico | 8×Lingote de plata, 2×Empuñadura, 2×Chatarra, 8×Ectoplasma | Forja (nivel 2) | Plano |
| Experto | 21 | Hoja del guardián | raro | 7×Lingote de plata, 2×Empuñadura, 2×Chatarra | Forja (nivel 2) | Plano |
| Experto | 23 | Tridente del ahogado | raro | 8×Asta, 2×Lingote de plata, 2×Correa, 13×Ectoplasma | Forja (nivel 2) | Plano |
| Experto | 24 | Acero infernal | raro | 1×Lingote de obsidiana, 1×Sangre de demonio | Forja (nivel 3) | Nivel |
| Experto | 24 | Lingote de obsidiana | raro | 1×Esquirla de obsidiana, 1×Azufre | Forja (nivel 3) | Nivel |
| Experto | 24 | Llave de azufre | épico | 3×Lingote de obsidiana, 2×Chatarra | Forja (nivel 3) | Plano |
| Experto | 27 | Segur del réquiem | épico | 8×Lingote de plata, 2×Asta, 2×Chatarra, 12×Plata bendita | Forja (nivel 2) | Plano |
| Experto | 28 | Estoque de los duques | épico | 8×Lingote de plata, 2×Empuñadura, 2×Chatarra, 18×Plata bendita | Forja (nivel 2) | Plano |
| Experto | 30 | Espada de obsidiana | poco común | 8×Lingote de plata, 2×Empuñadura, 2×Chatarra, 3×Plata bendita | Forja (nivel 2) | Nivel |
| Maestro | 32 | Daga ritual del Umbral | raro | 7×Lingote de obsidiana, 2×Empuñadura, 2×Hueso antiguo | Forja (nivel 3) | Plano |
| Maestro | 33 | Maza de sangre | raro | 7×Lingote de obsidiana, 2×Empuñadura, 2×Chatarra | Forja (nivel 3) | Plano |
| Maestro | 35 | Hacha de cadenas | raro | 8×Lingote de obsidiana, 2×Asta, 2×Chatarra, 2×Azufre | Forja (nivel 3) | Plano |
| Maestro | 39 | Gran hoja de obsidiana | legendario | 8×Lingote de obsidiana, 2×Empuñadura, 2×Chatarra, 24×Azufre, 4×Sangre de demonio | Forja (nivel 3) | Plano |
| Maestro | 39 | Martillo de Ignaroth | legendario | 8×Lingote de obsidiana, 2×Empuñadura, 2×Chatarra, 24×Azufre, 5×Sangre de demonio | Forja (nivel 3) | Plano |
| Gran | 41 | Hoja forjada en el abismo | épico | 8×Acero infernal, 2×Empuñadura, 2×Chatarra | Forja (nivel 3) | Plano |
| Gran | 43 | Gran hacha de azufre | épico | 6×Acero infernal, 2×Asta, 2×Sangre de demonio | Forja (nivel 3) | Plano |
| Gran | 47 | Mandoble del Trono | épico | 7×Acero infernal, 2×Empuñadura, 2×Sangre de demonio | Forja (nivel 3) | Plano |
| Gran | 48 | Cadena de Belzar | legendario | 8×Acero infernal, 2×Empuñadura, 2×Chatarra, 11×Sangre de demonio | Forja (nivel 3) | Plano |

#### Forja de armaduras — 18 recetas que ya existen

| Rango | Nivel (propuesta) | Resultado | Rareza | Materiales | Estación hoy | Cómo se consigue |
|---|---|---|---|---|---|---|
| Aprendiz | 4 | Cota de malla | poco común | 3×Barra de chatarra, 1×Cuero curtido, 1×Correa | Forja de armaduras (nivel 1) | Nivel |
| Aprendiz | 4 | Escudo de hierro | poco común | 1×Lingote de hierro, 2×Madera vieja, 1×Correa | Forja de armaduras (nivel 1) | Nivel |
| Aprendiz | 4 | Guanteletes de acero | poco común | 2×Mena de hierro | Forja de armaduras (nivel 1) | Nivel |
| Aprendiz | 4 | Yelmo de hierro | poco común | 2×Mena de hierro | Forja de armaduras (nivel 1) | Nivel |
| Aprendiz | 7 | Escudo del Bastión | raro | 2×Lingote de hierro, 2×Madera vieja, 2×Correa, 4×Polvo de hueso | Forja de armaduras (nivel 1) | Plano |
| Aprendiz | 7 | Yelmo del caballero | raro | 2×Lingote de hierro, 2×Cuero curtido, 2×Polvo de hueso | Forja de armaduras (nivel 1) | Plano |
| Oficial | 12 | Coraza del Bastión | épico | 8×Lingote de hierro, 2×Cuero curtido, 2×Correa | Forja de armaduras (nivel 1) | Plano |
| Oficial | 17 | Guanteletes de plata | poco común | 2×Lingote de plata, 2×Cuero curtido, 1×Ectoplasma | Forja de armaduras (nivel 2) | Nivel |
| Oficial | 19 | Yelmo de plata bendita | raro | 6×Lingote de plata, 2×Cuero curtido | Forja de armaduras (nivel 2) | Plano |
| Oficial | 20 | Baluarte de hueso antiguo | épico | 8×Hueso antiguo, 2×Lingote de plata, 2×Correa, 12×Ectoplasma | Forja de armaduras (nivel 2) | Plano |
| Oficial | 20 | Escudo de lápida | raro | 7×Lingote de plata, 2×Madera vieja, 2×Correa | Forja de armaduras (nivel 2) | Plano |
| Experto | 26 | Coraza de plata bendita | épico | 8×Lingote de plata, 2×Cuero curtido, 2×Correa, 11×Plata bendita | Forja de armaduras (nivel 2) | Plano |
| Maestro | 33 | Garras del demonio | raro | 6×Lingote de obsidiana, 2×Cuero ignífugo | Forja de armaduras (nivel 3) | Plano |
| Maestro | 33 | Yelmo de acero infernal | raro | 7×Lingote de obsidiana, 2×Cuero ignífugo | Forja de armaduras (nivel 3) | Plano |
| Maestro | 34 | Escudo de escama demoníaca | raro | 8×Lingote de obsidiana, 2×Madera vieja, 2×Correa | Forja de armaduras (nivel 3) | Plano |
| Maestro | 38 | Coraza de sangre demoníaca | legendario | 8×Lingote de obsidiana, 2×Cuero ignífugo, 2×Correa, 24×Azufre, 2×Sangre de demonio | Forja de armaduras (nivel 3) | Plano |
| Maestro | 38 | Escudo de cadenas | raro | 8×Lingote de obsidiana, 2×Madera vieja, 2×Correa, 1×Azufre | Forja de armaduras (nivel 3) | Plano |
| Maestro | 40 | Armadura de acero infernal | épico | 8×Lingote de obsidiana, 2×Cuero ignífugo, 2×Correa, 17×Azufre | Forja de armaduras (nivel 3) | Plano |

#### Curtiduría — 43 recetas que ya existen

| Rango | Nivel (propuesta) | Resultado | Rareza | Materiales | Estación hoy | Cómo se consigue |
|---|---|---|---|---|---|---|
| Aprendiz | 1 | Botas gastadas | común | 2×Retales de cuero | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 1 | Capucha de cuero | común | 2×Tela raída | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 1 | Correa | común | 2×Retales de cuero | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 1 | Cuero curtido | común | 2×Retales de cuero, 1×Odre de agua | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 1 | Guantes de cuero | común | 2×Retales de cuero | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 1 | Jubón acolchado | común | 3×Tela raída | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 1 | Mochila de cuero | común | 2×Retales de cuero | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 1 | Saco de oro | poco común | 8×Cuero curtido, 2×Correa, 12×Polvo de hueso | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 1 | Saquito de oro | común | 2×Cuero curtido, 2×Correa | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 1 | Tela tejida | común | 2×Tela raída | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 1 | Túnica de lino | común | 3×Tela raída | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 2 | Gorro de centinela | común | 2×Tela tejida, 1×Cuero curtido | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 3 | Brazales de cuero | común | 2×Cuero curtido, 2×Tela tejida | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 4 | Sombrero del erudito | poco común | 3×Tela tejida, 1×Cuero curtido | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 7 | Botas del correveidile | raro | 6×Cuero curtido, 2×Correa | Curtiduría (nivel 1) | Plano |
| Aprendiz | 7 | Túnica de las sombras | raro | 8×Tela tejida, 2×Cuero curtido, 4×Polvo de hueso | Curtiduría (nivel 1) | Plano |
| Aprendiz | 7 | Yelmo de la guardia | poco común | 8×Tela tejida, 2×Cuero curtido, 5×Polvo de hueso | Curtiduría (nivel 1) | Nivel |
| Aprendiz | 8 | Botas de patio | poco común | 8×Cuero curtido, 2×Correa, 3×Polvo de hueso | Curtiduría (nivel 1) | Nivel |
| Oficial | 12 | Capucha de carcelero | poco común | 8×Tela tejida, 2×Cuero curtido, 17×Polvo de hueso | Curtiduría (nivel 1) | Nivel |
| Oficial | 12 | Mochila reforzada | poco común | 8×Cuero curtido, 2×Correa, 2×Paño de sudario, 24×Ectoplasma, 7×Plata bendita | Curtiduría (nivel 2) | Nivel |
| Oficial | 12 | Paño de sudario | poco común | 1×Tela tejida, 1×Ectoplasma | Curtiduría (nivel 2) | Nivel |
| Oficial | 12 | Túnica del archimago | épico | 8×Tela tejida, 2×Cuero curtido, 26×Polvo de hueso | Curtiduría (nivel 1) | Plano |
| Oficial | 16 | Capucha del plañidero | poco común | 4×Paño de sudario, 2×Cuero curtido | Curtiduría (nivel 2) | Nivel |
| Oficial | 17 | Máscara de hueso | poco común | 6×Paño de sudario, 2×Cuero curtido | Curtiduría (nivel 2) | Nivel |
| Oficial | 20 | Botas del sepulturero | raro | 8×Cuero curtido, 2×Correa, 6×Ectoplasma | Curtiduría (nivel 2) | Plano |
| Experto | 21 | Túnica de sudario | raro | 7×Paño de sudario, 2×Cuero curtido, 2×Ectoplasma | Curtiduría (nivel 2) | Plano |
| Experto | 22 | Túnica empapada | poco común | 7×Paño de sudario, 2×Cuero curtido, 2×Ectoplasma | Curtiduría (nivel 2) | Nivel |
| Experto | 23 | Botas de cieno | poco común | 8×Cuero curtido, 2×Correa, 8×Ectoplasma | Curtiduría (nivel 2) | Nivel |
| Experto | 24 | Cuero ignífugo | poco común | 1×Cuero curtido, 1×Azufre | Curtiduría (nivel 3) | Nivel |
| Experto | 24 | Mochila de explorador | raro | 8×Cuero ignífugo, 2×Correa, 2×Seda de ceniza, 24×Azufre, 24×Sangre de demonio | Curtiduría (nivel 3) | Plano |
| Experto | 24 | Seda de ceniza | poco común | 1×Tela tejida, 1×Azufre | Curtiduría (nivel 3) | Nivel |
| Experto | 27 | Corona del duque | raro | 8×Paño de sudario, 2×Cuero curtido, 10×Plata bendita | Curtiduría (nivel 2) | Plano |
| Experto | 29 | Guantes de seda fúnebre | raro | 8×Cuero curtido, 2×Paño de sudario, 16×Plata bendita | Curtiduría (nivel 2) | Plano |
| Maestro | 31 | Capucha de ceniza | poco común | 7×Seda de ceniza, 2×Cuero ignífugo | Curtiduría (nivel 3) | Nivel |
| Maestro | 32 | Coraza de sangre seca | raro | 8×Seda de ceniza, 2×Cuero ignífugo, 6×Azufre | Curtiduría (nivel 3) | Plano |
| Maestro | 33 | Capucha del culto | raro | 8×Seda de ceniza, 2×Cuero ignífugo, 7×Azufre | Curtiduría (nivel 3) | Plano |
| Maestro | 34 | Botas de brasa | raro | 8×Cuero ignífugo, 2×Correa, 7×Azufre | Curtiduría (nivel 3) | Plano |
| Maestro | 35 | Túnica de ceniza | raro | 8×Seda de ceniza, 2×Cuero ignífugo, 8×Azufre | Curtiduría (nivel 3) | Plano |
| Maestro | 37 | Yelmo de obsidiana | raro | 8×Seda de ceniza, 2×Cuero ignífugo, 9×Azufre | Curtiduría (nivel 3) | Plano |
| Maestro | 39 | Guanteletes de forja | raro | 8×Cuero ignífugo, 2×Seda de ceniza, 9×Azufre | Curtiduría (nivel 3) | Plano |
| Gran | 42 | Botas de ceniza | raro | 8×Cuero ignífugo, 2×Correa, 5×Sangre de demonio | Curtiduría (nivel 3) | Plano |
| Gran | 47 | Coraza de cadenas | épico | 8×Seda de ceniza, 2×Cuero ignífugo, 10×Sangre de demonio | Curtiduría (nivel 3) | Plano |
| Gran | 49 | Corona rota de Belzar | legendario | 8×Seda de ceniza, 2×Cuero ignífugo, 22×Sangre de demonio | Curtiduría (nivel 3) | Plano |

#### Encantamiento — 45 recetas que ya existen

| Rango | Nivel (propuesta) | Resultado | Rareza | Materiales | Estación hoy | Cómo se consigue |
|---|---|---|---|---|---|---|
| Aprendiz | 1 | Anillo de cobre | común | 3×Chatarra | Forja (nivel 1) | Nivel |
| Aprendiz | 1 | Báculo de aprendiz | común | 3×Madera vieja | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 1 | Báculo de fresno | común | 3×Madera vieja | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 1 | Cristal tallado | común | 2×Esquirla arcana | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 1 | Pergamino | común | 1×Retales de cuero, 1×Polvo de hueso | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 1 | Tinta rúnica | común | 1×Polvo de hueso, 1×Esquirla arcana | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 2 | Varita de abedul | común | 2×Madera vieja, 1×Cristal tallado, 1×Polvo de hueso | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 4 | Amuleto de hueso | poco común | 3×Polvo de hueso, 1×Correa, 1×Cristal tallado | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 4 | Báculo de brasas | poco común | 3×Asta, 1×Cristal tallado, 1×Polvo de hueso | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 4 | Tomo arcano | poco común | 2×Pergamino, 1×Tinta rúnica, 1×Correa | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 6 | Báculo de cristal de caverna | raro | 8×Asta, 2×Cristal tallado, 9×Polvo de hueso | Laboratorio (nivel 1) | Plano |
| Aprendiz | 7 | Anillo de ascuas | raro | 3×Lingote de hierro, 2×Cristal tallado | Forja (nivel 1) | Plano |
| Aprendiz | 7 | Báculo del invierno eterno | raro | 8×Asta, 2×Cristal tallado, 7×Polvo de hueso | Laboratorio (nivel 1) | Plano |
| Aprendiz | 7 | Orbe turbio | poco común | 6×Cristal tallado, 1×Lingote de hierro | Laboratorio (nivel 1) | Nivel |
| Oficial | 12 | Bastón rúnico de Umbravel | épico | 8×Asta, 2×Cristal tallado, 26×Polvo de hueso | Laboratorio (nivel 1) | Plano |
| Oficial | 12 | Corazón de Umbravel | legendario | 8×Hueso antiguo, 2×Correa, 2×Cristal de azufre, 9×Azufre | Laboratorio (nivel 3) | Plano |
| Oficial | 12 | Cristal de ectoplasma | poco común | 1×Cristal tallado, 1×Ectoplasma | Laboratorio (nivel 2) | Nivel |
| Oficial | 12 | Grimorio del eclipse | épico | 8×Pergamino, 2×Tinta rúnica, 2×Correa, 24×Polvo de hueso | Laboratorio (nivel 1) | Plano |
| Oficial | 13 | Báculo mayor del carcelero | raro | 8×Asta, 3×Cristal tallado, 26×Polvo de hueso | Laboratorio (nivel 1) | Plano |
| Oficial | 14 | Grilletes rotos | raro | 8×Lingote de hierro, 2×Cristal tallado, 5×Polvo de hueso | Forja (nivel 1) | Plano |
| Oficial | 15 | Báculo del osario | poco común | 8×Asta, 2×Cristal tallado, 18×Polvo de hueso | Laboratorio (nivel 1) | Nivel |
| Oficial | 17 | Varita de vértebra | poco común | 8×Madera vieja, 2×Cristal de ectoplasma, 5×Ectoplasma | Laboratorio (nivel 2) | Nivel |
| Oficial | 18 | Orbe del osario | raro | 8×Cristal de ectoplasma, 2×Lingote de plata | Laboratorio (nivel 2) | Plano |
| Oficial | 19 | Rosario de falanges | raro | 8×Hueso antiguo, 2×Correa, 2×Cristal de ectoplasma, 7×Ectoplasma | Laboratorio (nivel 2) | Plano |
| Oficial | 20 | Grimorio fúnebre | raro | 8×Pergamino, 2×Tinta rúnica, 2×Correa, 8×Ectoplasma | Laboratorio (nivel 2) | Plano |
| Experto | 21 | Báculo de ectoplasma | épico | 8×Asta, 2×Cristal de ectoplasma, 18×Ectoplasma | Laboratorio (nivel 2) | Plano |
| Experto | 22 | Amuleto relicario | raro | 8×Hueso antiguo, 2×Correa, 2×Cristal de ectoplasma, 5×Ectoplasma | Laboratorio (nivel 2) | Plano |
| Experto | 22 | Báculo del réquiem | raro | 8×Asta, 2×Cristal de ectoplasma, 9×Ectoplasma | Laboratorio (nivel 2) | Plano |
| Experto | 24 | Anillo de coral negro | raro | 8×Lingote de plata, 2×Cristal de ectoplasma, 3×Ectoplasma | Forja (nivel 2) | Plano |
| Experto | 24 | Cristal de azufre | poco común | 1×Cristal tallado, 1×Azufre | Laboratorio (nivel 3) | Nivel |
| Experto | 27 | Cetro del sudario | épico | 8×Asta, 2×Cristal de ectoplasma, 21×Plata bendita | Laboratorio (nivel 2) | Plano |
| Experto | 28 | Anillo de la Reina Velada | legendario | 8×Lingote de obsidiana, 2×Cristal de azufre, 9×Azufre | Forja (nivel 3) | Plano |
| Experto | 29 | Velo de la Reina | legendario | 8×Cristal de azufre, 2×Lingote de obsidiana, 24×Azufre, 2×Sangre de demonio | Laboratorio (nivel 3) | Plano |
| Experto | 30 | Báculo de azufre | poco común | 8×Asta, 2×Cristal de ectoplasma, 12×Plata bendita | Laboratorio (nivel 2) | Nivel |
| Maestro | 34 | Tomo ardiente | raro | 8×Pergamino, 2×Tinta rúnica, 2×Correa, 18×Azufre | Laboratorio (nivel 3) | Plano |
| Maestro | 36 | Anillo de brasa | raro | 6×Lingote de obsidiana, 2×Cristal de azufre, 2×Azufre | Forja (nivel 3) | Plano |
| Maestro | 37 | Orbe de magma | raro | 8×Cristal de azufre, 2×Lingote de obsidiana, 5×Azufre | Laboratorio (nivel 3) | Plano |
| Maestro | 39 | Cetro de azufre forjado | legendario | 8×Asta, 2×Cristal de azufre, 26×Azufre, 10×Sangre de demonio | Laboratorio (nivel 3) | Plano |
| Gran | 41 | Cetro del abismo | épico | 8×Asta, 2×Cristal de azufre, 14×Sangre de demonio | Laboratorio (nivel 3) | Plano |
| Gran | 42 | Varita de ceniza | raro | 8×Madera vieja, 2×Cristal de azufre, 7×Sangre de demonio | Laboratorio (nivel 3) | Plano |
| Gran | 44 | Amuleto de azufre | épico | 8×Hueso antiguo, 2×Correa, 2×Cristal de azufre, 11×Sangre de demonio | Laboratorio (nivel 3) | Plano |
| Gran | 44 | Corazón de Belzar | legendario | 8×Hueso antiguo, 2×Correa, 2×Cristal de azufre, 23×Sangre de demonio | Laboratorio (nivel 3) | Plano |
| Gran | 46 | Anillo del condenado | épico | 7×Acero infernal, 2×Cristal de azufre | Forja (nivel 3) | Plano |
| Gran | 48 | Báculo mayor del abismo | épico | 8×Asta, 2×Cristal de azufre, 13×Sangre de demonio | Laboratorio (nivel 3) | Plano |
| Gran | 49 | Ojo del Abismo | legendario | 8×Cristal de azufre, 2×Acero infernal, 19×Sangre de demonio | Laboratorio (nivel 3) | Plano |

#### Herboristería — 10 recetas que ya existen

| Rango | Nivel (propuesta) | Resultado | Rareza | Materiales | Estación hoy | Cómo se consigue |
|---|---|---|---|---|---|---|
| Aprendiz | 1 | Antídoto amargo | poco común | 2×Setas de galería, 1×Esquirla arcana | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 1 | Férula | común | 2×Madera vieja, 1×Correa | Rincón de cura (nivel 1) | Nivel |
| Aprendiz | 1 | Poción de maná | común | 2×Esquirla arcana, 1×Odre de agua | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 1 | Poción de vida | común | 1×Hierba amarga, 1×Setas de galería, 1×Odre de agua | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 1 | Torniquete | común | 1×Correa, 1×Madera vieja | Rincón de cura (nivel 1) | Nivel |
| Aprendiz | 1 | Tónico de concentración | común | 1×Esquirla arcana, 1×Setas de galería, 1×Odre de agua | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 1 | Venda | común | 2×Tela raída, 1×Odre de agua | Rincón de cura (nivel 1) | Nivel |
| Oficial | 12 | Analgésico alquímico | poco común | 1×Hierba amarga, 1×Esquirla arcana, 1×Odre de agua | Laboratorio (nivel 2) | Nivel |
| Oficial | 12 | Hemostático | poco común | 2×Hierba amarga, 1×Polvo de hueso | Rincón de cura (nivel 2) | Nivel |
| Experto | 24 | Equipo de cirugía | raro | 1×Lingote de hierro, 2×Tela tejida, 1×Correa | Rincón de cura (nivel 3) | Nivel |

#### Cocina — 19 recetas que ya existen

| Rango | Nivel (propuesta) | Resultado | Rareza | Materiales | Estación hoy | Cómo se consigue |
|---|---|---|---|---|---|---|
| Aprendiz | 1 | Brocheta asada | poco común | 1×Carne en salazón, 1×Madera vieja | Cocina (nivel 1) | Nivel |
| Aprendiz | 1 | Cecina | común | 1×Carne en salazón | Cocina (nivel 1) | Nivel |
| Aprendiz | 1 | Infusión de hierbas | poco común | 1×Hierba amarga, 1×Odre de agua | Cocina (nivel 1) | Nivel |
| Aprendiz | 1 | Pan con miel | poco común | 1×Harina, 1×Panal silvestre | Cocina (nivel 1) | Nivel |
| Aprendiz | 1 | Pan duro | común | 2×Harina, 1×Odre de agua | Cocina (nivel 1) | Nivel |
| Aprendiz | 1 | Ración de viaje | común | 1×Pan duro, 1×Cecina | Cocina (nivel 1) | Nivel |
| Aprendiz | 1 | Vino aguado | común | 1×Vino agrio, 1×Odre de agua | Cocina (nivel 1) | Nivel |
| Oficial | 12 | Estofado de viaje | raro | 2×Carne en salazón, 1×Setas de galería, 1×Harina | Cocina (nivel 2) | Nivel |
| Oficial | 12 | Guiso del Bastión | poco común | 1×Carne en salazón, 1×Setas de galería, 1×Odre de agua | Cocina (nivel 2) | Nivel |
| Oficial | 12 | Pez ciego ahumado | raro | 1×Pez ciego, 1×Madera vieja | Cocina (nivel 2) | Nivel |
| Oficial | 12 | Queso curado | común | 2×Leche de cabra | Cocina (nivel 2) | Nivel |
| Oficial | 12 | Sopa de huesos | raro | 1×Polvo de hueso, 1×Odre de agua, 1×Hierba amarga | Cocina (nivel 2) | Nivel |
| Oficial | 12 | Té de raíz amarga | común | 2×Hierba amarga, 1×Odre de agua | Cocina (nivel 2) | Nivel |
| Oficial | 12 | Vino especiado | raro | 1×Vino agrio, 1×Hierba amarga, 1×Panal silvestre | Cocina (nivel 2) | Nivel |
| Experto | 24 | Caldo especiado | poco común | 2×Setas de galería, 1×Odre de agua | Cocina (nivel 3) | Nivel |
| Experto | 24 | Festín de Garth | legendario | 2×Carne en salazón, 1×Corazón de bestia, 1×Leche de cabra | Cocina (nivel 3) | Nivel |
| Experto | 24 | Hidromiel del Bastión | legendario | 3×Panal silvestre, 1×Odre de agua, 1×Corazón de bestia | Cocina (nivel 3) | Nivel |
| Experto | 24 | Licor de brasas | épico | 2×Vino agrio, 1×Sangre de demonio | Cocina (nivel 3) | Nivel |
| Experto | 24 | Pastel del cazador | épico | 1×Harina, 1×Carne en salazón, 1×Leche de cabra, 1×Setas de galería | Cocina (nivel 3) | Nivel |

#### Sin oficio (se dejan de fabricar; las vende Orik) — 10 recetas que ya existen

| Rango | Nivel (propuesta) | Resultado | Rareza | Materiales | Estación hoy | Cómo se consigue |
|---|---|---|---|---|---|---|
| Aprendiz | 1 | Bomba de clavos | común | 1×Pólvora de hueso, 2×Chatarra | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 1 | Brea | común | 2×Madera vieja | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 1 | Escudo de madera | común | 3×Madera vieja | Banco de trabajo (nivel 1) | Nivel |
| Aprendiz | 1 | Frasco de brea | común | 1×Brea, 1×Tela raída, 1×Odre de agua | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 1 | Pólvora de hueso | poco común | 2×Polvo de hueso, 1×Ala de murciélago | Laboratorio (nivel 1) | Nivel |
| Aprendiz | 2 | Antorcha de brea | común | 4×Madera vieja, 1×Brea | Banco de trabajo (nivel 1) | Nivel |
| Oficial | 12 | Metralla de plata | poco común | 1×Pólvora de hueso, 1×Lingote de plata | Laboratorio (nivel 2) | Nivel |
| Experto | 22 | Farol del barquero | raro | 8×Madera vieja, 2×Brea, 17×Ectoplasma | Banco de trabajo (nivel 2) | Plano |
| Experto | 24 | Frasco incendiario de azufre | raro | 1×Brea, 1×Azufre | Laboratorio (nivel 3) | Nivel |
| Gran | 43 | Antorcha infernal | épico | 8×Madera vieja, 2×Brea, 13×Sangre de demonio | Banco de trabajo (nivel 3) | Plano |
