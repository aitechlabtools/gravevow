// Panel Aventurero del Alijo (14/11): nivel con su barra de experiencia y los atributos. Cada atributo enseña su desglose
// al pasar el ratón (o al tocarlo): «Vida 139 · base 135 · equipo +4», una fuente por línea, verde lo que suma y rojo lo que
// resta, y solo las fuentes distintas de cero. Para añadir runas, habilidades, heridas o comida, se suman en `statSources`.
import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../state/store';
import { CLASSES, STAT_LABELS } from '../../core/data/classes';
import { computeStats, baseStats, xpForNextLevel } from '../../core/stats';
import { STAT_KEYS, type Profile, type Stats } from '../../core/types';
import { getItem } from '../../core/data/items';
import { getSkill } from '../../core/data/skills';
import { STATUSES } from '../../core/statuses';
import { useIsTouch } from '../../shared/device';

export interface StatSource { label: string; v: number }

/** Fuentes de cada atributo además de la base: el arma que llevas y el resto del equipo (05/12). */
export function statSources(p: Profile): Record<keyof Stats, StatSource[]> {
  const ch = p.character;
  const base = baseStats(ch.classId, ch.level);
  const total = computeStats(ch.classId, ch.level, p.equipment);
  const noWeapon = computeStats(ch.classId, ch.level, { ...p.equipment, mainHand: null });
  const wName = p.equipment.mainHand ? getItem(p.equipment.mainHand.itemId).name : 'Arma';
  const out = {} as Record<keyof Stats, StatSource[]>;
  for (const k of STAT_KEYS) { const w = total[k] - noWeapon[k]; out[k] = [{ label: wName, v: w }, { label: 'Resto del equipo', v: total[k] - base[k] - w }].filter((s) => s.v !== 0); }
  return out;
}

/** 05/12: atributos que sube o baja de número una habilidad de clase mientras dura (hoy, el daño: Ataque y Poder mágico). */
export function classBoostOf(p: Profile, id: string | null, inUse: boolean): SkillBoost | null {
  if (!id) return null;
  const s = getSkill(id); const st = computeStats(p.character.classId, p.character.level, p.equipment);
  const to: SkillBoost['to'] = {}; let turns = 0;
  for (const ap of s.applies ?? []) {
    if (!ap.self) continue; const sd = STATUSES[ap.status];
    if (sd.damageDealtMult) { to.atk = Math.round(st.atk * sd.damageDealtMult); to.mag = Math.round(st.mag * sd.damageDealtMult); turns = ap.turns; }
  }
  return Object.keys(to).length ? { name: s.name, turns, to, inUse } : null;
}

/** 05/12: lo que cambia una habilidad de clase en los atributos mientras dura (solo los que suben o bajan de número). */
export interface SkillBoost { name: string; turns: number; to: Partial<Record<keyof Stats, number>>; inUse: boolean }

export function LevelBar({ compact }: { compact?: boolean }) {
  const ch = useGame((s) => s.profile!.character);
  const need = xpForNextLevel(ch.level);
  return (
    <div className="font-body" data-testid="hero-level">
      <div className="flex items-baseline justify-between gap-2">
        <span className={`font-display text-parchment ${compact ? 'text-[15px]' : 'text-lg'}`}>Nivel {ch.level}</span>
        <span className="text-[12px] text-stone-400">{ch.xp} / {need} XP</span>
      </div>
      <div className="h-1.5 bg-stone-800 mt-1"><div className="h-full bg-arcane" style={{ width: `${Math.min(100, (ch.xp / need) * 100)}%` }} /></div>
    </div>
  );
}

