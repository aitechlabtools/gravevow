import { beforeEach, describe, expect, it, vi } from 'vitest';

/** BUG-09: solo escribe la última pestaña que se queda con la partida. Dos copias del módulo sobre el mismo localStorage. */
type Oye = (e: { key: string; newValue: string }) => void;
const mem = new Map<string, string>();
let tabs: { oyen: Set<Oye> }[] = [];
/** Una pestaña: su propio `window` y los eventos `storage` de las demás, como en el navegador. */
async function pestana(dormida = false) {
  const t = { oyen: new Set<Oye>() }; tabs.push(t);
  vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); for (const o of tabs) if (o !== t) for (const f of o.oyen) queueMicrotask(() => f({ key: k, newValue: v })); } });
  const ls = globalThis.localStorage;
  vi.stubGlobal('window', { addEventListener: (n: string, f: Oye) => { if (n === 'storage' && !dormida) t.oyen.add(f); }, removeEventListener: (_: string, f: Oye) => t.oyen.delete(f) });
  vi.stubGlobal('document', { addEventListener: () => {}, hidden: false });
  vi.resetModules();
  const m = await import('../src/game/persistence/tabs');
  return { ...m, usa: () => vi.stubGlobal('localStorage', ls) };
}
beforeEach(() => { mem.clear(); tabs = []; });

describe('dos pestañas', () => {
  it('la anterior guarda lo último, deja de escribir y se para; la nueva espera a que acabe', async () => {
    const a = await pestana(); await a.claimTab();
    const orden: string[] = [];
    a.watchTabs(async () => { expect(a.canSave()).toBe(true); await new Promise((r) => setTimeout(r, 50)); orden.push('guarda'); }, () => orden.push('para'));
    expect(a.canSave()).toBe(true);
    const b = await pestana(); await b.claimTab(); orden.push('carga');
    expect(orden[0]).toBe('guarda'); expect(orden.indexOf('guarda')).toBeLessThan(orden.indexOf('carga'));
    expect(orden).toContain('para');
    expect(b.canSave()).toBe(true); a.usa(); expect(a.canSave()).toBe(false);
  });
  it('una pestaña dormida no pisa la partida al despertar', async () => {
    const a = await pestana(true); await a.claimTab();
    const b = await pestana(); await b.claimTab();
    expect(b.canSave()).toBe(true); a.usa(); expect(a.canSave()).toBe(false);
  });
  it('sin localStorage se sigue pudiendo guardar', async () => {
    const a = await pestana();
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw new Error('lleno'); } });
    await a.claimTab(); expect(a.canSave()).toBe(true);
  });
});
