# Misiones en partida y chincheta (plan, 13/12 · g295)

Estado: **aprobado e implementado (g295)**. Cambio tras revisar: **se mantiene la estrella ★ para «fijada»** (más minimalista); la chincheta no se usa. El marcador del mapa sigue siendo el «!» dorado. Capturas en `mockups/misiones-en-partida/index.html`.

## 1. Análisis previo

**Dónde se pintan hoy las misiones fijadas en partida**
- `DungeonScreen.tsx`, `PinnedQuestsHud`: escritorio y tableta dentro de `Companions` (columna `UnderHero`, a la izquierda); móvil en `PhoneRight` (derecha, ancho `w-40`, texto «★ Nombre» cortado + «n/m»).
- Fuera de la mazmorra: tarjeta «jugar-pinned» en `screens/Jugar.tsx` («★ Nombre n/m»).

**Tipos de objetivo** (`core/data/quests.ts`, 31 misiones)

| Tipo | Nº | Datos | Progreso en partida |
|---|---|---|---|
| `kill` | 10 | enemigo (`target`), cantidad | en vivo (`expedition.kills`) |
| `kill_boss` | 3 | jefe, 1 | en vivo |
| `deliver` | 10 | objeto, cantidad | lo que hay en mochila y alijo |
| `open_chest` | 1 | tipo de cofre (`rich`), cantidad | en vivo (`expedition.chestsOpened`) |
| `mine` | 1 | cantidad de vetas | en vivo (`expedition.veinsMined`) |
| `extract` | 1 | — | al salir |
| `extract_value` | 3 | monedas | al salir |
| `extract_zone` | 2 | zona | al salir |

Grupos para el icono: **enemigo** (kill, kill_boss), **objeto/entrega** (deliver), **lugar** (extract*, vetas, cofres). El dibujo es el mismo que ya usa la lista de Misiones (`objective()` en `QuestNotes.tsx`): la criatura, el objeto, la veta, el cofre o el portal.

**Cuántas se pueden fijar**: no hay límite propio; como mucho 5 activas (`acceptBlock`), así que hasta 5 fijadas.

**Hallazgo**: en la ventana de Misiones (todos los dispositivos usan `DeskDetail`) **no hay botón para fijar** y la chincheta de las tarjetas está oculta (`.qx .qj-nail{display:none}`). Hoy solo se puede fijar desde el tablón de cada mercader (`QuestNotes`). La propuesta añade el botón.

## 2. Propuesta

1. **Posición**: `QuestTracker` (nuevo) bajo la fila de botones de menú, alineado con su borde derecho, en los tres dispositivos. Sale de `UnderHero` y de `PhoneRight`. La columna izquierda queda para héroe, beneficios (a su derecha), aliado, mercenario y aviso de rival.
2. **Formato**: chincheta · dibujo del objetivo (28 px, escala entera) · «Acción: objetivo» · progreso. Acciones: Matar, Derrotar, Conseguir, Abrir, Picar, Salir. El texto se corta con «…» si no cabe; el progreso nunca. Texto 14 px (como el resto del HUD), número 15 px; cada línea 44 px de alto. Anchos: 300 (escritorio), 280 (tableta), 232 (móvil).
3. **Detalle al tocar**: panel con título, descripción, pista de dónde está («Está en: Afueras del Bastión», «Se abren con Llave de hierro», «Necesitas un pico», …), recompensas (las mismas de la nota) y quién la encarga. Abre hacia abajo, alineado a la derecha; se recoloca si no cabe. Ratón: al pasar por encima o con clic; táctil: se cierra tocando fuera. Usa el mismo panel y la misma mecánica que los beneficios (`panel` + cierre con `pointerdown` fuera).
4. **Feedback**: al subir el número, destello dorado breve del borde y el número crece un momento (4 pasos, sin suavizado). Al cumplirla, «✓ Misión completada» en verde 3,5 s; luego el texto cambia a lo que falta: «Sal y cóbrala con Garth» / «Sal y entrégalo a Grizk» / «Cóbrala con Nira», con el número en verde. Con reducir movimiento, sin destello.
5. **Varias**: orden por relevancia = **la más cercana a completarse** (progreso / total); si empatan, **la última fijada**. Móvil muestra 1 y un botón «+N» que despliega el resto hacia abajo («Ver menos» para cerrarlo); tableta hasta 3 y escritorio hasta 4 antes del «+N».

