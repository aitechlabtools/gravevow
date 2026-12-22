import { runeNames } from '../../core/runes';
import { BAG_SIZES } from '../../config/gold';
import { buffLine, hasBuff, slotOf, SLOT_NAME } from '../../core/foodBuffs';
import { basicAttackOf, isTwoHanded, itemSpecials } from '../../core/data/weapons';
import { Seal } from './kit/Seal';
import { durability, isBroken, maxDurability, wearLevel } from '../../core/durability';
import { WEAR_COLOR } from '../../config/durability';
import { AFFIXES, stackName, stackRarity, stackStats } from '../../core/data/rarity';
import { QUALITIES } from '../../core/data/forge';
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { foodGain } from './NeedsBars';
import { needsOf } from '../../core/needs';
import { FOOD } from '../../config/food';
import { createPortal } from 'react-dom';
import { dragJustEnded, startPointerDrag, useDrag } from './pointerDrag';
import type { EquipSlot, Equipment, Grid, ItemStack, Stats } from '../../core/types';
import { EQUIP_SLOTS, STAT_KEYS, type StatKey } from '../../core/types';
import { getItem, RARITY_INFO } from '../../core/data/items';
import { CLASSES, STAT_LABELS } from '../../core/data/classes';
import { canPlace, isCover, LAYOUTS, stackSize, type Loc } from '../../core/inventory';
import { fmtWeight, stackWeight } from '../../core/carry';
import { capacityOf, isCoins } from '../../core/gold';
import { vendorSellPrice } from '../../core/economy';
import { BUYER_NAME, PLACE, sellable, whoBuys } from '../../core/sellRoutes';
import { VENDORS } from '../../core/data/vendors';
import { iconUrl } from '../../shared/art';
import { actions, useGame } from '../state/store';
import { useLayout } from '../../config/ui';
import { getSkill } from '../../core/data/skills';

export const SLOT_LABELS: Record<EquipSlot, string> = {
  mainHand: 'Arma', offHand: 'Secundaria', helmet: 'Cabeza', armor: 'Torso', gloves: 'Manos', boots: 'Pies', ring: 'Anillo', amulet: 'Amuleto',
};
const SLOT_HINT_ICON: Record<EquipSlot, string> = {
  mainHand: 'sword', offHand: 'shield', helmet: 'helm', armor: 'tunic', gloves: 'gloves', boots: 'boots', ring: 'ring', amulet: 'amulet',
};

export type InvMode = 'lobby' | 'merchant' | 'dungeon';
/** Venta: filtro de la barra de herramientas. Lo que no pasa se apaga (nada cambia de sitio). */
export const SellFilter = createContext<((s: ItemStack) => boolean) | null>(null);


export function ItemIcon({ itemId, size = 36 }: { itemId: string; size?: number }) {
  const def = getItem(itemId);
  return <img src={iconUrl(def.icon, size % 12 === 0 ? size / 12 : 3)} width={size} height={size} alt={def.name} className="pixelated" draggable={false} />;
}

export function statLine(k: keyof Stats, v: number) {
  const sign = v > 0 ? '+' : '';
  return `${sign}${v} ${STAT_LABELS[k]}`;
}

/** Lo que aporta un alimento o bebida y lo que se desperdiciaría con las barras de ahora. */
export function FoodLine({ itemId, className = 'text-xs mb-2' }: { itemId: string; className?: string }) {
  const needs = useGame((s) => s.expedition?.needs ?? s.profile?.needs);
  const g = foodGain(itemId, needs ? needsOf(needs) : undefined);
  if (!g) return null;
  const dish = !!FOOD[itemId]?.dish;
  return (
    <div className={className} data-testid="item-food">
      <span className="text-heal">{g.gain}</span>
      {dish && <span className="text-stone-300">. Plato: se come en el Bastión y prepara la siguiente incursión</span>}
      {!dish && g.waste > 0 && (hasBuff(itemId)
        ? <span className="text-stone-400"> · la barra no pasa de 100, pero el beneficio sí cuenta</span>
        : <span className="text-ember"> · se desperdiciarían {g.waste} (la barra está casi llena)</span>)}
      {hasBuff(itemId) && (
        <div className="mt-1" data-testid="item-food-buff">
          <span className="text-heal">{buffLine(itemId)}</span>
          <span className="text-stone-400"> · ranura de {SLOT_NAME[slotOf(itemId)].toLowerCase()}; empieza al tomarlo en la mazmorra</span>
        </div>
      )}
    </div>
  );
}

