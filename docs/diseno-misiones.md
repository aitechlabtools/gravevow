# Diseño de misiones por mercader

20/12. Fase de análisis y diseño: **no se ha tocado el juego**. Todo lo que no existe hoy está marcado como **Propuesta**. Maquetas en `mockups/misiones-mercaderes/index.html`.

---

## 0. Análisis del sistema actual

### 0.1 Cómo funcionan hoy
- **Definición:** `src/core/data/quests.ts` (`QUESTS`, lista fija de 30) y la lógica en `src/core/quests.ts`.
- **Tipos de objetivo (8):** `kill` (n criaturas), `kill_boss` (un jefe), `extract` (salir vivo), `extract_value` (sacar botín por valor de X en una bajada), `extract_zone` (salir vivo desde una zona), `deliver` (entregar n objetos), `open_chest` (abrir n cofres de un tipo), `mine` (picar n vetas).
- **Aceptar:** en la pantalla Misiones (`QuestJournal.tsx`), «Tablón de encargos» con filtro por mercader. Máximo **5 aceptadas** entre todos (`MAX_ACTIVE_QUESTS`). Solo avanzan las aceptadas. Dejar una la devuelve al tablón y pierde lo hecho.
- **Seguir:** el progreso de `kill`, `open_chest` y `mine` se suma **al terminar la bajada** (`endExpedition` → `updateQuests`), también si mueres. En partida se ve en vivo sumando lo de la bajada (`questMarks.ts`, «!» dorado sobre el objetivo y la estrella ★ de fijada). `deliver` se mide en vivo con lo que hay en **mochila + Alijo**.
- **Entregar:** «Cobrar» en la pantalla Misiones (`store.claimQuest`). Las entregas se gastan (primero mochila, después Alijo). Las repetibles vuelven al tablón desde cero.
- **Recompensas:** oro, experiencia de personaje y **reputación con el mercader** (`{ gold, xp, rep }`).
- **Reputación (ya existe):** `src/config/reputation.ts`, 5 rangos: Desconocido 0 · Conocido 100 (−5 %) · De confianza 300 (−10 %) · Aliado 700 (−15 %) · Leyenda 1500 (−20 %). Da descuento y desbloquea objetos y planos raros de la tienda (`economy.ts`, `vendors.ts`) y mercenarios de Grizk.
- **Zonas por nivel:** `minLevel` 1 / 30 / 60 (Mazmorra, Cripta, Infierno). Las de zonas muy por debajo pasan a «Encargos antiguos».

### 0.2 Misiones que existen (30)

