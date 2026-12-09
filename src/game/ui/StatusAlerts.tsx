// 09/12: avisos de Estado en la mazmorra (columna derecha con la cruz). Muy visual y con poco texto: un icono grande,
// el nombre, la lesión o el estado en dos o tres palabras y una barra con su color. No dice qué objeto cura cada cosa:
// eso lo descubre el jugador con la mochila. Orden: lo grave primero; las partes que solo han perdido vida, al final.
import type { ReactNode } from 'react';
import { PixelIcon } from '../../shared/community';
import { REGION_NAME, VITAL_REGIONS, type Region } from '../../config/anatomy';
import { NEED_COLOR, NEED_LOW, NEEDS } from '../../config/needs';
import { REGIONS, isDisabled, regionCap, type Body } from '../../core/anatomy';
import { needLevel, type Needs } from '../../core/needs';
import { getPact } from '../../core/data/altars';
import { ICO, NEED_ICON, lesionsOf } from './EstadoParts';
import { loadText, useLoad } from './CarryBar';
import { HudIcon } from './hudIcons';

type Sev = 'grave' | 'leve' | 'info';
interface Alert { id: string; sev: Sev; icon: ReactNode; title: string; sub: string; pct: number | null; color: string; tip?: string }

const SEV_ORDER: Record<Sev, number> = { grave: 0, leve: 1, info: 2 };
const SEV_COL: Record<Sev, string> = { grave: '#e0283b', leve: '#e8913a', info: '#57534e' };

function barColor(pct: number): string { return pct > 0.6 ? '#6fae5a' : pct > 0.3 ? '#e8913a' : '#e0283b'; }

export function StatusAlerts({ body, needs, pact }: { body: Body; needs: Needs; pact: string | null }) {
  const load = useLoad();
  const list: Alert[] = [];
  for (const r of REGIONS as Region[]) {
    const p = body.parts[r]; const cap = regionCap(body, r); const pct = cap ? p.hp / cap : 0;
    const les = lesionsOf(body, r).filter((l) => l.k !== 'pain');
    const vitalLow = VITAL_REGIONS.includes(r) && pct < 0.3;
    if (!les.length && p.hp >= cap && !vitalLow) continue;
    const grave = les.some((l) => (l.k === 'bleed' && l.grade === 2) || l.k === 'off') || vitalLow;
    const main = les[0];
    const icon = main
      ? <span className="flex gap-0.5">{Array.from({ length: main.k === 'bleed' ? main.grade ?? 1 : 1 }, (_, i) => <PixelIcon key={i} rows={ICO[main.k]} size={main.k === 'bleed' && main.grade === 2 ? 20 : 28} color={main.color} />)}</span>
      : <PixelIcon rows={ICO.plus} size={22} color="#a8a29e" />;
    list.push({ id: `part-${r}`, sev: grave ? 'grave' : les.length ? 'leve' : 'info', icon, title: REGION_NAME[r], sub: les.length ? les.map((l) => l.name).join(' · ') : isDisabled(body, r) ? 'Inutilizada' : vitalLow ? 'Muy dañada' : 'Herida', pct, color: barColor(pct), tip: `${p.hp}/${cap}` });
  }
  for (const k of NEEDS) {
    const v = needs[k]; const l = needLevel(v);
    if (l === 'ok') continue;
    list.push({ id: `need-${k}`, sev: l === 'low' ? 'leve' : 'grave', icon: <PixelIcon rows={NEED_ICON[k]} size={28} color={NEED_COLOR[k]} />, title: NEED_LOW[k], sub: l === 'low' ? 'Te resta recurso' : 'Grave', pct: v / 100, color: NEED_COLOR[k], tip: `${Math.floor(v)} / 100` });
  }
  if (load?.tier) list.push({ id: 'load', sev: load.tier >= 2 ? 'grave' : 'leve', icon: <span style={{ color: SEV_COL[load.tier >= 2 ? 'grave' : 'leve'] }}><HudIcon name="weight" px={28} /></span>, title: 'Sobrecarga', sub: `${Math.round(load.pct * 100)} % de carga`, pct: null, color: '', tip: loadText(load.tier) });
  const pd = getPact(pact);
  if (pd) list.push({ id: 'pact', sev: 'info', icon: <span className="text-[#ff6a5a] text-2xl leading-none">✠</span>, title: pd.name, sub: pd.boon, pct: null, color: '' });
  list.sort((a, b) => SEV_ORDER[a.sev] - SEV_ORDER[b.sev]);

  if (!list.length) return (
    <div className="flex-1 flex flex-col items-center justify-center gap-2 text-heal" data-testid="wound-list-empty">
      <span style={{ fontSize: 48, lineHeight: 1 }} aria-hidden>✓</span><span className="font-display tracking-widest uppercase text-sm">Estás bien</span>
    </div>
  );
  return (
    <div className="flex flex-col gap-2 overflow-y-auto min-h-0" data-testid="wound-list">
      {list.map((a) => (
        <div key={a.id} className={`st-alert ${a.sev}`} style={{ borderLeftColor: SEV_COL[a.sev] }} title={a.tip} data-testid={`alert-${a.id}`}>
          <span className="st-alert-ico">{a.icon}</span>
          <span className="min-w-0 flex-1">
            <span className="st-alert-t">{a.title}</span>
            <span className="st-alert-s">{a.sub}</span>
          </span>
          {a.pct !== null && <span className="st-alert-bar" aria-label={a.tip}><span style={{ width: `${Math.max(3, Math.min(100, a.pct * 100))}%`, background: a.color }} /></span>}
        </div>
      ))}
    </div>
  );
}