export function ItemTooltip({ stack, equipment, mode }: { stack: ItemStack; equipment?: Equipment; mode?: InvMode }) {
  const def = getItem(stack.itemId);
  const who = useGame((s) => s.profile?.character);
  const tipProfile = useGame((s) => s.profile);
  const buyerNow = !isCoins(stack) && sellable(stack.itemId) && tipProfile ? whoBuys(tipProfile, stack.itemId) : null;
  const activeV = useGame((s) => s.activeVendor);
  const r = RARITY_INFO[stackRarity(stack, def)];
  const equipped = def.slot && equipment ? equipment[def.slot] : null;
  const cmp = equipped && equipped.uid !== stack.uid ? getItem(equipped.itemId) : null;
  const insured = useGame((s) => !!s.expedition?.insured?.includes(stack.uid));
  return (
    <div className="panel p-3 w-64 text-sm" style={{ borderColor: r.color }}>
      <div className="font-semibold text-base leading-tight" style={{ color: r.color }}>{stackName(stack, def)}</div>
      {insured && <div className="text-xs text-gold flex items-center gap-1 mt-0.5" data-testid="tooltip-insured"><Seal scale={1} /> Asegurada esta bajada</div>}
      <div className="text-stone-300 text-xs mb-2">
        {r.name} · {def.slot ? SLOT_LABELS[def.slot] : categoryName(def.category)}
        {stack.qty > 1 ? ` · x${stack.qty}` : ''}
      </div>
      <div className="text-xs mb-1 text-stone-400" data-testid="tooltip-carry">{(() => { const f = stackSize(stack); return `${f.w}×${f.h} casillas · Peso ${fmtWeight(stackWeight(stack))}`; })()}</div>
      {capacityOf(stack) > 0 && <div className="text-xs mb-1 text-gold" data-testid="tooltip-gold">Lleva {stack.gold ?? 0}/{capacityOf(stack)} monedas</div>}
      {def.uses !== undefined && <div className="text-xs mb-1 text-stone-300" data-testid="tool-uses">Usos: {stack.uses ?? def.uses}/{def.uses}{def.mineTime ? ` · pica en ${def.mineTime} s` : ''}</div>}
      {def.uses === undefined && maxDurability(stack) > 0 && <div className="text-xs mb-1" style={{ color: WEAR_COLOR[wearLevel(stack)] }} data-testid="tooltip-dur">{isBroken(stack) ? 'Rota: no da estadísticas ni especiales. Repárala con Brand o un kit.' : `Durabilidad: ${durability(stack)}/${maxDurability(stack)}`}</div>}
      {stack.quality !== undefined && <div className="text-xs mb-1" style={{ color: ['#9a9a9a', '#5fbf4a', '#e8b33a'][stack.quality] }}>Calidad {QUALITIES[stack.quality].name.toLowerCase()}{QUALITIES[stack.quality].bonus ? ` (+${Math.round(QUALITIES[stack.quality].bonus * 100)}%)` : ''}{stack.forgedBy ? ` · Forjada por ${stack.forgedBy}` : ''}</div>}
      {stack.affixes?.length ? <div className="text-xs mb-1 text-gold">{stack.affixes.map((a) => AFFIXES[a]?.description).filter(Boolean).join(' ')}</div> : null}
      {stack.runes?.some(Boolean) ? <div className="text-xs mb-1 text-[#b58cff]">Runas: {runeNames(stack)}</div> : null}
      {def.stats && (() => {
        const st = stackStats(stack, def);
        return (
          <ul className="mb-2">
            {STAT_KEYS.filter((k) => st[k]).map((k) => (
              <li key={k} className={st[k]! > 0 ? 'text-heal' : 'text-blood'}>{statLine(k, st[k]!)}</li>
            ))}
          </ul>
        );
      })()}
      {def.use && <div className="text-frost mb-2">Uso: {def.description}</div>}
      {def.use?.kind === 'need' && <FoodLine itemId={def.id} />}
      <div className="font-body italic text-stone-300 leading-snug">{def.use ? '' : def.description}</div>
      {(def.slot === 'mainHand' || def.slot === 'offHand') && (
        <div className="text-xs mt-2 pt-2 border-t border-stone-700">
          {def.slot === 'mainHand' && <div className="text-stone-300">Ataque básico: <span className="text-parchment">{basicAttackOf(def).name}</span></div>}
          {itemSpecials(def).length > 0 && <div className="text-stone-300">Ataques especiales{isTwoHanded(def) ? ' (a dos manos)' : ''}: <span className={def.slot === 'offHand' ? 'text-frost' : 'text-parchment'}>{itemSpecials(def).map((g) => getSkill(g).name).join(', ')}</span></div>}
        </div>
      )}
      {def.classes && <div className={`text-xs mt-2 ${who && !def.classes.includes(who.classId) ? 'text-blood' : 'text-stone-300'}`}>Clases: {def.classes.map((c) => CLASSES[c].name).join(', ')}</div>}
      {def.levelReq && def.slot && (
        <div className={`text-xs ${who && who.level < def.levelReq ? 'text-blood' : 'text-heal'}`} data-testid="tooltip-level">
          Requiere nivel {def.levelReq}{who && who.level < def.levelReq ? ` (tienes ${who.level}): puedes guardarlo, pero no equiparlo` : ''}
        </div>
      )}
      {cmp && (
        <div className="mt-2 pt-2 border-t border-stone-600 text-xs">
          <div className="text-stone-300 mb-1">Comparado con {cmp.name}:</div>
          {STAT_KEYS.map((k) => {
            const d = (def.stats?.[k] ?? 0) - (cmp.stats?.[k] ?? 0);
            if (!d) return null;
            return <div key={k} className={d > 0 ? 'text-heal' : 'text-blood'}>{d > 0 ? '▲' : '▼'} {statLine(k, d)}</div>;
          })}
        </div>
      )}
      <div className="flex justify-between mt-2 text-xs text-gold">
        <span>Valor: {def.value * stack.qty} oro</span>
        {mode === 'merchant' && buyerNow && (() => { const v = vendorSellPrice(activeV && buyerNow === activeV ? activeV : buyerNow, def.id, stack); return <span>{v > 0 ? <>Venta: {v}{stack.qty > 1 ? ' c/u' : ''}</> : 'No vale nada al venderlo'}</span>; })()}
      </div>
      {mode === 'merchant' && activeV && buyerNow && (
        <div className="mt-2 pt-2 border-t border-stone-600 text-[13px]" data-testid="tooltip-sells">
          {stack.locked ? <span className="text-stone-300"><InlineLock /> Protegido: no se vende.</span>
            : buyerNow === activeV ? <span className="text-heal">✓ {BUYER_NAME[activeV]} compra este objeto</span>
            : <span style={{ color: '#e0a060' }}>✗ {BUYER_NAME[activeV]} no lo compra. Lo compra {BUYER_NAME[buyerNow]} · {PLACE[buyerNow]}.</span>}
          <div className="text-stone-400 mt-0.5">Clic: marcar · Doble clic: vender</div>
        </div>
      )}
      {buyerNow && mode === 'lobby' && (
        <div className="mt-2 pt-2 border-t border-stone-600 text-[13px] text-parchment" data-testid="tooltip-buyer">
          Lo compra <b style={{ color: VENDORS[buyerNow].color }}>{BUYER_NAME[buyerNow]}</b> · {PLACE[buyerNow]}
        </div>
      )}
    </div>
  );
}

