// Triángulo de los botones (24/12): pixel art, igual en todos los dispositivos.
// Regla (Pau, 24/12): avanzar («Siguiente», «Empezar») es un botón dorado SIN triángulo; volver es oscuro con ◀. También donde
// indica una dirección o señala algo (girar, pasar página, enemigo elegido, enlace a otra pestaña).
// El carácter «▶» puede salir como emoji en el iPhone y las flechas «→» o «›» no van con el resto del juego.
/** 4×7 píxeles a escala entera, del color del texto. `solo`: botón sin texto (sin margen). */
export function Tri({ dir = 'right', scale = 2, solo }: { dir?: 'left' | 'right'; scale?: number; solo?: boolean }) {
  return (
    <svg className={`tri ${dir} ${solo ? 'solo' : ''}`} width={4 * scale} height={7 * scale} viewBox="0 0 4 7" shapeRendering="crispEdges" fill="currentColor" aria-hidden>
      {[1, 2, 3, 4, 3, 2, 1].map((w, y) => <rect key={y} x={dir === 'right' ? 0 : 4 - w} y={y} width={w} height={1} />)}
    </svg>
  );
}
