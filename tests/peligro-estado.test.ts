import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { Object.assign(globalThis, { innerWidth: 1440, innerHeight: 900 }); });
import 'fake-indexeddb/auto';
import { actions, getState } from '../src/game/state/store';
import { set } from '../src/game/state/internals';
import { enemyDanger } from '../src/game/state/danger';
import { dangerOf } from '../src/core/danger';
import { startExpedition } from '../src/core/expedition';
import { createProfile } from '../src/core/profile';
import { enemyCombatant, playerCombatant } from '../src/core/combatants';
import { damageSpread, summaryHp } from '../src/core/anatomy';

/** 25/12 (g434): el peligro cuenta tu vida, tus heridas y el segundo enemigo; en tres niveles. */
const ORDEN = { none: 0, risky: 1, deadly: 2 };
const empezar = (level: number) => {
  const p0 = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
  const p = { ...p0, character: { ...p0.character, level } };
  const s = startExpedition(p, 0);
  set({ profile: s.profile, expedition: s.expedition, screen: 'dungeon', combat: null, tutorial: null, merc: null } as never);
};
/** Reparte daño por todo el cuerpo hasta dejarte con esa parte de la vida. */
const conVida = (parte: number) => { const x = getState().expedition!, body = damageSpread(x.body, Math.round(x.body.total * (1 - parte)), { lethal: false }).body; set({ expedition: { ...x, body, hp: summaryHp(body) } } as never); };

describe('Peligro con tu estado de ahora', () => {
  beforeEach(() => empezar(6));
  it('herido sube y al curarte vuelve a bajar', () => {
    const sano = enemyDanger('e1', 'bandit'); const x = getState().expedition!;
    conVida(0.15); const herido = enemyDanger('e1', 'bandit');
    expect(ORDEN[herido]).toBeGreaterThan(ORDEN[sano]);
    set({ expedition: x } as never); expect(enemyDanger('e1', 'bandit')).toBe(sano);
  });
  it('dos enemigos nunca son menos peligro que uno, y a veces son más', () => {
    let mas = 0;
    for (const v of [1, 0.8, 0.6, 0.45, 0.3]) { empezar(6); if (v < 1) conVida(v); const uno = ORDEN[enemyDanger('e1', 'bandit')], dos = ORDEN[enemyDanger('e1', 'bandit', { id: 'e2', enemyId: 'bandit' })]; expect(dos).toBeGreaterThanOrEqual(uno); if (dos > uno) mas++; }
    expect(mas).toBeGreaterThan(0);
  });
  it('la pelea guarda su peligro al empezar y no cambia después', () => {
    conVida(0.15); actions.startCombat('pve', 'e1', 'bandit', { entityId: 'e2', enemyId: 'bandit' });
    const d = getState().combat!.danger; expect(d).toBe('deadly');
    actions.combatAct({ type: 'defend' }); expect(getState().combat!.danger).toBe(d);
  });
  it('en el tutorial no hay marcas', () => { conVida(0.1); set({ tutorial: {} } as never); expect(enemyDanger('e1', 'bandit')).toBe('none'); set({ tutorial: null } as never); });
  it('hay un nivel intermedio entre «nada» y «mortal»', () => {
    const p = createProfile('A', 'warrior', { cloak: 0, skin: 0 }), me = playerCombatant(p.character, p.equipment, 999, 999);
    const vistos = Array.from({ length: 24 }, (_, i) => ORDEN[dangerOf([me], [enemyCombatant('bandit', 'e', 'B', i + 1)], 24)]);
    expect(new Set(vistos)).toEqual(new Set([0, 1, 2]));
  });
});