/** Compara una pieza con la que llevas puesta en su ranura (con rareza y atributos). null si no es equipable. */
export function compareWithEquipped(stack: ItemStack, equipment: Equipment | undefined) {
  const def = getItem(stack.itemId);
  if (!def.slot || !equipment) return null;
  const worn = equipment[def.slot];
  if (worn && worn.uid === stack.uid) return null;
  const a = stackStats(stack, def);
  const b = worn ? stackStats(worn, getItem(worn.itemId)) : ({} as Partial<Stats>);
  const diffs = STAT_KEYS.map((k) => [k, (a[k] ?? 0) - (b[k] ?? 0)] as const).filter(([, d]) => d !== 0);
  const better = diffs.filter(([, d]) => d > 0).length, worse = diffs.filter(([, d]) => d < 0).length;
  return { worn, wornName: worn ? stackName(worn, getItem(worn.itemId)) : null, diffs, better, worse };
}

/** ¿Es una mejora clara para el personaje (puede llevarlo y gana en más atributos de los que pierde)? */
export function isUpgrade(stack: ItemStack, equipment: Equipment | undefined, who: { classId: string; level: number } | undefined): boolean {
  const def = getItem(stack.itemId);
  if (!def.slot || !who || (def.classes && !def.classes.includes(who.classId as never)) || (def.levelReq && who.level < def.levelReq)) return false;
  const c = compareWithEquipped(stack, equipment);
  if (!c) return false;
  const sum = c.diffs.reduce((t, [, d]) => t + d, 0);
  return c.better > c.worse || (c.better === c.worse && sum > 0);
}

function categoryName(c: string) {
  return ({ potion: 'Consumible', material: 'Material', relic: 'Reliquia', jewel: 'Joya', key: 'Llave', quest: 'Objeto de misión', coin: 'Moneda', gold: 'Oro', container: 'Saco de oro', weapon: 'Arma', shield: 'Escudo', tool: 'Herramienta', blueprint: 'Plano', food: 'Comida', bag: 'Mochila' } as Record<string, string>)[c] ?? c;
}

interface SlotProps {
  stack: ItemStack | null;
  loc: Loc;
  lootId?: string;
  equipment?: Equipment;
  mode?: InvMode;
  selected?: boolean;
  placeholderIcon?: string;
  label?: string;
  onSelect?: (loc: Loc) => void;
  onQuick?: (loc: Loc, stack: ItemStack) => void;
  onAlt?: (loc: Loc, stack: ItemStack) => void;
  /** Al tocar una casilla VACÍA (sirve para «toca el objeto y luego toca dónde va»). */
  onEmpty?: (loc: Loc) => void;
  /** Casilla grande (armas). */
  big?: boolean;
  /** Hay un objeto elegido esperando destino: las casillas vacías se marcan como posibles destinos. */
  awaiting?: boolean;
  /** Posición en la rejilla (columna y fila, desde 1) y tamaño en casillas (objetos grandes: 2×2). */
  cell?: { col: number; row: number; w: number; h: number };
  /** Objeto elegido esperando destino (ranuras de equipo: se ilumina la suya). */
  movingItemId?: string;
  /** Marcado para vender. */
  marked?: boolean;
  /** Fase 6: esta casilla entra en el hueco que ocuparía el objeto arrastrado (cabe o no). */
  fit?: 'ok' | 'bad';
}

