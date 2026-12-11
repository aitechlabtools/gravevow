# Desguace de Orik: Destruir y Desguazar abajo (plan, 11/12)

## Qué hay hoy
- **Barra superior del Desguace:** Rareza, Tipo, «Marcar todo» (cuadrícula), «Destruir» (`orik-mode-destroy`) y la papelera (`mark-none`).
- **«Destruir» de arriba** no actúa sobre la selección. Abre otra ventana (`DestroyPanel`) con su propia lista de todo lo que tienes en la mochila, el almacén y el Compartido. Para destruir se pulsa dos veces («¿Seguro?»), o se mantiene pulsado si hay algo raro o mejor que lo que llevas.
- **La papelera solo vacía la selección** (`setMarks([])`): no destruye nada. Su texto dice «Limpiar la cesta» (al mantener pulsado en táctil) y «Limpiar» (lector de pantalla).
- **«Desguazar» ya tiene confirmación:** abre la ventana «¿Desguazar esto?», con aviso de lo valioso, y los botones Desguazar y Cancelar. Se queda como está.

## Propuesta
1. **Barra superior:** se quita «Destruir». La papelera se queda, con el nombre «Vaciar selección» en el tooltip, al mantener pulsado y en el lector de pantalla.
2. **Abajo, dos botones en la misma fila y con el mismo alto** (44 px en móvil, 48 en el resto), separados 16 px:
   - **DESTRUIR**, a la izquierda: `btn-danger`, el rojo de peligro que ya usa el juego, con la calavera del Bestiario en píxeles.
   - **DESGUAZAR**, a la derecha: dorado, con el martillo de Reparar.
   - Los dos se desactivan sin selección.
3. **Ventana «¿Destruir…?»:** usa el `Modal` del juego.
   - Lleva la lista con icono, nombre (con el color de su rareza) y cantidad. En móvil, si no cabe, solo la lista tiene scroll.
   - Texto: «Se perderán para siempre y no obtendrás materiales».
   - Aviso rojo destacado si hay algo **raro o mejor**, **mejor que lo que llevas puesto** en ese hueco (la misma regla que hoy pide mantener pulsado: `destroyNeedsHold`) o **asegurado** (pagaste su seguro; al destruirlo se devuelve el oro).
   - «Cancelar» a la izquierda, neutro y con el foco. «Destruir» a la derecha, en rojo y con la calavera.
   - Se cierra sin destruir con Cancelar, la ✕, Escape o tocando fuera.
   - Lo **equipado** no puede estar en la selección (el Desguace solo marca la mochila y el almacén), así que no hace falta un aviso para eso.
4. **Sin cambios de mecánica:** desguace, materiales, probabilidades y seguro siguen igual. Destruir usa la acción que ya existe (`actions.destroy`).

## Archivos
- `src/game/ui/WorkCarts.tsx`: pie con los dos botones y ventana de Destruir.
- `src/game/ui/screens/Mercaderes.tsx`: quitar «Destruir» de la barra; nombre de la papelera.
- `src/game/ui/RefugePanels.tsx`: `DestroyPanel` deja de usarse en el Desguace; se borra si no queda en ningún otro sitio.
- `src/game/game.css`: separación y alto de los dos botones, si hace falta.
- `docs/estado-trabajo.md`, `docs/guia-interfaz.md`.

## Necesito tu decisión
1. **Qué se puede marcar.**
   - Hoy el Desguace solo deja marcar lo que se puede desguazar. El equipo de recluta, lo que Orik no aprovecha (comida, pociones, llaves…) y lo que tiene candado no se puede marcar. Con el «Destruir» de arriba, en cambio, se podía destruir el equipo de recluta y lo que Orik no aprovecha.
   - **Propuesta:** dejar marcar todo lo que se pueda destruir.
     - Las filas que no se pueden desguazar dirían «solo destruir».
     - DESGUAZAR desguaza solo las que se pueden, y se desactiva si ninguna se puede.
   - ¿Te parece bien, o prefieres que Destruir solo sirva para lo que también se puede desguazar?
2. **Candado.** Hoy lo protegido con candado sí se puede destruir: `destroyBlock` no mira el candado. ¿El candado protege también de destruir?

## Otras pantallas que quitan objetos sin una ventana de confirmación (no las cambio sin tu permiso)
- **Mazmorra, botón «Soltar»** (`act-drop`): deja el objeto en una bolsa en el suelo, sin preguntar. Se puede recoger, pero si te vas se pierde. Si lo arrastras fuera de la ventana del inventario, sí pide confirmación.
- **Recepción de excedentes del Taller, «Descartar»**: pide un segundo toque en el mismo botón, sin ventana.
- **Vender** ya tiene ventana de confirmación. **Vaciar mochila** del Alijo no destruye: pasa las cosas al almacén.

## Tutoriales
- El mini tutorial de Orik (`v('orik')`) habla del Desguace y del Banco de trabajo, pero no de Destruir. Ningún tutorial menciona «Destruir».
- Tras implementarlo: **«Tutoriales: revisados, sin cambios»**, salvo que quieras añadir una línea sobre Destruir.
