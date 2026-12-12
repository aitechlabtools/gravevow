// ════════════════════════════════════════════════════════════════════
// Círculos de los beneficios de comida y bebida en la mazmorra (12/12, docs/plan-beneficios-comida.md).
// Junto al botón de pociones y del mismo tamaño. Icono en el centro y un anillo de píxeles que se vacía
// como un reloj, del color de la rareza. Sin beneficios no ocupan sitio.
// ════════════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { actions, useGame } from '../state/store';
import { getItem, RARITY_INFO } from '../../core/data/items';
import { buffEnding, buffText, slotOf as slotOfId, SLOT_NAME, type ActiveBuff, type BuffSlot } from '../../core/foodBuffs';
import { ItemIcon } from './inventory';
import { Modal } from './common';
import { buffLine } from '../../core/foodBuffs';

const ringCache = new Map<string, string>();

/** Anillo de `px` × `px` píxeles (la mitad del botón; se pinta a ×2): lo que queda, en el color; lo gastado, en gris oscuro. */
function ringUrl(frac: number, color: string, px: number): string {
  const steps = Math.max(0, Math.min(64, Math.round(frac * 64)));
  const key = `${steps}|${color}|${px}`;
  const hit = ringCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d')!;
  const outer = px / 2 - 0.5;
  for (let y = 0; y < px; y++)
    for (let x = 0; x < px; x++) {
      const dx = x + 0.5 - px / 2;
      const dy = y + 0.5 - px / 2;
      const r = Math.hypot(dx, dy);
      if (r < outer - 2.5 || r > outer) continue;
      const ang = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
      g.fillStyle = ang / 360 <= steps / 64 && steps > 0 ? color : '#2a2830';
      g.fillRect(x, y, 1, 1);
    }
  const url = c.toDataURL();
  ringCache.set(key, url);
  return url;
}

/** Tono más bajo del color de la rareza (último tramo). */
function dim(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v * 0.6).toString(16).padStart(2, '0');
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
}

export function FoodBuffRings({ size }: { size: number }) {
  const buffs = useGame((s) => s.expedition?.foodBuffs);
  const [open, setOpen] = useState<BuffSlot | null>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!(e.target as Element | null)?.closest?.('[data-buff-ring]')) setOpen(null); };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [open]);
  // La comida queda junto a la poción y la bebida a su izquierda
  const slots = (['drink', 'food'] as BuffSlot[]).filter((k) => buffs?.[k]);
  if (!slots.length) return null;
  return (
    <>
      {slots.map((k) => <Ring key={k} slot={k} b={buffs![k]!} size={size} open={open === k} setOpen={(v) => setOpen(v ? k : null)} />)}
    </>
  );
}

function Ring({ slot, b, size, open, setOpen }: { slot: BuffSlot; b: ActiveBuff; size: number; open: boolean; setOpen: (v: boolean) => void }) {
  const def = getItem(b.itemId);
  const color = RARITY_INFO[def.rarity].color;
  const low = buffEnding(b);
  const px = Math.floor(size / 2);
  const url = ringUrl(b.left / b.total, low ? dim(color) : color, px);
  return (
    <div className="relative" data-buff-ring onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button className={`touch-btn buff-ring ${low ? 'is-ending' : ''}`} style={{ width: size, height: size, ['--ring' as string]: color }}
        onClick={() => setOpen(!open)} aria-label={`${def.name}: ${buffText(b.itemId)}, quedan ${b.left} pulsos`} data-testid={`buff-${slot}`}>
        <img src={url} alt="" aria-hidden className="pixelated absolute" style={{ width: px * 2, height: px * 2, left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }} draggable={false} />
        <ItemIcon itemId={b.itemId} size={size >= 60 ? 36 : 24} />
      </button>
      {open && (
        <div className="panel p-3 text-sm absolute z-30" style={{ bottom: size + 8, right: 0, width: 230, borderColor: color }} data-testid="buff-panel">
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
