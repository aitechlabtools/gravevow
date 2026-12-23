import { Diorama } from './Diorama';
import { GravevowLogo } from '../shared/GravevowLogo';
import { DonateButton, DONATE_URL, PLAY_URL, SiteFooter, SiteHeader } from './site';
import { DescentSection, FaqSection, RoadmapSection, SystemsSection, VarkHollowSection } from './sections';
import { GameSection } from './hooks';
import { DiscordBanner } from './discord';
import { TrailerSection } from './trailer';
import { Divider } from './divider';

// Landing v7 (23/12), en el orden del menú: Portada · Tráiler · El juego (carrusel, mecánicas, objetos y bestiario) · El mundo (VarkHollow y zonas) · Hoja de ruta ·
// Comunidad (Discord) · Preguntas (se llega desde el pie) · Cierre.
const TAGLINE = 'Confía en tu espada. En nadie más.';

function PlayButton({ big = false, label = 'Jugar la alpha gratis' }: { big?: boolean; label?: string }) {
  return (
    <a href={PLAY_URL} className={`btn-play ${big ? 'text-xl px-9 py-4' : 'px-6 py-3'}`} data-testid="cta-play">
      {label}
    </a>
  );
}

export function App() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      {/* Portada: la escena a la derecha (en vertical, arriba) y el texto al lado, sin pisarse */}
      <section id="top" className="hero6">
        <Diorama className="hero6-art" ay={0.47} />
        <div className="hero6-fade" />
        <div className="hero6-in max-w-6xl mx-auto px-4">
          <GravevowLogo className="hero6-logo" />
          <h1 className="sr-only">Gravevow, RPG de extracción gratis en el navegador</h1>
          <p className="hero6-tag font-display text-gold">{TAGLINE}</p>
          <div className="hero6-cta"><PlayButton big /></div>
          <p className="hero6-alpha" data-testid="alpha-note"><span className="alpha-tag">ALPHA</span> En el navegador, sin registro</p>
        </div>
      </section>

      <TrailerSection />

      {/* El juego */}
      <GameSection />
      <Divider />
      <SystemsSection />

      {/* El mundo */}
      <VarkHollowSection />
      <DescentSection />

      <RoadmapSection />

      {/* Comunidad */}
      <DiscordBanner />

      <FaqSection />

      <section id="apoyar" className="relative overflow-hidden border-t border-stone-800">
        <div className="absolute inset-0 demo-glow" />
        <div className="relative max-w-3xl mx-auto px-4 sec6 text-center">
          <h2 className="h2-6">Tu aventura empieza aquí</h2>
          <p className="end9-sub">VarkHollow te espera. Forja tu historia.</p>
          <div className="mt-7"><PlayButton big label="Jugar gratis" /></div>
          <p className="end9-note">En el navegador · Sin registro</p>
          {DONATE_URL && <div className="end9-don"><p>Un proyecto independiente que sigue creciendo.</p><DonateButton label="Apoyar el proyecto" className="px-5 py-2 min-h-11 text-base" /></div>}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
