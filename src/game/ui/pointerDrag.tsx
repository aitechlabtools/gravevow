// Arrastrar y soltar objetos con el puntero: sirve igual para ratón, dedo y lápiz (el arrastre nativo del navegador solo va con ratón).
//
// Gestos:
//  · Ratón: pulsar y mover unos píxeles empieza a arrastrar.
//  · Dedo: mantener pulsado un instante (HOLD_MS) y luego mover. Si el dedo se mueve antes, es un desplazamiento del panel
//    y no se arrastra nada. Mientras se arrastra, la página no se desplaza ni hace zoom.
//  · Un toque sin arrastre sigue siendo un clic normal (elegir el objeto).
//
// Destinos: cualquier elemento con `data-drop` (JSON de DropTarget). Las casillas lo ponen solas (ItemSlot); las pestañas del
// almacén y la casilla de la mochila puesta también. Al pasar por encima de una pestaña del almacén un momento, se abre esa página.
// Si se suelta fuera de un destino, el icono vuelve a su sitio con una animación corta.
import { useSyncExternalStore, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { actions, getState, containersFor } from '../state/store';
import { canRotate, stackSize, type Loc } from '../../core/inventory';
import type { ItemStack } from '../../core/types';
import { ItemIcon } from './inventory';

export type DropTarget =
  | { type: 'loc'; loc: Loc; lootId?: string }
  | { type: 'page'; page: number | 'shared'; owned: boolean }
  | { type: 'bag' }
  /** Montón «Para …» del aliado en la ventana de botín: lo que se suelta del cofre va a su lado. */
  | { type: 'ally'; lootId: string }
  /** Zona de venta del mercader: el objeto queda marcado para vender (Mercaderes escucha «cr-drop-sell»). */
  | { type: 'sell' }
  /** Hueco de la poción rápida: elige la poción de vida que bebe Q (no mueve el objeto). */
  | { type: 'quick' }
  /** Una parte del cuerpo (Estado): curar con el objeto que se suelta (BodyPanel escucha «cr-drop-body»). */
  | { type: 'body'; region: string };

export interface DragState {
  from: Loc;
  lootId?: string;
  itemId: string;
  /** Tamaño del objeto tal como está (Fase 6) y su uid: para enseñar el hueco que ocuparía antes de soltar. */
  size?: { w: number; h: number };
  uid?: string;
  x: number;
  y: number;
  touch: boolean;
  /** Destino bajo el puntero (su `data-drop` tal cual, para comparar). */
  over: string | null;
  /** Alt pulsado al empezar: al soltar en una casilla vacía se divide la pila (SplitPicker). */
  split?: boolean;
  /** Al soltar fuera: el icono vuelve a su sitio. */
  back?: { x: number; y: number };
  /** 04/12: objeto girado «en la mano» (no cabía girado): se suelta con un clic o toque en un hueco válido. */
  held?: boolean;
  /** 05/12: girado 90° respecto a como estaba (R, clic derecho, segundo dedo o ⟳). */
  rot?: boolean;
}

const HOLD_MS = 170;      // dedo: tiempo quieto antes de poder arrastrar
const TOUCH_SLOP = 8;     // dedo: si se mueve más antes de HOLD_MS, es desplazamiento
const MOUSE_SLOP = 5;     // ratón: píxeles para empezar a arrastrar
const PAGE_HOVER_MS = 450;
/** En táctil, el icono va por encima del dedo para que no lo tape. */
export const TOUCH_LIFT = 46;

let state: DragState | null = null;
/** Posición en vivo del icono: se mueve directamente en el DOM (cada cuadro) sin volver a pintar React. */
const live = { x: 0, y: 0 };
let ghostEl: HTMLDivElement | null = null;
const tilt = () => (state?.rot ? 'rotate(90deg)' : 'rotate(-6deg)');
const placeGhost = () => { if (ghostEl && state && !state.back) ghostEl.style.transform = `translate3d(${live.x}px, ${live.y}px, 0) translate(-50%, -50%) ${tilt()}`; };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
// 05/12: al acabar (o volver el icono a su sitio) no puede quedar ninguna casilla iluminada a mano
const clearOver = () => { if (typeof document !== 'undefined') document.querySelectorAll('.drag-over').forEach((e) => e.classList.remove('drag-over')); };
const set = (s: DragState | null) => { state = s; if (!s || s.back) clearOver(); emit(); };
export function useDrag(): DragState | null {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state, () => null);
}
/** Tras un arrastre, el navegador lanza un clic al soltar: se ignora para no elegir el objeto de debajo. */
let suppressClickUntil = 0;
export function dragJustEnded(): boolean { return performance.now() < suppressClickUntil; }

