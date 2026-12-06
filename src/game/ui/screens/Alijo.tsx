// Intendencia (antes «Alijo»). Vista «Equipo»: Aventurero · Equipo (equipamiento, mochila y bolsillo seguro) · Almacén.
// Vista «Estado»: heridas y necesidades con la mochila al lado; curarte con tus objetos sin pagar a Vesper.
// Mover objetos: arrastrar (ordenador), o tocar un objeto (se abre su ficha) y después tocar una casilla libre.
// En móvil no caben las tres columnas: segmentos «Equipo», «Almacén» y «Estado».
import { heldRot } from '../pointerDrag';
import { className, g } from '../../../core/gender';
import { useState, useCallback, useEffect, useRef, useLayoutEffect } from 'react';
import { actions, useGame } from '../../state/store';
import { getItem } from '../../../core/data/items';
import { isCover, LAYOUTS, type Loc } from '../../../core/inventory';
import { stackRarity } from '../../../core/data/rarity';
import { useIsTouch } from '../../../shared/device';
import { StashPanel } from '../StashPanel';
import { BAG_SIZES } from '../../../config/gold';
import { ItemIcon } from '../inventory';
import { dragJustEnded, useDrag, useClearOnDrop } from '../pointerDrag';

const BAG_DROP = JSON.stringify({ type: 'bag' });
import { Modal, useHotkey } from '../common';
import type { EquipSlot, ItemStack } from '../../../core/types';
import { CarryBar } from '../CarryBar';
import { ItemSlot, GridView, BagLockedCells, LockGlyph, SLOT_LABELS, highlightItems, compareWithEquipped, lastAltVia, type InvMode } from '../inventory';
import { PlayerSprite } from '../common';
import { Panel, Segmented, IconSeg, usePixelScale } from '../kit';
import { BodyPanel, usefulOn } from '../BodyFigure';
import { BodyMap, StatusWounds, StatusAttrs, StatusNeeds, StatusTop } from '../EstadoParts';
import type { Region } from '../../../config/anatomy';
import { NeedsPanel } from '../NeedsBars';
import { needsOf } from '../../../core/needs';
import { CureOffer, useCure } from '../CureOffer';
import { RecruitOffer } from '../RecruitOffer';
import { baseBody } from '../../state/medicalActions';
import { bodyHp } from '../../../core/anatomy';
import { useLayout } from '../../../config/ui';
import { ItemCard } from './ItemCard';
import { PixelIcon } from '../../../shared/community';
import { TAB_ICONS, VENDOR_TAB_ICONS, SORT_ICON, EMPTY_ICON, BAG_ICON } from '../kit/tabIcons';
const HELM = ['...XXXXXX...', '..XXXXXXXX..', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '.XX..XX..XX.', '.XX..XX..XX.', '.XX..XX..XX.', '.XXX.XX.XXX.', '.XXX.XX.XXX.', '.XXX....XXX.', '..XX....XX..', '............'];
/** Heridas: gota de sangre. */
const WOUNDS_ICON = ['.....XX.....', '.....XX.....', '....XXXX....', '....XXXX....', '...XXXXXX...', '..XXXXXXXX..', '..XXXXXXXX..', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '..XXXXXXXX..', '...XXXXXX...'];
const SIDE_ICONS: Record<string, string[]> = { gear: HELM, storage: TAB_ICONS.stash, status: VENDOR_TAB_ICONS.infirmary };
import { sfx } from '../../audio';
import { SkinSlot, SkinPicker } from './Atuendos';
import { HeroStats, LevelBar } from '../HeroStats';
import { SkillArc, useKit } from './Personaje';
import type { Stats } from '../../../core/types';
import { xpForNextLevel } from '../../../core/stats';

const SLOT_ICON: Record<EquipSlot, string> = { mainHand: 'sword', offHand: 'shield', helmet: 'helm', armor: 'tunic', gloves: 'gloves', boots: 'boots', ring: 'ring', amulet: 'amulet' };
const MODE: InvMode = 'lobby';

