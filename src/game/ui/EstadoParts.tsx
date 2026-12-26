// ESTADO en escritorio (27/11): piezas del apartado Estado del Bastión.
// Atributos con lo que te quitan las heridas y las necesidades, resumen con la curación de Vesper y las tres barras.
// Todas las cifras salen de la lógica (anatomy.ts, needs.ts y refuge.ts): aquí no se inventa ningún efecto.
import { BUFF_SLOTS, buffText } from '../../core/foodBuffs';
import { REGION_NAME, type Region } from '../../config/anatomy';
import { NEED_COLOR, NEED_FIX, NEED_LOW, NEED_NAME, NEEDS } from '../../config/needs';
import { bodyHp, initiativeMult, isDisabled, isLimb, offenseMult, painLoss, REGIONS, summaryHp, type Body } from '../../core/anatomy';
import { CLASSES, STAT_LABELS } from '../../core/data/classes';
import { exhaustionLoss, needsOf, resourceLoss, type Needs } from '../../core/needs';
import { prepText } from '../../core/refuge';
import { baseStats, computeStats } from '../../core/stats';
import { STAT_KEYS, type Stats } from '../../core/types';
import { actions, useGame } from '../state/store';
import { useCure } from './CureOffer';
import { regionWord, usefulOn, woundsOf } from './BodyFigure';
// (sin WOUND_FIXES ni WOUND_TEXT: ya no se listan curas)
import { GlassPart, SIL, woundSev, WOUND_COLOR } from './BodyGlass';
import { PixelIcon } from '../../shared/community';
import { ItemIcon } from './inventory';
import { getItem, RARITY_INFO } from '../../core/data/items';
import { MiniBust } from './QuestNotes';
import { VENDORS } from '../../core/data/vendors';
import { COIN_ID } from '../../config/gold';
import { regionCap } from '../../core/anatomy';

type Mark = { txt: string; good: boolean };
const pct = (x: number) => `${Math.round(x * 100)} %`;
const side = (r: Region) => REGION_NAME[r].toLowerCase();

/** Lo que cambia cada atributo ahora mismo por las heridas y las necesidades. */
export function statusMarks(body: Body, needs: Needs): Partial<Record<keyof Stats, Mark[]>> {
  const out: Partial<Record<keyof Stats, Mark[]>> = {};
  const add = (k: keyof Stats, m: Mark) => { (out[k] ??= []).push(m); };
  const missing = body.total - bodyHp(body);
  if (missing > 0) add('maxHp', { txt: `Te faltan ${Math.round(missing)} de vida`, good: false });
  const rl = resourceLoss(needs);
  if (rl) {
    const low = NEEDS.filter((n) => needs[n] === Math.min(needs.sat, needs.hyd, needs.rest)).map((n) => NEED_LOW[n]).join(' y ');
    add('maxMp', { txt: `−${pct(rl)} de máximo · ${low}`, good: false });
  }
  const pain = painLoss(body) > 0 ? ['dolor'] : [];
  const off = 1 - offenseMult(body);
  if (off > 0) {
    const why = [...REGIONS.filter((r) => isLimb(r) && r.startsWith('arm') && (body.parts[r].fracture || isDisabled(body, r))).map((r) => `${side(r)} ${isDisabled(body, r) ? 'inutilizado' : 'roto'}`), ...pain].join(', ');
    add('atk', { txt: `−${pct(off)} de daño · ${why}`, good: false });
    add('mag', { txt: `−${pct(off)} de daño · ${why}`, good: false });
  }
  const ex = exhaustionLoss(needs);
  const ini = 1 - initiativeMult(body, ex);
  if (ini > 0) {
    const why = [...REGIONS.filter((r) => r.startsWith('leg') && (body.parts[r].fracture || isDisabled(body, r))).map((r) => `${side(r)} ${isDisabled(body, r) ? 'inutilizada' : 'rota'}`), ...pain, ...(ex ? ['cansancio'] : [])].join(', ');
    add('spd', { txt: `−${pct(ini)} de iniciativa y paso · ${why}`, good: false });
  }
  return out;
}

