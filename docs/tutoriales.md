# Tutoriales de Gravevow

Mapa de los tutoriales: qué hay, qué los dispara y qué resaltan. Si cambias un tutorial, actualiza también este archivo.

## Piezas
- **Tutorial inicial de expedición**: `src/core/data/tutorial.ts` (pasos y mapa) y el cartel `TutorialGuide`. Se salta con la casilla «Saltar el tutorial» (marcada por defecto) y se repite desde Ajustes › Partida.
  - Desde el 26/12 su mapa lleva el mismo decorado que las Afueras: las escenas de los ocho claros están en `TUTORIAL` (`src/game/decor/zonas.ts`). Los objetos que chocan solo van pegados a los muros; las casillas del guion quedan libres y lo comprueba `tests/decor-zonas.test.ts`.
- **Mini tutoriales**: datos en `src/core/data/tutorials.ts`; cola y reglas en `src/core/tutorials.ts`; cartel en `src/game/ui/MiniTutorial.tsx`.
  - Se lanzan con `actions.tutorialEvent('<disparador>')`. La cola descarta lo ya visto y lo repetido, y saca uno cada vez.
  - No salen durante el tutorial inicial. Si hay una ventana abierta, esperan (salvo `overModal`). En combate solo salen los `inCombat`.
  - Los de la expedición los dispara `useExpeditionMinis` (`ExpeditionMinis.tsx`) mirando el estado.
  - Se guardan en la cuenta: `account.tutorials = { seen, disabled }`. Los `always` (subidas de nivel) salen aunque estén desactivados.
- **Guía**: Ajustes › Partida (y el «?» del menú). Agrupa por tema todo menos los `always`; lo no visto dice «Aún por descubrir».
- Depuración: `?debug` los apaga; `?debug&minis` los enseña.

- **Comer y beber** (12/11): se hace siempre desde el objeto (elegirlo y «Comer»/«Beber», `act-eat`, o doble toque). El paso `eat` del tutorial inicial resalta `btn-inventory`, el pan de la mochila y `act-eat`; `exp.need-low` explica lo mismo. Las cajas de necesidades no tienen botones: solo el aviso «Tienes comida/bebida en la mochila» (`need-food-<sat|hyd>`), que resalta esos objetos.

## Reglas para añadir uno
1. Entrada en `MINI_TUTORIALS` con id, tema, disparador, de 2 a 4 pasos (texto de escritorio y, si cambia, `touch`) y quién lo cuenta.
2. Cada `target` y `badge` es un `data-testid` que existe en `src/`. Cada disparador se lanza en algún sitio de `src/`. Lo comprueba `tests/tutorials.test.ts`.
3. Lo que se resalta y los botones del cartel miden 44 px o más en táctil.
4. Sin funciones inventadas: solo se enseña lo que existe.
5. Añade su fila a la tabla de abajo y una comprobación en el script e2e que toque.

## Mapa de mini tutoriales

> Bastión unificado (14/11): sin pantalla de entrada; cada estación es la última pestaña de su mercader. `screen.bastion-entry` sale tras la bienvenida; `tab.refugio` (Orik) la primera vez que se abre una estación. Las estaciones no llevan «!» propio: lo lleva el mercader (`vendor-card-<id>`) hasta que se le visita. El Atril rúnico se unió al Laboratorio (`station.runes` sale al grabar la primera runa).

> Creación de personaje (13/11): sin mini tutorial. En la primera creación todavía no hay cuenta donde guardar que se ha visto, y los controles se explican solos (flechas «Girar», etiqueta «Frente · Espalda», «Aleatorio» con texto y la pluma con su título).

