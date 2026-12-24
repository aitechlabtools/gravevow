// Crear personaje (opción D): tres columnas. Izquierda: pestañas Clase y Aspecto (género, capa, piel, pelo, peinado, barba y Aleatorio). Centro: la clase elegida en grande.
// Centro: se gira entre frente y espalda (flechas o arrastrar). Derecha: sobre la clase (descripción, arma, puntos fuertes y débiles, habilidades y equipo inicial).
// Abajo: Volver, el nombre del personaje y Confirmar.
import { Tri } from '../kit/Tri';
import { useEffect, useRef, useState } from 'react';
import { actions, tutorialDoneOnDevice, useGame } from '../../state/store';
import { CLASSES } from '../../../core/data/classes';
import type { Appearance, ClassId, Sex } from '../../../core/types';
import { BEARDS, HAIR_COLORS, HAIR_STYLES, SEXES, CLASS_LOOK_DEFAULT, randomName } from '../../../core/data/appearance';
import { className } from '../../../core/gender';
import { heroBackUrl, heroUrl } from '../../../shared/art';
import { CLOAK_COLORS, CLOAK_NAMES, SKIN_COLORS, SKIN_NAMES } from '../../../shared/palette';
import { HeroBust, HeroSprite } from '../common';
import { starterEquipment } from '../../../shared/gearLook';
import { combatLoadout } from '../../../core/loadout';
import { getSkill } from '../../../core/data/skills';
import { getItem, RARITY_INFO } from '../../../core/data/items';
import { ItemIcon, ItemTooltip, TipBox } from '../inventory';
import { Panel, usePixelScale } from '../kit';
import { useLayout } from '../../../config/ui';
import { sfx } from '../../audio';
import { ActionIcon, skillLines } from '../combatActions';
import { createPortal } from 'react-dom';

import { emptyEquipment } from '../../../core/inventory';
/** Las miniaturas de cabeza, sin yelmo ni equipo. */
const NO_GEAR = emptyEquipment();

const ORDER: ClassId[] = ['warrior', 'mage', 'rogue', 'cleric'];

