// Expedición en curso guardada (11/12, B02): si la página se cierra o se recarga, al volver se retoma donde estabas.
// Se guarda aparte de la partida (clave `run.<personaje>`), cada poco mientras exploras y al ocultar la página.
// 24/12 (BUG-08): el combate también se guarda, tras cada acción y con su azar (`rngState`). Al volver sigues en la misma pelea
// y en el mismo turno, o en su resultado: recargar no deshace una derrota ni cambia la suerte.
import { clearRun, loadRun, saveRun, saveRunSync } from '../persistence/db';
import { timeLeft } from '../../core/expedition';
import { set, ss, state, subscribe, type GameState } from './internals';

/** Lo que la escena sabe del mapa y el estado no: posición, enemigos caídos, puertas abiertas, trampas y niebla. */
export interface RunWorld {
  pos: [number, number];
  dead: string[];
  doors: string[];
  traps: Record<string, 'disarmed' | 'spent'>;
  /** Casillas exploradas, como «x,y» separadas por «;». */
  explored: string;
}

type RunState = Pick<GameState, 'expedition' | 'dungeon' | 'rival' | 'merc' | 'chests' | 'mined' | 'bags' | 'clock' | 'hud'> & { /** Sin valor: no había combate (o es de una versión anterior). */ combat?: GameState['combat'] };
export interface SavedRun { v: 1; charId: string; at: number; leftMs: number; state: RunState; world: RunWorld | null }

let worldOf: (() => RunWorld) | null = null;
/** La escena de la mazmorra se apunta al crearse (y se borra al cerrarse). */
export function setWorldProvider(f: (() => RunWorld) | null) { worldOf = f; }
/** Al cerrarse la escena (la pantalla se vuelve a montar, en el móvil a menudo), su mapa queda listo para la siguiente. */
export function keepWorld(world: RunWorld) { if (state.expedition) pendingWorld = { startedAt: state.expedition.startedAt, world }; }

let pendingWorld: { startedAt: number; world: RunWorld } | null = null;
/** La escena recoge el mapa de la expedición que se retoma (vale mientras siga siendo la misma expedición:
 *  la escena puede crearse más de una vez al montar la pantalla). */
export function takeResumeWorld(): RunWorld | null {
  return pendingWorld && state.expedition?.startedAt === pendingWorld.startedAt ? pendingWorld.world : null;
}

// ── Pausa real (BUG-12, 24/12): con el aviso de girar el móvil a la vista, o con el juego oculto (otra aplicación, otra
// pestaña, una llamada), el tiempo de la bajada no corre ──
// Se mide con el reloj real desde `startedAt`: mientras dura la pausa se lee la hora en que empezó y, al volver, `startedAt`
// se adelanta lo que ha durado. Así da igual que el móvil duerma la página o frene los temporizadores.
let heldAt: number | null = null;
/** La hora para medir la bajada: parada mientras dura la pausa. */
export const gameNow = (): number => heldAt ?? Date.now();
export function holdRun() {
  if (heldAt === null && state.expedition && state.screen === 'dungeon') heldAt = Date.now();
}
/** Fin de la pausa: lo que ha durado no cuenta para la bajada ni para el primer minuto de una alianza. */
function releaseRun() {
  if (heldAt === null) return;
  const now = Date.now(), ms = now - heldAt, e = state.expedition;
  heldAt = null;
  if (!e || ms <= 0) return;
  const startedAt = e.startedAt + ms;
  if (pendingWorld?.startedAt === e.startedAt) pendingWorld = { ...pendingWorld, startedAt };
  set({ now, expedition: { ...e, startedAt }, ...(state.rival.alliedAt ? { rival: { ...state.rival, alliedAt: state.rival.alliedAt + ms } } : {}) });
}

const reasons = new Set<string>();
/** Pone o quita un motivo de pausa; el juego sigue cuando no queda ninguno. */
export function pauseRun(why: 'girar' | 'oculto', on: boolean) {
  if (on) reasons.add(why); else reasons.delete(why);
  const v = reasons.size > 0;
  if (state.suspended === v) return;
  if (v) holdRun(); else releaseRun();
  set({ suspended: v });
}

function canKeep(s: GameState): boolean {
  return !!(s.expedition && s.dungeon && !s.tutorial && !s.summary && s.screen === 'dungeon' && ss.activeId);
}

function build(s: GameState): SavedRun | null {
  if (!canKeep(s)) return null;
  const { expedition, dungeon, rival, merc, chests, mined, bags, clock, hud, combat } = s;
  return {
    v: 1, charId: ss.activeId!, at: Date.now(), leftMs: timeLeft(expedition!, gameNow()),
    state: { expedition, dungeon, rival, merc, chests, mined, bags, clock: { ...clock, last: null }, hud: { ...hud, prompt: null, near: [], channel: 0 }, combat },
    world: worldOf ? worldOf() : takeResumeWorld(),
  };
}

let timer: ReturnType<typeof setTimeout> | null = null;
export async function saveRunNow() {
  if (timer) { clearTimeout(timer); timer = null; }
  const r = build(state);
  if (r) await saveRun(r.charId, r);
}
function scheduleRun() {
  if (timer || !canKeep(state)) return;
  timer = setTimeout(() => { timer = null; void saveRunNow(); }, 1500);
}

/** Al acabar la expedición (o anularla), se borra la guardada. */
export async function dropRun(charId: string | null = ss.activeId) {
  if (timer) { clearTimeout(timer); timer = null; }
  if (charId) await clearRun(charId);
}

/** Retoma la expedición guardada de este personaje. Devuelve false si no hay ninguna válida. */
export async function resumeRun(charId: string): Promise<Partial<GameState> | null> {
  let r: SavedRun | null = null;
  try { r = await loadRun<SavedRun>(charId); } catch { r = null; }
  if (!r || r.v !== 1 || r.charId !== charId || !r.state?.expedition || !r.state.dungeon) return null;
  const e = r.state.expedition;
  heldAt = null;
  // El tiempo que quedaba sigue quedando: el reloj real no corre mientras la página está cerrada
  const expedition = { ...e, startedAt: Date.now() - (e.durationMs - Math.max(0, r.leftMs)) };
  pendingWorld = r.world ? { startedAt: expedition.startedAt, world: r.world } : null;
  // Una pelea guardada a la que le falte algo no se retoma: se vuelve a la sala, como antes
  const c = r.state.combat;
  const combat = c?.state?.combatants?.some((x) => x.control === 'player') && Array.isArray(c.state.order) ? c : null;
  return { ...r.state, expedition, combat, modal: null, summary: null, screen: 'dungeon', rivalLine: null };
}

if (typeof window !== 'undefined') {
  // Al ocultar o cerrar la página: copia inmediata (síncrona, para que llegue aunque la página se cierre ya)
  const flush = () => { const r = build(state); if (r) saveRunSync(r.charId, r); };
  let last: GameState | null = null;
  subscribe(() => {
    const s = state;
    if (s !== last && (s.expedition !== last?.expedition || s.bags !== last?.bags || s.chests !== last?.chests || s.hud.playerTile !== last?.hud.playerTile)) scheduleRun();
    // Cada paso del combate se guarda en el momento (no a los 1,5 s); el resultado, además, con la copia inmediata
    if (s.combat && s.combat !== last?.combat) { void saveRunNow(); if (s.combat.state.outcome) flush(); }
    last = s;
  });
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { pauseRun('oculto', document.hidden); if (document.hidden) flush(); });
}
