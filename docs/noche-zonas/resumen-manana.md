# Resumen para la mañana · identidad de las zonas (26/12/2026)

> **Actualización, 26/12 por la mañana (g437):** aprobado y activado para todos. Ya no hace falta `?decor=nuevo`. Para ver el aspecto anterior en desarrollo, `?decor=viejo`; para saltar entre subzonas, `?zonas`. El oro del Panteón se ha quitado y el tutorial lleva el aspecto nuevo. Lo de abajo es el resumen tal como quedó de noche.

**Las diez subzonas están terminadas y se pueden jugar en la vista previa.** El juego normal no cambia. Cada sala muestra lo que dice su nombre: el Pozo Seco tiene un pozo.

## 1. Cómo verlo

**Maquetas y capturas:** abre `mockups/zonas-identidad/index.html` (doble clic). Es un solo archivo; toca una imagen para ampliarla. Tiene las diez juntas, el antes y el después, todas las salas, la comparación con los dioramas y los objetos.

**Jugarlo:**
1. Doble clic en `INICIAR-DESARROLLO.bat`.
2. Abre una **ventana privada** del navegador (así no tocas tu partida) y entra en `http://localhost:5173/play/?decor=nuevo`
3. Crea un personaje, cierra al Intendente con «Más tarde» y pulsa «Tutorial».
4. Dentro, a la derecha, pulsa **«Zonas»** y elige una de las diez. Los enemigos se quedan quietos; se cambia con el último botón de la lista.

Sin `?decor=nuevo` en la dirección, el juego es el de siempre. **En el móvil:** con el PC y el móvil en la misma red, abre una terminal en la carpeta, ejecuta `npm run dev -- --host` y entra desde el móvil en la dirección «Network» que salga, añadiendo `play/?decor=nuevo`.

## 2. Zonas

| # | Subzona | Identidad | Historia | Estado |
|---|---|---|---|---|
| 1 | Afueras del Bastión | Un camino embarrado de noche, entre empalizadas de bandidos y la muralla rota del Bastión. | La gente huyó del Bastión con lo puesto: los carros se quedaron en el barro, la guardia murió en la brecha y los bandidos acampan con lo que dejaron. | Vista previa terminada |
| 2 | El Bastión en ruinas | Salones de gala quemados, con la mesa puesta y la luna entrando por los ventanales. | El fuego empezó durante un banquete: la cena sigue servida, los tapices ardieron y la guardia murió en su puesto. | Vista previa terminada |
| 3 | Las mazmorras del Bastión | Celdas goteando verdín, con un brasero de hierros al rojo como única luz cálida. | Los presos contaban los días en la pared. Uno forzó la reja; los demás siguen encadenados donde los dejaron. | Vista previa terminada |
| 4 | El Osario de Umbravel | Muros enteros de calaveras y un mar de velas encendidas por alguien que sigue aquí. | Los monjes ordenaron a los muertos durante siglos. Un día dejaron de esperar a que murieran: la carretilla aún está cargada. | Vista previa terminada |
| 5 | Las Catacumbas Ahogadas | Galerías inundadas de agua negra, con hongos que brillan y una barca esperando pasajero. | El río entró y nadie salió. El Barquero sigue llevando ataúdes de una orilla a otra; las estatuas no dejan de llorar. | Vista previa terminada |
| 6 | El Panteón de los Nobles | Mármol blanco y oro bajo vidrieras azules: el único sitio limpio, y por eso da miedo. | Los nobles pagaron por no ser olvidados. Alguien abrió un sarcófago para robar y dejó el botín a medio camino. | Vista previa terminada |
| 7 | La Cripta Carmesí | Una capilla tomada por un culto: la piedra sangra y corre por canales hacia el altar. | El culto vació la cripta y la llenó de sangre. El círculo está dibujado y las velas negras, encendidas: el rito no ha terminado. | Vista previa terminada |
| 8 | Las Puertas del Abismo | La entrada del Infierno: basalto negro, pilonos con cara y una fragua que nunca se apaga. | Aquí se forjan las cadenas del Trono. Los sabuesos guardan el paso y las gárgolas cuentan quién entra; nadie apunta a los que salen. | Vista previa terminada |
| 9 | Los Ríos de Fuego | Islas de ceniza en medio de un mar de lava que lo ilumina todo desde abajo. | Hubo un pueblo a la orilla. Quedan cuatro muros ardiendo, un bosque de carbón y la barca del último que intentó cruzar. | Vista previa terminada |
| 10 | El Trono de las Cadenas | Un palacio de piedra negra sujeto por cadenas colosales sobre la nada, con todo mirando al trono. | Cada rey que bajó a por el Trono dejó su corona en el suelo. Sus almas siguen en las jaulas y su yelmo, en la pica. | Vista previa terminada |

