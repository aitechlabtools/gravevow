import { vendorMet } from './intro';
import type { Grid, Profile, QuestProgress } from './types';
import { MAX_ACTIVE_QUESTS, OLD_QUEST_GAP, QUESTS, type QuestDef } from './data/quests';
import type { VendorId } from './data/vendors';
import { countItem } from './inventory';
import { BOARD_SIZE, QUEST_REFRESH_RUNS, QUEST_TEMPLATES, TIER_LEVEL, TIER_REWARD, type Tier } from './data/questTemplates';
import { rankOf } from '../config/reputation';
import type { CraftId } from '../config/crafts';
import { gatherXp } from './crafts';
import { targetLevel } from './questReach';
import { MAIN, STORY, STORY_FROM_OLD, STORY_QUESTS } from './data/storyChains';

export function initialQuests(): QuestProgress[] {
  return QUESTS.map((q) => ({ id: q.id, progress: 0, claimed: false, accepted: false }));
}

export interface ExpeditionOutcomeForQuests {
  extracted: boolean;
  kills: Record<string, number>;
  extractedValue: number;
  /** Zona de la expedición (para «extrae desde…»). */
  zone?: string;
  /** Cofres abiertos por tipo de tabla (para «abre N cofres de…»). */
  chestsOpened?: Record<string, number>;
  veinsMined?: number;
  /** 20/12: `plant:<id>`, `skin:<enemigo>`, `vein:<id>` y `…:*` con el total. */
  tally?: Record<string, number>;
}

// ── Encargos generados (20/12) ──
// Id: g:<plantilla>:<cantidad>:<zona>:<hueco>:<época>:<cambio>. Todo sale del id, así que no hace falta guardar el tablón.
const genCache = new Map<string, QuestDef>();
function genDef(id: string): QuestDef | null {
  const hit = genCache.get(id); if (hit) return hit;
  const [, key, n, t] = id.split(':');
  const tpl = QUEST_TEMPLATES.find((x) => x.key === key);
  const tier = Number(t) as Tier, count = Number(n);
  if (!tpl || !(tier in TIER_REWARD) || !count) return null;
  const opts = tpl.counts[tier];
  const k = opts.length > 1 ? 1 + 0.6 * (opts.indexOf(count) / (opts.length - 1)) : 1.3;
  const base = TIER_REWARD[tier];
  const def: QuestDef = {
    id, vendor: tpl.vendor, type: tpl.type, name: tpl.name,
    description: tpl.text.replace('{n}', String(count)).replace('{t}', tpl.label[tier]).replace(/\b1 veces\b/, '1 vez'),
    target: tpl.target[tier] || undefined, count,
    reward: { gold: Math.round(base.gold * k), xp: Math.round(base.xp * k / 10) * 10, rep: Math.round(base.rep * k / 5) * 5 },
    minLevel: TIER_LEVEL[tier], repeatable: true, generated: true,
  };
  genCache.set(id, def);
  return def;
}
export const isGenerated = (id: string) => id.startsWith('g:');
/** Pasos de historia: las misiones fijas no repetibles (provisional hasta las cadenas nuevas). Desde el 22/12 ocupan hueco como las demás. */
export const isStory = (id: string) => !isGenerated(id) && !questDef(id).repeatable;
export const isMain = (id: string) => id.startsWith('m_');
export const isKnownQuest = (id: string) => { try { questDef(id); return true; } catch { return false; } };

export function questDef(id: string): QuestDef {
  const q = isGenerated(id) ? genDef(id) : QUESTS.find((x) => x.id === id) ?? STORY_QUESTS.find((x) => x.id === id);
  if (!q) throw new Error(`Misión desconocida: ${id}`);
  return q;
}

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const tierOf = (level: number): Tier => (level >= 60 ? 2 : level >= 30 ? 1 : 0);
/** Huecos del tablón: 3, y uno más desde «Conocido». */
export const boardSize = (profile: Profile, vendor: VendorId) => BOARD_SIZE + (rankOf(profile.reputation[vendor] ?? 0) >= 1 ? 1 : 0);

