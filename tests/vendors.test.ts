import { onSale } from './tienda.ayuda';
import { migrateReputation } from '../src/core/vendors';
import { buyerOf, sellable } from '../src/core/sellRoutes';
import { withGold } from './helpers';
import { describe, expect, it } from 'vitest';
import { VENDORS, VENDOR_ORDER } from '../src/core/data/vendors';
import { QUESTS } from '../src/core/data/quests';
import { ITEMS } from '../src/core/data/items';
import { ENEMIES } from '../src/core/data/enemies';
import { REP_RANKS, rankOf } from '../src/config/reputation';
import { buy, buyPrice } from '../src/core/economy';
import { createProfile, sanitizeProfile } from '../src/core/profile';
import { boardQuests, updateQuests, isComplete, initialQuests, readyQuestCount, acceptQuest, abandonQuest, togglePin, afterClaim, activeQuests, isOldQuest, migrateQuests, pinnedQuests, isGenerated, questDef, rerollOffer, craftQuests, missingQuestItems, storyStep, isDone, mainChapter, ulricMet, acceptBlock, questCraftXp } from '../src/core/quests';
import { MAX_ACTIVE_QUESTS } from '../src/core/data/quests';
import { QUEST_TEMPLATES } from '../src/core/data/questTemplates';
import { targetLevel } from '../src/core/questReach';
import { startExpedition, endExpedition } from '../src/core/expedition';
import type { QuestProgress } from '../src/core/types';
const acceptAll = (qs: ReturnType<typeof initialQuests>): ReturnType<typeof initialQuests> => qs.map((q) => ({ ...q, accepted: true }));
import { addToGrid } from '../src/core/inventory';

describe('Vendedores y reputación', () => {
  it('toda la mercancía existe y cada vendedor tiene misiones', () => {
    for (const id of VENDOR_ORDER) {
      for (const s of VENDORS[id].stock) expect(ITEMS[s.itemId], `${id} → ${s.itemId}`).toBeTruthy();
      // Los que aún no tienen encargos propios (Fase 9) solo comercian
      if (['vesper', 'garth', 'nira', 'brand'].includes(id)) expect(QUESTS.filter((q) => q.vendor === id).length, id).toBeGreaterThanOrEqual(4);
    }
  });
  it('las misiones apuntan a criaturas y objetos que existen', () => {
    for (const q of QUESTS) {
      if (q.type === 'kill' || q.type === 'kill_boss') expect(ENEMIES[q.target!], q.id).toBeTruthy();
      if (q.type === 'deliver') expect(ITEMS[q.target!], q.id).toBeTruthy();
    }
  });
  it('los rangos bajan el precio', () => {
    expect(rankOf(0)).toBe(0);
    expect(rankOf(320)).toBe(2);
    expect(buyPrice('iron_sword', 0)).toBe(Math.round(ITEMS.iron_sword.value / 10));
    expect(buyPrice('iron_sword', 1500)).toBe(Math.round(ITEMS.iron_sword.value / 10 * (1 - REP_RANKS[4].discount)));
  });
  it('lo bueno pide rango: sin reputación no te lo venden', () => {
    const p = withGold(createProfile('A', 'warrior', { cloak: 0, skin: 0 }), 10_000);
    expect(buy(p, 'bone_key', 'grizk').ok).toBe(false);
    expect(buy(onSale({ ...p, reputation: { grizk: 300 } }, 'bone_key', 'grizk'), 'bone_key', 'grizk').ok).toBe(true);
    expect(buy(p, 'bone_key', 'nira').ok).toBe(false);
  });
});