/** section «status»: el apartado Estado del menú (antes Alijo › Heridas). Sin él, el Alijo con el equipo (y el almacén en el móvil). */
export function Alijo({ onShop, section }: { onShop?: () => void; section?: 'status' }) {
  const profile = useGame((s) => s.profile)!;
  const layout = useLayout();
  const phone = layout === 'phone';
  const [sel, setSel] = useState<Loc | null>(null);
  useClearOnDrop(useCallback(() => setSel(null), []));
  const [view, setView] = useState<'gear' | 'storage' | 'status'>(section === 'status' ? 'status' : 'gear');
  const [picker, setPicker] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [phoneMode, setPhoneMode] = useState<'items' | 'hero'>('items');
  // Móvil: las casillas del bloque Equipo crecen con su ancho (de 44 a 56 px)
  const leftRef = useRef<HTMLDivElement | null>(null);
  const [leftW, setLeftW] = useState(0);
  useEffect(() => {
    const el = leftRef.current; if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setLeftW(e.contentRect.width)); ro.observe(el); return () => ro.disconnect();
  });
  const leftSlot = leftW ? Math.max(44, Math.min(56, Math.floor((leftW - 40) / 6) - 4)) : 44;
  // Escritorio estrecho (p. ej. 1366 × 768): Aventurero más estrecho y casillas del panel Equipo a 44 px para que quepan las dos columnas
  const compact = layout === 'desktop' && typeof window !== 'undefined' && window.innerWidth < 1600;
  const clear = () => setSel(null);
  const same = (a: Loc | null, b: Loc) => !!a && JSON.stringify(a) === JSON.stringify(b);

  // Tocar un objeto lo elige (o lo suelta si ya estaba elegido); tocar una casilla libre lleva allí el elegido.
  const onSelect = (l: Loc) => {
    // Con un objeto de la mochila o del almacén elegido, tocar una ranura de equipo ocupada lo equipa ahí (cambia lo puesto)
    if (sel && sel.kind === 'grid' && l.kind === 'equip') { actions.transfer(sel, l); clear(); return; }
    setSel(same(sel, l) ? null : l); sfx('click');
  };
  const onEmpty = (l: Loc) => { if (!sel) return; actions.transfer(sel, l); clear(); };
  // Doble toque o doble clic: equipar, comer o beber, o mandar al almacén
  const quickFromBag = (l: Loc, s: ItemStack) => { const d = getItem(s.itemId); (d.slot ? actions.quickEquip(l) : d.use?.kind === 'need' ? actions.eat(l) : actions.quickMove(l, 'stash')); clear(); };
  // «Tienes comida en la mochila»: si estás en Estado, vuelve a Equipo para ver la mochila resaltada
  useEffect(() => {
    const h = (e: Event) => {
      if (document.querySelector('[data-testid=alijo-backpack]')) return;
      const ids = (e as CustomEvent<string[]>).detail;
      if (section !== 'status') setView('gear'); window.setTimeout(() => highlightItems(ids), 120);
    };
    window.addEventListener('gv-hint-items', h); return () => window.removeEventListener('gv-hint-items', h);
  }, []);
  const grids = { equipment: profile.equipment, mode: MODE, selected: sel, onSelect, onEmpty };
  // Vaciar la mochila: pide confirmación solo si hay algo raro o mejor
  const touchy = useIsTouch();
  // 04/12 (solo escritorio con ratón): doble clic abre la ficha a la derecha; clic derecho equipa o usa; Shift + clic mueve; Ctrl + clic protege; R gira
  const deskMode = layout === 'desktop' && !touchy;
  const [deskSheet, setDeskSheet] = useState<Loc | null>(null);
  useClearOnDrop(useCallback(() => setDeskSheet(null), []));
  useHotkey('r', () => { if (sel && sel.kind === 'grid') actions.rotate(sel); }, deskMode && !deskSheet && !!sel && sel.kind === 'grid' && sel.container !== 'pocket');
  useEffect(() => { if (!deskMode || !deskSheet) return; const h = (e: KeyboardEvent) => { if (e.key === 'Escape' && !heldRot()) { e.stopImmediatePropagation(); e.preventDefault(); setDeskSheet(null); } }; window.addEventListener('keydown', h, true); return () => window.removeEventListener('keydown', h, true); }, [deskMode, deskSheet]);
  const openDesk = (l: Loc) => { setSel(l); setDeskSheet(l); sfx('click'); };
  const equipOrUse = (l: Loc, st: ItemStack, other: 'stash' | 'backpack') => { const d = getItem(st.itemId); if (d.slot) actions.quickEquip(l); else if (d.use?.kind === 'need') actions.eat(l); else actions.quickMove(l, other); clear(); };
  const altFor = (other: 'stash' | 'backpack') => (l: Loc, st: ItemStack) => { if (deskMode && lastAltVia() === 'context') equipOrUse(l, st, other); else { actions.quickMove(l, other); clear(); } };
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const bagItems = profile.backpack.filter((x): x is ItemStack => !!x && !isCover(x));
  const bagUsed = bagItems.length > 0;
  const valuable = bagItems.filter((x) => ['rare', 'epic', 'legendary'].includes(stackRarity(x, getItem(x.itemId))));
  const askEmpty = () => { sfx('click'); actions.emptyBackpack(); clear(); }; // 05/12: sin confirmación
  const emptyModal = confirmEmpty && (
    <Modal onClose={() => setConfirmEmpty(false)} testId="confirm-empty">
      <h2 className="panel-title text-lg mb-2">¿Vaciar la mochila?</h2>
      <p className="font-body text-lg">Todo pasa al almacén, también {valuable.length === 1 ? 'un objeto valioso' : `${valuable.length} objetos valiosos`}: {valuable.slice(0, 3).map((x) => getItem(x.itemId).name).join(', ')}{valuable.length > 3 ? '…' : ''}.</p>
      <p className="text-sm text-stone-400 mt-1">El equipo puesto y el bolsillo seguro no se tocan.</p>
      <div className="flex gap-2 mt-4"><button className="btn btn-gold" style={{ minHeight: 44 }} onClick={() => { actions.emptyBackpack(); setConfirmEmpty(false); clear(); }} data-testid="btn-confirm-empty">Vaciar</button>
        <button className="btn" style={{ minHeight: 44 }} onClick={() => setConfirmEmpty(false)}>Cancelar</button></div>
    </Modal>
  );

  const pickerModal = <>{picker && <SkinPicker onClose={() => setPicker(false)} onShop={onShop} />}{emptyModal}</>;
  const backpack = (
    <div data-testid="alijo-backpack" style={{ width: 'calc(var(--slot) * 6 + 26px)', maxWidth: '100%' }}>
      <GridView grid={profile.backpack} container="backpack" cols={6} {...grids} onQuick={(l, st) => deskMode ? openDesk(l) : quickFromBag(l, st)} onAlt={altFor('stash')} /><BagLockedCells used={profile.backpack.length} />
    </div>
  );
  const pocket = (
    <div className="mt-3" data-testid="alijo-pocket">
      <div className="flex items-center gap-3"><GridView grid={profile.pocket} container="pocket" cols={3} {...grids} onQuick={(l) => { actions.quickMove(l, 'backpack'); clear(); }} /><span className="pocket-lock text-gold" title="Bolsillo seguro: no se pierde al morir" aria-label="Bolsillo seguro" data-testid="pocket-gold"><LockGlyph /></span></div>
    </div>
  );
  // El almacén tiene 8 columnas en todos los formatos (los objetos de 2×2 necesitan la misma forma siempre)
  const selStack = sel?.kind === 'grid' ? (() => { const gr = sel.container === 'shared' ? profile.shared : sel.container === 'backpack' || sel.container === 'stash' || sel.container === 'pocket' ? profile[sel.container] : null; return gr?.[sel.index] ?? null; })() : null;
  const cmp = selStack ? compareWithEquipped(selStack, profile.equipment) : null;
  const preview = cmp ? Object.fromEntries(cmp.diffs) as Partial<Record<keyof Stats, number>> : undefined;
  const stashCols = LAYOUTS.stash.cols; // debe coincidir con la lógica (8): con otro número los objetos grandes se pintan 1×1 y la página parece medio vacía
  // 02/12: en la vista Equipo (escritorio y tableta) la mochila usa el mismo tamaño de casilla que el almacén; el panel Equipo desplaza si no cabe
  const [stSlot, setStSlot] = useState<number | null>(null);
  const [eqFit, setEqFit] = useState<number | null>(null);
  const eqScroll = useRef<HTMLDivElement | null>(null);
  useEffect(() => { const r = () => setEqFit(null); window.addEventListener('resize', r); return () => window.removeEventListener('resize', r); }, []);
  useEffect(() => {
    const el = eqScroll.current; if (!el || typeof ResizeObserver === 'undefined') return;
    const fit = () => {
      const cur = parseFloat(el.style.getPropertyValue('--slot')) || 0; if (!cur) return;
      const over = el.scrollHeight - el.clientHeight;
      // el panel tiene unas 11 filas de casilla de alto (muñeco, mochila y bolsillo)
      if (over > 1) setEqFit(Math.floor(cur - over / 11 - 0.5));
    };
    const ro = new ResizeObserver(fit); ro.observe(el); if (el.firstElementChild) ro.observe(el.firstElementChild); fit();
    return () => ro.disconnect();
  });
  const storage = (
    <StashPanel cols={stashCols} ptitle={!phone} onSlot={setStSlot} sel={sel} onSelect={onSelect} onEmpty={onEmpty}
      onQuick={(l, st) => { if (deskMode) { openDesk(l); return; } if (getItem(st.itemId).use?.kind === 'need') actions.eat(l); else actions.quickMove(l, 'backpack'); clear(); }} onAlt={altFor('backpack')} />
  );
  const deskDrawer = <SheetDrawer open={deskMode && !!deskSheet} onClose={() => setDeskSheet(null)}>{deskSheet && <ItemCard loc={deskSheet} mode={MODE} onClear={() => { setDeskSheet(null); clear(); }} stacked />}</SheetDrawer>;
  const card = <ItemCard loc={sel} mode={MODE} onClear={clear} compact={phone} stacked={(phone && view !== 'status') || (!phone && view === 'gear')} />;
  const status = <StatusView withNeeds={phone} />;
  const [src, setSrc] = useState<'backpack' | 'stash'>('backpack');
  // 05/12: la mochila de Estado ocupa justo el ancho útil (sin pasarse bajo la barra ni scroll lateral)
  const bagBox = useRef<HTMLDivElement>(null);
  const [bagFit, setBagFit] = useState(56);
  useLayoutEffect(() => {
    const el = bagBox.current; if (!el) return;
    const fit = () => { const gr = el.querySelector('.slot-grid'); const cs = gr ? getComputedStyle(gr) : null; const gap = cs ? parseFloat(cs.columnGap) || 4 : 4;
      const pad = cs ? parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) : 0;
      const w = Math.floor((el.clientWidth - pad - 5 * gap) / 6); if (w > 0) setBagFit(Math.min(72, w)); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, [src]);
  const [phoneStat, setPhoneStat] = useState<'body' | 'attrs' | 'wounds'>('body');
  // ESTADO (escritorio): la mochila llena el ancho de su columna, como el almacén (casillas de hasta 80 px)
  const rightRef = useRef<HTMLDivElement | null>(null);
  const [rightW, setRightW] = useState(0);
  useEffect(() => {
    const el = rightRef.current; if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setRightW(e.contentRect.width)); ro.observe(el); return () => ro.disconnect();
  });
  // 02/12: la mochila de Estado usa el mismo tamaño de casilla que el almacén (el medido, o el que tendría), centrada como él
  // las casillas de la mochila (6 columnas) llenan el mismo ancho que las 8 del almacén
  const bagSlot = stSlot ?? (rightW ? Math.max(36, Math.min(layout === "desktop" ? 80 : 60, Math.floor((rightW - (touchy ? 76 : 84)) / 8))) : 56);
  const bagCell = Math.floor((bagSlot * 8 + 28 - 20) / 6);
  const drag = useDrag();
  // Soltar una cura sobre el cuerpo (escritorio): sale de la casilla de origen, sea mochila o almacén
  useEffect(() => {
    if (section !== 'status') return;
    const f = (e: Event) => { const { region, from } = (e as CustomEvent<{ region: Region; from?: Loc }>).detail; if (from) { actions.cureFrom(from, region); setSel(null); } };
    window.addEventListener('cr-drop-body', f); return () => window.removeEventListener('cr-drop-body', f);
  }, [layout, section]);

  if (phone && section !== 'status') {
    // Móvil (25/11, v4): un selector vertical de iconos y dos bloques iguales. Baúl (por defecto): equipo y mochila | almacén. Casco: personaje en su arco | atributos.
    // Tocar elige (y otro toque en una casilla lo mueve); doble toque abre la ficha en un cajón a la derecha.
    const openSheet = (l: Loc) => { setSel(l); setSheet(true); sfx('click'); };
    const vsw = <T extends string>(opts: { id: T; label: string; icon: string[] }[], value: T, onChange: (v: T) => void, testId: string) => (
      <div className="al-vsw" role="tablist" aria-orientation="vertical" data-testid={testId}>
        {opts.map((o) => <button key={o.id} role="tab" aria-selected={o.id === value} className={o.id === value ? 'on' : ''} aria-label={o.label} title={o.label} onClick={() => { onChange(o.id); sfx('click'); }} data-testid={`seg-${o.id}`}><PixelIcon rows={o.icon} size={22} color={o.id === value ? '#1a1206' : 'currentColor'} /></button>)}
      </div>
    );
    const bagCol = (
      <div className="flex flex-col shrink-0" style={{ width: 'calc(var(--slot) * 6 + 20px)' }} data-testid="alijo-backpack">
        {/* 02/12: como en escritorio y tableta: «Mochila · n/x» con iconos, bolsillo sin recuadro y la carga al final */}
        <div className="flex items-center justify-between gap-1 mt-2" style={{ paddingLeft: 6 }}>
          <span className="al-box-t" style={{ margin: 0, color: 'var(--gold, #e8b33a)' }}>Mochila</span>
          <span className="flex items-center gap-1">
            <button className="btn icon-btn" style={{ width: 44, height: 44, minWidth: 0, padding: 0 }} onClick={askEmpty} disabled={!bagUsed} data-testid="empty-backpack" aria-label="Vaciar la mochila" title="Vaciar: pasa todo lo de la mochila al almacén"><PixelIcon rows={EMPTY_ICON} size={24} color="currentColor" /></button>
            <button className="btn icon-btn" style={{ width: 44, height: 44, minWidth: 0, padding: 0 }} onClick={() => { actions.groupGold('backpack'); actions.sortContainer('backpack'); }} data-testid="sort-backpack" aria-label="Ordenar la mochila" title="Ordenar: agrupa el oro y ordena la mochila"><PixelIcon rows={SORT_ICON} size={24} color="currentColor" /></button>
          </span>
        </div>
        <GridView grid={profile.backpack} container="backpack" cols={6} {...grids} onQuick={(l) => openSheet(l)} onAlt={(l) => { actions.quickMove(l, 'stash'); clear(); }} /><BagLockedCells used={profile.backpack.length} />
        <div className="al-box al-box-row al-pocket-flat mt-2" style={{ marginLeft: 6 }} data-testid="alijo-pocket">
          <span className="pocket-lock pocket-label text-gold" title="Bolsillo seguro: no se pierde al morir" data-testid="pocket-gold"><LockGlyph scale={3} /><span className="al-box-t pocket-word" style={{ margin: 0 }}>Bolsillo</span></span>
          <GridView grid={profile.pocket} container="pocket" cols={profile.pocket.length} {...grids} onQuick={(l) => openSheet(l)} />
        </div>
        <CarryBar className="mt-3 mb-3 carry-fit" />
      </div>
    );
    return (
      <div className="h-full flex relative overflow-hidden" style={{ padding: '0 max(var(--pad), env(safe-area-inset-right)) var(--pad) max(var(--pad), env(safe-area-inset-left))', gap: 'var(--gap)', ['--slot' as string]: '44px', ['--slot-big' as string]: '44px' }} data-testid="screen-stash">
        {vsw([{ id: 'items', label: 'Equipo y almacén', icon: SIDE_ICONS.storage }, { id: 'hero', label: g('{Aventurero|Aventurera} y atributos'), icon: SIDE_ICONS.gear }], phoneMode, setPhoneMode, 'alijo-seg')}
        {phoneMode === 'items' ? (
          <>
            <div ref={leftRef} className="panel ui-panel min-h-0 flex-1 min-w-0 flex" style={{ flexDirection: 'row', ['--slot' as string]: `${leftSlot}px`, ['--slot-big' as string]: `${leftSlot}px` }}>
              <div className="flex-1 min-h-0 overflow-y-auto scroll-thin flex justify-center px-1.5 pt-3 pb-1.5">
                <div className="flex flex-col gap-2" style={{ width: 'calc(var(--slot) * 6 + 20px)' }}>
                  <EquipDoll sel={sel} onSelect={onSelect} onEmpty={onEmpty} onDone={clear} onSkin={() => setPicker(true)} onOpen={openSheet} />
                  {bagCol}
                </div>
              </div>
            </div>
            <div className="min-h-0 flex-1 min-w-0 flex"><StashPanel cols={stashCols} bare sel={sel} onSelect={onSelect} onEmpty={onEmpty} onQuick={(l) => openSheet(l)} onAlt={(l) => { actions.quickMove(l, 'backpack'); clear(); }} /></div>
          </>
        ) : (
          <>
            <div className="panel ui-panel min-h-0 flex-1 min-w-0 flex flex-col p-1.5" data-testid="alijo-hero"><PhoneHero /></div>
            <div className="panel ui-panel min-h-0 flex-1 min-w-0 flex flex-col p-2"><div className="flex-1 min-h-0 overflow-y-auto scroll-thin pr-2 al-stats-tight stats-fill"><HeroStats preview={preview} /></div></div>
          </>
        )}
        <SheetDrawer open={sheet && !!sel} onClose={() => setSheet(false)}>{card}</SheetDrawer>
        {pickerModal}
      </div>
    );
  }

  if (phone && section === 'status') {
    // ESTADO en el móvil (27/11): selector vertical Cuerpo / Atributos · el panel elegido · mochila o almacén siempre a la vista
    const body = baseBody(profile);
    const pick = selStack && !isCover(selStack) && ['treat', 'heal'].includes(getItem(selStack.itemId).use?.kind ?? '') ? selStack.itemId : null;
    const shown = drag && !drag.lootId && ['treat', 'heal'].includes(getItem(drag.itemId).use?.kind ?? '') ? drag.itemId : pick;
    const onPart = (r: Region) => { if (pick && sel && usefulOn(body, pick, r)) { actions.cureFrom(sel, r); clear(); } };
    const pickTreat = (itemId: string) => { const i = profile.backpack.findIndex((x) => x?.itemId === itemId); if (i >= 0) { setSrc('backpack'); setSel({ kind: 'grid', container: 'backpack', index: i }); sfx('click'); } };
    const openSheet = (l: Loc) => { setSel(l); setSheet(true); sfx('click'); }; // 06/12: doble toque abre la ficha, como en el Alijo
    const mode = shown ? 'body' : phoneStat; // con una cura elegida, siempre el cuerpo
    const sortNow = () => { const c = src === 'backpack' ? 'backpack' : 'stash'; actions.groupGold(c); actions.sortContainer(c); };
    return (
      <div className="h-full flex relative overflow-hidden" style={{ padding: '0 max(var(--pad), env(safe-area-inset-right)) var(--pad) max(var(--pad), env(safe-area-inset-left))', gap: 'var(--gap)' }} data-testid="screen-estado">
        <div className="al-vsw" role="tablist" aria-orientation="vertical" data-testid="estado-seg">
          {([{ id: 'body', label: 'Cuerpo y supervivencia', icon: SIDE_ICONS.status }, { id: 'attrs', label: 'Atributos', icon: SIDE_ICONS.gear }, { id: 'wounds', label: 'Heridas', icon: WOUNDS_ICON }] as const).map((o) => (
            <button key={o.id} role="tab" aria-selected={o.id === mode} className={o.id === mode ? 'on' : ''} aria-label={o.label} title={o.label} onClick={() => { setPhoneStat(o.id); sfx('click'); }} data-testid={`seg-${o.id}`}>
              <PixelIcon rows={o.icon} size={22} color={o.id === mode ? '#1a1206' : 'currentColor'} />
            </button>
          ))}
        </div>
        <div className="panel ui-panel min-h-0 flex-1 min-w-0 flex flex-col p-2 estado-phone">
          {mode === 'body' ? (
            <div className="flex-1 min-h-0 flex flex-col" data-testid="intendencia-status">
              <StatusTop body={body} />
              <div className="flex-1 min-h-0 flex items-center justify-center estado-doll"><BodyMap body={body} shown={shown} onPick={onPart} /></div>
              <StatusNeeds body={body} />
            </div>
          ) : mode === 'wounds' ? <div className="flex-1 min-h-0 overflow-y-auto scroll-thin pr-1" data-testid="estado-wounds"><StatusWounds body={body} onItem={pickTreat} /></div>
          : <div className="flex-1 min-h-0 overflow-y-auto scroll-thin pr-1 al-stats-tight"><StatusAttrs body={body} /></div>}
        </div>
        <div className="panel ui-panel min-h-0 flex flex-col p-2 shrink-0" style={{ width: 'calc(44px * 8 + 28px)', ['--slot' as string]: '44px', ['--slot-big' as string]: '44px' }}>
          {/* 02/12: Mochila / Almacén con el mismo selector de iconos que la columna de la izquierda; a la derecha, contador, Ordenar y Vaciar */}
          <div className="flex items-center gap-1 mb-1.5">
            <IconSeg options={[{ id: 'backpack', label: 'Mochila', icon: BAG_ICON }, { id: 'stash', label: 'Almacén', icon: TAB_ICONS.stash }]} value={src} onChange={(v) => { sfx('click'); setSrc(v); clear(); }} testId="estado-src" />
            <span className="flex-1" />
            {src === 'backpack' && <button className="btn icon-btn shrink-0" style={{ width: 44, minWidth: 44, minHeight: 44, padding: 0 }} onClick={askEmpty} disabled={!bagUsed} data-testid="empty-backpack" aria-label="Vaciar la mochila" title="Vaciar: pasa todo lo de la mochila al almacén"><PixelIcon rows={EMPTY_ICON} size={24} color="currentColor" /></button>}
                        <button className="btn icon-btn shrink-0" style={{ width: 44, minWidth: 44, minHeight: 44, padding: 0 }} onClick={sortNow} data-testid={src === 'backpack' ? 'sort-backpack' : 'sort-stash'} aria-label="Ordenar" title="Ordenar: agrupa el oro y ordena"><PixelIcon rows={SORT_ICON} size={24} color="currentColor" /></button>
          </div>
          {src === 'backpack' ? (
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden scroll-thin flex flex-col items-start" data-testid="alijo-backpack" ref={bagBox} style={{ scrollbarGutter: 'stable', ["--slot" as string]: `${bagFit}px`, ["--slot-big" as string]: `${bagFit}px` }}>
              <GridView grid={profile.backpack} container="backpack" cols={6} {...grids} onQuick={(l) => openSheet(l)} onAlt={altFor('stash')} /><BagLockedCells used={profile.backpack.length} />
              <CarryBar className="mt-1.5 carry-fit carry-center" />
            </div>
          ) : <div className="flex-1 min-h-0 flex"><StashPanel cols={stashCols} bare flat noSort sel={sel} onSelect={onSelect} onEmpty={onEmpty}
              onQuick={(l) => openSheet(l)} onAlt={(l) => { actions.quickMove(l, 'backpack'); clear(); }} /></div>}
        </div>
        <SheetDrawer open={sheet && !!sel} onClose={() => setSheet(false)}><ItemCard loc={sel} mode={MODE} onClear={clear} compact stacked /></SheetDrawer>
        {pickerModal}
      </div>
    );
  }

  if (phone) {
    // Fase 3: pestañas en columna de iconos a la izquierda y ficha fija a la derecha (no tapa nada)
    const opts = [{ id: 'gear', label: 'Equipo' }, { id: 'storage', label: 'Almacén' }] as const;
    const tabs = (
      <div className="vtabs-col alijo-side" role="tablist" aria-orientation="vertical" data-testid="alijo-seg">
        {opts.map((o) => (
          <button key={o.id} role="tab" aria-selected={view === o.id} aria-label={o.label} title={o.label} onClick={() => { setView(o.id); setSel(null); sfx('click'); }} data-testid={`seg-${o.id}`}>
            <PixelIcon rows={SIDE_ICONS[o.id]} size={24} color={view === o.id ? '#1a1206' : 'currentColor'} />
          </button>
        ))}
      </div>
    );
    const sheet = (
      <Panel className="min-h-0 alijo-sheet" bodyClassName="overflow-y-auto scroll-thin" testId="item-sheet">
        {sel ? <div className="relative"><button className="btn icon-btn absolute right-0 top-0" onClick={clear} aria-label="Cerrar la ficha">✕</button>{card}</div>
          : <div className="h-full flex flex-col items-center justify-center text-center text-muted gap-2 px-2"><span className="font-display text-sm tracking-wide">{opts.find((o) => o.id === view)?.label}</span><span className="text-sm">Toca un objeto para ver su ficha aquí.</span></div>}
      </Panel>
    );
    return (
      <div className="h-full flex" style={{ padding: '0 max(var(--pad), env(safe-area-inset-right)) var(--pad) max(var(--pad), env(safe-area-inset-left))', gap: 'var(--gap)' }} data-testid={section === 'status' ? 'screen-estado' : 'screen-stash'}>
        {section !== 'status' && tabs}
        <div className="flex-1 min-w-0 min-h-0 flex" style={{ gap: 'var(--gap)' }}>
          {view === 'status' ? (
            <>
              <Panel className="min-h-0 flex-[3]" bodyClassName="overflow-y-auto scroll-thin body-cq">{status}</Panel>
              <Panel className="min-h-0 flex-[2]" bodyClassName="overflow-y-auto scroll-thin"><CureBag grids={grids} quick={quickFromBag} onStash={(l) => { actions.quickMove(l, 'stash'); clear(); }} /></Panel>
            </>
          ) : view === 'gear' ? (
            <>
              <Panel className="min-h-0 shrink-0" bodyClassName="overflow-y-auto scroll-thin flex flex-col items-center"><div className="w-full" style={{ ['--slot' as string]: '44px', ['--slot-big' as string]: '44px', width: 270 }} data-testid="alijo-hero"><RecruitOffer /><CharacterEquip sel={sel} onSelect={onSelect} onEmpty={onEmpty} onDone={clear} onSkin={() => setPicker(true)} compact /></div></Panel>
              <Panel className="min-h-0 shrink-0" bodyClassName="overflow-y-auto scroll-thin">{backpack}{pocket}</Panel>
              {sheet}
            </>
          ) : (
            <>
              {storage}
              {sel ? sheet : <Panel className="min-h-0 shrink-0" bodyClassName="overflow-y-auto scroll-thin">{backpack}</Panel>}
            </>
          )}
        </div>
        {pickerModal}
        {view === 'status' && sel && (
          <div className="absolute left-0 right-0 bottom-0 z-30 panel panel-gold p-3" data-testid="item-sheet-status">
            <button className="btn icon-btn absolute right-2 top-2" onClick={clear} aria-label="Cerrar la ficha">✕</button>
            <div className="pr-12">{card}</div>
          </div>
        )}
      </div>
    );
  }

  const side = layout === 'tablet' ? 256 : compact ? 280 : 340;
  const deskSeg = null; // 25/11: sin selector Equipo / Heridas (Heridas es ahora el apartado Estado)
  const padX = { padding: '0 max(var(--pad), env(safe-area-inset-right)) var(--pad) max(var(--pad), env(safe-area-inset-left))', gap: 'var(--gap)' } as const;
  if (view !== 'gear' && !phone) {
    // ESTADO en escritorio (27/11): Atributos con sus efectos · cuerpo, curación y necesidades · mochila o almacén (los de siempre)
    const body = baseBody(profile);
    const pick = selStack && !isCover(selStack) && ['treat', 'heal'].includes(getItem(selStack.itemId).use?.kind ?? '') ? selStack.itemId : null;
    const shown = drag && !drag.lootId && ['treat', 'heal'].includes(getItem(drag.itemId).use?.kind ?? '') ? drag.itemId : pick;
    const onPart = (r: Region) => { if (pick && sel && usefulOn(body, pick, r)) { actions.cureFrom(sel, r); clear(); } };
    const pickTreat = (itemId: string) => { const i = profile.backpack.findIndex((x) => x?.itemId === itemId); if (i >= 0) { setSrc('backpack'); setSel({ kind: 'grid', container: 'backpack', index: i }); sfx('click'); } };
    return (
      <div className="h-full flex flex-col" data-testid="screen-estado" style={padX}>
        <div className="flex-1 min-h-0 grid" style={{ gridTemplateColumns: 'minmax(0,0.85fr) minmax(0,1.2fr) minmax(calc(8 * 44px + 60px),1fr)', gap: 'var(--gap)' }}>
          <div className="min-h-0 flex flex-col" style={{ gap: 'var(--gap)' }}>
            {/* 02/12: la columna izquierda en dos: Atributos y Heridas (resumen de lesiones con lo que las cura) */}
            <Panel title="Atributos" className="min-h-0 shrink-0" bodyClassName="overflow-y-auto scroll-thin" testId="alijo-hero"><StatusAttrs body={body} /></Panel>
            <Panel title="Heridas" className="min-h-0 flex-1" bodyClassName="overflow-y-auto scroll-thin" testId="estado-wounds"><StatusWounds body={body} onItem={pickTreat} /></Panel>
          </div>
          <Panel title="Estado" className="min-h-0" bodyClassName="min-h-0 flex flex-col">
            <div className="flex-1 min-h-0 flex flex-col estado-center" data-testid="intendencia-status">
              <StatusTop body={body} />
              <div className="flex-1 min-h-0 flex items-center justify-center estado-doll">
                <BodyMap body={body} shown={shown} onPick={onPart} />
              </div>
              <StatusNeeds body={body} />
            </div>
          </Panel>
          <Panel className="min-h-0" bodyClassName="overflow-y-auto scroll-thin flex flex-col">
            {/* 02/12: una sola fila: Mochila / Almacén en iconos y, con la mochila, contador, Ordenar y Vaciar (ganamos altura) */}
            <div className="mb-2 flex items-center gap-1.5" style={src === 'backpack' ? { width: bagSlot * 8 + 28, maxWidth: '100%', margin: '0 auto 8px' } : { width: stSlot ? stSlot * 8 + 28 : '100%', maxWidth: '100%', margin: '0 auto 8px' }}>
              <IconSeg options={[{ id: 'backpack', label: 'Mochila', icon: BAG_ICON }, { id: 'stash', label: 'Almacén', icon: TAB_ICONS.stash }]} value={src} onChange={(v) => { sfx('click'); setSrc(v); clear(); }} testId="estado-src" />
              <span className="flex-1" />
              {/* 02/12: Vaciar (solo mochila) y Ordenar siempre arriba a la derecha, en la misma fila que el selector */}
              {src === 'backpack' && <button className="btn icon-btn shrink-0" style={{ width: 44, minWidth: 44, minHeight: 44, padding: 0 }} onClick={askEmpty} disabled={!bagUsed} data-testid="empty-backpack" aria-label="Vaciar la mochila" title="Vaciar: pasa todo lo de la mochila al almacén"><PixelIcon rows={EMPTY_ICON} size={24} color="currentColor" /></button>}
              <button className="btn icon-btn shrink-0" style={{ width: 44, minWidth: 44, minHeight: 44, padding: 0 }} onClick={() => { const k = src === 'backpack' ? 'backpack' : 'stash'; actions.groupGold(k); actions.sortContainer(k); }} data-testid={src === 'backpack' ? 'sort-backpack' : 'sort-stash'} aria-label="Ordenar" title="Ordenar: agrupa el oro en sus saquitos y ordena"><PixelIcon rows={SORT_ICON} size={24} color="currentColor" /></button>
            </div>
            <div ref={rightRef} className="w-full" />
            {src === 'backpack' ? <div className="mx-auto" style={{ width: bagSlot * 8 + 28, maxWidth: '100%', ['--slot' as string]: `${bagCell}px`, ['--slot-big' as string]: `${bagCell}px` }}><div style={{ marginLeft: -6 }}>{backpack}</div></div> : <StashPanel cols={stashCols} bare sortBelow noSort onSlot={setStSlot} sel={sel} onSelect={onSelect} onEmpty={onEmpty}
              onQuick={(l, st) => { if (deskMode) { openDesk(l); return; } if (getItem(st.itemId).use?.kind === 'need') actions.eat(l); else actions.quickMove(l, 'backpack'); clear(); }} onAlt={altFor('backpack')} />}
            {sel && !pick && !deskMode && <div className="panel p-3 mt-3">{card}</div>}
            {deskDrawer}
          </Panel>
        </div>
        {pickerModal}
      </div>
    );
  }
  if (view !== 'gear') {
    return (
      <div className="h-full flex flex-col" data-testid="screen-estado" style={padX}>
        {deskSeg}
        <div className="flex-1 min-h-0 grid" style={{ gridTemplateColumns: `${side}px minmax(0,1fr) ${layout === 'tablet' ? 300 : 360}px`, gap: 'var(--gap)' }}>
          <Panel title={g("{Aventurero|Aventurera}")} className="min-h-0" bodyClassName="overflow-y-auto scroll-thin flex flex-col" testId="alijo-hero"><HeroColumn needs /></Panel>
          <Panel title="Estado físico" className="min-h-0" bodyClassName="overflow-y-auto scroll-thin flex flex-col">{status}</Panel>
          <Panel title="Mochila" className="min-h-0" bodyClassName="overflow-y-auto scroll-thin"><CureBag grids={grids} quick={quickFromBag} onStash={(l) => { actions.quickMove(l, 'stash'); clear(); }} />{sel && <div className="panel p-3 mt-3">{card}</div>}</Panel>
        </div>
        {pickerModal}
      </div>
    );
  }
  // Vista «Equipo» (escritorio y tableta): Personaje y equipo · Mochila · Almacén
  // Escritorio: casillas de hasta 60 px, más pequeñas si la pantalla es baja, para que el panel Equipo quepa sin desplazar
  const deskSlot = typeof window !== 'undefined' ? Math.max(40, Math.min(compact ? 56 : 72, Math.floor((window.innerHeight - 330) / 11.5))) : 60;
  const baseSlot = layout === 'tablet' ? 44 : deskSlot;
  const slotVar = { ['--slot' as string]: `${baseSlot}px`, ['--slot-big' as string]: `${baseSlot}px` };
  const eqSlot0 = Math.max(layout === 'tablet' ? 44 : 40, stSlot ?? baseSlot); // táctil: nunca por debajo de 44 px
  // Alijo › Equipo (25/11, v3): Aventurero (héroe, nivel y atributos) · Equipo (muñeco de ranuras y mochila con bolsillo y oro) · Almacén
  // 02/12: el panel Equipo cabe sin desplazar: si desborda, se encoge la casilla lo justo (nunca por debajo de 40, o 44 en tableta)
  const eqSlot = Math.max(layout === 'tablet' ? 44 : 36, Math.min(eqSlot0, eqFit ?? 999));
  const iconBtn = { width: touchy ? 44 : 30, height: touchy ? 44 : 30, minWidth: 0, padding: 0 };
  const equipPanel = (
    <Panel title="Equipo" className="min-h-0" bodyClassName="min-h-0 flex flex-col" testId="alijo-backpack-panel">
      <div ref={eqScroll} className="flex-1 min-h-0 overflow-y-auto scroll-thin" style={{ ['--slot' as string]: `${eqSlot}px`, ['--slot-big' as string]: `${eqSlot}px` }}>
      <div className="mx-auto flex flex-col" style={{ width: `calc(var(--slot) * 6 + 26px)`, maxWidth: '100%', minHeight: '100%' }}>
        <EquipDoll sel={sel} onSelect={onSelect} onEmpty={onEmpty} onDone={clear} onSkin={() => setPicker(true)} />
        <div className="al-sec flex-1 flex flex-col" data-testid="alijo-backpack">
          {/* 02/12: cabecera «Mochila · n/30» con Ordenar y Vaciar como iconos, como en el esquema del usuario */}
          <div className={`flex items-center justify-between gap-2 ${touchy ? 'mt-2' : 'mt-6 mb-1'}`} style={{ padding: '0 0 0 6px' }}>
            <span className="al-box-t" style={{ margin: 0, color: "var(--gold, #e8b33a)" }}>Mochila</span>
            <span className="flex items-center gap-1.5">
              <button className="btn icon-btn" style={iconBtn} onClick={askEmpty} disabled={!bagUsed} data-testid="empty-backpack" aria-label="Vaciar la mochila" title="Vaciar: pasa todo lo de la mochila al almacén (no toca el equipo ni el bolsillo seguro)"><PixelIcon rows={EMPTY_ICON} size={touchy ? 24 : 18} color="currentColor" /></button>
              <button className="btn icon-btn" style={iconBtn} onClick={() => { actions.groupGold('backpack'); actions.sortContainer('backpack'); }} data-testid="sort-backpack" aria-label="Ordenar la mochila" title="Ordenar: agrupa el oro en sus saquitos y ordena la mochila"><PixelIcon rows={SORT_ICON} size={touchy ? 24 : 18} color="currentColor" /></button>
            </span>
          </div>
          <div className="dun-bag-scroll">
            <GridView grid={profile.backpack} container="backpack" cols={6} {...grids} onQuick={(l, st) => deskMode ? openDesk(l) : quickFromBag(l, st)} onAlt={altFor('stash')} /><BagLockedCells used={profile.backpack.length} />
          </div>
          <div className={touchy ? 'mt-1' : 'mt-2'} style={{ marginLeft: 6 }}>
            <div className="al-box al-box-row al-pocket-flat" data-testid="alijo-pocket">
              <span className="pocket-lock pocket-label text-gold" title="Bolsillo seguro: no se pierde al morir" data-testid="pocket-gold"><LockGlyph scale={3} /><span className="al-box-t pocket-word" style={{ margin: 0 }}>Bolsillo</span></span>
              <GridView grid={profile.pocket} container="pocket" cols={profile.pocket.length} {...grids} onQuick={(l) => { actions.quickMove(l, 'backpack'); clear(); }} />
            </div>
          </div>
          {/* 02/12: la carga va debajo del bolsillo */}
          <div data-testid="backpack-foot" className="mt-auto"><CarryBar className={`${touchy ? 'mt-1' : 'mt-2'} carry-fit`} /></div>
        </div>
      </div>
      </div>
    </Panel>
  );
  return (
    <div className="h-full flex flex-col" data-testid="screen-stash" style={padX}>
    {deskSeg}
    <div className="flex-1 min-h-0 grid" style={{ ...slotVar, gridTemplateColumns: `minmax(0,1fr) minmax(${eqSlot * 6 + 90}px,1fr) minmax(calc(var(--slot) * 8 + 72px),1fr)`, gap: 'var(--gap)' }}>
      {sel && !deskMode ? ( /* 03/12: también en escritorio la ficha ocupa la columna izquierda, como en la tienda (04/12: con ratón, va a la derecha con doble clic) */
        <Panel title="Ficha" className="min-h-0" bodyClassName="overflow-y-auto scroll-thin flex flex-col" testId="item-sheet">
          <div className="relative"><button className="btn icon-btn absolute right-0 top-0" onClick={clear} aria-label="Cerrar la ficha">✕</button>{card}</div>
        </Panel>
      ) : (
        <Panel title={g('{Aventurero|Aventurera}')} className="min-h-0" bodyClassName="overflow-y-auto scroll-thin flex flex-col" testId="alijo-hero">
          <div className="mb-2"><RecruitOffer /></div>
          <Adventurer preview={preview} />
        </Panel>
      )}
      {equipPanel}
      {storage}
      {/* 04/12: la misma ficha que en los mercaderes: se despliega por la derecha */}
      {deskDrawer}
      {pickerModal}
    </div>
    </div>
  );
}