/** Plantillas que un mercader puede ofrecer ahora (20/12: solo si el objetivo ya se puede cumplir a tu nivel). */
function templatesFor(profile: Profile, vendor: VendorId) {
  const tier = tierOf(profile.character.level);
  const all = QUEST_TEMPLATES.filter((t) => t.vendor === vendor);
  const reach = all.filter((t) => targetLevel({ type: t.type, target: t.target[tier] || undefined }) <= profile.character.level);
  return reach.length ? reach : all;
}
const epochOf = (profile: Profile) => Math.floor((profile.questRuns ?? 0) / QUEST_REFRESH_RUNS);
const keyOf = (id: string) => id.split(':')[1];

/** El encargo que le toca a un hueco del tablón, sin mirar los que ya llevas (cada hueco con una plantilla distinta mientras haya). */
function baseOffer(profile: Profile, vendor: VendorId, slot: number): string | null {
  const tier = tierOf(profile.character.level), tpls = templatesFor(profile, vendor), epoch = epochOf(profile);
  if (!tpls.length) return null;
  // 23/12: si el hueco se cambió en esta tanda (regenerar o cobrar), manda su cambio; los demás no se mueven
  const sw = profile.questSwaps?.[`${vendor}:${slot}`]?.split(':');
  if (sw && Number(sw[3]) === tier && Number(sw[5]) === epoch && tpls.some((t) => t.key === sw[1])) return sw.join(':');
  const used = new Set<number>();
  let id = '';
  for (let i = 0; i <= slot; i++) {
    const roll = profile.questRolls?.[`${vendor}:${i}`] ?? 0;
    const h = hash(`${profile.character.name}|${vendor}|${i}|${epoch}|${roll}`);
    let k = h % tpls.length;
    for (let n = 0; n < tpls.length && used.has(k); n++) k = (k + 1) % tpls.length;
    used.add(k);
    const tpl = tpls[k], opts = tpl.counts[tier];
    id = `g:${tpl.key}:${opts[(h >>> 8) % opts.length]}:${tier}:${i}:${epoch}:${roll}`;
  }
  return id;
}

/**
 * El encargo que hay ahora en un hueco. 25/12 (g429): si el mercader ya te tiene haciendo ese mismo encargo desde otro hueco o
 * de una tanda anterior, el hueco trae otro distinto; si no le queda ninguno, null (el hueco se queda vacío).
 */
export function offerId(profile: Profile, vendor: VendorId, slot: number): string | null {
  const own = baseOffer(profile, vendor, slot);
  const act = activeQuests(profile, vendor).filter((q) => isGenerated(q.id));
  if (!own || !act.length) return own;
  const size = Math.max(slot + 1, boardSize(profile, vendor));
  const base = Array.from({ length: size }, (_, i) => baseOffer(profile, vendor, i));
  // Los huecos con un encargo en marcha esperan a que lo cobres: no cambian
  const waits = (i: number) => act.some((q) => slotOf(q.id) === i);
  const mine = new Set(act.map((q) => keyOf(q.id)));
  const repeats = (i: number) => !waits(i) && !!base[i] && mine.has(keyOf(base[i]!));
  if (!repeats(slot)) return own;
  const taken = new Set([...mine, ...base.map((b) => (b ? keyOf(b) : ''))]);
  const tier = tierOf(profile.character.level), epoch = epochOf(profile);
  for (let i = 0; i <= slot; i++) {
    if (!repeats(i)) continue;
    const pool = templatesFor(profile, vendor).filter((t) => !taken.has(t.key));
    if (!pool.length) return null;
    const roll = base[i]!.split(':')[6];
    const h = hash(`${profile.character.name}|${vendor}|${i}|${epoch}|other${roll}`), t = pool[h % pool.length], n = t.counts[tier];
    taken.add(t.key);
    if (i === slot) return `g:${t.key}:${n[(h >>> 8) % n.length]}:${tier}:${i}:${epoch}:${roll}`;
  }
  return null;
}