function targetAt(x: number, y: number): { el: HTMLElement; raw: string } | null {
  const el = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest('[data-drop]') as HTMLElement | null;
  return el ? { el, raw: el.dataset.drop! } : null;
}

/** 05/12: destino por posición dentro de una rejilla, contando la casilla del objeto que se agarró. Así un objeto grande se mueve
 *  una casilla (aunque el puntero siga encima de sí mismo) y su esquina queda donde se ve el icono; en los bordes se ajusta. */
type Grab = { gx: number; gy: number; w: number; h: number };
function gridTargetAt(x: number, y: number, g: Grab | null): { el: HTMLElement | null; raw: string } | null {
  if (!g) return null;
  const gridEl = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest('[data-grid]') as HTMLElement | null;
  if (!gridEl) return null;
  const info = JSON.parse(gridEl.dataset.grid!) as { container: string; offset: number; cols: number; n: number; lootId?: string };
  const r = gridEl.getBoundingClientRect();
  const cs = getComputedStyle(gridEl);
  const gap = parseFloat(cs.columnGap) || 0, rowGap = parseFloat(cs.rowGap) || gap;
  // Paso de casilla: la casilla más pequeña de la rejilla (las de objetos grandes ocupan varias)
  let cw = Infinity, ch = Infinity;
  gridEl.querySelectorAll<HTMLElement>(':scope > [data-drop]').forEach((c) => { const b = c.getBoundingClientRect(); if (b.width > 0) { cw = Math.min(cw, b.width); ch = Math.min(ch, b.height); } });
  if (!isFinite(cw)) return null;
  const pitchX = cw + gap, pitchY = ch + rowGap;
  const rows = Math.ceil(info.n / info.cols);
  const col = Math.floor((x - r.left) / pitchX), row = Math.floor((y - r.top) / pitchY);
  const ac = Math.max(0, Math.min(info.cols - g.w, col - g.gx)), ar = Math.max(0, Math.min(Math.max(0, rows - g.h), row - g.gy));
  const k = ar * info.cols + ac;
  if (k < 0 || k >= info.n) return null;
  const index = k + info.offset;
  const loc = { kind: 'grid', container: info.container, index } as Loc;
  const raw = JSON.stringify(info.lootId ? { type: 'loc', loc, lootId: info.lootId } : { type: 'loc', loc });
  const el = gridEl.querySelector(`[data-drop='${raw.replace(/'/g, "\\'")}']`) as HTMLElement | null;
  return { el, raw };
}
const grabOf = (src: HTMLElement, x: number, y: number, size?: { w: number; h: number }): Grab | null => {
  if (!size) return null;
  const r = src.getBoundingClientRect();
  const gx = Math.max(0, Math.min(size.w - 1, Math.floor(((x - r.left) / Math.max(1, r.width)) * size.w)));
  const gy = Math.max(0, Math.min(size.h - 1, Math.floor(((y - r.top) / Math.max(1, r.height)) * size.h)));
  return { gx, gy, w: size.w, h: size.h };
};

