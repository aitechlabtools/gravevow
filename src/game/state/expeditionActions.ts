import { getEnemy } from '../../core/data/enemies';
// Acciones de la expedición: entrar, tutorial, reloj, trampas, vetas, cofres, botín y errantes.
import { VEINS } from '../../core/mining';
import { addCraftXp, craftOf, gatherXp } from '../../core/crafts';
import { missingQuestItems } from '../../core/quests';
import { bestKnife, hasBrokenKnife, SKINNABLE, skinYield } from '../../core/skinning';
import { bestSickle, hasBrokenSickle, PLANTS, plantYield, type PlantId } from '../../core/gathering';
import { CRAFT_CFG } from '../../config/crafts';
import { craftGainToasts } from './craftToasts';
import { expStats } from '../../core/foodBuffs';
import { dropRun, gameNow, holdRun, pauseRun } from './run';
import type { Grid, ItemStack, Profile } from '../../core/types';
import { RARITY_ORDER, rollStacks } from '../../core/data/rarity';
import { createProfile, grantRecruitKit, recruitGaps } from '../../core/profile';
import { tutorialPending, startExpedition, endExpedition, timeLeft, visitedSubzones, type EndReason } from '../../core/expedition';
import { robItems, addManyToGrid, addToGrid, countItem, lootGrid, fitLoot, addToLoot, removeItem, cloneGrid, removeAt, isCover, splitStack, LAYOUTS } from '../../core/inventory';
import { coins as coinsStack, gridGold, isCoins } from '../../core/gold';
import { earnGoldSafe, stackGoldValue } from '../../core/wallet';
import { chestType } from '../../core/data/chests';
import { defaultSubzone, subzoneLock, ZONES, type SubzoneId, type ZoneId } from '../../core/data/zones';
import { SUBZONE_ORDER, getSubzone, isSubzoneId, subzonesOf } from '../../core/data/subzones';
import { getItem } from '../../core/data/items';
import { rollLoot, adaptDrops, CHEST_TABLES, subzoneChestTable } from '../../core/loot';
import { chestCraftDrops, subzoneTier } from '../../core/craftDrops';
import { makeRng, makeUid, randomSeed } from '../../core/rng';
import { noRival, initialRival, talk, greetLine, proposeAlliance, rejectRival, leaveAlliance, shareLoot, evaluateBetrayal, playerBetrays, playerAttacksNeutral, rollEncounter, goldShare, sharePct, demandLine, refusedLine, refuseShare, kaelTrustAfter, witnessBetrayal, partWays } from '../../core/social';
import type { RiskLevel } from '../../config/wanderers';
import type { Profile as P } from '../../core/types';
import { lootValue, planPayment } from '../../core/share';
import { getWanderer } from '../../core/data/wanderers';
import { TUTORIAL_BETRAYAL_DELAY_MS, TUTORIAL_MAP, TUTORIAL_REWARD, TUTORIAL_START_SAT, TUTORIAL_STEPS, TUTORIAL_SUPPLIES, TUTORIAL_WEAPON, TUTORIAL_WEAPON_TILE, TUTORIAL_WOUND, tutorialRoomCenter, tutorialRoomOf } from '../../core/data/tutorial';
import { ROB_ITEMS, SHARE_FAIR_RATIO, SHARE_SINGLE_MIN_RARITY, GRIZK_REP, KAEL_TRUST_LEVEL, kaelTrust } from '../../config/wanderers';
const rarityRank = (r: string) => RARITY_ORDER.indexOf(r as (typeof RARITY_ORDER)[number]);
import { bus } from './bus';
import { bestPick, mineYield, wearPick, type VeinId } from '../../core/mining';
import { captiveCandidate, freeExplorers, markRescued, mercBaseStats, mercForExpedition, rescuedMerc, settleMerc } from '../../core/mercenaries';
import { getMerc } from '../../core/data/mercenaries';
import { CAPTIVE_CHANCE, FREE_EXPLORER_CHANCE } from '../../config/contracts';
import { generateDungeon } from '../../core/dungeonGen';
import { sfx } from '../audio';
import { getPact, pactPrice } from '../../core/data/altars';
import { CLASSES } from '../../core/data/classes';
import { effectiveMaxMp, needsOf } from '../../core/needs';
import { leaveDungeon } from '../../core/tutorials';
import { ss, dev, invError, markTutorialDoneOnDevice, saveNow, set, state, subzoneDepth, toast } from './internals';
import type { Bag, DungeonHud, LootSession, Modal } from './internals';
import { actions } from './store';
import { advanceClock, newClock } from '../../core/clock';
import { addBleed, regionCap } from '../../core/anatomy';
import { withBody } from './medicalActions';
import { receptionBlock } from '../../core/refuge';

import { buyInsurance, consumeInsurance } from '../../core/insurance';
import type { EquipSlot } from '../../core/types';
/** 20/12: recuento para misiones (por tipo y en total). */
const bumpTally = (t: Record<string, number> | undefined, kind: string, id: string) => ({ ...t, [`${kind}:${id}`]: (t?.[`${kind}:${id}`] ?? 0) + 1, [`${kind}:*`]: (t?.[`${kind}:*`] ?? 0) + 1 });