/** Deja fijos los huecos que ahora enseñan otro encargo por no repetir: al cobrar o dejar uno, los demás no se mueven. */
function keepOffers(profile: Profile, vendor: VendorId): Profile {
  const swaps = { ...profile.questSwaps };
  for (let i = 0; i < boardSize(profile, vendor); i++) { const o = offerId(profile, vendor, i); if (o && o !== baseOffer(profile, vendor, i)) swaps[`${vendor}:${i}`] = o; }
  return { ...profile, questSwaps: swaps };
}

/** Las que pueden entrar en el hueco de `id`: ni la que sale ni las que ya se ven o llevas de ese mercader. */
function swapOptions(profile: Profile, id: string) {
  const v = questDef(id).vendor, busy = new Set([keyOf(id)]);
  for (let i = 0; i < boardSize(profile, v); i++) { const o = offerId(profile, v, i); if (o && i !== slotOf(id)) busy.add(keyOf(o)); }
  for (const q of activeQuests(profile, v)) if (isGenerated(q.id)) busy.add(keyOf(q.id));
  return templatesFor(profile, v).filter((t) => !busy.has(t.key));
}
/** ¿Hay otra misión por la que cambiarla? Si no, no se ofrece regenerar (nunca se paga por nada). */
export const canReroll = (profile: Profile, id: string) => isGenerated(id) && swapOptions(profile, id).length > 0;

/** Pone otra misión en el hueco de `id` sin tocar los demás. */
function swapSlot(profile: Profile, id: string): Profile {
  const v = questDef(id).vendor, tier = tierOf(profile.character.level), epoch = epochOf(profile), slot = slotOf(id);
  const opts = swapOptions(profile, id), pool = opts.length ? opts : templatesFor(profile, v);
  const roll = Number(id.split(':')[6]) + 1;
  const h = hash(`${profile.character.name}|${v}|${slot}|${epoch}|swap${roll}`), t = pool[h % pool.length], n = t.counts[tier];
  return { ...profile, questSwaps: { ...profile.questSwaps, [`${v}:${slot}`]: `g:${t.key}:${n[(h >>> 8) % n.length]}:${tier}:${slot}:${epoch}:${roll}` } };
}
const slotOf = (id: string) => Number(id.split(':')[4]);

/** Progreso actual. Las entregas se miden con lo que tienes en la mochila y el almacén. */
export function questProgress(p: QuestProgress, inv?: { backpack: Grid; stash: Grid; refuge?: Profile['refuge'] }): number {
  const q = questDef(p.id);
  // 21/12: reconstruir una estación se mide con el Bastión (cuenta aunque la reconstruyeras antes de aceptarla)
  if (q.type === 'build') return inv?.refuge && ((inv.refuge as unknown as Record<string, number>)[q.target!] ?? 0) >= 1 ? 1 : 0;
  if (q.type === 'deliver' || q.type === 'recover') return inv ? Math.min(q.count, countItem(inv.backpack, q.target!) + countItem(inv.stash, q.target!)) : 0;
  return p.progress;
}

export function isComplete(p: QuestProgress, inv?: { backpack: Grid; stash: Grid; refuge?: Profile['refuge'] }): boolean {
  return questProgress(p, inv) >= questDef(p.id).count;
}