describe('Misiones de los vendedores', () => {
  it('el tablón: el paso de historia y 3 encargos generados de tu zona', () => {
    const p = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
    // 21/12: a los que aún no te han presentado, tablón vacío
    for (const id of ['orik', 'garth', 'grizk', 'brand', 'valerius', 'eldrin'] as const) expect(boardQuests(p, id)).toHaveLength(0);
    for (const id of ['vesper', 'nira'] as const) {
      const o = boardQuests(p, id);
      expect(o.filter((x) => isGenerated(x.id)).length).toBe(3);
      for (const x of o.filter((y) => isGenerated(y.id))) { const d = questDef(x.id); expect(d.vendor).toBe(id); expect(d.minLevel).toBe(1); expect(d.reward.gold).toBeGreaterThan(0); }
      expect(o.filter((x) => !isGenerated(x.id)).length).toBeLessThanOrEqual(1);
    }
    const hi = { ...p, character: { ...p.character, level: 45 } };
    expect(boardQuests(hi, 'garth').filter((x) => isGenerated(x.id)).every((x) => questDef(x.id).minLevel === 30)).toBe(true);
    // Conocido: un hueco más
    expect(boardQuests({ ...p, reputation: { ...p.reputation, nira: 150 } }, 'nira').filter((x) => isGenerated(x.id)).length).toBe(4);
    expect(isOldQuest('q_bones', 45)).toBe(true);
  });
  it('los tablones se renuevan cada 3 bajadas; al cobrar sale uno nuevo; cambiar uno', () => {
    let p = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
    const ids = (x: typeof p) => boardQuests(x, 'nira').filter((q) => isGenerated(q.id)).map((q) => q.id);
    const a = ids(p);
    expect(ids({ ...p, questRuns: 2 })).toEqual(a);
    expect(ids({ ...p, questRuns: 3 })).not.toEqual(a);
    const r = acceptQuest(p, a[0]); if (!r.ok) throw new Error(r.error); p = r.profile;
    expect(ids(p)).toEqual(a.slice(1)); // su hueco espera
    p = afterClaim(p, a[0]);
    expect(p.quests.some((q) => q.id === a[0])).toBe(false);
    expect(ids(p).length).toBe(3);
    expect(ids(p)).not.toContain(a[0]);
    const before = ids(p)[1];
    expect(ids(rerollOffer(p, before))).not.toContain(before);
  });
  it('aceptar (máximo 5 misiones, historia incluida), dejar, fijar y cobrar', () => {
    let p = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
    const offers = VENDOR_ORDER.flatMap((v) => boardQuests(p, v).filter((q) => isGenerated(q.id)).map((q) => q.id));
    for (const id of offers.slice(0, MAX_ACTIVE_QUESTS - 1)) { const r = acceptQuest(p, id); if (!r.ok) throw new Error(r.error); p = r.profile; }
    const st = acceptQuest(p, 'q_first_escape'); if (!st.ok) throw new Error(st.error); p = st.profile;
    expect(activeQuests(p).length).toBe(MAX_ACTIVE_QUESTS);
    expect(acceptQuest(p, offers[MAX_ACTIVE_QUESTS]).ok).toBe(false);
    // Con cinco secundarias tampoco cabe un capítulo
    const full = acceptQuest(abandonQuest(p, 'q_first_escape'), offers[MAX_ACTIVE_QUESTS]); if (!full.ok) throw new Error(full.error);
    expect(acceptQuest(full.profile, 'q_first_escape').ok).toBe(false);
    p = { ...p, quests: updateQuests(p.quests, { extracted: true, kills: {}, extractedValue: 0 }) };
    expect(p.quests.find((q) => q.id === 'q_first_escape')!.progress).toBe(1);
    p = togglePin(p, 'q_first_escape');
    expect(pinnedQuests(p).map((q) => q.id)).toEqual(['q_first_escape']);
    expect(readyQuestCount(p, 'nira')).toBeGreaterThanOrEqual(1);
    const left = abandonQuest(p, 'q_first_escape');
    expect(left.quests.find((q) => q.id === 'q_first_escape')).toMatchObject({ accepted: false, pinned: false, progress: 0 });
    expect(abandonQuest(p, offers[0]).quests.some((q) => q.id === offers[0])).toBe(false);
    const claimed = afterClaim(p, 'q_first_escape');
    expect(claimed.quests.find((q) => q.id === 'q_first_escape')).toMatchObject({ claimed: true, accepted: false });
  });
  it('recoger, desollar, picar por veta y fabricar cuentan', () => {
    const g = (key: string, tier = 0) => { const t = QUEST_TEMPLATES.find((x) => x.key === key)!; return `g:${key}:${t.counts[tier][0]}:${tier}:0:0:0`; };
    const ids = [g('ves_herb'), g('nira_skin'), g('brand_ore'), g('brand_mine'), g('garth_cook')];
    let qs: QuestProgress[] = ids.map((id) => ({ id, progress: 0, claimed: false, accepted: true }));
    qs = updateQuests(qs, { extracted: true, kills: {}, extractedValue: 0, veinsMined: 3, tally: { 'plant:bitter': 1, 'plant:*': 2, 'skin:*': 2, 'vein:iron': 1, 'vein:*': 3 } });
    expect(qs.map((q) => q.progress)).toEqual([1, 2, 1, 3, 0]);
    let p = { ...createProfile('A', 'warrior', { cloak: 0, skin: 0 }), quests: qs };
    p = craftQuests(p, 'kitchen', 2);
    expect(p.quests[4].progress).toBe(2);
    expect(questDef(ids[0]).description).toMatch(/hierba amarga/);
  });
  it('las partidas antiguas: las misiones empezadas pasan a aceptadas', () => {
    const old = [{ id: 'q_bones', progress: 2, claimed: false }, { id: 'q_lord', progress: 0, claimed: false }, { id: 'q_first_escape', progress: 1, claimed: true }];
    const m = migrateQuests(old);
    expect(m.map((q) => q.accepted)).toEqual([true, false, false]);
    expect(migrateQuests(m)).toBe(m);
  });
  it('extraer desde una zona y abrir cofres cuentan', () => {
    let qs = acceptAll(initialQuests());
    qs = updateQuests(qs, { extracted: true, kills: {}, extractedValue: 0, zone: 'cripta', chestsOpened: { rich: 2 } });
    expect(qs.find((q) => q.id === 'q_brand_crypt')!.progress).toBe(1);
    expect(qs.find((q) => q.id === 'q_orvel_iron')!.progress).toBe(2);
  });
  it('las entregas se completan con lo que tienes', () => {
    const p = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
    const q = p.quests.find((x) => x.id === 'q_brand_bone')!;
    expect(isComplete(q, p)).toBe(false);
    const rich = { ...p, stash: addToGrid(p.stash, { uid: 'd', itemId: 'bone_dust', qty: 10 }).grid };
    expect(isComplete(q, rich)).toBe(true);
  });
});

