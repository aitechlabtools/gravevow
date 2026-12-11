# Auditoría de bugs e incongruencias · Gravevow

Fecha: 11/12/2026. Solo análisis: no se ha cambiado ningún archivo del juego.
Copia revisada: la de trabajo, sincronizada con el PC hasta g269.

## Estado de los arreglos

- **Bloque 1 (guardado y expedición): hecho en g270.**
  - Arreglados B01, B02, B06, B14 y B24. La expedición se retoma al recargar: en combate, desde justo antes de empezarlo.
  - B23 se deja como está. Al revisarlo, añadir una página gratis es la misma regla que ya usa `sanitizeProfile` («nunca se pierde nada»), así que no es un bug.
- **Bloque 2 (inventario y consumibles): hecho en g271.** Arreglados B03, B04, B08 y B22.
- **Bloque 3 (seguro y misiones): hecho en g272.** Arreglados B05, B07 y B26.
- **Bloque 4 (economía y oficios): hecho en g273.** Arreglados B10, B11, B12, B17 y B19.
- **Bloque 5 (marcador de riesgo de los aliados): hecho en g274.** Arreglados B09, B15 y B27.
- **Bloque 6 (limpieza): hecho en g276.** Arreglados B13, B18, B20, B21 y B25.
  - B16: estos archivos sin uso los tienes que borrar tú: `src/landing/mechanics.tsx`, `src/game/ui/mapArt.ts`, `src/game/ui/ForgePanel.tsx`, `src/game/ui/RepairPanel.tsx` y `src/game/ui/RefugePanels.tsx` (este último quedó sin uso en g275).
- **Auditoría completa:** los 27 hallazgos quedan resueltos (B23 sin cambios, por decisión).

## Resumen

**Comprobaciones base**
- `npx tsc --noEmit`: sin errores.
- `npx vitest run`: 56 archivos y 540 pruebas, todas pasan.
- Arranque y recorrido en el navegador con Playwright (escritorio 1440×900, tableta 1080×810 y móvil 844×390):
  - pantallas recorridas: las 8 pestañas del menú, los 8 mercaderes con todas sus pestañas, Ajustes, entrada a la mazmorra y la mochila;
  - ningún error de página ni de consola;
  - en cada dispositivo salen 808 avisos de rendimiento de Canvas2D (B25).

**Hallazgos: 27**

| Gravedad | Nº |
|---|---|
| Crítica | 1 |
| Alta | 4 |
| Media | 10 |
| Baja | 12 |

| Sistema | Nº | Hallazgos |
|---|---|---|
| Guardado y carga | 4 | B01, B14, B23, B24 |
| Mazmorra (extracción y muerte) | 2 | B02, B06 |
| Inventario y consumibles | 3 | B03, B04, B22 |
| Misiones | 1 | B05 |
| Seguro de equipo | 2 | B07, B26 |
| Combate y recursos | 1 | B08 |
| Mercaderes y economía | 4 | B10, B11, B12, B19 |
| Tutoriales | 1 | B09 |
| Interfaz | 3 | B13, B15, B27 |
| Código muerto y limpieza | 6 | B16, B17, B18, B20, B21, B25 |

**Los cinco más urgentes**
1. **B01.** Una partida guardada por una versión más nueva del juego no se reconoce. La carga puede acabar sobrescribiéndola con un perfil antiguo, o empezar una partida vacía que la pise.
2. **B02.** Recargar la página en plena expedición evita la muerte: conservas todo el equipo y las heridas no cuentan. Es un exploit.
3. **B03.** Usar un kit de reparación deja casillas fantasma ocupadas en la mochila, porque el kit ocupa varias casillas.
4. **B04.** Usar una poción o un kit desde el bolsillo seguro no hace nada, o gasta la copia de la mochila en su lugar.
5. **B05.** Las misiones «Extrae botín por valor de…» cuentan todo lo que llevas en la mochila, también lo que bajaste, y no solo el botín.

**Cobertura y límites**
- Se han revisado a fondo estos sistemas:
  - guardado;
  - expedición (inicio, fin y muerte);
  - inventario;
  - consumibles;
  - cartera y oro;
  - venta por oficio y precios;
  - seguro;
  - recurso y necesidades;
  - datos de los mercaderes, recetas, cofres, misiones y estaciones (con una comprobación automática de identificadores: no falta ningún objeto referenciado);
  - tutoriales que resaltan elementos.
- Se han revisado solo por encima, buscando patrones de riesgo (valores negativos, topes y casos límite): las fórmulas de daño del combate, la generación de mazmorras, las habilidades y la progresión, el Bestiario, el crafteo y los niveles de estación. No ha salido nada en ellos, pero no es una revisión línea a línea.
- Una herramienta automática para buscar exportaciones sin usar (`npx ts-unused-exports`) fue bloqueada por un control de seguridad del entorno. El código muerto de este informe se ha encontrado a mano y puede haber más. Si quieres ese análisis completo, pídemelo expresamente y lo intento de nuevo.

