// «El juego»: carrusel de capturas reales, a tres por vista (dos en tableta, una en móvil). Solo la imagen y su nombre.
// Capturas: scripts/landing7-shots.cjs y scripts/landing7-post.py. Sin jefes, personajes ni zonas que adelanten la historia.
import { ShotCarousel, type Shot } from './carousel';

const DIR = './screenshots/landing/l7-';
export const SHOTS: Shot[] = [
  { src: DIR + 'exploracion', title: 'Exploración', alt: 'Un guerrero recorre una sala del Bastión en ruinas con murciélagos y un cofre' },
  { src: DIR + 'combate', title: 'Combate', alt: 'Combate por turnos contra una armadura hueca' },
  { src: DIR + 'botin', title: 'Botín', alt: 'Un cofre de hierro abierto junto a la mochila del personaje' },
  { src: DIR + 'extraccion', title: 'Extracción', alt: 'El guerrero junto al portal violeta de salida' },
  { src: DIR + 'inventario', title: 'Inventario', alt: 'Inventario con el equipo del personaje, sus atributos y la mochila' },
  { src: DIR + 'misiones', title: 'Misiones', alt: 'Misiones de Hermana Vesper: historia principal, su historia y encargos' },
  { src: DIR + 'oficios', title: 'Oficios', alt: 'Los nueve oficios con su nivel' },
  { src: DIR + 'bastion', title: 'Bastión', alt: 'El Bastión de Ceniza con dos mercaderes conocidos y seis por descubrir' },
];

export function GameSection() {
  return (
    <section id="mecanicas" className="max-w-6xl mx-auto px-4 sec6 scroll-mt-14" data-testid="hooks">
      <h2 className="h2-6 h2-sm text-center">Explora. Combate. Extrae.</h2>
      <ShotCarousel shots={SHOTS} />
    </section>
  );
}