describe('Aviso de misiones listas', () => {
  it('solo cuenta las aceptadas y completas', () => {
    const p = createProfile('Aldric', 'warrior', { cloak: 0, skin: 0 });
    const done = p.quests.map((q) => (q.id === 'q_garra_bandits' ? { ...q, progress: 5 } : q));
    expect(readyQuestCount({ ...p, quests: done })).toBe(0);
    const acc = done.map((q) => (q.id === 'q_garra_bandits' ? { ...q, accepted: true } : q));
    expect(readyQuestCount({ ...p, quests: acc })).toBe(1);
    expect(readyQuestCount({ ...p, quests: acc }, 'garth')).toBe(1);
    expect(readyQuestCount({ ...p, quests: acc }, 'nira')).toBe(0);
  });
});

describe('Fase 5b: los ocho mercaderes del Bastión', () => {
  it('11/12: cada mercader vende solo lo de su oficio (lo mismo que compra)', () => {
    for (const v of VENDOR_ORDER) for (const s of VENDORS[v].stock) if (sellable(s.itemId)) expect(buyerOf(s.itemId), `${v} vende ${s.itemId}`).toBe(v);
  });
  it('lo básico nunca falta: ración, agua, pociones, vendas, armas de ambas clases, saquitos y kit de reparación', () => {
    const open = VENDOR_ORDER.flatMap((v) => VENDORS[v].stock.filter((s) => s.rank === 0).map((s) => s.itemId));
    for (const id of ['ration', 'water', 'health_potion', 'mana_potion', 'focus_tonic', 'bandage', 'iron_sword', 'apprentice_staff', 'gold_pouch', 'gold_sack', 'repair_kit', 'miner_pick']) expect(open, id).toContain(id);
  });
  it('la reputación de Orvel pasa a Nira y la de Garra Roja a Grizk; la del Coleccionista se pierde', () => {
    expect(migrateReputation({ orvel: 300, garra: 120, coleccionista: 50, vesper: 10 })).toEqual({ nira: 300, grizk: 120, vesper: 10 });
    expect(migrateReputation({ nira: 500, orvel: 100 })).toEqual({ nira: 500 });
  });
});

