// Curación completa (Fase 10): «Curarse por N de oro». Tras caer, 1 moneda (o gratis si no te queda ninguna).
// Sale en la página «Tu cuerpo» de los resultados (useCure), en la enfermería de Vesper y en Estado.
import { actions, useGame } from '../state/store';
import { cureCost } from '../../core/anatomy';
import { baseBody } from '../state/medicalActions';

export function useCure() {
  const profile = useGame((s) => s.profile);
  if (!profile) return null;
  const c = cureCost(baseBody(profile), !!profile.fallen, profile.gold);
  return c.price || c.free ? { ...c, fallen: !!profile.fallen } : null;
}

export function CureButton({ className = '' }: { className?: string }) {
  const c = useCure();
  if (!c) return null;
  return (
    <button className={`btn btn-gold py-2 px-4 ${className}`} style={{ minHeight: 44 }} onClick={() => actions.vesperTreat()} data-testid="cure-btn">
      {c.free ? 'Curarse gratis' : `Curarse por ${c.price} de oro`}
    </button>
  );
}

