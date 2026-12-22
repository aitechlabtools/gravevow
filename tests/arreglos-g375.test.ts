import { describe, expect, it } from 'vitest';
import { applyTreatment, fullBody } from '../src/core/anatomy';
import { markStationsSeen, newStations, upgradeModule } from '../src/core/refuge';
import { createProfile } from '../src/core/profile';
import { addToGrid, LAYOUTS } from '../src/core/inventory';
import { earnGold } from '../src/core/wallet';
import { makeUid } from '../src/core/rng';
import type { Profile } from '../src/core/types';

describe('textos de cura', () => {
  it('concuerdan con la parte del cuerpo', () => {
    const b = fullBody(100);
    for (const t of ['bandage', 'hemostatic', 'splint', 'surgery'] as const) {
      expect(applyTreatment(b, t, 'legL').text).toContain('en la pierna izquierda');
      expect(applyTreatment(b, t, 'head').text).toContain('en la cabeza');
      expect(applyTreatment(b, t, 'armR').text).toContain('en el brazo derecho');
    }
  });
});

describe('aviso de la pestaña Bastión', () => {
  const give = (p: Profile, itemId: string, qty: number): Profile => ({ ...p, stash: addToGrid(p.stash, { uid: makeUid(), itemId, qty }, LAYOUTS.stash).grid });
  const start = () => {
    const p = createProfile('Sim', 'warrior', { cloak: 0, skin: 0 });
    const r = earnGold({ ...p, character: { ...p.character, level: 15 } }, 500);
    if (!r.ok) throw new Error(r.error);
    return r.profile;
  };
  it('se apaga al entrar, no vuelve por lo mismo y sí por una mejora nueva', () => {
    let p = start();
    const n0 = newStations(p);
    p = give(give(p, 'scrap_metal', 3), 'cave_mushroom', 3);
    expect(newStations(p)).toBeGreaterThan(n0);
    p = markStationsSeen(p);
    expect(newStations(p)).toBe(0);
    expect(markStationsSeen(p)).toBe(p); // sin cambios no guarda otra vez
    p = give(p, 'scrap_metal', 20); p = give(p, 'leather_scrap', 20); // ya se puede el banco
    expect(newStations(p)).toBeGreaterThan(0);
    const r = upgradeModule(p, 'kitchen');
    if (!r.ok) throw new Error(r.error);
    expect(markStationsSeen(r.profile).stationsSeen).not.toContain('kitchen:1');
  });
});