// Último tipo de puntero usado (para no tratar «mantener pulsado» en táctil como clic derecho)
/** Resalta unos objetos en las rejillas visibles (aviso «Tienes comida en la mochila»). Avisa también para enseñar la mochila. */
export function highlightItems(ids: string[]) {
  window.dispatchEvent(new CustomEvent('gv-hint-items', { detail: ids }));
}
function useItemHint(itemId: string | undefined): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!itemId) return;
    let t = 0;
    const h = (e: Event) => { if ((e as CustomEvent<string[]>).detail.includes(itemId)) { setOn(true); window.clearTimeout(t); t = window.setTimeout(() => setOn(false), 3200); } };
    window.addEventListener('gv-hint-items', h);
    return () => { window.removeEventListener('gv-hint-items', h); window.clearTimeout(t); };
  }, [itemId]);
  return on;
}

let lastPointer = 'mouse';
if (typeof window !== 'undefined') window.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType; }, true);

/** 04/12 (escritorio con ratón): clic derecho abre la ficha grande por la derecha; la muestra <DeskSheet /> (Lobby y mazmorra). */
export type DeskSheetReq = { loc: Loc; mode: InvMode; lootId?: string } | null;
export const openDeskSheet = (r: DeskSheetReq) => window.dispatchEvent(new CustomEvent('gv:desk-sheet', { detail: r }));
/** Doble clic en escritorio: usar, comer o equipar; en una ranura de equipo, quitar. */
function deskUse(loc: Loc, stack: ItemStack) {
  if (loc.kind === 'equip') return actions.unequip(loc);
  const d = getItem(stack.itemId);
  if (d.slot) return actions.quickEquip(loc);
  if (d.category === 'blueprint') return actions.learnBlueprint(loc); // 21/12: doble clic aprende el plano
  if (d.use) return actions.useItem(loc);
}

/** 04/12: ventanita al pasar el ratón: a la derecha de la casilla si cabe; si no, a la izquierda. En vertical, sin salirse de la pantalla. */
export function TipBox({ at, children }: { at: DOMRect; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const w = el.offsetWidth, h = el.offsetHeight, M = 8, W = window.innerWidth, H = window.innerHeight;
    const left = at.right + M + w <= W - M ? at.right + M : at.left - M - w >= M ? at.left - M - w : Math.max(M, Math.min(W - w - M, at.left));
    const top = Math.max(M, Math.min(H - h - M, at.top));
    setPos({ left, top });
  }, [at]);
  return <div ref={ref} className="fixed z-[100] pointer-events-none" style={{ left: pos?.left ?? -9999, top: pos?.top ?? 0, visibility: pos ? 'visible' : 'hidden' }}>{children}</div>;
}

/** 04/12: de dónde vino la última acción alternativa (Shift + clic mueve; clic derecho, en el Alijo de escritorio, equipa o usa). */
let altVia: 'shift' | 'context' = 'shift';
export const lastAltVia = () => altVia;