| Mercader | Misión | Tipo | Objetivo | Recompensa (oro · xp · rep) | Nivel | Rep. |
|---|---|---|---|---|---|---|
| Nira | Volver para contarlo | extract | salir vivo | 3 · 30 · 40 | 1 | |
| Nira | Ojos de urraca | extract_value | 25 de botín | 6 · 50 · 60 | 1 | |
| Nira | Cerraduras oxidadas | open_chest | 2 cofres de hierro | 8 · 80 · 70 | 1 | |
| Nira | Numismático | deliver | 10 monedas antiguas | 12 · 40 · 40 | 1 | sí |
| Nira | Comercio sepulcral | extract_value | 150 de botín | 30 · 600 · 120 | 30 | |
| Nira | Mercancía caliente | extract_zone | salir del Infierno | 60 · 2000 · 200 | 60 | |
| Vesper | Polvo eres | kill | 3 esqueletos | 4 · 40 · 50 | 1 | |
| Vesper | El trono vacío | kill_boss | Señor del Osario | 12 · 100 · 150 | 20 | |
| Vesper | Silenciar el lamento | kill | 5 espectros | 22 · 700 · 120 | 30 | |
| Vesper | Relicario vacío | deliver | 5 ectoplasma | 15 · 300 · 60 | 30 | sí |
| Vesper | Levantar el velo | kill_boss | Reina Velada | 50 · 1500 · 250 | 30 | |
| Vesper | Romper las cadenas | kill_boss | Belzar | 120 · 5000 · 400 | 60 | |
| Garth | Competencia desleal | kill | 5 bandidos | 7 · 90 · 60 | 1 | |
| Garth | Plaga | kill | 6 ratas | 5 · 60 · 35 | 1 | sí |
| Garth | Descabezar la banda | kill | Capitán de bandidos | 15 · 200 · 120 | 1 | |
| Garth | Limpieza de nichos | kill | 6 necrófagos | 24 · 800 · 120 | 30 | |
| Garth | Duelo con un muerto | kill | Caballero del sepulcro | 30 · 900 · 160 | 30 | |
| Garth | Perrera del abismo | kill | 6 canes del abismo | 50 · 2200 · 180 | 60 | |
| Garth | El carcelero | kill | Carcelero de cadenas | 60 · 2500 · 220 | 60 | |
| Grizk | Para la vitrina | deliver | 1 cáliz dorado | 6 · 60 · 80 | 1 | |
| Grizk | Comisión del corredor | extract_value | 60 de botín | 10 · 90 · 90 | 1 | |
| Grizk | Brillo rojo | deliver | 2 gemas de sangre | 12 · 80 · 100 | 1 | sí |
| Grizk | Nobleza dorada | deliver | 2 cráneos dorados | 30 · 700 · 150 | 30 | sí |
| Grizk | La corona rota | deliver | 1 fragmento de corona infernal | 70 · 2200 · 220 | 60 | sí |
| Brand | Manos a la roca | mine | 4 vetas | 7 · 60 · 60 | 1 | sí |
| Brand | Polvo para el temple | deliver | 10 polvo de hueso | 6 · 50 · 40 | 1 | sí |
| Brand | Fuelles nuevos | deliver | 6 alas de murciélago | 5 · 50 · 45 | 1 | |
| Brand | Bajar a buscar metal | extract_zone | salir de la Cripta | 25 · 700 · 120 | 30 | |
| Brand | Plata para la orden | deliver | 6 plata bendita | 30 · 600 · 100 | 30 | sí |
| Brand | Filo de obsidiana | deliver | 6 esquirlas de obsidiana | 70 · 2000 · 160 | 60 | sí |

**Valerius, Orik y Eldrin no tienen ninguna misión.** Las de Garth son de caza (vienen de «Garra Roja»), no de cocina.

### 0.3 Limitaciones para los tipos nuevos
1. **Lista fija:** no hay plantillas ni generación con variaciones, ni renovación por tiempo o por bajadas. Las repetibles son siempre la misma misión.
2. **Sin cadenas:** no hay requisitos entre misiones (una no desbloquea otra) ni textos de historia por paso.
3. **No cuenta recolección, desuello ni fabricación:** `endExpedition` solo pasa muertes, cofres, vetas (en total, no por mena), valor y zona. Ni `gatherPlant`, ni `skinCorpse`, ni `craft` avisan a las misiones. `mine` no distingue la mena.
4. **No hay retos con condición:** no se registra si usaste pociones, con qué arma mataste, la carga al salir ni el daño recibido.
5. **Explorar:** solo «salir vivo desde una zona»; no hay profundidad ni «encontrar» una subzona.
6. **Recuperar:** no existen objetos de misión únicos (con marca propia); `deliver` acepta cualquier unidad del objeto.
7. **Recompensas:** solo oro, xp y reputación. No puede dar objetos, recetas, herramientas, experiencia de oficio ni mejoras del Bastión.
8. **Calidad:** `deliver` no distingue la calidad del objeto fabricado (normal o fino).
9. **Progreso en el momento:** muertes y cofres se cuentan al terminar la bajada, aunque en pantalla ya se vean sumados.
10. **Un único tope global** de 5 aceptadas: con 8 mercaderes, tablones llenos y cadenas, se queda corto o hay que separar historia y encargos.

### 0.4 Relación con Bestiario, Alijo, mochila y seguro
- **Bestiario:** independiente. Las misiones usan los mismos ids de enemigo; el «!» dorado marca en el mapa a los objetivos.
- **Mochila y Alijo:** las entregas cuentan lo que hay en los dos y se gastan al cobrar (primero la mochila). **Se puede entregar desde el Alijo.**
- **Muerte:** lo que llevas en la mochila se pierde como cualquier botín (no hay objetos de misión protegidos). Las muertes y cofres **sí cuentan aunque mueras**; `extract_*` solo si sales.
- **Seguro:** solo para el equipo puesto (reforjado al morir). No cubre materiales ni objetos de misión.
- **Carga:** los objetos de entrega pesan y ocupan casillas como cualquier otro.