function drop(d: DragState, raw: string | null): boolean {
  if (!raw) return false;
  const t = JSON.parse(raw) as DropTarget;
  // 11/12: desde el montón del aliado (reparto en curso): solo de vuelta al cofre o bolsa
  if (d.from.kind === 'grid' && (d.from.container as string) === 'pile') {
    const idx = d.from.index, lid = d.lootId;
    if (!lid || t.type !== 'loc' || t.loc.kind !== 'grid' || t.loc.container !== 'loot') return false;
    const st = (getState().modal as { session?: { pile?: ItemStack[] } } | null)?.session?.pile?.[idx];
    if (d.split && st && st.qty > 1 && !st.gold) { splitAsk = { from: d.from, to: t.loc, itemId: d.itemId, lootId: lid }; emitSplit(); return true; }
    actions.takeBackFromRival(lid, idx); return true;
  }
  if (t.type === 'loc') {
    if (d.rot) return t.loc.kind === 'grid' && actions.dropRotated(d.from, t.loc, d.lootId ?? t.lootId);
    if (JSON.stringify(t.loc) === JSON.stringify(d.from)) return false;
    if (d.split && t.loc.kind === 'grid' && d.from.kind === 'grid' && !(d.from.container === 'loot' && t.loc.container === 'loot')) { splitAsk = { from: d.from, to: t.loc, itemId: d.itemId, lootId: d.lootId ?? t.lootId }; emitSplit(); return true; }
    actions.transfer(d.from, t.loc, d.lootId ?? t.lootId);
    return true;
  }
  if (t.type === 'page') {
    if (!t.owned || d.lootId) return false;
    actions.moveToPage(d.from, t.page);
    return true;
  }
  if (t.type === 'bag') { actions.equipBag(d.from); return true; }
  if (t.type === 'ally') {
    if (d.from.kind !== 'grid' || d.from.container !== 'loot') return false;
    if (d.split) { splitAsk = { from: d.from, to: d.from, itemId: d.itemId, lootId: t.lootId, ally: true }; emitSplit(); return true; }
    actions.giveToRival(t.lootId, d.from.index); return true;
  }
  if (t.type === 'body') { if (d.lootId) return false; window.dispatchEvent(new CustomEvent('cr-drop-body', { detail: { itemId: d.itemId, region: t.region, from: d.from } })); return true; }
  if (t.type === 'quick') { if (d.lootId) return false; actions.setQuickPotion(d.itemId); return false; }
  if (t.type === 'sell') { if (d.lootId) return false; window.dispatchEvent(new CustomEvent('cr-drop-sell', { detail: d.from })); return true; }
  return false;
}

// Alt + arrastrar: petición pendiente de dividir (la enseña SplitPicker, montado en DragLayer)
let splitAsk: { from: Loc; to: Loc; itemId: string; lootId?: string; ally?: boolean } | null = null;
const splitListeners = new Set<() => void>();
const emitSplit = () => splitListeners.forEach((l) => l());
function useSplitAsk() { return useSyncExternalStore((l) => { splitListeners.add(l); return () => splitListeners.delete(l); }, () => splitAsk, () => null); }

/** Ventana para dividir un montón (05/12): icono y título con ✕; − número / total +; barra; «Montón original · Nuevo montón»; Cancelar | Dividir · n. */
export function SplitPicker({ itemId, qty, onOk, onClose, all = false, buttons, title }: { itemId: string; qty: number; onOk?: (n: number) => void; onClose: () => void;
  /** Se puede elegir el montón entero (coger del botín). */ all?: boolean;
  /** En lugar de Dividir: varios destinos (botín con aliado: «Para mí» y «Para …»). */ buttons?: { label: string; onOk: (n: number) => void; cls?: string; testId?: string }[];
  title?: string }) {
  const max = all ? qty : qty - 1;
  const min = 1;
  const [n, setN] = useState(Math.max(1, Math.min(max, Math.floor(qty / 2))));
  const clamp = (v: number) => Math.max(min, Math.min(max, v));
  const verb = all ? 'Coger' : 'Dividir';
  const btns = buttons ?? [{ label: verb, onOk: onOk ?? (() => {}), cls: 'btn-gold', testId: 'split-ok' }];
  const ttl = title ?? (all ? 'Coger del montón' : 'Dividir montón');
  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/60 fade-in" data-modal onMouseDown={(e) => e.target === e.currentTarget && onClose()} data-testid="split-picker"
      onKeyDown={(e) => {
        if (e.key === 'Enter') { btns[0].onOk(n); onClose(); }
        if (e.key === 'Escape') onClose();
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setN((v) => clamp(v + 1)); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setN((v) => clamp(v - 1)); }
      }}>
      <div className="panel panel-gold split-pick" data-testid="qty-picker" onWheel={(e) => setN((v) => clamp(v + (e.deltaY < 0 ? 1 : -1)))}>
        <div className="sp-head"><ItemIcon itemId={itemId} size={32} /><span className="sp-title">{ttl}</span>
          <button type="button" className="btn sp-x" onClick={onClose} aria-label="Cerrar" data-testid="split-cancel">✕</button></div>
        <div className="sp-row">
          <button type="button" className="btn sp-step" onClick={() => setN((v) => clamp(v - 1))} disabled={n <= min} aria-label="Uno menos" data-testid="split-minus"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><rect x="2" y="7" width="12" height="2" fill="currentColor" /></svg></button>
          <div className="sp-num"><b data-testid="split-n">{n}</b><small> / {qty}</small></div>
          <button type="button" className="btn sp-step" onClick={() => setN((v) => clamp(v + 1))} disabled={n >= max} aria-label="Uno más" data-testid="split-plus"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><rect x="2" y="7" width="12" height="2" fill="currentColor" /><rect x="7" y="2" width="2" height="12" fill="currentColor" /></svg></button>
        </div>
        <input type="range" min={min} max={Math.max(min, max)} disabled={max <= min} value={n} onChange={(e) => setN(+e.target.value)} className="sp-range" aria-label="Cantidad" autoFocus data-testid="split-range" />
        <div className="sp-foot">
          {btns.map((b) => <button key={b.label} className={`btn ${b.cls ?? ''}`} onClick={() => { b.onOk(n); onClose(); }} data-testid={b.testId}>{b.label}</button>)}
        </div>
      </div>
    </div>
  );
}

