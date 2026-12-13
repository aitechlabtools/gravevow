# Plan · Beneficios temporales de la comida y la bebida (propuesta, 11/12)

Aprobado e implementado el 12/12. Ajustes al implementar: Garth vende lo verde (rango 0) y lo azul (rango 1); los precios de venta se ajustaron para que cocinar comprando ingredientes nunca dé beneficio; lo que se acaba en combate sigue sumando hasta el final del combate; en Estado, cada beneficio es una tarjeta junto a las necesidades. Decisiones ya tomadas por el usuario: los platos del Bastión siguen como preparación (opción B); se crea comida nueva de rareza verde a dorada; los ingredientes salen del botín y, si tiene sentido, algún plato elaborado también.

## 1. Análisis

**Tiempo.** La mazmorra va en tiempo real, con reloj propio (`core/clock.ts`) que se para con cualquier menú o ventana, en combate (pantalla aparte), con la pestaña oculta y con el resumen. Las necesidades ya se gastan por **pulso**: 6 s de exploración o una ronda de combate (`config/needs.ts`). El analgésico ya dura pulsos.

**Comida y bebida que hay** (`config/food.ts`, todas de Garth):

| Objeto | Rareza | Efecto | Origen |
|---|---|---|---|
| Pan duro, Manzana arrugada, Ración de viaje, Cecina, Queso curado | Común | Saciedad (y algo de hidratación o descanso) | Tienda de Garth, botín |
| Odre de agua, Vino aguado, Té de raíz amarga | Común | Hidratación (y algo de descanso) | Tienda de Garth, botín |
| Guiso del Bastión, Caldo especiado | Poco común | Platos: solo en el Bastión; dan preparación para toda la incursión | Cocina de Garth |

No existe comida azul, morada ni dorada.

**Efectos temporales reutilizables.**
- Pulsos del reloj de la mazmorra (necesidades, analgésico, sangrado): sirven para descontar la duración.
- `Expedition.prep` (preparación de los platos): se queda como está.
- Los atributos ya suman bonos de equipo, runas y estados; los beneficios entran por esa misma suma.

**Botón de pociones.** Escritorio: `DesktopPotion` en `DungeonScreen.tsx`, 64 px abajo a la derecha. Tableta y móvil: `touch-potion` dentro de `touch-buttons` (`TouchControls.tsx`), junto a «Usar». Los círculos van a su izquierda, del mismo tamaño y estilo.

## 2. Unidad de duración

**Pulsos**, como las necesidades: 6 s de exploración o una ronda de combate. No corren con menús, ventanas, la pestaña oculta ni el resumen. Así el beneficio se gasta sobre todo en lo que importa (combate) y nunca en pausa.

| Rareza | Duración | Equivale a |
|---|---|---|
| Verde | 40 pulsos | 4 min explorando o 40 rondas |
| Azul | 80 pulsos | 8 min o 80 rondas |
| Morado | 120 pulsos | 12 min o 120 rondas |
| Dorado | 120 pulsos | 12 min o 120 rondas |

## 3. Tabla de valores

Referencia del Guerrero a nivel 1: 125 de vida, 20 de ataque, 18 de defensa, 9 de velocidad; regenera 0 de Ímpetu por ronda (el Mago, 1 de Maná). Poción de vida: +45 al momento. Grito de guerra: +30 % de daño durante 3 turnos.

| Objeto (nuevo) | Rareza | Ranura | Sacia / hidrata | Beneficio | Duración | Receta (Cocina de Garth) | Por qué |
|---|---|---|---|---|---|---|---|
| Pan con miel | Verde | Comida | Sacia +25 | +1 de Ímpetu o Maná cada 2 rondas | 40 | Nv 1: harina + panal silvestre | La miel da energía. Unos 10 puntos en un combate largo: menos que una poción de maná (25). |
| Brocheta asada | Verde | Comida | Sacia +30 | +6 vida máxima | 40 | Nv 1: carne en salazón + madera vieja | Carne = aguante. 5 % de la vida base. |
| Infusión de hierbas | Verde | Bebida | Hidrata +25 | Sangrado: −25 % de daño por pulso | 40 | Nv 1: hierba amarga + odre de agua | Hierba que cierra heridas. No para el sangrado: la venda sigue haciendo falta. |
| Estofado de viaje | Azul | Comida | Sacia +35 | +12 vida máxima | 80 | Nv 2: carne en salazón ×2 + setas + harina | Guiso de carne = vida. 10 % de la base. |
| Pez ciego ahumado | Azul | Comida | Sacia +25 | +1 velocidad | 80 | Nv 2: pez ciego + madera vieja | Pescado = ligereza. +1 de 9; dentro del tope de iniciativa. |
| Sopa de huesos | Azul | Bebida | Hidrata +25, sacia +10 | Sangrado −25 % y +1 de vida cada 4 pulsos (máx. 15) | 80 | Nv 2: polvo de hueso + agua + hierba amarga | Sopa caliente. Como mucho 15 de vida en 80 pulsos: un tercio de una poción, y lento. |
| Vino especiado | Azul | Bebida | Hidrata +20 | +2 ataque | 80 | Nv 2: vino agrio + hierba amarga + panal | Vino = valor. 10 % del ataque base; el Grito da más pero dura 3 turnos. |
| Pastel del cazador | Morado | Comida | Sacia +40 | +18 vida máxima y +2 defensa | 120 | Nv 3: harina + carne + leche de cabra + setas | Plato completo. 14 % de vida y 11 % de defensa. |
| Licor de brasas | Morado | Bebida | Hidrata +15 | +3 ataque y +1 velocidad | 120 | Nv 3: vino agrio ×2 + sangre de demonio | Infernal y caro (sangre de demonio). 15 % de ataque. |
| Festín de Garth | Dorado | Comida | Sacia +50 | **Segundo aliento**: la primera vez en cada combate que bajas del 25 % de vida, recuperas 20 | 120 | Nv 3: carne ×2 + corazón de bestia + leche de cabra. A veces, en el relicario de un jefe | Único y defensivo: menos que una poción y solo una vez por combate. |
| Hidromiel del Bastión | Dorado | Bebida | Hidrata +30 | **Temple**: el primer golpe anunciado de cada combate te hace la mitad | 120 | Nv 3: panal silvestre ×3 + agua + corazón de bestia. A veces, en el relicario de un jefe | Único: premia leer el combate. La Guardia ya lo mitiga; no se suman más allá de la mitad. |