### 0.5 Cómo se ven
- **Pantalla Misiones** (`QuestJournal.tsx`): tres columnas en escritorio y tableta: «Tus misiones» (n/5 con huecos), detalle, y «Tablón de encargos» con filtro por mercader. En móvil: lista a la izquierda y pestañas Detalle/Tablón.
- **En partida** (g295, `plan-misiones-en-partida.md`): las fijadas con estrella ★ en el HUD (izquierda en escritorio, derecha en móvil), «★ Nombre n/m», y el «!» dorado sobre enemigos, cofres y vetas objetivo. Al completarla en partida se avisa.
- **Jugar:** tarjeta con las fijadas.

### 0.6 Guardado
`Profile.quests: QuestProgress[]` con `{ id, progress, claimed, accepted?, pinned? }` y `Profile.reputation: Record<VendorId, number>`. Ya hay dos migraciones (`migrateQuests` del tablón y `migrateReputation` de mercaderes retirados).

### 0.7 Choques con el diseño de profesiones
- `diseno-profesiones.md` 3.4 (decidido): **los rangos de oficio suben solos** a 11/21/31/41, sin prueba ni visita al entrenador. Una misión como «requisito para pasar de rango» lo contradice. Ver pregunta 4.
- Las estaciones y los objetos de profesión ya existen (Minería, Recolección, Desuello, Forja de armas, Forja de armaduras, Curtiduría, Herboristería, Cocina, Encantamiento). Las misiones de fabricar pueden pedir cualquiera de sus recetas.

---

## 1. Resumen

Cada mercader tiene **una cadena de historia** (4 pasos) que presenta su personaje y desbloquea algo suyo, y **un tablón de encargos repetibles** generados con plantillas acordes a su oficio y a tu nivel (de personaje y de oficio). Se aceptan y entregan en la pantalla Misiones, ordenada por mercader (la estación solo avisa). Se añaden objetivos de recolectar, desollar, fabricar, recuperar, explorar y retos. La reputación (ya existe) gana un uso: cada rango desbloquea algo concreto del mercader.

## 2. Estructura

- **Historia (Propuesta):** 8 cadenas, una por mercader, de 4 pasos. Un paso se abre al cobrar el anterior y, en algunos, con un nivel mínimo. **No ocupan hueco** de encargos: siempre hay como mucho un paso de historia activo por mercader. No se pueden dejar (se puede ignorar).
- **Encargos (Propuesta):** salen de plantillas. Cada mercader enseña **3 encargos** en su tablón. Se **renuevan cada 3 bajadas** (se cambian los no aceptados) y al cobrar uno sale otro nuevo. Opción de renovar ya un encargo pagando poco oro (Propuesta).
- **Activas a la vez:** encargos **5** (como hoy) + **1 paso de historia por mercader** (hasta 8, pero solo avanzan los que sigues).
- **Retos:** tipo de encargo con condición; se marca en la bajada y se comprueba al salir.

## 3. Mercaderes

Recompensa final de cada cadena entre corchetes. Los objetos que no existen van como **Propuesta**.

### Nira · Mercado y Curtiduría
Tono: práctica, regatea, desconfía. «Las pieles no se curten solas, ni se pagan solas.» · «Tráeme algo que no apeste y hablamos.» · «¿Lobo? Pagan bien… si no lo agujereas mucho.»
**Cadena «Pieles de invierno»:** 1) desolla 3 lobos famélicos · 2) curte 2 cueros sencillos en la Curtiduría · 3) trae 1 piel de can del abismo (nivel 30) · 4) fabrica una armadura de cuero de su lista. [Receta de curtido alternativo + rango «De confianza» directo.]
**Encargos:** desollar N de una criatura (piel) · entregar cuero curtido N · entregar N monedas antiguas (ya existe) · sacar botín por valor X (ya existe).

### Maese Brand · Forja de armas
Tono: seco, orgulloso de su oficio. «Un filo malo mata a quien lo empuña.» · «Mineral, no excusas.» · «Esa espada la hizo un aprendiz. Se nota.»
**Cadena «El temple»:** 1) pica 4 vetas de cobre · 2) forja 1 daga de hierro · 3) trae 3 de plata bendita (nivel 30) · 4) mata 1 Caballero de la guardia caída con un arma que hayas forjado tú (reto). [Mejora de la Forja de armas: −10 % de tiempo de fabricación, Propuesta.]
**Encargos:** picar N vetas de una mena concreta · forjar un arma concreta · entregar N lingotes · reparar (llevar) un arma rota (Propuesta).

