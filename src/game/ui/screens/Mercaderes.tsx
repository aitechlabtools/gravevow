// Bastión unificado (14/11). La pestaña Bastión enseña directamente los 8 mercaderes (2 filas de 4) con un primer plano
// de medio pecho, su lugar, el estado de su estación, la reputación y un aviso si hay algo pendiente. Al tocar uno se
// abre su pantalla: a la izquierda su retrato, su frase, lo pendiente y la reputación; arriba, sus pestañas (solo las que
// tiene: Tienda, Vender, Misiones, sus servicios y SU estación, que es una por mercader) y «◂ Bastión»; a la derecha, tu
// mochila, tus materiales o la zona de venta. La estación se reconstruye, se usa y se mejora dentro de su pestaña.
// En el móvil, el retrato y el nombre van en la misma línea que las pestañas y la tercera zona en un cajón.
import { Tri } from '../kit/Tri';
import { BAG_SIZES } from '../../../config/gold';
import { vendorMet } from '../../../core/intro';
import { InsureTab, Seal } from '../InsurePanels';
import { pendingFor } from '../../../core/insurance';
import { REFORGER } from '../../../config/insurance';
import { stationLevel } from '../../../core/crafting';
import { StashPanel } from '../StashPanel';
import { useEffect, useRef, useState, type ReactNode, useCallback } from 'react';
import { actions, toast, useGame } from '../../state/store';
import { PLACES, VENDORS, type VendorId } from '../../../core/data/vendors';
import { prepText, refugeOf, upgradeBlock } from '../../../core/refuge';
import { CotPanel, CraftPanel, RunePanel, StationDetail, UpgradeButton, StationArt, STRIP } from '../StationPanels';
import { MODULES, MODULE_ORDER, type ModuleId } from '../../../core/data/refuge';
import { stationIconUrl } from '../stationArt';
import { REP_RANKS, rankOf } from '../../../config/reputation';
import { readyQuestCount } from '../../../core/quests';
import { getItem } from '../../../core/data/items';
import { owned } from '../../../core/forge';
import type { Loc } from '../../../core/inventory';
import { GoldAmount, Modal } from '../common';
import { monsterUrl } from '../../../shared/art';
import { GridView, ItemIcon, isUpgrade, SellFilter, BagLockedCells } from '../inventory';
import { useDrag, useClearOnDrop } from '../pointerDrag';
import { useIsTouch } from '../../../shared/device';
import { buysThis, vendorSellPrice } from '../../../core/economy';
import { buyerOpen, wrongBuyerText } from '../../../core/sellRoutes';
import { pageSlice, pageStart } from '../../../core/stashPages';
import { isCover } from '../../../core/inventory';
import { isCoins } from '../../../core/gold';
import { stackRarity } from '../../../core/data/rarity';
import { RARITY_INFO } from '../../../core/data/items';
import type { ItemStack, Profile } from '../../../core/types';
import { shopStock } from '../../../core/shopRotation';
import { RepBar, ShopStock, ShopCard, VendorQuests, type VendorTarget, type VendorView, PriceTag } from '../VendorsTab';
import { ScrapCart, RepairCart, workBlock, equippedRepairKeys, type WorkAct } from '../WorkCarts';
import { InfirmaryPanel } from '../InfirmaryPanel';
import { ContractsPanel } from '../ContractsPanel';
import { ReceptionSection } from '../WorkshopPanels';
import { ItemCard } from './ItemCard';
import { SheetDrawer } from './Alijo';
import { Drawer, Panel, IconSeg } from '../kit';
import { useLayout } from '../../../config/ui';
import { sfx } from '../../audio';
import { TutDot } from '../MiniTutorial';
import { PixelIcon } from '../../../shared/community';
import { VENDOR_TAB_ICONS, BASTION_SKYLINE, TAB_ICONS, BAG_ICON, SORT_ICON, EMPTY_ICON, TRASH_ICON, MARK_ALL_ICON } from '../kit/tabIcons';
import { salvageBlock } from '../../../core/salvage';
/** Compartido: dos cofres. */
const SHARED_ICON = ['............', 'XXXXX..XXXXX', 'X...X..X...X', 'XXXXX..XXXXX', 'X.X.X..X.X.X', 'XXXXX..XXXXX', '............', '...XXXXXX...', '...X....X...', '...XXXXXX...', '...X.XX.X...', '...XXXXXX...'];

/** Orden de las tarjetas del Bastión. */
const BASTION_ORDER: VendorId[] = ['nira', 'vesper', 'garth', 'orik', 'grizk', 'brand', 'valerius', 'eldrin'];
/** La estación de cada mercader (una por mercader; el encargado está en config/stations.ts). */
export const STATION_OF = Object.fromEntries(MODULE_ORDER.map((id) => [MODULES[id].by, id])) as Partial<Record<VendorId, ModuleId>>;

const VIEW_LABEL: Record<VendorView, string> = { shop: 'Tienda', quests: 'Misiones', sell: 'Vender', repair: 'Reparar', contracts: 'Contratos', infirmary: 'Enfermería', scrap: 'Desguace', station: 'Estación', insure: 'Seguro' };

/** Las pestañas de cada mercader: solo las que tiene, y su estación al final. */
export function servicesOf(id: VendorId, p?: Profile): VendorView[] {
  const v: VendorView[] = [];
  // Seguro (24/11): con la estación del mercader reconstruida, o si te guarda piezas reforjadas
  // Una función por mercader (24/11): el seguro solo con Valerius, con alguna estación de las piezas reconstruida o piezas pendientes
  const insure = !!(p && id === 'valerius' && ([...new Set(Object.values(REFORGER).map((r) => r.station))].some((st) => stationLevel(p, st) >= 1) || pendingFor(p, id).length));
  if (VENDORS[id].stock.length) v.push('shop');
  if (VENDORS[id].buysItems) v.push('sell');
  if (id === 'grizk') v.push('contracts');
  // 03/12: sin pestaña Enfermería en Vesper: las heridas se curan en Estado
  if (id === 'brand') v.push('repair'); // Reparar solo con Brand (24/11: antes también en Nira y Orik)
  if (id === 'orik') v.push('scrap');
  if (STATION_OF[id]) v.push('station');
  if (insure) v.splice(Math.min(2, v.length), 0, 'insure');
  return v;
}

/** Lo pendiente de un mercader: misión lista, estación que ya se puede reconstruir o mejora pagable. */
function pendingOf(p: Profile, id: VendorId): { kind: 'quest' | 'rebuild' | 'upgrade' | 'reforge'; text: string } | null {
  if (pendingFor(p, id).length) return { kind: 'reforge', text: 'Pieza reforjada' };
  if (readyQuestCount(p, id) > 0) return { kind: 'quest', text: 'Misión lista' };
  const st = STATION_OF[id];
  if (!st) return null;
  const lvl = refugeOf(p)[st];
  if (lvl < 3 && !upgradeBlock(p, st)) return lvl < 1 ? { kind: 'rebuild', text: 'Reconstruir' } : { kind: 'upgrade', text: '▲ Mejora' };
  return null;
}

export function Mercaderes({ target, onConsumed, onQuests }: { target: VendorTarget | null; onConsumed: () => void; onQuests?: (v: VendorId) => void }) {
  const [open, setOpen] = useState<VendorTarget | null>(target);
  useEffect(() => { if (target) { setOpen(target); onConsumed(); } }, [target]); // eslint-disable-line react-hooks/exhaustive-deps
  const goTo = (vendor: VendorId, view: VendorView) => setOpen({ vendor, view });
  return open
    ? <VendorInterior key={`${open.vendor}-${open.view}`} vendor={open.vendor} initial={open.view} onBack={() => { setOpen(null); sfx('click'); }} onGo={goTo} onQuests={onQuests} />
    : <BastionGrid onTalk={(vendor) => { setOpen({ vendor, view: servicesOf(vendor)[0] }); sfx('click'); }} />;
}

