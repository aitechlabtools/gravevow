// Fondo de sala vista de frente: escenario del combate y dibujo de las tarjetas de zona. El arte está en decor/fondos.ts;
// aquí solo se encaja: siempre a escala entera de píxeles de pantalla, con la línea del suelo a la altura que se pida.
import { createElement, useLayoutEffect, useRef, useState } from 'react';
import type { SubzoneId } from '../../core/data/subzones';
import { FONDO_ALTO, FONDO_ANCHO, FONDO_BASE, fondo } from '../decor/fondos';

export { PORTADA, salaDe, subzonaDe } from '../decor/fondos';

/** En combate va algo más oscuro y sin objetos detrás de los luchadores, para que se lean; `tarjeta` lo enseña entero. `suelo`: a qué parte de la altura (0 arriba, 1 abajo) cae la línea donde el muro toca el suelo. */
export function Fondo({ sub, sala, suelo = 0.55, tarjeta = false }: { sub: SubzoneId; sala: string; suelo?: number; tarjeta?: boolean }) {
  const caja = useRef<HTMLDivElement>(null), [m, setM] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = caja.current; if (!el) return; const mide = () => setM((v) => (v.w === el.clientWidth && v.h === el.clientHeight ? v : { w: el.clientWidth, h: el.clientHeight }));
    mide(); const o = new ResizeObserver(mide); o.observe(el); return () => o.disconnect();
  }, []);
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, k = Math.max(1, Math.ceil(Math.max(m.w / FONDO_ANCHO, m.h / FONDO_ALTO) * dpr - 0.01)) / dpr;
  const W = FONDO_ANCHO * k, H = FONDO_ALTO * k, fino = (n: number) => Math.round(n * dpr) / dpr;
  const left = fino((m.w - W) / 2), top = fino(Math.min(0, Math.max(m.h - H, m.h * suelo - FONDO_BASE * k)));
  return createElement('div', { ref: caja, className: 'absolute inset-0 overflow-hidden bg-black', 'data-fondo': `${sub}|${sala}` },
    m.w > 0 && createElement('img', { src: fondo(sub, sala, tarjeta), alt: '', draggable: false, className: 'pixelated absolute max-w-none', style: { left, top, width: W, height: H, filter: tarjeta ? undefined : 'brightness(.86)' } }));
}
