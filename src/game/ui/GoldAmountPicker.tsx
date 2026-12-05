// Ventana con el selector de cantidad común (kit/QtyPicker): sacar monedas, dividir montones, dar al aliado.
import { useState, type ReactNode } from 'react';
import { Modal } from './common';
import { QtyPicker } from './kit/QtyPicker';

export function GoldAmountPicker({ title, from, max, initial, confirm, note, onConfirm, onClose, quick = true }: {
  title: string; from: ReactNode; max: number; initial?: number; confirm: (n: number) => string; note?: string; quick?: boolean;
  onConfirm: (n: number) => void; onClose: () => void;
}) {
  const [n, setN] = useState(Math.max(1, Math.min(max, initial ?? Math.min(10, max))));
  return (
    <Modal onClose={onClose} testId="gold-picker">
      <div className="flex items-start justify-between gap-2 mb-2"><h2 className="panel-title text-lg">{title}</h2><button type="button" className="btn" style={{ minWidth: 44, minHeight: 44, padding: 0, marginTop: -6, marginRight: -6 }} onClick={onClose} aria-label="Cerrar" data-testid="amt-close">✕</button></div>
      <div className="flex items-center gap-3">{from}</div>
      <div className="mt-4"><QtyPicker value={n} max={max} onChange={setN} quick={quick} /></div>
      {note && <p className="text-xs text-stone-400 mt-3 text-center">{note}</p>}
      <div className="flex gap-2 mt-4 justify-center">
        <button className="btn btn-gold" style={{ minHeight: 44 }} onClick={() => { onConfirm(n); onClose(); }} data-testid="amt-confirm">{confirm(n)}</button>
      </div>
    </Modal>
  );
}
