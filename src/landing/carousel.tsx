// Carrusel ligero: varias capturas a la vez, avance automático suave (se para con el ratón encima, el foco dentro, al tocarlo, fuera
// de la vista y con «reducir movimiento»). A mano: arrastrando, con gesto, con el teclado o con los puntos. Al pulsar una, se amplía.
import { useEffect, useRef, useState } from 'react';

/** `src` sin extensión: `-s.webp` (640) en el carrusel y `.webp` (1280) en grande o en pantallas densas. */
export interface Shot { src: string; alt: string; title: string }
const EVERY = 2250;

export function ShotCarousel({ shots }: { shots: Shot[] }) {
  const track = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), dlg = useRef<HTMLDialogElement>(null);
  const [big, setBig] = useState<Shot | null>(null);
  const [pos, setPos] = useState({ at: 0, n: shots.length });
  const hold = useRef(false), seen = useRef(false), dragged = useRef(false);
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const step = () => { const c = track.current!.children; return (c[1] as HTMLElement).offsetLeft - (c[0] as HTMLElement).offsetLeft; };
  const read = () => { const t = track.current!, s = step(); return { at: Math.round(t.scrollLeft / s), n: Math.round((t.scrollWidth - t.clientWidth) / s) + 1 }; };
  const to = (k: number) => { const { n } = read(); track.current!.scrollTo({ left: ((k + n) % n) * step(), behavior: calm() ? 'auto' : 'smooth' }); };
  useEffect(() => {
    const t = track.current!, on = () => setPos((p) => { const q = read(); return p.at === q.at && p.n === q.n ? p : q; });
    on(); t.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on);
    const io = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; }, { threshold: 0.4 }); io.observe(box.current!);
    const iv = calm() ? 0 : window.setInterval(() => { if (seen.current && !hold.current && !document.hidden && !dlg.current?.open) to(read().at + 1); }, EVERY);
    // Arrastre con ratón (con el dedo, el navegador ya desliza)
    let x0 = 0, l0 = 0, down = false;
    const pd = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || e.button) return; down = true; dragged.current = false; x0 = e.clientX; l0 = t.scrollLeft; };
    const pm = (e: PointerEvent) => { if (!down) return; const d = e.clientX - x0; if (Math.abs(d) > 6 && !dragged.current) { dragged.current = true; t.classList.add('is-drag'); } if (dragged.current) t.scrollLeft = l0 - d; };
    const pu = (e: PointerEvent) => { if (!down) return; down = false; if (!dragged.current) return; const s = step(), d = e.clientX - x0, k = Math.round(l0 / s) + (Math.abs(d) < s * 0.15 ? 0 : -Math.sign(d) * Math.max(1, Math.round(Math.abs(d) / s)));
      t.scrollTo({ left: Math.max(0, k * s), behavior: calm() ? 'auto' : 'smooth' }); window.setTimeout(() => t.classList.remove('is-drag'), 420); window.setTimeout(() => { dragged.current = false; }, 0); };
    t.addEventListener('pointerdown', pd); window.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu);
    return () => { t.removeEventListener('scroll', on); window.removeEventListener('resize', on); io.disconnect(); window.clearInterval(iv); t.removeEventListener('pointerdown', pd); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); };
  }, []);
  useEffect(() => { if (big) dlg.current?.showModal(); }, [big]);
  const stop = () => { hold.current = true; }, free = () => { hold.current = false; };
  return (
    <div ref={box} className="car7" role="group" aria-roledescription="carrusel" aria-label="Capturas del juego" onMouseEnter={stop} onMouseLeave={free} onFocus={stop} onBlur={free} onTouchStart={stop}
      onKeyDown={(e) => { if (big) return; if (e.key === 'ArrowRight') { e.preventDefault(); to(pos.at + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); to(pos.at - 1); } }}>
      <div className="car7-track" ref={track}>
        {shots.map((s, k) => (
          <figure key={s.src} className="car7-slide">
            <button type="button" className="car7-shot" onClick={() => { if (!dragged.current) setBig(s); }} aria-label={`Ampliar: ${s.title}`}>
              <img src={`${s.src}-s.webp`} srcSet={`${s.src}-s.webp 800w, ${s.src}.webp 1920w`} sizes="(max-width: 639px) 92vw, (max-width: 1099px) 46vw, 370px" alt={s.alt} width={800} height={450} draggable={false} loading={k < 3 ? 'eager' : 'lazy'} />
            </button>
            <figcaption>{s.title}</figcaption>
          </figure>
        ))}
      </div>
      <div className="car7-dots">{Array.from({ length: pos.n }, (_, k) => <button key={k} type="button" className={k === pos.at ? 'is-on' : ''} aria-current={k === pos.at || undefined} aria-label={`Ir a la captura ${k + 1}`} onClick={() => to(k)}><i /></button>)}</div>
      <dialog ref={dlg} className="car7-big" onClose={() => setBig(null)} onClick={(e) => { if (e.target === e.currentTarget) dlg.current?.close(); }} aria-label={big?.title}>
        {big && <><img src={`${big.src}.webp`} alt={big.alt} width={1920} height={1080} /><button type="button" className="car7-x" onClick={() => dlg.current?.close()} aria-label="Cerrar">✕</button></>}
      </dialog>
    </div>
  );
}