/** preview: diferencia por atributo si te pusieras la pieza elegida (verde sube, rojo baja). */
export function HeroStats({ preview, boost: boost0 }: { preview?: Partial<Record<keyof Stats, number>>; boost?: SkillBoost | null } = {}) {
  const profile = useGame((s) => s.profile)!;
  // Sin indicar: la habilidad de clase en uso (así el Alijo enseña lo mismo que Habilidades)
  const boost = boost0 !== undefined ? boost0 : classBoostOf(profile, profile.classSkills.equipped ?? null, true);
  const touch = useIsTouch();
  const ch = profile.character;
  const cls = CLASSES[ch.classId];
  const stats = computeStats(ch.classId, ch.level, profile.equipment);
  const base = baseStats(ch.classId, ch.level);
  const src = statSources(profile);
  const [tip, setTip] = useState<{ k: keyof Stats; x: number; y: number } | null>(null);
  const label = (k: keyof Stats) => (k === 'maxMp' ? cls.resourceName : STAT_LABELS[k]);
  const show = (k: keyof Stats, el: HTMLElement) => { const r = el.getBoundingClientRect(); setTip({ k, x: r.right + 8, y: r.top + r.height / 2 }); };
  let pop: ReactNode = null;
  if (tip) {
    const k = tip.k;
    const left = Math.min(tip.x, window.innerWidth - 270);
    const below = left < tip.x; // no cabe a la derecha: se pone debajo de la fila
    pop = createPortal(
      <div className="fixed z-[70] panel panel-gold px-3 py-2 font-body text-[14px] pointer-events-none w-[250px]" role="tooltip" data-testid="stat-tip"
        style={below ? { left: left, top: tip.y + 18 } : { left, top: tip.y, transform: 'translateY(-50%)' }}>
        <div className="flex justify-between gap-3 font-display text-parchment"><span>{label(k)}</span><span>{stats[k]}</span></div>
        <div className="flex justify-between gap-3 text-stone-300"><span>Base</span><span>{base[k]}</span></div>
        {src[k].map((s) => <div key={s.label} className="flex justify-between gap-3"><span className="text-stone-300">{s.label}</span><span className={s.v > 0 ? 'text-heal' : 'text-blood'}>{s.v > 0 ? '+' : ''}{s.v}</span></div>)}
        {boost?.to[k] !== undefined && <div className="flex justify-between gap-3 mt-1 pt-1 border-t border-stone-700"><span style={{ color: '#f2c75a' }}>{boost.name} · {boost.turns} {boost.turns === 1 ? 'turno' : 'turnos'}{boost.inUse ? '' : ' (si la usas)'}</span><span className={boost.to[k]! >= stats[k] ? 'text-heal' : 'text-blood'}>→ {boost.to[k]}</span></div>}
      </div>, document.body);
  }
  return (
    <div className="alijo-stats" onMouseLeave={() => !touch && setTip(null)}>
      <div data-testid="stats">
        {STAT_KEYS.map((k) => {
          const bonus = stats[k] - base[k];
          const on = tip?.k === k;
          const d = preview?.[k] ?? 0;
          return (
            <button key={k} type="button" data-stat={k} data-preview={d || undefined} className={`w-full flex justify-between text-left ${on ? 'bg-[#2a2116]' : d > 0 ? 'hs-up' : d < 0 ? 'hs-down' : ''}`} style={{ minHeight: touch ? 44 : undefined }}
              onMouseEnter={(e) => !touch && show(k, e.currentTarget)} onClick={(e) => (on ? setTip(null) : show(k, e.currentTarget))}
              aria-label={`${label(k)} ${stats[k]}: base ${base[k]}${src[k].map((s) => `, ${s.label.toLowerCase()} ${s.v > 0 ? '+' : ''}${s.v}`).join('')}`}>
              <span className="text-stone-300">{label(k)}</span>
              <span>{stats[k]}{bonus !== 0 && <span className={bonus > 0 ? 'text-heal' : 'text-blood'}> ({bonus > 0 ? '+' : ''}{bonus})</span>}
                {d !== 0 && <span className={d > 0 ? 'text-heal' : 'text-blood'}> {d > 0 ? '▲ +' : '▼ '}{d}</span>}
                {boost?.to[k] !== undefined && boost.to[k] !== stats[k] && <span className={boost.to[k]! > stats[k] ? 'text-heal' : 'text-blood'} data-testid={`stat-boost-${k}`}> → {boost.to[k]}</span>}</span>
            </button>
          );
        })}
      </div>
      {pop}
      {touch && tip && <div className="fixed inset-0 z-[65]" onClick={() => setTip(null)} aria-hidden />}
    </div>
  );
}