export const expeditionActions = {

  // ── Expedición ──
  /** Bajar a una subzona concreta, o a una zona (entonces, a la subzona más honda abierta para tu nivel). */
  /** `insure`: ranuras que se aseguran en esta bajada (ventana de «Descender»); sin valor, ninguna. */
  async enterDungeon(target: ZoneId | SubzoneId = 'mazmorra', insure?: EquipSlot[]) {
    if (dev.kaelTrustOnEnter !== null && state.profile) { dev.kaelTrust(dev.kaelTrustOnEnter); dev.kaelTrustOnEnter = null; }
    let p = state.profile;
    if (!p) return;
    // La primera bajada es siempre a las Afueras del Bastión: la primera subzona, la misma que enseña la pantalla Jugar
    const first = p.stats.expeditions === 0;
    const sub = first ? getSubzone(SUBZONE_ORDER[0]) : isSubzoneId(target) ? getSubzone(target) : defaultSubzone(target in ZONES ? (target as ZoneId) : 'mazmorra', p.character.level, p.bossesDefeated);
    const zoneId = sub.zone;
    const lock = first ? null : subzoneLock(sub, p.character.level, p.bossesDefeated);
    if (lock) return invError(lock);
    const full = receptionBlock(p);
    if (full) return invError(full);
    const seed = randomSeed();
    const captive = dev.forceCaptive ?? (makeRng(seed ^ 0x51ed).chance(CAPTIVE_CHANCE) ? captiveCandidate(p, zoneId) : null);
    // Primera expedición de una partida nueva: el tutorial guiado (salvo si se saltó)
    if (tutorialPending(p) && !dev.skipTutorial) return actions.startTutorial(null);
    // Mercenario errante: Kael (solo en la Mazmorra, 1 de cada 3 con garantía) u otro de la zona
    const enc = first ? { who: 'kael', risk: 'kael' as const, hostile: false, kaelStreak: p.kael.missStreak } : rollEncounter(makeRng(seed ^ 0x7a31), sub, p.kael.missStreak);
    if (dev.forceKael && sub.zone === 'mazmorra') Object.assign(enc, { who: 'kael', risk: 'kael', hostile: false, kaelStreak: 0 });
    // 09/12: un mercenario que ya liberaste puede aparecer explorando por su cuenta, como los errantes (se fía de ti)
    if (!first && !enc.who) {
      const free = freeExplorers(p, zoneId);
      const er = makeRng(seed ^ 0x3e1a);
      if (free.length && er.chance(FREE_EXPLORER_CHANCE)) Object.assign(enc, { who: `merc:${free[er.int(0, free.length - 1)]}`, risk: 'kael', hostile: false });
    }
    if (dev.forceWanderer) Object.assign(enc, { who: dev.forceWanderer, hostile: !!dev.forceHostile });
    const dungeon = generateDungeon(seed, { zone: zoneId, subzone: sub.id, captive, wanderer: !!enc.who });
    // Seguro por bajada: se cobra al bajar y cubre solo esta incursión
    let insured: string[] = [];
    // 04/12: se paga al momento en Valerius (o en «Asegurar y bajar»); aquí solo se gasta lo pagado que llevas puesto
    if (!first) {
      if (insure?.length) { const paid = buyInsurance(p, insure); if (!paid.ok) return invError(paid.error); p = paid.profile; }
      const used = consumeInsurance(p); p = used.profile; insured = used.uids;
    }
    const started = startExpedition(p, Date.now());
    const kael = { ...p.kael, missStreak: first || sub.zone !== 'mazmorra' ? p.kael.missStreak : enc.kaelStreak };
    const seen = visitedSubzones(p);
    const firstVisit = !seen.includes(sub.id);
    const profile = { ...started.profile, lastSubzone: sub.id, kael, visitedSubzones: seen.includes(sub.id) ? seen : [...seen, sub.id] };
    const expedition = { ...started.expedition, zone: dungeon.zone ?? 'mazmorra', subzone: dungeon.subzone ?? sub.id, chestsOpened: {}, veinsMined: 0, firstVisit, ...(insured.length ? { insured } : {}) };
    set({
      profile, expedition, dungeon, screen: 'dungeon', summary: null, combat: null, modal: null,
      rival: enc.who ? kaelAware(enc.who, enc.risk, enc.hostile, p) : noRival(), rivalLine: null, merc: dev.forceContract ? { ...rescuedMerc(dev.forceContract), rescued: false, hp: mercBaseStats(getMerc(dev.forceContract)).maxHp } : mercForExpedition(p), chests: {}, mined: {}, bags: {},
      hud: { room: '', prompt: null, channel: 0, playerTile: [0, 0] }, clock: newClock(),
    });
    await saveNow();
  },

  /** Empieza el tutorial. `replay`: el perfil a devolver al acabar (se repite desde Ajustes sin tocar tu inventario). */
  async startTutorial(replay: Profile | null) {
    const p0 = state.profile;
    if (!p0) return;
    // Al repetirlo, bajas con el equipo inicial de tu clase; tu inventario de verdad se guarda aparte
    const p = replay ? { ...createProfile(p0.character.name, p0.character.classId, p0.character.appearance), character: p0.character } : p0;
    const started = startExpedition(p, Date.now());
    // Pan (paso 5) y venda (paso 2) en la mochila; la Saciedad, baja, para verla subir al comer
    let backpack = started.expedition.backpack;
    for (const it of TUTORIAL_SUPPLIES) backpack = addToGrid(backpack, { uid: makeUid(), itemId: it.itemId, qty: it.qty }, LAYOUTS.backpack).grid;
    const expedition = { ...started.expedition, backpack, needs: { ...needsOf(started.expedition.needs), sat: TUTORIAL_START_SAT }, durationMs: 24 * 3600_000, zone: 'mazmorra', subzone: 'afueras', chestsOpened: {}, veinsMined: 0 };
    const rival = { ...initialRival('osric', 'low'), traitor: true };
    // El arma de la hoguera (paso 4), en el suelo como un saco
    const [wx, wy] = TUTORIAL_WEAPON_TILE;
    const weapon: Bag = { id: 'tut_weapon', x: wx, y: wy, grid: lootGrid([{ uid: makeUid(), itemId: TUTORIAL_WEAPON[p.character.classId], qty: 1 }], 6), label: 'Junto a la hoguera' };
    set({
      profile: replay ? { ...p0 } : started.profile, expedition, dungeon: TUTORIAL_MAP, screen: 'dungeon', summary: null, combat: null, modal: null,
      rival, rivalLine: null, merc: null, chests: {}, mined: {}, bags: { [weapon.id]: weapon }, tutorial: { step: 0, replay },
      hud: { room: '', prompt: null, channel: 0, playerTile: [0, 0] }, clock: newClock(),
    });
    bus.emit('bags-changed');
    if (!replay) await saveNow();
  },

  /** En el tutorial no se pierde: si caes, vuelves al último punto seguro; al extraer, recompensas y fin. */
  async finishTutorial(reason: EndReason) {
    const s = state;
    const t = s.tutorial;
    if (!t || !s.profile || !s.expedition) return;
    if (reason !== 'extracted') {
      const max = expStats(s.profile.character.classId, s.profile.character.level, s.expedition);
      const [x, y] = tutorialRoomCenter(TUTORIAL_STEPS[t.step]?.checkpoint ?? 0);
      set({ combat: null, modal: null, expedition: { ...s.expedition, hp: max.maxHp, mp: max.maxMp } });
      bus.emit('tutorial-revive', { x, y });
      toast('Caes… y despiertas en el último punto seguro. En el tutorial no pierdes nada.', 'info');
      return;
    }
    if (t.replay) {
      // Repetido desde Ajustes: tu personaje vuelve exactamente como estaba
      const { summary } = endExpedition(s.profile, s.expedition, 'extracted', Date.now());
      set({ ...miniOut(), profile: t.replay, tutorial: null, expedition: null, screen: 'summary', combat: null, modal: null, merc: null,
        summary: { ...summary, tutorialNote: 'Tutorial repetido. Tu personaje y tu inventario no han cambiado.' } });
      return;
    }
    let { profile, summary } = endExpedition(s.profile, s.expedition, 'extracted', Date.now());
    // Recompensa: oro y objetos para empezar (config en data/tutorial.ts)
    // 24/12: a la mochila, con su cuadrícula (iba con la del almacén); si algo no cabe, al almacén
    let { backpack, stash } = profile;
    for (const it of TUTORIAL_REWARD.items) {
      const r = addToGrid(backpack, { uid: makeUid(), itemId: it.itemId, qty: it.qty }, LAYOUTS.backpack);
      backpack = r.grid;
      if (r.leftover) stash = addToGrid(stash, r.leftover, LAYOUTS.stash).grid;
    }
    profile = { ...earnGoldSafe({ ...profile, backpack, stash }, TUTORIAL_REWARD.gold), wounds: null, tutorialDone: true, tutorialSeen: { lobby: false, dungeon: true } };
    summary = { ...summary, tutorialNote: `Has sobrevivido a tu primera bajada. El intendente te espera en el Bastión: te ha dejado 3 pociones y unos guantes de cuero en la mochila, y ${TUTORIAL_REWARD.gold} monedas de oro en el almacén.` };
    markTutorialDoneOnDevice();
    set({ ...miniOut(), profile, summary, tutorial: null, expedition: null, screen: 'summary', combat: null, modal: null, merc: null });
    await saveNow();
  },

  /** «Saltar el tutorial» (con confirmación en la interfaz): vuelves al Bastión sin bajar. Repetido: tu personaje queda como estaba. */
  async skipTutorialRun() {
    const s = state;
    const t = s.tutorial;
    if (!t || !s.profile) return;
    const profile = t.replay ?? { ...s.profile, tutorialDone: true, tutorialSeen: { lobby: false, dungeon: true } };
    if (!t.replay) markTutorialDoneOnDevice();
    set({ ...miniOut(), profile, tutorial: null, expedition: null, dungeon: null, screen: 'lobby', summary: null, combat: null, modal: null, merc: null, bags: {}, chests: {} });
    if (!t.replay) await saveNow();
  },

  /** Repetir el tutorial desde Ajustes (sin recompensas y sin tocar tu inventario). */
  replayTutorial() {
    const p = state.profile;
    if (!p) return;
    void actions.startTutorial(JSON.parse(JSON.stringify(p)));
  },

  /** Comprueba si el paso del tutorial está cumplido y pasa al siguiente (se llama con el reloj de la mazmorra). */
  tutorialCheck() {
    const s = state;
    const t = s.tutorial;
    if (!t || !s.expedition || !s.profile || s.screen !== 'dungeon') return;
    const step = TUTORIAL_STEPS[t.step];
    if (!step) return;
    const e = s.expedition;
    const room = tutorialRoomOf(s.hud.playerTile[0]);
    const weapon = TUTORIAL_WEAPON[s.profile.character.classId];
    let done = false;
    switch (step.id) {
      case 'move': done = room >= 1; break;
      case 'attack': done = !!t.attacked || !!t.special; break;
      case 'special': done = !!t.special; break;
      case 'wound': {
        // Tras el combate, la mordedura de la rata: la pierna sangra (sin fractura) y se cura con la venda
        if (!t.wounded) {
          if (s.combat || s.modal) return;
          const { region, pct } = TUTORIAL_WOUND;
          const b = addBleed(e.body, region, 1);
          // Siempre a la mitad (sube si el combate la dejó más baja): se cura con la venda, nunca queda inutilizada
          const hp = Math.max(1, Math.round(regionCap(b, region) * pct));
          set({ expedition: withBody(e, { ...b, parts: { ...b.parts, [region]: { ...b.parts[region], hp } } }), tutorial: { ...t, wounded: true } });
          toast('La rata te ha mordido la pierna antes de caer: sangra.', 'danger');
          sfx('hit');
          return;
        }
        done = !e.body.parts[TUTORIAL_WOUND.region].bleed && !s.modal;
        break;
      }
      case 'box': done = !!s.chests.t_box && !s.modal && (countItem(e.backpack, 'iron_key') > 0 || !!s.chests.t_rich); break;
      case 'rich': done = !!s.chests.t_rich && !s.modal; break;
      case 'weapon': done = (countItem(e.backpack, weapon) > 0 || e.equipment.mainHand?.itemId === weapon) && !s.modal; break;
      case 'equip': done = e.equipment.mainHand?.itemId === weapon && !s.modal; break;
      case 'eat': {
        const bread = countItem(e.backpack, 'stale_bread');
        if (t.breadAt === undefined) { set({ tutorial: { ...t, breadAt: bread } }); return; }
        done = bread < t.breadAt || bread === 0;
        break;
      }
      case 'ally': done = s.rival.disposition === 'allied' && !s.modal; break;
      case 'together': done = (e.kills.bandit ?? 0) >= 2 && !s.combat; break;
      case 'betrayal': {
        // Guion sin temporizador: al entrar en la brecha (sin menú ni combate) Osric avisa; pasado un momento de juego,
        // traiciona. Si algo lo interrumpe (un menú, un combate), espera y lo vuelve a intentar.
        const calm = !s.combat && !s.modal && s.rival.disposition === 'allied';
        if (t.betrayalWarnAt === undefined) {
          if (calm && room >= 6) {
            set({ tutorial: { ...t, betrayalWarnAt: s.clock.ms }, rival: { ...s.rival, warned: true } });
            toast(getWanderer('osric').lines.warn, 'danger');
            bus.emit('rival-warn');
          }
          return;
        }
        if (calm && s.clock.ms - t.betrayalWarnAt >= TUTORIAL_BETRAYAL_DELAY_MS) {
          set({ rival: { ...s.rival, disposition: 'hostile', betrayed: true, betrayedBy: 'rival' } });
          sfx('betray');
          toast(`${getWanderer('osric').lines.betray} ¡Osric te traiciona!`, 'danger');
          bus.emit('rival-changed');
          actions.startCombat('betrayal-by-rival', null);
          return;
        }
        done = s.rival.disposition === 'dead' && !s.combat;
        break;
      }
      default: break;
    }
    if (done && t.step < TUTORIAL_STEPS.length - 1) { set({ tutorial: { ...state.tutorial!, step: t.step + 1 } }); sfx('click'); }
  },

  tick() {
    const s = state;
    if (s.suspended) holdRun(); // también si la bajada se retoma con el aviso ya puesto
    const now = gameNow();
    if (s.tutorial) actions.tutorialCheck();
    if (s.screen === 'dungeon' && s.expedition && !s.tutorial && timeLeft(s.expedition, now) <= 0 && !s.summary) {
      void actions.finishExpedition('timeout');
      return;
    }
    // Reloj de juego: en pausa con un menú abierto, el juego suspendido, el resumen o la pestaña oculta
    const hidden = typeof document !== 'undefined' && document.hidden;
    const paused = s.screen !== 'dungeon' || !s.expedition || !!s.modal || !!s.buffConfirm || s.suspended || !!s.summary || hidden;
    const { clock } = advanceClock(s.clock, now, paused);
    set(clock === s.clock ? { now } : { now, clock });
    // Sangrado y cirugía: un pulso médico cada 6 s de exploración activa (en combate cuenta cada ronda)
    if (!s.tutorial) actions.medicalPulse(clock.pulses);
  },

  setHud(patch: Partial<DungeonHud>) {
    const h = state.hud;
    const changed = (Object.keys(patch) as (keyof DungeonHud)[]).some((k) => JSON.stringify(patch[k]) !== JSON.stringify(h[k]));
    if (changed) set({ hud: { ...h, ...patch } });
  },

  async finishExpedition(reason: EndReason) {
    const s = state;
    if (!s.profile || !s.expedition) return;
    if (s.tutorial) return actions.finishTutorial(reason);
    const charId = ss.activeId;
    // Su parte del oro ya se la has pagado (o no) en el portal: ver requestExtract y payRival
    let { profile, summary } = endExpedition(s.profile, s.expedition, reason, Date.now());
    if (reason === 'extracted' && s.rival.disposition === 'allied' && s.rival.hp > 0) {
      const w = getWanderer(s.rival.who);
      const share = s.rival.paid ?? 0;
      summary = { ...summary, wandererNote: `${w.lines.farewell}${share ? ` Le pagaste su parte en el portal: ${share} de oro.` : ''}` };
    }
    // Confianza de Kael: baja si le traicionas, le atacas o le niegas su parte; se recupera extrayendo juntos y pagándole
    if (s.rival.who === 'kael') {
      const before = profile.kael.trust ?? 0;
      const after = kaelTrustAfter(before, s.rival, reason === 'extracted');
      if (after !== before) profile = { ...profile, kael: { ...profile.kael, trust: after } };
      const lv0 = kaelTrust(before), lv1 = kaelTrust(after);
      if (lv1 !== lv0 && after > before) {
        summary = { ...summary, wandererNote: `${summary.wandererNote ? summary.wandererNote + ' ' : ''}Kael no olvida: su confianza contigo pasa a «${KAEL_TRUST_LEVEL[lv1].label.replace('Confianza ', '')}».` };
        actions.tutorialEvent('kael:trust-down');
      }
    }
    // Grizk se entera de lo que haces con sus mercenarios y prisioneros
    if (s.expedition.grizkRep) {
      profile = { ...profile, reputation: { ...profile.reputation, grizk: Math.max(0, (profile.reputation.grizk ?? 0) + s.expedition.grizkRep) } };
      const n = s.expedition.grizkRep;
      summary = { ...summary, mercNote: `${summary.mercNote ? summary.mercNote + ' ' : ''}${s.expedition.grizkNote ?? ''} (${n > 0 ? '+' : ''}${n} de reputación con Grizk).`.trim() };
    }
    profile = { ...profile, playMs: (profile.playMs ?? 0) + s.clock.ms };
    const mo = settleMerc(profile, s.merc, reason === 'extracted');
    profile = mo.profile;
    if (mo.note) summary = { ...summary, mercNote: mo.note };
    // Equipo de recluta (Bloque 1, fase 9): al volver sin arma o sin armadura, el Bastión rellena las ranuras vacías.
    // Pedirlo a mano al intendente vuelve a estar disponible una vez en cada vuelta.
    profile = { ...profile, recruitClaimed: false };
    if (recruitGaps(profile)) {
      profile = grantRecruitKit(profile);
      summary = { ...summary, recruitKit: true };
    }
    // 21/12: los planos ya no se aprenden solos: llegan como objetos y se aprenden desde su ficha («Aprender»)
    set({ ...miniOut(), profile, summary, expedition: null, screen: 'summary', combat: null, modal: null, merc: null });
    sfx(reason === 'extracted' ? 'victory' : 'defeat');
    // 24/12: primero se guarda el final y después se borra la bajada: si la página se cierra entre medias, no se pierde el resultado
    await saveNow();
    if (!state.expedition) await dropRun(charId);
  },

  trapHit(damage: number) {
    const s = state;
    if (!s.expedition) return;
    sfx('trap');
    toast(`¡Una trampa de pinchos! -${damage} de vida en las piernas.`, 'danger');
    const dead = actions.hurtByTrap(damage);
    if (dead) void actions.finishExpedition('died');
  },

  // ── Exploración (Fase 7) ──
  /** Gasta una llave para abrir una sala cerrada. La llave se quita solo si la puerta se abre (lo confirma quien llama con el resultado). */
  useDoorKey(key: string): boolean {
    const e = state.expedition;
    if (!e) return false;
    const fromBp = removeItem(e.backpack, key, 1);
    const fromPocket = fromBp ? null : removeItem(e.pocket, key, 1);
    if (!fromBp && !fromPocket) { toast(`Cerrada: necesitas una ${getItem(key).name.toLowerCase()}.`, 'danger'); sfx('error'); return false; }
    set({ expedition: { ...e, ...(fromBp ? { backpack: fromBp } : { pocket: fromPocket! }) } });
    toast(`Gastas tu ${getItem(key).name.toLowerCase()}: la puerta cede.`);
    return true;
  },
  /** Acepta el pacto de un altar. Uno como máximo; el altar queda gastado. */
  acceptPact(pactId: string): boolean {
    const e = state.expedition;
    const pact = getPact(pactId);
    if (!e || !pact) return false;
    if (e.pact) { toast(`Ya tienes un pacto: ${getPact(e.pact)?.name ?? 'otro'}. Solo cabe uno por incursión.`, 'danger'); sfx('error'); return false; }
    const stats = expStats(state.profile!.character.classId, state.profile!.character.level, e);
    const max = effectiveMaxMp(stats.maxMp, needsOf(e.needs), pact.mpLoss);
    set({ expedition: { ...e, pact: pactId, mp: Math.min(e.mp, max) } });
    sfx('portal');
    toast(`${pact.name}: ${pact.boon}. Precio: ${pactPrice(pact, CLASSES[state.profile!.character.classId].resourceName)}.`);
    return true;
  },

  // ── Desuello (oficios, fase 3B, 13/12) ──
  /** Termina de desollar una bestia muerta: lo suyo a la mochila (o en una bolsa); el cuchillo pierde un uso; experiencia de Desuello. */
  skinCorpse(corpseId: string, enemyId: string) {
    const s = state;
    if (!s.expedition || s.mined[corpseId]) return;
    const def = SKINNABLE[enemyId];
    if (!def) return;
    const name = getEnemy(enemyId).name.toLowerCase();
    const lv = s.profile ? craftOf(s.profile, 'skin').level : 1;
    if (lv < def.level) return invError(`Necesitas Desuello ${def.level} para desollar: ${name}. Tienes ${lv}.`);
    const knife = bestKnife(s.expedition.backpack);
    if (!knife) return invError(hasBrokenKnife(s.expedition.backpack) ? 'Tu cuchillo de desollar está roto. Un kit de reparación o Maese Brand lo arreglan.' : 'Necesitas un cuchillo de desollar en la mochila. Lo vende Garth.');
    const items = skinYield(enemyId, makeRng(randomSeed()));
    const worn = wearPick(s.expedition.backpack, knife.index);
    const r = addManyToGrid(worn.grid, items);
    const gained = s.profile ? addCraftXp(s.profile, 'skin', gatherXp(def.level), def.level, `s:${enemyId}`) : null;
    set({ expedition: { ...state.expedition!, backpack: r.grid, found: [...s.expedition.found, ...items], tally: bumpTally(state.expedition!.tally, 'skin', enemyId) }, mined: { ...s.mined, [corpseId]: true }, ...(gained ? { profile: gained.profile } : {}) });
    if (r.leftovers.length) {
      const [x, y] = s.hud.playerTile;
      const bag: Bag = { id: makeUid('bag'), x, y, grid: lootGrid(r.leftovers), label: 'Lo que no cabía' };
      set((st) => ({ bags: { ...st.bags, [bag.id]: bag } }));
      bus.emit('bags-changed');
    }
    sfx('chest');
    for (const it of items) toast(`+${it.qty} ${getItem(it.itemId).name}`, 'loot', getItem(it.itemId).icon);
    if (gained) craftGainToasts(gained.gain);
    if (worn.broke) toast(`Tu ${getItem(knife.stack.itemId).name.toLowerCase()} se ha roto. Brand o un kit de reparación lo arreglan.`, 'danger');
  },

  // ── Recolección (oficios, fase 3, 13/12) ──
  /** Termina de cortar una planta: lo que da a la mochila (o en una bolsa si no cabe); la hoz pierde un uso; experiencia de Recolección. */
  gatherPlant(plantId: string, plant: PlantId) {
    const s = state;
    if (!s.expedition || s.mined[plantId]) return;
    const def = PLANTS[plant];
    const lv = s.profile ? craftOf(s.profile, 'gather').level : 1;
    if (lv < def.level) return invError(`Necesitas Recolección ${def.level} para cortar: ${def.name.toLowerCase()}. Tienes ${lv}.`);
    const sickle = bestSickle(s.expedition.backpack);
    if (!sickle) return invError(hasBrokenSickle(s.expedition.backpack) ? 'Tu hoz está rota. Un kit de reparación o Maese Brand la arreglan.' : 'Necesitas una hoz en la mochila. La vende Orik.');
    const items = plantYield(plant, makeRng(randomSeed()));
    const worn = wearPick(s.expedition.backpack, sickle.index);
    const r = addManyToGrid(worn.grid, items);
    const gained = s.profile ? addCraftXp(s.profile, 'gather', gatherXp(def.level), def.level, `p:${plant}`) : null;
    set({ expedition: { ...state.expedition!, backpack: r.grid, found: [...s.expedition.found, ...items], tally: bumpTally(state.expedition!.tally, 'plant', plant) }, mined: { ...s.mined, [plantId]: true }, ...(gained ? { profile: gained.profile } : {}) });
    if (r.leftovers.length) {
      const [x, y] = s.hud.playerTile;
      const bag: Bag = { id: makeUid('bag'), x, y, grid: lootGrid(r.leftovers), label: 'Plantas que no cabían' };
      set((st) => ({ bags: { ...st.bags, [bag.id]: bag } }));
      bus.emit('bags-changed');
    }
    sfx('chest');
    for (const it of items) toast(`+${it.qty} ${getItem(it.itemId).name}`, 'loot', getItem(it.itemId).icon);
    if (gained) craftGainToasts(gained.gain);
    if (worn.broke) toast(`Tu ${getItem(sickle.stack.itemId).name.toLowerCase()} se ha roto. Brand o un kit de reparación la arreglan.`, 'danger');
  },

  // ── Minería ──
  /** Termina de picar una veta: mineral a la mochila (o en una bolsa si no cabe) y el pico pierde un uso. */
  mineVein(veinId: string, vein: VeinId) {
    const s = state;
    if (!s.expedition || s.mined[veinId]) return;
    // Oficios, fase 3 (13/12): cada veta pide su nivel de Minería
    const need = CRAFT_CFG.veinLevel[vein] ?? 1;
    const lv = s.profile ? craftOf(s.profile, 'mining').level : 1;
    if (lv < need) return invError(`Necesitas Minería ${need} para picar la ${VEINS[vein].name.toLowerCase()}. Tienes ${lv}.`);
    const pick = bestPick(s.expedition.backpack);
    if (!pick) return invError(s.expedition.backpack.some((x) => x && getItem(x.itemId).mineTime) ? 'Tu pico está roto. Un kit de reparación o Maese Brand lo arreglan.' : 'Necesitas un pico en la mochila. Maese Brand los vende.');
    const items = mineYield(vein, makeRng(randomSeed()));
    const worn = wearPick(s.expedition.backpack, pick.index);
    const r = addManyToGrid(worn.grid, items);
    const exp = { ...state.expedition!, backpack: r.grid, found: [...s.expedition.found, ...items], veinsMined: (s.expedition.veinsMined ?? 0) + 1, tally: bumpTally(s.expedition.tally, 'vein', vein) };
    // Oficios (13/12): picar da experiencia de Minería (en esta fase ninguna veta se bloquea por nivel)
    const vl = CRAFT_CFG.veinLevel[vein] ?? 1;
    const gained = state.profile ? addCraftXp(state.profile, 'mining', gatherXp(vl), vl, `v:${vein}`) : null;
    set({ expedition: exp, mined: { ...s.mined, [veinId]: true }, ...(gained ? { profile: gained.profile } : {}) });
    if (r.leftovers.length) {
      const [x, y] = s.hud.playerTile;
      const bag: Bag = { id: makeUid('bag'), x, y, grid: lootGrid(r.leftovers), label: 'Mineral que no cabía' };
      set((st) => ({ bags: { ...st.bags, [bag.id]: bag } }));
      bus.emit('bags-changed');
    }
    sfx('chest');
    for (const it of items) toast(`+${it.qty} ${getItem(it.itemId).name}`, 'loot', getItem(it.itemId).icon);
    if (gained) craftGainToasts(gained.gain);
    if (worn.broke) toast(`Tu ${getItem(pick.stack.itemId).name.toLowerCase()} se ha roto. Brand o un kit de reparación lo arreglan.`, 'danger');
  },

  // ── Cofres y bolsas ──
  openChest(chestId: string, table: string, unlocked = false) {
    const s = state;
    if (!s.expedition) return;
    // Cofres con cerradura: sin la llave no se abren (se muestra la ficha con lo que necesitas)
    if (!s.chests[chestId] && chestType(table).key && !unlocked) {
      set({ modal: { type: 'chestLock', chestId, table } });
      return;
    }
    let grid = s.chests[chestId] ? fitLoot(s.chests[chestId]) : undefined;
    let gold = 0;
    if (!grid) {
      const rng = makeRng(randomSeed());
      const sub = s.dungeon?.subzone ? getSubzone(s.dungeon.subzone) : null;
      const base = CHEST_TABLES[table];
      const loot = rollLoot(sub ? subzoneChestTable(base, sub.levels, subzonesOf(sub.zone).indexOf(sub), sub.id) : base, rng);
      const ct = chestType(table);
      const found = rollStacks(adaptDrops(loot.items, s.profile!.character.classId), getItem, { depth: subzoneDepth(), bonus: ct.look === 'boss' ? 2 : ct.key ? 1 : 0 }, () => rng.next());
      // 20/12 (misiones): un objeto de misión que te falta puede salir en el cofre (40 %)
      if (!s.tutorial && s.profile) { const miss = missingQuestItems(s.profile, [s.expedition.backpack, s.expedition.pocket ?? []], sub?.id); if (miss.length && rng.next() < 0.4) { found.push({ uid: makeUid(), itemId: miss[0], qty: 1 }); toast(`Objeto de misión: ${getItem(miss[0]).name}.`, 'good', getItem(miss[0]).icon); actions.tutorialEvent('quest:item'); } }
      if (!s.tutorial) found.push(...chestCraftDrops(subzoneTier(sub?.id), { locked: !!ct.key, boss: ct.look === 'boss' }, rng));
      gold = loot.gold;
      // El oro del cofre son monedas dentro del cofre: hay que cogerlas
      grid = lootGrid([...found, ...(gold > 0 ? [coinsStack(gold)] : [])]);
      const opened = { ...(s.expedition.chestsOpened ?? {}), [table]: (s.expedition.chestsOpened?.[table] ?? 0) + 1 };
      set({ expedition: { ...state.expedition!, chestsOpened: opened } });
      sfx('chest');
      if (gold) set({ expedition: { ...state.expedition!, goldFound: state.expedition!.goldFound + gold } });
    }
    const stacks = grid.filter((x): x is ItemStack => !!x && !isCover(x));
    const count = stacks.length;
    const title = chestType(table).name;
    // Reparto: cofres con 2 objetos o más, o con uno solo si es raro o mejor
    const single = count === 1;
    const worthy = count >= 2 || (single && rarityRank(stacks[0].rarity ?? getItem(stacks[0].itemId).rarity) >= rarityRank(SHARE_SINGLE_MIN_RARITY));
    const fresh = !s.chests[chestId];
    set((st) => ({ chests: { ...st.chests, [chestId]: grid }, modal: { type: 'loot', session: { id: chestId, source: 'chest', title, initialCount: count, given: [], shareAsked: st.rival.disposition === 'allied' && fresh && worthy, totalValue: lootValue(grid), givenValue: 0, givenGold: 0, single } } }));
    if (state.modal?.type === 'loot' && state.modal.session.shareAsked) actions.tutorialEvent('ally:share');
  },

  /** Gasta la llave (primero de la mochila, si no del bolsillo seguro) y abre el cofre. */
  unlockChest(chestId: string, table: string) {
    const s = state;
    const key = chestType(table).key;
    if (!s.expedition || !key) return;
    let { backpack, pocket } = s.expedition;
    if (countItem(backpack, key) > 0) backpack = removeItem(backpack, key, 1) ?? backpack;
    else if (countItem(pocket, key) > 0) pocket = removeItem(pocket, key, 1) ?? pocket;
    else return invError(`Necesitas: ${getItem(key).name}.`);
    set({ expedition: { ...s.expedition, backpack, pocket }, modal: null });
    toast(`Usas: ${getItem(key).name}`, 'info', 'key');
    actions.openChest(chestId, table, true);
  },

  openBag(bagId: string) {
    const b0 = state.bags[bagId];
    if (!b0) return;
    // Botín guardado antes de los tamaños reales: se recoloca al abrirlo
    const b = { ...b0, grid: fitLoot(b0.grid) };
    set({ bags: { ...state.bags, [bagId]: b } });
    // Saco de un combate en el que luchó el errante: también espera su parte (una sola vez)
    const ask = !!b.allyShare && state.rival.disposition === 'allied';
    if (b.allyShare) set({ bags: { ...state.bags, [bagId]: { ...b, allyShare: false } } });
    set({ modal: { type: 'loot', session: { id: bagId, source: 'bag', title: b.label, initialCount: b.grid.filter((x) => x && !isCover(x)).length, given: [], shareAsked: ask, totalValue: lootValue(b.grid), givenValue: 0, givenGold: 0 } } });
    if (ask) actions.tutorialEvent('ally:share');
  },

  /**
   * Aparta para el aliado un objeto del cofre o bolsa abierto (con `n`, solo esa parte del montón). Va a su montón
   * «Para …» de la ventana: se puede recuperar mientras siga abierta y se reparte de verdad al cerrarla.
   */
  giveToRival(lootId: string, index: number, n?: number) {
    const s = state;
    const m = s.modal;
    if (m?.type !== 'loot' || !m.session.shareAsked) return;
    const bag = s.bags[lootId];
    const grid = cloneGrid(s.chests[lootId] ?? bag?.grid ?? []);
    const cur = grid[index];
    if (!cur || isCover(cur)) return;
    let it: ItemStack | null;
    // Parte de un montón: se resta del montón y solo esa parte va a su lado (sin copiar nada)
    if (n !== undefined && n >= 1 && n < cur.qty && !cur.gold) { grid[index] = { ...cur, qty: cur.qty - n }; it = { ...cur, uid: makeUid(), qty: n }; }
    else it = removeAt(grid, index).stack;
    if (!it) return;
    sfx('pickup');
    putLoot(lootId, grid, withPile(m.session, [...(m.session.pile ?? []), it]));
  },

  /** Coge solo `n` de un montón del cofre o bolsa abierto (el resto se queda). Con `n` igual al montón, lo coge entero. */
  takeFromLoot(lootId: string, index: number, n: number) {
    const s = state;
    const grid = s.chests[lootId] ?? s.bags[lootId]?.grid;
    const cur = grid?.[index];
    if (!grid || !cur) return;
    if (n >= cur.qty) return actions.quickMove({ kind: 'grid', container: 'loot', index }, 'backpack', lootId);
    const r = splitStack(grid, index, n);
    if (!r.ok) return invError(r.error);
    const at = r.grid.findIndex((x, i) => i !== index && x?.itemId === cur.itemId && x.qty === n && !grid[i]);
    const m = s.modal;
    if (m?.type === 'loot') putLoot(lootId, r.grid, m.session);
    if (at >= 0) actions.quickMove({ kind: 'grid', container: 'loot', index: at }, 'backpack', lootId);
  },

  /** Recupera algo del montón del aliado y lo devuelve al cofre o bolsa (se junta con su montón si lo hay). */
  takeBackFromRival(lootId: string, pileIndex: number, n?: number) {
    const s = state;
    const m = s.modal;
    if (m?.type !== 'loot') return;
    const pile = [...(m.session.pile ?? [])];
    const cur = pile[pileIndex];
    if (!cur) return;
    // 11/12: devolver solo una parte del montón (Alt + arrastrar o el selector en táctil)
    let it: ItemStack;
    if (n !== undefined && n >= 1 && n < cur.qty && !cur.gold) { pile[pileIndex] = { ...cur, qty: cur.qty - n }; it = { ...cur, uid: makeUid(), qty: n }; }
    else it = pile.splice(pileIndex, 1)[0];
    const grid = addToLoot(cloneGrid(s.chests[lootId] ?? s.bags[lootId]?.grid ?? []), it);
    sfx('pickup');
    putLoot(lootId, grid, withPile(m.session, pile));
  },

  /** «Reparto justo»: aparta lo que falte hasta su parte justa, monedas primero y luego lo de menos valor. */
  fairShare(lootId: string) {
    const s = state;
    const m = s.modal;
    if (m?.type !== 'loot' || !m.session.shareAsked) return;
    const total = m.session.totalValue ?? 0;
    const target = Math.ceil(total * SHARE_FAIR_RATIO);
    let given = m.session.givenValue ?? 0;
    if (given >= target) return;
    const grid = cloneGrid(s.chests[lootId] ?? s.bags[lootId]?.grid ?? []);
    const pile = [...(m.session.pile ?? [])];
    // Monedas: solo las que falten
    grid.forEach((st, i) => {
      if (given >= target || !st || !isCoins(st)) return;
      const k = Math.min(st.qty, target - given);
      if (k >= st.qty) { grid[i] = null; pile.push(st); } else { grid[i] = { ...st, qty: st.qty - k }; pile.push({ ...st, uid: makeUid(), qty: k }); }
      given += k;
    });
    // 11/12: después, objetos de uno en uno, el que mejor encaje con lo que falta: el más valioso que no se pase;
    // si ninguno cabe, el más barato que lo complete. Así no regala un objeto caro cuando faltaba poco.
    for (;;) {
      const need = target - given;
      if (need <= 0) break;
      let best = -1, bestV = 0, over = -1, overV = Infinity;
      grid.forEach((st, i) => {
        if (!st || isCover(st) || isCoins(st)) return;
        const v = stackGoldValue(st.qty > 1 && !st.gold ? { ...st, qty: 1 } : st);
        if (v <= 0) return;
        if (v <= need) { if (v > bestV) { best = i; bestV = v; } } else if (v < overV) { over = i; overV = v; }
      });
      const i = best >= 0 ? best : over;
      if (i < 0) break;
      const st = grid[i]!;
      const one = st.qty > 1 && !st.gold ? { ...st, uid: makeUid(), qty: 1 } : st;
      if (one === st) removeAt(grid, i); else grid[i] = { ...st, qty: st.qty - 1 };
      // Si ya hay uno igual en su montón, se juntan
      const j = pile.findIndex((x) => x.itemId === one.itemId && !x.gold && !one.gold && x.qty < (getItem(x.itemId).stack ?? 1));
      if (j >= 0) pile[j] = { ...pile[j], qty: pile[j].qty + 1 }; else pile.push(one);
      given += stackGoldValue(one);
    }
    sfx('pickup');
    putLoot(lootId, grid, withPile(m.session, pile));
  },

  closeLoot() {
    const s = state;
    const m = s.modal;
    if (m?.type === 'loot') {
      // Recogida de oro implícita en bolsas: nada. Reparto con aliado:
      if (m.session.shareAsked) {
        const ss = m.session;
        const r = shareLoot(s.rival, { givenValue: ss.givenValue ?? 0, totalValue: ss.totalValue ?? 0, given: ss.given, givenGold: ss.givenGold ?? 0, single: ss.single }, makeRng(randomSeed()));
        set({ rival: r.rival });
        if (r.line) toast(r.line, r.verdict === 'fair' ? 'social' : 'danger');
        bus.emit('rival-changed');
      }
      // Abrir un cofre con llave o de jefe es un momento de debilidad: un errante traidor puede aprovecharlo
      if (m.session.source === 'chest' && s.rival.disposition === 'allied') {
        const ent = s.dungeon?.entities.find((e) => e.kind === 'chest' && e.id === m.session.id) as { table?: string } | undefined;
        if (ent?.table && chestType(ent.table).key) setTimeout(() => actions.checkBetrayal(false, true), 300);
      }
      // Bolsas vacías desaparecen
      if (m.session.source === 'bag') {
        const b = state.bags[m.session.id];
        if (b && !b.grid.some(Boolean)) {
          const bags = { ...state.bags };
          delete bags[m.session.id];
          set({ bags });
          bus.emit('bags-changed');
        }
      }
    }
    set({ modal: null });
  },

  openModal(modal: Modal) {
    set({ modal });
  },

  setSuspended(v: boolean) {
    pauseRun('girar', v);
  },

  closeModal() {
    if (state.modal?.type === 'loot') return actions.closeLoot();
    set({ modal: null });
  },

  // ── Rival ──
  interactRival() {
    const s = state;
    if (s.rival.greeted || !s.profile) { set({ modal: { type: 'rival' }, rivalLine: null }); return; }
    // Primer encuentro: su presentación (Kael recuerda cuántas veces os habéis visto)
    const met = s.rival.who === 'kael' ? s.profile.kael.met ?? 0 : 0;
    const low = s.rival.who === 'kael' && kaelTrust(s.profile.kael.trust) === 'low';
    // Con otro aliado ya contigo, se presenta con su frase de rivalidad (solo cabe uno)
    const line = !low && s.merc?.alive && getWanderer(s.rival.who).lines.rivalry ? getWanderer(s.rival.who).lines.rivalry! : greetLine(s.rival, met, low);
    set({ modal: { type: 'rival' }, rivalLine: line, rival: { ...s.rival, greeted: true } });
    if (s.merc?.alive) actions.tutorialEvent('ally:conflict');
    if (s.rival.who === 'kael') set({ profile: { ...s.profile, kael: { ...s.profile.kael, met: met + 1 } } });
  },

  // ── Un solo aliado (13/11): la decisión cuando ya te acompaña alguien ──
  /** Te quedas con tu aliado: el errante se queda donde estaba (neutral) y el prisionero, encadenado. */
  allyKeep() {
    const s = state;
    if (s.modal?.type === 'rival') toast(`${getWanderer(s.rival.who).name.split(' ')[0]} se queda donde estaba.`, 'social');
    set({ modal: null, rivalLine: null });
  },

  /** Rompes las cadenas del prisionero sin que se una a ti: huye por su cuenta y se lo cuenta a Grizk. */
  releaseCaptive(mercId: string) {
    const s = state;
    if (!s.expedition) return;
    const m = getMerc(mercId);
    set({
      modal: null, ...(s.profile ? { profile: markRescued(s.profile, mercId) } : {}),
      expedition: { ...s.expedition, released: [...(s.expedition.released ?? []), mercId], grizkRep: (s.expedition.grizkRep ?? 0) + GRIZK_REP.releaseCaptive, grizkNote: s.expedition.grizkNote ?? `Grizk: «Me han dicho que soltaste a ${m.name.split(' ')[0]}. Eso no se olvida.»` },
    });
    sfx('equip');
    toast(`${m.name} se frota las muñecas y huye hacia la oscuridad. Se lo contará a Grizk.`, 'social');
    bus.emit('captive-released', mercId);
  },

  /** Separas caminos con tu aliado actual y te quedas con el nuevo (errante o prisionero). */
  allyPart() {
    const s = state;
    if (!s.expedition || s.tutorial) return;
    const modal = s.modal;
    if (s.merc?.alive) {
      const m = getMerc(s.merc.id);
      set({ merc: { ...s.merc, alive: false, left: 'parted' } });
      toast(s.merc.rescued ? `${m.name} te da las gracias y sigue su propio camino.` : `${m.name} se encoge de hombros y vuelve al Bastión.`, 'social');
      bus.emit('merc-changed');
    } else if (s.rival.disposition === 'allied') {
      // Se lleva ya su parte del oro encontrado desde que os aliasteis (lo que haya si no llega)
      const goldNow = gridGold(s.expedition.backpack) + gridGold(s.expedition.pocket);
      const amount = goldShare(s.rival, goldNow);
      const pay = amount > 0 ? planPayment(s.expedition.backpack, s.expedition.pocket, amount) : null;
      const exp = pay ? { ...s.expedition, backpack: pay.backpack, pocket: pay.pocket } : s.expedition;
      set({ expedition: exp, rival: { ...partWays(s.rival), gold: s.rival.gold + (pay?.gold ?? 0) } });
      toast(`${getWanderer(s.rival.who).lines.leave}${pay?.gold ? ` Se lleva su parte: ${pay.gold} de oro.` : ''}`, 'social');
      bus.emit('rival-changed');
    }
    if (modal?.type === 'rival') { set({ modal: { type: 'rival' } }); actions.rivalPropose(); }
    else if (modal?.type === 'captive') actions.freeCaptive(modal.mercId);
  },

  /** Traicionas a tu aliado actual para quedarte con el nuevo: combate a muerte, sin huida (empieza aturdido). */
  allyBetray() {
    const s = state;
    if (!s.expedition || s.tutorial) return;
    const modal = s.modal;
    if (s.merc?.alive) {
      const m = getMerc(s.merc.id);
      const rep = s.merc.rescued ? GRIZK_REP.betrayRescued : GRIZK_REP.betrayContract;
      const note = s.merc.rescued ? `Grizk: «Liberar a alguien para clavarle un cuchillo… Eso corre rápido.»` : `Grizk: «Me han contado lo de ${m.name.split(' ')[0]}. Mis chicos no son carne de cebo.»`;
      set({ expedition: { ...s.expedition, grizkRep: (s.expedition.grizkRep ?? 0) + rep, grizkNote: note } });
      let thenFree: string | undefined;
      if (modal?.type === 'rival') {
        // El errante se une ya y lucha a tu lado, pero te ha visto: se fiará menos
        const r = proposeAlliance(s.rival, makeRng(randomSeed()), Date.now(), gridGold(s.expedition.backpack) + gridGold(s.expedition.pocket));
        const witnessed = witnessBetrayal(r.rival, makeRng(randomSeed()));
        set({ rival: witnessed, rivalLine: null });
        toast(getWanderer(witnessed.who).lines.witness ?? `${getWanderer(witnessed.who).name.split(' ')[0]}: «Ya he visto lo que haces con quien te sigue.»`, 'social');
        bus.emit('rival-changed');
      } else if (modal?.type === 'captive') thenFree = modal.mercId;
      set({ modal: null });
      sfx('betray');
      actions.startCombat('betray-merc', null);
      if (thenFree && state.combat) set({ combat: { ...state.combat, thenFree } });
      return;
    }
    if (s.rival.disposition === 'allied' && modal?.type === 'captive') {
      // Rompes las cadenas y el prisionero lucha contigo contra tu antiguo aliado
      set({ merc: rescuedMerc(modal.mercId), modal: null });
      bus.emit('merc-changed');
      actions.confirmBetray();
    }
  },

  rivalTalk() {
    const r = talk(state.rival);
    set({ rival: r.rival, rivalLine: r.line });
  },

  rivalPropose() {
    // Solo cabe un aliado: con un mercenario contigo se decide en la conversación (allyPart / allyBetray)
    if (state.merc?.alive) return invError('Solo cabe un aliado.');
    const r = proposeAlliance(state.rival, makeRng(randomSeed()), Date.now(), gridGold(state.expedition?.backpack ?? []) + gridGold(state.expedition?.pocket ?? []));
    if (dev.forceBetrayal) r.rival.traitor = true;
    set({ rival: r.rival, rivalLine: r.line });
    if (r.accepted) {
      sfx('heal');
      toast(`${getWanderer(state.rival.who).name.split(' ')[0]} se une a ti. Os repartiréis el botín.`, 'social');
      bus.emit('rival-changed');
    }
  },

  rivalIgnore() {
    const r = rejectRival(state.rival);
    set({ rival: r.rival, rivalLine: null, modal: null });
    toast(r.line, 'social');
    bus.emit('rival-changed');
  },

  rivalLeave() {
    const r = leaveAlliance(state.rival);
    set({ rival: r.rival, rivalLine: null, modal: null });
    toast(r.line, 'social');
    bus.emit('rival-changed');
  },

  rivalAttack() {
    set({ rival: playerAttacksNeutral(state.rival), modal: null, rivalLine: null });
    bus.emit('rival-changed');
    actions.startCombat('hostile', null);
  },

  askBetray() {
    set({ modal: { type: 'confirmBetray' } });
  },

  /**
   * Fin de la canalización del portal. Con un errante aliado, antes de cruzar te pide su parte del oro
   * ganado desde que os aliasteis (menos si has repartido bien, más si has sido avaricioso).
   */
  requestExtract() {
    const s = state;
    if (!s.expedition || s.combat) return;
    const r = s.rival;
    if (!s.tutorial && r.disposition === 'allied' && r.hp > 0 && r.paid === undefined) {
      const pct = sharePct(r);
      const goldNow = gridGold(s.expedition.backpack) + gridGold(s.expedition.pocket);
      const amount = goldShare(r, goldNow, pct);
      if (amount > 0) {
        sfx('click');
        set({ modal: { type: 'rivalDemand', amount, pct, line: demandLine(r, amount) } });
        return;
      }
    }
    void actions.finishExpedition('extracted');
  },

  /** Pagas su parte (monedas de la mochila, luego del bolsillo y, si no llega, objetos) y cruzáis el portal. */
  payRival() {
    const s = state;
    const m = s.modal;
    if (m?.type !== 'rivalDemand' || !s.expedition) return;
    const pay = planPayment(s.expedition.backpack, s.expedition.pocket, m.amount);
    const r = { ...s.rival, paid: pay.gold + pay.itemsValue, gold: s.rival.gold + pay.gold, bagItemIds: [...s.rival.bagItemIds, ...pay.items.flatMap((x) => Array.from({ length: x.qty }, () => x.itemId))] };
    set({ expedition: { ...s.expedition, backpack: pay.backpack, pocket: pay.pocket }, rival: r, modal: null });
    sfx('coin');
    void actions.finishExpedition('extracted');
  },

  /** Te niegas a pagarle: se vuelve contra ti, sin huida posible. */
  refuseRival() {
    const s = state;
    if (s.modal?.type !== 'rivalDemand') return;
    set({ rival: refuseShare(s.rival), modal: null, rivalLine: null });
    sfx('betray');
    toast(refusedLine(s.rival), 'danger');
    bus.emit('rival-changed');
    actions.startCombat('betrayal-by-rival', null);
  },

  confirmBetray() {
    set({ rival: playerBetrays(state.rival), modal: null, rivalLine: null });
    sfx('betray');
    bus.emit('rival-changed');
    actions.startCombat('betrayal-by-player', null);
  },

  /**
   * Comprueba si el errante aliado traiciona: la escena lo llama cada poco (cerca del portal), y también tras ganar un
   * combate y al abrir un cofre con llave o de jefe. Solo actúa un traidor, y siempre avisa antes.
   */
  checkBetrayal(nearPortal: boolean, richChest = false) {
    const s = state;
    if (!s.expedition || !s.profile || s.combat || s.modal || !s.dungeon || s.tutorial) return;
    const stats = expStats(s.profile.character.classId, s.profile.character.level, s.expedition);
    const rng = makeRng(randomSeed());
    const r = evaluateBetrayal(s.rival, { now: Date.now(), playerHpPct: s.expedition.hp / stats.maxHp, nearPortal, richChest, zone: s.dungeon.zone ?? 'mazmorra' }, rng);
    if (r.action === 'none') return;
    set({ rival: r.rival });
    if (r.action === 'warn') { toast(r.line!, 'danger'); bus.emit('rival-warn'); }
    if (r.action === 'betray') {
      sfx('betray');
      toast(r.line!, 'danger');
      bus.emit('rival-changed');
      actions.startCombat('betrayal-by-rival', null);
    }
    if (r.action === 'rob') {
      // Roba 1 o 2 objetos de tu mochila y huye hacia el portal: si lo alcanzas, combate y lo recuperas
      const { backpack, stolen } = robItems(s.expedition.backpack, rng.int(ROB_ITEMS[0], ROB_ITEMS[1]), rng);
      set({ expedition: { ...state.expedition!, backpack }, rival: { ...r.rival, bagStacks: [...(r.rival.bagStacks ?? []), ...stolen] } });
      sfx('betray');
      toast(`${r.line} ¡Alcánzalo antes de que llegue al portal!`, 'danger');
      bus.emit('rival-changed');
    }
  },

  /** Kael aparece: un aviso especial (el encuentro es raro, 1 de cada 3 bajadas a la Mazmorra). */
  announceKael() {
    sfx('portal');
    toast('Una linterna verde brilla en la penumbra. Es Kael el Errante.', 'social');
  },

  /** El errante que huía con lo robado ha llegado al portal: se lo lleva. */
  rivalEscaped() {
    const s = state;
    if (s.rival.disposition !== 'fleeing') return;
    toast(`${getWanderer(s.rival.who).name} cruza el portal con lo que te robó.`, 'danger');
    set({ rival: { ...s.rival, disposition: 'departed', bagItemIds: [], bagStacks: [] } });
    bus.emit('rival-changed');
  },
};