## Mapa del proyecto

| Capa | Carpeta | Sistemas y archivos clave |
|---|---|---|
| Datos | `src/core/data` | Objetos (`items.ts`, `zones/*`), mercaderes (`vendors.ts`), recetas (`crafting.ts`), misiones (`quests.ts`), cofres (`chests.ts`), subzonas, tutoriales (`tutorials.ts`, `tutorial.ts`), habilidades y enemigos |
| Cifras | `src/config` | Equilibrio: anatomía, necesidades, carga, estaciones, seguro, reputación, oro, interfaz y táctil |
| Lógica pura | `src/core` | Combate (`combat.ts`, `combatants.ts`); cuerpo (`anatomy.ts`, `armor.ts`); necesidades (`needs.ts`); inventario (`inventory.ts`, `carry.ts`); oro (`wallet.ts`, `gold.ts`); economía (`economy.ts`, `sellRoutes.ts`); seguro (`insurance.ts`); expedición (`expedition.ts`, `dungeonGen.ts`, `exploration.ts`); Bastión (`refuge.ts`, `crafting.ts`, `repair.ts`); guardado (`save.ts`, `profile.ts`, `backup.ts`) |
| Estado | `src/game/state` | `store.ts` (acciones), `internals.ts` (guardado diferido), `expeditionActions.ts`, `combatActions.ts`, `medicalActions.ts` |
| Persistencia | `src/game/persistence/db.ts` | IndexedDB con respaldo en localStorage |
| Motor | `src/game/engine/DungeonScene.ts` | Phaser: dibuja la mazmorra |
| Interfaz | `src/game/ui` | Pantallas (`screens/`), mazmorra (`DungeonScreen.tsx`), combate (`CombatScreen.tsx`), resultados (`SummaryScreen.tsx`), arrastre (`pointerDrag.tsx`), piezas comunes (`kit/`) |
| Web | `src/landing`, `src/legal`, `src/shared` | Portada, páginas legales y arte compartido (`art.ts`) |

## Hallazgos

### Crítica

**B01 · Guardado y carga · Crítica · Bug** · *Por confirmar en la práctica*
- **Ubicación:** `src/core/save.ts`, `sanitizeSave` (línea 198), y `src/game/persistence/db.ts`, `loadSave` (líneas 164-176).
- **Qué pasa:**
  - Si la partida guardada tiene una versión mayor que `SAVE_VERSION`, `sanitizeSave` devuelve `null`.
  - `loadSave` lo trata como «no se reconoce» y prueba con el perfil antiguo (formato de DREADBOUND).
    - Si ese perfil existe, lo migra y lo **escribe encima** de la partida nueva (`rawSet(SAVE_KEY, migrated)`).
    - Si no existe, el juego cree que no hay partida, y al crear personaje se guarda una vacía encima.
  - Puede pasar con una versión del juego en caché del navegador tras publicar una nueva, algo que ya has visto varias veces con compilaciones viejas.
- **Cómo lo he comprobado:** leyendo el código del flujo de carga. No lo he reproducido en el navegador.
- **Qué debería pasar:** una partida de una versión más nueva no se toca nunca. Se avisa de que hay que recargar el juego.
- **Propuesta:** distinguir «versión más nueva» de «no reconocida». En el primer caso, no cargar nada, no escribir y enseñar un aviso que pida Ctrl+F5.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

### Alta

**B02 · Mazmorra (extracción y muerte) · Alta · Bug**
- **Ubicación:** `src/game/state/store.ts`, líneas 100-106, y `src/core/expedition.ts`, `abandonInterruptedExpedition` (línea 261).
- **Qué pasa:**
  - Si la página se cierra o se recarga en una expedición, al volver se anula «sin pérdidas»: vuelves con el equipo con el que entraste y con las heridas que tenías antes de bajar.
  - Reproducir: baja, deja que un combate vaya mal y recarga antes de morir. No pierdes nada y no constas como muerto.
- **Cómo lo he comprobado:** leyendo el código. La expedición no se guarda; solo se guarda `activeExpedition`.
- **Qué debería pasar:** depende del diseño.
- **Propuesta:** contar la recarga como muerte, o como extracción sin el botín, o guardar la expedición en curso para poder retomarla.
- **¿Decisión?** Sí: ¿qué debe pasar al recargar a mitad de una expedición? Opciones: muerte, abandonar sin botín (como ahora), o retomar donde estabas.
- **Esfuerzo:** Pequeño para muerte o abandono; Grande para retomar.

