/**
 * 23/12: lleva un elemento a la vista moviendo solo los paneles con desplazamiento vertical que lo contienen.
 * `scrollIntoView` mueve también las capas con `overflow: hidden`: al abrirse una ficha lateral (que entra desde fuera
 * de la pantalla) desplazaba toda la interfaz hacia la izquierda.
 */
export function reveal(el: Element | null): void {
  for (let p = el?.parentElement ?? null; el && p; p = p.parentElement) {
    if (p.scrollHeight <= p.clientHeight || !/auto|scroll/.test(getComputedStyle(p).overflowY)) continue;
    const a = el.getBoundingClientRect(), b = p.getBoundingClientRect();
    if (a.bottom > b.bottom) p.scrollTop += Math.min(a.bottom - b.bottom + 8, a.top - b.top);
    else if (a.top < b.top) p.scrollTop -= b.top - a.top + 8;
  }
}
