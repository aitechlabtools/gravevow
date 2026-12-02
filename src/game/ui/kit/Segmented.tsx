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

/** 02/12: selector de iconos (el mismo aspecto que la columna vertical de iconos: casillas de 44 px, la elegida en dorado). */
export function IconSeg<T extends string>({ options, value, onChange, testId }: { options: { id: T; label: string; icon: string[] }[]; value: T; onChange: (v: T) => void; testId?: string }) {
  return (
    <div className="al-vsw al-hsw" role="tablist" data-testid={testId}>
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={o.id === value} className={o.id === value ? 'on' : ''} aria-label={o.label} title={o.label} onClick={() => onChange(o.id)} data-testid={`seg-${o.id}`}>
          <PixelIcon rows={o.icon} size={22} color={o.id === value ? '#1a1206' : 'currentColor'} />
        </button>
      ))}
    </div>
  );
}