function SplitDrop() {
  const ask = useSplitAsk();
  if (!ask || ask.from.kind !== 'grid') return null;
  const g = getState();
  const close = () => { splitAsk = null; emitSplit(); };
  if ((ask.from.container as string) === 'pile' && ask.lootId) {
    const lid = ask.lootId, idx = ask.from.index;
    const st = (g.modal as { session?: { pile?: ItemStack[] } } | null)?.session?.pile?.[idx];
    if (!st) { close(); return null; }
    return <SplitPicker itemId={st.itemId} qty={st.qty} all title="Devolver al botín" onClose={close} onOk={(n) => actions.takeBackFromRival(lid, idx, n >= st.qty ? undefined : n)} />;
  }
  // Desde un cofre o bolsa abierta: coger una parte (el resto se queda dentro)
  if (ask.lootId && ask.from.container === 'loot') {
    const lg = g.chests[ask.lootId] ?? g.bags[ask.lootId]?.grid;
    const st = lg?.[ask.from.index];
    const a = ask, lid = ask.lootId;
    const idx = (a.from as { index: number }).index;
    // Al montón del aliado: dar solo una parte
    if (a.ally) { if (!st || st.qty < 2 || st.gold) { close(); actions.giveToRival(lid, idx); return null; }
      return <SplitPicker itemId={st.itemId} qty={st.qty} all onClose={close} onOk={(n) => actions.giveToRival(lid, idx, n >= st.qty ? undefined : n)} />; }
    if (!st || st.qty < 2) { close(); actions.transfer(a.from, a.to, lid); return null; }
    return <SplitPicker itemId={st.itemId} qty={st.qty} all onClose={close} onOk={(n) => (n >= st.qty ? actions.transfer(a.from, a.to, lid) : actions.takeFromLoot(lid, (a.from as { index: number }).index, n))} />;
  }
  const c = (containersFor(g, ask.lootId) ?? {}) as Record<string, (ItemStack | null)[] | undefined>;
  const st = c[ask.from.container]?.[ask.from.index];
  // Pila de uno o destino ocupado: se mueve como siempre
  const a = ask;
  if (!st || st.qty < 2 || a.to.kind !== 'grid' || c[a.to.container]?.[a.to.index]) { close(); actions.transfer(a.from, a.to, a.lootId); return null; }
  return <SplitPicker itemId={st.itemId} qty={st.qty} onClose={close} onOk={(n) => actions.splitTo(a.from, a.to, n, a.lootId)} />;
}

