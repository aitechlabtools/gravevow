// Cuerpo «vaso de agua» (02/12): la misma silueta en todas partes (Estado, mazmorra, combate, resultados y enfermería).
// Cada parte se llena desde abajo según su vida: verde > 75 %, naranja herida, roja ≤ 40 %, gris sin vida o inutilizada.
import { isDisabled, regionMaxes, REGIONS, type Body } from '../../core/anatomy';
import type { Region } from '../../config/anatomy';

/** Silueta (lienzo 200 × 300 desde x = 200): cabeza octogonal, brazos en ángulo y piernas que se estrechan, con separación. */
export const SIL: Record<Region, string> = {
  head: '283,4 317,4 329,18 327,46 313,58 287,58 273,46 271,18',
  thorax: '258,66 342,66 348,78 344,132 256,132 252,78',
  abdomen: '258,138 342,138 338,180 262,180',
  // 02/12: brazos con la proporción de antes (hombro estrecho pegado al tórax, se abren hacia la mano), ya sin cifras dentro
  armR: '232,78 246,70 248,132 238,198 216,194 224,128',
  armL: '368,78 354,70 352,132 362,198 384,194 376,128',
  legR: '262,186 296,186 294,296 268,296 264,240',
  legL: '338,186 304,186 306,296 332,296 336,240',
};
export const GLASS_VIEWBOX = '200 0 200 300';

/** Color de una parte según su vida. */
export function partColor(body: Body, r: Region): string {
  const pct = body.parts[r].hp / Math.max(1, regionMaxes(body.total)[r]);
  if (isDisabled(body, r) || pct <= 0) return '#6b6470';
  return pct > 0.75 ? '#6fae5a' : pct > 0.4 ? '#e8892b' : '#d23a3a';
}

/** 11/12: gravedad de las heridas de una parte (una sola regla para el cuerpo y la lista de avisos).
 *  Grave: sangrado grave, fractura o inutilizada. Leve: sangrado leve. */
export type WoundSev = 'grave' | 'leve' | null;
export function woundSev(body: Body, r: Region): WoundSev {
  const p = body.parts[r];
  if (p.bleed === 2 || p.fracture || isDisabled(body, r)) return 'grave';
  if (p.bleed === 1) return 'leve';
  return null;
}
export const WOUND_COLOR = { grave: '#d23a3a', leve: '#e8892b' } as const;

/** Una parte: fondo, relleno hasta su % de vida y contorno. `gold`: la cura elegida sirve aquí. */
export function GlassPart({ body, r, gold = false, stroke = 1.5, flash = false, id = '' }: { body: Body; r: Region; gold?: boolean; stroke?: number; flash?: boolean; id?: string }) {
  const max = regionMaxes(body.total)[r];
  const pct = Math.max(0, Math.min(1, body.parts[r].hp / Math.max(1, max)));
  const c = gold ? '#e8b33a' : partColor(body, r);
  // 11/12: el relleno es la vida; el contorno, la herida (naranja leve, rojo y más grueso grave)
  const sev = gold ? null : woundSev(body, r);
  const line = sev ? WOUND_COLOR[sev] : c, lw = gold ? stroke + 1 : sev === 'grave' ? stroke * 2.2 : sev === 'leve' ? stroke * 1.5 : stroke;
  const ys = SIL[r].split(' ').map((q) => Number(q.split(',')[1])), top = Math.min(...ys), bot = Math.max(...ys), lvl = bot - (bot - top) * pct;
  const clip = `bclip-${id}${r}`;
  return (
    <>
      <clipPath id={clip}><polygon points={SIL[r]} /></clipPath>
      <polygon points={SIL[r]} fill="#16141a" />
      <rect x={200} y={lvl} width={200} height={bot - lvl + 2} fill={c} fillOpacity={gold ? 0.75 : 0.55} clipPath={`url(#${clip})`} className="bmap-fill" />
      <polygon points={SIL[r]} fill="none" stroke={flash ? '#ffffff' : line} strokeWidth={lw} strokeLinejoin="round" className={flash ? 'body-flash' : undefined} />
    </>
  );
}

/** Silueta completa sin interacción (figuras pequeñas). */
export function GlassBody({ body, width, height, flash, id }: { body: Body; width?: number; height?: number; flash?: Region[]; id: string }) {
  return (
    <svg width={width} height={height} viewBox={GLASS_VIEWBOX} aria-hidden="true" className="glass-body">
      {REGIONS.map((r) => <g key={r} data-region={r}><GlassPart body={body} r={r} stroke={width && width < 60 ? 6 : 2} flash={flash?.includes(r)} id={id} /></g>)}
    </svg>
  );
}
