import { beforeEach, describe, expect, it, vi } from 'vitest';
import 'fake-indexeddb/auto';
vi.hoisted(() => {
  const m = new Map<string, string>();
  const oye = { addEventListener: () => {}, removeEventListener: () => {} }; // el guardado automático solo se activa si hay ventana
  Object.assign(globalThis, { window: { ...oye, location: { search: '', href: 'http://localhost/' } }, document: { ...oye, hidden: false }, innerWidth: 1440, innerHeight: 900, localStorage: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; }, clear: () => m.clear() } });
});
import { actions, getState } from '../src/game/state/store';
import { resumeRun, saveRunNow } from '../src/game/state/run';
import { performAction, runAITurn, currentActor } from '../src/core/combat';

/** BUG-08: recargar la página durante un combate. `recarga()` lee lo guardado, como al volver a abrir el juego. */
const id = () => getState().roster[0].id;
const recarga = async () => { await saveRunNow(); return resumeRun(id()); };
const yo = () => getState().combat!.state.combatants.find((c) => c.control === 'player')!;
const turnosIA = () => { for (let i = 0; i < 20 && !getState().combat!.state.outcome && currentActor(getState().combat!.state)?.control !== 'player'; i++) actions.combatAI(); };

describe('recargar en combate', () => {
  beforeEach(async () => {
    for (const r of getState().roster) await actions.deleteCharacterById(r.id);
    await actions.createCharacter('Aldric', 'warrior', { cloak: 0, skin: 0 }, true, 0);
    await actions.enterDungeon('mazmorra');
    actions.startCombat('pve', 'e_x', 'skeleton');
    turnosIA();
  });

  it('a media pelea se vuelve al mismo turno, con la misma vida y la misma suerte', async () => {
    actions.combatAct({ type: 'attack', targetId: 'e_x' });
    turnosIA();
    const antes = getState().combat!;
    const r = await recarga();
    expect(r!.combat).toEqual(JSON.parse(JSON.stringify(antes)));
    expect(r!.expedition!.hp).toBe(getState().expedition!.hp);
    // Mismo azar: la misma acción da el mismo resultado antes y después de recargar
    const jugar = (s: typeof antes.state) => { let n = performAction(s, { type: 'attack', targetId: 'e_x' }); for (let i = 0; i < 6 && !n.outcome && currentActor(n)?.control !== 'player'; i++) n = runAITurn(n); return n.combatants.map((c) => c.hp); };
    expect(jugar(r!.combat!.state)).toEqual(jugar(antes.state));
  });

  it('la derrota se guarda al caer: al recargar sigues derrotado y, al continuar, la bajada cuenta como muerte', async () => {
    const c = getState().combat!; const cs = structuredClone(c.state);
    cs.outcome = 'defeat'; cs.combatants.find((x) => x.control === 'player')!.hp = 0; cs.events = [];
    actions.afterCombatStep(cs);
    const r = await resumeRun(id()); // sin guardar a mano: ya tiene que estar
    expect(r!.combat!.state.outcome).toBe('defeat');
    expect(r!.expedition!.hp).toBe(0);
    actions.closeCombat();
    await vi.waitFor(() => expect(getState().summary?.reason).toBe('died'));
    await vi.waitFor(async () => expect(await resumeRun(id())).toBeNull());
  });

  it('la victoria tampoco se repite: vuelve a su resultado, con el mismo saco', async () => {
    const c = getState().combat!; const cs = structuredClone(c.state);
    cs.outcome = 'victory'; cs.combatants.find((x) => x.id === 'e_x')!.hp = 0; cs.events = [];
    actions.afterCombatStep(cs);
    const r = await resumeRun(id());
    expect(r!.combat!.rewards).toEqual(JSON.parse(JSON.stringify(getState().combat!.rewards)));
    expect(Object.keys(r!.bags!)).toEqual(Object.keys(getState().bags));
    expect(yo()).toBeTruthy();
  });

  it('una pelea guardada a medias o de otra versión no rompe nada: se vuelve a la sala', async () => {
    const c = getState().combat!;
    (c.state as { combatants: unknown }).combatants = [];
    const r = await recarga();
    expect(r!.combat).toBeNull();
    expect(r!.expedition).toBeTruthy();
  });
});