export function CrearPersonaje() {
  const [name, setName] = useState('');
  const [cls, setCls] = useState<ClassId>('warrior');
  const [tab, setTab] = useState<'clase' | 'aspecto'>('clase');
  const [ap, setAp] = useState<Required<Appearance>>({ cloak: 0, skin: 0, sex: 'm', ...CLASS_LOOK_DEFAULT.warrior });
  const [view, setView] = useState<'front' | 'back'>('front');
  const [turning, setTurning] = useState(false);
  const layout = useLayout();
  const phone = layout === 'phone';
  const minScale = usePixelScale('heroSm');
  const stage = useRef<HTMLDivElement>(null);
  const heroScale = useFitScale(stage, minScale);
  const def = CLASSES[cls];
  const cname = (id: ClassId) => className(id, ap.sex);
  // Giro: el sprite se estrecha, cambia de vista y vuelve a abrirse (solo escala en X, sin suavizado)
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  const turn = (to?: 'front' | 'back') => {
    setTurning(true);
    later(() => { setView((v) => to ?? (v === 'front' ? 'back' : 'front')); setTurning(false); }, 110);
  };
  const showBack = useRef<number | null>(null);
  const set = <K extends keyof Appearance>(k: K, v: Required<Appearance>[K]) => {
    setAp((a) => ({ ...a, [k]: v }));
    sfx('click');
    if (k === 'cloak' && view === 'front') { // enseña la capa un momento y vuelve
      turn('back');
      if (showBack.current) clearTimeout(showBack.current);
      showBack.current = window.setTimeout(() => turn('front'), 1300);
      timers.current.push(showBack.current);
    }
  };
  const pickClass = (id: ClassId) => {
    setCls(id); sfx('click');
    setAp((a) => (a.hair === CLASS_LOOK_DEFAULT[cls].hair ? { ...a, hair: CLASS_LOOK_DEFAULT[id].hair } : a)); // si no tocó el pelo, el de la clase
  };
  const rnd = (n: number) => Math.floor(Math.random() * n);
  const random = () => { sfx('click'); setAp({ cloak: rnd(CLOAK_COLORS.length), skin: rnd(SKIN_COLORS.length), sex: SEXES[rnd(SEXES.length)].id, hair: rnd(HAIR_COLORS.length), style: rnd(HAIR_STYLES.length), beard: rnd(BEARDS.length) }); };
  const drag = useRef<number | null>(null);
  const valid = name.trim().length >= 2;
  // Si en este navegador ya se completó el tutorial alguna vez, se puede saltar
  // Con el tutorial ya jugado por otro personaje de la partida, los nuevos empiezan directamente (pueden jugarlo si quieren)
  const accountDone = useGame((s) => s.accountTutorialDone);
  const hasRoster = useGame((s) => s.roster.length > 0);
  const canSkip = accountDone || tutorialDoneOnDevice();
  const [skip, setSkip] = useState(accountDone);
  const create = () => { if (!valid) return; sfx('equip'); void actions.createCharacter(name, cls, ap, canSkip && skip); };
  const side = phone ? 236 : layout === 'tablet' ? 268 : 340;

  const btnFs = phone ? 13 : 16;
  return (
    <div className="h-full flex flex-col" data-testid="create-screen"
      style={{ background: 'radial-gradient(ellipse at 50% 55%, #2a1b3a 0%, #120d19 45%, #07060a 80%)', padding: 'max(var(--pad), env(safe-area-inset-top)) max(var(--pad), env(safe-area-inset-right)) max(var(--pad), env(safe-area-inset-bottom)) max(var(--pad), env(safe-area-inset-left))', gap: 'var(--gap)' }}>
      <div className="flex-1 min-h-0 grid" style={{ gridTemplateColumns: `${side}px minmax(0,1fr) ${side}px`, gap: 'var(--gap)' }}>
        {/* Izquierda: lista de clases o, con «Personalizar aspecto», las opciones de aspecto */}
        <Panel title={tab === 'clase' ? 'Elige tu clase' : 'Aspecto'} className="min-h-0" bodyClassName="overflow-y-auto scroll-thin">
          {tab === 'clase' ? (
          <div className={phone ? 'grid grid-cols-2 gap-1.5' : 'flex flex-col gap-2'} data-testid="class-list">
            {ORDER.map((id) => {
              const c = CLASSES[id];
              const on = id === cls;
              return (
                <button key={id} data-testid={`class-${id}`} disabled={!c.playable} onClick={() => pickClass(id)}
                  aria-pressed={on} aria-label={c.playable ? cname(id) : `${cname(id)} (próximamente)`}
                  className={`panel flex items-center gap-3 text-left px-2 ${phone && c.playable ? 'col-span-2' : ''} ${on ? 'border-gold' : ''} ${c.playable ? 'hover:brightness-125' : 'cursor-not-allowed opacity-60'}`}
                  style={{ minHeight: phone ? 46 : 64, ...(on ? { boxShadow: '0 0 0 1px #07060a, 0 0 16px #e8b33a55', background: '#2a2010' } : {}) }}>
                  {/* 23/12: en móvil, las clases que aún no se juegan van de dos en dos y sin busto: así se ve «Personalizar aspecto» */}
                  <span hidden={phone && !c.playable} className={`shrink-0 border border-[#3a3340] bg-[#0d0c11] ${phone && !c.playable ? '' : 'flex'} ${c.playable ? '' : 'brightness-[.35] grayscale'}`} data-testid={`class-bust-${id}`}>
                    <HeroBust size={phone ? 38 : 52} scale={phone ? 3 : 4} hero={{ classId: id, appearance: ap }} />
                  </span>
                  <span className="min-w-0">
                    <span className={`block font-display leading-tight ${on ? 'text-gold' : 'text-stone-200'}`} style={{ fontSize: phone ? 14 : 18 }} data-testid={on ? 'create-class-name' : undefined}>{cname(id)}</span>
                    <span className="block text-stone-400 leading-tight" style={{ fontSize: phone ? 11 : 13 }}>{c.playable ? CLASS_SUB[id] : 'Próximamente'}</span>
                  </span>
                </button>
              );
            })}
            <button className={`btn w-full ${phone ? 'col-span-2' : 'mt-1'}`} style={{ minHeight: 44, fontSize: btnFs, letterSpacing: '.12em' }}
              onClick={() => { setTab('aspecto'); sfx('click'); }} data-testid="seg-aspecto">PERSONALIZAR ASPECTO</button>
          </div>
          ) : (
            <div data-testid="look-panel">
              <Heads label="Sexo" names={SEXES.map((x) => x.name)} value={SEXES.findIndex((x) => x.id === ap.sex)} testId="look-sex"
                onChange={(i) => set('sex', SEXES[i].id as Sex)} make={(i) => heroUrl(cls, { ...ap, sex: SEXES[i].id, beard: 0 }, 3, 0, 'idle', NO_GEAR)}
                extra={<button className="btn flex-1 flex items-center justify-center gap-2 px-2" style={{ minHeight: 'var(--touch)', minWidth: 'var(--touch)' }} onClick={random} data-testid="look-random" title="Aspecto al azar">
                  <DiceIcon /> Aleatorio
                </button>} />
              <Swatches label="Capa" names={CLOAK_NAMES} colors={CLOAK_COLORS} value={ap.cloak} onChange={(i) => set('cloak', i)} testId="cloak" />
              <Swatches label="Piel" names={SKIN_NAMES} colors={SKIN_COLORS} value={ap.skin} onChange={(i) => set('skin', i)} testId="skin" />
              <Swatches label="Pelo" names={HAIR_COLORS.map((h) => h.name)} colors={HAIR_COLORS.map((h) => h.color!)} value={ap.hair} onChange={(i) => set('hair', i)} testId="hair" />
              <Heads label="Peinado" names={HAIR_STYLES.map((h) => h.name)} value={ap.style} onChange={(i) => set('style', i)} testId="look-style"
                make={(i) => heroUrl(cls, { ...ap, style: i, beard: 0 }, 3, 0, 'idle', NO_GEAR)} />
              <Heads label="Barba" names={BEARDS.map((h) => h.name)} value={ap.beard} onChange={(i) => set('beard', i)} testId="look-beard"
                make={(i) => heroUrl(cls, { ...ap, beard: i }, 3, 0, 'idle', NO_GEAR)} />
              <button className="btn w-full mt-3" style={{ minHeight: 44 }} onClick={() => { setTab('clase'); sfx('click'); }} data-testid="look-done">Listo</button>
            </div>
          )}
        </Panel>

        {/* Centro: el personaje, lo más grande posible */}
        <div className="min-h-0 flex flex-col items-center text-center overflow-hidden">
          <div ref={stage} className="flex-1 min-h-0 w-full flex items-center justify-center relative select-none" data-testid="create-stage" data-view={view}
            style={{ touchAction: 'pan-y' }}
            onPointerDown={(e) => { drag.current = e.clientX; }}
            onPointerUp={(e) => { if (drag.current !== null && Math.abs(e.clientX - drag.current) > 30) turn(); drag.current = null; }}
            onPointerCancel={() => { drag.current = null; }}>
            <div className="flex items-center" style={{ gap: phone ? 8 : 32 }}>
              <TurnArrow dir="left" onClick={() => turn()} />
              <div className="relative flex justify-center" style={{ marginBottom: 4.5 * heroScale }}>
                <div className="pedestal" style={{ width: 22 * heroScale, height: 3 * heroScale, bottom: -1.5 * heroScale }} />
                <div className="relative" style={{ transform: `scaleX(${turning ? 0.08 : 1})`, transition: 'transform 110ms steps(3)' }}>
                  {view === 'front'
                    ? <HeroSprite classId={cls} appearance={ap} scale={heroScale} />
                    : <img src={heroBackUrl(cls, ap, heroScale)} className="pixelated" alt="" draggable={false} data-testid="hero-sprite-back" />}
                </div>
              </div>
              <TurnArrow dir="right" onClick={() => turn()} />
            </div>
          </div>
        </div>

        {/* Derecha: perfil de la clase */}
        <Panel title="Perfil de clase" className="min-h-0" bodyClassName="overflow-y-auto scroll-thin font-body min12" testId="class-about">
          <p className="text-parchment leading-snug" style={{ fontSize: phone ? 13 : 16 }} title={def.description}>{CLASS_ROLE[cls]}</p>
          <ClassBars classId={cls} small={phone} />
          <div className={`border-t border-[#3a3340] ${phone ? 'mt-1.5 pt-1.5' : 'mt-3 pt-3'}`}>
            <div className="text-[12px] tracking-[0.2em] uppercase text-stone-400 mb-1">Habilidades</div>
            <StartingSkills classId={cls} size={phone ? 32 : 44} />
          </div>
          <div className={phone ? 'mt-1.5' : 'mt-3'}>
            <div className="text-[12px] tracking-[0.2em] uppercase text-stone-400 mb-1">Equipo inicial</div>
            <div className="flex flex-wrap gap-1">
              {def.starterKit.map((k) => {
                const it = getItem(k.itemId);
                return (
                  <Tip key={k.itemId} label={it.name} testId={`kit-${k.itemId}`} className="slot" style={{ borderColor: RARITY_INFO[it.rarity].color + 'aa' }}
                    tip={<ItemTooltip stack={{ uid: `kit-${k.itemId}`, itemId: k.itemId, qty: k.qty }} />}>
                    <ItemIcon itemId={k.itemId} size={phone ? 28 : 36} />{k.qty > 1 && <span className="qty">{k.qty}</span>}
                  </Tip>
                );
              })}
            </div>
          </div>
        </Panel>
      </div>

      {/* Volver · Saltar el tutorial · Comenzar aventura */}
      <div className="grid items-center" style={{ gridTemplateColumns: `${side}px minmax(0,1fr) ${side}px`, gap: 'var(--gap)' }}>
        <button className="btn cta self-stretch" style={{ fontSize: btnFs, letterSpacing: '.1em' }} onClick={() => (hasRoster ? void actions.openSelect() : actions.goto('title'))} data-testid="btn-create-back"><Tri dir="left" />VOLVER</button>
        <div className="flex items-center justify-self-center w-full gap-1" style={{ maxWidth: phone ? 360 : 560 }}>
          <input data-testid="name-input" value={name} maxLength={18} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && create()}
            placeholder="Nombre del personaje" aria-label="Nombre del personaje"
            className="flex-1 min-w-0 text-center bg-[#0d0c11] border-2 border-[#6b4a12] px-3 font-display text-parchment tracking-[0.08em] focus:outline-none focus:border-gold"
            style={{ height: 'var(--cta-h)', fontSize: phone ? 15 : 20 }} />
          <button type="button" className="btn flex items-center justify-center shrink-0" title="Nombre al azar" aria-label="Nombre al azar" data-testid="name-random"
            style={{ width: 'var(--cta-h)', height: 'var(--cta-h)' }} onClick={(e) => { e.preventDefault(); sfx('click'); setName(randomName(ap.sex)); }}><QuillIcon /></button>
          {canSkip && (
            <label className="flex items-center gap-2 text-sm text-stone-300 cursor-pointer shrink-0 pl-2" style={{ minHeight: 44 }} title="Saltar el tutorial">
              <input type="checkbox" checked={skip} onChange={(e) => setSkip(e.target.checked)} className="accent-[#e8b33a] w-5 h-5" data-testid="skip-tutorial" />
              {phone ? 'Sin tutorial' : 'Saltar el tutorial'}
            </label>
          )}
        </div>
        <button className="btn btn-gold cta self-stretch" style={{ fontSize: btnFs, letterSpacing: '.1em' }} disabled={!valid} onClick={create} data-testid="btn-create"
          title={valid ? undefined : 'Escribe un nombre (mín. 2 letras)'}>EMPEZAR</button>
      </div>
    </div>
  );
}