/** Columna izquierda: los atributos de Habilidades con sus efectos activos (▼ rojo, ▲ verde). */
export function StatusAttrs({ body }: { body: Body }) {
  const p = useGame((s) => s.profile)!;
  const ch = p.character;
  const st = computeStats(ch.classId, ch.level, p.equipment);
  const base = baseStats(ch.classId, ch.level);
  const marks = statusMarks(body, needsOf(p.needs));
  return (
    <div className="font-body flex flex-col h-full estado-attrs" data-testid="estado-attrs">
      {STAT_KEYS.map((key) => {
        const m = marks[key] ?? [];
        const bonus = st[key] - base[key];
        return (
          <div key={key} className={`hb-stat ${m.length ? (m.every((x) => x.good) ? 'up' : 'down') : ''}`} data-stat={key}>
            <span className="flex justify-between gap-2"><span className="text-stone-300">{key === 'maxMp' ? CLASSES[ch.classId].resourceName : STAT_LABELS[key]}</span>
              <span>{key === 'maxHp' ? `${summaryHp(body)} / ${st.maxHp}` : st[key]}{key !== 'maxHp' && bonus !== 0 && <span className={bonus > 0 ? 'text-heal' : 'text-blood'}> ({bonus > 0 ? '+' : ''}{bonus})</span>}</span></span>
            {m.map((x) => <span key={x.txt} className={`hb-stat-m ${x.good ? 'good' : 'bad'}`}>{x.good ? '▲' : '▼'} {x.txt}</span>)}
          </div>
        );
      })}
    </div>
  );
}

/** Recuadro de Hermana Vesper (27/11): su busto y «Curar · moneda N» (gris si no llega).
 *  Las lesiones ya se ven en el cuerpo; sano, «Sin heridas que tratar». */
export function StatusTop({ body }: { body: Body }) {
  const gold = useGame((s) => s.profile!.gold);
  const cure = useCure();
  const short = cure && !cure.free ? Math.max(0, cure.price - gold) : 0;
  const missing = Math.round(body.total - bodyHp(body));
  const fixes = REGIONS.some((r) => woundsOf(body, r).some((k) => k !== 'hurt'));
  const restores = missing > 0 && fixes ? 'recupera toda la vida y cura todas las lesiones' : fixes ? 'cura todas las lesiones' : 'recupera toda la vida';
  return (
    <div className="estado-top estado-vesper" data-testid="estado-top">
      <span className="estado-vesper-bust" title="Hermana Vesper"><MiniBust sprite={VENDORS.vesper.sprite} scale={3} /></span>
      <div className="flex flex-col min-w-0 flex-1">
        <span className="estado-cap" style={{ color: '#bfe0ff' }}>Hermana Vesper</span>
        {!cure && <span className="text-stone-400 text-sm" data-testid="body-banner">Sin heridas que tratar.</span>}
      </div>
      {cure && (
        <button className={`estado-cure ${short > 0 ? 'off' : ''}`} disabled={short > 0} onClick={() => actions.vesperTreat()} data-testid="cure-btn"
          title={`Hermana Vesper: ${restores}. Se paga del oro del almacén.${short > 0 ? ` Te faltan ${short} monedas.` : ''}`}
          aria-label={cure.free ? 'Curar gratis' : `Curar por ${cure.price} ${cure.price === 1 ? 'moneda' : 'monedas'}${short > 0 ? `, te faltan ${short}` : ''}`}>
          <span>Curar</span><span className="estado-cure-sep" aria-hidden />
          {cure.free ? <span>gratis</span> : <span className="estado-cure-price"><ItemIcon itemId={COIN_ID} size={20} />{cure.price}</span>}
        </button>
      )}
    </div>
  );
}

// Estado corporal: silueta plana (coordenadas base de 600 × 300, ver K) y una ficha por parte unida con una línea.
export const ICO = {
  // 11/12: gota (punta arriba)
  bleed: ['...X...', '...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..'],
  frac: ['XX.....', 'XXX....', '.XXX...', '..X.X..', '...XXX.', '....XXX', '.....XX'],
  pain: ['...XX', '..XX.', '.XXXX', 'XXXX.', '..XX.', '.XX..', 'XX...'],
  off: ['..XXX..', '.X...X.', 'X...X.X', 'X..X..X', 'X.X...X', '.X...X.', '..XXX..'],
  op: ['...X...', '...X...', '...X...', 'XXXXXXX', '...X...', '...X...', '...X...'],
  plus: ['..X..', '..X..', 'XXXXX', '..X..', '..X..'],
};

