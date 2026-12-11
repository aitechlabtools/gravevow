// Expedición en curso guardada (11/12, B02): si la página se cierra o se recarga, al volver se retoma donde estabas.
// Se guarda aparte de la partida (clave `run.<personaje>`), cada poco mientras exploras y al ocultar la página.
// En combate se conserva la foto de justo antes de empezarlo: al volver, estás en la sala, antes de la pelea.
import { clearRun, loadRun, saveRun, saveRunSync } from '../persistence/db';
import { timeLeft } from '../../core/expedition';
import { ss, state, subscribe, type GameState } from './internals';

/** Lo que la escena sabe del mapa y el estado no: posición, enemigos caídos, puertas abiertas, trampas y niebla. */
export interface RunWorld {
  pos: [number, number];
  dead: string[];
  doors: string[];
  traps: Record<string, 'disarmed' | 'spent'>;
  /** Casillas exploradas, como «x,y» separadas por «;». */
  explored: string;
}

type RunState = Pick<GameState, 'expedition' | 'dungeon' | 'rival' | 'merc' | 'chests' | 'mined' | 'bags' | 'clock' | 'hud'>;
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

let preCombat: SavedRun | null = null;

function canKeep(s: GameState): boolean {
  return !!(s.expedition && s.dungeon && !s.tutorial && !s.summary && s.screen === 'dungeon' && ss.activeId);
}

function build(s: GameState): SavedRun | null {
  if (!canKeep(s)) return null;
  const { expedition, dungeon, rival, merc, chests, mined, bags, clock, hud } = s;
  return {
    v: 1, charId: ss.activeId!, at: Date.now(), leftMs: timeLeft(expedition!, Date.now()),
    state: { expedition, dungeon, rival, merc, chests, mined, bags, clock: { ...clock, last: null }, hud: { ...hud, prompt: null, channel: 0 } },
    world: worldOf ? worldOf() : takeResumeWorld(),
  };
}

/** Foto de justo antes de un combate (se llama antes de abrirlo). */
export function markPreCombat() { preCombat = build(state); }

/** Lo que se guarda ahora: en combate, la foto de antes de empezarlo. */
function current(): SavedRun | null {
  if (!canKeep(state)) return null;
  return state.combat ? preCombat : build(state);
}

let timer: ReturnType<typeof setTimeout> | null = null;
export async function saveRunNow() {
  if (timer) { clearTimeout(timer); timer = null; }
  const r = current();
  if (r) await saveRun(r.charId, r);
}
function scheduleRun() {
  if (timer || !canKeep(state)) return;
  timer = setTimeout(() => { timer = null; void saveRunNow(); }, 1500);
}

/** Al acabar la expedición (o anularla), se borra la guardada. */
export async function dropRun(charId: string | null = ss.activeId) {
  preCombat = null;
  if (timer) { clearTimeout(timer); timer = null; }
  if (charId) await clearRun(charId);
}

/** Retoma la expedición guardada de este personaje. Devuelve false si no hay ninguna válida. */
export async function resumeRun(charId: string): Promise<Partial<GameState> | null> {
  let r: SavedRun | null = null;
  try { r = await loadRun<SavedRun>(charId); } catch { r = null; }
  if (!r || r.v !== 1 || r.charId !== charId || !r.state?.expedition || !r.state.dungeon) return null;
  const e = r.state.expedition;
  // El tiempo que quedaba sigue quedando: el reloj real no corre mientras la página está cerrada
  const expedition = { ...e, startedAt: Date.now() - (e.durationMs - Math.max(0, r.leftMs)) };
  pendingWorld = r.world ? { startedAt: expedition.startedAt, world: r.world } : null;
  preCombat = null;
  return { ...r.state, expedition, combat: null, modal: null, summary: null, screen: 'dungeon', rivalLine: null };
}

if (typeof window !== 'undefined') {
  let last: GameState | null = null;
  subscribe(() => {
    const s = state;
    if (s !== last && (s.expedition !== last?.expedition || s.bags !== last?.bags || s.chests !== last?.chests || s.hud.playerTile !== last?.hud.playerTile)) scheduleRun();
    last = s;
  });
  // Al ocultar o cerrar la página: copia inmediata (síncrona, para que llegue aunque la página se cierre ya)
  const flush = () => { const r = current(); if (r) saveRunSync(r.charId, r); };
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
}
