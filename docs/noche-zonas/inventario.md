# Inventario de zonas (26/12/2026)

Sacado del código (`core/data/subzones.ts`, `core/dungeonGen.ts`, `game/engine/DungeonScene.ts`, `shared/art.ts`). No se ha inventado ninguna zona.

## 1. Zonas y subzonas

Hay **3 zonas y 10 subzonas**. Las diez son **procedurales** (mapa nuevo en cada bajada, a partir de una semilla), de **combate y extracción** a la vez: no hay ninguna zona segura dentro de la expedición (la zona segura es el Bastión, que son pantallas, no un mapa). En todas, el inicio es «Sala del Umbral» y la salida, el portal violeta de «Puerta de Ceniza».

Aparte hay dos mapas fijos: el del tutorial (`core/data/tutorial.ts`) y `CRYPTS_OF_UMBRAVEL` (`core/dungeon.ts`), que solo se usa si no hay mapa. **Esta noche no se tocan.**

### 1. Afueras del Bastión · `afueras`

- **Zona:** La Mazmorra · niveles 1–10
- **Temática actual:** Murallas rotas, empalizadas y hogueras de bandidos bajo la niebla.
- **Tamaño:** 46 × 40 casillas; de 6 a 8 salas de 7–11 × 6–10; pasillos de 2 casillas
- **Enemigos:** Bandido saqueador, Arquero renegado, Lobo famélico, Cuervo carroñero · élite: Capitán de bandidos · jefe: Mordrek el Desertor (en «Puerta del Castillo»)
- **Salas:** Camino Embarrado, Empalizada, Cobertizo Quemado, Puesto de Guardia, Brecha de la Muralla, Patio de las Horcas, Pozo Seco, Establos Vacíos, Torre Caída, Campamento Bandido
- **Baldosas de hoy:** suelo `mud` y muro `palisade`, con un tinte de luz para toda la subzona (0.86, 0.94, 1.12)
- **Decorado de hoy:** `grass`, `stake`, `barrel`, `crate`, `rubble`, `bones`: de 1 a 3 objetos sueltos por sala, elegidos al azar
- **Capturas del «antes»:** `mockups/zonas-identidad/index.html#afueras` (escritorio 1920 × 1080, tableta y móvil 844 × 390)

### 2. El Bastión en ruinas · `castillo`

- **Zona:** La Mazmorra · niveles 10–20
- **Temática actual:** Salones de tapices quemados y una guardia que no sabe que ha muerto.
- **Tamaño:** 44 × 38 casillas; de 7 a 9 salas de 6–10 × 5–9; pasillos de 2 casillas
- **Enemigos:** Esqueleto guerrero, Armadura hueca, Criado ahorcado, Murciélago cavernario · élite: Caballero de la guardia caída · jefe: El Senescal Quemado (en «Estrado del Senescal»)
- **Salas:** Gran Salón, Capilla del Castillo, Galería de Retratos, Cocinas, Armería, Patio de Armas, Biblioteca Quemada, Salón del Trono Vacío, Dormitorio de la Guardia, Escalera de Caracol
- **Baldosas de hoy:** suelo `rug` y muro `brick`, con un tinte de luz para toda la subzona (1.1, 0.96, 0.84)
- **Decorado de hoy:** `banner`, `barrel`, `candles`, `statue`, `rubble`, `crate`: de 1 a 3 objetos sueltos por sala, elegidos al azar
- **Capturas del «antes»:** `mockups/zonas-identidad/index.html#castillo` (escritorio 1920 × 1080, tableta y móvil 844 × 390)

### 3. Las mazmorras del Bastión · `calabozos`

- **Zona:** La Mazmorra · niveles 20–30
- **Temática actual:** Celdas, cadenas y túneles húmedos. Al fondo, el osario.
- **Tamaño:** 40 × 34 casillas; de 8 a 10 salas de 4–7 × 4–6; pasillos de 1 casilla
- **Enemigos:** Rata de osario, Torturador, Preso enloquecido, Gusano de pozo · élite: El Verdugo · jefe: Señor del Osario (en «Trono del Osario»)
- **Salas:** Celdas de Castigo, Sala del Potro, Desagüe, Pozo de los Olvidados, Galería de Cadenas, Celda del Penitente, Cisterna Negra, Túnel de las Ratas, Osario, Archivo de Huesos
- **Baldosas de hoy:** suelo `wet` y muro `brick`, con un tinte de luz para toda la subzona (0.9, 1, 0.92)
- **Decorado de hoy:** `cage`, `chain`, `bones`, `skull`, `puddle`, `rubble`: de 1 a 3 objetos sueltos por sala, elegidos al azar
- **Capturas del «antes»:** `mockups/zonas-identidad/index.html#calabozos` (escritorio 1920 × 1080, tableta y móvil 844 × 390)