/** Actualiza el progreso al terminar una expedición. Las muertes también cuentan para las misiones de caza y de cofres. */
export function updateQuests(list: QuestProgress[], o: ExpeditionOutcomeForQuests): QuestProgress[] {
  return list.map((p) => {
    // Solo avanzan las que has aceptado
    if (p.claimed || !p.accepted) return p;
    const q = questDef(p.id);
    let progress = p.progress;
    if (q.type === 'kill' || q.type === 'kill_boss') progress += o.kills[q.target!] ?? 0;
    if (q.type === 'craft') return p; // se cuenta al fabricar (craftQuests)
    if (q.type === 'extract' && o.extracted) progress += 1;
    if (q.type === 'extract_value' && o.extracted) progress = Math.max(progress, o.extractedValue);
    if (q.type === 'extract_zone' && o.extracted && (o.zone ?? 'mazmorra') === q.target) progress += 1;
    if (q.type === 'open_chest') progress += o.chestsOpened?.[q.target!] ?? 0;
    if (q.type === 'mine') progress += q.target ? o.tally?.[`vein:${q.target}`] ?? 0 : o.veinsMined ?? 0;
    if (q.type === 'gather') progress += o.tally?.[`plant:${q.target ?? '*'}`] ?? 0;
    if (q.type === 'explore' || q.type === 'challenge') progress += o.extracted ? o.tally?.[`${q.type === 'explore' ? 'sub' : 'run'}:${q.target}`] ?? 0 : 0;
    if (q.type === 'skin') progress += o.tally?.[`skin:${q.target ?? '*'}`] ?? 0;
    return { ...p, progress: Math.min(progress, q.count) };
  });
}

// ── Tablón y misiones aceptadas ──
// Cada mercader enseña en su tablón todas las misiones de tu nivel que no has cobrado ni aceptado (primero las de tu zona).
// Aceptas hasta MAX_ACTIVE_QUESTS; solo avanzan las aceptadas. Dejar una la devuelve al tablón y pierde lo hecho.

/** Nivel de la zona de una misión (1 Mazmorra, 30 Cripta, 60 Infierno). */
export function questTier(id: string): number {
  return questDef(id).minLevel ?? 1;
}

/** De una zona muy por debajo de tu nivel: va a «Encargos antiguos». */
export function isOldQuest(id: string, level: number): boolean {
  return level - questTier(id) > OLD_QUEST_GAP;
}

const entry = (profile: Profile, id: string): QuestProgress => profile.quests.find((x) => x.id === id) ?? { id, progress: 0, claimed: false };

/** Hecho: cobrado, o cobrada la misión de antes que pasó a ser este capítulo. */
export function isDone(profile: Profile, id: string): boolean {
  if (entry(profile, id).claimed) return true;
  return Object.entries(STORY_FROM_OLD).some(([old, to]) => to === id && entry(profile, old).claimed);
}

/** Misiones aceptadas sin cobrar (todas, de un mercader o las de Ulric). Las de Ulric no salen con ningún mercader. */
export function activeQuests(profile: Profile, vendor?: VendorId | 'ulric'): QuestProgress[] {
  const seen = new Set<string>();
  return profile.quests.filter((p) => {
    if (!p.accepted || p.claimed || seen.has(p.id) || !isKnownQuest(p.id)) return false;
    seen.add(p.id);
    if (!vendor) return true;
    const d = questDef(p.id);
    return vendor === 'ulric' ? d.giver === 'ulric' : !d.giver && d.vendor === vendor;
  });
}

/** El capítulo de la historia de un mercader que toca (el primero sin hacer), si ya tienes nivel y no lo llevas aceptado. */
export function storyStep(profile: Profile, vendor: VendorId): QuestProgress | null {
  if (!vendorMet(profile, vendor)) return null; // 21/12: aún no te lo han presentado
  const d = STORY[vendor].find((x) => !isDone(profile, x.id));
  if (!d) return null;
  const p = entry(profile, d.id);
  // Si llevas aceptada la misión de antes que pasó a ser este capítulo, no se ofrece dos veces
  if (Object.entries(STORY_FROM_OLD).some(([old, to]) => to === d.id && entry(profile, old).accepted)) return null;
  return !p.accepted && (d.minLevel ?? 1) <= profile.character.level ? p : null;
}

