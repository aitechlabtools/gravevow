import { beforeEach, describe, expect, it, vi } from 'vitest';
import 'fake-indexeddb/auto';
// El estado del juego se importa sin navegador: solo hacen falta las medidas de la ventana
vi.hoisted(() => { Object.assign(globalThis, { innerWidth: 1440, innerHeight: 900 }); });
import { actions, dev, getState } from '../src/game/state/store';
import { SUBZONES, SUBZONE_ORDER } from '../src/core/data/subzones';

/** Orden de los escenarios: tutorial (aparte) → Afueras del Bastión → El Bastión en ruinas → … */
const crear = (saltarTutorial: boolean) => actions.createCharacter('Aldric', 'warrior', { cloak: 0, skin: 0 }, saltarTutorial, 0);
const mapa = () => { const s = getState(); return { id: s.dungeon?.id, sub: s.dungeon?.subzone, exp: s.expedition?.subzone, primera: s.expedition?.firstVisit, ultima: s.profile?.lastSubzone, visitadas: s.profile?.visitedSubzones }; };
const nivel = (n: number) => { const p = getState().profile!; p.character = { ...p.character, level: n }; };

describe('orden de las bajadas', () => {
  beforeEach(async () => { dev.skipTutorial = false; for (const r of getState().roster) await actions.deleteCharacterById(r.id); });

  it('si se salta el tutorial, la primera bajada es a las Afueras, con sus criaturas', async () => {
    await crear(true);
    await actions.enterDungeon('mazmorra');
    expect(mapa()).toMatchObject({ sub: 'afueras', exp: 'afueras', primera: true, ultima: 'afueras', visitadas: ['afueras'] });
    const d = getState().dungeon!;
    const propias = new Set([...SUBZONES.afueras.enemies.map((e) => e.id), SUBZONES.afueras.elite, SUBZONES.afueras.boss]);
    for (const e of d.entities) if (e.kind === 'enemy') expect(propias.has(e.enemyId), e.enemyId).toBe(true);
    expect(d.entities.filter((e) => e.kind === 'spawn')).toHaveLength(1);
    expect(d.entities.filter((e) => e.kind === 'portal')).toHaveLength(1);
  });
  it('la primera bajada nunca se salta las Afueras, pida lo que pida', async () => {
    await crear(true);
    await actions.enterDungeon('castillo');
    expect(mapa().sub).toBe('afueras');
  });
  it('sin saltarlo, primero va el tutorial', async () => {
    await crear(false);
    await actions.enterDungeon('mazmorra');
    expect(mapa().id).toBe('tutorial');
  });
  it('después, cada bajada va a la subzona elegida, y El Bastión en ruinas pide nivel 10', async () => {
    await crear(true);
    await actions.enterDungeon('mazmorra');
    await actions.finishExpedition('extracted');
    expect(getState().summary).toMatchObject({ subzone: 'afueras', firstVisit: true });
    await actions.enterDungeon('castillo'); // aún no: sigue donde estaba
    expect(getState().expedition).toBeNull();
    nivel(30);
    for (const id of SUBZONE_ORDER.slice(0, 3)) {
      await actions.enterDungeon(id);
      expect(mapa()).toMatchObject({ sub: id, exp: id, ultima: id, primera: id !== 'afueras' });
      await actions.finishExpedition('extracted');
    }
    expect(getState().profile!.visitedSubzones).toEqual(['afueras', 'castillo', 'calabozos']);
  });
});