### 4. El Osario de Umbravel · `osario`

- **Zona:** La Cripta · niveles 30–40
- **Temática actual:** Paredes de calaveras y polvo de hueso. Aquí empiezan las criptas.
- **Tamaño:** 42 × 36 casillas; de 8 a 10 salas de 5–8 × 5–8; pasillos de 1 casilla
- **Enemigos:** Necrófago, Arquero de hueso, Coloso de huesos, Monje del osario · élite: Caballero del sepulcro · jefe: El Abad de los Huesos (en «Altar de Hueso»)
- **Salas:** Galería de Nichos, Osario Mayor, Pasillo de Calaveras, Cámara de las Velas, Capilla de Hueso, Fosa Común, Claustro Hundido
- **Baldosas de hoy:** suelo `bone` y muro `bone`, con un tinte de luz para toda la subzona (0.82, 0.84, 0.98)
- **Decorado de hoy:** `bones`, `skull`, `urn`, `candles`, `coffin`: de 1 a 3 objetos sueltos por sala, elegidos al azar
- **Capturas del «antes»:** `mockups/zonas-identidad/index.html#osario` (escritorio 1920 × 1080, tableta y móvil 844 × 390)

### 5. Las Catacumbas Ahogadas · `catacumbas`

- **Zona:** La Cripta · niveles 40–50
- **Temática actual:** Agua negra hasta el tobillo y lamentos bajo la niebla.
- **Tamaño:** 44 × 38 casillas; de 7 a 9 salas de 5–9 × 5–8; pasillos de 2 casillas
- **Enemigos:** Espectro lamentador, Ahogado, Sanguijuela de cripta, Plañidera · élite: La Dama del Agua · jefe: El Barquero de las Aguas Negras (en «Embarcadero del Barquero»)
- **Salas:** Galería Inundada, Cisterna de los Votos, Embarcadero Podrido, Sala de las Raíces, Pozo del Lamento, Nichos Anegados, Puente de Huesos
- **Baldosas de hoy:** suelo `wet` y muro `brick`, con un tinte de luz para toda la subzona (0.6, 0.9, 1.12)
- **Decorado de hoy:** `puddle`, `roots`, `urn`, `bones`, `coffin`: de 1 a 3 objetos sueltos por sala, elegidos al azar
- **Capturas del «antes»:** `mockups/zonas-identidad/index.html#catacumbas` (escritorio 1920 × 1080, tableta y móvil 844 × 390)

### 6. El Panteón de los Nobles · `panteon`

- **Zona:** La Cripta · niveles 50–60
- **Temática actual:** Mármol, oro sucio y sarcófagos labrados. Los nobles no quieren visitas.
- **Tamaño:** 46 × 40 casillas; de 7 a 8 salas de 7–10 × 6–9; pasillos de 2 casillas
- **Enemigos:** Sacerdote no-muerto, Guardián de tumbas, Noble embalsamado, Gárgola de mármol · élite: Duelista espectral · jefe: La Reina Velada (en «Trono Velado»)
- **Salas:** Panteón Olvidado, Sala de los Sarcófagos, Capilla del Silencio, Galería de Estatuas, Cámara del Tesoro, Mausoleo Dorado, Cripta de los Duques
- **Baldosas de hoy:** suelo `marble` y muro `marble`, con un tinte de luz para toda la subzona (0.96, 0.9, 1.14)
- **Decorado de hoy:** `statue`, `coffin`, `candles`, `urn`, `banner`: de 1 a 3 objetos sueltos por sala, elegidos al azar
- **Capturas del «antes»:** `mockups/zonas-identidad/index.html#panteon` (escritorio 1920 × 1080, tableta y móvil 844 × 390)

### 7. La Cripta Carmesí · `carmesi`