/** Manejador de `pointerdown` para una casilla con objeto. */
export function startPointerDrag(e: React.PointerEvent, from: Loc, itemId: string, lootId?: string, size?: { w: number; h: number }, uid?: string) {
  if (e.button !== 0 || state) return;
  const touch = e.pointerType !== 'mouse';
  // Escritorio: Alt + arrastrar. Táctil en la mazmorra: mantener pulsado y arrastrar (si es un montón, pregunta cuántos)
  const split = e.altKey || (touch && !!getState().expedition);
  const x0 = e.clientX, y0 = e.clientY;
  const src = e.currentTarget as HTMLElement;
  let grab = from.kind === 'grid' ? grabOf(src, x0, y0, size) : null;
  const findAt = (x: number, y: number) => gridTargetAt(x, y, grab) ?? targetAt(x, y);
  // 05/12: girar mientras se arrastra (R, clic derecho o un segundo dedo). Solo objetos que giran, desde la mochila o el almacén.
  const rotatable = from.kind === 'grid' && from.container !== 'loot' && from.container !== 'pocket' && canRotate(itemId) && !!size && size.w !== size.h;
  let rot = false;
  const toggleRot = () => {
    if (!rotatable || !dragging || !state || !size) return;
    rot = !rot;
    const sz = rot ? { w: size.h, h: size.w } : size;
    grab = { gx: Math.floor((sz.w - 1) / 2), gy: Math.floor((sz.h - 1) / 2), w: sz.w, h: sz.h };
    set({ ...state, size: sz, rot });
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const onKey = (ev: KeyboardEvent) => { if ((ev.key === 'r' || ev.key === 'R') && dragging) { ev.preventDefault(); ev.stopPropagation(); toggleRot(); } };
  const onCtx = (ev: MouseEvent) => { if (dragging && !touch) { ev.preventDefault(); ev.stopPropagation(); toggleRot(); } };
  const onTouchStart = (ev: TouchEvent) => { if (dragging && ev.touches.length >= 2) { if (ev.cancelable) ev.preventDefault(); toggleRot(); } };
  let armed = !touch;      // ratón: listo desde el principio; dedo: tras mantener pulsado
  let dragging = false;
  let pageTimer: number | undefined;
  let lastPage: string | null = null;
  const hold = touch ? window.setTimeout(() => { armed = true; navigator.vibrate?.(8); }, HOLD_MS) : undefined;

  let raf = 0;
  let overEl: HTMLElement | null = null;
  let px = x0, py = y0;
  // Cada cuadro como mucho: se coloca el icono y se busca el destino. Solo se avisa a React si cambia el destino.
  const frame = () => {
    raf = 0;
    const ty = touch ? py - TOUCH_LIFT : py;
    live.x = px; live.y = ty;
    const t = findAt(px, ty);
    const over = t?.raw ?? null;
    // El destino se ilumina directamente en el DOM: así no se vuelven a pintar todas las casillas al cruzar cada una
    if (t?.el !== overEl) { overEl?.classList.remove('drag-over'); overEl = t?.el ?? null; overEl?.classList.add('drag-over'); }
    // Pestaña del almacén: si se queda encima un momento, se abre esa página
    if (over !== lastPage) {
      window.clearTimeout(pageTimer); lastPage = over;
      const pt = over ? (JSON.parse(over) as DropTarget) : null;
      if (pt?.type === 'page' && pt.owned) pageTimer = window.setTimeout(() => actions.setStashPage(pt.page), PAGE_HOVER_MS);
    }
    if (!state) set({ from, lootId, itemId, size, uid, x: px, y: ty, touch, over, split, rot });
    // Solo los objetos grandes necesitan saber el destino (vista previa del hueco); así no se repinta en cada casilla
    else if (size && size.w * size.h > 1 && state.over !== over) set({ ...state, over });
    placeGhost();
  };
  const move = (x: number, y: number, ev?: Event) => {
    const dist = Math.hypot(x - x0, y - y0);
    if (!dragging) {
      if (!armed) { if (dist > TOUCH_SLOP) end(null); return; }   // dedo que se movió pronto: es desplazamiento
      if (dist < (touch ? 3 : MOUSE_SLOP)) return;
      dragging = true;
    }
    if (ev?.cancelable) ev.preventDefault();
    px = x; py = y;
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const onPointerMove = (ev: PointerEvent) => { if (!touch) move(ev.clientX, ev.clientY, ev); };
  const onTouchMove = (ev: TouchEvent) => {
    const t = ev.touches[0]; if (!t) return;
    // Solo se bloquea el desplazamiento cuando ya se mantuvo pulsado: así el panel sigue desplazándose con un gesto normal
    if (armed && ev.cancelable) ev.preventDefault();
    move(t.clientX, t.clientY);
  };
  const onUp = (ev: PointerEvent | TouchEvent) => {
    if ('touches' in ev && ev.touches.length > 0) return;   // se levantó el segundo dedo (girar): sigue arrastrando
    if (!('touches' in ev) && touch && !ev.isPrimary) return;
    let x = x0, y = y0;
    if ('clientX' in ev) { x = ev.clientX; y = ev.clientY; }
    else if (ev.changedTouches[0]) { x = ev.changedTouches[0].clientX; y = ev.changedTouches[0].clientY; }
    end(dragging ? findAt(x, touch ? y - TOUCH_LIFT : y)?.raw ?? null : null, true);
  };
  const onCancel = () => { if (!dragging) end(null); };
  const onContext = (ev: Event) => { if (touch) ev.preventDefault(); };

  function end(raw: string | null, released = false) {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    overEl?.classList.remove('drag-over'); overEl = null;
    window.clearTimeout(hold); window.clearTimeout(pageTimer);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('touchend', onUp);
    window.removeEventListener('contextmenu', onContext, true);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('contextmenu', onCtx, true);
    window.removeEventListener('touchstart', onTouchStart, true);
    if (!dragging) { if (released || !state) set(null); return; }
    suppressClickUntil = performance.now() + 350;
    const d = state;
    if (d && released && drop(d, raw)) { set(null); window.dispatchEvent(new Event('cr-dropped')); return; }
    // 05/12 (mazmorra): soltar fuera de la ventana del inventario = tirar el objeto al suelo (pide confirmación)
    if (d && released && !raw && !d.rot && d.from.kind === 'grid' && d.from.container === 'backpack' && getState().expedition && !d.lootId) {
      const ty = touch ? py - TOUCH_LIFT : py;
      const hit = document.elementFromPoint(px, ty) as HTMLElement | null;
      if (!hit?.closest('.dun-win')) { set(null); window.dispatchEvent(new CustomEvent('gv-drop-out', { detail: d.from })); return; }
    }
    // No vale: el icono vuelve a su casilla y desaparece
    const r = src.getBoundingClientRect();
    if (d) {
      set({ ...d, over: null, back: { x: r.left + r.width / 2, y: r.top + r.height / 2 } });
      window.setTimeout(() => set(null), 180);
    } else set(null);
  }

  window.addEventListener('keydown', onKey, true);
  window.addEventListener('contextmenu', onCtx, true);
  window.addEventListener('touchstart', onTouchStart, { capture: true, passive: false });
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
  if (touch) {
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onUp);
    // Mantener pulsado no debe abrir el menú del navegador ni el «clic derecho» del juego
    window.addEventListener('contextmenu', onContext, true);
  }
}

// ── Girar «en la mano» (04/12) ──
let heldOff: (() => void) | null = null;
export function heldRot(): boolean { return !!state?.held; }
export function cancelHeld() { heldOff?.(); }
let lastXY = { x: innerWidth / 2, y: innerHeight / 2 };
if (typeof window !== 'undefined') window.addEventListener('pointermove', (e) => { lastXY = { x: e.clientX, y: e.clientY }; }, { passive: true });
/** Deja el objeto girado pegado al puntero. Un clic/toque en un hueco válido lo suelta; Esc, clic derecho o R lo devuelven a su sitio. */
export function holdRotated(from: Loc, s: ItemStack, lootId: string | undefined, onDrop: (to: Loc, lootId: string | undefined, rot: boolean) => boolean) {
  if (state) return;
  // 05/12: igual que arrastrar, con ratón y con dedo. Se pulsa y se mueve: las casillas se marcan en verde (cabe) o rojo (no cabe);
  // al soltar en verde se coloca; en rojo o fuera, sigue en la mano. Esc, clic derecho o «Cancelar» lo devuelven a su sitio.
  let overEl: HTMLElement | null = null;
  let pressing = false, touchMode = false;
  let rot = true;
  const base = stackSize(s);
  const grabFor = (): Grab => { const z = rot ? { w: base.h, h: base.w } : base; return { gx: Math.floor((z.w - 1) / 2), gy: Math.floor((z.h - 1) / 2), w: z.w, h: z.h }; };
  let grab: Grab = grabFor();
  const flip = () => { rot = !rot; grab = grabFor(); if (state) set({ ...state, rot, size: { w: grab.w, h: grab.h }, over: null }); at(live.x, touchMode ? live.y + TOUCH_LIFT : live.y); };
  const isRot = (e: Event) => !!(e.target as HTMLElement | null)?.closest?.('[data-held-rot]');
  const findAt = (x: number, y: number) => gridTargetAt(x, y, grab) ?? targetAt(x, y);
  const at = (x: number, y: number) => {
    live.x = x; live.y = touchMode ? y - TOUCH_LIFT : y;
    const t = findAt(live.x, live.y);
    if (t?.el !== overEl) { overEl?.classList.remove('drag-over'); overEl = t?.el ?? null; overEl?.classList.add('drag-over'); }
    if (state && (state.over !== (t?.raw ?? null) || state.touch !== touchMode)) set({ ...state, over: t?.raw ?? null, touch: touchMode });
    placeGhost();
  };
  const isCancel = (e: Event) => !!(e.target as HTMLElement | null)?.closest?.('[data-held-cancel]');
  const move = (e: PointerEvent) => { if (e.pointerType === 'mouse' || pressing) at(e.clientX, e.clientY); };
  const down = (e: PointerEvent) => {
    if (isCancel(e)) { e.preventDefault(); e.stopPropagation(); return off(); }
    if (isRot(e)) { e.preventDefault(); e.stopPropagation(); return flip(); }
    e.preventDefault(); e.stopPropagation();
    if (e.button === 2) return flip();
    touchMode = e.pointerType !== 'mouse';
    pressing = true;
    at(e.clientX, e.clientY);
  };
  const up = (e: PointerEvent) => {
    if (!pressing) return;
    e.preventDefault(); e.stopPropagation();
    pressing = false;
    at(e.clientX, e.clientY);
    const raw = findAt(live.x, live.y)?.raw;
    const t = raw ? (JSON.parse(raw) as DropTarget) : null;
    if (t?.type === 'loc' && onDrop(t.loc, t.lootId, rot)) { suppressClickUntil = performance.now() + 350; off(); }
  };
  const swallow = (e: Event) => { if (isCancel(e) || isRot(e)) return; e.preventDefault(); e.stopPropagation(); };
  const noScroll = (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); };
  const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { swallow(e); off(); } else if (e.key === 'r' || e.key === 'R') { swallow(e); flip(); } };
  function off() {
    overEl?.classList.remove('drag-over');
    window.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerdown', down, true);
    window.removeEventListener('pointerup', up, true);
    window.removeEventListener('click', swallow, true);
    window.removeEventListener('contextmenu', swallow, true);
    window.removeEventListener('keydown', key, true);
    window.removeEventListener('touchmove', noScroll, true);
    heldOff = null;
    suppressClickUntil = performance.now() + 350;
    set(null);
  }
  heldOff = off;
  window.addEventListener('pointermove', move, true);
  window.addEventListener('pointerdown', down, true);
  window.addEventListener('pointerup', up, true);
  window.addEventListener('click', swallow, true);
  window.addEventListener('contextmenu', swallow, true);
  window.addEventListener('keydown', key, true);
  window.addEventListener('touchmove', noScroll, { capture: true, passive: false });
  live.x = lastXY.x; live.y = lastXY.y;
  set({ from, lootId, itemId: s.itemId, size: { w: grab.w, h: grab.h }, uid: s.uid, x: live.x, y: live.y, touch: false, over: null, held: true, rot: true });
  window.dispatchEvent(new Event('gv-held-start'));
}

