# Progresión: mercaderes, historia y Bastión (niveles 1–15)

Aprobado e implementado (21/12, g368). Decisiones: trío inicial + Orik desde el principio; opción B (reconstruir es el primer capítulo); orden de la tabla.

## Objetivo
Que el jugador descubra el juego poco a poco entre los niveles 1 y 15: empieza con 3 mercaderes y cada uno, al avanzar en sus misiones, le presenta al siguiente. Cada presentación abre una estación del Bastión y una función nueva.

## Hoy
- Los 8 mercaderes están abiertos desde el principio.
- Las estaciones se reconstruyen en cualquier momento pagando oro y materiales.
- Historia principal: Vesper (nv 1), Garth (nv 10), Orik (nv 15), Valerius (nv 22)…

## Mercaderes iniciales (nivel 1)
| Mercader | Por qué | Función que enseña |
|---|---|---|
| Hermana Vesper | Curarse tras la primera bajada | Enfermería, heridas, Estado |
| Garth | Comer y beber | Necesidades, cocina |
| Nira | Vender el botín y comprar lo básico | Economía, alijo |

## Cadena de presentaciones
| Nivel aprox. | Quién presenta | A quién | Requisito | Estación que se abre | Función nueva |
|---|---|---|---|---|---|
| 1 | — | Vesper, Garth, Nira | — | Enfermería, Cocina, Curtiduría (nivel 1) | Curar, comer, vender |
| 3 | Nira | Orik | Capítulo 2 de Nira | Banco de trabajo | Desguace y materiales |
| 5 | Orik | Grizk | Capítulo 2 de Orik | Catre (lonja) | Dormir, aliados, contratos |
| 7 | Garth | Brand | Capítulo 3 de Garth | Forja | Armas, planos, seguro de armas |
| 10 | Brand | Valerius | Capítulo 2 de Brand | Armería | Armaduras, seguro de armaduras |
| 13 | Vesper | Eldrin | Capítulo 4 de Vesper | Laboratorio | Alquimia, pociones mejores |

A nivel 15 están los 8. La historia principal encaja sin cambios: m_1 (Vesper, nv 1), m_2 (Garth, nv 10) y m_3 (Orik, nv 15) son de mercaderes ya presentados; el resto, de nivel 22 en adelante.

## Al presentarse un mercader
- El capítulo que lo presenta acaba con una línea propia: «Te presento a Orik…».
- Aviso en el Bastión: «Nira te ha presentado a Orik» y su tarjeta aparece.
- Se abre su línea de historia (capítulo 1) y su tablón de encargos.
- Su estación queda lista para reconstruir (ver decisión 2).

## Mercader aún no presentado
- En el Bastión se ve su tarjeta en silueta, con «¿?» y una pista: «Nira te lo presentará».
- No vende, no compra, no da encargos y no asegura.
- Lo que solo él compraba lo compra Nira (ya pasa hoy cuando su estación está en ruinas).

## Historias de mercader (capítulos)
- Los capítulos que hacen de presentación bajan de nivel si hace falta para que se puedan hacer antes del nivel indicado (questReach ya calcula los niveles alcanzables).
- El resto de capítulos no cambia.

## Partidas que ya existen
- Personajes de nivel 15 o más: todo presentado.
- Personajes de menos nivel: se presentan los mercaderes cuyos requisitos ya cumplan, más los que ya tengan la estación reconstruida o alguna misión suya hecha (para no quitarles nada).

## Tutoriales
- Revisar los pasos que mencionan a mercaderes aún no presentados (forja, armería, laboratorio, lonja).
- Un tutorial corto la primera vez que alguien te presenta a otro mercader.

## Decisiones pendientes
1. ¿El trío inicial (Vesper, Garth y Nira) te vale?
2. Reconstruir la estación al presentarse el mercader:
   - A) gratis, como recompensa de la presentación (nivel 1 de la estación); las mejoras 2 y 3 siguen costando;
   - B) sigue costando oro y materiales, y reconstruirla es el primer capítulo de su historia.
3. ¿Te vale el orden de presentaciones y los niveles?

## Lo implementado (21/12)
- Desde el principio: Vesper, Garth, Nira y **Orik** (su desguace da la chatarra para reconstruir). Sus estaciones empiezan en ruinas.
- Presentaciones (src/core/intro.ts): Nira → Grizk (cap. 2), Garth → Brand (cap. 3), Brand → Valerius (cap. 2), Vesper → Eldrin (cap. 4). A nivel 15, todos.
- Primer capítulo de cada historia: reconstruir su estación (misión de tipo `build`, id `s_<v>_0`; cuenta aunque ya estuviera reconstruida). Grizk no lo tiene: su catre ya está en pie.
- Sin presentar: silueta «¿?» en el Bastión con quién te lo presentará; no sale en Misiones; no se le puede visitar, no da encargos, no compra (lo compra Nira) y no se reconstruye su estación.
- Aviso al cobrar el capítulo que lo presenta: «Nira te ha presentado a Grizk…».
- Partidas antiguas: nivel 15 o más, estación reconstruida o alguna misión suya → ya presentado.
- Tests: tests/progresion.test.ts. Scripts: misiones-partida y misiones-check adaptados.

## Cambio (21/12, g372): se empieza con Vesper y Nira
| Nivel aprox. | Quién presenta | A quién |
|---|---|---|
| 1 | — | Vesper y Nira |
| 1–2 (tras la 1.ª bajada) | Nira (cap. 1, «Primer género») | Orik |
| 2 | Orik (reconstruir el banco) | Garth |
| 5 | Nira (cap. 3) | Grizk |
| 7 | Garth (cap. 3) | Brand |
| 10 | Vesper (cap. 4) | Eldrin |
| 12 | Brand (cap. 5) | Valerius |
- La reconstrucción del mostrador de Nira va tras su capítulo 1 (pide chatarra, que sale del desguace de Orik).
- La enfermería de Vesper pide retales y agua: se puede reconstruir cuando ya conoces a Orik y a Garth.
- Al crear el personaje: 2 raciones y 2 aguas más en el alijo para las primeras bajadas sin Garth.

## Cambio (22/12, g379): mercaderes de la cuenta
- Quien te presentan con un personaje lo conocen todos los de la cuenta, también los nuevos. Borrar un personaje no los cierra.
- La reputación, las misiones y las estaciones del Bastión son de cada personaje (decidido el 22/12: compartirlas obligaría a cambiar las misiones de reconstruir).
