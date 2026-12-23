// Cartel del tutorial inicial de expedición: «Paso N de 8», la indicación (de ratón o de toque) y «Saltar» con
// confirmación. Resalta lo que hay que tocar (`tut-pulse`); la flecha sobre el mapa la pone la escena.
// Datos y guion: core/data/tutorial.ts.
import { g } from '../../core/gender';
import { useEffect, useRef, useState } from 'react';
import { actions, useGame } from '../state/store';
import { TUTORIAL_PARTS, TUTORIAL_STEPS, TUTORIAL_WEAPON, type TutorialStep } from '../../core/data/tutorial';
import { useIsTouch } from '../../shared/device';
import { rich } from './MiniTutorial';
import { DialogBust } from './DialogBust';
import { useLayout } from '../../config/ui';
import { reveal } from './reveal';
import { sfx } from '../audio';

/** Selectores de lo que se resalta en este paso, por orden de preferencia. */
function selectors(step: TutorialStep, weapon: string, touch: boolean): string[] {
  if (step.highlight) return step.highlight.map((x) => x.replace('{weapon}', weapon));
  if (step.target && 'ui' in step.target) return [`[data-testid="${touch && step.target.ui === 'btn-potion' ? 'touch-potion' : step.target.ui}"]`];
  return [];
}

/** 22/12: ¿se ve de verdad? En móvil resaltaba el «Comer» de la ficha lateral cerrada, fuera de la pantalla. */
function onScreen(e: Element): boolean {
  const r = e.getBoundingClientRect();
  return r.width > 0 && r.left < innerWidth && r.right > 0 && getComputedStyle(e).visibility !== 'hidden';
}

/** Ventana o ficha lateral en la que está: si lo que se ve en ese punto es de otra, el elemento está tapado (23/12: la ficha del objeto). */
const layerOf = (e: Element) => e.closest('.ui-drawer, .ui-drawer-shade, [data-modal]');

/**
 * 22/12: marco flotante sobre lo que hay que tocar. Va por encima de todo y no dentro del botón: así ningún panel con
 * desplazamiento lo corta (en el botín, a «Coger» le faltaban el borde derecho y el de abajo). Se esconde si otra ventana lo tapa.
 */
function TutRing({ sels }: { sels: string }) {
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = sels.split('|');
    let el: Element | null = null, raf = 0, last = 0, shown = '-'; // «-»: al cambiar de paso, el marco del anterior se quita
    const find = () => {
      let now: Element | null = null;
      // 20/12: el primero que se vea (puede haber copias ocultas, p. ej. los botones de la ficha en el móvil)
      for (const q of list) { now = [...document.querySelectorAll(q)].find(onScreen) ?? null; if (now) break; }
      if (now !== el) { el?.classList.remove('tut-pulse'); el = now; reveal(el); }
      // React rehace el `class` al repintar: se vuelve a poner si se ha perdido
      if (el && !el.classList.contains('tut-pulse')) el.classList.add('tut-pulse');
    };
    const place = (t: number) => {
      raf = requestAnimationFrame(place);
      if (t - last > 90) { last = t; find(); }
      const r = ring.current; if (!r) return;
      // En la silueta, la zona que se toca es mayor que la parte dibujada: se rodea el dibujo
      const b = el?.isConnected ? (el.querySelector(':scope > polygon, :scope > path') ?? el).getBoundingClientRect() : null;
      const hit = b && b.width ? document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) : null;
      const pos = b && hit && layerOf(hit) === layerOf(el!) ? `${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.width)},${Math.round(b.height)}` : '';
      if (pos === shown) return;
      shown = pos;
      r.style.display = pos ? 'block' : 'none';
      if (pos) { const [x, y, w, h] = pos.split(',').map(Number); Object.assign(r.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` }); }
    };
    find(); raf = requestAnimationFrame(place);
    return () => { cancelAnimationFrame(raf); el?.classList.remove('tut-pulse'); };
  }, [sels]);
  return <div ref={ring} className="tut-ring" style={{ display: 'none' }} aria-hidden data-testid="tut-ring" />;
}

/** Pasos que se ven también durante el combate (los demás esperan a que acabe). */
const IN_COMBAT = new Set(['attack', 'special', 'together']);

export function TutorialGuide() {
  const t = useGame((s) => s.tutorial)!;
  const classId = useGame((s) => s.profile?.character.classId ?? 'warrior');
  const touch = useIsTouch();
  const step = TUTORIAL_STEPS[t.step];
  // 23/12: en combate, solo los pasos de combate y nunca en la pantalla de victoria; la curación espera a «Continuar»
  const fighting = useGame((s) => !!s.combat), over = useGame((s) => !!s.combat?.state.outcome);
  const on = !!step && (!fighting || (!over && IN_COMBAT.has(step.id)));
  const sels = on ? selectors(step, TUTORIAL_WEAPON[classId], touch).join('|') : '';
  return <>{sels && <TutRing sels={sels} />}<GuideCard /></>;
}

function GuideCard() {
  const t = useGame((s) => s.tutorial)!;
  const inCombat = useGame((s) => !!s.combat && !s.combat.state.outcome);
  const combatOpen = useGame((s) => !!s.combat);
  const touch = useIsTouch();
  const channel = useGame((s) => s.hud.channel);
  const [ask, setAsk] = useState(false);
  const talking = useGame((s) => s.modal?.type === 'rival');
  const phone = useLayout() === 'phone';
  const step = TUTORIAL_STEPS[t.step];
  if (!step) return null;
  // Combate: solo sus propios pasos (y no en la pantalla de resultado). Al canalizar el portal se aparta.
  if (combatOpen && !(inCombat && IN_COMBAT.has(step.id))) return null;
  if (channel > 0) return null;
  // Hablando con Osric, la explicación va dentro de la conversación
  if (talking) return null;
  const text = g(touch ? step.touch : step.desktop);
  return (
    <div className={`tut-guide tg2 panel panel-gold ${inCombat ? 'in-combat' : ''}`} role="status" aria-live="polite" data-testid="tutorial-guide" data-step={step.id}>
      <DialogBust who="intendant" side={phone ? 55 : 89} />
      <div className="tg-body">
        <div className="tg-head">
          <span className="dlg-name" data-testid="tutorial-count">Paso {step.part} de {TUTORIAL_PARTS}</span>
          <span className="dlg-dots" aria-hidden>{Array.from({ length: TUTORIAL_PARTS }, (_, k) => <i key={k} className={`dlg-dia ${k < step.part ? 'on' : ''}`} />)}</span>
          {!ask && <button className="tut-skip" onClick={() => { sfx('click'); setAsk(true); }} data-testid="tutorial-skip">Saltar</button>}
        </div>
        {ask ? (
          <div data-testid="tutorial-skip-confirm">
            <div className="font-body text-parchment leading-snug mt-1">¿Saltar el tutorial? Podrás jugarlo desde Ajustes › Partida.</div>
            <div className="flex gap-2 mt-2">
              <button className="btn text-sm" style={{ minHeight: 44 }} onClick={() => setAsk(false)} data-testid="tutorial-skip-no">Seguir</button>
              <button className="btn btn-danger text-sm" style={{ minHeight: 44 }} onClick={() => { sfx('click'); void actions.skipTutorialRun(); }} data-testid="tutorial-skip-yes">Saltar el tutorial</button>
            </div>
          </div>
        ) : <div className="font-body text-parchment leading-snug" data-testid="tutorial-text">{rich(text)}</div>}
      </div>
    </div>
  );
}
