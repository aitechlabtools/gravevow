import { isDone } from '../../core/quests';
// Piezas de los mercaderes (las usa screens/Mercaderes.tsx y screens/Misiones.tsx): barra de reputación,
// mercancía con precio según tu reputación y lista de encargos.
import { actions, useGame } from '../state/store';
import { VENDORS, type VendorId } from '../../core/data/vendors';
import { getItem, RARITY_INFO } from '../../core/data/items';
import { buyPrice } from '../../core/economy';
import { REP_RANKS, rankOf } from '../../config/reputation';
import { VendorQuestNotes } from './QuestNotes';
import { SHOP_REFRESH_RUNS, shopRunsLeft, shopStock, unitsLeft, unitsPerTurn } from '../../core/shopRotation';
import { Bar, ItemIcon } from './inventory';
import { statsLine } from '../../core/itemFacts';
import { useLayout } from '../../config/ui';
import { iconUrl } from '../../shared/art';
import { LockGlyph } from './inventory';
import { ItemFicha } from './ItemFicha';

export function RepBar({ rep }: { rep: number }) {
  const r = rankOf(rep);
  const next = REP_RANKS[r + 1];
  const base = REP_RANKS[r].rep;
  return (
    <div>
      <div className="flex justify-between text-[13px]"><span className="text-gold">{REP_RANKS[r].name}</span><span className="text-stone-400">{next ? `${rep - base}/${next.rep - base}` : 'Máximo'}</span></div>
      <Bar value={next ? rep - base : 1} max={next ? next.rep - base : 1} color="#e8b33a" />
    </div>
  );
}

/** Pestañas de un mercader. 'station': su estación del Bastión (una por mercader). */
export type VendorView = 'shop' | 'quests' | 'sell' | 'repair' | 'contracts' | 'infirmary' | 'scrap' | 'station' | 'insure';
export interface VendorTarget { vendor: VendorId; view: VendorView }

/** Mercancía de un mercader (fase 2): filas que se tocan para ver la ficha; el precio es texto dorado con moneda.
 *  En escritorio, doble clic compra. Lo bloqueado por rango va atenuado con candado. */
export function ShopStock({ vid, cols = 'shop-list', sel, onSel, onOpen }: { vid: VendorId; cols?: string; sel?: string | null; onSel?: (id: string) => void; /** 06/12 (móvil): doble toque abre la ficha en vez de comprar */ onOpen?: (id: string) => void }) {
  const profile = useGame((s) => s.profile)!;
  const v = VENDORS[vid];
  const rep = profile.reputation[vid] ?? 0;
  const rank = rankOf(rep);
  const ch = profile.character;
  const phone = useLayout() === 'phone';
  const today = shopStock(profile, vid), left = shopRunsLeft(profile);
  const next = REP_RANKS[rank + 1], more = next ? v.stock.filter((s) => s.rank === rank + 1).length : 0;
  return (<div className="shop-day">
    <div className="shop-turn" data-testid="shop-turn"><span>A la venta</span>
      <span className="shop-turn-r">{left === 1 ? 'Cambia en 1 bajada' : `Cambia en ${left} bajadas`}<span className="shop-pips" aria-hidden>{Array.from({ length: SHOP_REFRESH_RUNS }, (_, i) => <i key={i} className={i < left ? 'on' : ''} />)}</span></span></div>
    <div className={cols} data-testid="merchant-stock">
      {v.stock.filter((s) => today.includes(s.itemId)).map(({ itemId, rank: need, story }) => {
        const d = getItem(itemId);
        const storyLock = !!story && !isDone(profile, `s_${vid}_10`);
        const locked = rank < need || storyLock;
        const price = buyPrice(itemId, rep);
        const units = unitsLeft(profile, vid, itemId), out = !units;
        const usable = !d.classes || d.classes.includes(ch.classId);
        return (
          <button type="button" key={itemId} className={`shop-row ${locked ? 'locked' : ''} ${out ? 'sold' : ''} ${!usable ? 'other' : ''} ${sel === itemId ? 'on' : ''}`} aria-pressed={sel === itemId}
            onClick={() => onSel?.(itemId)} onDoubleClick={() => onOpen ? onOpen(itemId) : !locked && !out && profile.gold >= price && actions.buy(itemId, vid)} data-testid={`shop-row-${itemId}`}>
            <span className="slot shop-ico" style={{ borderColor: RARITY_INFO[d.rarity].color + 'aa' }}><ItemIcon itemId={itemId} size={phone ? 36 : 48} /></span>
            <span className="flex-1 min-w-0 text-left">
              <span className="block shop-name leading-tight line-clamp-2" style={{ color: RARITY_INFO[d.rarity].color }}>{d.name}</span>
              <span className="block truncate shop-sub">
                {d.slot && d.levelReq ? <span className={ch.level < d.levelReq ? 'text-danger' : ''}>Nv {d.levelReq} · </span> : null}
                {!usable ? <span className="text-danger">Otra clase</span> : d.stats ? statsLine(d.stats, ch.classId) : null /* 02/12: sin descripción (va en la ficha) */}
                {!out && unitsPerTurn(itemId) > 1 && <span data-testid={`units-${itemId}`}>{units === 1 ? 'Queda 1' : `Quedan ${units}`}</span>}
              </span>
            </span>
            {locked
              ? <span className="shop-lock" data-testid={`locked-${itemId}`} title={storyLock ? `Termina la historia de ${v.name}` : `Necesitas reputación «${REP_RANKS[need].name}»`}><LockGlyph /> <span className="shop-rank">{storyLock ? 'Historia' : REP_RANKS[need].name}</span></span>
              : out ? <span className="shop-out" data-testid={`sold-${itemId}`}>Agotado</span>
              : <PriceTag value={price} short={profile.gold < price} />}
          </button>
        );
      })}
    </div>
    {more > 0 && <div className="shop-more" data-testid="shop-more"><LockGlyph /> {more === 1 ? '1 producto nuevo' : `${more} productos nuevos`} al llegar a «{next!.name}»</div>}
  </div>);
}

