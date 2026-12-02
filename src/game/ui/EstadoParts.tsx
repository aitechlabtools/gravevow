// ESTADO en escritorio (27/11): piezas del apartado Estado del Bastión.
// Atributos con lo que te quitan las heridas y las necesidades, resumen con la curación de Vesper y las tres barras.
// Todas las cifras salen de la lógica (anatomy.ts, needs.ts y refuge.ts): aquí no se inventa ningún efecto.
import { REGION_NAME, type Region } from '../../config/anatomy';
import { NEED_COLOR, NEED_LOW, NEED_NAME, NEEDS } from '../../config/needs';
import { bodyHp, initiativeMult, isDisabled, isLimb, offenseMult, painLoss, REGIONS, summaryHp, TREATMENT_NAME, type Body } from '../../core/anatomy';
import { CLASSES, STAT_LABELS } from '../../core/data/classes';
import { exhaustionLoss, needsOf, resourceLoss, type Needs } from '../../core/needs';
import { prepText } from '../../core/refuge';
import { baseStats, computeStats } from '../../core/stats';
import { STAT_KEYS, type Stats } from '../../core/types';
import { actions, useGame } from '../state/store';
import { useCure } from './CureOffer';
import { regionWord, usefulOn, woundsOf } from './BodyFigure';
import { WOUND_FIXES, WOUND_TEXT } from '../../config/anatomy';
import { GlassPart, GLASS_VIEWBOX, partColor } from './BodyGlass';
import { PixelIcon } from '../../shared/community';
import { ItemIcon } from './inventory';
import { MiniBust } from './QuestNotes';
import { VENDORS } from '../../core/data/vendors';
import { COIN_ID } from '../../config/gold';
import { regionCap, regionMaxes } from '../../core/anatomy';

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
const ICO = {
  bleed: ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..'],
  frac: ['XX.....', 'XXX....', '.XXX...', '..X.X..', '...XXX.', '....XXX', '.....XX'],
  pain: ['...XX', '..XX.', '.XXXX', 'XXXX.', '..XX.', '.XX..', 'XX...'],
  off: ['..XXX..', '.X...X.', 'X...X.X', 'X..X..X', 'X.X...X', '.X...X.', '..XXX..'],
  op: ['...X...', '...X...', '...X...', 'XXXXXXX', '...X...', '...X...', '...X...'],
  plus: ['..X..', '..X..', 'XXXXX', '..X..', '..X..'],
};

