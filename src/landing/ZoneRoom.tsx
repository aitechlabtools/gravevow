import { useEffect, useRef } from 'react';

// Sala isométrica de una zona, recortada sobre el fondo de la página: el mismo suelo, muros, objetos y criaturas que en el juego (sala.ts).
export type RoomId = 'mazmorra' | 'cripta' | 'infierno';

export function ZoneRoom({ id, label }: { id: RoomId; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d')!, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, last = 0, frame = 0, on = false, dead = false, io: IntersectionObserver | undefined;
    // Medida de la sala desde el principio: la página no salta al cargarla
    cv.width = 280; cv.height = 216;
    // Escala entera en píxeles de pantalla: el pixel art no se deforma
    const fit = () => { const d = window.devicePixelRatio || 1, w = cv.parentElement!.clientWidth, k = Math.max(1, Math.floor((w * d) / cv.width)); cv.style.width = `${(cv.width * k) / d}px`; cv.style.height = `${(cv.height * k) / d}px`; };
    fit(); window.addEventListener('resize', fit);
    void import('./sala').then((m) => m.montaSala(id)).then((s) => {
      if (dead) return; const draw = () => { s.pinta(frame, reduce); ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(s.c, 0, 0); };
      draw(); if (reduce) return;
      const loop = (t: number) => { if (!on) return; raf = requestAnimationFrame(loop); if (t - last < 100) return; last = t; frame++; draw(); };
      io = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) raf = requestAnimationFrame(loop); }); io.observe(cv); // solo se anima a la vista
    });
    return () => { dead = true; on = false; cancelAnimationFrame(raf); io?.disconnect(); window.removeEventListener('resize', fit); };
  }, [id]);
  return <canvas ref={ref} className="pixelated zone-room" role="img" aria-label={label} />;
}