/** Aventurero: el héroe en el mismo arco que Habilidades (rombos de lo que llevas), «Clase · Nivel», experiencia y atributos.
 *  Con una pieza elegida, los atributos marcan lo que ganarías (verde) o perderías (rojo) al ponértela. */
function Adventurer({ preview }: { preview?: Partial<Record<keyof Stats, number>> }) {
  const prof = useGame((s) => s.profile!);
  const ch = prof.character;
  const k = useKit();
  const need = xpForNextLevel(ch.level);
  return (
    <div className="flex flex-col flex-1 min-h-0" data-testid="equipment-hero">
      <div className="relative flex-1 w-full" style={{ minHeight: 220 }} data-testid="alijo-skills"><SkillArc k={k} focus={null} onFocus={() => {}} compact noFoot /></div>
      <div className="text-center font-display text-gold mt-1" data-testid="hero-level">{className(ch.classId, ch.appearance.sex)} · Nivel {ch.level}</div>
      <div className="mt-1" title={`${ch.xp} / ${need} XP`}><div className="h-1.5 bg-stone-800"><div className="h-full bg-arcane" style={{ width: `${Math.min(100, (ch.xp / need) * 100)}%` }} /></div><div className="text-center text-[12px] text-stone-400 mt-0.5">{ch.xp} / {need} XP</div></div>
      <div className="mt-2 border-t border-stone-700 pt-2"><HeroStats preview={preview} /></div>
    </div>
  );
}

