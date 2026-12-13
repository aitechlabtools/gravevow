// Oficios (13/12, fase 2): curva, rangos, colores, experiencia, requisito de nivel en las recetas y migración.
import { describe, expect, it } from 'vitest';
import { CRAFT_CFG, CRAFT_ORDER } from '../src/config/crafts';
import { addCraftXp, craftLevelLock, craftOf, diffColor, gatherXp, makeXp, migrateCrafts, rankOf, recipeCraft, recipeCraftLevel, xpNext } from '../src/core/crafts';
import { CRAFT_RECIPES } from '../src/core/data/crafting';
import { STATION_FIRST_RECIPE } from '../src/core/data/tutorials';
import { createProfile, sanitizeProfile } from '../src/core/profile';
import { recipeLock } from '../src/core/crafting';

const base = () => createProfile('Prueba', 'warrior', { sex: 'male', skin: 0, hair: 0, hairColor: 0, cloak: 0 } as never);

describe('curva y rangos', () => {
  it('sigue la fórmula del diseño y se para en 50', () => {
    expect(xpNext(1)).toBe(31);
    expect(xpNext(10)).toBe(113);
    expect(xpNext(49)).toBe(1576);
    expect(xpNext(50)).toBe(0);
    let t = 0; for (let n = 1; n < 50; n++) t += xpNext(n);
    expect(t).toBe(28917);
  });
  it('rangos en 1, 11, 21, 31 y 41 con los colores de rareza', () => {
    expect([1, 10, 11, 20, 21, 31, 41, 50].map((l) => rankOf(l).name)).toEqual(['Aprendiz', 'Aprendiz', 'Oficial', 'Oficial', 'Experto', 'Maestro', 'Gran maestro', 'Gran maestro']);
    expect(rankOf(41).rarity).toBe('legendary');
  });
});

describe('colores de dificultad', () => {
  it('naranja, amarillo, verde y gris con 100, 75, 35 y 0 %', () => {
    expect(diffColor(5, 5)).toMatchObject({ id: 'orange', mult: 1 });
    expect(diffColor(7, 5).id).toBe('orange');
    expect(diffColor(8, 5)).toMatchObject({ id: 'yellow', mult: 0.75 });
    expect(diffColor(15, 5)).toMatchObject({ id: 'green', mult: 0.35 });
    expect(diffColor(18, 5)).toMatchObject({ id: 'grey', mult: 0 });
  });
});

describe('experiencia', () => {
  it('recoger: 35 + 4 × nivel (balance 13/12); fabricar: 10 + 2 × nivel por unidad, ×1,5 si se equipa', () => {
    expect(gatherXp(1)).toBe(39);
    const comp = CRAFT_RECIPES.find((r) => r.id === 'c_scrap_bar')!;
    expect(makeXp(comp, 3)).toBe((10 + 2 * recipeCraftLevel(comp)) * 3);
    const sword = CRAFT_RECIPES.find((r) => r.result === 'iron_sword')!;
    expect(makeXp(sword, 1)).toBe(Math.round((10 + 2 * recipeCraftLevel(sword)) * 1.5));
  });
  it('la primera vez da el doble, sube de nivel y avisa del rango', () => {
    const p = base();
    const a = addCraftXp(p, 'mining', 28, 1, 'v:copper');
    expect(a.gain).toMatchObject({ xp: 56, first: true, levelFrom: 1, levelTo: 2 });
    const b = addCraftXp(a.profile, 'mining', 28, 1, 'v:copper');
    expect(b.gain.first).toBe(false);
    expect(b.gain.xp).toBe(28);
    const c = addCraftXp({ ...p, crafts: { weapons: { level: 10, xp: 100 } } }, 'weapons', 50, 10);
    expect(c.gain.rankUp).toBe('Oficial');
    expect(craftOf(c.profile, 'weapons').level).toBe(11);
  });
  it('no pasa de 50', () => {
    const r = addCraftXp({ ...base(), crafts: { cook: { level: 49, xp: 0 } } }, 'cook', 99999, 49);
    expect(craftOf(r.profile, 'cook')).toEqual({ level: 50, xp: 0 });
  });
});

describe('recetas', () => {
  it('todas tienen oficio salvo el farol y el escudo de madera, y cada oficio empieza en el nivel 1', () => {
    const none = CRAFT_RECIPES.filter((r) => !recipeCraft(r)).map((r) => r.id).sort();
    expect(none).toEqual([...CRAFT_CFG.noCraft].sort());
    for (const id of CRAFT_ORDER.filter((x) => !['mining', 'gather', 'skin'].includes(x))) {
      expect(Math.min(...CRAFT_RECIPES.filter((r) => recipeCraft(r) === id).map(recipeCraftLevel))).toBe(1);
    }
  });
  it('la primera receta de cada estación (mini tutoriales) pide el nivel 1', () => {
    for (const id of Object.values(STATION_FIRST_RECIPE)) expect(recipeCraftLevel(CRAFT_RECIPES.find((r) => r.id === id)!)).toBe(1);
  });
  it('sin el nivel de oficio la receta sale bloqueada con el motivo exacto', () => {
    const sword = CRAFT_RECIPES.find((r) => r.result === 'knight_sword')!;
    const need = recipeCraftLevel(sword);
    expect(craftLevelLock(base(), sword)).toBe(`Necesitas Forja de armas ${need}.`);
    expect(craftLevelLock({ ...base(), crafts: { weapons: { level: need, xp: 0 } } }, sword)).toBeNull();
  });
});

describe('partidas antiguas', () => {
  it('cargan con los oficios en el nivel de lo que ya podían hacer: nadie pierde recetas', () => {
    const p = base();
    const old = { ...p, refuge: { cot: 1, kitchen: 3, bench: 3, infirmary: 3, forge: 3, alchemy: 3, tannery: 3, armory: 3 }, lastSubzone: 'cripta_carmesi', crafts: undefined } as typeof p;
    const before = CRAFT_RECIPES.filter((r) => !recipeLock({ ...old, crafts: Object.fromEntries(CRAFT_ORDER.map((id) => [id, { level: 50, xp: 0 }])) } as typeof p, r)).map((r) => r.id);
    const loaded = sanitizeProfile(JSON.parse(JSON.stringify(old)))!;
    expect(loaded.crafts).toBeDefined();
    const after = CRAFT_RECIPES.filter((r) => !recipeLock(loaded, r)).map((r) => r.id);
    expect(after).toEqual(before);
  });
  it('un personaje nuevo empieza con todo en 1', () => {
    const m = migrateCrafts(base(), () => false, null);
    for (const id of CRAFT_ORDER) expect(craftOf(m, id)).toEqual({ level: 1, xp: 0 });
  });
});

describe('cocina (13/12, fase 5)', () => {
  it('la cocina tiene platos en todos los rangos y la carne cruda se sala', async () => {
    const { CRAFT_RECIPES } = await import('../src/core/data/crafting');
    const { recipeCraft, recipeCraftLevel } = await import('../src/core/crafts');
    const lv = CRAFT_RECIPES.filter((r) => recipeCraft(r) === 'cook').map(recipeCraftLevel);
    for (const [a, b] of [[1, 10], [11, 20], [21, 30], [31, 40], [41, 50]]) expect(lv.some((x) => x >= a && x <= b), `${a}-${b}`).toBe(true);
    expect(CRAFT_RECIPES.find((r) => r.id === 'c_salt_meat')?.ingredients[0].itemId).toBe('raw_meat');
  });
});
