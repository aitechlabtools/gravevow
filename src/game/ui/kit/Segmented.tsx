import type { ReactNode } from 'react';
import { PixelIcon } from '../../../shared/community';
// Segmentos: dos o tres vistas de la misma pantalla (Equipo / Almacén). Cada botón mide al menos 44 px de alto.
/** `full`: ocupa todo el ancho y todos los botones miden lo mismo. */
export function Segmented<T extends string>({ options, value, onChange, testId, full = false }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void; testId?: string; full?: boolean }) {
  return (
    <div className={`ui-seg ${full ? 'ui-seg-full' : ''}`} role="tablist" data-testid={testId}>
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={o.id === value} className={o.id === value ? 'on' : ''} onClick={() => onChange(o.id)} data-testid={`seg-${o.id}`}>{o.label}</button>
      ))}
    </div>
  );
}

/**
 * Selector de iconos (02/12; 09/12 unificado): casillas de 44 px, la elegida en dorado. Es el único para todo el juego:
 * columnas del Alijo, Estado y Personaje (vertical), Vender y el interruptor heridas/mochila de la mazmorra (horizontal).
 * Cada opción puede llevar un icono de píxeles (`icon`) o uno propio (`node`), un número (`badge`) y un aviso que
 * parpadea en rojo (`alert`).
 */
export interface IconSegOption<T extends string> { id: T; label: string; icon?: string[]; node?: ReactNode; testId?: string; badge?: number; alert?: boolean }
export function IconSeg<T extends string>({ options, value, onChange, testId, vertical = false, className = '', iconSize = 22, label }: { options: IconSegOption<T>[]; value: T; onChange: (v: T) => void; testId?: string; vertical?: boolean; className?: string; iconSize?: number; label?: string }) {
  return (
    <div className={`al-vsw ${vertical ? '' : 'al-hsw'} ${className}`} role="tablist" aria-orientation={vertical ? 'vertical' : 'horizontal'} aria-label={label} data-testid={testId}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button key={o.id} role="tab" aria-selected={on} className={`${on ? 'on' : ''} ${o.alert && !on ? 'alert' : ''}`} aria-label={o.label} title={o.label} onClick={() => onChange(o.id)} data-testid={o.testId ?? `seg-${o.id}`}>
            {o.node ?? (o.icon && <PixelIcon rows={o.icon} size={iconSize} color={on ? '#1a1206' : 'currentColor'} />)}
            {!!o.badge && <span className="seg-n">{o.badge}</span>}
          </button>
        );
      })}
    </div>
  );
}
