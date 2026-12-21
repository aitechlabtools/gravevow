// Antes de bajar (04/12): en lugar de la ventana del seguro, te para quien tenga algo que decir.
// Primero Hermana Vesper si vas herid@ (misma cura que en Estado), luego Valerius si llevas piezas sin asegurar.
// Cada uno con su casilla «No volver a preguntar» (se reactiva en Ajustes).
import { MiniBust } from './QuestNotes';
import { useState } from 'react';
import { actions, useGame } from '../state/store';
import { unpaidSlots } from '../../core/insurance';
import { VENDORS, type VendorId } from '../../core/data/vendors';
import { useLayout } from '../../config/ui';
import { g } from '../../core/gender';
import { Modal } from './common';
import { sfx } from '../audio';
import { useCure } from './CureOffer';
import type { Profile, EquipSlot } from '../../core/types';

type Step = 'vesper' | 'valerius';

/** ¿Quién habla al pulsar «Descender»? (vacío: se baja directo) */
export function descendSteps(p: Profile, cure: boolean): Step[] {
  const s: Step[] = [];
  if (cure && p.healAsk !== false) s.push('vesper');
  if (p.insureAsk !== false && unpaidSlots(p).length) s.push('valerius');
  return s;
}

export function DescendTalk({ steps, onGo, onClose, onPick }: { steps: Step[]; onGo: (slots?: EquipSlot[]) => void; onClose: () => void; onPick: () => void }) {
  const p = useGame((s) => s.profile)!;
  const cure = useCure();
  const phone = useLayout() === 'phone';
  const [i, setI] = useState(0);
  const step = steps[i];
  const next = () => { if (i + 1 < steps.length) setI(i + 1); else onGo(); };
  const who: VendorId = step;
  const v = VENDORS[who];
  // Seguro (04/12): lo que llevas puesto y aún no has pagado
  const take = unpaidSlots(p);
  const cost = take.reduce((n, s) => n + s.cost, 0);
  const short = cost > p.gold;
  const line = step === 'vesper'
    ? g('Bajas herid{o|a}. Déjame curarte antes de que te traguen las criptas.')
    : take.length === 1 ? `Esa pieza va desnuda. Por ${cost} ${cost === 1 ? 'moneda' : 'monedas'} te la reforjo si caes.`
    : `Llevas ${take.length} piezas sin asegurar. Por ${cost} monedas te las reforjo si caes.`;
  const ask = step === 'vesper' ? p.healAsk !== false : p.insureAsk !== false;
  const setAsk = (on: boolean) => { sfx('click'); if (step === 'vesper') actions.setHealAsk(on); else actions.setInsureAsk(on); };
  const k = phone ? 8 : 12; // 21/12: el busto llena el alto del bloque
  return (
    <Modal onClose={onClose} fit testId="descend-talk">
      <div className={`dtalk ${phone ? 'dtalk-phone' : ''}`} data-step={step}>
        <div className="dtalk-bust">{/* 21/12: busto (medio pecho), como en el resumen */}<MiniBust sprite={v.sprite} scale={k} /></div>
        <div className="dtalk-main">
          <div className="dtalk-name font-display" style={{ color: v.color }}>{v.name}</div>
          <p className="dtalk-line">«{line}»</p>
          <div className="dtalk-btns">
            {step === 'vesper' ? <>
              <button type="button" className="btn btn-gold" disabled={!cure} onClick={() => { sfx('click'); actions.vesperTreat(); next(); }} data-testid="talk-cure">{cure?.free ? 'Curarme gratis' : `Curarme · ${cure?.price ?? 0} ●`}</button>
              <button type="button" className="btn" onClick={() => { sfx('click'); next(); }} data-testid="talk-skip">Bajar así</button>
            </> : <>
              <button type="button" className="btn btn-gold" disabled={short} onClick={() => { sfx('click'); onGo(take.map((s) => s.slot)); }} data-testid="talk-insure">{short ? `Te faltan ${cost - p.gold} ●` : `Asegurar y bajar · ${cost} ●`}</button>
              <button type="button" className="btn" onClick={() => { sfx('click'); onPick(); }} data-testid="talk-pick">Elegir piezas</button>
              <button type="button" className="btn" onClick={() => { sfx('click'); onGo(); }} data-testid="talk-skip">Bajar sin seguro</button>
            </>}
          </div>
          <label className="dtalk-ask">
            <input type="checkbox" checked={!ask} onChange={(e) => setAsk(!e.target.checked)} className="accent-[#e8b33a] w-5 h-5" data-testid="talk-noask" />
            <span>No volver a preguntar</span>
          </label>
        </div>
      </div>
    </Modal>
  );
}