/** El Bastión: los 8 mercaderes en dos filas de 4, llenando la pantalla. */
function BastionGrid({ onTalk }: { onTalk: (v: VendorId) => void }) {
  const profile = useGame((s) => s.profile)!;
  const phone = useLayout() === 'phone';
  // La presentación de los mercaderes sale después de la bienvenida del intendente (que también pasa por aquí)
  // (o el personaje ya está asentado: tras «Reiniciar mini tutoriales» la bienvenida no vuelve y el «!» del Bastión se quedaba fijo)
  const welcomed = useGame((s) => !!s.tutorials?.seen.includes('bienvenida')) || profile.tutorialSeen.lobby;
  useEffect(() => { if (welcomed) actions.tutorialEvent('bastion:merchants'); }, [welcomed]);
  const [reception, setReception] = useState(false);
  const recN = (profile.reception ?? []).length;
  const prep = prepText(profile.prep);
  return (
    <div className="h-full flex flex-col min-h-0" style={{ padding: '0 max(var(--pad), env(safe-area-inset-right)) var(--pad) max(var(--pad), env(safe-area-inset-left))', gap: 'var(--gap)' }} data-testid="screen-merchants">
      {!phone && (
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 shrink-0">
          <h2 className="font-display text-parchment tracking-[0.1em] text-[clamp(20px,1.7vw,32px)]">El Bastión de Ceniza</h2>
          <span className="text-[15px] text-stone-400">Toca a un mercader para hablar, comerciar y usar su estación.</span>
          <span className="ml-auto flex flex-wrap items-center gap-2" data-testid="refuge-prep">
            <span className="text-[14px] text-stone-300" data-testid="prep-text">Preparación: {prep.length ? prep.join(' · ') : 'ninguna'}</span>
            {recN > 0 && <button className="btn btn-gold text-xs" style={{ minHeight: 44 }} onClick={() => { setReception(true); sfx('click'); }} data-testid="btn-reception">Recepción ({recN})</button>}
          </span>
        </div>
      )}
      <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gridTemplateRows: 'repeat(2, minmax(0,1fr))', gap: 'var(--gap)' }} data-testid="vendor-list">
        {BASTION_ORDER.map((id) => <VendorTile key={id} id={id} onTalk={onTalk} />)}
      </div>
      {phone && recN > 0 && <button className="btn btn-gold text-xs shrink-0 self-end" style={{ minHeight: 44 }} onClick={() => { setReception(true); sfx('click'); }} data-testid="btn-reception">Recepción ({recN})</button>}
      {reception && recN > 0 && (
        <Modal onClose={() => setReception(false)} testId="reception-modal">
          <ReceptionSection />
          <button className="btn mt-3" style={{ minHeight: 44 }} onClick={() => setReception(false)}>Cerrar</button>
        </Modal>
      )}
    </div>
  );
}

/** Primer plano de medio pecho: el sprite del mercader (20 × 26) recortado por la cabeza y el pecho, a la mayor escala
 *  entera que quepa en el hueco. Si un día hay retratos dibujados a mano, sustituyen a este recorte. */