describe('Plantillas de encargos (20/12)', () => {
  it('objetivos que existen', () => {
    for (const t of QUEST_TEMPLATES) for (const x of t.target) {
      if (t.type === 'kill') expect(ENEMIES[x], `${t.key}: ${x}`).toBeTruthy();
      if (t.type === 'deliver') expect(ITEMS[x], `${t.key}: ${x}`).toBeTruthy();
    }
    for (const v of VENDOR_ORDER) expect(QUEST_TEMPLATES.filter((t) => t.vendor === v).length).toBeGreaterThanOrEqual(3);
  });
});

describe('Retos y explorar (20/12, fase 2)', () => {
  const g = (key: string) => { const t = QUEST_TEMPLATES.find((x) => x.key === key)!; return `g:${key}:${t.counts[0][0]}:0:0:0:0`; };
  it('se comprueban al salir con vida', () => {
    let p = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
    const ids = [g('nira_explore'), g('ves_nopot'), g('brand_crafted')];
    p = { ...p, quests: [...p.quests, ...ids.map((id) => ({ id, progress: 0, claimed: false, accepted: true }))] };
    const { profile, expedition } = startExpedition(p, 1000);
    const e = { ...expedition, subzone: 'calabozos' };
    const out = endExpedition(profile, e, 'extracted', 2000).profile;
    const pr = (id: string) => out.quests.find((q) => q.id === id)!.progress;
    expect(pr(ids[0])).toBe(1);
    expect(pr(ids[1])).toBe(1);
    expect(pr(ids[2])).toBe(0);
    const died = endExpedition(profile, e, 'died', 2000).profile;
    expect(died.quests.find((q) => q.id === ids[0])!.progress).toBe(0);
    expect(out.questRuns).toBe(1);
  });
});

describe('Objetos de misión (20/12)', () => {
  it('faltan hasta que los llevas; cuentan desde la mochila o el Alijo', () => {
    let p = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
    const id = 'g:nira_ledger:1:0:0:0:0';
    p = { ...p, quests: [...p.quests, { id, progress: 0, claimed: false, accepted: true }] };
    expect(missingQuestItems(p, [p.backpack])).toEqual(['q_ledger']);
    const bp = addToGrid(p.backpack, { uid: 'x', itemId: 'q_ledger', qty: 1 }).grid;
    expect(missingQuestItems(p, [bp])).toEqual([]);
    expect(isComplete(p.quests.find((q) => q.id === id)!, { backpack: bp, stash: p.stash })).toBe(true);
    expect(sellable('q_ledger')).toBe(false);
  });
});

describe('Fabricar con acabado fino (20/12, fase 4)', () => {
  it('solo cuentan las piezas finas', () => {
    let p = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
    const id = 'g:brand_fine:1:0:0:0:0';
    p = { ...p, quests: [...p.quests, { id, progress: 0, claimed: false, accepted: true }] };
    expect(craftQuests(p, 'forge', 3, 0).quests.find((q) => q.id === id)!.progress).toBe(0);
    expect(craftQuests(p, 'forge', 3, 1).quests.find((q) => q.id === id)!.progress).toBe(1);
    expect(craftQuests(p, 'armory', 3, 1).quests.find((q) => q.id === id)!.progress).toBe(0);
  });
});

