// Atuendos: la ranura «Atuendo» del Alijo, el selector para ponérselos y la Tienda donde se compran con oro.
// Un atuendo es un traje completo y solo estético; el arma y la secundaria se siguen viendo encima.
import { useEffect, useRef, useState } from 'react';
import { actions, useGame } from '../../state/store';
import { SKINS, SKIN_ORDER, type SkinDef } from '../../../core/data/skins';
import { buyBlock, ownsSkin, wornSkin } from '../../../core/skins';
import { heroUrl, iconUrl } from '../../../shared/art';
import { emptyEquipment } from '../../../core/inventory';
import { HeroSprite, Modal } from '../common';
import { useLayout } from '../../../config/ui';
import { sfx } from '../../audio';

const RARITY = { rare: { name: 'Raro', color: '#4f8cff' }, epic: { name: 'Épico', color: '#b07aff' }, legendary: { name: 'Legendario', color: '#ff9a3a' } } as const;
const fmt = (n: number) => n.toLocaleString('es-ES');

/** Ranura cosmética: mismo tamaño que las pequeñas, borde violeta y rombo. No admite objetos: al tocarla, el selector. */
export function SkinSlot({ onClick }: { onClick: () => void }) {
  const profile = useGame((s) => s.profile)!;
  const ch = profile.character;
  const worn = wornSkin(profile);
  return (
    <div className="flex flex-col items-center gap-0.5">
      <button className="slot slot-skin" onClick={() => { sfx('click'); onClick(); }} data-testid="slot-skin" data-item={worn ?? ''}
        aria-label={worn ? `Atuendo: ${SKINS[worn].name}. Cambiar` : 'Atuendo: ninguno. Elegir'} title={worn ? SKINS[worn].name : 'Atuendo'}>
        {worn
          ? <span className="block overflow-hidden" style={{ width: 36, height: 36 }}><img src={heroUrl(ch.classId, ch.appearance, 2, 0, 'idle', emptyEquipment(), worn)} className="pixelated max-w-none" style={{ marginTop: -2, marginLeft: -2 }} alt="" /></span>
          : <img src={iconUrl('robe_gold', 3)} width={30} height={30} className="pixelated opacity-25" alt="" />}
        <span className="slot-skin-gem" aria-hidden>◆</span>
      </button>
      <span className="text-[12px] uppercase tracking-wider text-[#c79bff]">Atuendo</span>
    </div>
  );
}

/** Selector: «Sin atuendo» y los tuyos, con vista previa sobre tu personaje y tu arma. */
export function SkinPicker({ onClose, onShop }: { onClose: () => void; onShop?: () => void }) {
  const profile = useGame((s) => s.profile)!;
  const ch = profile.character;
  const layout = useLayout();
  const scale = layout === 'phone' ? 3 : 5;
  const worn = wornSkin(profile);
  const owned = SKIN_ORDER.filter((id) => ownsSkin(profile, id));
  const pick = (id: string | null) => { actions.equipSkin(id); onClose(); };
  const tile = (id: string | null, name: string, sub: string) => (
    <button key={id ?? 'none'} className={`skin-tile ${worn === id ? 'on' : ''}`} onClick={() => pick(id)} aria-pressed={worn === id} data-testid={`pick-${id ?? 'none'}`}>
      <HeroSprite classId={ch.classId} appearance={ch.appearance} equipment={profile.equipment} skin={id} scale={scale} animate={false} />
      <span className="font-display text-sm text-parchment text-center leading-tight">{name}</span>
      <span className="text-[12px] text-stone-400">{worn === id ? 'Puesto' : sub}</span>
    </button>
  );
  return (
    <Modal onClose={onClose} wide testId="skin-picker">
      <h2 className="ui-ptitle border-0 !pt-0">Atuendo</h2>
      <p className="font-body text-stone-300 text-center text-[15px] -mt-1 mb-3">Solo cambia cómo te ven. Tu armadura sigue protegiéndote debajo.</p>
      <div className="flex gap-3 justify-center flex-wrap">
        {tile(null, 'Sin atuendo', 'Se ve tu armadura')}
        {owned.map((id) => tile(id, SKINS[id].name, 'Tuyo'))}
      </div>
      <p className="text-[12px] text-stone-400 text-center mt-3">
        {owned.length ? 'Consigue más en Atuendos.' : 'Aún no tienes atuendos. Los encontrarás en la pestaña Atuendos.'}
      </p>
      <div className="flex justify-center gap-2 mt-3">
        {onShop && <button className="btn" onClick={() => { onClose(); onShop(); }} data-testid="picker-to-shop">Ver atuendos</button>}
        <button className="btn" onClick={onClose}>Cerrar</button>
      </div>
    </Modal>
  );
}