### Valerius · Armería
Tono: militar, solemne. «La placa no perdona la pereza.» · «Vuelve con la armadura puesta, no en pedazos.» · «Una abolladura es una lección.»
**Cadena «La guardia del Bastión»:** 1) sal vivo con armadura pesada puesta · 2) entrega 4 lingotes de hierro · 3) forja una pieza de armadura de su lista · 4) baja a la Cripta y vuelve con armadura pesada y sin usar pociones (reto, nivel 30). [Plano de una pieza Gran maestro de armadura, ya existe en la Forja de armaduras.]
**Encargos:** forjar una pieza concreta · entregar N lingotes o cuero · retos: «sal vivo con armadura pesada», «recibe menos de X de daño».

### Grizk · Lonja y joyas
Tono: zalamero, codicioso. «Brilla, luego vale.» · «Te pago bien… para lo que es.» · «Una joya sin historia es solo piedra.»
**Cadena «La colección»:** 1) entrega 1 cáliz dorado (existe) · 2) talla 2 gemas en el Atril de Encantamiento · 3) recupera «el anillo del Barquero» de las Aguas negras (objeto único, Propuesta) · 4) entrega 1 fragmento de corona infernal (nivel 60). [Vitrina en la Lonja: vende 1 joya rara al mes, Propuesta.]
**Encargos:** entregar gemas o tesoros concretos (ya existen) · tallar una gema · fabricar una joya (anillo) · sacar botín por valor X.

### Hermana Vesper · Enfermería
Tono: dulce, cansada, firme. «Cada herida es una historia que aún no termina.» · «Trae hierba amarga, no excusas.» · «Los muertos también necesitan descanso.»
**Cadena «Manos que curan»:** 1) recoge 5 hierbas amargas · 2) fabrica 3 vendas · 3) sal vivo de una bajada sin usar pociones (reto) · 4) derrota a la Reina Velada (existe). [Receta de poción superior de Herboristería + rango «Aliado».]
**Encargos:** recoger N plantas concretas · fabricar pociones o vendas concretas · matar N no muertos (existe) · entregar ectoplasma (existe).

### Garth · Cocina
Tono: campechano, glotón, cazador. «Con hambre no se pelea.» · «¡Eso es carne de primera!» · «Si no se come, no lo cazo.»
**Cadena «La gran olla»:** 1) consigue 4 de carne cruda desollando · 2) cocina 2 platos de carne · 3) caza 1 Capitán de bandidos (existe) · 4) cocina un plato de Maestro para la fiesta del Bastión. [Plato exclusivo «Estofado de Garth», Propuesta + mejora de cocina.]
**Encargos:** desollar N de una bestia (carne) · cocinar un plato o bebida concretos · matar N de una criatura (existen) · recoger setas.

### Orik · Taller y desguace
Tono: nervioso, ingenioso, ríe solo. «¡Eso explota! Bien, bien.» · «Desmonta, no rompas.» · «Todo sirve para algo… menos tú.»
**Cadena «El gran invento»:** 1) desguaza 5 objetos · 2) fabrica 3 bombas · 3) recupera «el engranaje de bronce» del Taller abandonado (objeto único, Propuesta) · 4) derrota a la Armadura hueca usando solo bombas (reto). [Bomba especial de Orik, Propuesta.]
**Encargos:** desguazar N objetos de un tipo · fabricar bombas o antorchas · entregar pólvora o brea · retos: «abre N cofres sin fallar trampas».

### Eldrin · Laboratorio
Tono: distante, erudito, misterioso. «Lo arcano no se compra: se entiende.» · «Interesante… sigue respirando, por favor.» · «Trae lo que otros no se atreven a tocar.»
**Cadena «La gema que respira»:** 1) recoge 3 cristales de cuarzo · 2) graba una runa · 3) explora el Infierno hasta la subzona del Foso (nivel 60) · 4) entrega un objeto mágico épico. [Runa exclusiva, Propuesta.]
**Encargos:** entregar objetos mágicos (rareza mínima) · grabar una runa concreta · explorar una subzona · matar criaturas mágicas.

