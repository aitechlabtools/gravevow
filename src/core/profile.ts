import { NEED_CFG } from '../config/needs';
import { migrateReputation } from './vendors';
import { migrateCrafts } from './crafts';
import { recipeLockNoCraft } from './crafting';
import { SUBZONES } from './data/subzones';
import { KAEL_TRUST } from '../config/wanderers';
import { BAG_SIZES, STARTING_BAG, STARTING_COINS } from '../config/gold';
import { coins } from './gold';
import { adaptDrops } from './loot';
import { initialClassSkills, sanitizeClassSkills } from './classSkills';
import { isSubzoneId } from './data/subzones';
import { MERCENARIES } from './data/mercenaries';
import { SKINS } from './data/skins';
import type { Appearance, ClassId, ItemStack, Profile } from './types';
import { RECRUIT_KITS } from '../config/recruit';
import { CLASSES } from './data/classes';
import { addToGrid, removeAt, BACKPACK_SIZE, emptyEquipment, emptyGrid, LAYOUTS, repairGrid, repairGridEx, STASH_SIZE, splitUnstackable } from './inventory';
import { STASH_PAGE_SIZE } from '../config/stash';
import { getItem } from './data/items';
import { initialQuests, isKnownQuest, migrateQuests } from './quests';
import { QUESTS } from './data/quests';
import { makeUid } from './rng';
import { refreshShop, sanitizeShop } from './shopRotation';
import { POCKET_SIZE } from './data/chests';
import { legacyLevelToNew } from '../config/progression';
import { xpForNextLevel } from './stats';

export const STARTING_GOLD = STARTING_COINS;

/** Volumen de música por defecto (13/11): algo por debajo de los efectos. Lo guardado por cada jugador se respeta. */
export const MUSIC_DEFAULT = 0.6;

export function createProfile(name: string, classId: ClassId, appearance: Appearance): Profile {
  const cls = CLASSES[classId];
  if (!cls.playable) throw new Error('Esa clase todavía no está disponible.');
  const equipment = emptyEquipment();
  let backpack = emptyGrid(BACKPACK_SIZE);
  for (const k of cls.starterKit) {
    const def = getItem(k.itemId);
    const stack = { uid: makeUid(), itemId: k.itemId, qty: k.qty };
    if (def.slot && !equipment[def.slot]) equipment[def.slot] = stack;
    else backpack = addToGrid(backpack, stack, LAYOUTS.backpack).grid;
  }
  // 13/12 (oficios, fase 3B): todo personaje nuevo empieza con un cuchillo de desollar
  backpack = addToGrid(backpack, { uid: makeUid(), itemId: 'skinning_knife', qty: 1 }, LAYOUTS.backpack).grid;
  return refreshShop({
    gotKnife: true,
    version: 2,
    classSkills: initialClassSkills(classId),
    character: { name: name.trim().slice(0, 18) || 'Sin nombre', classId, appearance, level: 1, xp: 0 },
    gold: STARTING_GOLD,
    backpack,
    // El oro inicial son monedas de verdad en el almacén
    // 21/12: comida y agua para las primeras bajadas (Garth llega hacia el nivel 2)
    stash: [coins(STARTING_COINS), { uid: makeUid(), itemId: 'ration', qty: 2 }, { uid: makeUid(), itemId: 'water', qty: 2 }, ...emptyGrid(STASH_SIZE - 3)],
    shared: null,
    goldPhysical: true,
    bag: { uid: makeUid(), itemId: STARTING_BAG, qty: 1 },
    equipment,
    quests: initialQuests(),
    stats: { expeditions: 0, extractions: 0, deaths: 0, kills: 0 },
    bossesDefeated: [],
    contract: null,
    skins: { owned: [], equipped: null },
    mercsRescued: [],
    mercDiscounts: [],
    bestiary: {},
    reputation: {},
    pocket: emptyGrid(POCKET_SIZE),
    activeExpedition: null,
    tutorialSeen: { lobby: false, dungeon: true },
    tutorialDone: false,
    kael: { missStreak: 0 },
    lastSubzone: null,
    settings: { volume: 0.6, music: true, musicVolume: MUSIC_DEFAULT, sfxVolume: 1 },
    createdAt: Date.now(),
  });
}