**B03 · Inventario y consumibles · Alta · Bug**
- **Ubicación:** `src/core/inventory.ts`, `removeItem` (líneas 235-249). Se usa en `src/game/state/store.ts`, `useItem` (línea 611).
- **Qué pasa:**
  - `removeItem` pone a `null` la casilla principal, pero no las casillas «tapadas» (`cover`) de un objeto que ocupa varias.
  - El kit de reparación ocupa varias casillas. Al usarlo en la mazmorra, sus casillas tapadas quedan ocupadas por nada.
- **Cómo lo he comprobado:** con una prueba aparte.
  - Mochila antes: `repair_kit, cover`.
  - Mochila después de `removeItem`: `cover`.
- **Qué debería pasar:** las casillas del kit quedan libres.
- **Propuesta:** que `removeItem` borre también las casillas tapadas del objeto, como ya hace `removeAt`.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B04 · Inventario y consumibles · Alta · Bug** · *Por confirmar en pantalla*
- **Ubicación:** `src/game/state/store.ts`, `useItem` (líneas 574-618).
- **Qué pasa:**
  - Lo usado se descuenta siempre de la mochila (`removeItem(exp.backpack, …)`), aunque se haya usado desde el bolsillo seguro, que admite pociones.
    - Si la mochila no tiene otra igual, `removeItem` devuelve `null` y la función sale sin aplicar nada ni avisar.
    - Si la tiene, se gasta la de la mochila y la del bolsillo se queda.
  - `eat` sí lo hace bien: descuenta de la casilla que se usó.
- **Cómo lo he comprobado:** leyendo el código.
- **Qué debería pasar:** se gasta la unidad de la casilla que se usa.
- **Propuesta:** descontar de `loc`, como en `eat`, o no ofrecer «Usar» en el bolsillo si no está previsto.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B05 · Misiones · Alta · Bug**
- **Ubicación:** `src/core/expedition.ts`, `endExpedition` (línea 200): `extractedValue: gridValue(e.backpack)`.
- **Qué pasa:**
  - Las misiones de tipo `extract_value` («Ojos de urraca», «Comercio sepulcral») cuentan el valor de todo lo que hay en la mochila al salir, incluido lo que bajaste y las monedas que ya llevabas.
  - Basta con bajar con 25 monedas o con objetos de valor y salir enseguida.
- **Cómo lo he comprobado:** leyendo el código. El resumen ya calcula aparte el botín conseguido (`lootOf` → `lootValue`).
- **Qué debería pasar:** la misión dice «Extrae botín por valor de…», así que deberían contar solo el botín conseguido.
- **Propuesta:** usar `lootValue` (lo ganado en la expedición) para esas misiones.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

### Media

**B06 · Mazmorra (extracción y muerte) · Media · Bug**
- **Ubicación:** `src/game/state/expeditionActions.ts`, líneas 81-85, y `src/core/expedition.ts`, `startExpedition` (`prep: null`).
- **Qué pasa:**
  - Al bajar ya se han gastado el seguro pagado (`consumeInsurance`) y el plato preparado (`prep`).
  - Si la expedición se anula por recarga (B02), ambos se pierden, aunque el aviso dice «Se ha anulado sin pérdidas».
- **Cómo lo he comprobado:** leyendo el código.
- **Qué debería pasar:** el resultado depende de la decisión de B02. Si se mantiene «sin pérdidas», hay que devolver el seguro y el plato.
- **Propuesta:** guardar al bajar lo gastado y devolverlo al anular, o cambiar el texto del aviso.
- **¿Decisión?** Depende de B02.
- **Esfuerzo:** Pequeño.

**B07 · Seguro de equipo · Media · Bug / Incongruencia**
- **Ubicación:** `src/core/insurance.ts`, comentario de la línea 86 frente a `refundInsurance`, y `src/game/state/store.ts`, línea 1123.
- **Qué pasa:**
  - El comentario dice «Si la quitas antes de bajar, se devuelve lo pagado», pero quitarse la pieza no devuelve nada.
  - La devolución solo se puede pedir para piezas puestas, porque `store.ts` busca el `uid` en `p.equipment`. Una pieza asegurada y quitada ya no se puede desasegurar.
  - Si esa pieza se vende, se desguaza o se destruye, lo pagado se pierde y su entrada queda para siempre en `insuredPaid`.
- **Cómo lo he comprobado:** leyendo el código. No hay más usos de `insuredPaid` aparte de la ficha del objeto.
- **Qué debería pasar:** las reglas del seguro que tú decidas.
- **Propuesta:** devolver lo pagado al vender, desguazar o destruir la pieza, y permitir desasegurarla desde su ficha aunque no esté puesta.
- **¿Decisión?** Sí: al quitarte una pieza asegurada, ¿el seguro se devuelve al momento o se queda pegado a la pieza para la próxima bajada en que la lleves?
- **Esfuerzo:** Medio.