/** Lesiones de una parte, en orden, con su icono y color (el dolor solo si no lo calma un analgésico). */
export function lesionsOf(body: Body, r: Region): { k: keyof typeof ICO; name: string; color: string; grade?: number }[] {
  const p = body.parts[r];
  const out: { k: keyof typeof ICO; name: string; color: string; grade?: number }[] = [];
  if (p.bleed) out.push({ k: 'bleed', name: p.bleed === 2 ? 'Sangrado grave' : 'Sangrado leve', color: '#e0605a', grade: p.bleed });
  if (p.fracture) out.push({ k: 'frac', name: 'Fractura', color: '#f2ead8' });
  if (isDisabled(body, r)) out.push({ k: 'off', name: 'Inutilizada', color: '#a8a0b0' });
  if ((p.fracture || isDisabled(body, r)) && !body.painFree) out.push({ k: 'pain', name: 'Dolor', color: '#e8b33a' });
  if (p.operated) out.push({ k: 'op', name: 'Operada', color: '#8fc0e0' });
  return out;
}


/** Cuerpo (02/12): solo la silueta, a todo el tamaño posible. Cada parte lleva dentro su vida «XX/XX» y los iconos de
 *  sus lesiones, y se pinta verde, naranja (herida) o roja (grave). Con una cura elegida o arrastrada, las partes donde
 *  sirve se marcan en dorado; tocar una parte la aplica. Nombre y detalle, en el tooltip y en la etiqueta accesible. */
