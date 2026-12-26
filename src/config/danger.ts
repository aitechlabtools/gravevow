// 09/12: peligro de los enemigos (core/danger.ts). Todo editable. 25/12: tres niveles, con tu estado de ese momento.
export const DANGER = {
  /** Peleas simuladas por enemigo (cuantas más, más fino pero más lento). */
  runs: 12,
  /** Tope de turnos por pelea simulada. */
  maxTurns: 300,
  /** Calavera roja («mortal») si ganas menos de esta parte de las peleas. */
  deadlyBelow: 0.35,
  /** Marca ámbar («arriesgado») si ganas menos de esta otra. */
  riskyBelow: 0.7,
  /** El cálculo se repite cuando tu vida (o la de tu aliado) cambia de tramo: partes en que se divide la barra. */
  hpSteps: 10,
};