/** Lesiones de una parte, en orden, con su icono y color (el dolor solo si no lo calma un analgésico). */
function lesionsOf(body: Body, r: Region): { k: keyof typeof ICO; name: string; color: string; grade?: number }[] {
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
export function BodyMap({ body, shown, onPick }: { body: Body; shown: string | null; onPick: (r: Region) => void; tall?: boolean; headTop?: boolean }) {
  const ok = (r: Region) => !!shown && usefulOn(body, shown, r);
  return (
    <div className="bmap bmap-sk" data-testid="body-map">
      <svg viewBox={GLASS_VIEWBOX} className="bmap-svg" shapeRendering="crispEdges">
        {REGIONS.map((r) => {
          const p = body.parts[r], cap = regionCap(body, r), les = lesionsOf(body, r);
          const on = ok(r);
          const tip = [`${REGION_NAME[r]}: ${p.hp} / ${cap}`, ...les.map((l) => l.name)].join(' · ');
          return (
            <g key={r} role="button" aria-label={tip} data-testid={`body-row-${r}`} data-drop={JSON.stringify({ type: 'body', region: r })}
              className={`bmap-part ${shown ? (on ? 'drop-yes' : 'drop-no') : ''}`} onClick={() => onPick(r)} style={{ cursor: 'pointer' }}>
              <title>{tip}</title>
              <GlassPart body={body} r={r} gold={on} id="map" />
              <g data-testid={`body-state-${r}`} data-state={regionWord(body, r).cls} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const NEED_ICON: Record<string, string[]> = {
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
            <div key={k} className={`estado-need ${low ? 'low' : ''}`} data-testid={`need-${k}`} title={eta ? `${NEED_NAME[k]}. ${eta(k)}` : NEED_NAME[k]} aria-label={`${NEED_NAME[k]}: ${v} %`}>
              <span className="estado-need-top"><PixelIcon rows={NEED_ICON[k]} size={20} color={NEED_COLOR[k]} label={NEED_NAME[k]} /><span className="text-lg" style={{ color: NEED_COLOR[k] }}>{v} %</span></span>
              {low && <span className="text-blood text-sm">▼ {NEED_LOW[k]}{v <= 0 && k !== 'rest' ? ' · hiere el tórax' : ''}</span>}
            </div>
          );
        })}
      </div>
      {prep.map((t) => <p key={t} className="text-heal text-sm text-center" data-testid="estado-prep">▲ {t}</p>)}
    </div>
  );
}

/** Heridas (02/12): una línea por lesión, de la más grave a la menos, con su efecto y lo que la cura. Lo que llevas en la
 *  mochila sale en dorado; tocar la línea elige ese objeto (luego se toca la parte, o se arrastra). */
const WOUND_ORDER = ['bleed2', 'disabled', 'fracture', 'bleed1', 'operated', 'hurt'] as const;
const WOUND_ICO: Record<string, keyof typeof ICO | null> = { bleed2: 'bleed', bleed1: 'bleed', fracture: 'frac', disabled: 'off', operated: 'op', hurt: null };
const WOUND_COL: Record<string, string> = { bleed2: '#e0605a', bleed1: '#e0605a', fracture: '#f2ead8', disabled: '#a8a0b0', operated: '#8fc0e0', hurt: '#e8892b' };
const TREAT_ITEM = (t: string) => (t === 'surgery' ? 'surgery_kit' : t);
export function StatusWounds({ body, onItem }: { body: Body; onItem?: (itemId: string) => void }) {
  const p = useGame((s) => s.profile)!;
  const rows = REGIONS.flatMap((r) => woundsOf(body, r).map((k) => ({ r, k }))).sort((a, b) => WOUND_ORDER.indexOf(a.k) - WOUND_ORDER.indexOf(b.k));
  if (!rows.length) return <p className="text-[14px] text-stone-400 py-2" data-testid="wounds-none">Sin heridas.</p>;
  return (
    <ul className="flex flex-col" data-testid="wounds-list">
      {rows.map(({ r, k }) => {
        const fixes = WOUND_FIXES[k];
        const has = (t: string) => p.backpack.some((x) => x && x.itemId === TREAT_ITEM(t));
        const have = fixes.find(has);
        const vital = (r === 'head' || r === 'thorax') && body.parts[r].hp <= regionMaxes(body.total)[r] * 0.3;
        const ico = WOUND_ICO[k];
        return (
          <li key={`${r}-${k}`} className={`wound-row ${have ? 'can' : ''}`} data-testid={`wound-${r}-${k}`}>
            <button type="button" className="w-full text-left flex items-start gap-2.5 py-2" disabled={!have || !onItem} onClick={() => have && onItem?.(TREAT_ITEM(have))} title={WOUND_TEXT[k].text}>
              <span className="shrink-0 mt-1" style={{ width: 14 }}>{ico && <PixelIcon rows={ICO[ico]} size={14} color={WOUND_COL[k]} label={WOUND_TEXT[k].name} />}</span>
              <span className="flex-1 min-w-0">
                <span className="flex justify-between gap-2"><span className="text-parchment">{REGION_NAME[r]} · <span style={{ color: k === 'hurt' ? partColor(body, r) : WOUND_COL[k] }}>{WOUND_TEXT[k].name}</span></span>
                  <span className="text-[12px] text-stone-400 whitespace-nowrap">{body.parts[r].hp}/{regionCap(body, r)}</span></span>
                <span className="block text-[13px] text-stone-400 leading-snug">{vital ? <b className="text-blood">¡Peligro de muerte! </b> : null}{WOUND_TEXT[k].text}</span>
                {fixes.length > 0 && <span className="block text-[12px] mt-0.5">{fixes.map((t, i) => <span key={t} style={{ color: has(t) ? '#e8b33a' : '#8c8693' }}>{i ? ' · ' : 'Cura: '}{TREATMENT_NAME[t]}</span>)}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