**B08 · Combate y recursos · Media · Bug**
- **Ubicación:**
  - `src/game/state/medicalActions.ts`, líneas 119-121: el pulso de exploración no recorta `exp.mp`.
  - `src/game/state/store.ts`, líneas 596-597: la poción de maná usa `stats.maxMp` sin el recorte.
- **Qué pasa:**
  - Fuera de combate, cuando bajan las necesidades o hay un pacto, el máximo efectivo de Ímpetu o Maná baja, pero el valor actual no se recorta. La barra del HUD puede mostrar más que el máximo.
  - La poción de maná rellena hasta el máximo sin recortar. Al entrar en combate se recorta de golpe, porque `combatants.ts` y la línea 881 de `combat.ts` sí lo hacen.
- **Cómo lo he comprobado:** leyendo el código. El combate sí recorta, la exploración no.
- **Qué debería pasar:** el valor nunca supera el máximo efectivo.
- **Propuesta:** recortar `mp` con `effectiveMaxMp` en el pulso de necesidades y en la poción.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B09 · Tutoriales · Media · Interfaz**
- **Ubicación:** `src/core/data/tutorials.ts`, línea 372 (`target: 'ally-current'`), y `src/game/ui/DungeonScreen.tsx`, línea 1196.
- **Qué pasa:**
  - Desde g263, `ally-current` es un `span` invisible (`sr-only`).
  - El primer paso de `exp.ally-conflict` («Solo cabe un aliado…») resalta un elemento sin tamaño, así que el resaltado no se ve.
  - La prueba de tutoriales pasa porque el `data-testid` existe.
- **Cómo lo he comprobado:** leyendo el código.
- **Qué debería pasar:** el paso resalta algo visible.
- **Propuesta:** resaltar la tarjeta MANTENER (`.ac-opt`) o la ventana `ally-choice`.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B10 · Mercaderes y economía · Media · Incongruencia de datos**
- **Ubicación:** `src/core/economy.ts`, `buyPrice` y `sellPrice` (mínimo de 1 moneda).
- **Qué pasa:**
  - Por el redondeo al mínimo de 1, unos 30 objetos baratos valen 1 al comprar y 1 al vender, sin pérdida y con cualquier reputación.
  - Ejemplos: vendas, torniquete, agua, ración, pan, queso, espada oxidada, capucha de cuero y polvo de hueso.
  - No se gana dinero, pero comprar y revender sale gratis, y vender lo que encuentras vale lo mismo que comprarlo.
- **Cómo lo he comprobado:** con una prueba que recorre todo el inventario de cada mercader con el descuento máximo.
- **Qué debería pasar:** lo que tú decidas sobre la economía de lo barato.
- **Propuesta:** que la venta de lo que vale 1 al comprar sea 0 (no se compra), o subir el precio de compra mínimo a 2.
- **¿Decisión?** Sí: ¿aceptas que lo más barato se compre y se venda por lo mismo, o prefieres que la venta sea siempre menor?
- **Esfuerzo:** Pequeño.

**B11 · Mercaderes y economía · Media · Incongruencia de datos**
- **Ubicación:** `src/core/data/vendors.ts` (inventarios) frente a `src/core/sellRoutes.ts`, `buyerOf` y `MAT`.
- **Qué pasa:** algunos mercaderes venden cosas que luego no te compran, porque son del oficio de otro:

| Objeto | Lo venden | Lo compra |
|---|---|---|
| Polvo de hueso | Orik y Maese Brand | Eldrin (como reactivo por defecto) |
| Té amargo | Hermana Vesper | Garth |
| Anillo de cobre | Nira | Grizk |
| Espada oxidada, bastón de aprendiz, escudo de madera | Nira | Brand o Valerius |

- **Cómo lo he comprobado:** con la misma prueba de B10.
- **Qué debería pasar:** o es intencionado (Nira vende «en consignación»), o el que lo vende también lo compra.
- **Propuesta:** añadir `bone_dust` a la lista de Orik en `MAT`. El resto, según tu criterio.
- **¿Decisión?** Sí: ¿debe comprarte cada mercader lo que él mismo vende, o la venta va siempre al especialista del oficio?
- **Esfuerzo:** Pequeño.

**B12 · Mercaderes y economía · Media · Incongruencia de texto**
- **Ubicación:** `src/core/data/vendors.ts`, Grizk (`role: 'Prestamista y corredor de espadas'`), frente a `src/core/sellRoutes.ts`, `TRADE.grizk` («Joyas, anillos, amuletos, gemas, tesoros y llaves»).
- **Qué pasa:**
  - El oficio de Grizk sale distinto según la pantalla: en su ficha es prestamista y corredor de espadas; en la venta, joyero.
  - Su tienda no tiene ninguna joya: solo saquitos, sacos y mochilas.
  - En tu encargo lo describes como «Lonja y joyas».
