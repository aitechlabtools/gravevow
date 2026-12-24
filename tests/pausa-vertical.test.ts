import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { Object.assign(globalThis, { innerWidth: 1440, innerHeight: 900 }); });
import 'fake-indexeddb/auto';
import { actions, getState } from '../src/game/state/store';
import { set } from '../src/game/state/internals';
import { gameNow, pauseRun, resumeRun, saveRunNow } from '../src/game/state/run';
import { timeLeft } from '../src/core/expedition';

/** BUG-12: con el aviso de girar el móvil, la bajada queda en pausa de verdad. */
let t = 0;
const pasa = (ms: number, tics = true) => { const paso = tics ? 250 : ms; for (let i = 0; i < ms; i += paso) { t += paso; actions.tick(); } };
const queda = () => timeLeft(getState().expedition!, gameNow());

describe('pausa al poner el móvil en vertical', () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    for (const r of getState().roster) await actions.deleteCharacterById(r.id);
    await actions.createCharacter('Aldric', 'warrior', { cloak: 0, skin: 0 }, true, 0);
    await actions.enterDungeon('mazmorra');
    t = Date.now(); vi.spyOn(Date, 'now').mockImplementation(() => t);
    set({ modal: null, suspended: false });
  });
  afterEach(() => { actions.setSuspended(false); vi.restoreAllMocks(); });

  it('el tiempo no corre mientras sale el aviso y sigue después donde estaba', () => {
    pasa(3000); const antes = queda();
    actions.setSuspended(true); pasa(12_000);
    expect(queda()).toBe(antes);
    expect(timeLeft(getState().expedition!, getState().now)).toBe(antes); // lo que enseña el reloj de la pantalla
    actions.setSuspended(false);
    expect(queda()).toBe(antes);
    pasa(5000);
    expect(queda()).toBe(antes - 5000);
  });
  it('una llamada más larga que la bajada no te la quita, aunque el móvil duerma la página', () => {
    const antes = queda();
    actions.setSuspended(true); pasa(2 * 3600_000, false);
    expect(getState().expedition).toBeTruthy();
    actions.setSuspended(false); actions.tick();
    expect(getState().expedition).toBeTruthy();
    expect(queda()).toBe(antes);
  });
  it('girar varias veces no regala tiempo', () => {
    const antes = queda();
    for (let i = 0; i < 5; i++) { actions.setSuspended(true); pasa(1000); actions.setSuspended(false); pasa(1000); }
    expect(queda()).toBe(antes - 5000);
  });
  it('si se cierra la página en vertical, al volver queda lo mismo y no se suma la pausa dos veces', async () => {
    const id = getState().roster[0].id, antes = queda();
    actions.setSuspended(true); pasa(10_000);
    await saveRunNow(); t += 600_000;
    const r = await resumeRun(id); set(r!);
    pasa(4000); // sigue en vertical
    actions.setSuspended(false);
    expect(Math.abs(queda() - antes)).toBeLessThanOrEqual(250);
  });
  it('el primer minuto de una alianza tampoco corre', () => {
    set({ rival: { ...getState().rival, disposition: 'allied', alliedAt: t } });
    actions.setSuspended(true); pasa(20_000); actions.setSuspended(false);
    expect(getState().rival.alliedAt).toBe(t);
  });
  it('con el juego oculto también se para, y dos motivos a la vez no descuentan ni regalan tiempo', () => {
    const antes = queda();
    pauseRun('oculto', true); pasa(5000); actions.setSuspended(true); pasa(5000);
    pauseRun('oculto', false); pasa(5000); // vuelve, pero con el móvil aún en vertical
    expect(getState().suspended).toBe(true);
    actions.setSuspended(false);
    expect(getState().suspended).toBe(false);
    expect(queda()).toBe(antes);
    pasa(2000); expect(queda()).toBe(antes - 2000);
  });
});