describe('Historias (20/12, fase 5)', () => {
  it('capítulos con objetivos que existen', async () => {
    const { STORY_QUESTS, STORY } = await import('../src/core/data/storyChains');
    const { PLANTS } = await import('../src/core/gathering');
    const { VEINS } = await import('../src/core/mining');
    const { SUBZONES } = await import('../src/core/data/subzones');
    const { SKINNABLE } = await import('../src/core/skinning');
    // 21/12: 10 capítulos, más el de reconstruir la estación (todos menos Grizk, cuyo catre ya está en pie)
    for (const v of VENDOR_ORDER) expect(STORY[v].length).toBe(v === 'grizk' ? 10 : 11);
    for (const v of VENDOR_ORDER) if (v !== 'grizk') { const i = v === 'nira' ? 1 : 0; /* Nira: tras su capítulo 1 */ expect(STORY[v][i].type).toBe('build'); expect(STORY[v][i].id).toBe(`s_${v}_0`); }
    for (const q of STORY_QUESTS) {
      const t = q.target, m = `${q.id}: ${t}`;
      if (q.type === 'kill' || q.type === 'kill_boss') expect(ENEMIES[t!], m).toBeTruthy();
      if (q.type === 'deliver' || q.type === 'recover') expect(ITEMS[t!], m).toBeTruthy();
      if (q.type === 'gather' && t !== '*') expect((PLANTS as Record<string, unknown>)[t!], m).toBeTruthy();
      if (q.type === 'mine' && t) expect((VEINS as Record<string, unknown>)[t], m).toBeTruthy();
      if (q.type === 'skin' && t !== '*') expect(SKINNABLE[t!], m).toBeTruthy();
      if (q.type === 'explore') expect((SUBZONES as Record<string, unknown>)[t!], m).toBeTruthy();
      if (q.where) expect((SUBZONES as Record<string, unknown>)[q.where], m).toBeTruthy();
    }
  });
  it('la historia del mercader avanza en orden; lo cobrado antes cuenta', () => {
    let p = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
    // 21/12: Nira empieza por «Primer género»; reconstruir su mostrador va después (pide chatarra de Orik)
    expect(storyStep(p, 'nira')!.id).toBe('s_nira_1');
    p = { ...p, character: { ...p.character, level: 15 }, quests: [...p.quests.map((q) => (q.id === 'q_first_escape' ? { ...q, claimed: true } : q)), { id: 's_brand_0', progress: 1, accepted: true, claimed: true }] };
    expect(isDone(p, 's_nira_1')).toBe(true);
    expect(storyStep(p, 'nira')!.id).toBe('s_nira_0');
    p = { ...p, quests: [...p.quests, { id: 's_nira_0', progress: 1, accepted: true, claimed: true }] };
    expect(storyStep(p, 'nira')!.id).toBe('s_nira_2');
    expect(storyStep(p, 'brand')!.id).toBe('s_brand_1');
    const r = acceptQuest(p, 's_nira_2'); if (!r.ok) throw new Error(r.error);
    expect(storyStep(r.profile, 'nira')).toBeNull();
    expect(acceptBlock(r.profile)).toBeNull();
  });
  it('historia principal: de mercader en mercader hasta Ulric', () => {
    let p = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
    expect(mainChapter(p)!.def.id).toBe('m_1');
    expect(mainChapter(p)!.def.vendor).toBe('vesper');
    expect(ulricMet(p)).toBe(false);
    p = { ...p, quests: [...p.quests, ...Array.from({ length: 10 }, (_, i) => ({ id: `m_${i + 1}`, progress: 0, claimed: true, accepted: false }))] };
    expect(ulricMet(p)).toBe(true);
    expect(mainChapter(p)!.def.giver).toBe('ulric');
    expect(mainChapter(p)!.open).toBe(false);
  });
  it('al cargar no se pierden encargos generados ni capítulos', () => {
    const p = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
    const q = [...p.quests, { id: 'g:nira_skin:2:0:0:0:0', progress: 1, claimed: false, accepted: true }, { id: 's_nira_1', progress: 0, claimed: true, accepted: false }, { id: 'x_raro', progress: 0, claimed: false }];
    const m = sanitizeProfile(JSON.parse(JSON.stringify({ ...p, quests: q })))!;
    expect(m.quests.some((x) => x.id === 'g:nira_skin:2:0:0:0:0')).toBe(true);
    expect(m.quests.some((x) => x.id === 's_nira_1')).toBe(true);
    expect(m.quests.some((x) => x.id === 'x_raro')).toBe(false);
  });
});

