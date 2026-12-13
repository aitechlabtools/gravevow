// ════════════════════════════════════════════════════════════════════
// Círculos de los beneficios de comida y bebida en la mazmorra (12/12, docs/plan-beneficios-comida.md).
// Junto al botón de pociones y del mismo tamaño. Icono en el centro y un anillo de píxeles que se vacía
// como un reloj, del color de la rareza. Sin beneficios no ocupan sitio.
// ════════════════════════════════════════════════════════════════════
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { actions, useGame } from '../state/store';
import { getItem, RARITY_INFO } from '../../core/data/items';
import { buffEnding, buffText, slotOf as slotOfId, SLOT_NAME, type ActiveBuff, type BuffSlot } from '../../core/foodBuffs';
import { ItemIcon } from './inventory';
import { drawIcon, iconUrl } from '../../shared/art';
import { Modal } from './common';
import { buffLine } from '../../core/foodBuffs';

const ringCache = new Map<string, string>();

/** Anillo de `px` × `px` píxeles (se pinta a ×2): lo que queda, en el color; lo gastado, en gris oscuro.
 *  13/12: sin contorno ni fondo de botón; un borde plano de 1 píxel oscuro por dentro y por fuera del propio anillo
 *  hace que se lea sobre suelo claro y oscuro. */
function ringUrl(frac: number, color: string, px: number): string {
  const steps = Math.max(0, Math.min(64, Math.round(frac * 64)));
  const key = `${steps}|${color}|${px}`;
  const hit = ringCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d')!;
  const outer = px / 2 - 1.5;
  const inner = outer - 2.5;
  for (let y = 0; y < px; y++)
    for (let x = 0; x < px; x++) {
      const dx = x + 0.5 - px / 2;
      const dy = y + 0.5 - px / 2;
      const r = Math.hypot(dx, dy);
      if (r < inner - 1 || r > outer + 1) continue;
      if (r < inner || r > outer) { g.fillStyle = '#0b0a0f'; g.fillRect(x, y, 1, 1); continue; }
      const ang = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
      g.fillStyle = ang / 360 <= steps / 64 && steps > 0 ? color : '#2a2830';
      g.fillRect(x, y, 1, 1);
    }
  const url = c.toDataURL();
  ringCache.set(key, url);
  return url;
}

/** Desplazamiento (en píxeles del sprite) para centrar a la vista lo dibujado dentro de su cuadrícula de 12 × 12. */
const centerCache = new Map<string, [number, number]>();
function spriteCenter(key: string): [number, number] {
  const hit = centerCache.get(key);
  if (hit) return hit;
  const d = drawIcon(key).getContext('2d')!.getImageData(0, 0, 12, 12).data;
  let x0 = 12, x1 = -1, y0 = 12, y1 = -1;
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (d[(y * 12 + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const off: [number, number] = x1 < 0 ? [0, 0] : [Math.round(5.5 - (x0 + x1) / 2), Math.round(5.5 - (y0 + y1) / 2)];
  centerCache.set(key, off);
  return off;
}

/** Tono más bajo del color de la rareza (último tramo). */
function dim(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v * 0.6).toString(16).padStart(2, '0');
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
}

/** 13/12: fila bajo la ficha del héroe (comida a la izquierda, bebida a la derecha). `size`: dibujo; la zona pulsable mide al menos 44 px. */
export function BuffRow({ size, vertical = false }: { size: number; vertical?: boolean }) {
  const buffs = useGame((s) => s.expedition?.foodBuffs);
  const [open, setOpen] = useState<BuffSlot | null>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!(e.target as Element | null)?.closest?.('[data-buff-ring]')) setOpen(null); };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [open]);
  const slots = (['food', 'drink'] as BuffSlot[]).filter((k) => buffs?.[k]);
  if (!slots.length) return null;
  return (
    <div className={`flex items-center gap-2 ${vertical ? 'flex-col' : ''}`} data-testid="buff-row">
      {slots.map((k) => <Ring key={k} slot={k} b={buffs![k]!} size={size} side={vertical} open={open === k} setOpen={(v) => setOpen(v ? k : null)} />)}
    </div>
  );
}