/** Muñeco de ranuras con la forma del cuerpo: cabeza, amuleto, torso y pies en el eje; arma y secundaria a los lados de la cabeza; manos y anillo junto al torso; atuendo y mochila abajo. */
function EquipDoll({ sel, onSelect, onEmpty, onDone, onSkin, onOpen }: { sel: Loc | null; onSelect: (l: Loc) => void; onEmpty: (l: Loc) => void; onDone: () => void; onSkin: () => void; onOpen?: (l: Loc) => void }) {
  const prof = useGame((s) => s.profile!);
  const eq = prof.equipment;
  const selItem = sel?.kind === 'grid' ? (() => { const gr = sel.container === 'shared' ? prof.shared : sel.container === 'backpack' || sel.container === 'stash' || sel.container === 'pocket' ? prof[sel.container] : null; return gr?.[sel.index]?.itemId; })() : undefined;
  const slot = (s: EquipSlot, big = false) => (
    <div className="flex flex-col items-center gap-0.5" key={s}>
      <ItemSlot stack={eq[s]} loc={{ kind: 'equip', slot: s }} equipment={eq} mode={MODE} placeholderIcon={SLOT_ICON[s]} label={SLOT_LABELS[s]} big={big}
        selected={sel?.kind === 'equip' && sel.slot === s} awaiting={!!sel} onSelect={onSelect} onEmpty={onEmpty} movingItemId={selItem}
        onQuick={(l) => { if (onOpen) return onOpen(l); actions.unequip(l); onDone(); }} onAlt={(l) => { actions.unequip(l); onDone(); }} />
      <span className="text-[12px] text-stone-300 uppercase tracking-wider">{SLOT_LABELS[s]}</span>
    </div>
  );
  return (
    <div className="al-doll" data-testid="equipment">
      <div style={{ gridArea: 'arma' }}>{slot('mainHand', true)}</div>
      <div style={{ gridArea: 'cabeza' }}>{slot('helmet')}</div>
      <div style={{ gridArea: 'sec' }}>{slot('offHand', true)}</div>
      <div style={{ gridArea: 'amuleto' }}>{slot('amulet')}</div>
      <div style={{ gridArea: 'manos' }}>{slot('gloves')}</div>
      <div style={{ gridArea: 'torso' }}>{slot('armor')}</div>
      <div style={{ gridArea: 'anillo' }}>{slot('ring')}</div>
      <div style={{ gridArea: 'atuendo' }} className="flex flex-col items-center gap-0.5"><SkinSlot onClick={onSkin} /></div>
      <div style={{ gridArea: 'pies' }}>{slot('boots')}</div>
      <div style={{ gridArea: 'mochila' }}><BagSlot sel={sel} onDone={onDone} /></div>
    </div>
  );
}