/** Tienda de atuendos (05/12): carrusel. El elegido grande en el centro con el brillo de su rareza; a los lados el anterior
 *  y el siguiente, pequeños y apagados. Flechas, ← →, arrastrar o tocar un lateral para girar. Se paga con oro del juego. */
export function Tienda() {
  const profile = useGame((s) => s.profile)!;
  const ch = profile.character;
  // Escala entera según el alto disponible (el sprite mide 20×26)
  const [vh, setVh] = useState(window.innerHeight);
  const [vw, setVw] = useState(window.innerWidth);
  useEffect(() => { const f = () => { setVh(window.innerHeight); setVw(window.innerWidth); }; window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  const big = Math.max(3, Math.min(20, Math.floor(vw * 0.4 / 20), Math.floor((vh - (vh < 600 ? 200 : 340)) / 26)));
  const small = Math.max(3, Math.min(Math.floor(big * 0.55), Math.floor(vw * 0.16 / 20)));
  const worn = wornSkin(profile);
  const n = SKIN_ORDER.length;
  const [idx, setIdx] = useState(() => Math.max(0, SKIN_ORDER.indexOf(worn ?? '')));
  const [dir, setDir] = useState<1 | -1>(1);
  const [confirm, setConfirm] = useState<SkinDef | null>(null);
  const [bought, setBought] = useState<SkinDef | null>(null);
  const go = (d: 1 | -1) => { setDir(d); setIdx((i) => (i + d + n) % n); sfx('click'); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (confirm || bought) return; if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });
  const drag = useRef<number | null>(null);
  const id = SKIN_ORDER[idx];
  const s = SKINS[id];
  const r = RARITY[s.rarity];
  const has = ownsSkin(profile, id);
  const on = worn === id;
  const block = buyBlock(profile, id);
  const side = (d: 1 | -1) => {
    const sid = SKIN_ORDER[(idx + d + n) % n];
    return (
      <button className={`tk-side ${d < 0 ? 'l' : 'r'}`} onClick={() => go(d)} aria-label={d < 0 ? 'Atuendo anterior' : 'Atuendo siguiente'} data-testid={`shop-${d < 0 ? 'prev' : 'next'}`}>
        <HeroSprite classId={ch.classId} appearance={ch.appearance} equipment={profile.equipment} skin={sid} scale={small} animate={false} />
        <span className="tk-side-name">{SKINS[sid].name}</span>
      </button>
    );
  };
  return (
    <div className="h-full overflow-y-auto scroll-thin" style={{ padding: '0 max(var(--pad), env(safe-area-inset-right)) var(--pad) max(var(--pad), env(safe-area-inset-left))' }} data-testid="shop">
      <section className="panel tk" style={{ ['--rc' as string]: r.color }}>
        <div className="tk-stage"
          onPointerDown={(e) => { drag.current = e.clientX; }}
          onPointerUp={(e) => { if (drag.current != null && Math.abs(e.clientX - drag.current) > 50) go(e.clientX < drag.current ? 1 : -1); drag.current = null; }}>
          <button className="tk-arrow" onClick={() => go(-1)} aria-label="Anterior" data-testid="shop-arrow-prev">‹</button>
          {n > 2 && side(-1)}
          <div className="tk-center" data-testid={`skin-card-${id}`}>
            <div className="tk-glow" aria-hidden />
            <div key={id} className={`tk-hero ${dir > 0 ? 'from-r' : 'from-l'}`}>
              <HeroSprite classId={ch.classId} appearance={ch.appearance} equipment={profile.equipment} skin={id} scale={big} />
            </div>
            <div className="tk-base" aria-hidden />
          </div>
          {n > 1 && side(1)}
          <button className="tk-arrow" onClick={() => go(1)} aria-label="Siguiente" data-testid="shop-arrow-next">›</button>
        </div>
        <div key={`i-${id}`} className="tk-info">
          <div className="tk-rar">{r.name}</div>
          <div className="tk-name" title={s.description}>{s.name}</div>
        </div>
        <div className="tk-buy">
          {has ? (
            on
              ? <div className="btn tk-btn opacity-80 grid place-items-center" data-testid={`skin-equipped-${id}`}>✓ Equipado</div>
              : <button className="btn btn-gold tk-btn" onClick={() => actions.equipSkin(id)} data-testid={`skin-equip-${id}`}>Equipar</button>
          ) : (
            <>
              <button className="btn btn-gold tk-btn" disabled={!!block} onClick={() => setConfirm(s)} aria-label={`Comprar por ${fmt(s.price.amount)} oro`} title={block ?? 'Comprar'} data-testid={`shop-buy-${id}`}>
                <img src={iconUrl('coin', 3)} width={30} height={30} className="pixelated" alt="" />{fmt(s.price.amount)}
              </button>
            </>
          )}
        </div>
        <div className="tk-dots" role="tablist">
          {SKIN_ORDER.map((d, i) => <button key={d} role="tab" aria-selected={i === idx} aria-label={SKINS[d].name} className={i === idx ? 'on' : ''} onClick={() => { setDir(i > idx ? 1 : -1); setIdx(i); sfx('click'); }} data-testid={`shop-dot-${d}`}><span /></button>)}
        </div>
      </section>

      {confirm && (
        <Modal onClose={() => setConfirm(null)} testId="skin-confirm">
          <h2 className="ui-ptitle border-0 !pt-0">¿Comprar este atuendo?</h2>
          <div className="flex items-center gap-4">
            <HeroSprite classId={ch.classId} appearance={ch.appearance} equipment={profile.equipment} skin={confirm.id} scale={4} animate={false} />
            <div className="font-body">
              <div className="font-display text-xl text-parchment">{confirm.name}</div>
              <div className="text-stone-300 mt-1">Precio: <span className="text-gold">{fmt(confirm.price.amount)} oro</span></div>
              <div className="text-stone-400 text-sm">Te quedarán {fmt(profile.gold - confirm.price.amount)} de oro. Es tuyo para siempre: no ocupa sitio y no se pierde al morir.</div>
            </div>
          </div>
          <div className="flex gap-2 mt-4 justify-end flex-wrap">
            <button className="btn" onClick={() => setConfirm(null)} data-testid="skin-confirm-cancel">Cancelar</button>
            <button className="btn btn-gold" onClick={() => { if (actions.buySkin(confirm.id)) setBought(confirm); setConfirm(null); }} data-testid="skin-confirm-ok">Comprar por {fmt(confirm.price.amount)} oro</button>
          </div>
        </Modal>
      )}
      {bought && (
        <Modal onClose={() => setBought(null)} testId="skin-bought">
          <h2 className="ui-ptitle border-0 !pt-0">¡Es tuyo!</h2>
          <p className="font-body text-lg text-center">{bought.name} ya está en tu colección. ¿Te lo pones ahora?</p>
          <div className="flex gap-2 mt-4 justify-center flex-wrap">
            <button className="btn" onClick={() => setBought(null)} data-testid="skin-bought-later">Más tarde</button>
            <button className="btn btn-gold" onClick={() => { actions.equipSkin(bought.id); setBought(null); }} data-testid="skin-bought-equip">Ponérmelo</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
