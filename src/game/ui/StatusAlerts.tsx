// 09/12: avisos de Estado en la mazmorra (columna derecha con la cruz). Muy visual y con poco texto: un icono grande,
// el nombre, la lesión o el estado en dos o tres palabras y una barra con su color. No dice qué objeto cura cada cosa:
// eso lo descubre el jugador con la mochila. Las necesidades sí dicen cómo se arreglan (24/12: con el Descanso a cero no se sabía). Orden: lo grave primero; las partes que solo han perdido vida, al final.
import type { ReactNode } from 'react';
import { PixelIcon } from '../../shared/community';
import { REGION_NAME, VITAL_REGIONS, type Region } from '../../config/anatomy';
import { NEED_COLOR, NEED_FIX, NEED_LOW, NEEDS } from '../../config/needs';
import { REGIONS, isDisabled, regionCap, type Body } from '../../core/anatomy';
import { needLevel, type Needs } from '../../core/needs';
import { getPact } from '../../core/data/altars';
import { ICO, NEED_ICON, lesionsOf } from './EstadoParts';
import { loadText, useLoad } from './CarryBar';
import { HudIcon } from './hudIcons';
import { woundSev } from './BodyGlass';

type Sev = 'grave' | 'leve' | 'info';
interface Alert { region?: Region; id: string; sev: Sev; icon: ReactNode; title: string; sub: string; pct: number | null; color: string; tip?: string }

const SEV_ORDER: Record<Sev, number> = { grave: 0, leve: 1, info: 2 };
const SEV_COL: Record<Sev, string> = { grave: '#e0283b', leve: '#e8913a', info: '#57534e' };

function barColor(pct: number): string { return pct > 0.6 ? '#6fae5a' : pct > 0.3 ? '#e8913a' : '#e0283b'; }

export function StatusAlerts({ body, needs, pact, sel = null, onSel }: { body: Body; needs: Needs; pact: string | null; /** 11/12: parte elegida en el cuerpo. */ sel?: Region | null; onSel?: (r: Region | null) => void }) {
  const load = useLoad();
  const list: Alert[] = [];
  for (const r of REGIONS as Region[]) {
    const p = body.parts[r]; const cap = regionCap(body, r); const pct = cap ? p.hp / cap : 0;
    const les = lesionsOf(body, r).filter((l) => l.k !== 'pain');
    const vitalLow = VITAL_REGIONS.includes(r) && pct < 0.3;
    if (!les.length && p.hp >= cap && !vitalLow) continue;
    const grave = woundSev(body, r) === 'grave' || vitalLow;
    const main = les[0];
    const icon = main
      // 11/12: sangrado grave = la misma gota con otra pequeña arriba a la derecha
      ? <span className="relative inline-block"><PixelIcon rows={ICO[main.k]} size={28} color={main.color} />{main.k === 'bleed' && main.grade === 2 && <span className="absolute" style={{ right: -9, top: -4 }}><PixelIcon rows={ICO.bleed} size={14} color={main.color} /></span>}</span>
      : <PixelIcon rows={ICO.plus} size={22} color="#a8a29e" />;
    list.push({ region: r, id: `part-${r}`, sev: grave ? 'grave' : les.length ? 'leve' : 'info', icon, title: REGION_NAME[r], sub: les.length ? les.map((l) => l.name).join(' · ') : isDisabled(body, r) ? 'Inutilizada' : vitalLow ? 'Muy dañada' : 'Herida', pct, color: barColor(pct), tip: `${p.hp}/${cap}` });
  }
  for (const k of NEEDS) {
    const v = needs[k]; const l = needLevel(v);
    if (l === 'ok') continue;
    list.push({ id: `need-${k}`, sev: l === 'low' ? 'leve' : 'grave', icon: <PixelIcon rows={NEED_ICON[k]} size={28} color={NEED_COLOR[k]} />, title: NEED_LOW[k], sub: NEED_FIX[k], pct: v / 100, color: NEED_COLOR[k], tip: `${Math.floor(v)} / 100. ${l === 'low' ? 'Te resta un 10 % de recurso' : 'Te resta un 20 % de recurso'}.` });
  }
  if (load?.tier) list.push({ id: 'load', sev: load.tier >= 2 ? 'grave' : 'leve', icon: <span style={{ color: SEV_COL[load.tier >= 2 ? 'grave' : 'leve'] }}><HudIcon name="weight" px={28} /></span>, title: 'Sobrecarga', sub: `${Math.round(load.pct * 100)} % de carga`, pct: null, color: '', tip: loadText(load.tier) });
  const pd = getPact(pact);
  if (pd) list.push({ id: 'pact', sev: 'info', icon: <span className="text-[#ff6a5a] text-2xl leading-none">✠</span>, title: pd.name, sub: pd.boon, pct: null, color: '' });
  list.sort((a, b) => SEV_ORDER[a.sev] - SEV_ORDER[b.sev]);

  // 11/12: parte sana elegida en el cuerpo → «Parte · Sana» arriba
  const healthy = sel && !list.some((a) => a.region === sel) ? (
    <div className="st-alert sana sel" data-testid="alert-sana" onClick={() => onSel?.(null)}>
      <span className="st-alert-ico text-heal" style={{ fontSize: 26 }} aria-hidden>✓</span>
      <span className="min-w-0 flex-1"><span className="st-alert-t">{REGION_NAME[sel]}</span><span className="st-alert-s text-heal">Sana</span></span>
    </div>) : null;
  if (!list.length && !healthy) return (
    <div className="flex-1 flex flex-col items-center justify-center gap-2 text-heal" data-testid="wound-list-empty">
      <span style={{ fontSize: 48, lineHeight: 1 }} aria-hidden>✓</span><span className="font-display tracking-widest uppercase text-sm">Estás bien</span>
    </div>
  );
  return (
    <div className="flex flex-col gap-2 overflow-y-auto min-h-0" data-testid="wound-list">
      {healthy}
      {list.map((a) => (
        <div key={a.id} className={`st-alert ${a.sev} ${a.region && a.region === sel ? 'sel' : ''} ${a.region && onSel ? 'cursor-pointer' : ''}`} style={{ borderLeftColor: SEV_COL[a.sev] }} title={a.tip} data-testid={`alert-${a.id}`}
          onClick={a.region && onSel ? () => onSel(a.region === sel ? null : a.region!) : undefined}>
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
