// Hueco de la poción rápida (24/12): se arrastra aquí la poción de vida que beben Q y el botón de poción.
// Está junto al bolsillo seguro, en el inventario de la mazmorra y en el Alijo. Vacío = automático (la más floja que lleves).
import { actions, useGame } from '../state/store';
import { isHealPotion, quickPotion } from '../../core/quickPotion';
import { getItem } from '../../core/data/items';
import { useIsTouch } from '../../shared/device';
import { ItemIcon } from './inventory';
import { useDrag } from './pointerDrag';

/** Lo que se bebería ahora y cuántas quedan de esa (hueco y botones de la mazmorra). */
export function useQuickPotion() {
  const bag = useGame((s) => s.expedition?.backpack ?? s.profile?.backpack);
  const chosen = useGame((s) => s.profile?.quickPotion ?? null);
  return quickPotion(bag ?? [], chosen);
}

export function QuickPotionSlot({ className = '' }: { className?: string }) {
  const q = useQuickPotion();
  const touch = useIsTouch();
  const drag = useDrag();
  const drop = JSON.stringify({ type: 'quick' });
  const fits = !!drag && !drag.back && isHealPotion(drag.itemId);
  const over = !!drag && drag.over === drop;
  const name = q.itemId ? getItem(q.itemId).name : null;
  const text = q.auto ? `Poción rápida${touch ? '' : ' (Q)'}: automática${name ? `, ahora ${name}` : ''}. Arrastra aquí la poción de vida que quieras.` : `Poción rápida${touch ? '' : ' (Q)'}: ${name}. Tócala para volver a automático.`;
  return (
    <button type="button" className={`qp-slot ${q.auto ? 'is-auto' : 'is-own'} ${fits ? 'is-target' : ''} ${over ? (fits ? 'is-over' : 'is-bad') : ''} ${className}`} data-drop={drop} data-testid="quick-potion" title={text} aria-label={text}
      onClick={() => actions.setQuickPotion(null)}>
      {q.itemId ? <ItemIcon itemId={q.itemId} size={36} /> : <span className="qp-empty"><ItemIcon itemId="health_potion" size={36} /></span>}
      {q.auto && <span className="qp-auto">Auto</span>}
    </button>
  );
}
