# Registro de la noche: identidad de las zonas (26/12/2026)

Hora real del sistema (Europe/Madrid). No se hace commit ni push. El juego normal no cambia: todo va detrás de `?decor=nuevo`.

| Hora | Hecho | Pendiente / decisiones |
|---|---|---|
| 00:08 | Inicio. Copia local comprobada: igual que lo entregado en g435. | Orden de trabajo: orden de juego (Afueras primero, que es la que más se juega; Trono la última). |
| 00:15 | Capturas del «antes» de las 10 subzonas en marcha, con mapas de semilla fija para poder repetir el mismo sitio después. | Los dioramas de oficios de mina, mercado y alquimia no están en el repositorio (ver inventario). |
| 00:28 | Unas 200 piezas dibujadas por código (suelos, muros, objetos) con el lienzo y la paleta del juego. | Sin Magnific ni imágenes generadas: gastan créditos y no son pixel art del juego. |
| 00:37 | Vista previa `?decor=nuevo` funcionando. Dos líneas en `DungeonScene.ts`; todo lo demás, en `src/game/decor/`. | El interruptor solo existe en desarrollo (como `?debug`): la web publicada no lo incluye. |
| 00:44 | Primera comparación con el decorado apagado: salía distinta en las 10. | Causa: los enemigos pasean al azar (g435 contra sí mismo también difiere) y la prueba arrastraba las casillas exploradas del mapa anterior. Corregida la prueba; las capturas del «antes» de las 00:15 se repiten porque tenían ese mismo fallo. |
| 00:53 | Apagado = g435 en las 10 subzonas (dibujos fijos, choques, guaridas y luz). Encendido: 30 mapas, todo alcanzable, y el héroe anda del inicio al portal. | En ese recorrido la prueba abre las puertas y quita enemigos y trampas: mide el paso, no el combate. |
| 00:55 | Fallo grave encontrado y corregido: las luces nuevas hacían que los enemigos te vieran donde antes no. | La luz que se ve y la que usa el juego van separadas. Comprobado: idéntica en las 10. |
| 00:58 | Maquetas: un diorama por subzona. Inventario y propuesta escritos. Primer avance guardado en el PC. | |
| 01:03 | Cofre, combate y extracción probados con el decorado en Afueras, Osario y Trono. | |
| 01:10 | Revisión sala por sala (105 capturas): árboles dentro de los cobertizos y salas sin su objeto principal. Corregido. | Los pilares dependen del muro de la sala; la idea principal se coloca primero. |
| 01:25 | Rendimiento: con el procesador ×4 más lento, la peor bajaba a 36 fps. Optimizado: la peor queda en unos 42. | Lo que no se ve sale de la lista de dibujo; menos halos juntos. |
| 01:30 | El código entraba en la web compilada. Corregido: ya no se incluye. | |
| 01:38 | Botón «Zonas» en la vista previa, probado en escritorio, tableta y móvil. | Sin él, haría falta un personaje de nivel 90 para ver el Trono. |
| 01:55 | «Grieta de Brasas» (Carmesí) se confundía con las Puertas: ahora es roja. | |
| 02:08 | Comprobaciones finales sobre la versión definitiva, todas bien. Las 10 zonas, terminadas. | Orden seguido: el del juego, de Afueras al Trono. Pendiente: móvil real y dioramas de mina, mercado y alquimia. |
| 10:05 | Aprobado por Pau: activado por defecto, tutorial incluido, sin oro en el Panteón y con modo ligero automático (g437). | La primera tanda de pruebas de la mañana no valía: el decorado se retiraba en silencio y se probó el aspecto antiguo. Corregido y repetida entera; el recorrido del tutorial comprueba ahora que el decorado está puesto. |
