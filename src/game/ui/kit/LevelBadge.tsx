// 09/12: el nivel en el rombo dorado, igual en todo el juego (HUD de la mazmorra, combate, Bastión, Jugar y elegir
// personaje). Los tamaños se ajustan con clases (`.lvl.sm`, `.cb-lvl`…); los jefes, en rojo.
export function LevelBadge({ level, boss = false, size, className = '', testId, title }: { level: number; boss?: boolean; size?: 'sm' | 'md'; className?: string; testId?: string; title?: string }) {
  return <span className={`lvl ${size ?? ''} ${boss ? 'boss' : ''} ${className}`} title={title ?? `Nivel ${level}`} aria-label={title ?? `Nivel ${level}`} data-testid={testId}>{level}</span>;
}
