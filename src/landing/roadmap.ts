// Hoja de ruta de la landing. Para mover un punto de columna, corta la línea y pégala en otra lista.
// No hace falta tocar el diseño: las columnas se dibujan solas a partir de estos datos. Sin fechas.

export interface RoadmapColumn { id: 'ahora' | 'pronto' | 'multijugador'; title: string; items: string[] }

export const ROADMAP: RoadmapColumn[] = [
  { id: 'ahora', title: 'Ya en el juego', items: ['Historia en diez capítulos', 'Ocho mercaderes con sus misiones', 'Bastión, oficios y forja', 'Heridas y supervivencia'] },
  { id: 'pronto', title: 'Próximamente', items: ['Pícaro y Clérigo', 'Arte y música definitivos', 'Guardado en la nube', 'Versión para Steam'] },
  { id: 'multijugador', title: 'Más adelante', items: ['Cooperativo', 'Extracción contra otros saqueadores', 'Duelos y arena', 'Hermandades y comercio'] },
];