- **Cómo lo he comprobado:** comparando los textos.
- **Qué debería pasar:** un solo oficio, coherente con lo que vende y compra.
- **Propuesta:** unificar el `role` y el `blurb` de Grizk con su oficio de compra.
- **¿Decisión?** Sí: ¿cómo se presenta Grizk? ¿Prestamista de mercenarios, joyero o las dos cosas? ¿Debe vender alguna joya?
- **Esfuerzo:** Pequeño.

**B13 · Interfaz · Media · Interfaz** · *Por confirmar en pantalla*
- **Ubicación:** `src/game/ui/screens/Alijo.tsx` (Estado en móvil, `onPart`) y `src/game/ui/StatusAlerts.tsx`.
- **Qué pasa:** pendiente desde g266. En el móvil, tocar un aviso de herida en Estado no cambia a la pestaña del cuerpo, así que la parte seleccionada no se ve.
- **Cómo lo he comprobado:** detectado en g266 y no verificado después.
- **Qué debería pasar:** al tocar un aviso se ve el cuerpo con la parte marcada, igual que en escritorio.
- **Propuesta:** que `onSel` en el móvil cambie también la pestaña al cuerpo.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B14 · Guardado y carga · Media · Bug** · *Por confirmar*
- **Ubicación:** `src/core/save.ts`, `sanitizeSave` (línea 239): `if (!p) continue;`.
- **Qué pasa:** si un personaje no pasa `sanitizeProfile` (datos corruptos o de otra versión), se descarta sin avisar. En el siguiente guardado desaparece para siempre.
- **Cómo lo he comprobado:** leyendo el código.
- **Qué debería pasar:** el personaje que no se puede leer se conserva tal cual y se avisa.
- **Propuesta:** guardar aparte los datos sin reconocer y enseñar un aviso, en lugar de descartarlos.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Medio.

**B15 · Interfaz · Media · Interfaz**
- **Ubicación:** `src/game/ui/DungeonScreen.tsx`, `RiskBadge`, para el riesgo `kael`.
- **Qué pasa:** pendiente desde g259. Kael todavía lleva el ✓ en algunos lugares de la interfaz, mientras que en el mapa ya es un triángulo sin marca.
- **Cómo lo he comprobado:** visto en g259. No se ha cambiado desde entonces.
- **Qué debería pasar:** la misma marca en todas partes.
- **Propuesta:** quitar el ✓ en todas partes o mantenerlo en todas.
- **¿Decisión?** Sí: ¿se quita el ✓ de Kael en todas partes (HUD, conversación y tutoriales)?
- **Esfuerzo:** Pequeño.

### Baja

**B16 · Código muerto · Baja · Código muerto**
- **Ubicación:**
  - `src/landing/mechanics.tsx` (169 líneas);
  - `src/game/ui/mapArt.ts` (133);
  - `src/game/ui/ForgePanel.tsx` (3);
  - `src/game/ui/RepairPanel.tsx` (55).
- **Qué pasa:** ningún archivo los importa.
- **Cómo lo he comprobado:** buscando sus nombres en todos los `import` de `src/`.
- **Propuesta:** borrarlos. Tendrías que hacerlo tú, porque yo no puedo borrar en el PC.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B17 · Código muerto · Baja · Código muerto**
- **Ubicación:**
  - `src/core/data/merchant.ts`, `MERCHANT_STOCK`: «existencias de Orvel», sin usar;
  - `src/core/data/workshop.ts`, `FORGE_BANDS` y `FORGE_STEPS`: del minijuego de forja que ya no existe;
  - `src/core/vendors.ts`: `vendorLockText` sin usar, y `vendorUnlocked`, que siempre devuelve `true`;
  - `src/core/data/vendors.ts`: el campo `unlockAt` ya no tiene efecto.
- **Qué pasa:** son restos de sistemas anteriores.
- **Cómo lo he comprobado:** con búsquedas de uso.
- **Propuesta:**
  - quitar las constantes y funciones sin uso, y el campo `unlockAt`;
  - quitar la comprobación de `vendorUnlocked` en `economy.ts` (`buy`), en `WorkshopPanels.tsx` y en `store.ts`.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B18 · Código muerto · Baja · Código muerto** · *Por confirmar*
- **Ubicación:** `src/game/ui/screens/Alijo.tsx`:
  - `StatusView`, línea 631, con el `BodyPanel` antiguo;
  - las ramas que lo usan: las líneas 313-316 y el bloque `if (view !== 'gear')` de la línea 388.
- **Qué pasa:**
  - El Estado actual usa `BodyMap` y `StatusAlerts` (g266).
  - Esos bloques parecen inalcanzables: el bloque de escritorio y tableta y los de móvil retornan antes.
  - Si alguno se alcanza (por ejemplo, en algún tamaño de tableta), ese dispositivo vería el Estado antiguo.