## 3. Medidas (px, [arriba, abajo, izquierda, derecha])

| | Botones de menú | Misiones (3 fijadas) | Poción | Choque |
|---|---|---|---|---|
| Escritorio 1920×1080 | 12–56, 1708–1908 | 64–208, 1608–1908 | 996–1060 | no |
| Tableta 1180×820 | 20–64, 960–1160 | 72–216, 880–1160 | 748–800 | no |
| Móvil 844×390 | 12–56, 638–832 | 62–155 (1 + «+2»), 600–832 | 326–378 | no |

Móvil con «+2» abierto: 62–252; queda por encima de la poción (326) y lejos del joystick (izquierda) y del reloj (centro). El héroe siempre está en el centro, la tarjeta no lo tapa.

## 4. Estrella (decisión final: se mantiene)

| Sitio | Queda |
|---|---|
| Partida (`QuestTracker`) | ★ dorada delante de cada misión |
| Botón del tablón (`QuestNotes`) | «★ Fijada» / «☆ Fijar» (sin cambios) |
| Ventana de Misiones (`QuestJournal`) | **nuevo** botón «☆ Fijar» / «★ Fijada» junto a «Abandonar misión» (antes no se podía fijar desde aquí) |
| Jugar | «★ Nombre» (sin cambios) |
| «★ Todos los mercaderes», «★ Último», legendarias | otros usos, sin cambios |

El objetivo en el mapa usa el «!» dorado: se distingue de la estrella por la forma.

## 5. Marcador de objetivo en el mundo: viable ahora

- Ya existe el sistema de marcas sobre criaturas (`Mob.marker`, la calavera roja de peligro). Se añade una segunda (`qmark`): «!» dorado (5×11 px, contorno del juego, escala entera), textura `quest_mark` en `art.ts`.
- Lo llevan: criaturas que pide una misión de caza o de jefe, cofres del tipo que pide una misión de cofres y vetas si hay una misión de picar. Las misiones de entregar (el objeto sale del botín) y de salir no tienen marca en el mapa.
- Fijada: opaco. **Sin fijar: a medias (50 %)**, para que no compita con las fijadas pero siga ayudando.
- Va encima del sprite sin taparlo; si la criatura ya lleva la calavera, el «!» se pone encima de ella. Desaparece al cumplir ese objetivo (la cuenta llega al total), al morir la criatura, al abrir el cofre o al picar la veta.
- Se distingue de la chincheta por la forma (signo vertical y fino frente a la cabeza redonda con aguja) y por el color (dorado frente a rojo).
- Lectura de datos en `core/questMarks.ts` (solo lee; no toca las misiones). Se recalcula cada 0,5 s.

## 6. Archivos

- Nuevos: `src/game/ui/QuestTracker.tsx`, `src/core/questMarks.ts`.
- Cambian: `DungeonScreen.tsx` (quita `PinnedQuestsHud`, añade `QuestTracker`), `QuestJournal.tsx` (botón Fijar, chincheta visible), `shared/art.ts` (`drawQuestMark`), `engine/textures.ts`, `engine/DungeonScene.ts` (marcas), `game.css`.
- Pruebas y scripts: nuevo `scripts/misiones-partida-check.cjs`. `scripts/misiones-check.cjs` ya fallaba antes de este cambio (busca las pestañas por mercader de la ventana de Misiones antigua); su parte de la mazmorra (`hud-pinned`) sigue valiendo.
- Sin cambios en la lógica, objetivos ni recompensas; sin cambios en las partidas guardadas.
- Tutoriales: el de Misiones habla de «fijarla» (sigue valiendo). Revisaré si alguno menciona la estrella; de momento ninguno.