/** Lleva un perfil guardado con una versión antigua al formato actual sin que el jugador pierda nada. */
export function migrateProfile(p: Profile): Profile {
  const v = (p as { version?: number }).version;
  if (v === 1 && p.character) {
    // v1 → v2: niveles 1–10 pasan a la escala 1–100; se conserva la proporción de experiencia hacia el siguiente nivel
    const oldLevel = p.character.level;
    const oldNeed = Math.round(100 * Math.pow(oldLevel, 1.4));
    const frac = oldNeed > 0 ? Math.min(0.99, Math.max(0, p.character.xp / oldNeed)) : 0;
    const level = legacyLevelToNew(oldLevel);
    p.character = { ...p.character, level, xp: Math.floor(frac * xpForNextLevel(level)) };
    (p as { version: number }).version = 2;
  }
  return p;
}

/** Valida y repara un perfil cargado del almacenamiento (por si cambia el formato entre versiones). */
export function sanitizeProfile(raw: unknown): Profile | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = migrateProfile(raw as Profile);
  if (p.version !== 2 || !p.character || !Array.isArray(p.backpack) || !Array.isArray(p.stash)) return null;
  const known = (s: { itemId: string } | null) => {
    if (!s) return null;
    try { getItem(s.itemId); return s; } catch { return null; }
  };
  p.backpack = p.backpack.map(known) as Profile['backpack'];
  p.stash = p.stash.map(known) as Profile['stash'];
  p.shared = Array.isArray(p.shared) ? (p.shared.map(known) as Profile['stash']) : null;
  const eq = { ...emptyEquipment(), ...(p.equipment ?? {}) };
  for (const k of Object.keys(eq) as (keyof typeof eq)[]) eq[k] = known(eq[k]) as typeof eq[typeof k];
  p.equipment = eq;
  const oldQuests = migrateQuests(p.quests ?? []);
  // 20/12: se conservan también los encargos generados y los capítulos de historia (antes se perdían al cargar)
  p.quests = [...initialQuests().map((q) => oldQuests.find((x) => x.id === q.id) ?? q), ...oldQuests.filter((x) => !QUESTS.some((q) => q.id === x.id) && isKnownQuest(x.id))];
  p.tutorialSeen = p.tutorialSeen ?? { lobby: true, dungeon: true };
  // Subzonas, tutorial y Kael (4/11/2026): quien ya ha bajado alguna vez no repite el tutorial
  if (typeof p.tutorialDone !== 'boolean') p.tutorialDone = (p.stats?.expeditions ?? 0) > 0;
  const streak = Number((p.kael as { missStreak?: unknown } | undefined)?.missStreak);
  const met = Number((p.kael as { met?: unknown } | undefined)?.met);
  // Confianza de Kael (13/11): los personajes de antes empiezan en confianza alta (el antiguo rencor no cuenta)
  const trust = Number((p.kael as { trust?: unknown } | undefined)?.trust);
  p.kael = { missStreak: Number.isFinite(streak) && streak > 0 ? Math.floor(streak) : 0, met: Number.isFinite(met) && met > 0 ? Math.floor(met) : 0, trust: Number.isFinite(trust) && trust > 0 ? Math.min(KAEL_TRUST.hostile, Math.floor(trust)) : 0 };
  p.classSkills = sanitizeClassSkills(p);
  // Oficios (13/12): las partidas antiguas empiezan en el nivel de lo que ya hacían
  if (!p.crafts) Object.assign(p, migrateCrafts(p, (r) => recipeLockNoCraft(p, r) === null, deepestZone(p)));
  // 13/12 (oficios, fase 3B): las partidas de antes reciben un cuchillo de desollar en el almacén
  if (!p.gotKnife) { const i = p.stash.findIndex((x) => !x); if (i >= 0) { p.stash = [...p.stash]; p.stash[i] = { uid: makeUid(), itemId: 'skinning_knife', qty: 1 }; } p.gotKnife = true; }
  p.lastSubzone = isSubzoneId(p.lastSubzone) ? p.lastSubzone : null;
  p.settings = Object.assign({ volume: 0.6, music: true, musicVolume: MUSIC_DEFAULT, sfxVolume: 1 }, p.settings ?? {});
  // Partidas de antes de las zonas: si ya cobraste «El trono vacío», el Señor del Osario cuenta como derrotado
  if (!Array.isArray(p.bossesDefeated)) p.bossesDefeated = p.quests.some((q) => q.id === 'q_lord' && q.progress >= 1) ? ['ossuary_lord'] : [];
  if (!p.contract || typeof p.contract !== 'object' || !MERCENARIES[p.contract.mercId] || !(p.contract.left > 0)) p.contract = null;
  // El antiguo Vestuario (aspectos por pieza) desaparece: sus datos se descartan sin más (nadie los compró).
  delete (p as { cosmetics?: unknown }).cosmetics;
  delete (p as { wardrobe?: unknown }).wardrobe;
  // Atuendos: solo los que existen; el puesto tiene que ser uno de los tuyos.
  const sk = (p.skins ?? {}) as Partial<Profile['skins']>;
  const owned = Array.isArray(sk.owned) ? [...new Set(sk.owned.filter((id) => typeof id === 'string' && SKINS[id]))] : [];
  p.skins = { owned, equipped: sk.equipped && owned.includes(sk.equipped) ? sk.equipped : null };
  if (!Array.isArray(p.mercsRescued)) p.mercsRescued = [];
  p.mercsRescued = p.mercsRescued.filter((id) => MERCENARIES[id]);
  if (!Array.isArray(p.mercDiscounts)) p.mercDiscounts = [];
  if (!p.reputation || typeof p.reputation !== 'object') p.reputation = {};
  p.reputation = migrateReputation(p.reputation);
  if (!p.bestiary || typeof p.bestiary !== 'object') p.bestiary = {};
  if (!Array.isArray(p.pocket)) p.pocket = emptyGrid(POCKET_SIZE);
  p.pocket = p.pocket.map(known) as Profile['pocket'];
  // Mochila puesta: la que corresponde a su tamaño (partidas de antes: la de cuero)
  if (!p.bag || !BAG_SIZES[p.bag.itemId]) p.bag = { uid: makeUid(), itemId: Object.keys(BAG_SIZES).find((k) => BAG_SIZES[k] === p.backpack.length) ?? STARTING_BAG, qty: 1 };
  p.stats = Object.assign({ expeditions: 0, extractions: 0, deaths: 0, kills: 0 }, p.stats ?? {});
  // Combate nuevo (C1): el Guerrero usa Ímpetu y el Mago Maná. Las pociones de recurso guardadas pasan a la que te sirve.
  const fix = (g: Profile['backpack']) => g.map((x) => (x ? adaptDrops([x], p.character.classId)[0] : x));
  p.backpack = fix(p.backpack); p.stash = fix(p.stash); p.pocket = fix(p.pocket);
  if (p.shared) p.shared = fix(p.shared);
  // Objetos de varias casillas (saco de oro): marcas de casillas tapadas al día
  // Fase 6 (tamaños por objeto): lo que ya no cabe en la mochila, en el bolsillo o en «Compartido» pasa al almacén;
  // si el almacén no da para todo, se añaden páginas gratis. Nunca se pierde nada.
  // (Un almacén antiguo sin páginas aún no se toca: save.ts lo pasa a páginas y vuelve a llamar aquí.)
  if (p.stash.length % STASH_PAGE_SIZE !== 0) { /* se repara en la segunda pasada */ }
  else {
  // 24/12 (BUG-16): equipo «×2» de antes: cada pieza a su casilla; las que se separan van al almacén
  const extra: ItemStack[] = [];
  const apart = (g: Profile['backpack']) => { const r = splitUnstackable(g); extra.push(...r.extra); return r.grid; };
  p.pocket = apart(p.pocket);
  for (const k of Object.keys(p.equipment) as (keyof Profile['equipment'])[]) p.equipment[k] = apart([p.equipment[k]])[0];
  const bp = repairGridEx(apart(p.backpack), LAYOUTS.backpack);
  const st = repairGridEx(apart(p.stash), LAYOUTS.stash);
  const sh = p.shared ? repairGridEx(apart(p.shared), LAYOUTS.shared) : null;
  p.backpack = bp.grid; p.stash = st.grid;
  if (sh) p.shared = sh.grid;
  for (const s of [...bp.overflow, ...st.overflow, ...(sh?.overflow ?? []), ...extra]) {
    let r = addToGrid(p.stash, s, LAYOUTS.stash);
    while (r.leftover) { p.stash = [...p.stash, ...emptyGrid(STASH_PAGE_SIZE)]; r = addToGrid(p.stash, s, LAYOUTS.stash); }
    p.stash = r.grid;
  }
  }
  p.pocket = repairGrid(p.pocket);
  // Bloque 1, fase 10: heridas, necesidades y marcas de curación y de recluta, válidas al cargar
  // (partidas de antes del bloque 1 no las tienen y quedan como estaban: sano, lleno, sin caída).
  const REG = ['head', 'thorax', 'abdomen', 'armL', 'armR', 'legL', 'legR'] as const;
  const w = p.wounds as { pct?: Record<string, unknown>; fractures?: unknown } | null | undefined;
  if (w && typeof w === 'object') {
    const pct: NonNullable<Profile['wounds']>['pct'] = {};
    for (const r of REG) { const v = Number(w.pct?.[r]); if (w.pct?.[r] !== undefined && Number.isFinite(v) && v < 1) pct[r] = Math.max(0, v); }
    const fractures = Array.isArray(w.fractures) ? REG.filter((r) => (w.fractures as unknown[]).includes(r)) : [];
    p.wounds = Object.keys(pct).length || fractures.length ? { pct, fractures } : null;
  } else p.wounds = null;
  const n = p.needs as Record<string, unknown> | null | undefined;
  if (n && typeof n === 'object') {
    const f = (v: unknown) => { const x = Number(v); return Number.isFinite(x) ? Math.max(0, Math.min(100, x)) : 100; };
    // 24/12: quien ya estaba agotado en el Bastión también se levanta con el mínimo (la bajada en curso lleva su propia copia)
    p.needs = { sat: f(n.sat), hyd: f(n.hyd), rest: Math.max(NEED_CFG.baseRest, f(n.rest)) };
  } else p.needs = null;
  p.fallen = p.fallen === true;
  p.recruitClaimed = p.recruitClaimed === true;
  return sanitizeShop(p);
}