export function ItemSlot({ stack, loc, lootId, equipment, mode, selected, placeholderIcon, label, onSelect, onQuick, onAlt, onEmpty, big, cell, movingItemId, marked, fit }: SlotProps) {
  const [tip, setTip] = useState<DOMRect | null>(null);
  const rarity = stack ? RARITY_INFO[stackRarity(stack, getItem(stack.itemId))] : null;
  const who = useGame((s) => s.profile?.character);
  const sdef = stack ? getItem(stack.itemId) : null;
  const tooHigh = !!(sdef?.slot && who && sdef.levelReq && who.level < sdef.levelReq);
  const wrongClass = !!(sdef?.slot && who && sdef.classes && !sdef.classes.includes(who.classId));
  const eqNow = useGame((s) => s.profile?.equipment);
  const upgrade = !!stack && loc.kind === 'grid' && !!sdef?.slot && isUpgrade(stack, eqNow, who);
  const testId = loc.kind === 'equip' ? `slot-equip-${loc.slot}` : `slot-${loc.container}-${loc.index}`;
  // Venta por oficio: iniciales de quien lo compra (en el Bastión) y, en la venta, apagado lo que este mercader no compra
  const refuge = useGame((s) => s.profile?.refuge);
  const refugeProfile = useGame((s) => s.profile);
  const activeVendor = useGame((s) => s.activeVendor);
  const shelf = loc.kind === 'grid' && (loc.container === 'backpack' || loc.container === 'stash' || loc.container === 'shared');
  const buyer = stack && shelf && (mode === 'lobby' || mode === 'merchant') && !isCoins(stack) && sellable(stack.itemId) ? whoBuys(refugeProfile ?? { refuge }, stack.itemId) : null;
  const noBuy = !!stack && mode === 'merchant' && shelf && !!activeVendor && (loc.container === 'shared' || !!stack.locked || buyer !== activeVendor);
  const filt = useContext(SellFilter);
  const filtered = !!stack && !!filt && shelf && !filt(stack);
  // Seguro por bajada: sello en lo asegurado (solo mientras dura la bajada)
  const insured = useGame((s) => s.expedition?.insured);
  // 04/12: en el Bastión, el sello también marca las piezas puestas con el seguro ya pagado
  const paidIns = useGame((s) => !s.expedition && !!stack && !!s.profile?.insuredPaid?.some((x) => x.uid === stack.uid));
  const layoutNow = useLayout();
  const deskMouse = layoutNow === 'desktop' && lastPointer !== 'touch';
  const sealScale = layoutNow === 'phone' ? 1 : 2; // 04/12: iconos de esquina (14 px; 7 en móvil)
  const dropRaw = JSON.stringify({ type: 'loc', loc, lootId });
  const drag = useDrag();
  const over = !!drag && !drag.back && drag.over === dropRaw;
  const dragging = !!drag && !drag.back && JSON.stringify(drag.from) === JSON.stringify(loc);
  // Ranuras de equipo: al mover un objeto (arrastrándolo o elegido), solo se ilumina la ranura donde encaja; las demás se apagan
  const moving = drag && !drag.back && !drag.held ? drag.itemId : drag?.held ? undefined : movingItemId;
  const fits = loc.kind === 'equip' && !!moving ? getItem(moving).slot === loc.slot : null;
  const hinted = useItemHint(loc.kind === 'grid' && loc.container === 'backpack' ? stack?.itemId : undefined);
  return (
    <div
      data-testid={testId}
      data-item={stack?.itemId ?? ''}
      className={`slot ${big ? 'slot-big' : ''} ${over ? 'drag-over' : ''} ${selected && !dragging ? 'selected' : ''} ${dragging ? 'is-lifted' : ''} ${marked ? 'is-marked' : ''} ${fits === true ? 'drop-ok' : fits === false ? 'drop-dim' : ''} ${fit ? 'fit-' + fit : ''} ${hinted ? 'slot-hint' : ''} ${noBuy ? 'slot-nobuy' : ''} ${filtered ? 'slot-filtered' : ''} ${stack && (insured?.includes(stack.uid) || paidIns) ? 'slot-ins' : ''}`}
      style={{
        ...(rarity ? { borderColor: rarity.color + 'aa', boxShadow: `inset 0 0 0 1px #07060a, inset 0 0 14px ${rarity.color}33` } : {}),
        ...(cell ? { gridColumn: `${cell.col} / span ${cell.w}`, gridRow: `${cell.row} / span ${cell.h}` } : {}),
        ...(cell && (cell.w > 1 || cell.h > 1) ? { width: `calc(var(--slot) * ${cell.w} + ${(cell.w - 1) * 4}px)`, height: `calc(var(--slot) * ${cell.h} + ${(cell.h - 1) * 4}px)` } : {}),
      }}
      data-drop={dropRaw}
      onPointerDown={(e) => { if (stack) { setTip(null); startPointerDrag(e, loc, stack.itemId, lootId, stackSize(stack), stack.uid); } }}
      onClick={(e) => {
        if (dragJustEnded()) return;
        // 04/12: Ctrl + clic protege o desprotege (mochila, almacén y compartido, en el Bastión)
        if (stack && (e.ctrlKey || e.metaKey) && mode !== 'dungeon' && loc.kind === 'grid' && (loc.container === 'backpack' || loc.container === 'stash' || loc.container === 'shared')) { actions.toggleLock(loc); return; }
        if (stack && e.shiftKey && onAlt) { altVia = 'shift'; onAlt(loc, stack); return; }
        if (stack) onSelect?.(loc); else onEmpty?.(loc);
      }}
      onDoubleClick={() => {
        if (!stack || dragJustEnded()) return;
        if (deskMouse && !(loc.kind === 'grid' && loc.container === 'loot') && mode !== 'merchant') { setTip(null); deskUse(loc, stack); return; }
        onQuick?.(loc, stack);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        // En táctil, mantener pulsado es para arrastrar: no hace la acción del clic derecho
        if (stack && deskMouse && mode === 'dungeon') return; // 05/12: en la mazmorra (escritorio) el clic derecho no abre nada
        if (stack && deskMouse) { setTip(null); openDeskSheet({ loc, mode: mode ?? 'lobby', lootId }); return; }
        if (stack && lastPointer !== 'touch') { altVia = 'context'; onAlt?.(loc, stack); }
      }}
      onPointerEnter={(e) => {
        // Solo con ratón: en táctil la ficha del objeto sustituye a esta ventanita
        if (!stack || e.pointerType !== 'mouse') return;
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        setTip(r);
      }}
      onPointerLeave={() => setTip(null)}
      title={!stack && label ? label : undefined}
    >
      {stack ? (isCoins(stack)
        ? <img src={iconUrl(stack.qty <= 3 ? 'coins1' : stack.qty <= 7 ? 'coins2' : 'coins3', 3)} width={36} height={36} alt="Monedas de oro" className="pixelated" draggable={false} />
        : <ItemIcon itemId={stack.itemId} size={cell && Math.min(cell.w, cell.h) > 1 ? 84 : big ? 48 : 36} />) : placeholderIcon ? <img src={iconUrl(placeholderIcon, 3)} width={30} height={30} className="pixelated opacity-15" alt="" draggable={false} /> : null}
      {stack && stack.qty > 1 && <span className="qty">{stack.qty}</span>}
      {stack && (insured?.includes(stack.uid) || paidIns) && <span className="slot-seal" data-testid="slot-seal" title="Asegurada" aria-label="Asegurada"><InsGlyph scale={sealScale} /></span>}
      {stack && (() => { const w = wearLevel(stack); return w === 'ok' ? null : <span className="slot-wear" data-testid="slot-wear" data-wear={w} style={{ background: WEAR_COLOR[w], width: w === 'broken' ? '100%' : `${Math.max(8, Math.round((durability(stack) / maxDurability(stack)) * 100))}%` }} title={w === 'broken' ? 'Rota' : 'Desgastada'} />; })()}
      {stack && stack.locked && <span className="slot-lock" title="Protegido: no se vende ni se desguaza" aria-label="Protegido" data-testid="slot-lock"><LockGlyph scale={sealScale} color="#e8e2d4" /></span>}
      {marked && <span className="mark-coin" aria-label="Marcado para vender" data-testid="slot-marked" />}
      {stack && capacityOf(stack) > 0 && <span className="qty" data-testid="slot-gold" style={{ color: stack.gold ? '#f2c75a' : '#a8a29e', fontSize: cell && cell.w > 1 ? 13 : 12 }}>{stack.gold ?? 0}/{capacityOf(stack)}</span>}
      {stack && loc.kind === 'grid' && !tooHigh && !wrongClass && upgrade && <span className="slot-up" title="Mejor que lo que llevas puesto" data-testid="slot-upgrade">▲</span>}
      {stack && loc.kind === 'grid' && (tooHigh || wrongClass) && (
        <span className="absolute left-0.5 top-0 text-[10px] leading-none px-0.5 bg-black/80 text-blood" data-testid="slot-locked" title={wrongClass ? 'Tu clase no puede usarlo' : `Requiere nivel ${sdef!.levelReq}`}>
          {wrongClass ? '✕' : `Nv${sdef!.levelReq}`}
        </span>
      )}
      {tip && stack && !drag && createPortal(
        <TipBox at={tip}><ItemTooltip stack={stack} equipment={equipment} mode={mode} /></TipBox>,
        document.body,
      )}
    </div>
  );
}

