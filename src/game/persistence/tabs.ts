// Una sola pestaña manda en la partida (BUG-09, 24/12). Con el juego abierto en dos, la última en guardar borraba lo hecho en
// la otra. Ahora la que se abre se queda con la partida; la anterior guarda lo suyo, deja de escribir y enseña un aviso.
// Todo pasa por localStorage: su evento `storage` llega a las demás pestañas y `canSave()` se mira antes de cada guardado,
// así tampoco escribe una pestaña que el móvil tenía dormida.
const KEY = 'gravevow.tab';
const DONE = 'gravevow.tab.done';
/** Lo que espera la nueva a que la anterior conteste (si no contesta, estaba cerrada o dormida)… */
const ACK_MS = 600;
/** …y, si contesta, a que acabe de guardar. */
const WAIT_MS = 2500;
/** Pasado este tiempo, la anterior ya no guarda (la nueva puede haber cargado): era una pestaña dormida. */
const LAST_SAVE_MS = 400;

interface Owner { id: string; at: number; open: boolean }
const me = Math.random().toString(36).slice(2) + Date.now().toString(36);
let claimed = false;
let lost = false;
/** Mientras entrega la partida, la anterior aún puede guardar una vez. */
let saving = false;

function read(): Owner | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Owner | null; } catch { return null; }
}
function write(open: boolean) {
  try { localStorage.setItem(KEY, JSON.stringify({ id: me, at: Date.now(), open } satisfies Owner)); } catch { /* sin localStorage: como antes, sin control de pestañas */ }
}

/** ¿Puede escribir esta pestaña? (Antes de reclamar la partida, o sin localStorage, sí.) */
export function canSave(): boolean {
  if (saving) return true;
  if (lost) return false;
  if (!claimed) return true;
  const o = read();
  return !o || o.id === me;
}

/** Al arrancar: esta pestaña se queda con la partida. Si otra la tenía abierta, espera a que guarde. */
let claim: Promise<void> | null = null;
export function claimTab(): Promise<void> { return (claim ??= doClaim()); }
async function doClaim(): Promise<void> {
  if (typeof localStorage === 'undefined' || typeof window === 'undefined') return;
  const prev = read();
  const wait = prev?.open && prev.id !== me;
  let ready: () => void = () => {}, limit: ReturnType<typeof setTimeout> | undefined;
  const saved = new Promise<void>((r) => { ready = r; });
  const heard = (e: StorageEvent) => {
    if (e.key !== DONE || !e.newValue?.startsWith(me)) return;
    clearTimeout(limit);
    if (e.newValue.includes(':voy:')) limit = setTimeout(ready, WAIT_MS); else ready();
  };
  if (wait) window.addEventListener('storage', heard);
  write(true);
  claimed = read()?.id === me; // si localStorage no deja escribir, no hay control de pestañas (como antes)
  if (!wait || !claimed) return;
  limit = setTimeout(ready, ACK_MS);
  await saved;
  window.removeEventListener('storage', heard);
}

/**
 * Vigila si otra pestaña se queda con la partida. `save` guarda lo último (solo si acaba de pasar) y `stop` para el juego.
 */
export function watchTabs(save: () => Promise<void>, stop: () => void) {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  let leaving = false;
  const check = async () => {
    const o = read();
    if (!claimed || lost || leaving || !o || o.id === me) return;
    leaving = true;
    const tell = (what: string) => { try { localStorage.setItem(DONE, `${o.id}:${what}:${Date.now()}`); } catch { /* nada */ } };
    if (Date.now() - o.at < LAST_SAVE_MS) {
      tell('voy');
      saving = true;
      try { await save(); } catch { /* sin sitio: queda lo último guardado */ }
      saving = false;
    }
    lost = true;
    tell('listo');
    stop();
  };
  window.addEventListener('storage', (e) => { if (e.key === KEY) void check(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void check(); });
  // Al cerrar, la siguiente que se abra no tiene que esperar a nadie; al volver «atrás», sigue siendo suya
  window.addEventListener('pagehide', () => { if (claimed && !lost && read()?.id === me) write(false); });
  window.addEventListener('pageshow', (e) => { if (!e.persisted) return; if (read()?.id === me) write(true); else void check(); });
}
