// Aviso que sale en el pueblo cuando hay un desbloqueo de clase pendiente (niveles 20, 40, 60 y 80).
// La lista completa y el camino de hitos están en screens/Personaje.tsx (pestaña «Habilidad de clase»).
import { className } from '../../core/gender';
import { useState } from 'react';
import { actions, useGame } from '../state/store';
import { getSkill } from '../../core/data/skills';
import { pendingUnlocks } from '../../core/classSkills';
import { Modal } from './common';

/** Aviso en el pueblo al ganar un desbloqueo: eliges cuál y te invita a equiparla para probarla. */
export function ClassUnlockNotice({ onOpen }: { onOpen?: () => void } = {}) {
  const profile = useGame((s) => s.profile)!;
  const [closed, setClosed] = useState(false);
  const [just, setJust] = useState<string | null>(null);
  const pending = pendingUnlocks(profile);
  // Capturas automáticas (landing, tráiler): ?debug&noclass no enseña el aviso
  const hidden = typeof window !== 'undefined' && /[?&]noclass/.test(window.location.search);
  if (hidden || closed || (!pending && !just)) return null;
  const close = () => setClosed(true);
  if (just) {
    const sk = getSkill(just);
    return (
      <Modal onClose={() => setJust(null)} testId="class-unlocked">
        <h2 className="panel-title text-xl mb-2">{sk.name}</h2>
        <p className="font-body text-lg text-stone-200">{sk.description}</p>
        <p className="font-body text-stone-300 mt-2">¿La llevas en la próxima expedición para probarla? Solo puedes llevar una habilidad de clase; la cambias cuando quieras en Habilidades.</p>
        <div className="flex gap-2 mt-4 flex-wrap">
          <button className="btn btn-gold" onClick={() => { actions.equipClassSkill(just); setJust(null); }} data-testid="btn-try-class">Equiparla</button>
          <button className="btn" onClick={() => setJust(null)} data-testid="btn-later-class">Ahora no</button>
        </div>
      </Modal>
    );
  }
  // 04/12: aviso corto; se elige en Habilidades. «No volver a preguntar» se reactiva en Ajustes
  if (profile.classAsk === false) return null;
  return (
    <Modal onClose={close} testId="class-unlock">
      <h2 className="panel-title text-xl mb-1">Nueva habilidad de clase</h2>
      <p className="font-body text-stone-300 mb-3">Nivel {profile.character.level}: ya puedes aprender una habilidad de {className(profile.character.classId, profile.character.appearance.sex).toLowerCase()}.</p>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-gold" style={{ minHeight: 48 }} onClick={() => { close(); onOpen?.(); }} data-testid="btn-class-unlock-open">Ver habilidades</button>
        <button className="btn" style={{ minHeight: 48 }} onClick={close} data-testid="btn-class-unlock-later">Elegir más tarde</button>
      </div>
      <label className="flex items-center gap-3 min-h-[44px] mt-2 cursor-pointer text-[14px] text-stone-400">
        <input type="checkbox" checked={false} onChange={() => { actions.setClassAsk(false); close(); }} className="accent-[#e8b33a] w-5 h-5" data-testid="class-unlock-noask" />
        <span>No volver a preguntar</span>
      </label>
    </Modal>
  );
}
