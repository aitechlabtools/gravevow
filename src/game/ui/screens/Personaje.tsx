// Habilidades (25/11, versión 3): todo a la vista. Izquierda «Atributos» (al tocar una habilidad se marca en verde o rojo lo
// que cambia mientras dura); centro el héroe con su círculo de rombos; derecha «Habilidades»: fichas pequeñas por mano, la fila
// de hitos de clase (Nv 1·20·40·60·80) y abajo el detalle de lo elegido con coste y recarga grandes y «Equipar» o «Elegir».
// En el móvil, el héroe y el panel de Habilidades; los atributos, con el botón «Atributos».
// Los atributos, el desglose y la trayectoria están en Intendencia → «Ver detalles» (HeroDetails.tsx).
// No cambia ninguna regla: los ataques salen de las armas y la habilidad de clase se elige en los hitos (core/classSkills.ts).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { actions, useGame } from '../../state/store';
import { CLASSES } from '../../../core/data/classes';
import { STATUSES } from '../../../core/statuses';
import { computeStats } from '../../../core/stats';
import { combatLoadout } from '../../../core/loadout';
import { getSkill } from '../../../core/data/skills';
import { getItem } from '../../../core/data/items';
import { isTwoHanded } from '../../../core/data/weapons';
import { pendingUnlocks, unlocksEarned } from '../../../core/classSkills';
import { CLASS_UNLOCK_LEVELS, skillCost } from '../../../config/progression';
import { PlayerSprite } from '../common';
import { ActionIcon } from '../combatActions';
import { Panel, usePixelScale } from '../kit';
import { HeroStats, classBoostOf } from '../HeroStats';
import { useLayout } from '../../../config/ui';
import { PixelIcon } from '../../../shared/community';
import { TAB_ICONS, SWORD_ICON } from '../kit/tabIcons';
import { className } from '../../../core/gender';

// Mismos colores que la barra de combate (combatActions.tsx → SOURCE)
const C = { basic: '#d9d3c1', class: '#e8b33a', weapon: '#a56bff', offhand: '#8fa8c8' } as const;
type Src = keyof typeof C;
interface Atk { id: string; name: string; desc: string; cost: number; cd: number; fx: string; src: Src }
const MILESTONES = [1, ...CLASS_UNLOCK_LEVELS];
const HELM_ICON = ['...XXXXXX...', '..XXXXXXXX..', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '.XX..XX..XX.', '.XX..XX..XX.', '.XX..XX..XX.', '.XXX.XX.XXX.', '.XXX.XX.XXX.', '.XXX....XXX.', '..XX....XX..', '............'];

export function useKit() {
  const profile = useGame((s) => s.profile)!;
  const ch = profile.character;
  const cls = CLASSES[ch.classId];
  const kit = combatLoadout(ch.classId, profile.equipment, profile.classSkills.equipped);
  const res = cls.resourceName.toLowerCase();
  const maxMp = computeStats(ch.classId, ch.level, profile.equipment).maxMp;
  const mk = (id: string, src: Src): Atk => { const s = getSkill(id); return { id, name: s.name, desc: s.description, cost: skillCost(s.cost, maxMp, cls.resource), cd: s.cooldown ?? 0, fx: s.fx ?? 'slash', src }; };
  const basic: Atk = { id: 'basic', name: kit.basicAttack.name, desc: 'Ataque básico del arma que llevas. No gasta nada.', cost: 0, cd: 0, fx: kit.basicAttack.fx ?? 'slash', src: 'basic' };
  const mainId = profile.equipment.mainHand?.itemId; const offId = profile.equipment.offHand?.itemId;
  const two = mainId ? isTwoHanded(getItem(mainId)) : false;
  const right = { label: kit.right.label, itemId: mainId, items: [basic, ...kit.right.skills.map((id) => mk(id, 'weapon'))] };
  const left = { label: two ? `${kit.right.label} (a dos manos)` : kit.left.label, itemId: two ? mainId : offId, two, items: kit.left.skills.map((id) => mk(id, 'offhand')) };
  const cs = mk(kit.classSkill, 'class');
  const mana = cls.resource === 'mana';
  return { profile, ch, cls, res, right, left, cs, maxMp, mana, basicAttack: kit.basicAttack };
}