/** Personaje en el centro con el equipo alrededor (arma, manos, pies, anillo | cabeza, torso, secundaria, amuleto), atuendo y mochila debajo, y atributos. */
function CharacterEquip({ sel, onSelect, onEmpty, onDone, onSkin, compact }: { sel: Loc | null; onSelect: (l: Loc) => void; onEmpty: (l: Loc) => void; onDone: () => void; onSkin: () => void; compact?: boolean }) {
  const prof = useGame((s) => s.profile!);
  const eq = prof.equipment;
  // El personaje llena el arco: escala entera según el alto y el ancho que quedan entre las dos columnas de ranuras
  const archRef = useRef<HTMLDivElement | null>(null);
  const [arch, setArch] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = archRef.current; if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setArch({ w: e.contentRect.width, h: e.contentRect.height })); ro.observe(el); return () => ro.disconnect();
  }, []);
  const scale = arch.h ? Math.max(2, Math.min(Math.floor((arch.h - 24) / 26), Math.floor((arch.w - 8) / 26))) : 4;
  const selItem = sel?.kind === 'grid' ? (() => { const g = sel.container === 'shared' ? prof.shared : sel.container === 'backpack' || sel.container === 'stash' || sel.container === 'pocket' ? prof[sel.container] : null; return g?.[sel.index]?.itemId; })() : undefined;
  const slot = (s: EquipSlot) => (
    <div className="flex flex-col items-center gap-0.5" key={s}>
      <ItemSlot stack={eq[s]} loc={{ kind: 'equip', slot: s }} equipment={eq} mode={MODE} placeholderIcon={SLOT_ICON[s]} label={SLOT_LABELS[s]}
        selected={sel?.kind === 'equip' && sel.slot === s} awaiting={!!sel} onSelect={onSelect} onEmpty={onEmpty} movingItemId={selItem}
        onQuick={(l) => { actions.unequip(l); onDone(); }} onAlt={(l) => { actions.unequip(l); onDone(); }} />
      <span className="text-[12px] text-stone-300">{SLOT_LABELS[s]}</span>
    </div>
  );
  return (
    <div className="flex flex-col" data-testid="equipment">
      <div className={`text-center font-display text-gold ${compact ? 'text-[13px]' : ''}`} data-testid="hero-level">{className(prof.character.classId, prof.character.appearance.sex)} · Nivel {prof.character.level}</div>
      <div className={`mx-auto mt-1 w-3/4 ${compact ? 'mb-1.5' : 'mb-3'}`} title={`${prof.character.xp} / ${xpForNextLevel(prof.character.level)} XP`}><div className="h-1.5 bg-stone-800"><div className="h-full bg-arcane" style={{ width: `${Math.min(100, (prof.character.xp / xpForNextLevel(prof.character.level)) * 100)}%` }} /></div><div className="text-center text-[12px] text-stone-400 mt-0.5">{prof.character.xp} / {xpForNextLevel(prof.character.level)} XP</div></div>
      <div className={`flex items-center justify-center ${compact ? 'gap-1.5' : 'gap-3'}`}>
        <div className="flex flex-col gap-1.5">{(['mainHand', 'gloves', 'boots', 'ring'] as EquipSlot[]).map(slot)}</div>
        <div ref={archRef} className="ui-arch flex-1 min-w-0 self-stretch flex items-end justify-center overflow-hidden" style={{ maxWidth: 340, minWidth: compact ? 96 : undefined }}><div className={compact ? 'pb-1' : 'pb-3'}><PlayerSprite scale={scale} /></div></div>
        <div className="flex flex-col gap-1.5">{(['helmet', 'armor', 'offHand', 'amulet'] as EquipSlot[]).map(slot)}</div>
      </div>
      <div className="flex justify-center gap-6 mt-2"><div className="flex flex-col items-center gap-0.5"><SkinSlot onClick={onSkin} /></div><BagSlot sel={sel} onDone={onDone} /></div>
      <div className="mt-3 border-t border-stone-700 pt-2"><div className="ins-cap mb-1" style={{ color: '#e8b33a' }}>Atributos</div><HeroStats /></div>
    </div>
  );
}