export function BodyMap({ body, shown, onPick, sel = null }: { body: Body; shown: string | null; onPick: (r: Region) => void; tall?: boolean; headTop?: boolean; /** 11/12: parte elegida (borde dorado). */ sel?: Region | null }) {
  const ok = (r: Region) => !!shown && usefulOn(body, shown, r);
  return (
    <div className="bmap bmap-sk" data-testid="body-map">
      <svg viewBox="200 0 200 318" className="bmap-svg" shapeRendering="crispEdges">
        {REGIONS.map((r) => {
          const p = body.parts[r], cap = regionCap(body, r), les = lesionsOf(body, r);
          const on = ok(r);
          const tip = [`${REGION_NAME[r]}: ${p.hp} / ${cap}`, ...les.map((l) => l.name)].join(' · ');
          return (
            <g key={r} role="button" aria-label={tip} data-testid={`body-row-${r}`} data-drop={JSON.stringify({ type: 'body', region: r })}
              className={`bmap-part ${shown ? (on ? 'drop-yes' : 'drop-no') : ''}`} onClick={() => onPick(r)} style={{ cursor: 'pointer' }}>
              <title>{tip}</title>
              {/* 11/12: zona pulsable más grande que el dibujo (44 px también en el móvil) */}
              <polygon points={SIL[r]} fill="transparent" stroke="transparent" strokeWidth={12} strokeLinejoin="round" pointerEvents="all" />
              <GlassPart body={body} r={r} gold={on} id="map" />
              {sel === r && !shown && <polygon points={SIL[r]} fill="none" stroke="#e8b33a" strokeWidth={2.5} strokeDasharray="5 3" strokeLinejoin="round" pointerEvents="none" data-testid={`body-sel-${r}`} />}
              {/* 11/12: icono de la herida más grave en el centro de la parte; si hay varias, cuántas */}
              {!on && (() => {
                const sev = woundSev(body, r); if (!sev) return null;
                const les = lesionsOf(body, r).filter((l) => l.k !== 'pain' && l.k !== 'op');
                const top = les.find((l) => l.k === 'off') ?? les.find((l) => l.k === 'frac') ?? les.find((l) => l.k === 'bleed' && l.grade === 2) ?? les[0]; if (!top) return null;
                const pts = SIL[r].split(' ').map((q) => q.split(',').map(Number)); const cx = Math.round(pts.reduce((a, q) => a + q[0], 0) / pts.length), cy = Math.round(pts.reduce((a, q) => a + q[1], 0) / pts.length);
                const rows = ICO[top.k], k = 2, w = rows[0].length * k, h = rows.length * k;
                return <g pointerEvents="none" data-testid={`body-wound-${r}`} data-sev={sev}>
                  {/* 11/12: sin cuadro de fondo: un contorno de píxel oscuro alrededor del icono para que se lea sobre el relleno */}
                  {rows.flatMap((row, y) => [...row].map((c, x) => c === 'X' ? <rect key={`o${x}-${y}`} x={cx - w / 2 + x * k - 1} y={cy - h / 2 + y * k - 1} width={k + 2} height={k + 2} fill="#0b0a0d" /> : null))}
                  {rows.flatMap((row, y) => [...row].map((c, x) => c === 'X' ? <rect key={`${x}-${y}`} x={cx - w / 2 + x * k} y={cy - h / 2 + y * k} width={k} height={k} fill={WOUND_COLOR[sev]} /> : null))}
                  {les.length > 1 && <><rect x={cx + w / 2} y={cy - h / 2 - 8} width={10} height={10} fill="#e8b33a" /><text x={cx + w / 2 + 5} y={cy - h / 2} fontSize={9} textAnchor="middle" fill="#1a1208" fontWeight="bold">{les.length}</text></>}
                </g>;
              })()}
              {/* 09/12: con una cura elegida o arrastrada, una cruz «+» en las partes donde se puede aplicar */}
              {on && (() => { const pts = SIL[r].split(' ').map((q) => q.split(',').map(Number)); const cx = Math.round(pts.reduce((a, q) => a + q[0], 0) / pts.length), cy = Math.round(pts.reduce((a, q) => a + q[1], 0) / pts.length);
                return <path d={`M${cx - 1.5} ${cy - 6}h3v4.5h4.5v3h-4.5v4.5h-3v-4.5h-4.5v-3h4.5z`} fill="#5a3d0a" opacity={0.75} pointerEvents="none" data-testid={`apply-${r}`} className="bmap-plus" />; })()}
              <g data-testid={`body-state-${r}`} data-state={regionWord(body, r).cls} />
            </g>
          );
        })}
        {/* 20/12: encima, la silueta exacta de cada parte: tocar dentro de una parte la elige a ella aunque el margen
            ampliado de la vecina (12 px) la tape */}
        {/* 21/12: también es destino al soltar un objeto (arrastrar la venda o la férula a la parte) */}
        {REGIONS.map((r) => <polygon key={`hit-${r}`} points={SIL[r]} fill="transparent" pointerEvents="all" onClick={() => onPick(r)} style={{ cursor: 'pointer' }} aria-hidden data-drop={JSON.stringify({ type: 'body', region: r })} />)}
        {/* 11/12: el muñeco está de frente: la derecha del personaje queda a la izquierda de la pantalla */}
        <text x={281} y={313} fontSize={11} className="fig-side" textAnchor="middle" fill="#8c8693" pointerEvents="none" aria-hidden>D</text>
        <text x={319} y={313} fontSize={11} className="fig-side" textAnchor="middle" fill="#8c8693" pointerEvents="none" aria-hidden>I</text>
      </svg>
    </div>
  );
}

export const NEED_ICON: Record<string, string[]> = {
  sat: ['X.X.X...XX', 'X.X.X..XXX', 'X.X.X..XXX', 'XXXXX..XXX', '.XXX...XXX', '..X.....XX', '..X.....X.', '..X.....X.', '..X.....X.', '..X.....X.'],
  hyd: ['....XX....', '....XX....', '...XXXX...', '..XXXXXX..', '..XXXXXX..', '.XXXXXXXX.', '.XXXXXXXX.', '.XXXXXXXX.', '..XXXXXX..', '...XXXX...'],
  hp: ['.XX...XX..', 'XXXX.XXXX.', 'XXXXXXXXX.', 'XXXXXXXXX.', 'XXXXXXXXX.', '.XXXXXXX..', '..XXXXX...', '...XXX....', '....X.....', '..........'],
  rest: ['...XXXX...', '.XXXX.....', '.XXX......', 'XXX.......', 'XXX.......', 'XXX.......', 'XXXX......', '.XXXX...X.', '..XXXXXXX.', '....XXX...'],
};