| Id | Tema | Disparador | Lo cuenta | «!» en | Resalta | Pasos | Notas |
|---|---|---|---|---|---|---|---|
| `bienvenida` | Bastión y estaciones | `lobby:welcome` | intendant | — | `lobby-nav`, `tab-stash`, `alijo-backpack`, `group-gold-backpack`, `alijo-pocket`, `empty-backpack`, `tab-merchants`, `vendor-list`, `btn-lobby-settings`, `tab-play`, `btn-enter-dungeon` | 11 | largo |
| `tab.misiones` | Mercaderes | `tab:quests` | intendant | `tab-quests` | `screen-quests` | 2 | — |
| `tab.oficios` | Progresión | `tab:crafts` | intendant | `tab-crafts` | `crafts` | 2 | — (13/12: menciona pico, hoz y cuchillo) |
| `tab.bestiario` | Progresión | `tab:bestiary` | intendant | `tab-bestiary` | `bestiary` | 2 | — |
| `tab.tienda` | Cuenta y copia | `tab:shop` | intendant | `tab-shop` | `shop` | 2 | — |
| `tab.intendencia` | Heridas y necesidades | `tab:estado` | intendant | `tab-estado` | `intendencia-status` (dos pasos: cuerpo y necesidades; curar desde mochila o almacén y con monedas) | 2 | — |
| `tab.personaje` | Progresión | `tab:character` | intendant | `tab-character` | `skill-arc`, `character-skills`, `character-stats` | 3 | — |
| `screen.bastion-entry` | Mercaderes | `bastion:merchants` | intendant | `tab-merchants` | `vendor-list`, `vendor-card-nira`, `vendor-nira` | 3 | tras la bienvenida |
| `tab.refugio` | Bastión y estaciones | `bastion:station` | orik | — | `vendor-view-station`, `station-panel` | 2 | la primera vez que se abre la pestaña de una estación |
| `screen.backup` | Cuenta y copia | `screen:backup` | intendant | — | `screen-backup` | 2 | — |
| `screen.select` | Cuenta y copia | `screen:select` | intendant | — | `screen-select` | 2 | — |
| `station.runes` | Bastión y estaciones | `station:runes` | eldrin | — | `runes` | 2 | — |
| `bastion.first-death` | Heridas y necesidades | `bastion:fallen` | vesper | — | `cure-btn` | 3 | — |
| `bastion.can-craft` | Bastión y estaciones | `bastion:can-craft` | intendant | — | `tab-merchants` | 2 | — |
| `insure.first` | Objetos y oro | `insure:first` | valerius | — | `insure-grid`, `insure-total` | 2 | encima de la ventana del seguro (`overModal`), la primera vez que sale al pulsar «Descender» |
| `bastion.first-sale` | Objetos y oro | `bastion:sale` | intendant | — | — | 4 | — |
| `bastion.first-rep` | Mercaderes | `bastion:rank-up` | intendant | — | — | 2 | — |
| `bastion.first-skin` | Cuenta y copia | `bastion:skin` | intendant | — | — | 2 | — |
| `unlock.stash-page` | Objetos y oro | `unlock:stash-page` | intendant | — | `stash-pages` | 2 | Al comprar una página del almacén. |
| `unlock.shared-page` | Cuenta y copia | `unlock:shared-page` | intendant | — | `stash-page-shared` | 2 | Al comprar «Compartido». |
| `unlock.class-skill` | Progresión | `unlock:class-skill` | intendant | — | `tab-character` | 3 | Al elegir una habilidad en el aviso de hito (sale al cerrar ese aviso). |
| `screen.settings` | Cuenta y copia | `screen:settings` | intendant | — | `settings-nav`, `settings-tab-game` | 2 | sobre ventana |
| `exp.clock` | Combate | `exp:clock` | intendant | — | `hud-timer` | 2 | mensaje importante: grande y en el centro; el paso 2 señala el reloj |
| `exp.vital-wound` | Heridas y necesidades | `exp:vital-wound` | intendant | — | `hud-body` | 2 | — |
| `exp.fracture` | Heridas y necesidades | `exp:fracture` | intendant | — | `hud-body` | 2 | — |
| `exp.bleeding` | Heridas y necesidades | `exp:bleeding` | intendant | — | `hud-body` | 2 | — |
| `exp.armor-broken` | Objetos y oro | `exp:armor-broken` | intendant | — | `btn-inventory` | 2 | — |
| `exp.backpack-full` | Objetos y oro | `exp:backpack-full` | intendant | — | `hud-player`, `btn-inventory` | 2 | — |
| `exp.need-low` | Heridas y necesidades | `exp:need-low` | intendant | — | `hud-needs`, `btn-inventory` | 2 | — |
| `exp.merc-triangle` | Combate | `exp:merc-triangle` | intendant | — | `risk-badge` | 2 | sobre ventana |
| `exp.kael` | Combate | `exp:kael` | intendant | — | `risk-badge` | 2 | sobre ventana |
| `exp.ally-conflict` | Combate | `ally:conflict` | intendant | — | `ally-keep`, `ally-choice` | 2 | sobre ventana; al hablar con un errante o un prisionero teniendo ya aliado |
| `exp.kael-trust` | Combate | `kael:trust-down` | intendant | — | — | 2 | mensaje importante; al volver, la primera vez que baja la confianza de Kael |
| `exp.share` | Combate | `ally:share` | intendant | — | `share-meter`, `btn-fair-share` | 3 | sobre ventana; la primera vez que un aliado espera su parte de un cofre o un saco (barra, montón «Para …» y Reparto justo) |
| `exp.ally-body` | Combate | `ally:body` | intendant | — | — | 2 | la primera vez que cae un aliado y deja su cuerpo (bolsa con lo que compartisteis) |
| `exp.danger` | Combate | `exp:danger` | intendant | — | — | 2 | la primera vez que se ve una marca de peligro (calavera roja o espadas ámbar) sobre un enemigo |
| `exp.elite` | Combate | `exp:elite` | intendant | — | — | 2 | en combate |
| `exp.boss` | Combate | `exp:boss` | intendant | — | — | 2 | en combate |
| `combat.class-skill` | Combate | `combat:class-skill` | intendant | — | `act-class` | 2 | en combate |
| `exp.subzone.castillo` | Progresión | `subzone:castillo` | intendant | — | `hud-room` | 2 | — |
| `exp.subzone.calabozos` | Progresión | `subzone:calabozos` | intendant | — | `hud-room` | 2 | — |
| `exp.subzone.osario` | Progresión | `subzone:osario` | intendant | — | `hud-room` | 2 | — |
| `exp.subzone.catacumbas` | Progresión | `subzone:catacumbas` | intendant | — | `hud-room` | 2 | — |
| `exp.subzone.panteon` | Progresión | `subzone:panteon` | intendant | — | `hud-room` | 2 | — |
| `exp.subzone.carmesi` | Progresión | `subzone:carmesi` | intendant | — | `hud-room` | 2 | — |
| `exp.subzone.puertas` | Progresión | `subzone:puertas` | intendant | — | `hud-room` | 2 | — |
| `exp.subzone.rios` | Progresión | `subzone:rios` | intendant | — | `hud-room` | 2 | — |
| `exp.subzone.trono` | Progresión | `subzone:trono` | intendant | — | `hud-room` | 2 | — |
| `vendor.nira` | Mercaderes | `vendor:nira` | nira | `vendor-card-nira` | `vendor-view-shop`, `vendor-view-sell`, `vendor-view-quests`, `vendor-view-station` | 4 | — |
| `vendor.vesper` | Mercaderes | `vendor:vesper` | vesper | `vendor-card-vesper` | `vendor-view-shop`, `vendor-view-infirmary`, `vendor-view-sell` | 3 | — |
| `vendor.garth` | Mercaderes | `vendor:garth` | garth | `vendor-card-garth` | `vendor-view-shop`, `vendor-view-sell`, `vendor-view-station` | 3 | — |
| `vendor.orik` | Mercaderes | `vendor:orik` | orik | `vendor-card-orik` | `vendor-view-sell`, `vendor-view-scrap` | 2 | — |
| `vendor.grizk` | Mercaderes | `vendor:grizk` | grizk | `vendor-card-grizk` | `vendor-view-shop`, `vendor-view-sell`, `vendor-view-contracts`, `vendor-view-station` | 4 | — |
| `vendor.brand` | Mercaderes | `vendor:brand` | brand | `vendor-card-brand` | `vendor-view-station`, `vendor-view-repair`, `vendor-view-sell` | 3 | — |
| `vendor.valerius` | Mercaderes | `vendor:valerius` | valerius | `vendor-card-valerius` | `vendor-view-shop`, `vendor-view-insure`, `vendor-view-station`, `vendor-view-sell` | 4 | explica el seguro y qué taller pide cada pieza |
| `vendor.eldrin` | Mercaderes | `vendor:eldrin` | eldrin | `vendor-card-eldrin` | `vendor-view-shop`, `vendor-view-sell`, `vendor-view-station` | 3 | — |
| `station.kitchen` | Bastión y estaciones | `station:kitchen` | garth | — | `craft-kitchen`, `recipe-c_jerky`, `craft-go`, `upgrade-open-kitchen` | 4 | — |
| `station.bench` | Bastión y estaciones | `station:bench` | orik | — | `craft-bench`, `recipe-c_grip`, `craft-go`, `upgrade-open-bench` | 4 | — |
| `station.infirmary` | Bastión y estaciones | `station:infirmary` | vesper | — | `craft-infirmary`, `recipe-c_bandage`, `craft-go`, `upgrade-open-infirmary` | 4 | — |
| `station.forge` | Bastión y estaciones | `station:forge` | brand | — | `craft-forge`, `recipe-c_scrap_bar`, `craft-go`, `upgrade-open-forge` | 4 | — |
| `station.alchemy` | Bastión y estaciones | `station:alchemy` | eldrin | — | `craft-alchemy`, `recipe-c_antidote`, `craft-go`, `upgrade-open-alchemy` | 4 | — |
| `station.tannery` | Bastión y estaciones | `station:tannery` | nira | — | `craft-tannery`, `recipe-c_strap`, `craft-go`, `upgrade-open-tannery` | 4 | — |
| `station.armory` | Bastión y estaciones | `station:armory` | valerius | — | `craft-armory`, `recipe-c_gauntlets`, `craft-go`, `upgrade-open-armory` | 4 | — |
| `station.cot.lv2` | Bastión y estaciones | `station-up:cot:2` | grizk | — | — | 2 | siempre |
| `station.cot.lv3` | Bastión y estaciones | `station-up:cot:3` | grizk | — | — | 2 | siempre |
| `station.kitchen.lv2` | Bastión y estaciones | `station-up:kitchen:2` | garth | — | — | 2 | siempre |
| `station.kitchen.lv3` | Bastión y estaciones | `station-up:kitchen:3` | garth | — | — | 2 | siempre |
| `station.bench.lv2` | Bastión y estaciones | `station-up:bench:2` | orik | — | — | 2 | siempre |
| `station.bench.lv3` | Bastión y estaciones | `station-up:bench:3` | orik | — | — | 2 | siempre |
| `station.infirmary.lv2` | Bastión y estaciones | `station-up:infirmary:2` | vesper | — | — | 2 | siempre |
| `station.infirmary.lv3` | Bastión y estaciones | `station-up:infirmary:3` | vesper | — | — | 2 | siempre |
| `station.forge.lv2` | Bastión y estaciones | `station-up:forge:2` | brand | — | — | 2 | siempre |
| `station.forge.lv3` | Bastión y estaciones | `station-up:forge:3` | brand | — | — | 2 | siempre |
| `station.alchemy.lv2` | Bastión y estaciones | `station-up:alchemy:2` | eldrin | — | — | 2 | siempre |
| `station.alchemy.lv3` | Bastión y estaciones | `station-up:alchemy:3` | eldrin | — | — | 2 | siempre |
| `station.armory.lv2` | Bastión y estaciones | `station-up:armory:2` | valerius | — | — | 2 | siempre |
| `station.armory.lv3` | Bastión y estaciones | `station-up:armory:3` | valerius | — | — | 2 | siempre |
| `station.tannery.lv2` | Bastión y estaciones | `station-up:tannery:2` | nira | — | — | 2 | siempre |
| `station.tannery.lv3` | Bastión y estaciones | `station-up:tannery:3` | nira | — | — | 2 | siempre |