export function GridView(props: {
  grid: Grid;
  container: 'backpack' | 'stash' | 'shared' | 'loot' | 'pocket';
  cols: number;
  /** Primera casilla del contenedor que se pinta (páginas del almacén: el `grid` es solo esa página). */
  offset?: number;
  lootId?: string;
  equipment?: Equipment;
  mode?: InvMode;
  selected?: Loc | null;
  onSelect?: (loc: Loc) => void;
  onQuick?: (loc: Loc, stack: ItemStack) => void;
  onAlt?: (loc: Loc, stack: ItemStack) => void;
  onEmpty?: (loc: Loc) => void;
  /** Venta: casillas marcadas para vender (contorno y moneda). */
  marked?: (loc: Loc) => boolean;
}) {
  // Fase 6: al arrastrar sobre esta rejilla, se marcan las casillas que ocuparía el objeto (verde si cabe, rojo si no)
  const drag = useDrag();
  const L0 = LAYOUTS[props.container];
  let fitCells: Set<number> | null = null, fitOk = false;
  if (drag && !drag.back && drag.over && drag.size && drag.size.w * drag.size.h > 1 && L0 && L0.cols === props.cols) {
    try {
      const o = JSON.parse(drag.over) as { type?: string; loc?: Loc };
      const off = props.offset ?? 0;
      if (o.type === 'loc' && o.loc?.kind === 'grid' && o.loc.container === props.container) {
        const k = o.loc.index - off, { w, h } = drag.size;
        if (k >= 0 && k < props.grid.length) {
          fitOk = canPlace(props.grid, L0, k, w, h, drag.uid);
          fitCells = new Set();
          const col = k % L0.cols;
          for (let y = 0; y < h; y++) for (let x = 0; x < w && col + x < L0.cols; x++) fitCells.add(k + y * L0.cols + x);
        }
      }
    } catch { /* destino que no es una casilla */ }
  }
  return (
    <div className="grid gap-1 slot-grid" style={{ gridTemplateColumns: `repeat(${props.cols}, var(--slot))` }} data-testid={`grid-${props.container}`}
      data-grid={L0 && L0.cols === props.cols && props.container !== 'pocket' ? JSON.stringify({ container: props.container, offset: props.offset ?? 0, cols: props.cols, n: props.grid.length, lootId: props.lootId }) : undefined}>
      {props.grid.map((s, k) => {
        const i = k + (props.offset ?? 0);
        // Las casillas tapadas por un objeto grande no se pintan: el objeto ocupa su hueco (2×2)
        if (isCover(s)) return null;
        const L = LAYOUTS[props.container];
        const fixed = !!L && L.cols === props.cols;
        const f = s && fixed ? stackSize(s) : { w: 1, h: 1 };
        const cell = fixed ? { col: (k % props.cols) + 1, row: Math.floor(k / props.cols) + 1, w: f.w, h: f.h } : undefined;
        const loc: Loc = { kind: 'grid', container: props.container, index: i };
        const sel = props.selected?.kind === 'grid' && props.selected.container === props.container && props.selected.index === i;
        return <ItemSlot key={i} cell={cell} stack={s} loc={loc} lootId={props.lootId} equipment={props.equipment} mode={props.mode} selected={sel} marked={props.marked?.(loc)} fit={fitCells?.has(k) ? (fitOk ? 'ok' : 'bad') : undefined} onSelect={props.onSelect} onQuick={props.onQuick} onAlt={props.onAlt} onEmpty={props.onEmpty} awaiting={!!props.selected && !!props.onEmpty} />;
      })}
    </div>
  );
}