- **Cómo lo he comprobado:** leyendo el orden de los `return` de `Alijo`.
- **Propuesta:** confirmar con capturas en los tres dispositivos y borrar las ramas que no se usen.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B19 · Mercaderes y economía · Baja · Incongruencia de texto**
- **Ubicación:** comentario inicial de `src/core/data/vendors.ts`.
- **Qué pasa:** el comentario dice «Los que no están desde el principio llegan cuando abres su subzona», pero todos están desde el principio (`core/vendors.ts`).
- **Propuesta:** corregir el comentario, junto con B17.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B20 · Código muerto · Baja · Incongruencia de texto**
- **Ubicación:** `src/game/ui/BodyFigure.tsx`, línea 318: «Curar gasta tu turno.».
- **Qué pasa:** pediste quitar estos textos en todas partes. Este sigue en el código, aunque ahora nadie usa `BodyPanel` con `combat`, así que no se ve.
- **Propuesta:** quitar la línea y la propiedad `combat` de `BodyPanel`.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B21 · Código muerto · Baja · Documentación**
- **Ubicación:** comentarios e identificadores con nombres antiguos:

| Nombre antiguo | Dónde aparece |
|---|---|
| «Intendencia» | `Alijo.tsx`, `BodyFigure.tsx`, `pointerDrag.tsx`, `RecruitOffer.tsx`, `CureOffer.tsx`, `Personaje.tsx`, `docs/guia-interfaz.md`; también los ids `tab.intendencia` e `intendencia-status` |
| «el Coleccionista» | `config/gold.ts` |
| «Garra Roja» | `config/contracts.ts`, `config/wanderers.ts`, `data/mercenaries.ts`, `combatActions.ts`, `art.ts` |
| «Orvel» | `data/merchant.ts` |

- **Qué pasa:** el jugador no los ve, pero confunden al leer el código y la guía.
- **Propuesta:**
  - actualizar los comentarios y la guía a Estado, Grizk y Nira;
  - mantener los `data-testid`, o cambiarlos junto con sus tutoriales y pruebas.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B22 · Inventario y consumibles · Baja · Bug** · *Por confirmar*
- **Ubicación:** `src/core/inventory.ts`, `addToGrid` (líneas 157-166).
- **Qué pasa:** al apilar, solo se mira el `itemId`; no la rareza, los atributos ni el candado (`locked`). Unidades sin candado pueden entrar en una pila con candado, o al revés.
- **Cómo lo he comprobado:** leyendo el código. No sé si hay objetos apilables con rareza distinta de la de su ficha.
- **Propuesta:** apilar solo pilas con la misma rareza, atributos y candado.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B23 · Guardado y carga · Baja · Bug** · *Por confirmar*
- **Ubicación:** `src/core/wallet.ts`, `earnGoldSafe` (línea 61).
- **Qué pasa:** si el oro no cabe ni en el almacén ni en la mochila, se añaden 120 casillas al almacén. Eso equivale a una página no comprada, que puede descuadrar `stashPages`.
- **Propuesta:** enviar el oro sobrante a un aviso de «oro pendiente» o a «Compartido», en lugar de crear una página.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B24 · Guardado y carga · Baja · Bug** · *Por confirmar*
- **Ubicación:** `src/game/persistence/db.ts`, `rawSet` y `rawGet`.
- **Qué pasa:**
  - Si una escritura en IndexedDB falla una vez (cuota llena), se guarda en localStorage.
  - Pero la lectura mira primero IndexedDB, así que en la siguiente carga se leería la versión vieja.
- **Propuesta:** guardar con fecha en los dos sitios y cargar la más reciente.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B25 · Código muerto · Baja · Rendimiento**
- **Ubicación:** `src/shared/art.ts`, líneas 49, 128, 165, 408 y 509 (`getImageData`).
- **Qué pasa:** al arrancar, la consola muestra 808 avisos «Multiple readback operations using getImageData…» por dispositivo. El arte se genera más lento de lo necesario.
- **Cómo lo he comprobado:** con el recorrido de Playwright en los tres dispositivos.
- **Propuesta:** crear esos lienzos con `getContext('2d', { willReadFrequently: true })`.
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B26 · Seguro de equipo · Baja · Interfaz** · *Por confirmar en pantalla*
- **Ubicación:** `src/core/expedition.ts`, `endExpedition` (línea 237): `lost` incluye todo lo que llevabas.
- **Qué pasa:** al morir, las piezas aseguradas salen en «Perdido» aunque te esperan reforjadas en Valerius (`reforged`).
- **Propuesta:** quitar de `lost` lo asegurado, o marcarlo como «Reforjado en Valerius».
- **¿Decisión?** No, el arreglo es obvio.
- **Esfuerzo:** Pequeño.