/** Supervivencia: Saciedad, Hidratación y Descanso en tres tarjetas; con 30 o menos, «▼ Hambre / Sed / Cansancio». */
export function StatusNeeds({ body, needs, prep: prepIn, eta }: { body: Body; /** Mazmorra: las de la expedición. */ needs?: Needs; prep?: Parameters<typeof prepText>[0]; /** Mazmorra: «Penaliza en ~27 min» en el tooltip. */ eta?: (k: 'sat' | 'hyd' | 'rest') => string }) {
  const p = useGame((s) => s.profile)!;
  const hpPct = Math.round((summaryHp(body) / Math.max(1, body.total)) * 100);
  const n = needs ?? needsOf(p.needs);
  const prep = prepText(prepIn !== undefined ? prepIn : p.prep);
  return (
    <div className="estado-needs" data-testid="estado-needs">
      <div className="estado-need-row">
        <div className={`estado-need ${hpPct < 100 ? 'low-hp' : ''}`} data-testid="need-hp" title="Vida" aria-label={`Vida: ${summaryHp(body)} de ${body.total} (${hpPct} %)`}>
          <span className="estado-need-top"><PixelIcon rows={NEED_ICON.hp} size={20} color="#d23a3a" label="Vida" /><span className="text-lg" style={{ color: '#e0605a' }}>{hpPct} %</span></span>
        </div>
        {NEEDS.map((k) => {
          const v = Math.round(n[k]);
          const low = v <= 30;
          return (
            <div key={k} className={`estado-need ${low ? 'low' : ''}`} data-testid={`need-${k}`} title={`${NEED_NAME[k]}${low ? ` · ${NEED_LOW[k]}. ${NEED_FIX[k]}` : ''}${eta ? `. ${eta(k)}` : ''}`} aria-label={`${NEED_NAME[k]}: ${v} %`}>
              <span className="estado-need-top"><PixelIcon rows={NEED_ICON[k]} size={20} color={NEED_COLOR[k]} label={NEED_NAME[k]} /><span className="text-lg" style={{ color: NEED_COLOR[k] }}>{v} %</span></span>
              {/* 09/12: solo el triángulo en la esquina (no descuadra las tarjetas); el detalle va en la lista de avisos y en el tooltip */}
              {low && <span className="estado-need-warn" aria-label={`${NEED_LOW[k]}${v <= 0 && k !== 'rest' ? ', hiere el tórax' : ''}`} title={`${NEED_LOW[k]}${v <= 0 && k !== 'rest' ? ' · hiere el tórax' : ''}`} data-testid={`need-warn-${k}`}>▼</span>}
            </div>
          );
        })}
        <BuffCards />
      </div>
      {prep.map((t) => <p key={t} className="text-heal text-sm text-center" data-testid="estado-prep">▲ {t}</p>)}
    </div>
  );
}

/** Beneficios de comida y bebida activos (12/12): en la mazmorra, una tarjeta más junto a las necesidades, con el borde de su rareza. */
function BuffCards() {
  const buffs = useGame((s) => s.expedition?.foodBuffs);
  const list = BUFF_SLOTS.map((k) => buffs?.[k]).filter((b): b is NonNullable<typeof b> => !!b);
  if (!list.length) return null;
  return (
    <>
      {list.map((b) => {
        const d = getItem(b.itemId);
        const col = RARITY_INFO[d.rarity].color;
        const txt = `${d.name}: ${buffText(b.itemId)}. Quedan ${b.left} pulsos.`;
        return (
          <div key={b.itemId} className="estado-need estado-buff" style={{ borderColor: col }} title={txt} aria-label={txt} data-testid="estado-buffs">
            <span className="estado-need-top"><ItemIcon itemId={b.itemId} size={24} /><span className="text-sm whitespace-nowrap" style={{ color: col }}>{b.left} pulsos</span></span>
          </div>
        );
      })}
    </>
  );
}

// 09/12: la lista de heridas con sus curas (StatusWounds) se sustituyó por los avisos visuales de StatusAlerts.tsx,
// los mismos en el Estado del Bastión y en el de la mazmorra.