export function EquipmentView({ equipment, portrait, selected, onSelect, onEmpty, mode, onOpen }: { /** 06/12 (móvil): doble toque abre la ficha */ onOpen?: (l: Loc) => void; equipment: Equipment; portrait: ReactNode; selected?: Loc | null; onSelect?: (l: Loc) => void; /** Tocar una ranura vacía con algo elegido: llevarlo allí. */ onEmpty?: (l: Loc) => void; mode?: InvMode }) {
  const slot = (s: EquipSlot) => (
    <div className="flex flex-col items-center gap-0.5" key={s}>
      <ItemSlot
        stack={equipment[s]}
        loc={{ kind: 'equip', slot: s }}
        equipment={equipment}
        mode={mode}
        placeholderIcon={SLOT_HINT_ICON[s]}
        label={SLOT_LABELS[s]}
        selected={selected?.kind === 'equip' && selected.slot === s}
        onSelect={onSelect}
        onEmpty={onEmpty}
        onQuick={(l) => (onOpen ? onOpen(l) : actions.unequip(l))}
        onAlt={(l) => actions.unequip(l)}
      />
      <span className="text-[10px] text-stone-300 uppercase tracking-wider">{SLOT_LABELS[s]}</span>
    </div>
  );
  const [left, right] = [EQUIP_SLOTS.slice(0, 4), EQUIP_SLOTS.slice(4)];
  return (
    <div className="flex items-center gap-3" data-testid="equipment">
      <div className="flex flex-col gap-1">{left.map(slot)}</div>
      <div className="flex-1 flex items-center justify-center min-w-[120px]">{portrait}</div>
      <div className="flex flex-col gap-1">{right.map(slot)}</div>
    </div>
  );
}

const STAT_GROUPS: [string, StatKey[]][] = [['Vitalidad', ['maxHp', 'maxMp', 'spd']], ['Ofensiva', ['atk', 'mag', 'crit']], ['Defensiva', ['def', 'res', 'eva']]];

