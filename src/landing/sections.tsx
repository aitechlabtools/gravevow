// Secciones de la landing v7 (23/12): VarkHollow (leyenda), descenso por las zonas, mecánicas, objetos y bestiario,
// hoja de ruta y preguntas. Regla de arte: el pixel art es lo que juegas; la ilustración, la leyenda (solo VarkHollow y Discord).
import type { ReactNode } from 'react';
import { cachedUrl, drawChest, drawPortal, iconUrl } from '../shared/art';
import { PixelIcon } from '../shared/community';
import { ROADMAP } from './roadmap';
import { ART } from './artwork';
import { Bestiary, MIN_ENEMIES, MIN_ITEMS, Treasures } from './collection';
import { Illustration } from './illustration';
import { ZoneRoom, type RoomId } from './ZoneRoom';
import { Divider } from './divider';
import { IsoScene, type SceneId } from './scenes';

// ── VarkHollow: la leyenda, sin desenlace ──
export function VarkHollowSection() {
  return (
    <section id="varkhollow" className={`legend7 scroll-mt-14 ${ART.legend ? 'has-art' : ''}`}>
      <div className="legend7-art">
      {ART.legend && <Illustration src={ART.legend} alt="El Bastión de Ceniza arde al anochecer sobre un risco, entre humo y murallas rotas. Al fondo, un valle cubierto de niebla." />}
      <div className="relative max-w-6xl mx-auto px-4 sec6">
        <div className="legend7-txt">
          <h2 className="h2-6">La noche que ardió el Bastión</h2>
          <p>El Bastión de Ceniza cayó en una sola noche. Nadie sabe qué provocó el incendio ni qué despertó en las profundidades de VarkHollow.</p>
          <p>Entre las ruinas, apenas quedan dos supervivientes y un juramento por cumplir.</p>
          <p>Bajo los cimientos del Bastión se extiende un laberinto de mazmorras olvidadas, antiguas criptas y criaturas que jamás debieron despertar. Cada descenso te acercará a la verdad, pero también te alejará de la superficie.</p>
          <p>Desciende, recupera los tesoros perdidos y reconstruye lo que el fuego arrebató.</p>
          <p className="is-end">El destino del Bastión está ahora en tus manos.</p>
        </div>
      </div>
      </div>
    </section>
  );
}

// ── Descenso en zigzag ────────────────────────────────────────────────────────
const DEPTHS: { id: RoomId; name: string; levels: string; text: string; color: string; alt: string }[] = [
  { id: 'mazmorra', name: 'La Mazmorra', levels: 'Niveles 1–30', text: 'Murallas rotas, salones quemados y celdas.\nAquí empiezan todos.', color: '#d9ae6c', alt: 'Salón quemado de la Mazmorra, con chimenea, alfombra roja, un esqueleto y una armadura hueca' },
  { id: 'cripta', name: 'La Cripta', levels: 'Niveles 30–60', text: 'Huesos, agua negra y mármol.\nLos muertos no duermen solos.', color: '#8fb8e8', alt: 'Embarcadero inundado de la Cripta, con una barca, hongos que brillan, un ahogado y un espectro' },
  { id: 'infierno', name: 'El Infierno', levels: 'Niveles 60–100', text: 'Ríos de lava y cadenas.\nPocos bajan. Menos vuelven.', color: '#ff8a4a', alt: 'Orilla del Infierno, con cascadas de lava, árboles quemados y criaturas de fuego' },
];