## 4. Conexión con las profesiones

- **Ajuste al rango:** las plantillas de recolectar, desollar y fabricar eligen un objetivo con nivel de oficio **≤ tu nivel de ese oficio + 3** y **≥ tu nivel − 15**. Si no tienes el oficio (nivel 1), solo piden cosas de Aprendiz. Así nunca se pide material de Maestro a un Aprendiz.
- **Cantidades:** escalan con el rango (Aprendiz 3, Oficial 4, Experto 5, Maestro 6, Gran maestro 8).
- **Experiencia de oficio:** los encargos de oficio dan, además, experiencia de ese oficio = **2× la de fabricar o recoger lo pedido**.
- **Requisito de rango:** hoy los rangos suben solos (decidido). Propuesta: **no** bloquear rangos. En su lugar, la cadena de historia de cada entrenador da **una mejora de estación** al completarse. Ver pregunta 4.

## 5. Recompensas (Propuesta)

| Dificultad | Ejemplo | Oro | Xp personaje | Xp oficio | Reputación |
|---|---|---|---|---|---|
| Fácil (Mazmorra) | desollar 3 lobos | 5–8 | 50–90 | 2× lo pedido | 40–60 |
| Normal (Mazmorra) | forjar una espada | 8–15 | 90–200 | 2× | 60–120 |
| Difícil (Cripta) | 5 espectros / pieza Experto | 20–35 | 600–900 | 2× | 120–160 |
| Muy difícil (Infierno) | jefe / pieza Gran maestro | 50–120 | 2000–5000 | 2× | 180–400 |
| Paso de historia | — | +50 % del nivel | +50 % | — | +50 % y su desbloqueo |

Los valores siguen los de hoy (no inflan la economía).

**Reputación (ya existe; Propuesta de uso):** a los descuentos se añade un desbloqueo por rango: Conocido → 4.º encargo en su tablón · De confianza → receta de su oficio · Aliado → objeto exclusivo en su tienda · Leyenda → retrato dorado en Misiones y −20 % (ya existe).

## 6. Reglas de extracción (Propuesta)
- **Objetos de misión únicos** (recuperar): pesan 0, ocupan 1 casilla, **se pierden al morir** (y la misión vuelve a ese paso, el objeto reaparece en la siguiente bajada). No se pueden asegurar.
- **Entregas normales:** como hoy (cuentan mochila + Alijo; se pierden al morir si van en la mochila).
- **Fabricados:** se pueden entregar desde el Alijo. Si se pide calidad fina, solo cuenta la fina.
- **Retos:** se comprueban al salir vivo; si mueres no cuentan.

## 7. Interfaz (Propuesta; ver maquetas)
- **Pantalla Misiones por mercader:** a la izquierda, los 8 mercaderes (retrato, nombre, rango de reputación, puntos «!» de listas para cobrar y «nuevo»). En el centro, el mercader elegido: su cadena de historia (4 pasos como camino) y su tablón de encargos. A la derecha, «Tus misiones» (5 huecos + historias activas). Filtros por tipo (iconos) y estado (Disponible, Activa, Completada).
- **Dónde (decidido 20/12):** **todo en la pantalla Misiones** (aceptar, seguir, fijar y entregar). Las estaciones no cambian; solo muestran un aviso pequeño («Garth tiene 1 encargo listo») con un botón que lleva a Misiones con ese mercader elegido.
- **Iconos por tipo:** recolectar (hoz), desollar (cuchillo), fabricar (martillo), recuperar (cofre), matar (espada), explorar (puerta), reto (estrella), historia (libro). Progreso en barra n/m y recompensa con iconos de oro, xp, oficio y reputación.
- **Avisos:** «Encargo nuevo de Garth» al volver de una bajada con tablones renovados; progreso en partida como hoy (★ y «!»); «Lista para entregar» con punto dorado en el mercader; al cobrar, tarjeta con la recompensa y la frase del mercader.
- **En partida:** sin cambios: ★ fijadas, «!» dorado, misiones a la derecha en móvil. Se añaden los objetivos nuevos al «!» (plantas, cadáveres, cofres de objeto único).

## 8. Contenido inicial (primera versión)
- **8 cadenas** de 4 pasos (32 pasos).
- **4 plantillas por mercader** (32), que generan variaciones.
- Se conservan las 30 misiones actuales: las no repetibles pasan a «historia antigua» cobrables; las repetibles, a plantillas.

