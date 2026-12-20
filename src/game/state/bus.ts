// Bus de eventos mínimo entre la interfaz (React) y el motor (Phaser).
type Handler = (payload: never) => void;

export interface BusEvents {
  'combat-ended': { entityId: string | null; entityIds: string[]; killed: string[]; outcome: 'victory' | 'defeat' | 'fled'; kind: string };
  'rival-changed': undefined;
  /** El errante traidor da su aviso: su triángulo tiembla. */
  'rival-warn': undefined;
  /** Tutorial: el jugador cae y vuelve al último punto seguro. */
  'tutorial-revive': { x: number; y: number };
  'merc-changed': undefined;
  /** Rompiste las cadenas de un prisionero sin que se uniera a ti: se marcha del mapa. */
  'captive-released': string;
  'bags-changed': undefined;
  'cancel-channel': undefined;
  /** 20/12: misión cobrada (para la tarjeta de recompensa en Misiones). */
  'quest-claimed': { id: string; craft?: string; xp?: number };
}

const handlers = new Map<string, Set<Handler>>();

export const bus = {
  on<K extends keyof BusEvents>(ev: K, fn: (p: BusEvents[K]) => void) {
    if (!handlers.has(ev)) handlers.set(ev, new Set());
    handlers.get(ev)!.add(fn as Handler);
    return () => handlers.get(ev)!.delete(fn as Handler);
  },
  emit<K extends keyof BusEvents>(ev: K, p?: BusEvents[K]) {
    handlers.get(ev)?.forEach((fn) => (fn as (x: BusEvents[K] | undefined) => void)(p));
  },
  has<K extends keyof BusEvents>(ev: K) { return (handlers.get(ev)?.size ?? 0) > 0; },
  clear() {
    handlers.clear();
  },
};