- **Zona:** El Infierno · niveles 60–70
- **Temática actual:** La piedra suda sangre y huele a azufre. El Infierno está cerca.
- **Tamaño:** 42 × 36 casillas; de 8 a 9 salas de 5–9 × 5–8; pasillos de 1 casilla
- **Enemigos:** Diablillo de brasas, Cultista de la Llama, Necrófago sangrante, Penitente desollado · élite: Sumo sacerdote del Umbral · jefe: Vharok, Guardián del Umbral (en «La Puerta que Sangra»)
- **Salas:** Altar Profanado, Grieta de Brasas, Capilla Roja, Sala de la Sangre Seca, Nichos Calcinados, Pozo del Umbral
- **Baldosas de hoy:** suelo `blood` y muro `brick`, con un tinte de luz para toda la subzona (1.28, 0.62, 0.62)
- **Decorado de hoy:** `candles`, `brazier`, `bones`, `coffin`, `chain`, `spikes`: de 1 a 3 objetos sueltos por sala, elegidos al azar
- **Capturas del «antes»:** `mockups/zonas-identidad/index.html#carmesi` (escritorio 1920 × 1080, tableta y móvil 844 × 390)

### 8. Las Puertas del Abismo · `puertas`

- **Zona:** El Infierno · niveles 70–80
- **Temática actual:** Roca negra, ríos de lava y puentes de obsidiana.
- **Tamaño:** 46 × 40 casillas; de 7 a 9 salas de 6–10 × 6–9; pasillos de 2 casillas
- **Enemigos:** Can del abismo, Invocador de azufre, Elemental de magma, Gárgola de obsidiana · élite: Domador de canes · jefe: Ignaroth, Señor de la Fragua (en «La Gran Fragua»)
- **Salas:** Puente de Obsidiana, Pozo de Brasas, Fragua del Abismo, Galería de Azufre, Paso de las Cadenas, Mirador de Lava
- **Baldosas de hoy:** suelo `lava` y muro `rock`, con un tinte de luz para toda la subzona (1.32, 0.74, 0.54)
- **Decorado de hoy:** `lava`, `crystal`, `brazier`, `rubble`, `chain`, `spikes`: de 1 a 3 objetos sueltos por sala, elegidos al azar
- **Capturas del «antes»:** `mockups/zonas-identidad/index.html#puertas` (escritorio 1920 × 1080, tableta y móvil 844 × 390)

### 9. Los Ríos de Fuego · `rios`

- **Zona:** El Infierno · niveles 80–90
- **Temática actual:** Lagos de lava, islas de roca y ceniza que no deja de caer.
- **Tamaño:** 50 × 42 casillas; de 6 a 8 salas de 8–12 × 7–10; pasillos de 2 casillas
- **Enemigos:** Tentadora del pozo, Caballero infernal, Desollador, Alma ardiente · élite: Carcelero de cadenas · jefe: La Bestia de Azufre (en «Cubil de Azufre»)
- **Salas:** Lago de Lava, Isla de Ceniza, Cámara del Tormento, Pozo de Azufre, Ruinas Ardientes, Orilla Negra
- **Baldosas de hoy:** suelo `lava` y muro `rock`, con un tinte de luz para toda la subzona (1.36, 0.7, 0.5)
- **Decorado de hoy:** `lava`, `crystal`, `rubble`, `bones`, `brazier`: de 1 a 3 objetos sueltos por sala, elegidos al azar
- **Capturas del «antes»:** `mockups/zonas-identidad/index.html#rios` (escritorio 1920 × 1080, tableta y móvil 844 × 390)

### 10. El Trono de las Cadenas · `trono`

- **Zona:** El Infierno · niveles 90–100
- **Temática actual:** Una fortaleza de cadenas sobre el vacío. Más abajo no hay nada.
- **Tamaño:** 48 × 42 casillas; de 8 a 10 salas de 6–10 × 6–9; pasillos de 2 casillas
- **Enemigos:** Señor del foso, Heraldo encadenado, Engendro del abismo, Devorador de almas · élite: Heraldo de Belzar · jefe: Belzar, Señor de las Cadenas (en «Trono de las Cadenas»)
- **Salas:** Sala de las Cadenas, Puente sobre el Vacío, Cámara del Tormento, Forja de Grilletes, Antesala del Trono, Galería de los Condenados
- **Baldosas de hoy:** suelo `lava` y muro `rock`, con un tinte de luz para toda la subzona (1.22, 0.52, 0.56)
- **Decorado de hoy:** `chain`, `spikes`, `brazier`, `lava`, `skull`: de 1 a 3 objetos sueltos por sala, elegidos al azar
- **Capturas del «antes»:** `mockups/zonas-identidad/index.html#trono` (escritorio 1920 × 1080, tableta y móvil 844 × 390)

## 2. Por qué se ven monótonas

