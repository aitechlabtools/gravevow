// Hoja de ruta de la landing: una fila por etapa, con dos columnas de grupos. Para mover un punto, corta la línea y pégala en otra etapa.
// No hace falta tocar el diseño. Sin fechas.

export interface RoadmapGroup { title: string; items?: string[] }
export interface RoadmapStage { id: 'ahora' | 'pronto' | 'despues'; title: string; note: string; cols: [RoadmapGroup[], RoadmapGroup[]] }

export const ROADMAP: RoadmapStage[] = [
  { id: 'ahora', title: 'Ya disponible', note: 'El inicio de la aventura', cols: [
    [{ title: 'Historia y progresión', items: ['Guerrero y Mago', 'Misiones', 'Mercaderes'] }, { title: 'Exploración y supervivencia', items: ['Combate', 'Extracción', 'Botín'] }],
    [{ title: 'Reconstrucción', items: ['Bastión', 'Oficios', 'Forja'] }],
  ] },
  { id: 'pronto', title: 'Próximamente', note: 'Nuevos horizontes', cols: [
    [{ title: 'Nuevas clases', items: ['Pícaro y Clérigo'] }, { title: 'Guardado en la nube' }],
    [{ title: 'Nuevas plataformas', items: ['Steam', 'Android', 'iOS'] }],
  ] },
  { id: 'despues', title: 'Más adelante', note: 'Un mundo compartido', cols: [
    [{ title: 'Multijugador', items: ['Cooperativo', 'Extracción', 'Duelos y arena'] }],
    [{ title: 'Economía y comunidad', items: ['Mercado', 'Comercio', 'Hermandades'] }],
  ] },
];
