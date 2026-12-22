// «El juego» (22/12): un solo carrusel con lo que haces, a base de capturas reales. Cada una, un título y una frase.
// Solo lo que funciona en la alpha. Capturas: scripts/landing4-shots.cjs (mazmorra) y scripts/trailer7-capture.cjs (interfaz).
import { ShotCarousel, type Shot } from './sections';

const DIR = './screenshots/landing/l6-';
export const SHOTS: Shot[] = [
  { src: DIR + 'portal', title: 'Baja. Saquea. Vuelve vivo.', text: 'Si caes, lo que llevas encima se queda abajo.', alt: 'El saqueador llega al portal de salida en las Puertas del Abismo' },
  { src: DIR + 'combate', title: 'Cada golpe deja marca.', text: 'Combate por turnos, con heridas en cada parte del cuerpo.', alt: 'Combate por turnos en los Ríos de Fuego contra un caballero infernal' },
  { src: DIR + 'aliado', title: 'No te fíes de nadie.', text: 'Tu aliado puede traicionarte. Tú a él, también.', alt: 'Un mercenario errante ofrece su espada en la mazmorra' },
  { src: DIR + 'botin', title: 'Lo mejor está al fondo.', text: 'Pero en la mochila no te cabe todo.', alt: 'Botín de un relicario con piezas raras, épicas y legendarias' },
  { src: DIR + 'bastion', mob: DIR + 'bastion-m', title: 'Levanta las ruinas.', text: 'Ocho mercaderes y sus talleres por reconstruir.', alt: 'El Bastión de Ceniza con sus ocho mercaderes' },
  { src: DIR + 'forja', mob: DIR + 'forja-m', title: 'Forja tu equipo.', text: 'Con los materiales que subes de abajo.', alt: 'La forja, con las recetas de armas y sus materiales' },
  { src: DIR + 'misiones', mob: DIR + 'misiones-m', title: 'Alguien encendió el fuego.', text: 'Diez capítulos para saber quién.', alt: 'Las misiones de Maese Brand: su historia y sus encargos' },
  { src: DIR + 'alijo', mob: DIR + 'alijo-m', title: 'Elige qué arriesgas.', text: 'Lo que dejas en el almacén está a salvo.', alt: 'El Alijo: tu personaje, su equipo, la mochila y el almacén' },
  { src: DIR + 'movil', title: 'También en el móvil.', text: 'A pantalla completa y con controles táctiles.', alt: 'Gravevow en un móvil en horizontal, con el joystick, la poción y el botón Usar' },
];

export function GameSection() {
  return (
    <section id="mecanicas" className="max-w-6xl mx-auto px-4 sec6 scroll-mt-14" data-testid="hooks">
      <h2 className="h2-6">El oro está abajo. La salida, también.</h2>
      <div className="mt-8"><ShotCarousel shots={SHOTS} /></div>
    </section>
  );
}