export function DescentSection() {
  return (
    <section id="zonas" className="zones7 scroll-mt-14">
      <div className="max-w-6xl mx-auto px-4 sec6">
        <h2 className="h2-6 h2-sm text-center">Las profundidades de VarkHollow</h2>
        <ol className="zig7">
          {DEPTHS.map((d, k) => (
            <li key={d.id} className={k % 2 ? 'is-flip' : ''} style={{ ['--depth' as string]: d.color }}>
              <div className="zig7-art"><ZoneRoom id={d.id} label={d.alt} /></div>
              <div className="zig7-txt"><h3>{d.name}</h3><span>{d.levels}</span><p className="whitespace-pre-line">{d.text}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ── Mecánicas: una escena del juego por bloque y, debajo, tres iconos en fila con su nombre (sin recuadros ni descripciones) ───────
// 56 px no es múltiplo de los 12 del dibujo: se parte de 14× y el navegador lo reduce, para que todos los píxeles salgan iguales
const ico = (k: string) => <img src={iconUrl(k, 14)} alt="" width={56} height={56} loading="lazy" />;
const MECHS: [SceneId, string, string, [string, ReactNode][]][] = [
  ['explora', 'Explora y sobrevive', 'Un aventurero en una mazmorra con antorchas, un esqueleto, un lobo, un cofre abierto y el portal violeta', [
    ['Combate', ico('knight_sword')], ['Botín', <img key="c" src={cachedUrl('l10:chest', () => drawChest('rich', true), 3)} alt="" className="pixelated m7-chest" width={60} height={54} loading="lazy" />],
    ['Extracción', <img key="p" src={cachedUrl('l10:portal', () => drawPortal(0), 6)} alt="" className="m7-portal" width={42} height={60} loading="lazy" />]]],
  ['crea', 'Crea y evoluciona', 'Una forja encendida con yunque, banco de trabajo, herramientas y materiales. El aventurero golpea el metal y saltan chispas', [
    ['Fabricación', ico('m_forge')], ['Oficios', ico('steel_pick')], ['Encantamientos', ico('rune_vampire')]]],
  ['construye', 'Construye tu historia', 'El patio del Bastión con sus torres, las banderas al viento, un brasero, Hermana Vesper y Nira', [
    ['Misiones', ico('m_quest')], ['Mercaderes', ico('coins3')], ['Bastión', ico('m_bastion')]]],
];

export function SystemsSection() {
  return (
    <section id="sistemas" className="scroll-mt-14 sys8">
      <div className="max-w-6xl mx-auto px-4 sec6">
        <h2 className="h2-6 h2-sm text-center">Forja tu propio destino</h2>
        <div className="mech7">
          {MECHS.map(([id, t, alt, l]) => <div key={id} className={`mech7-g is-${id}`}><div className="mech7-art"><IsoScene id={id} label={alt} /></div><h3>{t}</h3><ul>{l.map(([n, i]) => <li key={n}><span>{i}</span>{n}</li>)}</ul></div>)}
        </div>
      </div>
      <Divider />
      {/* Objetos y enemigos: diagonales invertidas, dentro del contenedor */}
      <div className="band8">
        <div className="band8-in max-w-6xl mx-auto px-4"><div className="band8-txt"><span>Botín y equipamiento</span><h3>+{MIN_ITEMS} objetos</h3><p>Saquea, fabrica y mejora tu equipo. Cada hallazgo puede cambiar tu destino.</p></div></div>
        <Treasures />
      </div>
      <div className="band8 is-flip">
        <div className="band8-in max-w-6xl mx-auto px-4"><div className="band8-txt"><span>Bestiario</span><h3>+{MIN_ENEMIES} enemigos</h3><p>Desde criaturas de las mazmorras hasta <br />horrores de las profundidades.</p></div></div>
        <Bestiary />
      </div>
    </section>
  );
}

// ── Preguntas (comprobadas con la versión del 23/12) ──────────────────────────
const L = 'underline decoration-dotted hover:text-parchment';
const FAQ: { q: string; a: ReactNode }[] = [
  { q: '¿Qué tipo de juego es?', a: 'Un RPG de extracción en pixel art: bajas a una mazmorra, luchas por turnos, llenas la mochila y tienes que llegar al portal antes de que se acabe el tiempo.' },
  { q: '¿Es gratis?', a: 'Sí, la alpha se juega gratis. Si quieres apoyar el desarrollo, puedes hacerlo en Ko-fi; no da ventajas.' },
  { q: '¿Cómo empiezo?', a: 'Pulsa «Jugar», crea tu guerrero o tu mago y sigue el primer descenso, que te enseña lo básico. No hay que registrarse ni instalar nada.' },
  { q: '¿En qué dispositivos funciona?', a: 'En ordenador, tableta y móvil, con un navegador actual. En tableta y móvil se juega en horizontal y con controles táctiles.' },
  { q: '¿Dónde se guarda mi partida?', a: <>En tu navegador. Si borras sus datos, se pierde. Desde Ajustes puedes descargar una copia y cargarla en otro dispositivo. <a href="./privacidad.html" className={L}>Privacidad</a>.</> },
  { q: '¿Qué pasa si muero?', a: 'Pierdes lo que llevas encima: el equipo y la mochila. Conservas tu nivel, lo que guardaste en el almacén y lo que lleves en el bolsillo seguro.' },
  { q: '¿Tiene multijugador?', a: 'Todavía no: hoy es para un jugador. Está en la hoja de ruta, sin fecha.' },
  { q: 'He encontrado un error, ¿dónde lo cuento?', a: <>En <a href="#discord" className={L}>nuestro Discord</a>. Di qué estabas haciendo y con qué dispositivo; una captura ayuda mucho.</> },
  { q: '¿Qué es una alpha?', a: 'Un juego en desarrollo: puede fallar, va a cambiar y alguna actualización podría borrar tu progreso.' },
];

export function FaqSection() {
  return (
    <section id="preguntas" className="border-t border-stone-800 scroll-mt-14" data-testid="faq">
      <div className="max-w-3xl mx-auto px-4 sec6">
        <h2 className="h2-6 h2-sm text-center">Preguntas</h2>
        <div className="mt-8">{FAQ.map((f) => <details key={f.q} className="faq6"><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
      </div>
    </section>
  );
}

// ── Hoja de ruta: una fila por etapa, separadas por líneas finas. Cada fase, con su color y su icono (✓, reloj de arena y estandarte) ──
const PHASES = [
  { color: '#4fc58a', icon: ['..........', '.........X', '........XX', '.......XX.', 'X.....XX..', 'XX...XX...', '.XX.XX....', '..XXX.....', '...X......', '..........'] },
  { color: '#e8b33a', icon: ['XXXXXXXXX.', '.X.....X..', '.X.XXX.X..', '..X.X.X...', '...X.X....', '...X.X....', '..X.X.X...', '.X.XXX.X..', '.XXXXXXX..', 'XXXXXXXXX.'] },
  { color: '#b58cff', icon: ['.X........', '.XXXXXXXX.', '.XXXXXXX..', '.XXXXXX...', '.XXXXXXX..', '.XXXXXXXX.', '.X........', '.X........', '.X........', 'XXX.......'] },
];
export function RoadmapSection() {
  return (
    <section id="hoja-de-ruta" className="border-t border-stone-800 scroll-mt-14">
      <div className="max-w-6xl mx-auto px-4 sec6">
        <h2 className="h2-6 h2-sm text-center">El futuro de Gravevow</h2>
        <div className="road9">
          {ROADMAP.map((e, n) => (
            <div key={e.id} className="road9-row" style={{ ['--phase' as string]: PHASES[n].color }}>
              <div><h3><PixelIcon rows={PHASES[n].icon} size={20} color={PHASES[n].color} />{e.title}</h3><p>{e.note}</p></div>
              {e.cols.map((c, k) => <ul key={k}>{c.map((g) => <li key={g.title}><h4>{g.title}</h4>{g.items && <p>{g.items.map((t, n) => <span key={t}>{n > 0 && ' · '}<b>{t}</b></span>)}</p>}</li>)}</ul>)}
            </div>
          ))}
        </div>
        <p className="road9-note">Hoja de ruta orientativa, sujeta a cambios.</p>
      </div>
    </section>
  );
}