/** El errante de la expedición; Kael sale según su confianza contigo (alta, baja u hostil). */
function kaelAware(who: string, risk: RiskLevel, hostile: boolean, p: P) {
  if (who !== 'kael') return initialRival(who, risk, hostile);
  const lv = kaelTrust(p.kael.trust);
  if (lv === 'hostile') return initialRival('kael', 'hostile', true);
  return initialRival('kael', hostile ? risk : KAEL_TRUST_LEVEL[lv].risk, hostile);
}

/** Cola de mini tutoriales sin lo de la mazmorra (al salir de ella). */
function miniOut() {
  const miniQueue = leaveDungeon(state.miniQueue);
  return { miniQueue, miniStep: miniQueue[0] === state.miniQueue[0] ? state.miniStep : 0 };
}

/** La sesión de botín con el montón del aliado y lo que cuenta como dado (valor, monedas y objetos) recalculado. */
function withPile(session: LootSession, pile: ItemStack[]): LootSession {
  const given: ItemStack[] = [];
  let givenValue = 0, givenGold = 0;
  for (const it of pile) {
    givenValue += stackGoldValue(it);
    if (isCoins(it)) givenGold += it.qty; else { givenGold += it.gold ?? 0; given.push(it.gold ? { ...it, gold: 0 } : it); } // el oro del saquito ya cuenta en givenGold
  }
  return { ...session, pile, given, givenValue, givenGold };
}

/** Guarda la rejilla del cofre o bolsa abierto junto con su sesión. */
function putLoot(lootId: string, grid: Grid, session: LootSession) {
  const bag = state.bags[lootId];
  if (bag) set({ bags: { ...state.bags, [lootId]: { ...bag, grid } }, modal: { type: 'loot', session } });
  else set({ chests: { ...state.chests, [lootId]: grid }, modal: { type: 'loot', session } });
}
