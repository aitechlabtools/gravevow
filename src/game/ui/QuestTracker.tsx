import { MODULES } from '../../core/data/refuge';
import { VEINS, type VeinId } from '../../core/mining';
import { PLANTS, type PlantId } from '../../core/gathering';
// Misiones fijadas durante la partida (13/12, g295): arriba a la derecha, bajo los botones de menú, en todos los dispositivos.
// Cada una: chincheta + dibujo del objetivo + «Acción: objetivo» y el progreso (el progreso nunca se corta).
// Al tocarla, panel con el título, la descripción, la recompensa y una pista de dónde está el objetivo.
// Solo muestra: la lógica de las misiones está en core/quests.ts.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useGame } from '../state/store';
import { ENEMIES } from '../../core/data/enemies';
import { getItem } from '../../core/data/items';
import { CHEST_TYPES } from '../../core/data/chests';
import { SUBZONES, SUBZONE_ORDER } from '../../core/data/subzones';
import { ZONES } from '../../core/data/zones';
import { VENDORS } from '../../core/data/vendors';
import type { QuestDef } from '../../core/data/quests';
import { pinnedQuests, questDef, questProgress } from '../../core/quests';
import type { Profile, QuestProgress } from '../../core/types';
import { objective, Rewards } from './QuestNotes';

type Variant = 'desktop' | 'tablet' | 'phone';

/** Progreso en vivo: las bajas de esta bajada ya cuentan (se apuntan al salir). */
export type Live = { kills?: Record<string, number>; chestsOpened?: Record<string, number>; veinsMined?: number; tally?: Record<string, number> };
export function liveProgress(p: QuestProgress, profile: Profile, e?: Live): number {
  const q = questDef(p.id);
  const extra = (q.type === 'kill' || q.type === 'kill_boss') ? e?.kills?.[q.target!] ?? 0
    : q.type === 'open_chest' ? e?.chestsOpened?.[q.target!] ?? 0 : q.type === 'mine' ? (q.target ? e?.tally?.[`vein:${q.target}`] ?? 0 : e?.veinsMined ?? 0)
    : q.type === 'gather' ? e?.tally?.[`plant:${q.target ?? '*'}`] ?? 0 : q.type === 'skin' ? e?.tally?.[`skin:${q.target ?? '*'}`] ?? 0 : 0;
  return Math.min(q.count, questProgress(p, profile) + extra);
}

/** Lo que hay que hacer, en corto: verbo y objetivo. */
export function questAction(q: QuestDef): [string, string] {
  switch (q.type) {
    case 'kill': return ['Matar', ENEMIES[q.target!]?.name ?? q.target!];
    case 'kill_boss': return ['Derrotar', ENEMIES[q.target!]?.name ?? q.target!];
    case 'deliver': return ['Conseguir', getItem(q.target!).name];
    case 'open_chest': return ['Abrir', CHEST_TYPES[q.target!]?.name ?? 'Cofre'];
    case 'mine': return ['Picar', q.target ? VEINS[q.target as VeinId]?.name ?? 'Vetas' : 'Vetas de mineral'];
    case 'gather': return ['Recoger', q.target ? PLANTS[q.target as PlantId]?.name ?? 'Plantas' : 'Plantas'];
    case 'skin': return ['Desollar', q.target ? ENEMIES[q.target]?.name ?? q.target : 'Criaturas'];
    case 'craft': return ['Fabricar', q.target?.endsWith('+fine') ? 'con acabado fino' : 'En el Bastión'];
    case 'recover': return ['Recuperar', getItem(q.target!).name];
    case 'build': return ['Reconstruir', (MODULES as Record<string, { name: string }>)[q.target!]?.name ?? q.target!];
    case 'explore': return ['Salir', q.description.replace(/^Sal con vida desde /, 'desde ').replace(/\.$/, '')];
    case 'challenge': return ['Reto', q.target === 'no_potion' ? 'sin pociones' : q.target === 'heavy' ? 'con armadura pesada' : 'con arma forjada'];
    case 'extract': return ['Salir', 'con vida'];
    case 'extract_value': return ['Salir', `con botín de ${q.count} monedas`];
    case 'extract_zone': return ['Salir', `desde ${ZONES[q.target as keyof typeof ZONES]?.name ?? q.target}`];
  }
}

/** Cumplida: qué falta para cobrarla. */
function nextStep(q: QuestDef): string {
  const v = VENDORS[q.vendor].name;
  if (q.type === 'deliver') return `Sal y entrégalo a ${v}`;
  if (q.type.startsWith('extract')) return `Cóbrala con ${v}`;
  return `Sal y cóbrala con ${v}`;
}

/** Pista de dónde está el objetivo (solo si se sabe). */
function hint(q: QuestDef): string | null {
  if (q.type === 'kill' || q.type === 'kill_boss') {
    const where = SUBZONE_ORDER.map((id) => SUBZONES[id]).filter((z) => z.enemies.some((e) => e.id === q.target) || z.elite === q.target || z.boss === q.target).map((z) => z.name);
    return where.length ? `Está en: ${where.join(', ')}.` : null;
  }
  if (q.type === 'open_chest') { const c = CHEST_TYPES[q.target!]; return c?.key ? `Se abren con ${getItem(c.key).name}.` : null; }
  if (q.type === 'mine') return 'Necesitas un pico.';
  if (q.type === 'deliver') return 'Sale en el botín; vale el que guardes en el alijo.';
  return null;
}