**B27 · Interfaz · Baja · Incongruencia de texto**
- **Ubicación:** `src/config/wanderers.ts`, línea 13 (`label: 'Riesgo medio'`). Se usa como `title` en `DungeonScreen.tsx` (líneas 230 y 441) y en la conversación (`TalkRisk`).
- **Qué pasa:** se quitó «Riesgo medio» del HUD, pero sigue al pasar el ratón por encima y en la cabecera de la conversación.
- **Propuesta:** decidirlo junto con B15.
- **¿Decisión?** Sí: ¿se mantiene la etiqueta de riesgo (por ejemplo, «Riesgo medio») en la conversación con el errante, o solo el triángulo?
- **Esfuerzo:** Pequeño.

## Decisiones que necesito de Pau

1. **B02.** Al recargar la página a mitad de una expedición, ¿qué pasa? ¿Cuenta como muerte, se abandona sin botín (como ahora) o se retoma donde estabas?
2. **B06.** Si se mantiene «abandonar sin pérdidas», ¿se devuelven el seguro y el plato gastados al bajar, o se cambia el aviso?
3. **B07.** Al quitarte una pieza asegurada, ¿se devuelve el seguro al momento o se queda pegado a la pieza para la próxima bajada? ¿Y al venderla o desguazarla?
4. **B10.** ¿Aceptas que lo más barato se compre y se venda por 1 moneda, o la venta debe ser siempre menor que la compra?
5. **B11.** ¿Cada mercader debe comprarte lo que él mismo vende, o la venta va siempre al especialista del oficio?
6. **B12.** ¿Cómo se presenta Grizk: prestamista de mercenarios, joyero o ambas cosas? ¿Debe vender alguna joya?
7. **B15.** ¿Se quita el ✓ de Kael en todas partes?
8. **B27.** ¿Se mantiene la etiqueta de riesgo («Riesgo medio») en la conversación con el errante, o solo el triángulo?

## Ampliación (11/12): revisión a fondo y código muerto

### Revisión a fondo

He revisado los sistemas que antes solo miré por encima. Además de leer el código, he hecho comprobaciones automáticas, sin cambiar nada:

| Sistema | Comprobación | Resultado |
|---|---|---|
| Habilidades | Para todas las habilidades: «(xN)», porcentajes y turnos del texto frente a sus datos y los de sus estados | Todo cuadra. Meditación y Sifón dicen «cerca del 40 %» y «cerca del 20 %», y es correcto porque el maná que dan se escala con el máximo. |
| Mazmorras | 40 semillas por subzona, con y sin errante y prisionero, pasadas por `validateDungeon` | Ningún problema y ninguna entidad repetida en la misma casilla. |
| Bestiario | Si sale cada enemigo con vida mayor que 0 | Salen todos. |
| Crafteo | Recetas (resultado, plano, nivel de estación, cantidades) y si cada objeto del juego se puede conseguir | Todo correcto. Cuatro runas parecían no tener origen, pero se fabrican en el atril (`data/runes.ts`). |
| Fórmulas de daño | Lectura de `rollDamage` y `bombDamage` | Dos hallazgos (B28 y B29). |
| Crítico y esquiva | Valores máximos posibles | Sin tope (B30). |

**B28 · Combate · Media · Bug** · *No lo toco: es lógica de combate, necesita tu permiso*
- **Ubicación:** `src/core/combat.ts`, los ataques anunciados de los enemigos (líneas ~495-512, `rollDamage` sin `evaded`).
- **Qué pasa:** Parpadeo dice «Esquivas el próximo ataque». El estado `evade` se comprueba en los ataques normales y en las habilidades, pero **no en los ataques anunciados de los enemigos** (los que preparan durante varios turnos), que es justo cuando más sirve.
- **Propuesta:** comprobar `evaded()` también ahí, como en las líneas 645 y 679.
- **¿Decisión?** Sí: ¿arreglo que Parpadeo esquive también los ataques anunciados?
- **Esfuerzo:** Pequeño.

**B29 · Combate · Baja · Incongruencia** · *Por decidir*
- **Ubicación:** `src/core/combat.ts`, `bombDamage` frente a `rollDamage`.
- **Qué pasa:** las bombas no aplican tus estados de daño (Grito de guerra, Concentración, etc.) ni la marca de «expuesto» del enemigo; los ataques sí.
- **¿Decisión?** Sí: ¿las bombas deben beneficiarse de esos estados?
- **Esfuerzo:** Pequeño.

**B30 · Combate · Baja · Riesgo**
- **Qué pasa:** el crítico y la esquiva no tienen tope. Con las clases jugables no llega a ser un problema: el crítico máximo ronda el 40 % y la esquiva el 18 %. Pero el pícaro (no jugable) sube 1 de crítico por nivel y superaría el 100 % antes del nivel 100.
- **Propuesta:** un tope (por ejemplo, 75 %) si algún día se activa el pícaro.
- **¿Decisión?** No por ahora.

