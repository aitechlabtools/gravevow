# Tráiler (v13, 23/12)

78 s, 1920×1080, 30 fps. Guion: `Gravevow_Guion_y_Direccion_Trailer.pdf` (Pau), con sus cambios posteriores. Regla de arte: ilustración = leyenda, pixel art = juego; nunca los dos en un plano.

| Tiempo | Plano | Origen |
|---|---|---|
| 0–20 | El Bastión, el incendio, el juramento, los supervivientes, el primer descenso | Ilustraciones 01, 02, 03, 05, 06 |
| 20–29 | Exploración, combate con un bandido y victoria, «Escoge cada golpe. Vence» | Toma `explora` |
| 29–32 | La alianza (daga oculta), «Encuentra aliados para sobrevivir» | Ilustración 15 (`La_alianza`, de Pau; versión corregida, frente a frente y sin apretón de manos) |
| 32–37 | El jugador se alía con Sela (3 s) y ella le traiciona (2 s), «Anticípate a la traición» | Toma `alianza` |
| 37–45 | Cofre e inventario | Toma `cofre` |
| 45–55 | Forja (ilustración 12), fabricar una espada, misión de Vesper, la Enfermería renace | Tomas `oficio`, `mision`, `bastion` |
| 55–59 | El portal | Ilustración 11 |
| 59–69 | Vuelta al portal, extracción y botín (segunda subzona) | Toma `huida` |
| 69–73 | El trono, **sin voz ni subtítulos** | Ilustración 14 |
| 73–78 | Logotipo, **sin voz ni subtítulos** | `scripts/trailer8-cierre.cjs` |

La partitura y los efectos siguen escritos sobre el montaje original de 71 s; `music.py` (función `sh`) y `audio.py` (función `splice`) los llevan al de 78.

## Rehacer
1. Tomas del juego: `node scripts/trailer8-capture.cjs http://localhost:5173/play/ /tmp/t9 [tomas]`. El reloj de la página es simulado: 30 fps exactos. Los fotogramas de corte están en `video.py` y `audio.py`; si se repite una toma, revisarlos (`info.json`). No editar el código mientras graba: el servidor recarga la página.
2. `python3 parpadeos.py /tmp/t9/cofre` busca parpadeos (una zona que cambia y vuelve atrás) en una toma o en un vídeo. El desplazamiento de listas, el suelo al andar y los destellos de golpe también salen: hay que mirarlos.
3. Ilustraciones: descomprimir `Gravevow_Ilustraciones.zip` (no está en el repositorio) y sacar los mapas con `profundidad.py`.
4. `music.py` (música), `corta.py` (corta la locución de Magnific, un solo archivo, en las 15 frases de `voz/`; `audio.py` las lee en WAV de `/tmp/tts/tomas3`), `vo.py` (la voz anterior, ya sin usar), `video.py` (imagen, por bloques: `python3 video.py f` rehace solo ese), `audio.py` (mezcla), `subs.py` (subtítulos: escribe el `.vtt` y los graba en el máster) y `final.sh`.
Las rutas de trabajo son `/tmp/v8`, `/tmp/t9`, `/tmp/tts`, `/tmp/dep` y `/tmp/vsco`.

En la web, el vídeo va sin subtítulos grabados: los pinta `src/landing/trailer.tsx` a partir del `.vtt` (texto, tiempos y altura de cada uno), por encima del fundido de los bordes.

## Licencias
- Música: original. Instrumentos VSCO 2 Community Edition (CC0).
- Voz: generada por IA en Magnific (modelo Eleven v4, voz «Tomás Aguirre») con la cuenta de Pau; el uso lo rigen las condiciones de su plan.
- Profundidad: Depth Anything V2 Small (Apache 2.0). Efectos: los del juego (`src/game/audio.ts`) y síntesis propia.