function HeroColumn({ needs }: { needs?: boolean }) {
  const profile = useGame((s) => s.profile)!;
  const scale = usePixelScale('heroSm');
  return (
    <>
      <div className="mb-3 shrink-0"><LevelBar /></div>
      <div className="ui-arch mx-auto w-full shrink-0" style={{ height: 26 * scale + 40 }}><div className="pb-3"><PlayerSprite scale={scale} /></div></div>
      <div className="text-center font-display text-gold mt-3">◆ {className(profile.character.classId, profile.character.appearance.sex)} ◆</div>
      {/* En «Estado» no van las estadísticas: así las necesidades suben y se ven sin desplazar */}
      {!needs && <div className="mt-2"><HeroStats /></div>}
      {needs && <LifeBar />}
      {needs && <div className="needs-side mt-3"><NeedsPanel needs={needsOf(profile.needs)} backpack={profile.backpack} onShowFood={highlightItems} atBase note="El catre está en el Bastión, con Grizk." /></div>}
    </>
  );
}


/** Vida total del cuerpo (apartado Estado), encima de las necesidades. */
function LifeBar() {
  const profile = useGame((s) => s.profile)!;
  const b = baseBody(profile), hp = bodyHp(b);
  return (
    <div className="panel p-2 mt-3" data-testid="hero-life">
      <div className="flex justify-between text-sm"><span className="font-display text-parchment">Vida</span><span>{hp}/{b.total}</span></div>
      <div className="h-1.5 bg-stone-800 mt-1"><div className="h-full" style={{ width: `${Math.min(100, hp / Math.max(1, b.total) * 100)}%`, background: '#6fae5a' }} /></div>
    </div>
  );
}