/** Precio en texto dorado con la moneda (rojo si no llega el oro). */
export function PriceTag({ value, short = false }: { value: number; short?: boolean }) {
  return <span className={`price-tag ${short ? 'short' : ''}`}><img src={iconUrl('coin', 2)} width={18} height={18} className="pixelated" alt="" />{value}</span>;
}

/** Ficha de un objeto de la tienda: la común (ItemFicha.tsx) y, al pie, el botón dorado «Comprar · N oro». */
export function ShopCard({ vid, itemId }: { vid: VendorId; itemId: string | null }) {
  const profile = useGame((s) => s.profile)!;
  const phone = useLayout() === 'phone';
  if (!itemId) return <div className="flex-1" data-testid="shop-card-empty" />; // 02/12: sin objeto elegido, la ficha queda vacía
  const rep = profile.reputation[vid] ?? 0;
  const ent = VENDORS[vid].stock.find((x) => x.itemId === itemId);
  const need = ent?.rank ?? 0;
  const locked = rankOf(rep) < need || (!!ent?.story && !isDone(profile, `s_${vid}_10`));
  const price = buyPrice(itemId, rep);
  const poor = profile.gold < price;
  const out = !unitsLeft(profile, vid, itemId);
  return (
    <ItemFicha stack={{ uid: '__shop', itemId, qty: 1 }} equipment={profile.equipment} size={phone ? 'phone' : 'desk'} testId="shop-card">
        {locked
          ? <div className="text-[14px] text-stone-300 flex items-center gap-2"><LockGlyph />{rankOf(rep) >= need && ent?.story ? `Se desbloquea al terminar la historia de ${VENDORS[vid].name}.` : `Hace falta el rango «${REP_RANKS[need].name}».`}</div>
          : <button className={`btn ${poor || out ? '' : 'btn-gold'} w-full font-display text-[16px]`} style={{ minHeight: 52 }} disabled={poor || out} onClick={() => actions.buy(itemId, vid)} data-testid={`buy-${itemId}`}>
              {out ? 'Agotado' : poor ? `Te faltan ${price - profile.gold} de oro` : `Comprar · ${price} oro`}
            </button>}
    </ItemFicha>
  );
}

/** Encargos de un mercader: las mismas notas que la pantalla Misiones (QuestNotes.tsx), solo con los suyos. */
export function VendorQuests({ vendor }: { vendor: VendorId }) {
  return <VendorQuestNotes vendor={vendor} />;
}