/** Icono que sigue al puntero mientras se arrastra (se monta una vez, en App). */
export function DragLayer() {
  const d = useDrag();
  const ghost = useRef<HTMLDivElement>(null);
  useEffect(() => {
    document.documentElement.classList.toggle('is-dragging', !!d && !d.back);
  }, [d]);
  if (!d) return <SplitDrop />;
  const pos = d.back ?? live;
  return createPortal(<>
    {d.held && <div className="held-bar" data-testid="held-bar"><span>Verde cabe, rojo no.</span><button type="button" className="btn held-rot" data-held-rot data-testid="held-rot" aria-label="Girar" title="Girar (R)">⟳</button><button type="button" className="btn" data-held-cancel data-testid="held-cancel">Cancelar</button></div>}
    <div ref={(el) => { ghost.current = el; ghostEl = el; }} className={`drag-ghost ${d.back ? 'is-back' : ''}`}
      style={{ left: 0, top: 0, transform: `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%) ${d.rot ? 'rotate(90deg)' : 'rotate(-6deg)'}` }} aria-hidden data-testid="drag-ghost">
      <ItemIcon itemId={d.itemId} size={d.touch ? 56 : 48} />
    </div></>,
    document.body,
  );
}

/** Al soltar un objeto arrastrado se deja de marcar la casilla elegida. */
export function useClearOnDrop(clear: () => void) {
  useEffect(() => {
    const f = () => clear();
    window.addEventListener('cr-dropped', f);
    return () => window.removeEventListener('cr-dropped', f);
  }, [clear]);
}