/** Mochila en Estado: filtro Todo / Curación (apaga lo que no cura), carga y ordenar. */
function CureBag({ grids, quick, onStash }: { grids: Record<string, unknown>; quick: (l: Loc, s: ItemStack) => void; onStash: (l: Loc) => void }) {
  const profile = useGame((s) => s.profile)!;
  const touchy = useIsTouch();
  const cures = [...new Set(profile.backpack.filter((x): x is ItemStack => !!x && !isCover(x)).map((x) => x.itemId))].filter((id) => { const u = getItem(id).use; return u?.kind === 'treat' || u?.kind === 'heal'; });
  // Herido y con algo que cure: abre ya en «Curación»; sano, en «Todo» (25/11)
  const [only, setOnly] = useState<'all' | 'cure'>(() => (profile.wounds && cures.length ? 'cure' : 'all'));
  const dimCss = only === 'cure' ? `.bag-cure .slot[data-item]:not([data-item=""])${cures.map((id) => `:not([data-item="${id}"])`).join('')}{opacity:.25}` : '';
  return (
    <div data-testid="alijo-backpack" className={only === 'cure' ? 'bag-cure' : ''}>
      {dimCss && <style>{dimCss}</style>}
      <div className="flex items-center justify-between mb-2"><span className="font-display text-parchment">Mochila · {profile.backpack.filter(Boolean).length}/{profile.backpack.length}</span></div>
      <div className="mb-2" style={{ paddingLeft: 6 }}><Segmented full options={[{ id: 'all', label: 'Todo' }, { id: 'cure', label: `Curación${cures.length ? ` · ${cures.length}` : ''}` }]} value={only} onChange={(v) => { sfx('click'); setOnly(v); }} testId="bag-filter" /></div>
      <GridView grid={profile.backpack} container="backpack" cols={6} {...(grids as object)} onQuick={quick} onAlt={onStash} /><BagLockedCells used={profile.backpack.length} />
      <CarryBar className="mt-2 carry-fit" />
      <button className="btn text-xs mt-2 carry-fit" style={{ minHeight: touchy ? 44 : 34 }} onClick={() => actions.sortContainer('backpack')} data-testid="sort-backpack">Ordenar mochila</button>
      <p className="text-[12px] text-stone-400 mt-2">{touchy ? 'Toca' : 'Elige'} un objeto curativo y luego la parte del cuerpo para tratar una lesión.</p>
    </div>
  );
}

