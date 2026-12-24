// 03/12: Desguace (Orik) y Reparar (Brand) con la misma estructura que Vender:
// a la izquierda la barra y la cesta (filas, resumen y un botón grande); a la derecha la mochila y el almacén.
import { useState } from 'react';
import { actions, useGame } from '../state/store';
import { refugeOf } from '../../core/refuge';
import { destroyBlock, destroyNeedsHold, needsConfirm, salvageInfo, sumItems } from '../../core/salvage';
import { PixelIcon } from '../../shared/community';
import { TAB_ICONS, VENDOR_TAB_ICONS } from './kit/tabIcons';
import { repairJobs, type RepairRef } from '../../core/repair';
import { durability, maxDurability, wearLevel } from '../../core/durability';
import { WEAR_COLOR } from '../../config/durability';
import { getItem, RARITY_INFO } from '../../core/data/items';
import { stackRarity } from '../../core/data/rarity';
import { isCover } from '../../core/inventory';
import type { ItemStack, Profile } from '../../core/types';
import { ItemIcon } from './inventory';
import { Modal } from './common';
import { PriceTag } from './VendorsTab';
import { sfx } from '../audio';

export type WorkAct = 'sell' | 'scrap' | 'repair';

/** ¿Se puede marcar para desguazar o reparar? (null = sí; si no, el motivo). */
export function workBlock(act: 'scrap' | 'repair', st: ItemStack, container: string): string | null {
  if (container === 'shared') return 'Lo del Compartido no se toca aquí: pásalo antes a tu almacén.';
  // 11/12: en el Desguace se marca todo lo que se puede destruir (también el equipo de recluta y lo que Orik no
  // aprovecha); Desguazar solo se aplica a lo que se puede desguazar
  if (act === 'scrap') return destroyBlock(st);
  if (isCover(st) || maxDurability(st) <= 0) return 'Esto no se gasta: no hace falta repararlo.';
  if (durability(st) >= maxDurability(st)) return 'Está entero: no hace falta repararlo.';
  return null;
}

const rowsOf = (p: Profile, marks: string[]) => marks.map((k) => {
  const [container, i] = k.split(':') as ['backpack' | 'stash' | 'eq', string];
  if (container === 'eq') return null;
  const st = p[container][Number(i)];
  return st && !isCover(st) ? { k, container, index: Number(i), st } : null;
}).filter((x): x is NonNullable<typeof x> => !!x);

function Foot({ children, label, on, onGo, small, testId }: { children?: React.ReactNode; label: string; on: boolean; onGo: () => void; small: boolean; testId: string }) {
  return (
    <div className={`sale-foot shrink-0 border-t border-stone-700 ${small ? 'mt-1 pt-1' : 'mt-2 pt-2'}`}>
      {children}
      <button className={`btn ${on ? 'btn-gold' : ''} w-full font-display uppercase tracking-[0.08em] ${small ? 'mt-1' : 'mt-2'}`} style={{ minHeight: small ? 44 : 48 }} disabled={!on} onClick={onGo} data-testid={testId}>{label}</button>
    </div>
  );
}

function Row({ st, onRemove, small, sub, children }: { st: ItemStack; onRemove: () => void; small: boolean; /** Segunda línea, debajo del nombre. */ sub?: React.ReactNode; children?: React.ReactNode }) {
  const def = getItem(st.itemId);
  return (
    <li className="sale-row" data-testid="work-row">
      <span className={`flex items-center flex-1 min-w-0 ${small ? 'gap-2' : 'gap-3'}`} style={{ minHeight: small ? 40 : 52 }}>
        <ItemIcon itemId={st.itemId} size={small ? 24 : 36} />
        <span className="flex-1 min-w-0 flex flex-col leading-tight">
          <span className={sub ? 'work-name' : 'truncate'} style={{ color: RARITY_INFO[stackRarity(st, def)].color, fontSize: small ? 14 : 16 }} data-testid="work-name">{def.name}{st.qty > 1 ? ` ×${st.qty}` : ''}</span>
          {sub}
        </span>
      </span>
      {children}
      <button className="qbtn x" style={{ width: 44, height: 44, fontSize: 18 }} onClick={onRemove} aria-label="Quitar" data-testid="work-remove">✕</button>
    </li>
  );
}