function Diamond({ fx, color, size, strong }: { fx: string; color: string; size: number; strong?: boolean }) {
  return (
    <span className="grid place-items-center rotate-45 border-2 bg-[#0d0c11] shrink-0" style={{ width: size, height: size, borderColor: strong ? color : color + '99', boxShadow: strong ? `0 0 0 2px #0d0c11, 0 0 0 4px ${color}55` : undefined }}>
      <span className="-rotate-45"><ActionIcon fx={fx} color={color} size={Math.round(size * 0.5)} /></span>
    </span>
  );
}

function Lock({ size = 14 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden><path d="M2 0h3v1h1v2h1v4H0V3h1V1h1zM2 1v2h3V1z" fill="#8c8693" /><path d="M3 4h1v2H3z" fill="#07060a" /></svg>;
}

export function Personaje(_: { onStash?: () => void }) {
  const k = useKit();
  const layout = useLayout();
  const phone = layout === 'phone';
  const earned = 1 + unlocksEarned(k.ch.level);
  const pending = pendingUnlocks(k.profile) > 0;
  // Lo elegido: un ataque, una habilidad de clase o un hito («hito:40»). Si hay un hito por elegir, se abre ese.
  const [focus, setFocus] = useState<string | null>(pending ? `hito:${MILESTONES[k.profile.classSkills.unlocked.length]}` : k.right.items[1]?.id ?? k.right.items[0]?.id ?? null);
  const [stats, setStats] = useState(false);
  const csel = useState<string | null>(null);
  // Derecha: «Ataques» (los de las armas) o «Habilidades» (las de clase y sus hitos). Si hay un hito por elegir, abre Habilidades.
  const [tab, setTab] = useState<'atk' | 'class'>(pending ? 'class' : 'atk');
  const isClassFocus = (id: string | null) => !!id && (id.startsWith('hito:') || k.cls.classSkills.includes(id));
  const pickFocus = (id: string | null) => { setFocus(id); if (id) setTab(isClassFocus(id) ? 'class' : 'atk'); };
  const pickTab = (t: 'atk' | 'class') => { setTab(t); if (isClassFocus(focus) !== (t === 'class')) setFocus(t === 'class' ? k.profile.classSkills.equipped ?? null : k.right.items[1]?.id ?? k.right.items[0]?.id ?? null); };
  const pad = { padding: '0 max(var(--pad), env(safe-area-inset-right)) var(--pad) max(var(--pad), env(safe-area-inset-left))', gap: 'var(--gap)' } as const;
  const skillId = focus && !focus.startsWith('hito:') ? focus : null;
  const focusName = !skillId ? null : skillId === 'basic' ? k.right.items[0]?.name ?? null : getSkill(skillId).name;
  // 05/12: Atributos = de dónde sale cada número (base, arma, resto del equipo) + lo que aporta la habilidad de clase y el ataque elegido
  const eqClass = k.profile.classSkills.equipped ?? null;
  const viewClass = csel[0] ?? (focus && k.cls.classSkills.includes(focus) ? focus : null) ?? eqClass;
  void focusName;
  const statPanel = <HeroStats boost={classBoostOf(k.profile, viewClass, viewClass === eqClass)} />;
  const hero = (
    <section className="min-h-0 relative hb-hero" data-testid="character-hero">
      <SkillArc k={k} focus={skillId} onFocus={pickFocus} compact={phone} />
    </section>
  );
  const skills = <Panel className="min-h-0" bodyClassName="flex flex-col min-h-0" testId="character-skills"><SkillsBoard k={k} focus={focus} onFocus={pickFocus} earned={earned} tab={tab} onTab={pickTab} sel={csel} /></Panel>;
  if (phone) {
    // Móvil (25/11, v2): un selector vertical de iconos y dos bloques iguales, como el Alijo.
    // Rombo (por defecto): Ataques | Habilidad. Casco: el héroe en su arco | Atributos.
    const opts = [{ id: 'skills', label: 'Ataques y habilidad', icon: TAB_ICONS.character }, { id: 'hero', label: 'Personaje y atributos', icon: HELM_ICON }] as const;
    const mode = stats ? 'hero' : 'skills';
    return (
      <div className="h-full grid" style={{ ...pad, gridTemplateColumns: 'auto minmax(0,1fr) minmax(0,1fr)' }} data-testid="screen-character">
        <div className="al-vsw" role="tablist" aria-orientation="vertical" data-testid="character-seg">
          {opts.map((o) => (
            <button key={o.id} role="tab" aria-selected={mode === o.id} className={mode === o.id ? 'on' : ''} aria-label={o.label} title={o.label}
              onClick={() => setStats(o.id === 'hero')} data-testid={`character-mode-${o.id}`}>
              <PixelIcon rows={o.icon} size={22} color={mode === o.id ? '#1a1206' : 'currentColor'} />
            </button>
          ))}
        </div>
        {mode === 'skills' ? <>
          <Panel className="min-h-0" bodyClassName="flex flex-col min-h-0" testId="character-skills"><SkillsBoard k={k} focus={focus} onFocus={pickFocus} earned={earned} tab={tab} onTab={pickTab} part="tiles" sel={csel} /></Panel>
          <Panel className="min-h-0" bodyClassName="flex flex-col min-h-0" testId="character-class"><SkillsBoard k={k} focus={focus} onFocus={pickFocus} earned={earned} tab={tab} onTab={pickTab} part="detail" sel={csel} /></Panel>
        </> : <>
          <div className="panel ui-panel min-h-0 relative"><div className="absolute inset-0 [&>section]:h-full">{hero}</div></div>
          <Panel className="min-h-0" bodyClassName="overflow-y-auto scroll-thin flex flex-col al-stats-tight" testId="character-stats">{statPanel}</Panel>
        </>}
      </div>
    );
  }
  // 05/12: tableta en vertical — arriba Atributos | personaje; abajo las habilidades a todo el ancho
  if (layout === 'tablet' && window.innerHeight > window.innerWidth) {
    return (
      <div className="h-full grid" style={{ ...pad, gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gridTemplateRows: 'minmax(0,48fr) minmax(0,52fr)' }} data-testid="screen-character">
        <Panel title="Atributos" className="min-h-0" bodyClassName="overflow-y-auto scroll-thin flex flex-col" testId="character-stats">{statPanel}</Panel>
        {hero}
        <Panel className="min-h-0" bodyClassName="flex flex-col min-h-0" testId="character-skills"><SkillsBoard k={k} focus={focus} onFocus={pickFocus} earned={earned} tab={tab} onTab={pickTab} part="tiles" sel={csel} /></Panel>
        <Panel className="min-h-0" bodyClassName="flex flex-col min-h-0" testId="character-class"><SkillsBoard k={k} focus={focus} onFocus={pickFocus} earned={earned} tab={tab} onTab={pickTab} part="detail" sel={csel} /></Panel>
      </div>
    );
  }
  // 05/12: tableta en horizontal — Atributos | casillas | ficha (el arco no cabe sin apretar las casillas)
  if (layout === 'tablet') {
    return (
      <div className="h-full grid" style={{ ...pad, gridTemplateColumns: 'minmax(0,26fr) minmax(0,40fr) minmax(0,34fr)' }} data-testid="screen-character">
        <Panel title="Atributos" className="min-h-0" bodyClassName="overflow-y-auto scroll-thin flex flex-col" testId="character-stats">{statPanel}</Panel>
        <Panel className="min-h-0" bodyClassName="flex flex-col min-h-0" testId="character-skills"><SkillsBoard k={k} focus={focus} onFocus={pickFocus} earned={earned} tab={tab} onTab={pickTab} part="tiles" sel={csel} /></Panel>
        <Panel className="min-h-0" bodyClassName="flex flex-col min-h-0" testId="character-class"><SkillsBoard k={k} focus={focus} onFocus={pickFocus} earned={earned} tab={tab} onTab={pickTab} part="detail" sel={csel} /></Panel>
      </div>
    );
  }
  return (
    <div className="h-full grid" style={{ ...pad, gridTemplateColumns: window.innerHeight < 820 ? 'minmax(0,21fr) minmax(0,35fr) minmax(0,44fr)' : 'minmax(0,22fr) minmax(0,44fr) minmax(0,34fr)' }} data-testid="screen-character">
      <Panel title="Atributos" className="min-h-0" bodyClassName="overflow-y-auto scroll-thin flex flex-col" testId="character-stats">{statPanel}</Panel>
      {hero}{skills}
    </div>
  );
}

// ── Indicadores de ímpetu (amarillo) y recarga (azul): los mismos en Ataques y en Habilidades de clase ──
function Bolt({ size = 14, color = '#e8b33a' }: { size?: number; color?: string }) {
  return <svg width={size} height={size} viewBox="0 0 7 9" shapeRendering="crispEdges" aria-hidden><path d="M3 0h3v1H5v2h2v1H6v1H5v1H4v1H3v1H2V6h1V5H0V4h1V3h1V1h1z" fill={color} /></svg>;
}
function Drop({ size = 14, color = '#5fd1d1' }: { size?: number; color?: string }) {
  return <svg width={size} height={size} viewBox="0 0 7 9" shapeRendering="crispEdges" aria-hidden><path d="M3 0h1v1h1v2h1v1h1v4H6v1H1V8H0V4h1V3h1V1h1z" fill={color} /><path d="M2 5h1v2H2z" fill="#d8f6f6" /></svg>;
}
// Recarga: reloj de arena (turnos de espera)
const HOURGLASS = ['XXXXXXX', '.X...X.', '.XXXXX.', '..XXX..', '...X...', '..X.X..', '.X.X.X.', '.XXXXX.', 'XXXXXXX'];
function Recharge({ size = 14, color = '#6fa8e8' }: { size?: number; color?: string }) {
  return <svg width={size} height={size} viewBox="0 0 7 9" shapeRendering="crispEdges" aria-hidden>{HOURGLASS.flatMap((r, y) => [...r].map((c, x) => c === 'X' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={color} /> : null))}</svg>;
}
/** Coste en el recurso de la clase: ímpetu (rayo, amarillo) o maná (gota, turquesa); recarga en azul. */
export function CostChips({ cost, cd, res, big, mana, labels }: { cost: number; cd: number; res: string; big?: boolean; mana?: boolean; labels?: boolean }) {
  const sz = big ? 16 : 13;
  const R = mana ? Drop : Bolt;
  return (
    <span className={`hb-chips ${labels ? 'lab' : ''}`} aria-label={`${cost ? `${cost} de ${res}` : 'sin coste'}; ${cd ? `recarga ${cd} turnos` : 'sin recarga'}`}>
      <span className={`hb-chip ${mana ? 'mana' : 'imp'} ${big ? 'big' : ''} ${cost ? '' : 'zero'}`} title={`${mana ? 'Maná' : 'Ímpetu'}: ${cost}`}><span className="hb-chip-n"><R size={sz} />{cost}</span>{labels && <small>{mana ? 'Maná' : 'Ímpetu'}</small>}</span>
      {cd > 0 && <span className={`hb-chip cd ${big ? 'big' : ''} ${cd ? '' : 'zero'}`} title={cd ? `Recarga: ${cd} turnos` : 'Sin recarga'}><span className="hb-chip-n"><Recharge size={sz} />{cd || '—'}</span>{labels && <small>Recarga</small>}</span>}
    </span>
  );
}

// ── Centro: habilidad de clase arriba, mano derecha a un lado y mano izquierda al otro ──
export function SkillArc({ k, focus, onFocus, compact, noFoot }: { k: ReturnType<typeof useKit>; focus: string | null; onFocus: (id: string | null) => void; compact: boolean; noFoot?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const min = usePixelScale('heroSm');
  const [dim, setDim] = useState({ w: 600, h: 500 });
  useEffect(() => {
    const el = box.current; if (!el) return;
    const upd = () => { const r = el.getBoundingClientRect(); setDim({ w: r.width, h: r.height }); };
    upd(); const ro = new ResizeObserver(upd); ro.observe(el); return () => ro.disconnect();
  }, []);
  // Arco (25/11, v3): medio círculo arriba y dos líneas rectas que bajan; habilidad de clase arriba, mano derecha por el lado
  // derecho y mano izquierda por el izquierdo. El héroe dentro, de pie, con «Clase · Nivel» debajo.
  const node = compact ? 44 : 54, big = compact ? 52 : 66, label = compact ? 0 : 24, foot = noFoot ? 0 : compact ? 22 : 30;
  const top = big / 2 + 20; // 05/12: margen para el brillo del rombo de arriba (antes se cortaba)
  const yb = dim.h - foot - node / 2 - label - 6;
  const R = Math.max(50, Math.min(dim.w / 2 - node / 2 - (compact ? 6 : 64), (yb - top) * 0.5));
  const cx = dim.w / 2, cy = top + R;
  const L = Math.max(0, yb - cy);
  // Punto a una distancia d por el lado (sgn 1 derecho, -1 izquierdo), empezando a 45° sobre el arco
  const a0 = Math.PI / 4, arcLen = R * a0;
  const along = (d: number, sgn: number) => d <= arcLen
    ? { x: cx + sgn * R * Math.cos(a0 - d / R), y: cy - R * Math.sin(a0 - d / R) }
    : { x: cx + sgn * R, y: cy + (d - arcLen) };
  const side = (n: number, sgn: number) => Array.from({ length: n }, (_, i) => along(n === 1 ? (arcLen + L) / 2 : ((arcLen + L) * i) / (n - 1), sgn));
  // Pies algo por encima de la base del arco (25/11): el personaje no queda pegado abajo
  const feet = yb - (compact ? 6 : Math.round(Math.max(24, L * 0.18)));
  const scale = Math.max(min, Math.min(Math.floor((feet - cy + R * 0.95) / (noFoot ? 29 : 31)), Math.floor((2 * R - node - 16) / 21)));
  const at = (deg: number) => ({ x: cx + R * Math.cos((deg * Math.PI) / 180), y: cy - R * Math.sin((deg * Math.PI) / 180) });
  const rP = side(k.right.items.length, 1), lP = side(k.left.items.length, -1);
  const nodes: (Atk & { p: { x: number; y: number }; size: number })[] = [
    { ...k.cs, p: at(90), size: big },
    ...k.right.items.map((a, i) => ({ ...a, p: rP[i], size: node })),
    ...k.left.items.map((a, i) => ({ ...a, p: lP[i], size: node })),
  ];
  const arch = (sgn: number) => `M ${cx} ${cy - R} A ${R} ${R} 0 0 ${sgn > 0 ? 1 : 0} ${cx + sgn * R} ${cy} L ${cx + sgn * R} ${yb}`;
  return (
    <div ref={box} className="absolute inset-0" data-testid="skill-arc">
      <svg className="absolute inset-0 pointer-events-none" width={dim.w} height={dim.h} aria-hidden>
        <path d={arch(1)} fill="none" stroke={C.weapon + '77'} strokeWidth="2" />
        <path d={arch(-1)} fill="none" stroke={C.offhand + '77'} strokeWidth="2" />
      </svg>
      <div className="absolute flex justify-center" style={{ left: cx, top: feet, transform: 'translate(-50%, -100%)' }}>
        <div className="pedestal" style={{ width: 22 * scale, height: 5 * scale, bottom: -2.5 * scale }} />
        <div className="relative"><PlayerSprite scale={scale} /></div>
      </div>
      {!noFoot && <div className="hb-arc-foot" style={{ bottom: 4 }}>{className(k.ch.classId, k.ch.appearance.sex)} · Nivel {k.ch.level}</div>}
      {nodes.map((n) => {
        const on = focus === n.id;
        return (
          <button key={n.id} className="absolute grid place-items-center" style={{ left: n.p.x, top: n.p.y, width: Math.max(44, n.size), height: Math.max(44, n.size), transform: 'translate(-50%, -50%)' }}
            onClick={() => onFocus(on ? null : n.id)} aria-label={`${n.name}: ${n.desc}`} aria-pressed={on} data-testid={`arc-${n.src === 'class' ? 'class' : n.id}`}>
            <span style={{ filter: on ? `drop-shadow(0 0 10px ${C[n.src]})` : undefined }}><Diamond fx={n.fx} color={on ? '#f2c75a' : C[n.src]} size={Math.round(n.size * 0.72)} strong={n.src === 'class' || on} /></span>
          </button>
        );
      })}
    </div>
  );
}


// ── Atributos con lo que cambia la habilidad elegida mientras dura (verde mejora, rojo empeora) ──

// ── Panel de habilidades: fichas pequeñas por mano, hitos de clase y detalle de lo elegido ──
/** Ficha grande de un ataque: icono, nombre, ímpetu o maná y recarga con su nombre, efectos y qué hace. */
// ── 05/12 (escritorio y tableta): habilidades en casillas por mano y la ficha de la elegida debajo ──
function SkTile({ id, name, fx, color, cost, cd, on, dim, lockLv, mark, onPick, testId, k, state }: { id: string; name: string; fx: string; color: string; cost: number; cd: number; on: boolean; dim?: boolean; lockLv?: number; mark?: string; onPick: () => void; testId: string; k: ReturnType<typeof useKit>; state?: string }) {
  return (
    <button type="button" className={`sk-tile ${on ? 'on' : ''} ${dim ? 'dim' : ''}`} onClick={onPick} aria-pressed={on} data-testid={testId} data-state={state} data-id={id} style={{ ['--sk' as string]: color }}>
      {mark && <span className="sk-mark">{mark}</span>}
      <span className="sk-ico"><ActionIcon fx={fx} color={color} size={40} /></span>
      <span className="sk-name">{name}</span>
      {lockLv ? <span className="hb-req sk-lock"><Lock size={12} />Nv {lockLv}</span> : <CostChips cost={cost} cd={cd} res={k.res} mana={k.mana} />}
    </button>
  );
}
/** 05/12: datos de una habilidad en casillas: icono, valor grande y qué es («×1,3 · Golpe», «70 % · Quemadura»). */
type Fact = { fx: string; v: string; l: string; good: boolean };
const STATUS_FX: Record<string, string> = { burn: 'fire', poison: 'poison', bleed: 'bite', freeze: 'frost', stun: 'smash', weaken: 'dark', sunder: 'smash' };
const pct = (x: number) => `${Math.round(x * 100)} %`;
const num = (x: number) => String(x).replace('.', ',');
function skillFacts(id: string, res: string): Fact[] {
  if (id === 'basic') return [{ fx: 'slash', v: '×1', l: 'Golpe', good: true }, { fx: 'shield', v: '0', l: 'Coste', good: true }];
  const s = getSkill(id); const out: Fact[] = [];
  const t = (n: number) => `${n} ${n === 1 ? 'turno' : 'turnos'}`;
  if (s.target === 'enemy' && s.power) out.push({ fx: s.kind === 'magical' ? 'holy' : 'slash', v: `×${num(s.power)}`, l: s.kind === 'magical' ? 'Golpe mágico' : 'Golpe', good: true });
  if (s.aoe) out.push({ fx: 'smash', v: 'Todos', l: 'Enemigos', good: true });
  if (s.armorPierce) out.push({ fx: 'smash', v: pct(s.armorPierce), l: 'Ignora defensa', good: true });
  if (s.ignoresEvasion) out.push({ fx: 'slash', v: '100 %', l: 'No se esquiva', good: true });
  if (s.bonusVsUndead) out.push({ fx: 'holy', v: `×${num(s.bonusVsUndead)}`, l: 'Contra no-muertos', good: true });
  for (const ap of s.applies ?? []) {
    const st = STATUSES[ap.status];
    if (!ap.self) { out.push({ fx: STATUS_FX[ap.status] ?? s.fx, v: ap.chance >= 1 ? 'Siempre' : pct(ap.chance), l: `${st.name} · ${t(ap.turns)}`, good: true }); continue; }
    if (st.damageDealtMult) { const p = st.damageDealtMult - 1; out.push({ fx: 'fire', v: `${p > 0 ? '+' : '−'}${pct(Math.abs(p))}`, l: `Daño · ${t(ap.turns)}`, good: p > 0 }); }
    else if (st.damageTakenMult) { const p = 1 - st.damageTakenMult; out.push({ fx: 'shield', v: `${p > 0 ? '−' : '+'}${pct(Math.abs(p))}`, l: `Daño recibido · ${t(ap.turns)}`, good: p > 0 }); }
    else if (ap.status === 'endure') out.push({ fx: 'holy', v: '1 PV', l: `Vida mínima · ${t(ap.turns)}`, good: true });
    else if (ap.status === 'evade') out.push({ fx: 'dark', v: '100 %', l: `Esquiva · ${t(ap.turns)}`, good: true });
    else if (ap.status === 'regen') out.push({ fx: 'holy', v: `+${pct(st.regenPct ?? 0)}`, l: `Vida por turno · ${t(ap.turns)}`, good: true });
    else if (ap.status === 'block') out.push({ fx: 'shield', v: '−85 %', l: 'Próximo golpe', good: true });
    else if (ap.status === 'ward') out.push({ fx: 'shield', v: 'Escudo', l: `De maná · ${t(ap.turns)}`, good: true });
  }
  if (s.lifesteal) out.push({ fx: 'holy', v: pct(s.lifesteal), l: 'Curación del daño hecho', good: true });
  if (s.healPct) out.push({ fx: 'holy', v: `+${pct(s.healPct)}`, l: 'Vida curada', good: true });
  if (s.shieldPct) out.push({ fx: 'shield', v: pct(s.shieldPct), l: 'Escudo de vida', good: true });
  if (s.manaGain) out.push({ fx: 'frost', v: `+${s.manaGain}`, l: res[0].toUpperCase() + res.slice(1), good: true });
  if (s.resetCooldowns) out.push({ fx: 'frost', v: '0', l: 'Tus recargas', good: true });
  if (s.selfDamagePct) out.push({ fx: 'bite', v: `−${pct(s.selfDamagePct)}`, l: 'Tu vida', good: false });
  return out.slice(0, 4);
}
function SkDetail({ id, name, fx, color, desc, cost, cd, k, children }: { id: string; name: string; fx: string; color: string; desc: string; cost: number; cd: number; k: ReturnType<typeof useKit>; children?: ReactNode }) {
  const facts = skillFacts(id, k.res);
  return (
    <div className="sk-detail" style={{ ['--sk' as string]: color }} data-testid="skill-detail">
      <div className="sk-dh">
        <span className="sk-dico"><ActionIcon fx={fx} color={color} size={30} /></span><span className="sk-dn">{name}</span>
        <CostChips cost={cost} cd={cd} res={k.res} mana={k.mana} big labels />
      </div>
      <div className="sk-facts" style={{ gridTemplateColumns: `repeat(${Math.max(1, facts.length)}, minmax(0,1fr))` }}>
        {facts.length ? facts.map((f) => (
          <div key={f.l + f.v} className={`sk-fact ${f.good ? 'good' : 'bad'}`}><ActionIcon fx={f.fx} color={f.good ? '#7fd08a' : '#e57373'} size={20} /><b>{f.v}</b><span>{f.l}</span></div>
        )) : <div className="sk-fact none"><span>Sin efectos extra</span></div>}
      </div>
      <p className="sk-desc">{desc}</p>
      {children && <div className="sk-act">{children}</div>}
    </div>
  );
}
function SkillsBoard({ k, focus, onFocus, earned, tab, onTab, part = 'all', sel }: { k: ReturnType<typeof useKit>; focus: string | null; onFocus: (id: string) => void; earned: number; tab: 'atk' | 'class'; onTab: (t: 'atk' | 'class') => void;
  /** 05/12 (móvil): solo las casillas o solo la ficha, cada una en su columna */ part?: 'all' | 'tiles' | 'detail'; sel?: [string | null, (v: string | null) => void] }) {
  const cls = k.cls;
  const { unlocked, equipped } = k.profile.classSkills;
  const remaining = cls.classSkills.filter((id) => !unlocked.includes(id));
  const nextLv = MILESTONES[earned];
  const canUnlock = earned > unlocked.length && remaining.length > 0;
  const all = [...k.right.items, ...k.left.items];
  const own = useState<string | null>(null);
  const [csel, setCsel] = sel ?? own;
  const atkSel = all.find((a) => a.id === focus) ?? all[1] ?? all[0];
  const clsSel = csel ?? (focus && cls.classSkills.includes(focus) ? focus : null) ?? equipped ?? cls.classSkills[0];
  const hand = (label: string, color: string, items: Atk[], two?: boolean) => (
    <section className="sk-sec" style={{ flexGrow: two ? 0 : Math.ceil(items.length / 3), ['--n' as string]: two ? 1 : items.length }}>
      <h3 className="sk-band" style={{ ['--sk' as string]: color }}>{label}</h3>
      {two ? <p className="text-[14px] text-stone-400 italic">Ocupada por el arma a dos manos.</p>
        : <div className="sk-grid">{items.map((a) => <SkTile key={a.id} id={a.id} name={a.name} fx={a.fx} color={C[a.src]} cost={a.cost} cd={a.cd} on={atkSel?.id === a.id} onPick={() => onFocus(a.id)} testId={`atk-${a.id}`} k={k} />)}</div>}
    </section>
  );
  return (
    <div className={`flex flex-col flex-1 min-h-0 sk-board sk-part-${part}`} data-testid={part === 'detail' ? 'skill-detail-col' : 'class-path'}>
      {part !== 'detail' && <><div className="sk-top">
        <div className="sk-tabs" role="tablist" data-testid="skills-tab">
          {([['atk', 'Equipo', SWORD_ICON], ['class', 'Clase', TAB_ICONS.character]] as const).map(([id, label, icon]) => (
            <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => onTab(id)} data-testid={`skills-tab-${id}`}>
              <PixelIcon rows={icon as string[]} size={18} color={tab === id ? '#1a1206' : 'currentColor'} />{label}</button>
          ))}
        </div>
      </div>
      <div className="sk-scroll scroll-thin">
        {tab === 'atk' ? <>
          {hand(k.right.label, C.weapon, k.right.items)}
          {hand(k.left.label, C.offhand, k.left.items, k.left.two)}
        </> : (
          <section className="sk-sec" style={{ flexGrow: 1 }} data-testid="class-list">
            <h3 className="sk-band" style={{ ['--sk' as string]: C.class }}>{cls.name}</h3>
            <div className="sk-grid">{cls.classSkills.map((id) => {
              const sk = getSkill(id); const own = unlocked.includes(id); const eq = id === equipped;
              return <SkTile key={id} id={id} name={sk.name} fx={sk.fx ?? 'holy'} color={eq || own || canUnlock ? C.class : '#8c8693'} cost={skillCost(sk.cost, k.maxMp, cls.resource)} cd={sk.cooldown ?? 0}
                on={clsSel === id} dim={!own && !canUnlock} lockLv={!own && !canUnlock ? nextLv : undefined} mark={eq ? '✓' : canUnlock && !own ? '◆' : undefined}
                onPick={() => { setCsel(id); if (own) onFocus(id); }} testId={`class-skill-${id}`} state={eq ? 'equipped' : own ? 'owned' : canUnlock ? 'choose' : 'locked'} k={k} />;
            })}</div>
          </section>
        )}
      </div></>}
      {part !== 'tiles' && <div className="sk-dwrap">
        {tab === 'atk' ? (atkSel && <SkDetail id={atkSel.id} name={atkSel.name} fx={atkSel.fx} color={C[atkSel.src]} desc={atkSel.desc} cost={atkSel.cost} cd={atkSel.cd} k={k} />)
          : (() => {
            const id = clsSel; const sk = getSkill(id); const own = unlocked.includes(id); const eq = id === equipped;
            return <SkDetail id={id} name={sk.name} fx={sk.fx ?? 'holy'} color={C.class} desc={sk.description} cost={skillCost(sk.cost, k.maxMp, cls.resource)} cd={sk.cooldown ?? 0} k={k}>
              {eq ? <span className="sk-btn done" style={{ color: "#f2c75a" }} data-testid="class-equipped">✓ En uso</span>
                : own ? <button className="btn sk-btn" onClick={() => actions.equipClassSkill(id)} data-testid={`equip-class-${id}`}>Usar</button>
                : canUnlock ? <button className="btn btn-gold sk-btn" onClick={() => actions.unlockClassSkill(id)} data-testid={`btn-unlock-class-${id}`}>Desbloquear</button>
                : <span className="sk-btn done"><Lock size={14} />{nextLv ? `Se desbloquea a nivel ${nextLv}` : 'Bloqueada'}</span>}
            </SkDetail>;
          })()}
      </div>}
    </div>
  );
}

