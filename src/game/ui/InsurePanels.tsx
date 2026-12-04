import { InlineLock, InsGlyph } from './inventory';
// Seguro de equipo por bajada (24/11): sello, ventana de «Descender» y pestaña «Seguro» de Brand, Valerius y Eldrin.
// Misma pieza en los dos sitios: la cuadrícula de ranuras (dos filas de cuatro) y el recibo con precios y botones.
import { useEffect, useState } from 'react';
import { actions, useGame } from '../state/store';
import { insurableSlots, isPaid, pendingFor, type SlotInsure } from '../../core/insurance';
import { SLOT_LABEL } from '../../config/insurance';
import { STATIONS } from '../../config/stations';
import { reforgerFor } from '../../core/insuranceLoss';
import { type VendorId } from '../../core/data/vendors';
import { getItem } from '../../core/data/items';
import type { EquipSlot } from '../../core/types';
import { ItemIcon } from './inventory';
import { RARITY_INFO } from '../../core/data/items';
import { stackName, stackRarity, stackStats } from '../../core/data/rarity';
import { STAT_KEYS } from '../../core/types';
import { sfx } from '../audio';
import { Seal } from './kit/Seal';
import { selectAllIcon } from './uiIcons';
import { SheetStats } from './ItemSheet';
import { STAT_LABELS } from '../../core/data/classes';
import { useLayout } from '../../config/ui';
export { Seal };


const HOW: [string, string][] = [
  ['Solo una bajada', 'Se paga al momento y cubre tu próxima bajada. Al volver se acaba, extraigas o no.'],
  ['Si caes, te la reforjo', 'Te espera aquí, como la bajaste y con la durabilidad entera. Si lo quitas antes de bajar, te devuelvo el oro.'],
  ['Solo lo que llevas puesto', 'La mochila y lo que encuentres abajo no se aseguran.'],
  ['El 4 % de su valor', 'Mínimo 1 moneda por pieza. Cuanto mejor la pieza, más cuesta.'],
];

/** Muñeco del seguro (04/12): tres columnas con las piezas en su sitio, como el equipo puesto. */
const DOLL: (EquipSlot | null)[] = ['mainHand', 'helmet', 'offHand', null, 'amulet', null, 'gloves', 'armor', 'ring', null, 'boots', null];

