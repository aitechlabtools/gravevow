import { describe, expect, it } from 'vitest';
import { ITEMS, getItem } from '../src/core/data/items';
import { itemFacts } from '../src/core/itemFacts';
import { stackStats } from '../src/core/data/rarity';
import { createProfile } from '../src/core/profile';
import type { ItemStack } from '../src/core/types';

const st = (itemId: string, more: Partial<ItemStack> = {}): ItemStack => ({ uid: 'x', itemId, qty: 1, ...more });

describe('ficha única de objeto', () => {
  const profile = createProfile('Aldric', 'warrior', { cloak: 0, skin: 0 });
  it('todos los objetos tienen ficha, sin nombres internos y con algo que contar', () => {
    for (const d of Object.values(ITEMS)) {
      if (d.category === 'cover') continue;
      const f = itemFacts(st(d.id), { profile, equipment: profile.equipment });
      const text = [f.kind, f.classes, f.versus, f.use, f.lore, ...f.stats.map((x) => x.label), ...f.states.map((x) => x.text), ...f.lines.map((x) => `${x.label} ${x.text}`)].join(' | ');
      expect(text, d.id).not.toMatch(/NaN|blueprint|maxHp|maxMp|\bdef\b|\bres\b|\[object/);
      expect(f.use || f.lore || f.stats.length || f.food, d.id).toBeTruthy();
      expect(f.kind, d.id).not.toBe('Objeto');
    }
  });
  it('la diferencia sale de los atributos reales (rareza y calidad), no de los de fábrica', () => {
    const equipment = { ...profile.equipment, mainHand: st('rusty_sword', { uid: 'w' }) };
    const s = st('iron_sword', { rarity: 'legendary', quality: 2 });
    const f = itemFacts(s, { profile, equipment }), atk = f.stats.find((r) => r.key === 'atk')!;
    expect(atk.value).toBe(stackStats(s, getItem('iron_sword')).atk);
    expect(atk.diff).toBe(atk.value - (stackStats(equipment.mainHand, getItem('rusty_sword')).atk ?? 0));
    expect(atk.value).toBeGreaterThan(getItem('iron_sword').stats!.atk!);
    expect(f.versus).toContain('Frente a');
  });
  it('un atributo que pierdes también se ve', () => {
    const equipment = { ...profile.equipment, armor: st('hellsteel_plate', { uid: 'w' }) };
    const own = Object.values(ITEMS).find((d) => d.slot === 'armor' && !d.stats?.res && d.id !== 'hellsteel_plate')!;
    expect(itemFacts(st(own.id), { profile, equipment }).stats.find((r) => r.key === 'res')).toMatchObject({ value: 0, diff: -13 });
  });
  it('los planos dicen qué enseñan y la comida no repite lo que alimenta', () => {
    expect(itemFacts(st('bp_hellsteel_plate'), { profile }).use).toContain('Armadura de acero infernal');
    expect(itemFacts(st('ration'), { profile }).lore).toBe('Pan duro, cecina y queso envueltos en tela encerada.');
    expect(itemFacts(st('hearty_stew'), { profile }).lore).toMatch(/^Espeso y caliente\. En la siguiente incursión/);
  });
});
