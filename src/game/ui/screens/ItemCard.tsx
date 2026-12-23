// Ficha del objeto elegido en una rejilla o puesto, con los botones de esa sección. Lo que cuenta es la ficha común
// (ItemFicha.tsx); aquí solo se añaden los avisos propios del sitio y las acciones.
import { useGame, containersFor } from '../../state/store';
import { stackAt, type Loc } from '../../../core/inventory';
import type { InvMode } from '../inventory';
import { ItemActions } from '../common';
import { ItemFicha } from '../ItemFicha';
import { useIsTouch } from '../../../shared/device';

export function ItemCard({ loc, mode, onClear, compact = false, onBasket, inBasket, work, lootId }: {
  loc: Loc | null; mode: InvMode; onClear: () => void; /** Móvil */ compact?: boolean;
  work?: { block: string | null }; /** 06/12: botín abierto (para leer y mover sus objetos) */ lootId?: string; onBasket?: () => void; inBasket?: boolean;
}) {
  const s = useGame((x) => x);
  const touch = useIsTouch();
  const c = containersFor(s, lootId);
  const st = loc && c ? stackAt(c, loc) : null;
  if (!st || !loc || !c) return (
    <div className="font-body text-stone-400 italic text-[15px] leading-snug" data-testid="item-card-empty">
      {touch ? 'Toca un objeto para ver su ficha. Después, toca una casilla libre para llevarlo allí.' : 'Elige un objeto para ver su ficha. Arrástralo para moverlo, o haz clic en él y luego en una casilla libre. Doble clic: acción rápida.'}
    </div>
  );
  const shared = mode === 'merchant' && loc.kind === 'grid' && loc.container === 'shared';
  return (
    <ItemFicha stack={st} equipment={c.equipment} size={compact ? 'phone' : 'desk'}
      below={shared ? <div className="fi-hint warn">Lo del Compartido no se vende: pásalo antes a tu almacén.</div> : undefined}>
      <ItemActions loc={loc} mode={mode} onClear={onClear} buttonsOnly bar onBasket={onBasket} inBasket={inBasket} work={work} lootId={lootId} />
    </ItemFicha>
  );
}