const Empty = ({ text }: { text: string }) => <p className="text-[13px] text-stone-400 italic text-center py-3">{text}</p>;

/** Lista compacta de materiales con icono: «icono 3 · icono 2». */
function MatLine({ items, chance }: { items: { itemId: string; qty: number; chance?: number }[]; chance?: boolean }) {
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {items.map((m) => (
        <span key={m.itemId} className="inline-flex items-center gap-1" title={getItem(m.itemId).name}>
          <ItemIcon itemId={m.itemId} size={18} /><b>{m.qty}</b>{chance && m.chance !== undefined ? <span className="text-stone-500 text-[12px]">{Math.round(m.chance * 100)} %</span> : null}
        </span>
      ))}
    </span>
  );
}

/** Cesta del desguace: lo marcado; abajo, lo que sale seguro y lo posible, y dos botones (11/12):
 *  DESTRUIR (rojo, con ventana que no se puede saltar) y DESGUAZAR (dorado, con su confirmación de siempre). */
export function ScrapCart({ marks, setMarks, small, dropProps }: { marks: string[]; setMarks: (m: string[]) => void; small: boolean; dropProps: Record<string, unknown> }) {
  const profile = useGame((s) => s.profile)!;
  const bench = refugeOf(profile).bench;
  const [confirm, setConfirm] = useState<null | 'scrap' | 'destroy'>(null);
  const all = rowsOf(profile, marks).map((r) => ({ ...r, info: salvageInfo(r.st, bench) }));
  const rows = all.filter((r) => !!r.info) as (ReturnType<typeof rowsOf>[number] & { info: NonNullable<ReturnType<typeof salvageInfo>> })[];
  const safe = sumItems(rows.map((r) => r.info.safe));
  const possible = rows.flatMap((r) => r.info.possible);
  const risky = rows.filter((r) => needsConfirm(r.st));
  const go = () => {
    actions.scrap(rows.map((r) => ({ container: r.container as 'backpack' | 'stash', index: r.index })));
    setMarks(marks.filter((k) => !rows.some((r) => r.k === k))); setConfirm(null);
  };
  const destroy = () => {
    actions.destroy(all.map((r) => ({ container: r.container as 'backpack' | 'stash', index: r.index })));
    setMarks([]); setConfirm(null);
  };
  // Aviso destacado al destruir: raro o mejor, mejor que lo que llevas puesto, o asegurado
  const insured = new Set((profile.insuredPaid ?? []).map((x) => x.uid));
  const valuable = all.map((r) => ({ r, why: insured.has(r.st.uid) ? 'asegurado' : destroyNeedsHold(profile, r.st) ? (needsConfirm(r.st) ? 'raro' : 'mejor que lo que llevas') : null })).filter((x) => !!x.why);
  const H = small ? 44 : 48;
  return (
    <div className="flex flex-col min-h-0 h-full" data-testid="scrap">
      <div className="sell-drop border-2 border-dashed border-stone-700 p-2 min-h-[64px] flex-1 overflow-y-auto scroll-thin" style={{ flexBasis: 0 }} {...dropProps} data-testid="scrap-drop">
        {all.length ? <ul className="text-[14px]">{all.map((r) => (
          <Row key={r.k} st={r.st} small={small} onRemove={() => setMarks(marks.filter((x) => x !== r.k))}>
            {r.info ? (!small && r.info.safe.length > 0 && <span className="shrink-0 text-[13px]"><MatLine items={r.info.safe} /></span>)
              : <span className="shrink-0 text-[12px] uppercase tracking-[0.08em]" style={{ color: '#ff8a7a' }} data-testid="row-destroy-only">Solo destruir</span>}
          </Row>))}</ul>
          : <Empty text="Toca un objeto y luego toca aquí, o arrástralo." />}
      </div>
      <div className={`sale-foot shrink-0 border-t border-stone-700 ${small ? 'mt-1 pt-1' : 'mt-2 pt-2'}`}>
        <div className={`flex flex-col gap-1 ${small ? 'text-[12px]' : 'text-[13px]'}`} data-testid="scrap-summary">
          <div className="flex items-center gap-2"><span className="text-[12px] uppercase tracking-[0.12em] text-stone-400 w-16 shrink-0">Seguro</span>{safe.length ? <MatLine items={safe} /> : <span className="text-stone-500">—</span>}</div>
          <div className="flex items-center gap-2"><span className="text-[12px] uppercase tracking-[0.12em] text-stone-400 w-16 shrink-0">Posible</span>{possible.length ? <MatLine items={possible} chance /> : <span className="text-stone-500">—</span>}</div>
        </div>
        <div className={`grid grid-cols-2 ${small ? 'mt-1' : 'mt-2'}`} style={{ gap: 16 }}>
          <button className={`btn ${all.length ? 'btn-danger' : ''} font-display uppercase tracking-[0.08em] flex items-center justify-center gap-2`} style={{ minHeight: H }} disabled={!all.length}
            onClick={() => { sfx('click'); setConfirm('destroy'); }} data-testid="destroy-go"><PixelIcon rows={TAB_ICONS.bestiary} size={small ? 18 : 24} color="currentColor" />Destruir</button>
          <button className={`btn ${rows.length ? 'btn-gold' : ''} font-display uppercase tracking-[0.08em] flex items-center justify-center gap-2`} style={{ minHeight: H }} disabled={!rows.length}
            onClick={() => { sfx('click'); setConfirm('scrap'); }} data-testid="scrap-go"><PixelIcon rows={VENDOR_TAB_ICONS.repair} size={small ? 18 : 24} color="currentColor" />Desguazar</button>
        </div>
      </div>
      {confirm === 'scrap' && (
        <Modal onClose={() => setConfirm(null)} testId="confirm-scrap">
          <h2 className="panel-title text-lg mb-2">¿Desguazar {rows.length === 1 ? 'esto' : `estos ${rows.length}`}?</h2>
          {rows.length < all.length && <p className="font-body text-base text-stone-300">Lo que es solo para destruir se queda marcado: Orik no saca nada de ello.</p>}
          {risky.length > 0 && <p className="font-body text-lg" style={{ color: '#e0a060' }}>Se pierden para siempre: {risky.slice(0, 3).map((r) => getItem(r.st.itemId).name).join(', ')}{risky.length > 3 ? '…' : ''}.</p>}
          <div className="grid grid-cols-2 gap-2 mt-4"><button className="btn btn-gold" style={{ minHeight: 44 }} onClick={go} data-testid="btn-confirm-scrap">Desguazar</button>
            <button className="btn" style={{ minHeight: 44 }} onClick={() => setConfirm(null)}>Cancelar</button></div>
        </Modal>
      )}
      {confirm === 'destroy' && (
        <Modal onClose={() => setConfirm(null)} testId="confirm-destroy">
          <div className="flex flex-col" style={{ maxHeight: 'calc(100dvh - 72px)' }}>
            <div className="flex items-start gap-2">
              <h2 className="panel-title text-lg mb-2 flex-1">¿Destruir {all.length === 1 ? 'este objeto' : `estos ${all.length} objetos`}?</h2>
              <button className="qbtn x shrink-0" style={{ width: 44, height: 44, fontSize: 18 }} onClick={() => setConfirm(null)} aria-label="Cerrar" data-testid="destroy-x">✕</button>
            </div>
            <ul className="min-h-0 overflow-y-auto scroll-thin my-1" style={{ flex: '1 1 auto' }} data-testid="destroy-list">
              {all.map((r) => { const def = getItem(r.st.itemId); return (
                <li key={r.k} className="flex items-center gap-3 border-b border-stone-800" style={{ minHeight: 40 }}>
                  <ItemIcon itemId={r.st.itemId} size={24} /><span className="flex-1 truncate" style={{ color: RARITY_INFO[stackRarity(r.st, def)].color }}>{def.name}</span><span className="text-stone-400">×{r.st.qty}</span>
                </li>); })}
            </ul>
            <p className="font-body text-base text-stone-300">Se perderán para siempre y no obtendrás materiales.</p>
            {valuable.length > 0 && <div className="font-body text-base mt-2 px-3 py-2" style={{ border: '1px solid #c4283b', background: '#c4283b1f', color: '#ff8a7a' }} data-testid="destroy-warning">
              ⚠ Incluye objetos valiosos: {valuable.map((x, i) => <span key={x.r.k}>{i ? ', ' : ''}<b>{getItem(x.r.st.itemId).name}</b> ({x.why})</span>)}.</div>}
            <div className="grid grid-cols-2 gap-3 mt-4">
              <button className="btn" style={{ minHeight: 44 }} autoFocus onClick={() => setConfirm(null)} data-testid="destroy-cancel">Cancelar</button>
              <button className="btn btn-danger flex items-center justify-center gap-2" style={{ minHeight: 44 }} onClick={destroy} data-testid="btn-confirm-destroy"><PixelIcon rows={TAB_ICONS.bestiary} size={18} color="currentColor" />Destruir</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

/** Cesta de reparación: lo marcado con su desgaste y precio; abajo, el total y «Reparar». Lo que llevas puesto entra con «Marcar todo». */
export function RepairCart({ marks, setMarks, small, dropProps }: { marks: string[]; setMarks: (m: string[]) => void; small: boolean; dropProps: Record<string, unknown> }) {
  const profile = useGame((s) => s.profile)!;
  const jobs = repairJobs(profile);
  const keyOf = (r: RepairRef) => (r.where === 'equipment' ? `eq:${r.slot}` : `${r.where}:${r.index}`);
  const rows = jobs.filter((j) => marks.includes(keyOf(j.ref)));
  const total = rows.reduce((n, j) => n + j.cost, 0);
  const short = profile.gold < total;
  const go = () => { sfx('click'); rows.forEach((j) => actions.repair(j.ref)); setMarks([]); };
  return (
    <div className="flex flex-col min-h-0 h-full" data-testid="repair">
      <div className="sell-drop border-2 border-dashed border-stone-700 p-2 min-h-[64px] flex-1 overflow-y-auto scroll-thin" style={{ flexBasis: 0 }} {...dropProps} data-testid="repair-drop">
        {rows.length ? <ul className="text-[14px]">{rows.map((j) => {
          const lvl = wearLevel(j.stack);
          return (
            <Row key={keyOf(j.ref)} st={j.stack} small={small} onRemove={() => setMarks(marks.filter((x) => x !== keyOf(j.ref)))}
              sub={<span className="text-[13px]" style={{ color: WEAR_COLOR[lvl] }}>{j.ref.where === 'equipment' ? 'Puesto · ' : ''}{lvl === 'broken' ? 'Rota' : `${durability(j.stack)}/${maxDurability(j.stack)}`}</span>}>
              <span className="shrink-0" style={{ minWidth: 44, textAlign: 'right' }}><PriceTag value={j.cost} /></span>
            </Row>);
        })}</ul>
          : <Empty text={jobs.length ? 'Toca un objeto dañado y luego toca aquí, o arrástralo.' : 'Todo lo que traes está entero.'} />}
      </div>
      <Foot label="Reparar" on={rows.length > 0 && !short} onGo={go} small={small} testId="repair-go">
        <div className="flex justify-end items-baseline gap-2"><span className="text-[12px] uppercase tracking-[0.12em] text-stone-400">Total</span><span className={`font-display ${small ? 'text-[16px]' : 'text-[20px]'} leading-none ${short ? 'text-danger' : 'text-gold'}`} data-testid="repair-total">{total} oro</span></div>
      </Foot>
    </div>
  );
}

/** Claves de «Marcar todo» en reparar: además de lo de la pestaña, lo que llevas puesto. */
export function equippedRepairKeys(p: Profile): string[] {
  return repairJobs(p).filter((j) => j.ref.where === 'equipment').map((j) => `eq:${(j.ref as { slot: string }).slot}`);
}