/** Si el jugador no tiene arma en ningún sitio, el intendente le presta una de recluta. */
export function needsRecruitKit(p: Profile): boolean {
  const all = [...p.backpack, ...p.stash, ...Object.values(p.equipment)];
  return !all.some((s) => s && getItem(s.itemId).category === 'weapon');
}

/** Bloque 1, fase 9: falta arma en la mano derecha o armadura en el torso. */
export function recruitGaps(p: Profile): boolean {
  return !p.equipment.mainHand || !p.equipment.armor;
}


/**
 * Equipo de recluta: rellena solo las ranuras vacías del kit de la clase (si ya tienes una pieza de recluta
 * en la mochila o el almacén, se usa esa en vez de crear otra) y completa vendas, pan y agua hasta lo del kit.
 */
export function grantRecruitKit(p: Profile): Profile {
  const kit = RECRUIT_KITS[p.character.classId];
  if (!kit) return p;
  let backpack = [...p.backpack];
  const stash = [...p.stash];
  const equipment = { ...p.equipment };
  const mainDef = equipment.mainHand ? getItem(equipment.mainHand.itemId) : null;
  for (const id of kit.gear) {
    const def = getItem(id);
    if (!def.slot || equipment[def.slot]) continue;
    if (def.slot === 'offHand' && mainDef?.hands === 2) continue;
    let stack: ItemStack | null = null;
    for (const g of [backpack, stash]) {
      const k = g.findIndex((x) => x && x.itemId === id);
      if (k >= 0) { stack = removeAt(g, k).stack; break; }
    }
    equipment[def.slot] = stack ?? { uid: makeUid(), itemId: id, qty: 1 };
  }
  for (const s of kit.supplies) {
    const have = backpack.filter((x) => x && x.itemId === s.itemId).reduce((a, x) => a + x!.qty, 0);
    if (have < s.qty) backpack = addToGrid(backpack, { uid: makeUid(), itemId: s.itemId, qty: s.qty - have }, LAYOUTS.backpack).grid;
  }
  return { ...p, backpack, stash, equipment };
}

/** Zona más honda a la que se ha bajado (oficios: nivel inicial de Minería en partidas antiguas). */
function deepestZone(p: Profile): 'mazmorra' | 'cripta' | 'infierno' | null {
  const ids = [...(p.visitedSubzones ?? []), ...(p.lastSubzone ? [p.lastSubzone] : [])];
  const zones = ids.map((id) => (SUBZONES as Record<string, { zone: string }>)[id]?.zone).filter(Boolean);
  for (const z of ['infierno', 'cripta', 'mazmorra'] as const) if (zones.includes(z)) return z;
  return null;
}