const CLASS_SUB: Record<ClassId, string> = { warrior: 'Fuerza y resistencia', mage: 'Magia y control', rogue: 'Sigilo y críticos', cleric: 'Fe y curación' };
const CLASS_ROLE: Record<ClassId, string> = { warrior: 'Combatiente de primera línea.', mage: 'Daño mágico a distancia.', rogue: 'Golpes rápidos y venenos.', cleric: 'Sostén y luz sagrada.' };
const BARS: { k: 'maxHp' | 'def' | 'atk' | 'spd' | 'mag'; name: string; color: string }[] = [
  { k: 'maxHp', name: 'Vida', color: '#c0563b' }, { k: 'def', name: 'Defensa', color: '#8fa8c8' }, { k: 'atk', name: 'Daño', color: '#e8b33a' },
  { k: 'spd', name: 'Velocidad', color: '#8fd14a' }, { k: 'mag', name: 'Magia', color: '#b07aff' },
];
/** Barras comparativas: cada atributo base frente al mayor de todas las clases. */
function ClassBars({ classId, small }: { classId: ClassId; small: boolean }) {
  const base = CLASSES[classId].base;
  return (
    <div className={small ? 'mt-1.5 flex flex-col gap-1' : 'mt-2 flex flex-col gap-1.5'} data-testid="class-bars">
      {BARS.map((b) => {
        const max = Math.max(...ORDER.map((id) => CLASSES[id].base[b.k]));
        const pct = Math.max(6, Math.round((base[b.k] / max) * 100));
        return (
          <div key={b.k} className={small ? 'grid items-center' : ''} style={small ? { gridTemplateColumns: '68px 1fr' } : undefined}>
            <div className="text-stone-300" style={{ fontSize: small ? 12 : 13, lineHeight: small ? '16px' : undefined }}>{b.name}</div>
            <div className="h-2 bg-[#1b1820] border border-[#2e2a35]"><i className="block h-full" style={{ width: `${pct}%`, background: b.color }} /></div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * El personaje llena el hueco central: la mayor escala ENTERA que cabe (el sprite mide 20×26 y el arma sobresale),
 * dejando sitio para el círculo de los pies. Se recalcula al cambiar el tamaño de la ventana.
 */
function useFitScale(ref: React.RefObject<HTMLDivElement | null>, min: number): number {
  const [s, setS] = useState(min);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const upd = () => {
      const { width, height } = el.getBoundingClientRect();
      setS(Math.max(min, Math.floor(Math.min((height * 0.9) / 29, (width - 140) / 24))));
    };
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, min]);
  return s;
}

function Swatches({ label, names, colors, value, onChange, testId }: { label: string; names: string[]; colors: string[]; value: number; onChange: (i: number) => void; testId: string }) {
  return (
    <div className="mt-2">
      <div className="text-[12px] tracking-[0.2em] uppercase text-stone-400 mb-1">{label}: <span className="text-stone-200 normal-case tracking-normal">{names[value]}</span></div>
      <div className="flex flex-wrap gap-1.5">
        {colors.map((c, i) => (
          <button key={c} aria-label={`${label}: ${names[i]}`} aria-pressed={value === i} onClick={() => onChange(i)} data-testid={`${testId}-${i}`}
            className={`border-2 ${value === i ? 'border-gold' : 'border-stone-700'}`} style={{ background: c, width: 'var(--touch)', height: 'var(--touch)' }} />
        ))}
      </div>
    </div>
  );
}

/** Habilidades con las que empieza (icono y nombre en el título): la de clase y las del arma y la secundaria iniciales. */
function StartingSkills({ classId, size }: { classId: ClassId; size: number }) {
  const kit = combatLoadout(classId, starterEquipment(classId));
  const ids = kit.groups.flatMap((g) => g.skills);
  return (
    <div className="flex flex-wrap gap-1" data-testid="starting-skills">
      {ids.map((id) => { const sk = getSkill(id); return (
        <Tip key={id} label={sk.name} testId={`start-skill-${id}`} className="slot flex items-center justify-center" style={{ width: size, height: size }}
          tip={<SkillTip id={id} classId={classId} />}>
          <ActionIcon fx={sk.fx ?? 'slash'} size={Math.round(size * 0.65)} />
        </Tip>); })}
    </div>
  );
}

/** Miniaturas de la cabeza: el mismo sprite del juego, recortado a la cabeza. */
function Heads({ label, names, value, onChange, make, testId, extra }: { label: string; names: string[]; value: number; onChange: (i: number) => void; make: (i: number) => string; testId: string; extra?: React.ReactNode }) {
  return (
    <div className="mt-2">
      <div className="text-[12px] tracking-[0.2em] uppercase text-stone-400 mb-1">{label}: <span className="text-stone-200 normal-case tracking-normal">{names[value]}</span></div>
      <div className="flex flex-wrap gap-1.5">
        {names.map((n, i) => (
          <button key={n} aria-label={`${label}: ${n}`} aria-pressed={value === i} onClick={() => onChange(i)} data-testid={`${testId}-${i}`}
            className={`border-2 bg-[#0d0c11] overflow-hidden relative ${value === i ? 'border-gold' : 'border-stone-700'}`} style={{ width: 'var(--touch)', height: 'var(--touch)' }}>
            <img src={make(i)} className="pixelated absolute" style={{ left: '50%', top: -6, transform: 'translateX(-50%)', maxWidth: 'none' }} alt="" draggable={false} />
          </button>
        ))}
        {extra}
      </div>
    </div>
  );
}

function TurnArrow({ dir, onClick }: { dir: 'left' | 'right'; onClick: () => void }) {
  return (
    <button className="btn flex items-center justify-center shrink-0" aria-label={dir === 'left' ? 'Girar a la izquierda' : 'Girar a la derecha'} title="Girar"
      style={{ width: 44, height: 44, fontSize: 16, padding: 0 }} onClick={onClick} data-testid={`turn-${dir}`}><Tri dir={dir} solo /></button>
  );
}

// Iconos provisionales en pixel art de 12 × 12 a ×2 (los definitivos: docs/ASSETS.md)
function DiceIcon() {
  return (
    <svg width={24} height={24} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden>
      <rect x="1" y="1" width="10" height="10" fill="#d9d3c1" /><rect x="1" y="10" width="10" height="1" fill="#a49c86" /><rect x="10" y="1" width="1" height="10" fill="#a49c86" />
      <rect x="3" y="3" width="2" height="2" fill="#4a0e18" /><rect x="7" y="7" width="2" height="2" fill="#4a0e18" /><rect x="5" y="5" width="2" height="2" fill="#4a0e18" />
    </svg>
  );
}
function QuillIcon() {
  return (
    <svg width={24} height={24} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden>
      <rect x="8" y="1" width="2" height="1" fill="#d9d3c1" /><rect x="7" y="2" width="2" height="2" fill="#d9d3c1" /><rect x="6" y="4" width="2" height="2" fill="#a49c86" />
      <rect x="5" y="6" width="1" height="2" fill="#a49c86" /><rect x="4" y="8" width="1" height="2" fill="#e8b33a" /><rect x="3" y="10" width="1" height="1" fill="#e8b33a" /><rect x="1" y="11" width="5" height="1" fill="#6b4a12" />
    </svg>
  );
}

/** Ficha de una habilidad inicial: nombre, coste, descripción y efectos (como en combate). */
function SkillTip({ id, classId }: { id: string; classId: ClassId }) {
  const sk = getSkill(id); const c = CLASSES[classId];
  const lines = skillLines(sk, c.resourceName, c.base.maxMp);
  return (
    <div className="panel p-3 w-64 text-sm" style={{ borderColor: '#e8b33a' }} data-testid="skill-tip">
      <div className="font-semibold text-base leading-tight text-gold">{sk.name}</div>
      {sk.cost ? <div className="text-stone-300 text-xs">Coste: {sk.cost} de {c.resourceName.toLowerCase()}</div> : <div className="text-stone-300 text-xs">Sin coste</div>}
      <div className="text-parchment mt-1.5 leading-snug">{sk.description}</div>
      {lines.length > 0 && <ul className="mt-1.5 text-stone-300 text-xs space-y-0.5">{lines.map((l) => <li key={l}>· {l}</li>)}</ul>}
    </div>
  );
}

/** Icono con ficha: con ratón sale al pasar por encima; al tocar (o clic) se abre y se cierra tocando fuera o el mismo icono. */
let closeOpenTip: (() => void) | null = null;
function Tip({ tip, label, testId, className, style, children }: { tip: React.ReactNode; label: string; testId: string; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  const [at, setAt] = useState<DOMRect | null>(null);
  const [pinned, setPinned] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const close = () => { setAt(null); setPinned(false); };
  useEffect(() => {
    if (!pinned) return;
    const off = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [pinned]);
  return (
    <button ref={ref} type="button" className={className} style={style} aria-label={label} data-testid={testId}
      onMouseEnter={(e) => { if (!pinned) setAt(e.currentTarget.getBoundingClientRect()); }}
      onMouseLeave={() => { if (!pinned) setAt(null); }}
      onClick={(e) => {
        if (pinned) { close(); return; }
        if (closeOpenTip) closeOpenTip();
        closeOpenTip = close; setPinned(true); setAt(e.currentTarget.getBoundingClientRect()); sfx('click');
      }}>
      {children}
      {at && createPortal(<TipBox at={at}>{tip}</TipBox>, document.body)}
    </button>
  );
}
