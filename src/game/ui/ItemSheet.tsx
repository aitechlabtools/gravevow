// Ficha de objeto común (03/12): la misma cabecera y las mismas filas de atributos en la tienda, el crafteo,
// el Alijo y la venta. Icono grande centrado, nombre, rareza y, debajo, un atributo por fila con la diferencia
// frente a lo que llevas puesto (▲/▼).
import type { ReactNode } from 'react';
import { ItemIcon } from './inventory';

/** Cabecera: icono grande centrado, nombre en el color de la rareza y una línea gris debajo. */
export function SheetHead({ itemId, color, name, sub, qty, big = 96 }: { itemId: string; color: string; name: ReactNode; sub?: ReactNode; qty?: number; big?: number }) {
  // 23/12: en móvil (icono pequeño) la cabecera va en fila: así la ficha cabe entera, con el botón a la vista
  const row = big < 96;
  return (
    <div className={row ? 'sheet-head-row grid items-center text-left gap-x-3' : 'flex flex-col items-center text-center gap-2 pt-1'} data-testid="sheet-head">
      <span className="slot shrink-0 grid place-items-center relative" style={{ width: big + 16, height: big + 16, borderColor: color + 'aa' }}>
        <ItemIcon itemId={itemId} size={big} />{qty && qty > 1 ? <span className="qty">{qty}</span> : null}
      </span>
      <span className="font-display leading-tight" style={{ color, fontSize: big >= 96 ? 22 : 18 }} data-testid="item-card-name">{name}</span>
      {sub && <span className="text-stone-400" style={{ fontSize: big >= 96 ? 16 : 14 }}>{sub}</span>}
    </div>
  );
}

/** Una fila por atributo: nombre a la izquierda, valor y diferencia (▲/▼) a la derecha. */
export function SheetStats({ rows, note, small = false, cols = 1 }: { rows: { key: string; label: string; value: number | string; diff?: number }[]; note?: ReactNode; small?: boolean; /** 03/12: dos columnas para ahorrar alto */ cols?: 1 | 2 | 3 }) {
  if (!rows.length) return null;
  return (
    <div className="flex flex-col border-y border-[#2a2730] py-1.5" data-testid="sheet-stats">
      <div className={cols === 3 ? 'grid grid-cols-3 gap-x-5' : cols === 2 ? 'grid grid-cols-2 gap-x-6' : 'flex flex-col'}>
      {rows.map((r) => (
        <div key={r.key} className="flex justify-between items-baseline py-1.5" style={{ fontSize: cols !== 1 ? 15 : small ? 15 : 18 }}>
          <span className="text-stone-300">{r.label}</span>
          <span>
            {typeof r.value === 'number' ? <b className={r.value >= 0 ? 'text-heal' : 'text-danger'}>{r.value > 0 ? '+' : ''}{r.value}</b> : <b className="text-parchment">{r.value}</b>}
            {r.diff ? <span className={`ml-2 ${r.diff > 0 ? 'text-heal' : 'text-danger'}`} style={{ fontSize: small ? 13 : 15 }}>({r.diff > 0 ? '▲' : '▼'} {Math.abs(r.diff)})</span> : null}
          </span>
        </div>
      ))}
      </div>
      {note && <div className="text-[12px] text-stone-500 pt-1">{note}</div>}
    </div>
  );
}
