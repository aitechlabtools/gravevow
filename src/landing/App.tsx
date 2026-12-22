import { Diorama } from './Diorama';
import { GravevowLogo } from '../shared/GravevowLogo';
import { DonateButton, DONATE_URL, PLAY_URL, SiteFooter, SiteHeader } from './site';
import { useState } from 'react';
import { FaqSection, Pic, RoadmapSection, VarkHollowSection } from './sections';
import { GameSection } from './hooks';
import { DiscordBanner } from './discord';

// Landing v6 (22/12): Portada · Tráiler · El juego (carrusel) · El mundo · Hoja de ruta · Discord · Preguntas · Cierre. Vende la experiencia; nada que no funcione.
const TAGLINE = 'Confía en tu espada. En nadie más.';

function PlayButton({ big = false }: { big?: boolean }) {
  return (
    <a href={PLAY_URL} className={`btn-play ${big ? 'text-xl px-9 py-4' : 'px-6 py-3'}`} data-testid="cta-play">
      Jugar la alpha gratis
    </a>
  );
}

/** El tráiler no se carga hasta pulsarlo: antes, una imagen del juego con su botón. */
function Trailer() {
  const [on, setOn] = useState(false);
  return (
    <section id="trailer" className="max-w-6xl mx-auto px-4 pb-8 scroll-mt-14">
      <div className="trailer-box">
        {on
          ? <video className="w-full aspect-video block bg-black" controls autoPlay playsInline data-testid="trailer-video">
              <source src="./trailer/gravevow-trailer.webm" type="video/webm" />
              <source src="./trailer/gravevow-trailer.mp4" type="video/mp4" />
              Tu navegador no puede reproducir el vídeo.
            </video>
          : <button type="button" className="trailer-cover" onClick={() => setOn(true)} data-testid="trailer-play" aria-label="Ver el tráiler">
              <Pic src={'./screenshots/landing/l6-traicion'} alt="" eager w={1600} h={900} className="w-full aspect-video object-cover block" />
              <span className="trailer-btn"><i aria-hidden />Ver el tráiler</span>
            </button>}
      </div>
    </section>
  );
}

export function App() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      {/* Portada: la escena a la derecha (en vertical, arriba) y el texto al lado, sin pisarse */}
      <section id="top" className="hero6">
        <Diorama className="hero6-art" />
        <div className="hero6-fade" />
        <div className="hero6-in max-w-6xl mx-auto px-4">
          <GravevowLogo className="hero6-logo" />
          <h1 className="sr-only">Gravevow, RPG de extracción gratis en el navegador</h1>
          <p className="hero6-tag font-display text-gold">{TAGLINE}</p>
          <div className="hero6-cta"><PlayButton big /></div>
          <p className="hero6-alpha" data-testid="alpha-note"><span className="alpha-tag">ALPHA</span> En el navegador, sin registro</p>
        </div>
      </section>

      <Trailer />

      <GameSection />

      <VarkHollowSection />

      <RoadmapSection />

      <DiscordBanner />

      <FaqSection />

      <section id="apoyar" className="relative overflow-hidden border-t border-stone-800">
        <div className="absolute inset-0 demo-glow" />
        <div className="relative max-w-3xl mx-auto px-4 sec6 text-center">
          <h2 className="h2-6">La puerta está abierta</h2>
          <div className="mt-8"><PlayButton big /></div>
          {DONATE_URL && <p className="font-body text-stone-400 mt-8">Lo hace una sola persona. <DonateButton className="ml-2 px-4 py-2 min-h-11 text-sm align-middle" /></p>}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