No hay ninguna mina ni ningún bosque entre las zonas del juego, y no me los he inventado. De tus ideas de mina he usado los puntales y vigas (Túnel de las Ratas); de las de bosque, los árboles, las raíces y las tiendas rotas (Afueras y Catacumbas).

## 3. Objetos

**228 objetos y 158 grupos con sentido**, además de 15 estilos de muro y unos 50 suelos. Todo dibujado por código con la paleta del juego: nada de Magnific ni de imágenes generadas.

- **Se usan tal cual:** antorchas, portal, cofres, puertas, altares, trampas, vetas, plantas, sacos y criaturas.
- **Mismo objeto que en un diorama, dibujado de nuevo con volumen:** forja: cajas apiladas, maniquí con armadura, armero, estantería, chimenea, mesa de herramientas, archivo de huesos, fragua del abismo, yunque del abismo; patio: torre caída, estandarte bandido, estandarte de la orden, tapiz rasgado, brasero con hierros, brasero del ojo, pendón carmesí; portada: huesos, piedra rúnica de la salida, velas de la salida, círculo de la salida; portada / forja: caja; portada / patio: barril, barriles.
- **Ya existían en el juego y se han redibujado:** altar del juego: altar de la capilla, altar de hueso, altar profanado; criatura del juego: cuervo, nido de ratas, gárgola de obsidiana; decorado del juego: velas, charco, matojos, estatua de caballero, jaula colgante, ataúd abierto, ataúd de pie, urnas funerarias, mar de velas, monje de piedra, raíces gigantes, estatua que llora, ataúd a la deriva, raíces en el muro, velas negras, cristales de azufre, agujas de obsidiana, cadenas de hierro, lengua de lava, hilera de púas, jaula de almas; estación catre: litera; estación cocina: caldero, mesa de cocina, estante de cocina; hoguera del juego: hoguera; monedas del juego: montón de oro, monedas sueltas; pilar del juego: columna del castillo, pilar con verdín, columna inundada, columna de mármol, columna que sangra, columna encadenada, machón de la muralla, machón roto, puntal de madera, puntal con farol, puntal quemado, columna ennegrecida.
- **Nuevos (159):** en el apartado «Objetos» de cada zona en la página de maquetas, con etiqueta verde.

## 4. Archivos

**Existente tocado, solo uno:** `src/game/engine/DungeonScene.ts`, dos líneas añadidas:
- línea 1: `import { DECOR_NUEVO } from '../decor/flag';`
- línea 253, al final de `create()`: si el interruptor está puesto, carga y aplica el decorado.

**Nuevos:** en `src/game/decor/`, `flag.ts` (interruptor), `lienzo.ts` (dibujo), `suelos.ts`, `muros.ts`, `props-mazmorra.ts`, `props-cripta.ts`, `props-infierno.ts`, `props-columnas.ts`, `zonas.ts` (los datos: qué va en cada sala), `colocar.ts` (reglas), `index.ts` (lo aplica al mapa) y `selector.ts` (botón «Zonas»). Además, `tests/decor-zonas.test.ts`, `docs/noche-zonas/` y `mockups/zonas-identidad/`. También se añade la línea de siempre en `ESTADO_PROYECTO.md`.

## 5. Rendimiento (fotogramas por segundo, móvil 844 × 390)

| Subzona | Antes | Después | Antes, procesador ×4 más lento | Después, ×4 más lento | Dibujos en pantalla |
|---|---|---|---|---|---|
| Afueras del Bastión | 60,2 | 60,2 | 60,1 | 54,6 | 293 → 524 |
| El Bastión en ruinas | 60,2 | 60,2 | 60,2 | 53,2 | 375 → 645 |
| Las mazmorras del Bastión | 60,1 | 60,2 | 59,6 | 46,2 | 501 → 822 |
| El Osario de Umbravel | 60,2 | 60,2 | 59,4 | 52,5 | 415 → 665 |
| Las Catacumbas Ahogadas | 60,2 | 60,2 | 59,6 | 54,9 | 346 → 537 |
| El Panteón de los Nobles | 60,2 | 60,2 | 59,6 | 51,4 | 266 → 498 |
| La Cripta Carmesí | 60,2 | 60,2 | 59,4 | 46,9 | 402 → 642 |
| Las Puertas del Abismo | 60,3 | 60,2 | 57,9 | 42 | 370 → 599 |
| Los Ríos de Fuego | 60,1 | 60,2 | 60,2 | 53,5 | 313 → 548 |
| El Trono de las Cadenas | 60,1 | 60,2 | 60,3 | 51 | 313 → 537 |