Ingredientes nuevos (botín):

| Ingrediente | Rareza | Dónde sale |
|---|---|---|
| Panal silvestre | Común | Afueras y Mazmorra (cofres, decorado) |
| Pez ciego | Poco común | Cripta, subzona inundada |
| Corazón de bestia | Raro | Élites y jefes bestia |

**Balance.**
- Lo más que se puede sumar (morado de comida y de bebida): +18 vida, +2 defensa, +3 ataque, +1 velocidad. Está por debajo de lo que da una pieza de equipo épica y pasa por los topes que ya existen (iniciativa, defensa y crítico).
- Nada cura de golpe; la poción sigue siendo la única cura de emergencia.
- La regeneración (sopa) y el Segundo aliento tienen máximo.
- La comida y la bebida comunes no cambian.

## 4. Reglas

- **Ranuras:** una de comida y una de bebida, que conviven. La ranura sale del objeto (`drink` en `FOOD`).
- **Reemplazo:** si ya tienes un beneficio en esa ranura, sale «Reemplazará: [nombre], quedan N pulsos» con Cancelar y Comer (o Beber). Lo básico sin beneficio no toca el beneficio activo.
- **Barras llenas:** se puede comer o beber para conseguir el beneficio; la barra no pasa de 100.
- **Al morir o al salir de la mazmorra:** los beneficios se pierden. Mientras sigues dentro se guardan con la partida en curso (`state/run.ts`), así que al recargar la página siguen ahí. Las partidas antiguas no tienen el campo y empiezan sin beneficios.
- **En combate:** cada ronda gasta un pulso, como las necesidades.

## 5. Interfaz

- **Círculos** a la izquierda del botón de pociones, del mismo tamaño (64 px en escritorio y el de `TOUCH_CFG.potionBtn` en táctil). El de comida va junto a la poción y el de bebida, a su izquierda. Llevan el icono en el centro y un anillo de píxeles de 32 × 32 escalado ×2, que se vacía en el sentido de las agujas del reloj, en el color de la rareza.
- **Último 20 %:** el anillo baja de tono y el borde late despacio (2 s, sin brillo).
- **Al acabarse:** el círculo se apaga en 0,5 s y desaparece, con el aviso «Se acabó el efecto de [nombre]». Sin beneficios, los círculos no ocupan espacio (mejor que vacíos, que serían ruido junto a los controles).
- **Panel** al tocar o pasar el ratón, con nombre, beneficio y pulsos que quedan. En táctil se cierra al tocar fuera.
- **Ficha del objeto** (mochila, Alijo, venta, panel de detalle, ESTADO): «Sacia +35 · Durante 80 pulsos: +12 vida máxima» y la ranura.
- **ESTADO:** los beneficios activos debajo de saciedad, hidratación y descanso. Al comer desde allí, los círculos se actualizan al momento (salen del mismo estado).

## 6. Archivos afectados

- `src/config/food.ts`: nuevos alimentos, `drink`, beneficio y duración por rareza.
- `src/core/data/items.ts` y `src/core/data/refuge.ts` o `crafting.ts`: objetos y recetas de la Cocina.
- `src/core/data/zones/*`, `src/core/loot.ts`: ingredientes y algún plato en el botín.
- `src/core/needs.ts` o un `src/core/foodBuffs.ts` nuevo: ranuras, descuento por pulso, reemplazo y tope.
- `src/core/combatants.ts` y `src/core/combat.ts`: bonos a los atributos, regeneración, Segundo aliento y Temple.
- `src/game/state/store.ts`, `expeditionActions.ts`, `combatActions.ts`, `state/run.ts`: comer y beber, pulsos y guardado.
- `src/game/ui/DungeonScreen.tsx`, `TouchControls.tsx`, `inventory.tsx`, `EstadoParts.tsx`, `common.tsx`: círculos, panel, confirmación y fichas.
- `src/shared/art.ts`: 14 sprites nuevos (11 alimentos y 3 ingredientes), con las reglas de la fase 1.
- `src/core/data/tutorials.ts`: añadir una línea sobre los beneficios en el mini tutorial de comida y bebida o en el de Garth.
- Pruebas: ranuras, reemplazo, duración en pausa y en combate, tope de saciedad y pérdida al salir.

## 13/12 · Posición y aspecto definitivos
Los círculos se mueven bajo la ficha del héroe (antes del aliado y las misiones), sin fondo ni contorno de botón: anillo con borde de 1 píxel e icono a ×2 centrado. El panel se abre hacia abajo. Detalles en `docs/guia-interfaz.md`.
