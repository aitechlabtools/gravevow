import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { Object.assign(globalThis, { innerWidth: 1440, innerHeight: 900 }); });
import 'fake-indexeddb/auto';
import { actions, getState } from '../src/game/state/store';
import { dev, set } from '../src/game/state/internals';
import { countItem, isCover, LAYOUTS, repairGridEx } from '../src/core/inventory';
import { emptyTutorials } from '../src/core/tutorials';

/** BUG-01 (una explicación de la mazmorra encima de los resultados) y BUG-15 (el resumen decía «almacén»). */
describe('volver de la mazmorra', () => {
  beforeEach(async () => {
    dev.skipMinis = false;
    for (const r of getState().roster) await actions.deleteCharacterById(r.id);
    await actions.createCharacter('Aldric', 'warrior', { cloak: 0, skin: 0 }, false, 0);
    set({ tutorials: emptyTutorials(), miniQueue: [], miniStep: 0 });
  });
  it('en el tutorial no se guardan explicaciones para luego, y al terminar los resultados salen limpios', async () => {
    await actions.startTutorial(null);
    actions.tutorialEvent('ally:share');
    expect(getState().miniQueue).toEqual([]);
    await actions.finishExpedition('extracted');
    expect(getState().screen).toBe('summary');
    expect(getState().miniQueue).toEqual([]);
  });
  it('en una bajada normal, lo que quedó sin ver sale la próxima vez, no en los resultados', async () => {
    set({ profile: { ...getState().profile!, tutorialDone: true } });
    await actions.enterDungeon('mazmorra');
    actions.tutorialEvent('ally:share'); actions.tutorialEvent('bastion:sale'); actions.tutorialEvent('kael:trust-down');
    expect(getState().miniQueue).toContain('exp.share');
    await actions.finishExpedition('extracted');
    expect(getState().miniQueue).toEqual(['bastion.first-sale', 'exp.kael-trust']);
    actions.tutorialEvent('ally:share');
    expect(getState().miniQueue).toContain('exp.share');
  });
  it('el premio está donde dice el resumen, bien colocado', async () => {
    await actions.startTutorial(null);
    const pociones = countItem(getState().expedition!.backpack, 'health_potion');
    await actions.finishExpedition('extracted');
    const p = getState().profile!;
    expect(countItem(p.backpack, 'health_potion')).toBe(pociones + 3);
    expect(countItem(p.backpack, 'leather_gloves')).toBe(1);
    expect(repairGridEx(p.backpack, LAYOUTS.backpack).grid.map((x) => x && (isCover(x) ? 'tapa' : x.itemId))).toEqual(p.backpack.map((x) => x && (isCover(x) ? 'tapa' : x.itemId)));
    expect(getState().summary!.tutorialNote).toMatch(/3 pociones y unos guantes de cuero en la mochila, y 10 monedas de oro en el almacén/);
  });
});
