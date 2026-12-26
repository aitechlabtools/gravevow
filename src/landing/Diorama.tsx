import { useEffect, useRef } from 'react';

// Diorama isométrico animado de la cabecera de la web y del menú del juego: las Afueras del Bastión, con el arte del juego (sala.ts).

/** `fill`: color del fondo del lienzo; `ax`/`ay`: dónde cae el centro de la sala (fracción del ancho y del alto).
 *  Por defecto, como en la landing. El menú del juego lo usa centrado y con el fondo negro de la página. */
export function Diorama({ className = '', fill = '#07060a', ax, ay = 0.4 }: { className?: string; fill?: string; ax?: number; ay?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d')!, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, last = 0, frame = 0, dead = false, on = true, draw = () => {}, io: IntersectionObserver | undefined;
    const resize = () => {
      const r = cv.getBoundingClientRect(), k = Math.max(1, Math.min(5, Math.floor(Math.min(r.width / 350, r.height / 190))));
      cv.width = Math.floor(r.width / k); cv.height = Math.floor(r.height / k); draw();
    };
    resize(); window.addEventListener('resize', resize);
    void import('./sala').then((m) => m.montaSala('portada')).then((s) => {
      if (dead) return;
      draw = () => { s.pinta(frame, reduce); ctx.fillStyle = fill; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(s.c, Math.round(cv.width * (ax ?? (cv.width > cv.height * 1.2 ? 0.7 : 0.5)) - s.cx), Math.round(cv.height * ay - s.cy)); };
      draw(); if (reduce) return;
      const loop = (t: number) => { if (!on) return; raf = requestAnimationFrame(loop); if (t - last < 83) return; last = t; frame++; draw(); };
      io = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) raf = requestAnimationFrame(loop); }); io.observe(cv); raf = requestAnimationFrame(loop);
    });
    return () => { dead = true; on = false; cancelAnimationFrame(raf); io?.disconnect(); window.removeEventListener('resize', resize); };
  }, [fill, ax, ay]);
  return <canvas ref={ref} className={`pixelated w-full h-full ${className}`} aria-label="Un guerrero y un aventurero encapuchado se miran de noche ante la muralla rota del Bastión, junto a una hoguera, un carro volcado y un portal violeta." role="img" />;
}