### Código muerto (búsqueda automática con `ts-unused-exports`)

- **Lista completa:** `docs/auditoria-exports-sin-uso.txt`, con 340 exportaciones sin usar fuera de su archivo en 133 archivos.
- **Tipos (117):** no pesan en el juego. Basta con dejar de exportarlos cuando se toque cada archivo.
- **Valores sin uso ni dentro de su propio archivo (73):** son código muerto de verdad y se pueden borrar. No los he borrado: espero tu permiso. Ninguno se usa en las pruebas ni en los scripts. Algunos de `store.ts` y `kit/index.ts` son tipos o reexportaciones.

- `src/config/damage.ts`: PROFILE_NAME, MATERIAL_NAME, MATERIAL_HINT
- `src/config/gold.ts`: COLLECTOR_BUYS
- `src/config/ui.ts`: sized
- `src/config/wanderers.ts`: BETRAY_PORTAL_DIST
- `src/core/anatomy.ts`: bodyAtPct
- `src/core/armor.ts`: bodyThreats
- `src/core/crafting.ts`: fitsInBackpack
- `src/core/damage.ts`: hitsVitals
- `src/core/data/rarity.ts`: rarityColor
- `src/core/data/refuge.ts`: HEAT_NAME, COOK_EVENTS, getDish
- `src/core/data/subzoneItems.ts`: REUSED_BY_SUBZONE
- `src/core/data/tutorial.ts`: tutorialStepIndex
- `src/core/data/vendors.ts`: isVendorId
- `src/core/data/workshop.ts`: STATIONS, getCare
- `src/core/forge.ts`: forgeBlock
- `src/core/gender.ts`: textSex
- `src/core/inventory.ts`: freeSlots
- `src/core/loadout.ts`: FIST_SKILLS
- `src/core/mercenaries.ts`: STANCE_DESC
- `src/core/profile.ts`: isRecruit
- `src/core/refuge.ts`: stationBatch
- `src/core/save.ts`: saveSummary
- `src/core/sellRoutes.ts`: TRADE, BUYER_TAG
- `src/core/wallet.ts`: walletGold
- `src/game/music/director.ts`: stopMusic
- `src/game/persistence/db.ts`: saveProfile, deleteSave
- `src/game/state/internals.ts`: tutorialStepId
- `src/game/state/store.ts`: Toast, CombatKind, CombatSession, LootSession, Modal, DungeonHud, TutorialRun, getActiveCharacterId
- `src/game/ui/CarryBar.tsx`: HudLoad
- `src/game/ui/CureOffer.tsx`: CureOffer
- `src/game/ui/HeroStats.tsx`: LevelBar
- `src/game/ui/NeedsBars.tsx`: NeedsDots, NeedsPanel
- `src/game/ui/QuestNotes.tsx`: EmptySlot
- `src/game/ui/RefugePanels.tsx`: Dishes, ScrapPanel
- `src/game/ui/RepairPanel.tsx`: RepairPanel
- `src/game/ui/StationPanels.tsx`: StationCard, StationTile
- `src/game/ui/WorkshopPanels.tsx`: Needs
- `src/game/ui/combatActions.tsx`: attackSlot, SlotTile, UtilBtn
- `src/game/ui/common.tsx`: LoadoutPanel
- `src/game/ui/inventory.tsx`: DRAG_MIME
- `src/game/ui/kit/index.ts`: SubHead, IconSegOption, ScaleKey, ItemSlot, GridView, ItemIcon, Bar
- `src/game/ui/mapArt.ts`: mapArtUrl
- `src/game/ui/uiIcons.ts`: lockIcon
- `src/landing/mechanics.tsx`: MechanicsGrid, AlliesBlock
- `src/legal/LegalPage.tsx`: Ph
- `src/shared/device.ts`: isMobileLike, shareGameLink

## Decisiones (ampliación)

9. **B28:** ¿arreglo que Parpadeo esquive también los ataques anunciados de los enemigos?
10. **B29:** ¿las bombas deben aprovechar tus estados de daño y la marca de «expuesto»?
11. **Código muerto:** ¿borro los 73 valores sin uso de la lista?

### Resuelto (g278)
- **B28 arreglado:** Parpadeo también esquiva el ataque anunciado de los enemigos, entero (todos sus golpes). Prueba en `tests/intents.test.ts`.
- **Código muerto borrado:** las 67 piezas sin uso fuera de los cinco archivos que tienes que borrar tú, y lo que se quedó sin uso al quitarlas (importaciones y pequeñas funciones internas).
- **B29 arreglado (g279):** las bombas aprovechan la marca de «expuesto» del enemigo (como el resto de lo que le debilita); tus estados de daño no, por decisión.
- Los cinco archivos sin uso, borrados.

