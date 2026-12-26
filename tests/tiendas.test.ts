import { describe, expect, it } from 'vitest';
import { createProfile, sanitizeProfile } from '../src/core/profile';
import { buy } from '../src/core/economy';
import { endExpedition, startExpedition } from '../src/core/expedition';
import { VENDORS, VENDOR_ORDER } from '../src/core/data/vendors';
import { isIngredient, minePieces, shopRunsLeft, shopStock, unitsLeft, unitsPerTurn, SHOP_UNITS } from '../src/core/shopRotation';
import { coins } from '../src/core/gold';
import { getItem } from '../src/core/data/items';
import { canEquip } from '../src/core/inventory';
import { ENEMIES } from '../src/core/data/enemies';
import { SUBZONES } from '../src/core/data/subzones';
import type { Profile } from '../src/core/types';
import { onSale } from './tienda.ayuda';

const nuevo = (rep = 0, name = 'Ashka'): Profile => ({ ...createProfile(name, 'warrior', { cloak: 0, skin: 0 }), reputation: Object.fromEntries(VENDOR_ORDER.map((v) => [v, rep])) });
const rico = (p: Profile): Profile => ({ ...p, gold: 5000, stash: [coins(5000), ...p.stash.slice(1)] });
const tanda = (p: Profile, e: number): Profile => ({ ...p, questRuns: e * 3, shop: undefined });

describe('Tiendas rotatorias (22/12)', () => {
  it('no hay nada fijo y todo acaba saliendo, en 4 tandas como mucho', () => {
    for (const rep of [0, 100, 300, 700, 1500]) for (const name of ['Ashka', 'Pau', 'Zed']) for (const v of VENDOR_ORDER) {
      const p = nuevo(rep, name), last: Record<string, number> = {}, times: Record<string, number> = {};
      let gap = 0;
      for (let e = 0; e < 40; e++) for (const id of shopStock(tanda(p, e), v)) { gap = Math.max(gap, e - (last[id] ?? e)); last[id] = e; times[id] = (times[id] ?? 0) + 1; }
      const rank = [0, 100, 300, 700, 1500].indexOf(rep);
      for (const s of VENDORS[v].stock.filter((x) => x.rank <= rank && !x.story)) { expect(times[s.itemId], `${v} ${s.itemId}`).toBeGreaterThan(0); expect(times[s.itemId], `fijo: ${v} ${s.itemId}`).toBeLessThan(40); }
      expect(gap, `${v} rep ${rep}`).toBeLessThanOrEqual(4);
    }
  });
  it('Vesper siempre trae una cura y Garth un ingrediente', () => {
    for (let e = 0; e < 20; e++) {
      expect(shopStock(tanda(nuevo(), e), 'vesper').some((i) => ['bandage', 'tourniquet', 'splint', 'painkiller'].includes(i))).toBe(true);
      expect(shopStock(tanda(nuevo(), e), 'garth').some(isIngredient)).toBe(true);
    }
  });
  it('unidades: 1 pieza, 3 consumibles, 10 ingredientes; al agotarse no se puede comprar', () => {
    expect(unitsPerTurn('iron_sword')).toBe(SHOP_UNITS.piece); expect(unitsPerTurn('bp_knight_sword')).toBe(1); expect(unitsPerTurn('miner_pick')).toBe(1);
    expect(unitsPerTurn('bandage')).toBe(3); expect(unitsPerTurn('flour')).toBe(10); expect(unitsPerTurn('water')).toBe(10);
    let p = rico(onSale(nuevo(), 'bandage', 'vesper'));
    for (let i = 0; i < 3; i++) { const r = buy(p, 'bandage', 'vesper'); if (!r.ok) throw new Error(r.error); p = r.profile; }
    expect(unitsLeft(p, 'vesper', 'bandage')).toBe(0);
    expect(buy(p, 'bandage', 'vesper')).toMatchObject({ ok: false, error: expect.stringContaining('Agotado') });
    // Al cargar la partida sigue agotado
    expect(unitsLeft(sanitizeProfile(JSON.parse(JSON.stringify(p)))!, 'vesper', 'bandage')).toBe(0);
  });
  it('lo que no toca no se vende', () => {
    const p = rico(nuevo()), no = VENDORS.vesper.stock.find((s) => s.rank === 0 && !s.story && !shopStock(p, 'vesper').includes(s.itemId))!;
    expect(buy(p, no.itemId, 'vesper')).toMatchObject({ ok: false, error: expect.stringContaining('Ahora no lo tiene') });
  });
  it('cambia cada 3 bajadas, también si mueres, y repone lo agotado', () => {
    let p = rico(createProfile('A', 'warrior', { cloak: 0, skin: 0 }));
    const first = shopStock(p, 'vesper'); const id = first[0];
    const r = buy(p, id, 'vesper'); if (!r.ok) throw new Error(r.error); p = r.profile;
    for (let i = 0; i < 3; i++) {
      expect(shopRunsLeft(p)).toBe(3 - i); expect(shopStock(p, 'vesper')).toEqual(first); expect(unitsLeft(p, 'vesper', id)).toBe(unitsPerTurn(id) - 1);
      const s = startExpedition(p, 0); p = endExpedition(s.profile, s.expedition, i ? 'extracted' : 'died', 1).profile;
    }
    expect(shopRunsLeft(p)).toBe(3); expect(shopStock(p, 'vesper')).not.toEqual(first); expect(p.shop!.sold).toEqual({});
  });
  it('subir de rango a media tanda añade lo nuevo sin barajar lo que había', () => {
    const p = createProfile('A', 'warrior', { cloak: 0, skin: 0 }), antes = shopStock(p, 'brand');
    const luego = shopStock({ ...p, reputation: { brand: 100 } }, 'brand');
    for (const i of antes) expect(luego).toContain(i);
    expect(luego).toContain('knight_sword');
  });
  it('una partida antigua o con datos raros abre su tanda al cargar', () => {
    const p = createProfile('A', 'warrior', { cloak: 0, skin: 0 }); const { shop: _s, ...old } = p;
    expect(sanitizeProfile(JSON.parse(JSON.stringify(old)))!.shop!.epoch).toBe(0);
    expect(sanitizeProfile(JSON.parse(JSON.stringify({ ...old, shop: { epoch: 'x' } })))!.shop!.sold).toEqual({});
  });
});