1. El suelo es un solo material con cuatro variantes en todo el mapa: ninguna sala se distingue de otra por el suelo.
2. Los muros tienen un piso (22 px). En los dioramas de la web están apilados y con almenas.
3. El decorado son de 1 a 3 objetos al azar por sala, sin relación entre ellos ni con el nombre de la sala. En el código están marcados como «marcadores hasta el arte definitivo».
4. El pilar es el mismo en las diez subzonas.
5. Todo el mapa lleva un único tinte: en el Infierno, incluso el portal violeta se ve rosa.
6. Fuera de los muros no hay nada: negro.

## 3. Cómo se dibuja el mapa

- **Dónde se definen las zonas:** `src/core/data/subzones.ts` (niveles, criaturas, nombres de sala, forma del mapa, tinte y decorado) y `TILESETS` en `src/shared/art.ts` (baldosas).
- **Generación:** `src/core/dungeonGen.ts`. Con una semilla coloca salas rectangulares, las une con pasillos y reparte portal, jefe, élite, errante, prisionero, pilares, vetas, plantas, cofres, puertas, trampas, antorchas y decorado. `validateDungeon` comprueba que todo se alcanza.
- **Isometría:** casilla de 32 × 16 px; `iso(x, y) = ((x − y) · 16, (x + y) · 8)`. Zoom entero de ×2 a ×4 según el alto de la ventana.
- **Capas y orden:** suelo (−10), trampas (−9), decorado plano (−8), sombras y todo lo que está de pie por `(x + y) · 10`, brillos (99990) y marcas (99980 y más).
- **Colisiones:** se puede pisar lo que es suelo, no tiene pilar (`pillars`) y no es una puerta cerrada. El decorado de hoy no choca.
- **Iluminación:** cada 90 ms se calcula la luz de cada casilla (jugador, antorchas y portal) y se aplica como tinte a sus dibujos. Lo no visto no se dibuja; lo ya visto queda en penumbra. **Ojo:** esa misma luz decide si un enemigo te ve, así que el decorado no puede cambiarla.
- **Texturas:** se dibujan por código al entrar (`game/engine/textures.ts`), cada una en su propio lienzo.

## 4. Dioramas de referencia

| Diorama | Dónde está | Qué usa |
|---|---|---|
| Portada y menú: mazmorra con portal | `src/landing/Diorama.tsx` | Portal, pilares, cofre abierto, antorchas, héroe, mago, esqueleto, murciélago |
| Mazmorra con portal, esqueleto y lobo | `src/landing/scenes.tsx` → `explora` | Baldosas de las mazmorras, muros apilados a 10 y 20 px, antorchas, portal, cofre rico, pilar, barril, huesos, calavera, lobo, esqueleto, murciélago |
| Forja con yunque, horno y maniquí | `src/landing/scenes.tsx` → `crea` | Baldosas del castillo, horno, banco y maniquí de `stationArt.ts`, yunque, barril, caja, veta, mena, lingote, pico |
| Patio con almenas, banderas y guardias | `src/landing/scenes.tsx` → `construye` | Barro de las Afueras, losa del castillo, torres apiladas, almenas, saeteras, banderas rojas, estandarte, brasero, curtiduría, Vesper y Nira |
| Salas de zona | `src/landing/ZoneRoom.tsx` | Baldosas, decorado y criaturas de la Mazmorra, la Cripta y el Infierno |

**Dioramas de oficios:** la forja es el diorama `crea`. **Los de mina, mercado y alquimia no están en el repositorio** (buscados en `src/`, `public/`, `docs/` y `mockups/`): solo existen los dibujos de 20 × 26 px de cada estación, en `src/game/ui/stationArt.ts`. Si los tienes en otra carpeta, pásamelos y los añado a la comparación.

## 5. Qué se puede reutilizar

- **Tal cual en la vista previa:** antorchas, portal (6 fotogramas), cofres (3 tipos), puertas, rastrillo, altares, trampas, vetas, plantas, sacos, sombras, resplandores y todas las criaturas.
- **Como modelo** (mismo objeto, dibujado de nuevo con volumen isométrico): barril, caja, brasero, estandarte, yunque, horno, maniquí, armero, estantería, mesa, caldero, litera, ataúd, urnas, velas, jaula, cadenas, cristal, púas, estatua y raíces.
- **Baldosas:** `TILESETS` (10 subzonas) y `drawFloorTs` / `drawWallTs`. Los muros nuevos parten de sus colores.