/** Casilla de la mochila puesta: nunca está vacía y no se pierde al morir. Suelta otra mochila aquí (o tócala y toca aquí) para cambiarla. */
function BagSlot({ sel, onDone }: { sel: Loc | null; onDone: () => void }) {
  const profile = useGame((s) => s.profile)!;
  const bag = profile.bag;
  const def = getItem(bag.itemId);
  const [info, setInfo] = useState(false);
  const drag = useDrag();
  const over = !!drag && !drag.back && drag.over === BAG_DROP;
  const dragBag = !!drag && !drag.back && !!BAG_SIZES[drag.itemId];
  const selIsBag = sel?.kind === 'grid' && (() => { const g = sel.container === 'shared' ? profile.shared : sel.container === 'backpack' || sel.container === 'stash' ? profile[sel.container] : null; const x = g?.[sel.index]; return !!x && !!BAG_SIZES[x.itemId]; })();
  return (
    <div className="flex flex-col items-center gap-0.5">
      <button className={`slot ${over ? 'drag-over' : ''} ${selIsBag || dragBag ? 'drop-ok' : drag && !drag.back ? 'drop-dim' : ''}`} data-testid="slot-bag" data-item={bag.itemId} title={`${def.name} · ${profile.backpack.length} casillas`}
        aria-label={`Mochila: ${def.name}, ${profile.backpack.length} casillas`}
        onClick={() => { if (dragJustEnded()) return; sfx('click'); if (selIsBag && sel) { actions.equipBag(sel); onDone(); } else setInfo(true); }}
        data-drop={BAG_DROP}>
        <ItemIcon itemId={bag.itemId} size={36} />
        <span className="qty">{profile.backpack.length}</span>
      </button>
      <span className="text-[10px] text-stone-300 uppercase tracking-wider">Mochila</span>
      {info && (
        <Modal onClose={() => setInfo(false)} testId="bag-info">
          <h2 className="panel-title text-lg mb-2">{def.name}</h2>
          <p className="font-body text-lg">{def.description}</p>
          <p className="text-sm text-heal mt-2">Tu mochila tiene {profile.backpack.length} casillas. La mochila puesta no se pierde al morir.</p>
          <p className="text-xs text-stone-400 mt-2">Para cambiarla, suelta otra mochila en esta casilla (o tócala y luego toca aquí). Grizk vende mochilas más grandes, y puedes pasarle una a otro personaje por la página «Compartido».</p>
          <button className="btn mt-4" style={{ minHeight: 44 }} onClick={() => setInfo(false)}>Cerrar</button>
        </Modal>
      )}
    </div>
  );
}

/** Vista «Estado» de la Intendencia: heridas (curables con lo que llevas en la mochila) y necesidades (comer y beber). */
function StatusView({ withNeeds }: { withNeeds?: boolean }) {
  const profile = useGame((s) => s.profile)!;
  const body = baseBody(profile);
  const cure = useCure();
  return (
    <div className="flex-1 min-h-0 flex flex-col status-wrap" data-testid="intendencia-status">
      {cure && <div className="mb-3 status-center"><CureOffer /></div>}
      <BodyPanel body={body} backpack={profile.backpack} onTreat={(id, r) => actions.baseTreat(id, r)} onHeal={(id) => actions.baseHeal(id)} full
        note={cure ? 'Toca una parte para ver qué le pasa y curarla con lo que llevas, o arrastra una venda, una férula o una poción hasta ella.' : undefined}>
        {withNeeds && <NeedsPanel needs={needsOf(profile.needs)} body={body} backpack={profile.backpack} onShowFood={highlightItems} atBase note="El catre está en el Bastión, con Grizk." />}
      </BodyPanel>
    </div>
  );
}

/** Móvil: el héroe en el arco de habilidades (como en escritorio), con «Clase · Nivel» y la experiencia. */
function PhoneHero() {
  const ch = useGame((s) => s.profile!.character);
  const k = useKit();
  const need = xpForNextLevel(ch.level);
  return (
    <div className="flex-1 min-h-0 flex flex-col" data-testid="equipment-hero">
      <div className="relative flex-1 min-h-0 w-full" data-testid="alijo-skills"><SkillArc k={k} focus={null} onFocus={() => {}} compact noFoot /></div>
      <div className="text-center font-display text-gold text-[13px]" data-testid="hero-level">{className(ch.classId, ch.appearance.sex)} · Nivel {ch.level}</div>
      <div title={`${ch.xp} / ${need} XP`}><div className="h-1.5 bg-stone-800"><div className="h-full bg-arcane" style={{ width: `${Math.min(100, (ch.xp / need) * 100)}%` }} /></div><div className="text-center text-[12px] text-stone-400">{ch.xp} / {need} XP</div></div>
    </div>
  );
}

/** Cajón de la ficha (móvil): se abre con doble toque en un objeto y se despliega por la derecha; se cierra con ✕ o tocando fuera. */
export function SheetDrawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <>
      {open && <div className="ui-drawer-shade" onClick={onClose} />}
      <div className={`ui-drawer right ${open ? 'open' : ''}`} aria-hidden={!open} data-testid="item-sheet">
        <div className="h-full overflow-y-auto scroll-thin relative p-3 panel flex flex-col"><button className="btn icon-btn absolute right-2 top-2" onClick={onClose} aria-label="Cerrar la ficha">✕</button><div className="flex-1 flex flex-col [&>*]:flex-1 [&>*]:flex [&>*]:flex-col">{children}</div></div>
      </div>
    </>
  );
}