describe('Desbloqueos de las historias (20/12)', () => {
  it('lo exclusivo se compra al terminar el capítulo 10', async () => {
    const { STORY_UNLOCK } = await import('../src/core/vendors');
    for (const ids of Object.values(STORY_UNLOCK)) for (const id of ids) expect(ITEMS[id], id).toBeTruthy();
    let p = withGold(createProfile('A', 'warrior', { cloak: 0, skin: 0 }), 5000);
    expect(buy(p, 'hellhound_hide', 'nira').ok).toBe(false);
    p = { ...p, quests: [...p.quests, { id: 's_nira_10', progress: 1, claimed: true, accepted: false }] };
    expect(buy(onSale(p, 'hellhound_hide', 'nira'), 'hellhound_hide', 'nira').ok).toBe(true);
  });
});

describe('Usos de la reputación (20/12)', () => {
  it('regalos de «De confianza» y objetos de «Aliado» que existen', async () => {
    const { REP_GIFT } = await import('../src/core/vendors');
    for (const v of VENDOR_ORDER) {
      const g = REP_GIFT[v];
      expect(!!g.blueprint || !!g.items?.length, v).toBe(true);
      if (g.blueprint) expect(ITEMS[g.blueprint]?.category, v).toBe('blueprint');
      for (const it of g.items ?? []) expect(ITEMS[it.itemId], it.itemId).toBeTruthy();
      expect(VENDORS[v].stock.some((s) => s.rank === 3 && !s.story), `${v} sin objeto de Aliado`).toBe(true);
    }
  });
});

describe('Experiencia de oficio en los encargos (20/12)', () => {
  it('recoger, desollar, picar y fabricar dan experiencia de su oficio; el resto no', () => {
    expect(questCraftXp(questDef('s_nira_3'))!.craft).toBe('skin');
    expect(questCraftXp(questDef('s_brand_1'))!.craft).toBe('mining');
    expect(questCraftXp(questDef('s_vesper_2'))!.craft).toBe('gather');
    expect(questCraftXp(questDef('s_garth_5'))!.craft).toBe('cook');
    expect(questCraftXp(questDef('s_valerius_7'))!.craft).toBe('armor');
    expect(questCraftXp(questDef('s_nira_1'))).toBeNull();
    expect(questCraftXp(questDef('s_brand_1'))!.xp).toBeGreaterThan(0);
  });
});

