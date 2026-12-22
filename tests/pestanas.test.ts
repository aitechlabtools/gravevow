// 22/12 (g379–g380): un solo «!» en las pestañas del Bastión, y mercaderes conocidos por toda la cuenta.
import { describe, expect, it } from 'vitest';
import { createProfile } from '../src/core/profile';
import { addCharacter, applyProfile, composeProfile, emptySave, removeCharacter, sanitizeSave } from '../src/core/save';
import { dotTab, GUIDE_ORDER } from '../src/core/tabs';
import { vendorMet } from '../src/core/intro';
import type { Profile } from '../src/core/types';

const base = () => createProfile('A', 'warrior', { cloak: 0, skin: 0 });
const lv = (p: Profile, level: number): Profile => ({ ...p, character: { ...p.character, level } });

describe('pestañas (22/12)', () => {
  it('solo una lleva el «!», en el orden en que se explican', () => {
    const all = new Set(['character', 'crafts', 'estado', 'merchants', 'quests', 'bestiary', 'shop'].map((t) => `tab-${t}`));
    const seen: string[] = [];
    for (let t = dotTab(all); t; t = dotTab(all)) { seen.push(t); all.delete(`tab-${t}`); }
    expect(seen).toEqual(GUIDE_ORDER);
    expect(dotTab(new Set())).toBeNull();
  });
});

describe('desbloqueos de la cuenta (22/12)', () => {
  it('un segundo personaje conoce a los mismos mercaderes, con su reputación y sus misiones a cero', () => {
    const a = addCharacter(emptySave(), base())!;
    const p: Profile = { ...composeProfile(a.save, a.id)!, reputation: { nira: 200 } };
    const done = { ...p, quests: [...p.quests, { id: 's_nira_1', progress: 1, accepted: true, claimed: true }] };
    const save = applyProfile(a.save, done, a.id);
    expect(save.account.vendors).toContain('orik');
    const b = addCharacter(save, base())!;
    const q = composeProfile(b.save, b.id)!;
    expect(vendorMet(q, 'orik')).toBe(true);
    expect(vendorMet(q, 'garth')).toBe(false);
    expect(q.reputation.nira ?? 0).toBe(0);
    expect(q.quests.some((x) => x.id === 's_nira_1' && x.claimed)).toBe(false);
    // Borrar al primero no los cierra, y se conserva al guardar y cargar
    const again = sanitizeSave(JSON.parse(JSON.stringify(removeCharacter(b.save, a.id))))!;
    expect(vendorMet(composeProfile(again, b.id)!, 'orik')).toBe(true);
  });
  it('las partidas de antes conservan los mercaderes que conocían', () => {
    const a = addCharacter(emptySave(), lv(base(), 20))!;
    const raw = JSON.parse(JSON.stringify(a.save));
    delete raw.account.vendors;
    const s = sanitizeSave(raw)!;
    expect(s.account.vendors).toHaveLength(8);
  });
});
