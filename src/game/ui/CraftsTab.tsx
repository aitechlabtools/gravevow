// Pestaña Oficios (13/12, fase 2): los nueve oficios en 3 × 3 a pantalla completa y cómo vas en cada uno.
// Al tocar (o pasar el ratón) una casilla: rango, experiencia que falta, lo siguiente que desbloqueas y dónde se practica.
// En el móvil la casilla «se da la vuelta» y enseña esos datos en su sitio. Diseño: docs/diseno-profesiones.md (7.2).
import { useEffect, useState } from 'react';
import { CRAFT_LOOK, CRAFT_ORDER, CRAFTS, RANK_COLOR, type CraftId } from '../../config/crafts';
import { VENDORS } from '../../core/data/vendors';
import { StationArt } from './StationPanels';
import { ItemIcon } from './inventory';
import { useLayout } from '../../config/ui';
import { craftOf, nextUnlock, rankOf, xpNext } from '../../core/crafts';
import { PixelIcon } from '../../shared/community';
import { useGame } from '../state/store';
import { useIsTouch } from '../../shared/device';

export function CraftsTab() {
  const layout = useLayout();
  const phone = layout === 'phone';
  const touch = useIsTouch();
  const [open, setOpen] = useState<CraftId | null>(null);
  useEffect(() => {
    if (!open || !touch) return;
    const close = (e: PointerEvent) => { if (!(e.target as Element | null)?.closest?.('[data-craft-card]')) setOpen(null); };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [open, touch]);
  return (
    <div className={`crafts-grid ${phone ? 'is-phone' : ''}`} data-testid="crafts">
      {CRAFT_ORDER.map((id) => <CraftCard key={id} id={id} phone={phone} open={open === id}
        onToggle={() => setOpen(open === id ? null : id)} onHover={touch ? undefined : (v) => setOpen(v ? id : null)} />)}
    </div>
  );
}

function CraftCard({ id, phone, open, onToggle, onHover }: { id: CraftId; phone: boolean; open: boolean; onToggle: () => void; onHover?: (v: boolean) => void }) {
  const profile = useGame((s) => s.profile)!;
  const def = CRAFTS[id];
  const { level, xp } = craftOf(profile, id);
  const need = xpNext(level);
  const rank = rankOf(level);
  const color = RANK_COLOR[rank.rarity];
  const next = nextUnlock(profile, id);
  const pct = need ? Math.round((xp / need) * 100) : 100;
  const look = CRAFT_LOOK[id];
  const vendor = look.vendor ? VENDORS[look.vendor as keyof typeof VENDORS] : null;
  // 13/12: ficha visual: imagen (estación o herramienta), EXP en la esquina y lo siguiente con su icono
  const info = (
    <>
      <span className="craft-info-xp" data-testid="craft-info-xp">{need ? `${xp}/${need} EXP` : 'Nivel máximo'}</span>
      <span className="craft-info-art">
        {look.station ? <StationArt id={look.station} scale={phone ? 2 : 5} badge={false} /> : <ItemIcon itemId={look.tool!} size={phone ? 40 : 120} />}
        {vendor && <span className="craft-info-who">{vendor.name}</span>}
      </span>
      <span className="craft-info-body">
        <span className="font-display craft-info-name">{def.name}</span>
        <span className="craft-info-rank" style={{ color }}>{rank.name} · Nivel {level}</span>
        {next ? <span className="craft-next" data-testid="craft-next">
          <span className="craft-next-lv" style={{ borderColor: color, color }}>Nv {next.level}</span>
          {next.itemId && <ItemIcon itemId={next.itemId} size={phone ? 24 : 44} />}
          <span className="min-w-0"><span className="block text-stone-400 text-[0.85em]">Siguiente</span><b className="text-parchment">{next.name}</b></span>
        </span> : <span className="text-stone-400">Lo tienes todo abierto.</span>}
      </span>
    </>
  );
  return (
    <div className="craft-cell" data-craft-card onMouseEnter={onHover && (() => onHover(true))} onMouseLeave={onHover && (() => onHover(false))}>
      <button type="button" className="craft-card" style={open ? { borderColor: color } : undefined} onClick={onToggle}
        aria-expanded={open} aria-label={`${def.name}: nivel ${level}, ${rank.name}`} data-testid={`craft-${id}`}>
        <span className="craft-ico" style={{ borderColor: color }}><PixelIcon rows={def.icon} size={phone ? 36 : 72} color={color} /></span>
        <span className="craft-txt">
          <span className="craft-name">{def.name}</span>
          <span className="craft-meta"><span style={{ color }}>Nivel {level}</span><span className="text-stone-400" data-testid={`craft-xp-${id}`}>{need ? `${xp}/${need}` : 'Máx.'}</span></span>
          <span className="craft-bar"><i style={{ width: `${pct}%`, background: color }} /></span>
        </span>
      </button>
      {open && <div className="craft-info" style={{ borderColor: color }} data-testid="craft-info">{info}</div>}
    </div>
  );
}