describe('Historia completa (20/12)', () => {
  it('se puede recorrer de principio a fin: 8 historias de mercader y la principal hasta Ulric', async () => {
    const { MAIN, STORY } = await import('../src/core/data/storyChains');
    let p = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
    p = { ...p, character: { ...p.character, level: 100 } };
    const finish = (x: typeof p, id: string) => {
      const r = acceptQuest(x, id); if (!r.ok) throw new Error(`${id}: ${r.error}`);
      let y = r.profile; const d = questDef(id);
      if (d.type === 'deliver' || d.type === 'recover') y = { ...y, stash: addToGrid(y.stash, { uid: id, itemId: d.target!, qty: d.count }).grid };
      else if (d.type === 'build') y = { ...y, refuge: { ...y.refuge!, [d.target!]: 1 } as typeof y.refuge };
      else y = { ...y, quests: y.quests.map((q) => (q.id === id ? { ...q, progress: d.count } : q)) };
      expect(isComplete(y.quests.find((q) => q.id === id)!, y), id).toBe(true);
      return afterClaim(y, id);
    };
    for (const v of VENDOR_ORDER) for (let i = 0; i < STORY[v].length; i++) {
      const st = storyStep(p, v); expect(st?.id, `${v} ${i + 1}`).toBe(STORY[v][i].id);
      p = finish(p, st!.id);
    }
    for (const v of VENDOR_ORDER) expect(storyStep(p, v)).toBeNull();
    for (let i = 0; i < MAIN.length; i++) {
      const m = mainChapter(p)!; expect(m.def.id).toBe(MAIN[i].id); expect(m.open).toBe(true);
      if (i === 10) expect(ulricMet(p)).toBe(true);
      p = finish(p, m.def.id);
    }
    expect(mainChapter(p)).toBeNull();
  });
});

describe('«!» del mapa para los encargos nuevos (20/12)', () => {
  it('plantas, cadáveres, vetas por tipo y cofres con objeto de misión', async () => {
    const { questTargets, markOf } = await import('../src/core/questMarks');
    let p = createProfile('A', 'warrior', { cloak: 0, skin: 0 });
    const acc = (id: string, pinned = false) => ({ id, progress: 0, claimed: false, accepted: true, pinned });
    p = { ...p, quests: [...p.quests, acc('s_vesper_2', true), acc('s_nira_3'), acc('s_brand_5'), acc('m_2')] };
    const t = questTargets({ profile: p, expedition: { subzone: 'castillo', backpack: p.backpack } });
    expect(markOf(t.plants, 'bitter')).toBe(true);
    expect(markOf(t.plants, 'moss')).toBeUndefined();
    expect(markOf(t.skins, 'starving_wolf')).toBe(false);
    expect(t.veinsBy.get('iron')).toBe(false);
    expect(t.chests.get('*')).toBe(false);
    expect(questTargets({ profile: p, expedition: { subzone: 'afueras' } }).chests.get('*')).toBeUndefined();
    const done = questTargets({ profile: p, expedition: { subzone: 'castillo', tally: { 'plant:bitter': 3 } } });
    expect(markOf(done.plants, 'bitter')).toBeUndefined();
  });
});

describe('Niveles alcanzables (20/12)', () => {
  it('cada capítulo pide al menos el nivel de la subzona donde se cumple, y la cadena va en orden', async () => {
    const { STORY_QUESTS, STORY, MAIN } = await import('../src/core/data/storyChains');
    const { targetLevel } = await import('../src/core/questReach');
    for (const q of STORY_QUESTS) expect(q.minLevel!, `${q.id} ${q.name}`).toBeGreaterThanOrEqual(targetLevel(q));
    for (const ch of [...Object.values(STORY), MAIN]) for (let i = 1; i < ch.length; i++) expect(ch[i].minLevel!).toBeGreaterThanOrEqual(ch[i - 1].minLevel!);
  });
  it('los tablones solo ofrecen encargos que ya puedes cumplir', () => {
    for (const lv of [1, 5, 12, 25, 33, 45, 61, 75]) {
      const p = { ...createProfile('A', 'warrior', { cloak: 0, skin: 0 }), character: { ...createProfile('A', 'warrior', { cloak: 0, skin: 0 }).character, level: lv } };
      for (const v of VENDOR_ORDER) for (const o of boardQuests(p, v).filter((x) => isGenerated(x.id))) expect(targetLevel(questDef(o.id)), `${lv} ${o.id}`).toBeLessThanOrEqual(lv);
    }
  });
});