describe('Dos piezas de tu clase y nivel (25/12)', () => {
  const de = (classId: 'warrior' | 'mage', level: number, rep = 0, name = 'Ashka'): Profile => { const p = nuevo(rep, name); return { ...p, character: { ...p.character, classId, level } }; };
  const utiles = (p: Profile) => VENDOR_ORDER.flatMap((v) => shopStock(p, v)).map((id) => getItem(id)).filter((d) => d.slot && (!d.classes || d.classes.includes(p.character.classId)) && (d.levelReq ?? 1) <= p.character.level);
  it('siempre hay dos que puedes ponerte, de huecos distintos, y se compran', () => {
    for (const c of ['warrior', 'mage'] as const) for (const L of [1, 5, 10, 15, 20, 30, 45, 60, 80, 100]) for (const rep of [0, 100, 1500]) for (let e = 0; e < 12; e++) {
      const p = tanda(de(c, L, rep), e), m = minePieces(p);
      expect(m, `${c} ${L} ${rep}`).toHaveLength(2);
      expect(getItem(m[0][1]).slot).not.toBe(getItem(m[1][1]).slot);
      for (const [v, id] of m) { expect(shopStock(p, v)).toContain(id); expect(canEquip(id, getItem(id).slot!, { classId: c, level: L })).toBeNull(); }
    }
  });
  it('sin rango, a nivel 20 hay algo de nivel 12 o más en todas las tandas', () => {
    for (const c of ['warrior', 'mage'] as const) for (let e = 0; e < 24; e++) expect(utiles(tanda(de(c, 20), e)).some((d) => (d.levelReq ?? 1) >= 12), `${c} ${e}`).toBe(true);
  });
  it('las piezas reservadas rotan', () => {
    for (const c of ['warrior', 'mage'] as const) expect(new Set(Array.from({ length: 12 }, (_, e) => minePieces(tanda(de(c, 20), e))).flat().map((x) => x[1])).size).toBeGreaterThanOrEqual(4);
  });
  it('subir de nivel a media tanda no las cambia; una tanda guardada antes las recibe al cargar', () => {
    const p = createProfile('A', 'warrior', { cloak: 0, skin: 0 }); const antes = VENDOR_ORDER.map((v) => shopStock(p, v));
    expect(VENDOR_ORDER.map((v) => shopStock({ ...p, character: { ...p.character, level: 14 } }, v))).toEqual(antes);
    const { mine: _m, ...shop } = p.shop!; const q = sanitizeProfile(JSON.parse(JSON.stringify({ ...p, shop })))!;
    expect(q.shop!.mine).toHaveLength(2); expect(q.shop!.sold).toEqual(shop.sold);
    expect(sanitizeProfile(JSON.parse(JSON.stringify({ ...p, shop: { ...shop, mine: 'x' } })))!.shop!.mine).toHaveLength(2);
  });
  it('el oro de las comunes sube de subzona en subzona en la Mazmorra', () => {
    const media = (s: 'afueras' | 'castillo' | 'calabozos' | 'osario') => { const e = SUBZONES[s].enemies, w = e.reduce((n, x) => n + x.weight, 0); return e.reduce((n, x) => n + x.weight * (ENEMIES[x.id].loot.gold[0] + ENEMIES[x.id].loot.gold[1]) / 20, 0) / w; };
    const m = (['afueras', 'castillo', 'calabozos', 'osario'] as const).map(media); // en monedas
    [1.5, 1.6, 1.7].forEach((x, i) => expect(m[i]).toBeCloseTo(x, 1));
    for (let i = 1; i < 4; i++) expect(m[i]).toBeGreaterThan(m[i - 1]);
  });
});
