// Elige quién baja: los 4 huecos de personaje. Tocar uno entra al refugio con él; los vacíos crean uno nuevo.
// Borrar pide escribir el nombre (doble confirmación) y avisa de que se pierde todo lo suyo, salvo la página «Compartido».
import { Tri } from '../kit/Tri';
import { LevelBadge } from '../kit/LevelBadge';
import { className } from '../../../core/gender';
import { useEffect, useState } from 'react';
import { actions, useGame, type RosterEntry } from '../../state/store';
import { MAX_CHARACTERS } from '../../../core/save';
import { GoldAmount, HeroSprite, Modal } from '../common';
import { Crown } from '../QuestJournal';
import { useLayout } from '../../../config/ui';
import { CLASSES } from '../../../core/data/classes';
import { portalIcon, skullIcon, stairsIcon } from '../uiIcons';
import { sfx } from '../../audio';
import { FullscreenButton } from '../FullscreenButton';

export function lastPlayedLabel(t: number, now = Date.now()): string {
  const d = new Date(t);
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(new Date(now)) - day(d)) / 86400000);
  const hm = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  if (diff <= 0) return `Hoy, ${hm}`;
  if (diff === 1) return `Ayer, ${hm}`;
  if (diff < 30) return `Hace ${diff} días`;
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function ElegirPersonaje() {
  const roster = useGame((s) => s.roster);
  useEffect(() => { actions.tutorialEvent('screen:select'); }, []);
  const activeId = useGame((s) => s.activeId);
  const layout = useLayout();
  const phone = layout === 'phone';
  const [toDelete, setToDelete] = useState<RosterEntry | null>(null);
  // Escala entera del personaje según el alto y el ancho de cada columna (sprite 20×26)
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => { const f = () => setVp({ w: window.innerWidth, h: window.innerHeight }); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  const cols = vp.w < vp.h ? 2 : MAX_CHARACTERS; // tableta en vertical: 2×2
  const rowsH = cols === MAX_CHARACTERS ? vp.h : vp.h / 2;
  const sc = Math.max(2, Math.min(24, Math.floor((rowsH - (vp.h < 600 ? 236 : cols === 2 ? 280 : 370)) / 26), Math.floor((vp.w / cols - 40) * 0.85 / 20)));
  const slots = Array.from({ length: MAX_CHARACTERS }, (_, i) => roster.find((r) => r.slot === i) ?? null);
  return (
    <div className="h-full flex flex-col relative" style={{ background: 'radial-gradient(ellipse at 50% 30%, #1a1520 0%, #0d0b11 55%, #07060a 100%)' }} data-testid="screen-select">
      <header className="ui-nav" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button className="btn" style={{ minHeight: 44 }} onClick={() => { sfx('click'); actions.goto('title'); }} data-testid="btn-select-back"><Tri dir="left" />Menú</button>
        <h1 className="font-display text-parchment tracking-[0.14em] uppercase" style={{ fontSize: phone ? 15 : 22 }}>Elige quién baja</h1>
        <div className="flex justify-end" style={{ minWidth: 96 }}><FullscreenButton className="icon-btn" /></div>
      </header>
      <div className="flex-1 min-h-0 overflow-y-auto scroll-thin">
        <div className="grid mx-auto w-full h-full" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 'var(--gap)', padding: '4px max(var(--pad), env(safe-area-inset-right)) var(--pad) max(var(--pad), env(safe-area-inset-left))', alignContent: 'stretch' }}>
          {slots.map((r, i) => (r
            ? <HeroCard key={r.id} r={r} active={r.id === activeId} sc={sc} onDelete={() => setToDelete(r)} />
            : <EmptyCard key={`e${i}`} slot={i} />))}
        </div>
      </div>
      {toDelete && <DeleteModal r={toDelete} onClose={() => setToDelete(null)} />}
    </div>
  );
}

/** Trayectoria con iconos: expediciones (escalera), extracciones (portal) y muertes (calavera). */
function Record({ r, slot }: { r: RosterEntry['record']; slot: number }) {
  return (
    <div className="ch-rec" data-testid={`char-record-${slot}`}>
      <span title="Expediciones"><img src={stairsIcon(3)} className="pixelated" alt="Expediciones" />{r.expeditions}</span>
      <span title="Extracciones"><img src={portalIcon(3)} className="pixelated" alt="Extracciones" />{r.extractions}</span>
      <span title="Muertes"><img src={skullIcon(3)} className="pixelated" alt="Muertes" />{r.deaths}</span>
    </div>
  );
}