/** Más relevante: la más cercana a completarse; si empatan, la última que fijaste. */
export function byRelevance(pins: QuestProgress[], profile: Profile, kills?: Live): QuestProgress[] {
  const r = (p: QuestProgress) => liveProgress(p, profile, kills) / questDef(p.id).count;
  return pins.map((p, i) => ({ p, i })).sort((a, b) => r(b.p) - r(a.p) || b.i - a.i).map((x) => x.p);
}

const MAX_SHOWN: Record<Variant, number> = { desktop: 4, tablet: 3, phone: 1 };
const WIDTH: Record<Variant, number> = { desktop: 300, tablet: 280, phone: 232 };

export function QuestTracker({ variant }: { variant: Variant }) {
  const profile = useGame((s) => s.profile);
  const kills = useGame((s) => s.expedition) as Live | undefined;
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    if (!open && !more) return;
    const close = (e: PointerEvent) => { if (!(e.target as Element | null)?.closest?.('[data-quest-tracker]')) { setOpen(null); setMore(false); } };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [open, more]);
  if (!profile) return null;
  const pins = byRelevance(pinnedQuests(profile), profile, kills);
  if (!pins.length) return null;
  const max = MAX_SHOWN[variant];
  const shown = more || pins.length <= max ? pins : pins.slice(0, max);
  const hidden = pins.length - shown.length;
  return (
    <div className="qt flex flex-col items-end gap-1.5" style={{ width: WIDTH[variant] }} data-quest-tracker data-testid="hud-pinned">
      {shown.map((p) => <QuestLine key={p.id} p={p} profile={profile} kills={kills} open={open === p.id} setOpen={(v) => setOpen(v ? p.id : null)} hover={variant === 'desktop'} />)}
      {(hidden > 0 || more) && pins.length > max && (
        <button className="panel qt-more font-display" onClick={() => { setMore(!more); setOpen(null); }} aria-expanded={more} data-testid="hud-pinned-more">
          {more ? 'Ver menos' : `+${hidden}`}
        </button>
      )}
    </div>
  );
}

function QuestLine({ p, profile, kills, open, setOpen, hover }: { p: QuestProgress; profile: Profile; kills?: Live; open: boolean; setOpen: (v: boolean) => void; hover: boolean }) {
  const q = questDef(p.id);
  const n = liveProgress(p, profile, kills);
  const done = n >= q.count;
  const [verb, what] = questAction(q);
  // Destello al avanzar; «✓ Misión completada» unos segundos al cumplirla
  const prev = useRef(n);
  const [flash, setFlash] = useState(0);
  const [justDone, setJustDone] = useState(false);
  useEffect(() => {
    if (n > prev.current) {
      setFlash((f) => f + 1);
      if (n >= q.count) { setJustDone(true); const t = setTimeout(() => setJustDone(false), 3500); prev.current = n; return () => clearTimeout(t); }
    }
    prev.current = n;
  }, [n, q.count]);
  const o = objective(q);
  const sc = Math.max(1, Math.floor(28 / Math.max(o.w, o.h)));
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = panel.current; if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.left < 8) el.style.right = `${r.left - 8}px`;
    if (r.bottom > innerHeight - 8) el.style.maxHeight = `${innerHeight - 8 - r.top}px`;
  }, [open]);
  return (
    <div className="relative w-full" onMouseEnter={hover ? () => setOpen(true) : undefined} onMouseLeave={hover ? () => setOpen(false) : undefined}>
      <button key={flash} className={`panel qt-line ${done ? 'is-done' : ''} ${flash ? 'qt-flash' : ''}`} onClick={() => setOpen(!open)}
        aria-label={`${q.name}: ${verb} ${what}, ${n} de ${q.count}`} data-testid={`hud-quest-${q.id}`}>
        <span className="qt-star text-gold" title="Fijada" aria-hidden>★</span>
        <span className="qt-obj"><img src={o.src(sc)} className="pixelated" alt="" draggable={false} /></span>
        {justDone
          ? <span className="qt-text text-heal" data-testid="hud-quest-done">✓ Misión completada</span>
          : done
            ? <span className="qt-text text-heal">{nextStep(q)}</span>
            : <span className="qt-text"><span className="text-stone-400">{verb}:</span> <span className="text-stone-100">{what}</span></span>}
        {!justDone && <span className={`qt-count ${done ? 'text-heal' : 'text-gold'}`}>{n}/{q.count}</span>}
      </button>
      {open && (
        <div ref={panel} className="panel p-3 text-sm absolute z-30 qt-panel" style={{ top: 'calc(100% + 6px)', right: 0, width: 260 }} data-testid="hud-quest-panel">
          <div className="font-display text-gold mb-1">{q.name}</div>
          <div className="text-stone-200 mb-2">{q.description}</div>
          {hint(q) && <div className="text-stone-400 mb-2">{hint(q)}</div>}
          <Rewards q={q} />
          <div className="text-stone-400 mt-1">Encargo de {VENDORS[q.vendor].name}</div>
        </div>
      )}
    </div>
  );
}