/** Capítulo actual de la historia principal (aunque aún no tengas nivel), o null si ya la has terminado. */
export function mainChapter(profile: Profile) {
  const d = MAIN.find((x) => !isDone(profile, x.id));
  return d ? { def: d, progress: entry(profile, d.id), open: (d.minLevel ?? 1) <= profile.character.level } : null;
}
/** Ulric aparece en Misiones al terminar el capítulo 10. */
export const ulricMet = (profile: Profile) => isDone(profile, 'm_10');

/** Tablón de un mercader: su paso de historia y los encargos generados (sin los que ya llevas). */
export function boardQuests(profile: Profile, vendor: VendorId): QuestProgress[] {
  const out: QuestProgress[] = [];
  if (!vendorMet(profile, vendor)) return out;
  const st = storyStep(profile, vendor); if (st) out.push(st);
  for (let i = 0; i < boardSize(profile, vendor); i++) {
    const id = offerId(profile, vendor, i);
    if (!id) continue;
    const e = profile.quests.find((x) => x.id === id);
    // Mientras llevas uno de este hueco, el hueco espera a que lo cobres
    if (e || activeQuests(profile, vendor).some((x) => isGenerated(x.id) && slotOf(x.id) === i)) continue;
    out.push({ id, progress: 0, claimed: false, accepted: false });
  }
  return out;
}

/** Cambiar un encargo del tablón por otro (cuesta rerollCost según la zona; el pago lo hace la tienda). */
export function rerollOffer(profile: Profile, id: string): Profile {
  return canReroll(profile, id) ? swapSlot(profile, id) : profile;
}
/** La misión que hay ahora en el mismo hueco que `id` (tras regenerarla). */
export const offerInSlotOf = (profile: Profile, id: string) => offerId(profile, questDef(id).vendor, slotOf(id));

/** Objetos de misión que aún te faltan (encargos de recuperar aceptados cuyo objeto no llevas ni guardas). */
export function missingQuestItems(profile: Profile, carried: Grid[], subzone?: string): string[] {
  return activeQuests(profile).map((p) => questDef(p.id)).filter((q) => q.type === 'recover' && (!q.where || q.where === subzone) && ![...carried, profile.stash].some((g) => countItem(g, q.target!) > 0)).map((q) => q.target!);
}

/** Fabricar cuenta para los encargos de esa estación. */
export function craftQuests(profile: Profile, station: string, units: number, fine = 0): Profile {
  if (!profile.quests.some((p) => p.accepted && !p.claimed && questDef(p.id).type === 'craft')) return profile;
  return { ...profile, quests: profile.quests.map((p) => {
    if (!p.accepted || p.claimed) return p;
    const q = questDef(p.id);
    // «<estación>+fine»: solo cuentan las piezas con acabado fino
    const add = q.type !== 'craft' ? 0 : q.target === station ? units : q.target === `${station}+fine` ? fine : 0;
    return add ? { ...p, progress: Math.min(q.count, p.progress + add) } : p;
  }) };
}

/** Por qué no puedes aceptar más (o null). */
export function acceptBlock(profile: Profile): string | null {
  return activeQuests(profile).length >= MAX_ACTIVE_QUESTS ? `Ya llevas ${MAX_ACTIVE_QUESTS} misiones. Cobra o deja alguna para aceptar otra.` : null;
}

const patch = (profile: Profile, id: string, f: (q: QuestProgress) => QuestProgress): Profile => {
  const has = profile.quests.some((x) => x.id === id);
  const list = has ? profile.quests : [...profile.quests, { id, progress: 0, claimed: false }];
  return { ...profile, quests: list.map((x) => (x.id === id ? f(x) : x)) };
};