function Ring({ slot, b, size, side, open, setOpen }: { slot: BuffSlot; b: ActiveBuff; size: number; side: boolean; open: boolean; setOpen: (v: boolean) => void }) {
  const def = getItem(b.itemId);
  const color = RARITY_INFO[def.rarity].color;
  const low = buffEnding(b);
  const px = Math.floor(size / 2);
  const url = ringUrl(b.left / b.total, low ? dim(color) : color, px);
  const hit = Math.max(44, size);
  const [ox, oy] = spriteCenter(def.icon);
  const panel = useRef<HTMLDivElement>(null);
  // El panel se abre hacia abajo y a la derecha; si no cabe, se recoloca dentro de la pantalla
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.right > innerWidth - 8) el.style.left = `${Math.min(0, innerWidth - 8 - r.right)}px`;
    if (r.bottom > innerHeight - 8) { el.style.top = 'auto'; el.style.bottom = `${hit + 6}px`; }
  }, [open, hit]);
  return (
    <div className="relative" data-buff-ring onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button className={`buff-ring ${low ? 'is-ending' : ''}`} style={{ width: hit, height: hit }}
        onClick={() => setOpen(!open)} aria-label={`${def.name}: ${buffText(b.itemId)}, quedan ${b.left} pulsos`} data-testid={`buff-${slot}`}>
        <img src={url} alt="" aria-hidden className="pixelated absolute" style={{ width: px * 2, height: px * 2, left: (hit - px * 2) / 2, top: (hit - px * 2) / 2 }} draggable={false} />
        <img src={iconUrl(def.icon, 2)} alt="" aria-hidden className="pixelated absolute" style={{ width: 24, height: 24, left: (hit - 24) / 2 + ox * 2, top: (hit - 24) / 2 + oy * 2 }} draggable={false} />
      </button>
      {open && (
        <div ref={panel} className="panel p-3 text-sm absolute z-30" style={{ ...(side ? { top: 0, left: hit + 6 } : { top: hit + 6, left: 0 }), width: 230, borderColor: color }} data-testid="buff-panel">
          <div className="font-semibold" style={{ color }}>{def.name}</div>
          <div className="text-heal">{buffText(b.itemId)}</div>
          <div className="text-stone-300 text-xs mt-1">Quedan {b.left} pulsos · {SLOT_NAME[slot]}</div>
        </div>
      )}
    </div>
  );
}

/** «Reemplazará: [nombre], quedan N pulsos», con Cancelar y Comer (o Beber). */
export function BuffConfirm() {
  const c = useGame((s) => s.buffConfirm);
  const old = useGame((s) => {
    const id = s.buffConfirm?.itemId;
    if (!id) return null;
    const buffs = s.combat ? s.combat.state.combatants.find((x) => x.id === 'player')?.foodBuffs : s.expedition?.foodBuffs;
    return buffs?.[slotOfId(id)] ?? null;
  });
  if (!c || !old) return null;
  const def = getItem(c.itemId);
  const was = getItem(old.itemId);
  const drink = slotOfId(c.itemId) === 'drink';
  const close = () => actions.closeBuffConfirm();
  return (
    <Modal onClose={close} testId="buff-confirm">
      <h3 className="font-display text-gold text-lg mb-2">¿{drink ? 'Beber' : 'Comer'} {def.name.toLowerCase()}?</h3>
      <div className="flex items-center gap-3 mb-2">
        <ItemIcon itemId={old.itemId} size={36} />
        <p className="text-sm">Reemplazará: <b style={{ color: RARITY_INFO[was.rarity].color }}>{was.name}</b>, quedan {old.left} pulsos.</p>
      </div>
      <p className="text-xs text-stone-300 mb-4">Nuevo: {buffLine(c.itemId)}.</p>
      <div className="flex gap-3 justify-end">
        <button className="btn" style={{ minHeight: 44 }} onClick={close} autoFocus data-testid="buff-cancel">Cancelar</button>
        <button className="btn btn-gold" style={{ minHeight: 44 }} onClick={() => { const loc = c.loc; actions.closeBuffConfirm(); actions.eat(loc, true); }} data-testid="buff-ok">{drink ? 'Beber' : 'Comer'}</button>
      </div>
    </Modal>
  );
}