## 9. Guardado (Propuesta)
- `Profile.quests` se mantiene para las actuales. Nuevo `Profile.questsV2 = { story: Record<VendorId, { step: number; progress: number }>, board: Record<VendorId, Encargo[]>, active: Encargo[], refreshAt: number }`.
- Migración una vez: las aceptadas de hoy pasan a «activas» con su progreso; las cobradas se respetan; la reputación no cambia.
- Contadores nuevos en la bajada: plantas recogidas por tipo, criaturas desolladas, fabricados por receta, pociones usadas, arma de cada muerte, profundidad máxima.

## 10. Tutoriales
- Mini tutorial al abrir la nueva pantalla Misiones (por mercader, historia y encargos).
- Mini tutorial al primer encargo de oficio («se cuenta al recoger o fabricar»).
- Mini tutorial al primer objeto de misión («se pierde si mueres»).
- Actualizar el tutorial de «tab.quests» y los textos de ayuda «?».

## 11. Plan por fases
| Fase | Alcance | Esfuerzo |
|---|---|---|
| 1 | Base: modelo nuevo (historia + encargos + plantillas), migración, contadores en la bajada, pantalla Misiones por mercader y aviso en la estación | Alto (3–4 sesiones) |
| 2 | Matar, recuperar (objetos únicos), explorar (subzona/profundidad) y retos sencillos (sin pociones, con armadura pesada) | Medio (2) |
| 3 | Recolectar y desollar (ya existen los oficios) | Bajo (1) |
| 4 | Fabricar (todas las estaciones), calidad fina | Medio (1–2) |
| 5 | Cadenas de los 8 mercaderes, textos, desbloqueos y reputación con usos | Medio (2) |
| 6 | Avisos, tutoriales, equilibrio | Bajo (1) |

Las profesiones ya están hechas, así que las fases 3 y 4 no esperan a nada.

## 12. Decisiones (respondidas el 20/12)
Pau aprueba el documento y todas las recomendaciones, con un cambio en la 2: **todo en la pantalla Misiones** y la estación solo avisa.

| # | Decisión |
|---|---|
| 1 | Reputación con desbloqueos por rango: **sí** |
| 2 | Aceptar y entregar: **solo en Misiones**; aviso en la estación con enlace |
| 3 | 3 encargos por mercader, renovación cada 3 bajadas y uno nuevo al cobrar |
| 4 | Sin misiones como requisito de rango; la cadena del entrenador da una mejora de estación |
| 5 | Objetos de misión: se pierden al morir y reaparecen en la siguiente bajada; sin seguro |
| 6 | 5 encargos activos + 1 paso de historia por mercader (no ocupa hueco) |
| 7 | Las repetibles actuales pasan a plantillas; las demás, a pasos de historia o «antiguas» |
| 8 | Renovar un encargo pagando poco oro: sí |
| 9 | Retos de la primera versión: sin pociones, con armadura pesada y con arma fabricada |

### Preguntas originales y recomendación
1. **¿Reputación con desbloqueos por rango?** Recomiendo **sí** (ya existe; solo darle usos).
2. **¿Dónde se aceptan y entregan?** Recomiendo **en ambos sitios** (pantalla Misiones y estación del mercader).
3. **Ritmo de los encargos:** recomiendo **3 por mercader, renovación cada 3 bajadas** y uno nuevo al cobrar.
4. **¿Misiones como requisito de rango de oficio?** Hoy los rangos suben solos (decidido). Recomiendo **no**: la cadena del entrenador da una mejora de estación.
5. **Objetos de misión al morir:** recomiendo **se pierden** (vuelven a aparecer en la siguiente bajada), sin seguro.
6. **¿Máximo de activas?** Recomiendo **5 encargos + 1 historia por mercader** que no ocupa hueco.
7. **Las 30 misiones actuales:** recomiendo convertir las repetibles en plantillas y dejar las demás como pasos de historia o «antiguas».
8. **¿Renovar un encargo pagando?** Recomiendo **sí, poco oro** (sube con el nivel).
9. **¿Retos en la primera versión?** Recomiendo **solo 3 condiciones** (sin pociones, con armadura pesada, con arma fabricada) y ampliar después.

Tutoriales: revisados, sin cambios.
