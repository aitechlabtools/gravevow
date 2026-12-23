// 23/12: la ficha de un objeto, igual en todo el juego. Lo que cuenta sale de core/itemFacts.ts; aquí solo se pinta.
// Cada sección pone debajo sus botones (children). Orden: qué es · estado · atributos · ataques y efectos o para qué
// sirve · texto de ambiente · casillas, peso y lo que te pagan · botones.
import type { ReactNode } from 'react';
import type { Equipment, ItemStack } from '../../core/types';
import { itemFacts } from '../../core/itemFacts';
import { VENDORS } from '../../core/data/vendors';
import { useGame } from '../state/store';
import { FoodLine, ItemIcon } from './inventory';

/** desk: columna (escritorio y tableta) · phone: compacta, para que quepa entera · tip: al pasar el ratón */
export type FichaSize = 'desk' | 'phone' | 'tip';
const ICON: Record<FichaSize, number> = { desk: 96, phone: 48, tip: 48 };

export function ItemFicha({ stack, equipment, size = 'desk', name, below, children, testId = 'item-card' }: {
  stack: ItemStack; equipment?: Equipment; size?: FichaSize;
  /** Nombre con algo añadido (recetas: «×2») */ name?: ReactNode;
  /** Lo propio de la sección antes de los botones (avisos, materiales de una receta…) */ below?: ReactNode;
  children?: ReactNode; testId?: string;
}) {
  const profile = useGame((s) => s.profile);
  const insured = useGame((s) => (s.expedition ? !!s.expedition.insured?.includes(stack.uid) : !!s.profile?.insuredPaid?.some((x) => x.uid === stack.uid)));
  const f = itemFacts(stack, { profile, equipment, insured });
  const px = ICON[size];
  return (
    <div className={`ficha is-${size}`} data-testid={testId}>
      <div className="fi-head" data-testid="sheet-head">
        <span className="slot fi-ico" style={{ borderColor: f.color + 'aa' }}><ItemIcon itemId={f.itemId} size={px} />{f.qty > 1 && <span className="qty">{f.qty}</span>}</span>
        <span className="fi-id">
          <span className="fi-name" style={{ color: f.color }} data-testid="item-card-name">{name ?? f.name}</span>
          <span className="fi-sub" data-testid="item-card-kind"><span>{f.rarity} · {f.kind}</span>
            {(f.level || f.classes) && <span>{f.level && <span className={f.tooHigh ? 'text-danger' : ''} data-testid="item-card-level">Nv {f.level}</span>}{f.level && f.classes && ' · '}{f.classes && <span className={f.wrongClass ? 'text-danger' : ''} data-testid="item-card-class">{f.classes}</span>}</span>}</span>
        </span>
      </div>
      {f.states.length > 0 && <div className="fi-states">{f.states.map((x) => <span key={x.key} style={{ color: x.color }} data-testid={`item-card-${x.key}`}>{x.text}</span>)}</div>}
      {f.stats.length > 0 && <div className="fi-block" data-testid="sheet-stats">
        <div className={`fi-stats ${size === 'phone' && f.stats.length > 1 ? 'two' : ''}`}>{f.stats.map((r) => (
          <div key={r.key}><span>{r.label}</span><span><b className={r.value > 0 ? 'text-heal' : r.value < 0 ? 'text-danger' : 'text-stone-500'}>{r.value > 0 ? '+' : ''}{r.value}</b>
            <i className={r.diff > 0 ? 'text-heal' : 'text-danger'}>{r.diff ? `${r.diff > 0 ? '▲' : '▼'} ${Math.abs(r.diff)}` : ''}</i></span></div>))}</div>
        {f.versus && <div className="fi-vs" data-testid="item-card-compare">{f.versus}</div>}
      </div>}
      {(f.lines.length > 0 || f.use || f.food) && <div className="fi-block fi-lines">
        {f.use && <div className="text-parchment" data-testid="item-card-use">{f.use}</div>}
        {f.food && <FoodLine itemId={f.itemId} className="fi-food" />}
        {f.lines.map((l) => <div key={l.key} className={l.tone ? `t-${l.tone}` : ''} data-testid={`item-card-${l.key}`}>{l.label && <span className="fi-k">{l.label}: </span>}{l.text}</div>)}
      </div>}
      {f.lore && <p className="fi-lore font-body" data-testid="item-card-lore">{f.lore}</p>}
      <div className="fi-foot"><span data-testid="item-card-carry">{f.size} · {f.weight}</span>
        {f.pay && (f.pay.price > 0
          ? <span data-testid="item-card-buyer"><b style={{ color: VENDORS[f.pay.vendor].color }}>{f.pay.name}</b> te paga <b className="text-gold">{f.pay.price}{f.pay.each ? ' c/u' : ''}</b></span>
          : <span data-testid="item-card-buyer">Nadie paga por él</span>)}
      </div>
      {below}
      {children && <div className="fi-acts">{children}</div>}
    </div>
  );
}