function Bust({ sprite }: { sprite: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(4);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const fit = () => { const r = el.getBoundingClientRect(); setScale(Math.max(1, Math.floor(Math.min((r.width - 8) / 20, (r.height - 4) / 16)))); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="vbust" aria-hidden>
      <img src={monsterUrl(sprite, scale)} className="pixelated" alt="" draggable={false} style={{ width: 20 * scale, height: 26 * scale, marginTop: scale }} />
    </div>
  );
}

function VendorTile({ id, onTalk }: { id: VendorId; onTalk: (v: VendorId) => void }) {
  const profile = useGame((s) => s.profile)!;
  const phone = useLayout() === 'phone';
  const v = VENDORS[id];
  const rep = profile.reputation[id] ?? 0;
  const st = STATION_OF[id];
  const lvl = st ? refugeOf(profile)[st] : 0;
  const pend = pendingOf(profile, id);
  const status = st ? `${MODULES[st].name} · ${lvl < 1 ? 'En ruinas' : `Nv ${lvl}/3`}` : '';
  // 21/12 (progresión): aún no te lo han presentado: silueta y quién te lo presentará
  if (!vendorMet(profile, id)) {
    return (
      <div className="panel vtile vtile-unknown text-left" data-testid={`vendor-${id}`} data-unknown aria-label="Mercader sin conocer">
        <span className="vtile-name font-display text-stone-500" data-testid={`vendor-card-${id}`}>¿?</span>
        <span className="vtile-port vtile-shadow"><Bust sprite={v.sprite} /></span>
      </div>
    );
  }
  return (
    <button type="button" className="panel vtile text-left" onClick={() => onTalk(id)} data-testid={`vendor-${id}`}>
      <span className="vtile-name font-display relative" data-testid={`vendor-card-${id}`}>{v.name}</span>
      <span className="vtile-port">
        <Bust sprite={v.sprite} />
        {/* 22/12: el «!» va en la esquina del retrato; sobre el nombre pisaba la primera letra */}
        <TutDot testId={`vendor-card-${id}`} inset />
        {pend && phone && <span className={`vtile-pend ${pend.kind === 'upgrade' || pend.kind === 'reforge' ? 'gold' : ''}`} data-testid={`vendor-pending-${id}`}>{pend.kind === 'reforge' ? <span className="inline-flex items-center gap-1"><Seal scale={1} title={pend.text} />{phone ? '' : pend.text}</span> : <>{pend.kind === 'upgrade' ? (phone ? '▲' : pend.text) : <>{'●'}{phone ? '' : ` ${pend.text}`}</>}</>}</span>}
      </span>
      <span className="vtile-info">
        {st && <img src={stationIconUrl(st, lvl < 1)} className="pixelated shrink-0" alt="" draggable={false} style={{ width: phone ? 20 : 40, height: phone ? 26 : 52 }} />}
        <span className="min-w-0">
          <span className="block text-gold uppercase tracking-[0.12em] text-[13px] [@media(max-height:520px)]:text-[12px] truncate" data-testid={`vendor-place-${id}`}>{PLACES[v.place].name}</span>
          {!phone && st && <span className="block text-[14px] text-stone-300 truncate" data-testid={`vendor-station-${id}`}>{status}</span>}
        </span>
        {pend && !phone && <span className={`vtile-pend in-info ${pend.kind === 'upgrade' || pend.kind === 'reforge' ? 'gold' : ''}`} data-testid={`vendor-pending-${id}`}>{pend.kind === 'reforge' ? <span className="inline-flex items-center gap-1"><Seal scale={1} title={pend.text} />{phone ? '' : pend.text}</span> : <>{pend.kind === 'upgrade' ? (phone ? '▲' : pend.text) : <>{'●'}{phone ? '' : ` ${pend.text}`}</>}</>}</span>}
      </span>
      <span className="vtile-rep"><RepBar rep={rep} /></span>
    </button>
  );
}

/** La estación de un mercader dentro de su pestaña: reconstruirla (en ruinas), usarla y mejorarla. */
function StationTab({ id, onGo, extraTop }: { id: ModuleId; onGo: (v: VendorId, x: VendorView) => void; extraTop?: ReactNode }) {
  const profile = useGame((s) => s.profile)!;
  const lvl = refugeOf(profile)[id];
  const [detail, setDetail] = useState(false);
  const stLayout = useLayout();
  const [runes, setRunes] = useState(false);
  useEffect(() => { actions.tutorialEvent('bastion:station'); }, []);
  if (lvl < 1 || detail) {
    return (
      <div className="flex flex-col gap-2" data-testid="station-panel">{lvl < 1 && <span hidden data-testid={`craft-locked-${id}`} />}
        {detail && <div><button className="btn font-display tracking-[0.1em] uppercase" style={{ minHeight: 44 }} onClick={() => { setDetail(false); sfx('click'); }} data-testid="detail-back"><Tri dir="left" />Volver</button></div>}
        <StationDetail id={id} onUse={() => setDetail(false)} onGo={onGo}>{lvl >= 1 && <Panel title="Tus materiales" className="min-h-0 h-full" bodyClassName="overflow-y-auto scroll-thin flex flex-col"><Materials /></Panel>}</StationDetail>
      </div>
    );
  }
  const up = <UpgradeButton id={id} onOpen={() => setDetail(true)} />;
  if (id === 'cot') return <div data-testid="station-panel"><StationDetail id={id} onGo={onGo}><CotPanel /></StationDetail></div>;
  if (id === 'alchemy' && runes) return <div data-testid="station-panel"><RunePanel onBack={() => setRunes(false)} extra={up} /></div>;
  const runeBtn = id === 'alchemy' && lvl >= 3
    ? <button className="btn btn-gold text-xs font-display" style={{ minHeight: 44 }} onClick={() => { setRunes(true); sfx('click'); }} data-testid="runic-runes">Grabar runas</button> : null;
  return (
    <div className="flex flex-col gap-2" data-testid="station-panel">{lvl < 1 && <span hidden data-testid={`craft-locked-${id}`} />}
      {extraTop}
      <StationDetail id={id} onGo={onGo}>
        <div className={`grid ${stLayout !== 'phone' ? 'h-full' : 'items-start'}`} style={{ gridTemplateColumns: 'minmax(0,1fr)', gap: 'var(--gap)' }}>
          <CraftPanel station={id} extra={runeBtn} />
        </div>
      </StationDetail>
    </div>
  );
}

function VendorInterior({ vendor, initial, onBack, onGo, onQuests }: { vendor: VendorId; initial: VendorView; onBack: () => void; onGo: (v: VendorId, x: VendorView) => void; onQuests?: (v: VendorId) => void }) {
  const profile = useGame((s) => s.profile)!;
  const layout = useLayout();
  const phone = layout === 'phone';
  const tabs = servicesOf(vendor, profile);
  // Con piezas reforjadas esperando, se entra directo en «Seguro» para recogerlas
  const [view, setView] = useState<VendorView>(tabs.includes('insure') && pendingFor(profile, vendor).length ? 'insure' : tabs.includes(initial) ? initial : tabs[0]);
  const [sel, setSel] = useState<Loc | null>(null);
  useEffect(() => { actions.tutorialEvent(`vendor:${vendor}`); }, [vendor]);
  useClearOnDrop(useCallback(() => setSel(null), []));
  const [marks, setMarks] = useState<string[]>([]);
  const [cardLoc, setCardLoc] = useState<Loc | null>(null);
  const [shopSel, setShopSel] = useState<string | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const side_tabs = true;
  const v = VENDORS[vendor];
  const st = STATION_OF[vendor];
  const rep = profile.reputation[vendor] ?? 0;
  const discount = REP_RANKS[rankOf(rep)].discount;
  const [mercOpen, setMercOpen] = useState(false); // 04/12: ficha abierta → la pestaña Contratos se desmarca y al pulsarla vuelve a la cuadrícula
  const go = (x: VendorView) => { setView(x); setSel(null); setMarks([]); setMercOpen(false); sfx('click'); };
  // Quién compra al vender (Grizk solo joyas y tesoros, y paga mejor)
  // 03/12: el comprador solo cuenta en Vender (en Desguace y Reparar no se atenúa lo que no compra)
  useEffect(() => { actions.setActiveVendor(view === 'sell' ? vendor : null); return () => actions.setActiveVendor(null); }, [vendor, view]);
  // 24/12: la lista de «Recomprar» dura mientras sigas con el mercader, aunque cambies de pestaña
  useEffect(() => () => actions.clearBuyback(), [vendor]);
  // Tocar la cesta de Desguace o Reparar con un objeto elegido lo marca (como en Vender)
  const dropProps = { 'data-drop': SELL_DROP, onClick: (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    if (!sel || sel.kind !== 'grid' || (view !== 'scrap' && view !== 'repair')) return;
    const k = markKey(sel); const c = sel.container;
    const g = c === 'backpack' || c === 'stash' ? profile[c][sel.index] : null;
    if (!k || !g) return;
    const why = workBlock(view, g, c); if (why) { sfx('error'); toast(why, 'info'); return; }
    sfx('click'); if (!marks.includes(k)) setMarks([...marks, k]); setSel(null);
  } };
  const label = (x: VendorView) => (x === 'station' && st ? MODULES[st].name : VIEW_LABEL[x]);
  const ready = readyQuestCount(profile, vendor);
  const pend = pendingOf(profile, vendor);
  // 02/12: sin aviso de encargos dentro del mercader: las misiones se miran en la pestaña Misiones

  const center: ReactNode =
    view === 'shop' ? <ShopStock vid={vendor} sel={shopSel ?? (phone ? null : shopStock(profile, vendor)[0] ?? null)} onSel={(id) => { setShopSel(id); sfx('click'); }} onOpen={phone ? (id) => { setShopSel(id); setShopOpen(true); } : undefined} />
      : view === 'quests' ? <VendorQuests vendor={vendor} />
        : view === 'station' && st ? <StationTab id={st} onGo={onGo} />
          : view === 'insure' ? <InsureTab vendor={vendor} />
          : view === 'repair' || view === 'scrap' ? <SellGrids key={view} act={view} onOpen={phone ? (l) => setCardLoc(l) : undefined} sel={sel} setSel={setSel} marks={marks} setMarks={setMarks} vendor={vendor} sale={view === 'scrap' ? <ScrapCart marks={marks} setMarks={setMarks} small={phone} dropProps={dropProps} /> : <RepairCart marks={marks} setMarks={setMarks} small={phone} dropProps={dropProps} />} />
            : view === 'infirmary' ? <InfirmaryPanel />
              : view === 'contracts' ? <ContractsPanel open={mercOpen} setOpen={setMercOpen} />
                  : <SellGrids sel={sel} setSel={setSel} marks={marks} setMarks={setMarks} vendor={vendor} onOpen={(l) => setCardLoc(l)} sale={<SalePanel vendor={vendor} marks={marks} setMarks={setMarks} onSold={() => setSel(null)} sel={sel} setSel={setSel} />} />;
  const crafting = (view === 'station' && st !== 'cot' && !(st && refugeOf(profile)[st] < 1)) || view === 'scrap'; // 02/12: en ruinas, los materiales ya salen en los requisitos
  const side: ReactNode = view === 'sell'
    ? <Panel className="min-h-0 h-full" bodyClassName="flex flex-col min-h-0" testId="sale-panel">
        <SalePanel vendor={vendor} marks={marks} setMarks={setMarks} onSold={() => setSel(null)} sel={sel} setSel={setSel} />
      </Panel>
    : view === 'shop'
      // 02/12: en la tienda solo la ficha, a todo el alto (la mochila se mira en el Alijo)
      ? <Panel title="Ficha" className="min-h-0 h-full" bodyClassName="flex flex-col overflow-y-auto scroll-thin" testId="shop-card-panel"><ShopCard vid={vendor} itemId={shopSel ?? shopStock(profile, vendor)[0] ?? null} /></Panel>
    : crafting
      ? <Panel title="Tus materiales" className="min-h-0 h-full" bodyClassName="overflow-y-auto scroll-thin flex flex-col"><Materials /></Panel>
      : null; // 05/12: la columna «Tu mochila» ya no se usa (03/12) y se ha borrado

  const tabBar = (
    <div className={`vtabs-col ${phone ? '' : 'vtabs-icons'}`} role="tablist" aria-orientation={side_tabs ? 'vertical' : 'horizontal'} data-testid="vendor-tabs">
      {tabs.map((x) => { const on = view === x && !(x === 'contracts' && mercOpen); return (
        <button key={x} type="button" role="tab" aria-selected={on} className={on ? 'on' : ''} onClick={() => go(x)} data-testid={`vendor-view-${x}`} title={label(x)} aria-label={label(x)}>
          <PixelIcon rows={VENDOR_TAB_ICONS[x]} size={24} color={on ? '#1a1206' : 'currentColor'} /><span className="vtab-lbl">{label(x)}</span>{x === 'quests' && ready > 0 && <span className="vtab-dot" aria-label="Misión lista">●</span>}
          {x === 'insure' && pend?.kind === 'reforge' && <span className="vtab-dot gold" aria-label={pend.text}>●</span>}{x === 'station' && pend && pend.kind !== 'quest' && pend.kind !== 'reforge' && <span className={`vtab-dot ${pend.kind === 'upgrade' ? 'gold' : ''}`} aria-label={pend.text}>{pend.kind === 'upgrade' ? '▲' : '●'}</span>}
        </button>
      ); })}
    </div>
  );
  // 03/12 (prueba): en la estación, la imagen de la estación sustituye al busto del mercader
  const swap = view === 'station' && !!st && STRIP.has(st) && refugeOf(profile)[st] >= 1;
  const backBtn = <button type="button" className="btn vback" onClick={onBack} data-testid="vendor-back"><Tri dir="left" />Bastión</button>;
  // 03/12: sin recuadro «Pendiente»; basta el punto de la pestaña
  const left = (
    <div className="min-h-0 flex flex-col overflow-y-auto scroll-thin" style={{ gap: 'var(--gap)' }} data-testid="vendor-panel">
      <div className="panel vtile vcard shrink-0" style={{ height: layout === 'tablet' ? 300 : 'clamp(220px, 36vh, 380px)', cursor: 'default' }}>
        <span className="vtile-name font-display" data-testid="vendor-name">{swap ? MODULES[st!].name : v.name}</span>
        <span className="vtile-port">{swap ? <span className="flex items-center justify-center w-full h-full" data-testid="vendor-station-art"><StationArt id={st!} scale={layout === 'desktop' ? 5 : 4} badge={false} /></span> : <Bust sprite={v.sprite} />}</span>
        {swap ? <span className="vtile-info"><span className="min-w-0 w-full flex flex-col gap-1"><span className="block text-gold uppercase tracking-[0.12em] text-[13px]">{v.name}</span></span>{pend?.kind === 'upgrade' && <span className="vtile-pend in-info gold" data-testid="vendor-side-pend">▲ Mejora</span>}</span> : <span className="vtile-info">
          {st && <img src={stationIconUrl(st, refugeOf(profile)[st] < 1)} className="pixelated shrink-0" alt="" draggable={false} style={{ width: 40, height: 52 }} />}
          <span className="min-w-0">
            <span className="block text-gold uppercase tracking-[0.12em] text-[13px] truncate">{PLACES[v.place].name}</span>
            <span className="block text-[14px] text-stone-300 leading-snug">{st ? `${MODULES[st].name} · ${refugeOf(profile)[st] < 1 ? 'En ruinas' : `Nv ${refugeOf(profile)[st]}/3`}` : v.role}</span>
          </span>
          {pend && pend.kind !== 'quest' && <span className={`vtile-pend in-info ${pend.kind === 'upgrade' || pend.kind === 'reforge' ? 'gold' : ''}`} data-testid="vendor-side-pend">{pend.kind === 'reforge' ? <Seal scale={1} title={pend.text} /> : pend.kind === 'upgrade' ? '▲ Mejora' : '●'}</span>}
        </span>}
        <span className="vtile-rep"><RepBar rep={rep} />{discount > 0 && <span className="block text-[13px] text-heal mt-0.5">{Math.round(discount * 100)} % de descuento</span>}</span>
      </div>
      {tabBar}
      {/* 02/12: volver, como un botón compacto al pie */}
      <button type="button" className="btn vback-compact flex-1" onClick={onBack} data-testid="vendor-back"><PixelIcon rows={BASTION_SKYLINE} size={24} color="currentColor" /><span>{layout === "tablet" ? "Bastión" : "Volver al Bastión"}</span></button>
    </div>
  );
  // 02/12: en Vender (escritorio y tableta) la venta y la mochila/almacén van en dos paneles separados
  // 20/12: aviso pequeño de encargos listos; se cobran en Misiones
  const notice = ready > 0 && onQuests ? <button type="button" className="vq-note" onClick={() => { onQuests(vendor); sfx('click'); }} data-testid="vendor-quests-link"><span>{v.name} tiene {ready} {ready === 1 ? 'encargo listo' : 'encargos listos'}</span><b>Misiones<Tri /></b></button> : null;
  const centerN: ReactNode = notice ? <>{notice}{center}</> : center;
  const main = (view === 'sell' || view === 'scrap' || view === 'repair') && !phone ? <div className="min-h-0 flex-1 flex flex-col" data-testid={`vendor-main-${view}`}>{centerN}</div>
    : <Panel className="min-h-0 flex-1" bodyClassName={`overflow-y-auto scroll-thin ${view === 'sell' || view === 'scrap' || view === 'repair' ? 'flex flex-col' : ''}`} testId={`vendor-main-${view}`}>{centerN}</Panel>;
  const pad = { padding: '0 max(var(--pad), env(safe-area-inset-right)) var(--pad) max(var(--pad), env(safe-area-inset-left))', gap: 'var(--gap)' } as const;

  // Móvil: el cajón lateral solo para vender y para fabricar; la mochila se mira en el Alijo
  const drawer = false; // 03/12: en móvil, Vender también va en dos columnas (cesta | mochila y almacén)
  if (phone) {
    return (
      <div className="h-full flex flex-col relative min-h-0" style={{ ...pad, paddingRight: drawer ? 'calc(max(var(--pad), env(safe-area-inset-right)) + 40px)' : 'max(var(--pad), env(safe-area-inset-right))' }} data-testid="vendor-interior">
        <div className="flex-1 min-h-0 grid" style={{ gridTemplateColumns: '150px minmax(0,1fr)', gap: 'var(--gap)' }}>
          <div className="min-h-0 flex flex-col overflow-hidden" style={{ gap: 6 }} data-testid="vendor-panel">
            {/* 04/12: retrato del mercader con su nombre debajo, ocupando el hueco; Bastión del mismo alto que las pestañas */}
            <div className="panel flex-1 flex flex-col min-h-0 overflow-hidden" data-testid="vendor-head">
              <div className="relative flex-1 min-h-0">{swap ? <span className="absolute inset-0 flex items-center justify-center overflow-hidden" data-testid="vendor-station-art"><StationArt id={st!} scale={2} badge={false} /></span> : <Bust sprite={v.sprite} />}{pend?.kind === 'upgrade' && <span className="vhead-up" aria-label="Mejora disponible" data-testid="vendor-head-up">▲</span>}</div>
              <span className="font-display text-parchment text-[14px] leading-tight text-center px-1 py-1 truncate shrink-0" style={{ borderTop: "2px solid var(--color-stone-600)" }} data-testid="vendor-name">{swap ? MODULES[st!].name : v.name}</span>
            </div>
            {tabBar}
            {<button type="button" className="btn vback-compact shrink-0" style={{ minHeight: 48 }} onClick={onBack} data-testid="vendor-back"><PixelIcon rows={BASTION_SKYLINE} size={24} color="currentColor" /><span>Bastión</span></button>}
          </div>
          {main}
        </div>
        {/* 06/12: como en el Alijo, tocar elige y doble toque abre la ficha en el cajón lateral */}
        <SheetDrawer open={view === 'shop' && shopOpen && !!shopSel} onClose={() => setShopOpen(false)}><div className="flex flex-col gap-3" data-testid="shop-card-overlay"><ShopCard vid={vendor} itemId={shopSel} /></div></SheetDrawer>
        <SheetDrawer open={(view === 'sell' || view === 'scrap' || view === 'repair') && !!cardLoc} onClose={() => setCardLoc(null)}>{cardLoc && <div data-testid="sale-inspect"><ItemCard loc={cardLoc} mode="merchant" onClear={() => setCardLoc(null)} compact={phone} work={view === 'scrap' || view === 'repair' ? { block: workBlockAt(profile, view, cardLoc) } : undefined} inBasket={!!markKey(cardLoc) && marks.includes(markKey(cardLoc)!)} onBasket={() => { const k = markKey(cardLoc); if (!k) return; sfx('click'); setMarks((m) => m.includes(k) ? m : [...m, k]); setCardLoc(null); }} /></div>}</SheetDrawer>
        {drawer && <Drawer label={crafting ? 'Materiales' : view === 'sell' ? (marks.length ? `Vender (${marks.length})` : 'A vender') : 'Mochila'} side="right" testId="vendor-side">{side}</Drawer>}
      </div>
    );
  }
  const sideW = layout === 'tablet' ? 260 : 320;
  const noSide = view !== 'shop'; // 04/12: la tienda sí lleva su ficha a la derecha. 03/12: como en Nira, ningún mercader lleva columna de mochila ni de materiales: todo el ancho para su pestaña
  return (
    <div className="h-full grid" style={{ ...pad, gridTemplateColumns: noSide ? `${layout === 'tablet' ? 220 : 300}px minmax(0,1fr)` : `${layout === 'tablet' ? 220 : 300}px minmax(0,1fr) ${sideW}px` }} data-testid="vendor-interior">
      {left}
      <div className="min-h-0 flex flex-col" style={{ gap: 'var(--gap)' }}>{side_tabs ? null : <div className="flex items-center gap-2 shrink-0">{backBtn}{tabBar}</div>}{main}</div>
      {!noSide && <div className="min-h-0">{side}</div>}
      <SheetDrawer open={view === 'sell' && !!cardLoc} onClose={() => setCardLoc(null)}>{cardLoc && <div data-testid="sale-inspect"><ItemCard loc={cardLoc} mode="merchant" onClear={() => setCardLoc(null)} compact={phone} inBasket={!!markKey(cardLoc) && marks.includes(markKey(cardLoc)!)} onBasket={() => { const k = markKey(cardLoc); if (!k) return; sfx('click'); setMarks((m) => m.includes(k) ? m : [...m, k]); setCardLoc(null); }} /></div>}</SheetDrawer>
    </div>
  );
}

/** Vender (rediseño 24/11): pestañas Mochila · Almacén · Compartido, barra de filtros y selección rápida.
 *  Tocar un objeto lo marca para vender (y enseña su ficha a la derecha); doble clic lo vende al momento.
 *  Los filtros solo apagan casillas: nada cambia de sitio. Lo marcado se recuerda al cambiar de pestaña o página. */
/** 06/12: por qué no se puede llevar a la cesta del taller (null = sí se puede). */
const workBlockAt = (p: Profile, act: 'scrap' | 'repair', l: Loc): string | null => {
  if (l.kind !== 'grid') return 'Lo que llevas puesto se marca desde la cesta.';
  const g = l.container === 'shared' ? p.shared?.[l.index] : l.container === 'backpack' || l.container === 'stash' ? p[l.container][l.index] : null;
  return g ? workBlock(act, g, l.container) : null;
};
const markKey = (l: Loc) => (l.kind === 'grid' && (l.container === 'backpack' || l.container === 'stash') ? `${l.container}:${l.index}` : null);
type SellTab = 'backpack' | 'stash' | 'shared';
type Kind = 'all' | 'weapon' | 'armor' | 'jewel' | 'consumable' | 'material' | 'other';
const KIND_LABEL: Record<Kind, string> = { all: 'Todo tipo', weapon: 'Armas', armor: 'Armaduras', jewel: 'Joyas y tesoros', consumable: 'Consumibles', material: 'Materiales', other: 'Otros' };
const kindOf = (itemId: string): Kind => {
  const c = getItem(itemId).category;
  return c === 'weapon' ? 'weapon' : ['shield', 'helmet', 'armor', 'gloves', 'boots'].includes(c) ? 'armor' : ['ring', 'amulet', 'jewel', 'relic', 'key'].includes(c) ? 'jewel'
    : c === 'potion' ? 'consumable' : c === 'material' ? 'material' : 'other';
};
const RAR_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;
/** ¿Se puede marcar para vender a este mercader? (null = sí; si no, el motivo). */
function sellBlock(p: Profile, vendor: VendorId, st: ItemStack, container: string): string | null {
  if (isCoins(st)) return 'Las monedas ya son oro.';
  if ((st.gold ?? 0) > 0) return 'Vacía el saco antes de venderlo.';
  if (getItem(st.itemId).recruit) return 'Es equipo de recluta: no se vende.';
  if (container === 'shared') return 'Lo del Compartido no se vende: pásalo antes a tu almacén.';
  if (st.locked) return 'Está protegido: quítale el candado para venderlo.';
  if (!buysThis(vendor, st.itemId, p)) return wrongBuyerText(VENDORS[vendor].name, p, st.itemId);
  if (vendorSellPrice(vendor, st.itemId, st) <= 0) return 'No vale nada: nadie te lo compra.';
  return null;
}

function SellGrids({ act = 'sell', sel, setSel, marks, setMarks, vendor, sale, onOpen }: { /** 03/12: misma pantalla para vender, desguazar y reparar */ act?: WorkAct; sel: Loc | null; setSel: (l: Loc | null) => void; marks: string[]; setMarks: (m: string[] | ((m: string[]) => string[])) => void; vendor: VendorId; /** 02/12 (escritorio y tableta): zona de venta a la izquierda; mochila y almacén a la derecha como en Estado. */ sale?: ReactNode; /** 02/12: doble clic o doble toque abre la ficha en el cajón lateral. */ onOpen?: (l: Loc) => void }) {
  const profile = useGame((s) => s.profile)!;
  const stashPage = useGame((s) => s.stashPage);
  const layout = useLayout();
  const touchy = useIsTouch();
  const [tab, setTab] = useState<SellTab>('backpack');
  const blockOf = (st: ItemStack, container: string) => (act === 'sell' ? sellBlock(profile, vendor, st, container) : workBlock(act, st, container));
  const [rar, setRar] = useState<string>('all');
  const [kind, setKind] = useState<Kind>('all');
  const pass = (st: ItemStack) => (rar === 'all' || stackRarity(st, getItem(st.itemId)) === rar) && (kind === 'all' || kindOf(st.itemId) === kind);
  const filtering = rar !== 'all' || kind !== 'all';
  const quick = (l: Loc) => {
    if (l.kind !== 'grid') return;
    const g = l.container === 'backpack' || l.container === 'stash' || l.container === 'shared' ? (l.container === 'shared' ? profile.shared : profile[l.container])?.[l.index] : null;
    const why = g && blockOf(g, l.container);
    if (why) { sfx('error'); toast(why, 'info'); return; }
    if (act !== 'sell') { const k = markKey(l); if (k) { sfx('click'); setMarks((m) => (m.includes(k) ? m : [...m, k])); } return; }
    if (l.container === 'backpack' || l.container === 'stash') { actions.sell(l.container, l.index, true); setMarks((m) => m.filter((k) => k !== markKey(l))); }
  };
  // 02/12: tocar o hacer clic solo elige el objeto; se marca arrastrándolo a «A vender» o tocando después la zona de venta
  const toggle = (l: Loc) => { setSel(l); sfx('click'); };
  const open = (l: Loc) => { setSel(l); onOpen ? onOpen(l) : quick(l); };
  // 06/12 (móvil, como en el Alijo): con un objeto elegido, tocar una casilla vacía lo lleva allí
  const onEmpty = layout === 'phone' ? (l: Loc) => { if (!sel) return; actions.transfer(sel, l); setSel(null); } : undefined;
  // Soltar un objeto arrastrado sobre la zona de venta lo marca
  useEffect(() => {
    const h = (e: Event) => { const l = (e as CustomEvent<Loc>).detail; setSel(l);
      if (l.kind !== 'grid') return;
      const g = l.container === 'shared' ? profile.shared?.[l.index] : l.container === 'backpack' || l.container === 'stash' ? profile[l.container][l.index] : null;
      const why = g && blockOf(g, l.container);
      if (why) { sfx('error'); toast(why, 'info'); return; }
      const k = markKey(l); if (k) setMarks((m) => (m.includes(k) ? m : [...m, k])); };
    window.addEventListener('cr-drop-sell', h); return () => window.removeEventListener('cr-drop-sell', h);
  }, [setMarks, setSel, profile, vendor, act]); // eslint-disable-line react-hooks/exhaustive-deps
  const isMarked = (l: Loc) => { const k = markKey(l); return !!k && marks.includes(k); };
  // Selección rápida: solo lo de la pestaña abierta (en el almacén, la página abierta) y lo que pasa el filtro
  const scopeIdx = (): { container: 'backpack' | 'stash'; idx: number[] } | null => {
    if (tab === 'backpack') return { container: 'backpack', idx: profile.backpack.map((_, i) => i) };
    if (tab === 'stash' && stashPage !== 'shared') { const s = pageStart(stashPage); return { container: 'stash', idx: pageSlice(profile.stash, stashPage).map((_, i) => s + i) }; }
    return null;
  };
  const keysFor = (pred: (st: ItemStack) => boolean) => {
    const sc = scopeIdx(); if (!sc) return [];
    return sc.idx.filter((i) => { const st = profile[sc.container][i]; return !!st && !isCover(st) && !blockOf(st, sc.container) && (act !== 'scrap' || !salvageBlock(st)) && pass(st) && pred(st); }).map((i) => `${sc.container}:${i}`);
  };
  // 03/12: marcar solo añade; para quitar marcas está la papelera
  // 11/12: en el Desguace, «Marcar todo» solo marca lo que se puede desguazar (lo de solo destruir, a mano)
  const pick = (pred: (st: ItemStack) => boolean) => {
    // en Reparar, «Marcar todo» suma también lo que llevas puesto
    const ks = [...keysFor(pred), ...(act === 'repair' ? equippedRepairKeys(profile) : [])]; sfx('click');
    if (!ks.length) { toast('No hay nada que marcar aquí.', 'info'); return; }
    setMarks((m) => [...new Set([...m, ...ks])]);
  };
  const scope = tab === 'backpack' ? 'mochila' : 'esta página';
  const goTab = (t: SellTab) => { sfx('click'); setTab(t); if (t === 'shared') actions.setStashPage('shared'); else if (t === 'stash' && stashPage === 'shared') actions.setStashPage(0); };
  const H = sale || touchy ? 44 : 36;
  const colRef = useRef<HTMLDivElement | null>(null);
  const [stSlot, setStSlot] = useState<number | null>(null);
  const [colW, setColW] = useState(0);
  const bagRef = useRef<HTMLDivElement | null>(null);
  const [bagH, setBagH] = useState(0);
  useEffect(() => { const el = bagRef.current; if (!el || typeof ResizeObserver === 'undefined') return; const ro = new ResizeObserver(([e]) => setBagH(e.contentRect.height)); ro.observe(el); return () => ro.disconnect(); });
  useEffect(() => { const el = colRef.current; if (!el || typeof ResizeObserver === 'undefined') return; const ro = new ResizeObserver(([e]) => setColW(e.contentRect.width)); ro.observe(el); return () => ro.disconnect(); });
  const bagUsed = profile.backpack.some((x) => !!x && !isCover(x));
  const ib = { width: 44, minWidth: 44, minHeight: 44, padding: 0 };
  // 03/12: en táctil, mantener pulsado un icono muestra su nombre (y no lo activa)
  const holdT = useRef<number | null>(null); const held = useRef(false);
  const hold = (label: string) => ({
    onPointerDown: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') return; held.current = false; holdT.current = window.setTimeout(() => { held.current = true; toast(label, 'info'); }, 450); },
    onPointerUp: () => { if (holdT.current) window.clearTimeout(holdT.current); },
    onPointerLeave: () => { if (holdT.current) window.clearTimeout(holdT.current); },
    onClickCapture: (e: React.MouseEvent) => { if (held.current) { held.current = false; e.stopPropagation(); e.preventDefault(); } },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  // 02/12: filtros y selección rápida con textos cortos; Limpiar como icono de papelera
  const tools = (
    <div className="flex flex-wrap items-center shrink-0 sell-tools" style={{ gap: 6 }} data-testid="sell-tools">
      <div className="flex flex-1" style={{ gap: 6, minWidth: 120 }}>
            <select className="btn text-sm flex-1 min-w-0 !pl-2 !pr-3" style={{ minHeight: H, minWidth: 0 }} value={rar} onChange={(e) => setRar(e.target.value)} data-testid="filter-rarity" aria-label="Filtrar por rareza">
        <option value="all">Rareza</option>{RAR_ORDER.map((r) => <option key={r} value={r}>{RARITY_INFO[r].name}</option>)}
      </select>
      <select className="btn text-sm flex-1 min-w-0 !pl-2 !pr-3" style={{ minHeight: H, minWidth: 0 }} value={kind} onChange={(e) => setKind(e.target.value as Kind)} data-testid="filter-kind" aria-label="Filtrar por tipo">
        {(Object.keys(KIND_LABEL) as Kind[]).map((k) => <option key={k} value={k}>{k === 'all' ? 'Tipo' : KIND_LABEL[k]}</option>)}
      </select>
      </div>
      <div className="flex shrink-0 ml-auto" style={{ gap: 6 }}>
      {tab !== 'shared' && <>
        <button className="btn icon-btn shrink-0" style={ib} onClick={() => pick(() => true)} data-testid="mark-all" {...hold('Marcar todo')} aria-label="Marcar todo" title={`Marcar todo lo que compra ${VENDORS[vendor].name} (${scope})`}><PixelIcon rows={MARK_ALL_ICON} size={20} color="currentColor" /></button>
      </>}
      <button className="btn icon-btn shrink-0" style={ib} disabled={!marks.length} onClick={() => { sfx('click'); setMarks([]); }} data-testid="mark-none" {...hold('Vaciar selección')} aria-label="Vaciar selección" title="Vaciar selección: quita todas las marcas (no destruye nada)"><PixelIcon rows={TRASH_ICON} size={18} color="currentColor" /></button>
    </div>
</div>
  );
  if (sale) {
    // 02/12: dos columnas. Izquierda: filtros, selección rápida y zona «A vender». Derecha: el selector de Estado (iconos) y la cuadrícula.
    // como en Estado: el almacén manda (su casilla medida o estimada) y la mochila ocupa el mismo ancho que sus 8 columnas
    const stS = stSlot ?? (colW ? Math.max(24, Math.min(80, Math.floor((colW - (touchy ? 76 : 84)) / 8))) : 52);
    const blockW = stS * 8 + 28;
    const bagW = Math.min(Math.floor((blockW - 20) / 6), colW ? Math.floor((colW - 26) / 6) : 999);
    // 23/12: la mochila cabe sin desplazar: primero se encoge la casilla (hasta 34, o 40 en táctil) y, si no basta, se quitan las casillas apagadas
    const own = Math.ceil(profile.backpack.length / 6), all = Math.max(own, Math.ceil(Math.max(...Object.values(BAG_SIZES)) / 6)), minS = Math.min(bagW, touchy ? 40 : 34);
    const byH = (n: number) => (bagH ? Math.floor((bagH - (n - 1) * 4 - 24) / n) : 999);
    const showLocked = byH(all) >= minS;
    const bagSlot = Math.max(minS, Math.min(bagW, byH(showLocked ? all : own)));
    return (
      <SellFilter.Provider value={filtering ? pass : null}>
        <div className="grid min-h-0 flex-1" style={{ gridTemplateColumns: layout === 'desktop' ? 'minmax(0,1fr) minmax(0,620px)' : 'minmax(0,1fr) minmax(0,1fr)', gap: 'var(--gap)' }} data-testid="sell-grids">
          <Panel className="min-h-0" bodyClassName="flex flex-col min-h-0" testId="sell-sale-panel">
            <div className="flex flex-col min-h-0 flex-1" style={{ gap: 8 }}>
              {tools}
              <div className="flex-1 min-h-0 flex flex-col">{sale}</div>
            </div>
          </Panel>
          <Panel className="min-h-0" bodyClassName="flex flex-col min-h-0" testId="sell-items-panel">
          <div ref={colRef} className="flex flex-col min-h-0 flex-1 sell-center" style={{ gap: 8 }}>
            <div className="flex items-center gap-1.5 shrink-0" style={{ width: blockW, maxWidth: '100%', margin: '0 auto' }} data-testid="sell-tabs">
              <IconSeg options={[{ id: 'backpack' as SellTab, label: 'Mochila', icon: BAG_ICON }, { id: 'stash' as SellTab, label: 'Almacén', icon: TAB_ICONS.stash }, ...(profile.shared && act === 'sell' ? [{ id: 'shared' as SellTab, label: 'Compartido', icon: SHARED_ICON }] : [])]} value={tab} onChange={goTab} testId="sell-src" />
              <span className="flex-1" />
              {tab === 'backpack' && <button className="btn icon-btn shrink-0" style={{ width: 44, minWidth: 44, minHeight: 44, padding: 0 }} onClick={() => { sfx('click'); actions.emptyBackpack(); }} disabled={!bagUsed} data-testid="sell-empty-backpack" aria-label="Vaciar la mochila" title="Vaciar: pasa todo lo de la mochila al almacén"><PixelIcon rows={EMPTY_ICON} size={24} color="currentColor" /></button>}
              {tab !== 'shared' && <button className="btn icon-btn shrink-0" style={{ width: 44, minWidth: 44, minHeight: 44, padding: 0 }} onClick={() => { const k = tab === 'backpack' ? 'backpack' : 'stash'; sfx('click'); actions.groupGold(k); actions.sortContainer(k); }} data-testid="sell-sort" aria-label="Ordenar" title="Ordenar: agrupa el oro en sus saquitos y ordena"><PixelIcon rows={SORT_ICON} size={24} color="currentColor" /></button>}
            </div>
            <div ref={bagRef} className="flex-1 min-h-0 flex flex-col">
              {tab === 'backpack'
                ? <div className="overflow-y-auto overflow-x-hidden scroll-thin" style={{ width: blockW + 6, maxWidth: '100%', margin: '0 auto', transform: 'translateX(-3px)', ['--slot' as string]: `${bagSlot}px`, ['--slot-big' as string]: `${bagSlot}px` }}><GridView grid={profile.backpack} container="backpack" cols={6} equipment={profile.equipment} mode="merchant" selected={sel} onSelect={toggle} onEmpty={onEmpty} onQuick={open} onAlt={quick} marked={isMarked} />{showLocked && <BagLockedCells used={profile.backpack.length} />}</div>
                : <StashPanel cols={8} mode="merchant" sel={sel} onSelect={toggle} onEmpty={onEmpty} onQuick={open} onAlt={quick} testId="sell-stash" marked={isMarked} hideShared={tab === 'stash'} onlyShared={tab === 'shared'} bare sortBelow noSort onSlot={setStSlot} />}
            </div>
            {tab === 'shared' && <p className="font-body text-[13px] text-stone-400 shrink-0 leading-snug">Lo del Compartido no se vende: pásalo antes a tu almacén.</p>}
          </div>
          </Panel>
        </div>
      </SellFilter.Provider>
    );
  }
  return (
    <SellFilter.Provider value={filtering ? pass : null}>
      <div className="flex flex-col min-h-0 flex-1 sell-center" style={{ gap: 8 }} data-testid="sell-grids">
        {/* 02/12 (móvil): el mismo selector de iconos y los mismos botones que en escritorio y tableta */}
        <div className="flex items-center gap-1.5 shrink-0" data-testid="sell-tabs">
          <IconSeg options={[{ id: 'backpack' as SellTab, label: 'Mochila', icon: BAG_ICON }, { id: 'stash' as SellTab, label: 'Almacén', icon: TAB_ICONS.stash }, ...(profile.shared && act === 'sell' ? [{ id: 'shared' as SellTab, label: 'Compartido', icon: SHARED_ICON }] : [])]} value={tab} onChange={goTab} testId="sell-src" />
          <span className="flex-1" />
          {tab === 'backpack' && <button className="btn icon-btn shrink-0" style={{ width: 44, minWidth: 44, minHeight: 44, padding: 0 }} onClick={() => { sfx('click'); actions.emptyBackpack(); }} disabled={!bagUsed} data-testid="sell-empty-backpack" aria-label="Vaciar la mochila" title="Vaciar: pasa todo lo de la mochila al almacén"><PixelIcon rows={EMPTY_ICON} size={24} color="currentColor" /></button>}
          {tab !== 'shared' && <button className="btn icon-btn shrink-0" style={{ width: 44, minWidth: 44, minHeight: 44, padding: 0 }} onClick={() => { const k = tab === 'backpack' ? 'backpack' : 'stash'; sfx('click'); actions.groupGold(k); actions.sortContainer(k); }} data-testid="sell-sort" aria-label="Ordenar" title="Ordenar"><PixelIcon rows={SORT_ICON} size={24} color="currentColor" /></button>}
        </div>
        {tools}
        <div className="flex-1 min-h-0 flex flex-col">
          {tab === 'backpack' && (
            <div className="flex flex-col min-h-0 overflow-y-auto scroll-thin items-center">
              <GridView grid={profile.backpack} container="backpack" cols={6} equipment={profile.equipment} mode="merchant" selected={sel} onSelect={toggle} onEmpty={onEmpty} onQuick={open} onAlt={quick} marked={isMarked} />
            </div>
          )}
          {tab !== 'backpack' && <StashPanel cols={8} mode="merchant" sel={sel} onSelect={toggle} onEmpty={onEmpty} onQuick={open} onAlt={quick} testId="sell-stash" marked={isMarked} hideShared={tab === 'stash'} onlyShared={tab === 'shared'} fill />}
        </div>
        {tab === 'shared' && <p className="font-body text-[13px] text-stone-400 shrink-0 leading-snug">Lo del Compartido no se vende: pásalo antes a tu almacén.</p>}
      </div>
    </SellFilter.Provider>
  );
}

/** Zona de venta: lo marcado (cantidad elegible en las pilas), la ficha del objeto, y abajo, siempre a la vista, el total y el botón. */
function SalePanel({ vendor, marks, setMarks, onSold, sel, setSel }: { vendor: VendorId; marks: string[]; setMarks: (m: string[]) => void; onSold: () => void; sel: Loc | null; setSel: (l: Loc | null) => void }) {
  const profile = useGame((s) => s.profile)!;
  const buyback = useGame((s) => s.buyback);
  const [confirm, setConfirm] = useState(false);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [pop, setPop] = useState<{ n: number; k: number } | null>(null);
  const small = useLayout() === 'phone';
  const drag = useDrag();
  const over = !!drag && !drag.back && drag.over === SELL_DROP;
  const rows = marks.map((k) => {
    const [container, i] = k.split(':') as ['backpack' | 'stash', string];
    const st = profile[container][Number(i)];
    if (!st || isCover(st) || sellBlock(profile, vendor, st, container)) return null;
    const n = Math.max(1, Math.min(st.qty, qty[k] ?? st.qty));
    return { k, container, index: Number(i), st, n, unit: vendorSellPrice(vendor, st.itemId, st), price: vendorSellPrice(vendor, st.itemId, st) * n };
  }).filter((x): x is NonNullable<typeof x> => !!x);
  const total = rows.reduce((t, r) => t + r.price, 0);
  const risky = rows.filter((r) => ['epic', 'legendary'].includes(stackRarity(r.st, getItem(r.st.itemId))) || isUpgrade(r.st, profile.equipment, profile.character));
  const setN = (k: string, max: number, v: number) => setQty((q) => ({ ...q, [k]: Math.max(1, Math.min(max, Math.floor(v) || 1)) }));
  const doSell = () => {
    const got = actions.sellMany(rows.map((r) => ({ container: r.container, index: r.index, qty: r.n < r.st.qty ? r.n : undefined })), true);
    setMarks([]); setQty({}); setConfirm(false); onSold();
    if (got > 0) setPop({ n: got, k: Date.now() });
  };
  useEffect(() => { if (!pop) return; const t = window.setTimeout(() => setPop(null), 900); return () => window.clearTimeout(t); }, [pop]);
  return (
    <div className="flex flex-col min-h-0 h-full" data-testid="sale-zone">
      <div className={`flex items-center justify-between gap-2 shrink-0 ${small || rows.length > 1 ? 'mb-2' : ''}`}>
        <span className="sr-only" data-testid="sale-title">A vender{rows.length ? ` · ${rows.length}` : ''}</span>
      </div>
      <div className={`sell-drop border-2 border-dashed border-stone-700 p-2 min-h-[64px] flex-1 overflow-y-auto scroll-thin ${over ? 'drag-over' : ''}`} style={{ flexBasis: 0 }} data-drop={SELL_DROP} onClick={(e) => {
        if ((e.target as HTMLElement).closest('button')) return; // 24/12: quitar, cambiar cantidad o recomprar no marcan de paso lo elegido
        // 02/12: con un objeto elegido, tocar la zona de venta lo marca (como mover en el resto del juego)
        if (!sel || sel.kind !== 'grid') return;
        const k = markKey(sel); const c = sel.container;
        const st = c === 'backpack' || c === 'stash' ? profile[c][sel.index] : null;
        if (!k || !st) return;
        const why = sellBlock(profile, vendor, st, c);
        if (why) { sfx('error'); toast(why, 'info'); return; }
        sfx('click'); if (!marks.includes(k)) setMarks([...marks, k]); setSel(null);
      }} data-testid="sell-drop">
        {rows.length ? (
          <ul className="text-[14px]" data-testid="sale-rows">{rows.map((r) => (
            <li key={r.k} className={`sale-row ${small ? 'flex-wrap' : ''} ${sel && markKey(sel) === r.k ? 'on' : ''}`} data-testid="sale-row">
              <button className={`flex items-center flex-1 min-w-0 text-left ${small ? 'gap-2' : 'gap-3 text-[17px]'}`} style={{ minHeight: small ? 36 : 56 }} onClick={() => setSel({ kind: 'grid', container: r.container, index: r.index })}>
                <ItemIcon itemId={r.st.itemId} size={small ? 24 : 40} />
                <span className="flex-1 truncate" style={{ color: RARITY_INFO[stackRarity(r.st, getItem(r.st.itemId))].color, fontSize: small ? undefined : 17 }}>{getItem(r.st.itemId).name}</span>
              </button>
              {r.st.qty > 1 && (
                <span className={`flex items-center shrink-0 ${small ? 'w-full justify-end order-last' : ''}`} data-testid="sale-qty">
                  <button className="qbtn" onClick={() => setN(r.k, r.st.qty, r.n - 1)} aria-label="Una menos" disabled={r.n <= 1}>−</button>
                  <span className="qin inline-flex items-center justify-center" aria-label="Unidades" data-testid="sale-qty-input">{r.n}</span>
                  <button className="qbtn" onClick={() => setN(r.k, r.st.qty, r.n + 1)} aria-label="Una más" disabled={r.n >= r.st.qty}>+</button>
                </span>
              )}
              <span className="shrink-0" style={{ minWidth: 44, textAlign: 'right' }}><PriceTag value={r.price} /></span>
              <button className="qbtn x" style={small ? undefined : { width: 44, height: 44, fontSize: 18 }} onClick={() => setMarks(marks.filter((x) => x !== r.k))} aria-label="Quitar de la venta" data-testid="sale-remove">✕</button>
            </li>))}</ul>
        ) : !buyerOpen(profile, vendor)
          ? <p className="text-[14px] text-center py-3" style={{ color: '#e0a060' }} data-testid="sell-closed">{VENDORS[vendor].name} aún no compra: reconstruye su estación. Mientras, lo compra Nira en El Mercado.</p>
          : !(small && buyback.length > 0) && <p className="text-[13px] text-stone-400 italic text-center py-3">Toca un objeto y luego toca aquí, o arrástralo.</p>}
        {buyback.length > 0 && (
          <div className={small && !rows.length ? '' : 'mt-3 pt-2 border-t border-stone-800'} data-testid="buyback">{/* 24/12: en móvil, recién vendido, la lista se ve sin desplazarse */}
            <div className="text-[12px] tracking-[0.15em] uppercase text-stone-400 mb-1">Recomprar{small ? '' : ' (mientras sigas aquí)'}</div>
            {buyback.map((b, i) => (
              <button key={i} className="w-full flex items-center gap-2 text-[14px] py-1 hover:bg-[#15131a]" style={{ minHeight: 44 }} onClick={() => actions.buyBack(i)} data-testid={`buyback-${i}`}>
                <ItemIcon itemId={b.stack.itemId} size={20} /><span className="flex-1 text-left truncate">{getItem(b.stack.itemId).name}{b.stack.qty > 1 ? ` ×${b.stack.qty}` : ''}</span><span className="text-gold">↺ {b.price}</span>
              </button>))}
          </div>
        )}
      </div>
      <div className={`sale-foot shrink-0 border-t border-stone-700 relative ${small ? 'mt-1 pt-1' : 'mt-2 pt-2'}`} data-testid="sale-foot">
        {small ? (
          <div className="flex justify-end items-baseline"><span className="sr-only" data-testid="sale-after">{profile.gold + total}</span><span className="font-display text-gold text-[16px]" data-testid="sale-total">+{total} oro</span></div>
        ) : (
          <div className="flex items-end justify-end gap-3">
            <span className="sr-only" data-testid="sale-after">{profile.gold + total}</span>
            <div className="text-right"><div className="text-[12px] uppercase tracking-[0.12em] text-stone-400">Total</div><div className="font-display text-gold text-[22px] leading-none" data-testid="sale-total">+{total} oro</div></div>
          </div>
        )}
        <button className={`btn ${rows.length ? 'btn-gold' : ''} w-full font-display uppercase tracking-[0.08em] ${small ? 'mt-1' : 'mt-2'}`} style={{ minHeight: small ? 44 : 48 }} disabled={!rows.length} onClick={() => setConfirm(true)} data-testid="btn-sell-marked">Vender</button>
        {pop && <span key={pop.k} className="sale-pop" aria-live="polite" data-testid="sale-pop">+{pop.n} oro</span>}
      </div>
      {confirm && (
        <Modal onClose={() => setConfirm(false)} testId="confirm-sell">
          <h2 className="panel-title text-lg mb-2">¿Vender por <span className="text-gold">{total} oro</span>?</h2>
          {risky.length > 0 && <p className="font-body text-lg" style={{ color: '#e0a060' }}>Incluye valiosos: {risky.slice(0, 3).map((r) => getItem(r.st.itemId).name).join(', ')}{risky.length > 3 ? '…' : ''}.</p>}
          <div className="grid grid-cols-2 gap-2 mt-4"><button className="btn btn-gold" style={{ minHeight: 44 }} onClick={doSell} data-testid="btn-confirm-sell">Vender</button>
            <button className="btn" style={{ minHeight: 44 }} onClick={() => setConfirm(false)}>Cancelar</button></div>
        </Modal>
      )}
    </div>
  );
}
const SELL_DROP = JSON.stringify({ type: 'sell' });


/** Materiales de la mochila y el almacén (los que pide la forja). */
function Materials() {
  const profile = useGame((s) => s.profile)!;
  const ids = [...new Set([...profile.backpack, ...profile.stash].filter((x): x is NonNullable<typeof x> => !!x).map((x) => x.itemId).filter((id) => getItem(id).category === 'material'))];
  return (
    <>
      {ids.length ? (
        <div className="grid gap-1.5 mx-auto" style={{ gridTemplateColumns: 'repeat(4, var(--slot))', ['--slot' as string]: '64px' }} data-testid="forge-materials">
          {ids.map((id) => <div key={id} className="slot" title={getItem(id).name}><ItemIcon itemId={id} /><span className="qty">{owned(profile, id)}</span></div>)}
        </div>
      ) : <p className="font-body text-stone-400 italic">Aún no tienes materiales. Pica vetas en las mazmorras.</p>}
      <div className="flex-1" />
      <div className="panel p-3 mt-3 flex justify-between items-center"><span className="text-stone-300 text-sm">Oro</span><GoldAmount value={profile.gold} /></div>
    </>
  );
}