export function StatsList({ stats, base, resourceName, grouped, eff }: { stats: Stats; base?: Stats; resourceName: string; /** Tres columnas sin título; «two»: dos columnas seguidas (inventario de la mazmorra en escritorio). */ grouped?: boolean | 'two'; /** Valores con pactos, heridas y necesidades: la diferencia sale al lado (verde «+5», rojo «(−14)»). */ eff?: Stats }) {
  if (grouped === 'two') return (
    <div className="stats-two" data-testid="stats">
      {STAT_GROUPS.flatMap(([, keys]) => keys).map((k) => {
        const pctSuf = k === 'crit' || k === 'eva' ? '%' : '';
        const d = eff ? eff[k] - stats[k] : 0;
        return (
          <div key={k} className="flex justify-between gap-2" data-stat={k}>
            <span className="text-stone-300 truncate">{k === 'maxMp' ? resourceName : STAT_LABELS[k].replace(' %', '')}</span>
            <span className="font-bold whitespace-nowrap">{stats[k]}{pctSuf}
              {d !== 0 && <span className={`stat-mod ${d > 0 ? 'text-heal' : 'text-blood'}`} data-testid={`stat-mod-${k}`}>{d > 0 ? ` +${d}` : ` (−${-d})`}</span>}</span>
          </div>
        );
      })}
    </div>
  );
  if (grouped) return (
    <div className="stats-grouped" data-testid="stats">
      {STAT_GROUPS.map(([title, keys]) => (
        <div key={title} aria-label={title}>
          {keys.map((k) => {
            const pctSuf = k === 'crit' || k === 'eva' ? '%' : '';
            const d = eff ? eff[k] - stats[k] : 0;
            return (
              <div key={k} className="flex justify-between gap-1 text-sm" data-stat={k}>
                <span className="text-stone-300 truncate">{k === 'maxMp' ? resourceName : STAT_LABELS[k].replace(' %', '')}</span>
                <span className="font-bold whitespace-nowrap">{stats[k]}{pctSuf}
                  {d !== 0 && <span className={`stat-mod ${d > 0 ? 'text-heal' : 'text-blood'}`} data-testid={`stat-mod-${k}`}>{d > 0 ? ` +${d}` : ` (−${-d})`}</span>}</span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-sm" data-testid="stats">
      {STAT_KEYS.map((k) => {
        const bonus = base ? stats[k] - base[k] : 0;
        return (
          <div key={k} className="flex justify-between" data-stat={k}>
            <span className="text-stone-300">{k === 'maxMp' ? resourceName : STAT_LABELS[k]}</span>
            <span>
              {stats[k]}
              {bonus !== 0 && <span className={bonus > 0 ? 'text-heal' : 'text-blood'}> ({bonus > 0 ? '+' : ''}{bonus})</span>}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function Bar({ value, max, color, label, testId, spend = 0 }: { value: number; max: number; color: string; label?: string; testId?: string; /** Trozo que se gastaría (se marca parpadeando al final de la barra). */ spend?: number }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const lack = spend > value;
  const spendPct = max > 0 && spend > 0 ? Math.min(pct, (Math.min(spend, value) / max) * 100) : 0;
  return (
    <div className="w-full" data-testid={testId}>
      {label && (
        <div className="flex justify-between text-xs mb-0.5">
          <span>{label}</span>
          <span>{Math.round(value)}/{max}</span>
        </div>
      )}
      <div className="bar">
        <div style={{ width: `${pct}%`, background: `linear-gradient(180deg, ${color} 0%, ${color} 55%, rgba(0,0,0,0.35) 100%)`, backgroundColor: color }} />
        {spend > 0 && (lack
          ? <span className="bar-spend lack" style={{ left: 0, width: `${pct}%` }} data-testid={testId ? `${testId}-spend` : undefined} />
          : <span className="bar-spend" style={{ left: `${pct - spendPct}%`, width: `${spendPct}%` }} data-testid={testId ? `${testId}-spend` : undefined} />)}
      </div>
    </div>
  );
}

/** Candado de 7×8 en pixel art (objeto protegido). */
/** Casillas de la mochila más grande que la tuya aún no tiene: se ven apagadas (como en la mazmorra). */
export function BagLockedCells({ used }: { used: number }) {
  const extra = Math.max(0, Math.max(...Object.values(BAG_SIZES)) - used);
  if (!extra) return null;
  return <div className="grid gap-1 slot-grid bag-locked" style={{ gridTemplateColumns: 'repeat(6, var(--slot))', marginTop: 4 }} data-testid="bag-locked">
    {Array.from({ length: extra }, (_, i) => <div key={i} className="slot slot-off" style={{ width: 'var(--slot)', height: 'var(--slot)' }} title="Consigue una mochila más grande para usar esta casilla" aria-hidden />)}
  </div>;
}

/** 03/12: candado pixelado en línea con el texto (sustituye al emoji). */
export function InlineLock() { return <span className="inline-block align-[-2px] mr-1" style={{ lineHeight: 0 }}><LockGlyph /></span>; }
export function LockGlyph({ scale = 2, color = '#e8b33a' }: { scale?: number; color?: string } = {}) {
  const R = ['..###..', '.#...#.', '.#...#.', '#######', '###.###', '###.###', '#######', '#######'];
  return <svg width={7 * scale} height={8 * scale} viewBox="0 0 7 8" shapeRendering="crispEdges" aria-hidden>{R.flatMap((r, y) => [...r].map((c, x) => c === '#' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={color} /> : null))}</svg>;
}
/** 04/12: escudo verde con marca: pieza asegurada (esquina superior izquierda de la casilla). */
export function InsGlyph({ scale = 2 }: { scale?: number } = {}) {
  // 04/12: escudo verde liso (pieza asegurada)
  const R = ['#######', '#ggggg#', '#ggggg#', '#ggggg#', '.#ggg#.', '..###..', '...#...'];
  return <svg width={7 * scale} height={7 * scale} viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden>{R.flatMap((r, y) => [...r].map((c, x) => c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={c === '#' ? '#3f8f4a' : '#7fd07f'} />))}</svg>;
}