/** Tarjeta (05/12): el personaje grande sobre una peana con la luz de su clase; tocar cualquier parte entra a jugar.
 *  La papelera es discreta y solo se ve al pasar el ratón o con la tarjeta enfocada (en táctil, siempre, pero tenue). */
function HeroCard({ r, active, sc, onDelete }: { r: RosterEntry; active: boolean; sc: number; onDelete: () => void }) {
  const [hover, setHover] = useState(false);
  const play = () => { sfx('click'); void actions.selectCharacter(r.id); };
  return (
    <div className={`ch-card ${active ? 'on' : ''} ${r.oath ? 'ch-prestige' : ''}`} style={{ ['--cc' as string]: CLASSES[r.classId].color }} data-testid={`slot-char-${r.slot}`}
      onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
      <button className="ch-del" onClick={onDelete} aria-label={`Borrar a ${r.name}`} title="Borrar personaje" data-testid={`btn-delete-char-${r.slot}`}><IconTrash /></button>
      <button className="ch-main" onClick={play} aria-label={`Jugar con ${r.name}`} data-testid={`btn-play-char-${r.slot}`}>
        {active && <span className="ch-last">★ Último</span>}
        <span className="ch-stage">
          <span className="ch-glow" aria-hidden />
          <span className="ch-hero"><HeroSprite classId={r.classId} appearance={r.appearance} equipment={r.equipment} skin={r.skin} scale={sc} animate={hover} /></span>
          <span className="ch-base" aria-hidden />
        </span>
        <span className="ch-name inline-flex items-center justify-center gap-2"><LevelBadge level={r.level} size="sm" />{r.name}{r.oath && <span title="Juramento cumplido" data-testid={`prestige-${r.slot}`}><Crown big /></span>}</span>
        <span className="ch-class">{className(r.classId, r.appearance.sex)}</span>
        <Record r={r.record} slot={r.slot} />
        <span className="ch-foot"><GoldAmount value={r.gold} /><span className="text-stone-400">{lastPlayedLabel(r.lastPlayedAt)}</span></span>
      </button>
    </div>
  );
}

function EmptyCard({ slot }: { slot: number }) {
  return (
    <button className="ch-card ch-empty" onClick={() => { sfx('click'); actions.newCharacter(slot); }} data-testid={`btn-new-char-${slot}`}>
      <span className="ch-plus" aria-hidden>+</span>
      <span className="ch-name">Nuevo personaje</span>
      <span className="ch-class">Hueco {slot + 1} de {MAX_CHARACTERS}</span>
    </button>
  );
}

function DeleteModal({ r, onClose }: { r: RosterEntry; onClose: () => void }) {
  const [typed, setTyped] = useState('');
  const ok = typed.trim().toLowerCase() === r.name.trim().toLowerCase();
  return (
    <Modal onClose={onClose} testId="delete-char">
      <h2 className="panel-title text-lg mb-2">Borrar a {r.name}</h2>
      <p className="font-body text-lg">Se perderá <b>todo lo suyo</b>: nivel, equipo, mochila, oro, reputación, encargos y los objetos de sus páginas del almacén. No se puede deshacer.</p>
      <p className="font-body text-base text-heal mt-2">Lo que haya en la página «Compartido» y los atuendos comprados se quedan para tus otros personajes.</p>
      <label className="block mt-3 text-sm text-stone-300">Escribe <b className="text-parchment">{r.name}</b> para confirmar
        <input className="mt-1 w-full bg-[#0d0c11] border-2 border-stone-700 px-3 text-parchment font-body text-lg focus:outline-none focus:border-blood" style={{ minHeight: 44 }}
          value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" data-testid="delete-name-input" />
      </label>
      <div className="flex gap-2 mt-4 flex-wrap">
        <button className="btn btn-danger" style={{ minHeight: 44 }} disabled={!ok} onClick={() => { void actions.deleteCharacterById(r.id); onClose(); }} data-testid="btn-confirm-delete">Borrar para siempre</button>
        <button className="btn" style={{ minHeight: 44 }} onClick={onClose}>Cancelar</button>
      </div>
    </Modal>
  );
}

function IconTrash() {
  return <svg width={18} height={18} viewBox="0 0 12 12" shapeRendering="crispEdges" fill="currentColor" aria-hidden><path d="M4 1h4v1h3v1H1V2h3zM2 4h8v7H2zm2 1v5h1V5zm3 0v5h1V5z" /></svg>;
}
