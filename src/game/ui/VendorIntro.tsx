// 22/12: un mercader te presenta a otro. Arriba, quien habla (busto y frase); debajo, el mercader nuevo.
// Sale al cobrar el capítulo, cuando se cierra la recompensa. Si hay varios, uno detrás de otro.
import { useEffect, useState } from 'react';
import { actions, useGame } from '../state/store';
import { INTRO_LINE } from '../../core/intro';
import { VENDORS, type VendorId } from '../../core/data/vendors';
import { useLayout } from '../../config/ui';
import { g } from '../../core/gender';
import { DialogBust } from './DialogBust';
import { sfx } from '../audio';

export function VendorIntroLayer({ onVisit }: { onVisit: (v: VendorId) => void }) {
  const more = useGame((s) => s.vendorIntros.length > 1);
  const next = useGame((s) => s.vendorIntros[0]);
  const layout = useLayout();
  const [free, setFree] = useState(false);
  useEffect(() => {
    if (!next) { setFree(false); return; }
    const tick = () => setFree(!document.querySelector('[data-modal]:not([data-testid="vendor-intro"])'));
    const first = setTimeout(tick, 60), t = setInterval(tick, 200);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [next]);
  if (!next || !free) return null;
  const [by, who] = next;
  const v = VENDORS[who];
  const phone = layout === 'phone';
  return (
    <div className="absolute inset-0 z-[95] flex items-center justify-center bg-black/75 fade-in" data-modal data-testid="vendor-intro" data-by={by} data-who={who} role="dialog" aria-modal="true" aria-label={`${VENDORS[by].name} te presenta a ${v.name}`}>
      <div className="panel panel-gold vintro" key={who}>
        <div className="vintro-by">
          <DialogBust who={by} side={phone ? 72 : 106} />
          <div className="min-w-0">
            <div className="dlg-name" data-testid="vendor-intro-by">{VENDORS[by].name}</div>
            <p className="vintro-line">«{g(INTRO_LINE[who] ?? `Te presento a ${v.name}.`)}»</p>
          </div>
        </div>
        <div className="vintro-new">
          <div className="vintro-tag"><i className="dlg-dia on" />Nuevo mercader desbloqueado<i className="dlg-dia on" /></div>
          <DialogBust who={who} side={phone ? 89 : 140} />
          <div className="vintro-name" data-testid="vendor-intro-name">{v.name}</div>
          <div className="vintro-role">{v.role} · Ya puedes visitarlo en el Bastión.</div>
          {/* 22/12: «Visitar» lleva a su puesto; si hay más presentaciones detrás, primero se ven todas */}
          <div className="vintro-btns">
            {more ? <button type="button" className="btn btn-gold vintro-ok" onClick={() => { sfx('click'); actions.vendorIntroDone(); }} data-testid="vendor-intro-next">Siguiente →</button> : <>
              <button type="button" className="btn vintro-ok" onClick={() => { sfx('click'); actions.vendorIntroDone(); }} data-testid="vendor-intro-later">Más tarde</button>
              <button type="button" className="btn btn-gold vintro-ok" onClick={() => { sfx('click'); actions.vendorIntroDone(); onVisit(who); }} data-testid="vendor-intro-visit">Visitar a {v.name}</button>
            </>}
          </div>
        </div>
      </div>
    </div>
  );
}
