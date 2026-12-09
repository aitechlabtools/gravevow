import { describe, expect, it } from 'vitest';
import { dangerOf, winRate } from '../src/core/danger';
import { createProfile } from '../src/core/profile';
import { enemyCombatant, playerCombatant } from '../src/core/combatants';

// 09/12: calavera roja sobre los enemigos muy fuertes para ti
describe('Peligro de un enemigo', () => {
  const p = createProfile('Sim', 'warrior', { cloak: 0, skin: 0 });
  const me = () => playerCombatant(p.character, p.equipment, 999, 999);
  it('un enemigo de tu nivel no lleva calavera', () => {
    expect(dangerOf([me()], [enemyCombatant('skeleton', 'e', 'B', 1)])).toBe('none');
  });
  it('uno muy por encima de tu nivel sí', () => {
    expect(dangerOf([me()], [enemyCombatant('skeleton', 'e', 'B', 25)])).toBe('deadly');
  });
  it('con más nivel ganas más peleas contra el mismo enemigo', () => {
    const strong = playerCombatant({ ...p.character, level: 20 }, p.equipment, 9999, 9999);
    const foe = () => enemyCombatant('skeleton', 'e', 'B', 15);
    expect(winRate([strong], [foe()])).toBeGreaterThan(winRate([me()], [foe()]));
  });
});