60 es el máximo. **Esto no es un móvil de verdad:** se ha medido en un servidor sin tarjeta gráfica, donde pintar píxeles es lo más caro. Con el procesador frenado hay bajada en todas; la peor es Puertas del Abismo. Falta probarlo en tu móvil.

## 6. Problemas y pendientes

**Resueltos durante la noche:**
- Las luces nuevas hacían que los enemigos te vieran donde antes no, porque el juego usa la misma luz para dibujar y para decidir si te ven. Ahora van separadas, y la del juego es idéntica con y sin decorado.
- Algunas salas perdían su objeto principal. Ahora aparece en el 95–100 % de los casos, según la subzona.
- El código llegó a colarse en la web compilada. Ahora no se incluye.

**Comprobado en la versión final:** 718 pruebas; con el interruptor apagado, las diez subzonas iguales a g435; 600 mapas sin nada tapado ni aislado; 30 mapas recorridos del inicio al portal; cofre, combate y extracción en tres subzonas.

**Pendiente:**
- Probarlo en un iPhone y un Android de verdad.
- Los dioramas de oficios de **mina, mercado y alquimia no están en el repositorio**. He comparado con la forja y los otros dos de la web. Si me los pasas, completo la comparación.
- Las antorchas y los cofres son los mismos en todas las zonas.
- Las pantallas de combate siguen con su fondo actual.

**Tutoriales: revisados, sin cambios.** Al implementarlo habrá que actualizar uno: el tutorial inicial usa un mapa propio hecho a mano, que se quedaría con el aspecto antiguo. Los mini tutoriales señalan botones, no el escenario, y no hay que tocarlos.

## 7. Decisiones que he tomado

1. **El interruptor solo funciona en tu PC** (modo desarrollo), como `?debug`: nadie lo puede activar en la web publicada.
2. **Las escenas dependen del nombre de la sala**, que el generador ya ponía. Así los mapas siguen siendo aleatorios, pero cada sala tiene sentido.
3. **Los muros de delante se recortan** y los de detrás suben a dos pisos. Se ve más suelo y parece un diorama.
4. **Los objetos grandes chocan**, siempre dentro de las salas y nunca en pasillos. Los enemigos te persiguen en línea recta, así que alguno puede tropezar: en la peor subzona, 4 o 5 de cada 100 dejan de llegar.
5. **Un enemigo bajo una luz nueva se ve desde más lejos.** Él no te ve antes: solo cambia lo que ves tú.
6. **El decorado suelto de hoy desaparece** en la vista previa y los pilares cambian de dibujo en su misma casilla.
7. **Rótulo de la sala con borde negro**, porque no se leía sobre los muros claros.
8. **Nada de lo oculto se delata:** cerca de una sala secreta no hay muros altos, marcas ni paisaje.

## 8. Decisiones que necesito de ti

1. **¿Implemento las diez zonas?** Recomiendo que sí, todas: si solo cambian unas, las demás parecerán sin acabar.
2. **¿Luz violeta en todas las salidas?** Recomiendo que sí. Se reconoce de lejos y en el Infierno el portal deja de verse rosa.
3. **¿Se activa por defecto?** Todavía no: primero pruébalo en tu móvil.
4. **¿Te confunden los objetos que no se pueden abrir** (mochilas, sacos, oro)? Recomiendo dejarlos salvo el **oro del Panteón**, que parece botín. Yo lo quitaría.
5. **¿Aceptas que los objetos choquen?** Recomiendo que sí. La alternativa es atravesarlos, y queda peor.
6. **¿Te sobra algo?** Mira sobre todo los ganchos y el penitente de la Carmesí y la horca de Afueras. Son lo más duro.
7. **¿El tutorial con el aspecto nuevo?** Recomiendo que sí, en la misma entrega en que se active: es lo primero que ve un jugador.

## 9. Plan para implementarlo

1. **Prueba tuya:** recorrer las diez, decir qué quitas y mirar cómo va en tu móvil.
2. **Ajustes y rendimiento:** tus cambios y, si va justo, una versión ligera para móviles con menos luces.
3. **Mazmorra activada por defecto** (subzonas 1–3) con el tutorial actualizado. Es lo que juega todo el mundo.
4. **Cripta e Infierno**, cada una con su repaso.
5. **Remates:** fondos de combate a juego con cada subzona, capturas nuevas para la web y retirar el decorado antiguo.
