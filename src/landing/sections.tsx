// Secciones de la landing: VarkHollow, carrusel de capturas, preguntas y hoja de ruta.
// Los textos de la hoja de ruta están en roadmap.ts.
import { useEffect, useRef, useState } from 'react';
import { monsterUrl } from '../shared/art';
import { ZONES as BACKDROPS, zoneBackdrop } from '../game/ui/combatZones';
import { ROADMAP } from './roadmap';

// ── VarkHollow ────────────────────────────────────────────────────────────────
// Solo los tres pisos: imagen, nombre, niveles y jefe. La crónica completa está en docs/historia-principal.md.
const DEPTHS: { id: string; name: string; levels: string; backdrop: keyof typeof BACKDROPS; boss: string; bossName: string; color: string }[] = [
  { id: 'mazmorra', name: 'La Mazmorra', levels: 'Nv 1–30', backdrop: 'osario', boss: 'boss', bossName: 'Señor del Osario', color: '#c8a46a' },
  { id: 'cripta', name: 'La Cripta', levels: 'Nv 30–60', backdrop: 'necropolis', boss: 'veiled_queen', bossName: 'La Reina Velada', color: '#8fb8e8' },
  { id: 'infierno', name: 'El Infierno', levels: 'Nv 60–100', backdrop: 'infierno', boss: 'belzar', bossName: 'Belzar, Señor de las Cadenas', color: '#ff7a3a' },
];

export function VarkHollowSection() {
  return (
    <section id="varkhollow" className="relative overflow-hidden scroll-mt-14">
      <div className="absolute inset-0 vh-glow pointer-events-none" />
      <div className="relative max-w-6xl mx-auto px-4 sec6">
        <h2 className="h2-6">Cuanto más bajas, peor</h2>
        <ol className="depths6" aria-label="Los tres pisos de VarkHollow">
          {DEPTHS.map((d) => (
            <li key={d.id} style={{ ['--depth' as string]: d.color }}>
              <div className="depth-art">
                <img src={zoneBackdrop(BACKDROPS[d.backdrop])} alt="" className="pixelated depth-bg" />
                <img src={monsterUrl(d.boss, 4)} alt={d.bossName} className="pixelated depth-boss" />
              </div>
              <div className="depth6-txt">
                <h3>{d.name}</h3><span>{d.levels}</span>
                <p>{d.bossName}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ── Carrusel de capturas ──────────────────────────────────────────────────────
/** `src` sin extensión (.webp). `mob`: recorte más cercano para el móvil en vertical, donde la interfaz entera no se lee. */
export interface Shot { src: string; alt: string; title: string; text: string; mob?: string }

export function Pic({ src, alt, mob, eager = false, className = '', w = 1920, h = 1080 }: { src: string; alt: string; mob?: string; eager?: boolean; className?: string; w?: number; h?: number }) {
  return (
    <picture>
      {mob && <source srcSet={`${mob}.webp`} media="(max-width: 759px)" />}
      <img src={`${src}.webp`} alt={alt} loading={eager ? 'eager' : 'lazy'} width={w} height={h} className={className} />
    </picture>
  );
}

export function ShotCarousel({ shots }: { shots: Shot[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const go = (n: number) => {
    const t = track.current; if (!t) return;
    const k = (n + shots.length) % shots.length;
    t.scrollTo({ left: k * t.clientWidth, behavior: 'smooth' });
  };
  useEffect(() => {
    const t = track.current; if (!t) return;
    const on = () => setI(Math.round(t.scrollLeft / Math.max(1, t.clientWidth)));
    t.addEventListener('scroll', on, { passive: true });
    return () => t.removeEventListener('scroll', on);
  }, []);
  return (
    <div className="carousel" aria-roledescription="carrusel" aria-label="Capturas del juego">
      <div className="carousel-track" ref={track} tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); } }}>
        {shots.map((s, k) => (
          <figure key={s.src} className="carousel-slide" aria-roledescription="captura" aria-label={`${k + 1} de ${shots.length}`}>
            <Pic src={s.src} mob={s.mob} alt={s.alt} eager={k === 0} className="w-full aspect-video object-contain bg-black block" />
          </figure>
        ))}
      </div>
      <div className="carousel-cap">
        <button className="carousel-btn" onClick={() => go(i - 1)} aria-label="Captura anterior">◄</button>
        <div aria-live="polite"><h3>{shots[i]?.title}</h3><p>{shots[i]?.text}</p></div>
        <button className="carousel-btn" onClick={() => go(i + 1)} aria-label="Captura siguiente">►</button>
      </div>
      <div className="carousel-thumbs" role="tablist" aria-label="Elegir captura">
        {shots.map((s, k) => (
          <button key={s.src} role="tab" aria-selected={k === i} aria-label={s.title} className={`carousel-thumb ${k === i ? 'is-on' : ''}`} onClick={() => go(k)}>
            <Pic src={s.src} alt="" className="w-full h-full object-cover block" />
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Preguntas ─────────────────────────────────────────────────────────────────
const FAQ: { q: string; a: React.ReactNode }[] = [
  { q: '¿Qué es una alpha?', a: 'Un juego en desarrollo: puede fallar, va a cambiar y alguna actualización podría borrar tu progreso.' },
  { q: '¿Dónde se guarda mi partida?', a: <>En tu navegador. Si borras sus datos, se pierde. Desde el juego puedes descargar una copia y cargarla en otro dispositivo. <a href="./privacidad.html" className="underline decoration-dotted hover:text-parchment">Privacidad</a>.</> },
  { q: '¿Se juega con más gente?', a: 'Todavía no. Hoy es para un jugador.' },
];

export function FaqSection() {
  return (
    <section id="preguntas" className="border-t border-stone-800 scroll-mt-14" data-testid="faq">
      <div className="max-w-3xl mx-auto px-4 sec6">
        <h2 className="h2-6">Preguntas</h2>
        <div className="mt-8">{FAQ.map((f) => <details key={f.q} className="faq6"><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
      </div>
    </section>
  );
}

// ── Hoja de ruta ──────────────────────────────────────────────────────────────
const RM_COLOR: Record<string, string> = { ahora: '#5fd19a', pronto: '#e8b33a', multijugador: '#a35ae0' };

export function RoadmapSection() {
  return (
    <section id="hoja-de-ruta" className="border-t border-stone-800 scroll-mt-14">
      <div className="max-w-6xl mx-auto px-4 sec6">
        <h2 className="h2-6">Hoja de ruta</h2>
        <ol className="road6">
          {ROADMAP.map((c) => (
            <li key={c.id} style={{ ['--rm' as string]: RM_COLOR[c.id] }}>
              <h3>{c.title}</h3>
              <ul className="rm-list">{c.items.map((it) => <li key={it}>{it}</li>)}</ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