export function acceptQuest(profile: Profile, id: string): { ok: true; profile: Profile } | { ok: false; error: string } {
  const q = entry(profile, id);
  const def = questDef(id);
  if (q.claimed || q.accepted || isDone(profile, id)) return { ok: false, error: 'Esa misión no está en el tablón.' };
  if ((def.minLevel ?? 1) > profile.character.level) return { ok: false, error: `Necesitas nivel ${def.minLevel}.` };
  const block = acceptBlock(profile); // 22/12: la historia también ocupa hueco
  if (block) return { ok: false, error: block };
  return { ok: true, profile: patch(profile, id, (x) => ({ ...x, accepted: true, progress: 0 })) };
}

/** Dejar una misión: vuelve al tablón y pierde lo que llevabas. */
export function abandonQuest(profile: Profile, id: string): Profile {
  if (isGenerated(id)) { const kept = keepOffers(profile, questDef(id).vendor); return { ...kept, quests: kept.quests.filter((x) => x.id !== id) }; }
  return patch(profile, id, (x) => ({ ...x, accepted: false, pinned: false, progress: 0 }));
}

export function togglePin(profile: Profile, id: string): Profile {
  return patch(profile, id, (x) => ({ ...x, pinned: x.accepted ? !x.pinned : false }));
}

/** Tras cobrarla: las repetibles vuelven al tablón desde cero; las demás quedan cobradas. */
export function afterClaim(profile: Profile, id: string): Profile {
  if (isGenerated(id)) {
    // Sale de la lista y su hueco del tablón trae uno nuevo
    const kept = keepOffers(profile, questDef(id).vendor);
    return swapSlot({ ...kept, quests: kept.quests.filter((x) => x.id !== id) }, id);
  }
  const rep = !!questDef(id).repeatable;
  return patch(profile, id, (x) => (rep ? { ...x, progress: 0, accepted: false, pinned: false } : { ...x, claimed: true, accepted: false, pinned: false }));
}

/** Misiones listas para cobrar (aceptadas y completas), todas o de un mercader. */
export function readyQuestCount(profile: Profile, vendor?: VendorId): number {
  return activeQuests(profile, vendor).filter((q) => isComplete(q, profile)).length;
}

/** Fijadas, para el recordatorio en Jugar y en la mazmorra. */
export function pinnedQuests(profile: Profile): QuestProgress[] {
  return activeQuests(profile).filter((q) => q.pinned);
}

/**
 * Partidas de antes del tablón: las misiones con progreso pasan a aceptadas (aunque sean más de 5) y conservan lo hecho.
 * Solo se hace una vez (si ninguna tiene aún el campo `accepted`).
 */
export function migrateQuests(list: QuestProgress[]): QuestProgress[] {
  if (list.some((q) => q.accepted !== undefined)) return list;
  return list.map((q) => ({ ...q, accepted: !q.claimed && q.progress > 0 }));
}

// ── 20/12: experiencia de oficio como recompensa (2× lo pedido) ──
const STATION_CRAFT: Record<string, CraftId> = { forge: 'weapons', bench: 'weapons', armory: 'armor', kitchen: 'cook', alchemy: 'enchant', infirmary: 'herb', tannery: 'tanning' };
/** Oficio y experiencia que da un encargo de recoger, desollar, picar o fabricar (o null). */
export function questCraftXp(q: QuestDef): { craft: CraftId; xp: number } | null {
  const craft: CraftId | undefined = q.type === 'gather' ? 'gather' : q.type === 'skin' ? 'skin' : q.type === 'mine' ? 'mining'
    : q.type === 'craft' ? STATION_CRAFT[(q.target ?? '').replace('+fine', '')] : undefined;
  if (!craft) return null;
  const lvl = Math.max(1, Math.round((q.minLevel ?? 1) / 2));
  return { craft, xp: 2 * q.count * gatherXp(lvl) };
}

/** 20/12: encargos generados del tablón de un mercader que aún no has visto. */
export function unseenOffers(profile: Profile, vendor: VendorId): string[] {
  const seen = new Set(profile.questSeen ?? []);
  return boardQuests(profile, vendor).filter((p) => isGenerated(p.id) && !seen.has(p.id)).map((p) => p.id);
}