/** Pestaña «Seguro» de Valerius (04/12): muñeco con las piezas a la izquierda; ficha de la elegida, su coste y la próxima bajada a la derecha. */
export function InsureTab({ vendor }: { vendor: VendorId }) {
  const p = useGame((s) => s.profile)!;
  const phone = useLayout() === 'phone';
  const pend = pendingFor(p, vendor);
  const slots = insurableSlots(p).filter((s) => s.vendor === vendor);
  const sel = slots.filter((s) => s.item && isPaid(p, s.item.uid)).map((s) => s.slot);
  const by = Object.fromEntries(slots.map((s) => [s.slot, s])) as Partial<Record<EquipSlot, SlotInsure>>;
  const ok = slots.filter((s) => s.item && !s.locked);
  const chosen = ok.filter((s) => sel.includes(s.slot));
  const total = chosen.reduce((n, s) => n + s.cost, 0);
  const [pick, setPick] = useState<EquipSlot | null>(() => (slots.find((s) => s.item) ?? slots[0])?.slot ?? null);
  // 04/12: selección múltiple; al entrar, la primera pieza que se puede asegurar
  const [chk, setChk] = useState<EquipSlot[]>(() => { const f = slots.find((s) => s.item && !s.locked); return f ? [f.slot] : []; });
  const [how, setHow] = useState(false);
  useEffect(() => { actions.tutorialEvent('insure:first'); }, []);
  const cur = pick ? by[pick] : undefined;
  const on = (s: SlotInsure) => !!s.item && !s.locked && sel.includes(s.slot);
  const ico = phone ? 40 : 72;
  const allChk = ok.length > 0 && ok.every((s) => chk.includes(s.slot));
  const chkOk = ok.filter((s) => chk.includes(s.slot));
  const toBuy = chkOk.filter((s) => !sel.includes(s.slot)), toDrop = chkOk.filter((s) => sel.includes(s.slot));
  const buyCost = toBuy.reduce((n, s) => n + s.cost, 0);

  const cell = (s: SlotInsure) => {
    const st = s.item, rc = st ? RARITY_INFO[stackRarity(st, getItem(st.itemId))].color : '#3a3530';
    return (
      <button key={s.slot} type="button" className={`insd-cell ${on(s) ? 'on' : ''} ${chk.includes(s.slot) ? 'pick' : ''} ${!st ? 'empty' : ''} ${st && s.locked ? 'locked' : ''}`} style={{ ['--rc' as string]: rc }}
        onClick={() => { sfx('click'); setPick(s.slot); if (s.item) setChk(chk.includes(s.slot) ? chk.filter((x) => x !== s.slot) : [...chk, s.slot]); }} aria-label={st ? getItem(st.itemId).name : `${SLOT_LABEL[s.slot]}: vacío`} aria-pressed={on(s)} data-testid={`insure-cell-${s.slot}`}>
        {st ? <ItemIcon itemId={st.itemId} size={ico} /> : <span className="insd-empty">{SLOT_LABEL[s.slot]}</span>}
        {st && on(s) && <span className="insd-ins" aria-label="Asegurada"><InsGlyph scale={phone ? 2 : 3} /></span>}
        {st && !on(s) && <span className="insd-tag">{s.locked ? <InlineLock /> : <>{s.cost}<b className="text-gold">●</b></>}</span>}
      </button>
    );
  };
  const def = cur?.item ? getItem(cur.item.itemId) : null;
  const stats = cur?.item && def?.stats ? stackStats(cur.item, def) : null;
  const totalEl = <div className="insd-total"><span>Pagado</span><b className="text-gold" data-testid="insure-total">{total} ●</b></div>;
  return (
    <div className="ins-tab" data-testid="insure-tab">
      {pend.length > 0 && (
        <div className="ins-pend" data-testid="reforged-list">
          <div className="ins-head"><span className="ins-cap ins-cap-gold"><Seal scale={2} title="Piezas reforjadas" /> Piezas reforjadas</span>
            {pend.length > 1 && <button type="button" className="btn btn-gold ins-all" onClick={() => actions.collectReforged(vendor)} data-testid="reforged-all">Recoger todo</button>}</div>
          {pend.map((r) => {
            const d = getItem(r.item.itemId), rc = RARITY_INFO[stackRarity(r.item, d)];
            return (
              <div key={r.item.uid} className="ins-pend-row">
                <ItemIcon itemId={r.item.itemId} size={36} /><span className="ins-name"><span style={{ color: rc.color }}>{stackName(r.item, d)}</span><span className="ins-sub">{rc.name} · vuelve como la bajaste, sin seguro</span></span>
                <button type="button" className="btn" style={{ minHeight: 44 }} onClick={() => actions.collectReforged(vendor, r.item.uid)} data-testid={`reforged-take-${r.item.uid}`}>Recoger</button>
              </div>
            );
          })}
        </div>
      )}
      <div className={`insd ${phone ? 'insd-phone' : ''}`} data-testid="insure-grid">
        <section className="panel insd-doll">
          <div className="insd-top"><span className="insd-count"><InsGlyph scale={phone ? 2 : 3} /> {chosen.length}/{ok.length}</span>
            <button type="button" className={`btn icon-btn insd-q ${allChk ? 'btn-gold' : ''}`} disabled={!ok.length} aria-pressed={allChk} onClick={() => { sfx('click'); setChk(allChk ? [] : ok.map((s) => s.slot)); }} aria-label="Seleccionar todo" title="Seleccionar todo" data-testid="insure-all"><img src={selectAllIcon(allChk, 3)} className="pixelated" alt="" draggable={false} /></button>
            <button type="button" className={`btn icon-btn insd-q ${how ? 'btn-gold' : ''}`} aria-pressed={how} onClick={() => { sfx('click'); setHow(!how); }} aria-label="Cómo funciona" title="Cómo funciona" data-testid="insure-how-btn">?</button></div>
          <div className={`insd-grid ${phone ? 'insd-grid4' : ''}`}>{phone ? slots.map(cell) : DOLL.map((sl, i) => sl && by[sl] ? cell(by[sl]!) : <span key={i} />)}</div>
          <div className="insd-acts insd-acts2">
            <button type="button" className="btn btn-gold insd-btn" disabled={!toBuy.length} onClick={() => { sfx('click'); actions.insureNow(toBuy.map((s) => s.slot), true); }} data-testid="insure-buy">{toBuy.length ? <>Asegurar · {buyCost} ●</> : 'Asegurar'}</button>
            <button type="button" className="btn insd-btn" disabled={!toDrop.length} onClick={() => { sfx('click'); actions.insureNow(toDrop.map((s) => s.slot), false); }} data-testid="insure-drop">Quitar</button>
          </div>
        </section>
        <section className="panel insd-side">
          {how ? (
            <div className="ins-how" data-testid="insure-how">
              {HOW.map(([t, d]) => <div key={t} className="ins-how-item"><Seal scale={2} title="" /><span><b>{t}</b><span>{d}</span></span></div>)}
            </div>
          ) : cur && cur.item && def ? (
            <div className="insd-piece" data-testid={`insure-card-${cur.slot}`}>
              {<div className="insd-head">
                    <span className="slot shrink-0 grid place-items-center" style={{ width: phone ? 64 : 112, height: phone ? 64 : 112, borderColor: RARITY_INFO[stackRarity(cur.item, def)].color + 'aa' }}><ItemIcon itemId={def.id} size={phone ? 48 : 96} /></span>
                    <div className="insd-head-txt">
                      <span className="font-display insd-head-name" style={{ color: RARITY_INFO[stackRarity(cur.item, def)].color }}>{stackName(cur.item, def)}</span>
                      <span className="text-stone-400">{RARITY_INFO[stackRarity(cur.item, def)].name}</span>
                      {stats && <SheetStats small cols={2} rows={STAT_KEYS.filter((k) => stats[k]).map((k) => ({ key: k, label: STAT_LABELS[k as keyof typeof STAT_LABELS] ?? k, value: stats[k]! }))} />}
                    </div>
                  </div>}
              {cur.locked && <div className="insd-lock"><InlineLock />Reconstruye la {STATIONS[reforgerFor(cur.slot, cur.item).station].name}</div>}
            </div>
          ) : <div className="ins-none">{cur ? `${SLOT_LABEL[cur.slot]}: nada puesto.` : 'Toca una pieza.'}</div>}
          {!how && (
            <div className="insd-next">
              <span className="ins-cap">Piezas aseguradas</span>
              <div className="ins-lines" data-testid="insure-lines">
                {chosen.length ? chosen.map((s) => { const d = getItem(s.item!.itemId); return (
                  <button type="button" key={s.slot} className="insd-line" onClick={() => { sfx('click'); setPick(s.slot); }}>
                    <ItemIcon itemId={s.item!.itemId} size={phone ? 20 : 32} /><span className="ins-name" style={{ color: RARITY_INFO[stackRarity(s.item!, d)].color }}>{stackName(s.item!, d)}</span><span className="ins-price">{s.cost} <b className="text-gold">●</b></span>
                  </button>); })
                  : <div className="ins-none">Nada asegurado.</div>}
              </div>
              {totalEl}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
