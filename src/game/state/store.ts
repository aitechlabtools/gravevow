// ════════════════════════════════════════════════════════════════════
// Estado global del juego y acciones. Orquesta el núcleo (lógica pura),
// la persistencia y la comunicación con la escena de Phaser.
// ════════════════════════════════════════════════════════════════════
import { DEBUG } from '../../shared/debug';
import { newIntros, vendorMet, INTRO } from '../../core/intro';
import { buffLine, expStats, hasBuff, replacing, startBuff } from '../../core/foodBuffs';
import { effectiveMaxMp, feed, needsOf, sleep, toSaved } from '../../core/needs';
import type { Appearance, ClassId, ItemStack, Profile } from '../../core/types';
import { createProfile, grantRecruitKit, needsRecruitKit, recruitGaps } from '../../core/profile';
import { clearUndo, loadSave, loadUndo, saveIsNewer, saveSave, saveUndo } from '../persistence/db';
import { dropRun, resumeRun, saveRunNow } from './run';
import { claimTab, watchTabs } from '../persistence/tabs';
import { backupFileName, backupToCode, backupToJson, buildBackup, totalExpeditions } from '../../core/backup';
import { STASH_PAGE_SIZE } from '../../config/stash';
import { addCharacter, applyProfile, composeProfile, currentCharacterId, emptySave, MAX_CHARACTERS, removeCharacter, type SaveData } from '../../core/save';
import { abandonInterruptedExpedition, tutorialPending } from '../../core/expedition';
import { carryBlock } from '../../core/carry';
import { heldRot, cancelHeld, holdRotated } from '../ui/pointerDrag';
import { addManyToGrid, addToGrid, anchorIndex, rotateAt, moveRotated, ROTATE_HAND, splitStack, countItem, emptyGrid, lootGrid, fitLoot, addToLoot, isMulti, LAYOUTS, removeAt, removeItem, sortGrid, transfer, isCover, quickEquip, quickMove, type ContainerId, type Loc, stackAt, clearAt } from '../../core/inventory';
import { getPact } from '../../core/data/altars';
import { buy, sell } from '../../core/economy';
import { addToPage, buySharedPage, buyStashPage, joinPages, pageCount, pageSlice as pageSliceOf, sortPage, splitPages, type StashPage } from '../../core/stashPages';
import { equipBag } from '../../core/bag';
import { coins as coinsStack, gridGold, groupGold, isGoldContainer, splitCoins, withdrawCoins } from '../../core/gold';
import { spendGold } from '../../core/wallet';
import { QUEST_REFRESH_RUNS, rerollCost } from '../../core/data/questTemplates';
import { GIFT_RANK, REP_GIFT } from '../../core/vendors';
import { RANK_PERK } from '../../config/reputation';
import { earnGoldSafe, fillBags, NO_ROOM_FOR_GOLD, putCoinsPartial, setGoldExactly } from '../../core/wallet';
import { COIN_ID } from '../../config/gold';
import { repair, type RepairRef } from '../../core/repair';
import { fieldRepair } from '../../core/durability';
import { VENDORS, VENDOR_ORDER, type VendorId } from '../../core/data/vendors';
import { REP_RANKS, rankOf } from '../../config/reputation';
import { getItem } from '../../core/data/items';
import { CLASSES } from '../../core/data/classes';
import { equipClassSkill, unlockClassSkill } from '../../core/classSkills';
import { getSkill } from '../../core/data/skills';
import { questDef, isComplete, acceptQuest as acceptQuestCore, abandonQuest as abandonQuestCore, togglePin as togglePinCore, afterClaim, craftQuests, rerollOffer, canReroll, questCraftXp, unseenOffers, boardQuests } from '../../core/quests';
import { applyXp } from '../../core/stats';
import { potionAmount, resourcePotionAmount } from '../../config/progression';
import { isHealPotion, quickPotion } from '../../core/quickPotion';
import { makeUid, randomSeed } from '../../core/rng';
import { STATION_FX } from '../../config/stations';
import { addCraftXp, makeXp, recipeCraft, recipeCraftLevel } from '../../core/crafts';
import { craftGainToasts, craftXpText } from './craftToasts';
import { craft as craftItems, getRecipe, settlePendingJobs, storeCrafted, fitsBackpack } from '../../core/crafting';
import { applyRune, type RuneLoc } from '../../core/runes';
import { RUNE_LEVEL, RUNE_RECIPES } from '../../core/data/runes';
import { markStationsSeen, canSleepForPrep, cotGold, cotPrepCut, giveItems, refugeOf, receptionDiscard, receptionSell, receptionWithdraw, RECEPTION_NOTE, upgradeModule } from '../../core/refuge';
import { destroyItems, receptionSalvage, salvage, type DestroyRef, type SalvageRef } from '../../core/salvage';
import type { ModuleId } from '../../core/data/refuge';
import type { CraftStation } from '../../core/data/crafting';
import { TUTORIAL_BLOCK } from '../../core/data/tutorial';
import { currentMini, enqueueTrigger, markSeen, type TutorialsSave } from '../../core/tutorials';
import { getMini, STATION_FIRST_RECIPE, WELCOME_ID } from '../../core/data/tutorials';
import { bus } from './bus';
import { buySkin, equipSkin } from '../../core/skins';
import { getSkin } from '../../core/data/skins';
import { dismiss, hire, markRescued, rescuedMerc, setStance, STANCE_NAME } from '../../core/mercenaries';
import { getMerc } from '../../core/data/mercenaries';
import type { MercStance } from '../../core/types';
import { sfx, setAudio } from '../audio';
import { expeditionActions } from './expeditionActions';
import { combatActions } from './combatActions';
import { medicalActions, expBody, withBody } from './medicalActions';
import { healBody, noHealReason, resizeBody, summaryHp } from '../../core/anatomy';
import { applyContainers, loadNow, containersFor, dev, equipCtx, getSave, getState, initial, invError, kept, recordFound, refreshRoster, requestPersist, saveNow, set, ss, state, toast } from './internals';
import type { Bag, GameState, Screen } from './internals';

import { buyInsurance, collectReforged, refundInsurance } from '../../core/insurance';
import type { EquipSlot } from '../../core/types';
export type { Screen, RosterEntry, Bag, GameState } from './internals';
export { getState, subscribe, useGame, getSave, toast, containersFor, holdsToasts, tutorialFrozen, dev, tutorialDoneOnDevice } from './internals';

/** Carga un personaje. Un fogón, yunque o mezcla que quedó a medias (minijuegos retirados) se entrega ya terminado. */
function compose(save: SaveData, id: string): Profile | null {
  const c = composeProfile(save, id);
  // 21/12: los planos sin aprender se quedan como objetos (se aprenden desde su ficha)
  const p = c;
  if (!p || (!p.cooking && !p.workshop)) return p;
  const r = settlePendingJobs(p);
  if (!r.ok) return p;
  if (r.note) toast(r.note, 'good');
  return r.profile;
}

/** Guarda en la cuenta lo visto de los mini tutoriales. */
function saveTutorials(tutorials: TutorialsSave) {
  if (!ss.save) return;
  ss.save = { ...ss.save, account: { ...ss.save.account, tutorials } };
  void saveSave(ss.save);
}

/** Al volver a una pelea a medias, se dice: nadie espera encontrarse ya dentro del combate. */
function resumedFight() { if (state.combat && !state.combat.state.outcome) toast('Retomas la pelea donde la dejaste.', 'info'); }

let watching = false;
/** Monedas que llegan al almacén (25/12): entran primero en los saquitos y sacos con hueco. true si han entrado todas;
 *  las que no, se quedan en su casilla y siguen el camino normal (sueltas). */
function pourCoins(from: Loc, dest: 'stash' | 'shared'): boolean {
  const c = containersFor(state);
  const src = c && stackAt(c, from);
  if (!c || !src || src.itemId !== COIN_ID || from.kind !== 'grid' || from.container === dest) return false;
  const f = fillBags(c[dest], src.qty);
  if (f.left === src.qty) return false;
  const n = { ...c, [dest]: f.grid, [from.container]: [...c[from.container]] };
  n[from.container][from.index] = f.left ? { ...src, qty: f.left } : null;
  applyContainers(n);
  if (!f.left) sfx('coin');
  return !f.left;
}

export const actions = {
  async boot() {
    if (!watching) { watching = true; watchTabs(async () => { await saveNow(); await saveRunNow(); }, () => set({ screen: 'taken', modal: null, notice: null, toasts: [], miniQueue: [] })); }
    await claimTab();
    ss.save = await loadSave();
    void requestPersist();
    void loadUndo().then((u) => set({ undoAt: u?.at ?? null }));
    ss.activeId = ss.save ? currentCharacterId(ss.save) : null;
    const p = ss.save && ss.activeId ? compose(ss.save, ss.activeId) : null;
    if (ss.save) setAudio(ss.save.account.settings);
    // Avisos de una sola vez (p. ej., el oro devuelto al pasar el almacén a páginas)
    const notes = ss.save?.account.notes ?? [];
    if (ss.save && notes.length) {
      ss.save = { ...ss.save, account: { ...ss.save.account, notes: [] } };
      await saveSave(ss.save);
      set({ notice: notes.join(' '), noticeTitle: 'El almacén tiene páginas' });
    }
    if (saveIsNewer()) {
      set({ screen: 'title', noticeTitle: 'Versión antigua del juego', notice: 'Tu partida se guardó con una versión más nueva de Gravevow y esta página es una copia antigua. Recarga con Ctrl+F5 (o cierra y vuelve a abrir el navegador). Mientras tanto no se guardará nada, para no tocar tu partida.' });
      return;
    }
    if (p) {
      if (p.activeExpedition) {
        // 11/12: la expedición interrumpida se retoma donde estabas; si no se puede, se anula como antes
        const run = await resumeRun(ss.activeId!);
        refreshRoster();
        if (run) { set({ profile: p, ...run, notice: null }); resumedFight(); return; }
        const fixed = abandonInterruptedExpedition(p);
        set({ profile: fixed, screen: 'title', ...(tutorialPending(fixed) ? { noticeTitle: 'Tutorial a medias' } : {}), notice: tutorialPending(fixed) ? 'Dejaste el tutorial sin terminar. Puedes empezarlo otra vez desde el Bastión: no has perdido nada.' : 'Tu última expedición se interrumpió y no se ha podido recuperar. Se ha anulado: conservas el equipo con el que entraste, pero no el botín que encontraste.' });
        await saveNow();
        return;
      }
    }
    if (p) void dropRun(ss.activeId); // restos de una bajada ya terminada (la página se cerró justo al guardar el final)
    set({ profile: p && needsRecruitKit(p) ? grantRecruitKit(p) : p, screen: 'title' });
    refreshRoster();
  },

  goto(screen: Screen) {
    set({ screen, modal: null });
  },

  dismissNotice() {
    set({ notice: null, noticeTitle: null });
  },

  // ── Copia de seguridad ──
  /** Pantalla «Copia de seguridad». Con 'load' (desde «Tengo una copia»), destaca el bloque de cargar. */
  async openBackup(focus: 'load' | null = null) {
    await saveNow();
    refreshRoster();
    set({ screen: 'backup', modal: null, backupFocus: focus });
  },

  /** Prepara la copia (archivo y código) y apunta la fecha como última copia. */
  async exportBackup(): Promise<{ json: string; code: string; fileName: string } | null> {
    await saveNow();
    if (!ss.save || !ss.save.characters.length) { toast('Aún no hay ninguna partida que guardar.', 'danger'); return null; }
    const now = Date.now();
    const b = buildBackup(ss.save, now);
    ss.save = { ...ss.save, account: { ...ss.save.account, backup: { ...ss.save.account.backup, lastAt: now, expeditionsAt: totalExpeditions(ss.save) } } };
    await saveSave(ss.save);
    refreshRoster();
    return { json: backupToJson(b), code: backupToCode(b), fileName: backupFileName(now) };
  },

  /** Sustituye la partida entera por la de una copia. Antes guarda la actual para poder deshacerlo. */
  async importSave(next: SaveData) {
    await saveNow();
    if (ss.save && ss.save.characters.length) { await saveUndo(ss.save); set({ undoAt: Date.now() }); }
    ss.save = next;
    ss.activeId = currentCharacterId(ss.save);
    let p = ss.activeId ? compose(ss.save, ss.activeId) : null;
    if (p?.activeExpedition) { p = abandonInterruptedExpedition(p); void dropRun(ss.activeId); }
    await saveSave(ss.save);
    set({ ...initial, ...kept(), profile: p, screen: 'backup', undoAt: state.undoAt, persisted: state.persisted, toasts: state.toasts });
    refreshRoster();
    if (p) setAudio(p.settings);
    toast('Partida cargada.', 'good');
  },

  /** Vuelve a la partida que había antes de la última importación. */
  async undoImport() {
    const u = await loadUndo();
    if (!u) return;
    ss.save = u.save;
    ss.activeId = currentCharacterId(ss.save);
    const p = ss.activeId ? compose(ss.save, ss.activeId) : null;
    await saveSave(ss.save);
    await clearUndo();
    set({ ...initial, ...kept(), profile: p, screen: 'backup', undoAt: null, persisted: state.persisted, toasts: state.toasts });
    refreshRoster();
    toast('Se ha recuperado la partida de antes de cargar la copia.', 'good');
  },

  /** Crea un personaje en el hueco indicado (o en el primero libre) y entra con él al refugio. */
  async createCharacter(name: string, classId: ClassId, appearance: Appearance, skipTutorial = false, slot?: number) {
    await saveNow();
    const base = ss.save ?? emptySave();
    const p0 = createProfile(name, classId, appearance);
    // Los atuendos comprados y los ajustes son de la cuenta: el personaje nuevo también los tiene
    const p1 = { ...p0, skins: { owned: [...base.account.skinsOwned], equipped: null }, settings: { ...base.account.settings }, shared: base.account.shared.owned ? [...base.account.shared.grid] : null, acct: { vendors: [...base.account.vendors] } };
    // Saltar el tutorial de expedición: la bienvenida del intendente en el Bastión sí sale (tiene su propio «Saltar»)
    const p = skipTutorial ? { ...p1, tutorialDone: true, tutorialSeen: { lobby: false, dungeon: true } } : p1;
    const r = addCharacter(base, p, slot ?? state.createSlot ?? undefined);
    if (!r) { toast('Ya tienes 4 personajes: borra uno para crear otro.', 'danger'); return; }
    ss.save = r.save; ss.activeId = r.id;
    set({ ...initial, ...kept(), profile: p, screen: 'lobby', createSlot: null });
    refreshRoster();
    await saveNow();
  },

  /** Abre la creación de personaje para un hueco concreto de la selección. */
  newCharacter(slot?: number) {
    if (ss.save && ss.save.characters.length >= MAX_CHARACTERS) { toast('Ya tienes 4 personajes: borra uno para crear otro.', 'danger'); return; }
    set({ screen: 'create', createSlot: slot ?? null });
  },

  /** Pantalla «Elige quién baja». */
  async openSelect() {
    await saveNow();
    refreshRoster();
    set({ screen: 'select', modal: null });
  },

  /** Entra al refugio con otro personaje (guarda antes el actual). */
  async selectCharacter(id: string) {
    if (!ss.save || !ss.save.characters.some((c) => c.id === id)) return;
    await saveNow();
    let p = compose(ss.save, id);
    if (!p) return;
    if (p.activeExpedition) {
      const run = await resumeRun(id);
      if (run) {
        ss.activeId = id;
        ss.save = applyProfile(ss.save, p, id);
        set({ ...initial, ...kept(), profile: p, roster: state.roster, toasts: state.toasts, ...run });
        refreshRoster();
        if (p.settings) setAudio(p.settings);
        await saveNow();
        resumedFight();
        return;
      }
      p = abandonInterruptedExpedition(p);
    } else void dropRun(id); // restos de una bajada ya terminada
    if (needsRecruitKit(p)) p = grantRecruitKit(p);
    ss.activeId = id;
    ss.save = applyProfile(ss.save, p, id); // pasa a ser el último usado
    set({ ...initial, ...kept(), profile: p, screen: 'lobby', roster: state.roster, toasts: state.toasts });
    refreshRoster();
    if (p.settings) setAudio(p.settings);
    await saveNow();
  },

  /** Borra un personaje y todo lo suyo. Los demás, los atuendos y la página «Compartido» se quedan. */
  async deleteCharacterById(id: string) {
    if (!ss.save) return;
    await saveNow();
    ss.save = removeCharacter(ss.save, id);
    const wasActive = ss.activeId === id;
    if (wasActive) ss.activeId = currentCharacterId(ss.save);
    await saveSave(ss.save);
    if (wasActive) {
      const p = ss.activeId ? compose(ss.save, ss.activeId) : null;
      set({ ...initial, ...kept(), profile: p, screen: state.screen === 'select' ? 'select' : 'title', toasts: state.toasts });
    }
    refreshRoster();
  },

  /** Borra el personaje activo (se mantiene por compatibilidad con las pruebas). */
  async deleteCharacter() {
    if (ss.activeId) await actions.deleteCharacterById(ss.activeId);
    set({ screen: 'title' });
  },

  setSettings(patch: Partial<Profile['settings']>) {
    const p = state.profile;
    setAudio(patch);
    if (!p) return;
    set({ profile: { ...p, settings: { ...p.settings, ...patch } } });
  },

  // ── Mini tutoriales (data/tutorials.ts) ──
  /** Algo ha pasado (abrir una pestaña, desbloquear algo…): pone en cola los mini tutoriales de ese disparador. */
  tutorialEvent(trigger: string) {
    if (dev.skipMinis || !ss.save || state.tutorial) return; // 24/12: en el tutorial inicial no salen, así que tampoco se guardan para luego
    const q = enqueueTrigger(state.miniQueue, state.tutorials, trigger);
    if (q !== state.miniQueue) set({ miniQueue: q, miniStep: state.miniQueue.length ? state.miniStep : 0 });
  },
  /** Siguiente paso del mini tutorial que se ve; tras el último, queda visto. */
  miniNext() {
    const m = currentMini(state.miniQueue);
    if (!m) return;
    if (state.miniStep + 1 < m.steps.length) { set({ miniStep: state.miniStep + 1 }); return; }
    actions.miniDone(m.id);
  },
  /** Da por visto un mini tutorial (al terminarlo o al saltarlo) y pasa al siguiente de la cola. */
  miniDone(id: string) {
    const tutorials = markSeen(state.tutorials, id);
    set({ tutorials, miniQueue: state.miniQueue.filter((x) => x !== id), miniStep: 0 });
    // La bienvenida es del personaje: terminada o saltada, no vuelve a salir con él
    if (id === WELCOME_ID) actions.markTutorial('lobby');
    saveTutorials(tutorials);
  },
  /** Cierra la presentación de un mercader; tras la última, el mini tutorial de los mercaderes nuevos (solo la primera vez). */
  vendorIntroDone() {
    const rest = state.vendorIntros.slice(1);
    set({ vendorIntros: rest });
    if (!rest.length) actions.tutorialEvent('vendor:intro');
  },
  /** Ajustes: vuelve a enseñar todos los mini tutoriales. */
  resetMinis() {
    const tutorials = { ...state.tutorials, seen: [] };
    set({ tutorials, miniQueue: [], miniStep: 0 });
    saveTutorials(tutorials);
  },
  /** Ajustes: desactivar (o volver a activar) los mini tutoriales. */
  setMinisDisabled(disabled: boolean) {
    const tutorials = { ...state.tutorials, disabled };
    const queue = disabled ? state.miniQueue.filter((id) => getMini(id)?.always) : state.miniQueue;
    set({ tutorials, miniQueue: queue, miniStep: queue[0] === state.miniQueue[0] ? state.miniStep : 0 });
    saveTutorials(tutorials);
  },

  markTutorial(which: 'lobby' | 'dungeon') {
    const p = state.profile;
    if (!p) return;
    set({ profile: { ...p, tutorialSeen: { ...p.tutorialSeen, [which]: true } } });
  },

  /** Dentro del Bastión: las mejoras listas dejan de avisar en la pestaña. */
  stationsSeen() {
    const p = state.profile;
    if (!p) return;
    const next = markStationsSeen(p);
    if (next !== p) set({ profile: next });
  },

  // ── Inventario ──
  transfer(from: Loc, to: Loc, lootId?: string) {
    // Monedas arrastradas al almacén: también entran antes en los sacos (salvo que las sueltes sobre otro objeto)
    if (to.kind === 'grid' && (to.container === 'stash' || to.container === 'shared') && !lootId) {
      const c0 = containersFor(state), dst = c0 && stackAt(c0, to);
      if (c0 && (!c0[to.container][to.index] || dst?.itemId === COIN_ID) && pourCoins(from, to.container)) return;
    }
    const c = containersFor(state, lootId);
    if (!c) return;
    const moving = stackAt(c, from);
    const r = transfer(c, from, to, equipCtx());
    if (!r.ok) return invError(r.error);
    if (!applyContainers(r.containers, lootId)) return;
    sfx(to.kind === 'equip' || from.kind === 'equip' ? 'equip' : 'pickup');
    if (moving && from.kind === 'grid' && from.container === 'loot' && !(to.kind === 'grid' && to.container === 'loot')) recordFound([moving]);
  },

  quickEquip(from: Loc) {
    const c = containersFor(state);
    if (!c) return;
    const r = quickEquip(c, from, equipCtx());
    if (!r.ok) return invError(r.error);
    sfx('equip');
    applyContainers(r.containers);
  },

  /** Gira 90° el objeto de una casilla (sin moverlo). Si no cabe girado, no cambia nada. */
  rotate(loc: Loc, lootId?: string): 'ok' | 'held' | 'fail' {
    const c = containersFor(state, lootId);
    if (!c) return 'fail';
    if (heldRot()) { cancelHeld(); return 'fail'; }
    const r = rotateAt(c, loc, false); // 05/12: si girado no cabe en su sitio, va a la mano y lo colocas tú
    if (!r.ok && r.error === ROTATE_HAND) { const a = stackAt(c, loc); if (a) { holdRotated(loc, a, lootId, (to, lid, rot) => rot ? actions.dropRotated(loc, to, lid ?? lootId) : actions.dropPlain(loc, to, lid ?? lootId)); sfx('click'); return 'held'; } return 'fail'; }
    if (!r.ok) { invError(r.error); return 'fail'; }
    if (!applyContainers(r.containers, lootId)) return 'fail';
    sfx('click');
    return 'ok';
  },

  /** 05/12: suelta sin girar (se volvió a girar en la mano). Devuelve si se pudo. */
  dropPlain(from: Loc, to: Loc, lootId?: string): boolean {
    const c = containersFor(state, lootId);
    if (!c) return false;
    if (JSON.stringify(from) === JSON.stringify(to)) return true;
    const r = transfer(c, from, to, equipCtx());
    if (!r.ok) { invError(r.error); return false; }
    if (!applyContainers(r.containers, lootId)) return false;
    sfx('pickup');
    return true;
  },

  /** Suelta el objeto girado «en la mano» en `to`. Devuelve si se pudo. */
  dropRotated(from: Loc, to: Loc, lootId?: string): boolean {
    const c = containersFor(state, lootId);
    if (!c) return false;
    const r = moveRotated(c, from, to);
    if (!r.ok) { invError(r.error); return false; }
    if (!applyContainers(r.containers, lootId)) return false;
    sfx('pickup');
    return true;
  },

  unequip(slot: Loc) {
    const c = containersFor(state);
    if (!c) return;
    const r = quickMove(c, slot, 'backpack');
    if (!r.ok) return invError('No hay espacio en la mochila.');
    sfx('equip');
    applyContainers(r.containers);
  },

  quickMove(from: Loc, target: ContainerId, lootId?: string) {
    // «Al almacén» va a la página que se está viendo (o a «Compartido» si es la abierta); si no cabe, a cualquier otra propia
    if (target === 'stash' && !lootId && state.screen === 'lobby') {
      const pg = state.stashPage;
      if (pourCoins(from, pg === 'shared' && state.profile?.shared ? 'shared' : 'stash')) return;
      const c0 = containersFor(state);
      const src0 = c0 && stackAt(c0, from);
      if (c0 && src0) {
        if (pg === 'shared' && state.profile?.shared) return actions.moveToPage(from, 'shared');
        if (typeof pg === 'number') {
          const r0 = addToPage(c0.stash, pg, src0);
          if (!r0.leftover) return actions.moveToPage(from, pg);
        }
      }
    }
    const c = containersFor(state, lootId);
    if (!c) return;
    const moving = stackAt(c, from);
    // Monedas a la mochila: primero a los saquitos y sacos con hueco
    if (moving?.itemId === COIN_ID && target === 'backpack' && from.kind === 'grid') {
      const pc = putCoinsPartial(c.backpack, moving.qty);
      if (pc.left === moving.qty) return invError('Tu mochila está llena: las monedas se quedan aquí.');
      const n = { ...c, backpack: pc.grid, [from.container]: [...c[from.container]] };
      n[from.container][from.index] = pc.left ? { ...moving, qty: pc.left } : null;
      sfx('coin');
      applyContainers(n, lootId);
      if (pc.left) invError(`Tu mochila está llena: ${pc.left} monedas se quedan aquí.`);
      return;
    }
    const r = quickMove(c, from, target);
    if (!r.ok) return invError(r.error);
    if (!applyContainers(r.containers, lootId)) return;
    sfx('pickup');
    if (moving && from.kind === 'grid' && from.container === 'loot' && target !== 'loot') recordFound([moving]);
  },

  /** «Coger el oro»: solo las monedas del saco o cofre (primero a tus saquitos y sacos). */
  takeGold(lootId: string) {
    const c = containersFor(state, lootId);
    if (!c) return;
    const n = c.loot.filter((x) => x?.itemId === COIN_ID).reduce((a, x) => a + x!.qty, 0);
    if (!n) return;
    const pc = putCoinsPartial(c.backpack, n);
    if (pc.left === n) return invError('Tu mochila está llena: las monedas se quedan aquí.');
    const loot = c.loot.map((x) => (x?.itemId === COIN_ID ? null : x));
    if (pc.left) { const i = loot.indexOf(null); if (i >= 0) loot[i] = coinsStack(pc.left); }
    sfx('coin');
    applyContainers({ ...c, backpack: pc.grid, loot }, lootId);
    if (pc.left) invError(`Tu mochila está llena: ${pc.left} monedas se quedan aquí.`);
  },

  takeAll(lootId: string) {
    const c = containersFor(state, lootId);
    if (!c) return;
    const stacks = c.loot.filter((s): s is ItemStack => !!s && !isCover(s));
    // Las monedas, primero a los saquitos y sacos con hueco de la mochila; luego sueltas
    const coinsIn = stacks.filter((x) => x.itemId === COIN_ID).reduce((n, x) => n + x.qty, 0);
    const pc = putCoinsPartial(c.backpack, coinsIn);
    const r = addManyToGrid(pc.grid, stacks.filter((x) => x.itemId !== COIN_ID), LAYOUTS.backpack);
    if (pc.left) r.leftovers.push(coinsStack(pc.left));
    // Peso (Fase 6): si todo junto pasa del 150 %, se coge uno a uno hasta donde se pueda; el resto se queda en el saco
    const before = loadNow(), all = loadNow({ ...c, backpack: r.grid });
    let heavy = false;
    if (before && all && carryBlock(before.weight, all.weight, all.capacity)) {
      heavy = true;
      let g = c.backpack;
      r.leftovers = [];
      for (const st of stacks) {
        const t = st.itemId === COIN_ID ? { grid: putCoinsPartial(g, st.qty).grid, leftover: null as ItemStack | null } : addToGrid(g, st, LAYOUTS.backpack);
        const w = loadNow({ ...c, backpack: t.grid });
        if (t.leftover || (w && carryBlock(before.weight, w.weight, w.capacity)) || (st.itemId === COIN_ID && putCoinsPartial(g, st.qty).left)) r.leftovers.push(st);
        else g = t.grid;
      }
      r.grid = g;
    }
    const remaining = lootGrid(r.leftovers, c.loot.length);
    if (!applyContainers({ ...c, backpack: r.grid, loot: remaining }, lootId)) return;
    if (stacks.length > r.leftovers.length) sfx('pickup');
    if (heavy && r.leftovers.length) invError('Demasiado peso: parte del botín se queda aquí.');
    else if (r.leftovers.length) invError('Tu mochila está llena. Parte del botín se queda aquí.');
    recordFound(stacks.filter((x) => !r.leftovers.some((l) => l.uid === x.uid)));
  },

  /** Ordena la mochila, o la página del almacén que se está viendo (solo esa). */
  sortContainer(which: 'backpack' | 'stash') {
    const c = containersFor(state);
    if (!c) return;
    sfx('click');
    if (which === 'backpack') return applyContainers({ ...c, backpack: sortGrid(c.backpack, LAYOUTS.backpack) });
    const pg = state.stashPage;
    if (pg === 'shared') applyContainers({ ...c, shared: sortGrid(c.shared, LAYOUTS.shared) });
    else applyContainers({ ...c, stash: sortPage(c.stash, pg) });
  },

  // ── Oro físico ──
  /** Saca `n` monedas de un saquito o saco a su misma rejilla (de 10 en 10). */
  withdrawGold(loc: Loc, n: number) {
    const c = containersFor(state);
    if (!c || loc.kind !== 'grid') return;
    const r = withdrawCoins(c[loc.container], loc.index, n, LAYOUTS[loc.container]);
    if (!r.ok) return invError(r.error);
    sfx('coin');
    applyContainers({ ...c, [loc.container]: r.grid });
    if (r.moved < n) toast(`Solo había sitio para ${r.moved} monedas.`, 'info');
  },
  /** Separa `n` monedas de un montón a una casilla libre cercana. */
  splitGold(loc: Loc, n: number) {
    const c = containersFor(state);
    if (!c || loc.kind !== 'grid') return;
    const r = splitCoins(c[loc.container], loc.index, n);
    if (!r.ok) return invError(r.error);
    sfx('coin');
    applyContainers({ ...c, [loc.container]: r.grid });
  },
  /** Divide una pila (no de monedas) en dos mitades: la nueva va a la casilla libre más cercana. */
  splitStack(loc: Loc, n?: number) {
    const c = containersFor(state);
    if (!c || loc.kind !== 'grid') return;
    const r = splitStack(c[loc.container], loc.index, n);
    if (!r.ok) return invError(r.error);
    sfx('click');
    applyContainers({ ...c, [loc.container]: r.grid });
  },
  /** Alt + arrastrar: separa `n` de una pila y los deja en la casilla vacía `to` (mismo u otro contenedor). */
  splitTo(from: Loc, to: Loc, n: number, lootId?: string) {
    const c = containersFor(state, lootId);
    if (!c || from.kind !== 'grid' || to.kind !== 'grid') return;
    const g0 = c[from.container], st = g0[from.index];
    if (!st || isCover(st) || isMulti(st) || st.qty < 2 || n <= 0 || n >= st.qty) return invError('Esta pila no se puede dividir así.');
    const sameC = from.container === to.container;
    const gTo0 = sameC ? g0 : c[to.container];
    if (gTo0[to.index]) return invError('Suelta la parte separada en una casilla vacía.');
    const g = g0.slice(); g[from.index] = { ...st, qty: st.qty - n };
    const gt = sameC ? g : gTo0.slice(); gt[to.index] = { ...st, uid: makeUid(), qty: n };
    sfx('click');
    applyContainers({ ...c, [from.container]: g, ...(sameC ? {} : { [to.container]: gt }) }, lootId);
  },
  /** «Agrupar oro»: monedas sueltas a los sacos con hueco y el resto en montones de 10. En el almacén, la página vista. */
  groupGold(which: 'backpack' | 'stash') {
    const c = containersFor(state);
    if (!c) return;
    if (which === 'backpack') {
      const r = groupGold(c.backpack);
      sfx('coin'); applyContainers({ ...c, backpack: r.grid });
      return;
    }
    const pg = state.stashPage;
    if (pg === 'shared') { const r = groupGold(c.shared); sfx('coin'); return applyContainers({ ...c, shared: r.grid }); }
    const page = pageSliceOf(c.stash, pg);
    const r = groupGold(page);
    const stash = [...c.stash];
    r.grid.forEach((x, i) => (stash[pg * STASH_PAGE_SIZE + i] = x));
    sfx('coin');
    applyContainers({ ...c, stash });
  },

  setActiveVendor(v: VendorId | null) {
    // 21/12 (progresión): a quien aún no te han presentado no se le puede visitar
    if (v && state.profile && !vendorMet(state.profile, v)) { const by = INTRO[v]?.by; toast(by ? `Aún no conoces a ese mercader. ${VENDORS[by].name} te lo presentará.` : 'Aún no conoces a ese mercader.', 'info'); return; }
    set({ activeVendor: v });
  },
  /** Al irse del mercader, lo vendido ya no se puede recomprar. */
  clearBuyback() {
    if (state.buyback.length) set({ buyback: [] });
  },

  /** Se pone otra mochila (solo en el refugio). La que llevabas ocupa su sitio. */
  equipBag(loc: Loc) {
    const p = state.profile;
    if (!p || state.screen !== 'lobby' || loc.kind !== 'grid' || !['backpack', 'stash', 'shared'].includes(loc.container)) return;
    const r = equipBag(p, loc.container as 'backpack' | 'stash' | 'shared', loc.index);
    if (!r.ok) return invError(r.error);
    sfx('equip');
    set({ profile: r.profile });
    toast(`Te pones la ${getItem(r.profile.bag.itemId).name.toLowerCase()}: ${r.profile.backpack.length} casillas.`, 'good');
  },

  /** Pone o quita el candado de un objeto de la mochila, el almacén o el compartido (no se vende ni se desguaza). */
  toggleLock(loc: Loc) {
    const p = state.profile;
    if (!p || loc.kind !== 'grid' || !(loc.container === 'backpack' || loc.container === 'stash' || loc.container === 'shared')) return;
    const grid = (loc.container === 'shared' ? p.shared : p[loc.container]);
    const st = grid?.[loc.index];
    if (!grid || !st || isCover(st)) return;
    const next = grid.slice(); next[loc.index] = { ...st, locked: !st.locked };
    if (!next[loc.index]!.locked) delete next[loc.index]!.locked;
    sfx('click');
    set({ profile: { ...p, [loc.container]: next } as Profile });
    toast(st.locked ? `${getItem(st.itemId).name}: sin candado.` : `${getItem(st.itemId).name}: protegido. No se venderá ni se desguazará.`, 'info');
  },

  /** Cambia la página del almacén que se ve. */
  setStashPage(page: StashPage) {
    const p = state.profile;
    if (!p) return;
    if (page === 'shared' ? !p.shared : page < 0 || page >= pageCount(p.stash)) return;
    set({ stashPage: page });
  },

  /**
   * Lleva un objeto a una página del almacén (arrastrándolo a su pestaña, o tocándolo y luego la pestaña).
   * Se apila primero; si no cabe entero, lo que sobra se queda donde estaba.
   */
  moveToPage(from: Loc, page: StashPage) {
    if ((page !== 'shared' || state.profile?.shared) && pourCoins(from, page === 'shared' ? 'shared' : 'stash')) return;
    const c = containersFor(state);
    if (!c) return;
    const src = stackAt(c, from);
    if (!src) return;
    if (page === 'shared') {
      if (!state.profile?.shared) return invError('Aún no tienes la página «Compartido».');
      const r = quickMove(c, from, 'shared');
      if (!r.ok) return invError('No hay espacio en la página «Compartido».');
      sfx('pickup');
      return applyContainers(r.containers);
    }
    // Si ya está en esa página, no hay nada que hacer
    const from1 = from.kind === 'grid' ? { ...from, index: anchorIndex(c[from.container], from.index) } : from;
    if (from1.kind === 'grid' && from1.container === 'stash' && Math.floor(from1.index / STASH_PAGE_SIZE) === page) return;
    // Se saca de donde está y se mete en la página; lo que no quepa vuelve a su sitio
    const n = clearAt(c, from1);
    const r = addToPage(n.stash, page, src);
    if (r.leftover && r.leftover.qty === src.qty) return invError(isMulti(src) ? `No hay hueco de 2×2 en la página ${page + 1}.` : `No hay espacio en la página ${page + 1}.`);
    n.stash = r.stash;
    if (r.leftover) {
      if (from1.kind === 'equip') n.equipment[from1.slot] = r.leftover;
      else n[from1.container][from1.index] = r.leftover;
    }
    sfx('pickup');
    applyContainers(n);
  },

  useItem(loc: Loc) {
    const s = state;
    const c = containersFor(s);
    if (!c || !s.profile) return;
    const st = stackAt(c, loc);
    if (!st) return;
    const def = getItem(st.itemId);
    if (!def.use) return invError('Este objeto no se puede usar.');
    if (def.use.kind === 'need') return actions.eat(loc);
    if (def.use.kind === 'bomb') return invError('Las bombas se lanzan en combate, desde la mochila.');
    if (!s.expedition && def.use.kind === 'heal' && loc.kind === 'grid' && loc.container === 'backpack') return actions.baseHeal(st.itemId);
    if (!s.expedition && def.use.kind === 'treat') return invError('En el Bastión, las heridas se tratan en Estado.');
    if (s.screen !== 'dungeon' || !s.expedition) return invError(def.use.kind === 'repair' ? 'El kit se usa en la mazmorra; en la base, Maese Brand repara mejor.' : 'Las pociones solo se usan durante una expedición.');
    const stats = expStats(s.profile.character.classId, s.profile.character.level, s.expedition);
    const exp = { ...s.expedition };
    if (def.use.kind === 'heal') {
      // Anatomía: la poción reparte la vida entre las regiones que funcionan (no cierra heridas ni suelda huesos)
      const h = healBody(expBody(exp, s.profile), potionAmount(def.use.amount, stats.maxHp));
      if (h.healed <= 0) return invError(noHealReason(h.body));
      Object.assign(exp, withBody(exp, h.body));
    } else if (def.use.kind === 'mana') {
      const cls = CLASSES[s.profile.character.classId];
      if (def.resource && def.resource !== cls.resource) return invError(`Esto no te sirve: tú usas ${cls.resourceName.toLowerCase()}.`);
      // 11/12 (B08): el máximo de verdad, con el recorte del hambre, la sed, el cansancio y el pacto
      const maxMp = effectiveMaxMp(stats.maxMp, needsOf(exp.needs), getPact(exp.pact)?.mpLoss ?? 0);
      if (exp.mp >= maxMp) return invError(`Ya tienes el ${cls.resourceName.toLowerCase()} al máximo.`);
      exp.mp = Math.min(maxMp, exp.mp + resourcePotionAmount(def.use.amount, stats.maxMp));
    } else if (def.use.kind === 'repair') {
      const r = fieldRepair(exp.equipment, exp.backpack);
      if (!r.repaired) return invError('No llevas nada dañado.');
      exp.equipment = r.equipment;
      exp.backpack = r.backpack;
    } else if (def.use.kind === 'treat') {
      // Vendas, férulas…: se eligen la herida y la región en el panel de heridas
      return actions.openModal({ type: 'body' });
    } else if (def.use.kind === 'cleanse') {
      // Veneno, quemadura y sangrado solo existen dentro del combate: fuera no gastes el antídoto
      return invError('El antídoto solo sirve en combate, contra veneno, quemadura o sangrado.');
    }
    // 11/12 (B04): se gasta la unidad de la casilla usada (también desde el bolsillo seguro)
    if (loc.kind !== 'grid' || (loc.container !== 'backpack' && loc.container !== 'pocket')) return;
    const grid = [...exp[loc.container]];
    const at = grid.findIndex((x) => x?.uid === st.uid);
    if (at < 0) return;
    if (st.qty > 1) grid[at] = { ...st, qty: st.qty - 1 }; else removeAt(grid, at);
    exp[loc.container] = grid;
    sfx(def.use.kind === 'repair' ? 'equip' : 'heal');
    set({ expedition: exp });
    toast(def.use.kind === 'repair' ? 'Remiendas tu equipo con el kit.' : `Usas ${def.name}.`, 'good', def.icon);
  },

  /** Comer o beber (Fase 5): en la mazmorra, en el Bastión antes de salir y en combate (gasta el turno). */
  /** 21/12: aprende el plano de esta casilla (se gasta uno). En el Bastión, desde la mochila, el almacén o el alijo compartido. */
  learnBlueprint(loc: Loc) {
    const s = state;
    const c = containersFor(s);
    if (!c || !s.profile || loc.kind !== 'grid' || s.expedition) return;
    const st = stackAt(c, loc);
    if (!st || getItem(st.itemId).category !== 'blueprint') return;
    if ((s.profile.blueprints ?? []).includes(st.itemId)) return invError('Ya conoces este plano.');
    const grid = [...c[loc.container]];
    grid[loc.index] = st.qty > 1 ? { ...st, qty: st.qty - 1 } : null;
    applyContainers({ ...c, [loc.container]: grid });
    set({ profile: { ...state.profile!, blueprints: [...(state.profile!.blueprints ?? []), st.itemId] } });
    sfx('equip');
    toast(`Plano aprendido: ${getItem(st.itemId).name.replace(/^Plano: /, '')}. Ya puedes fabricarlo.`, 'good', getItem(st.itemId).icon);
  },
  eat(loc: Loc, confirmed = false) {
    const s = state;
    const c = containersFor(s);
    if (!c || !s.profile) return;
    const st = stackAt(c, loc);
    if (!st) return;
    const def = getItem(st.itemId);
    if (def.use?.kind !== 'need') return;
    // En combate, comer o beber gasta el turno (bloque 1, fase 8)
    // Beneficio de comida o bebida (12/12): si ya hay uno en su ranura, se pregunta antes de reemplazarlo
    const buffs = s.combat ? s.combat.state.combatants.find((x) => x.id === 'player')?.foodBuffs : s.expedition?.foodBuffs;
    if (!confirmed && s.expedition && replacing(buffs, st.itemId)) { set({ buffConfirm: { loc, itemId: st.itemId } }); return; }
    if (s.combat) return loc.kind === 'grid' && loc.container === 'backpack' ? actions.combatAct({ type: 'item', itemId: st.itemId }) : invError('En combate solo puedes usar lo que llevas en la mochila.');
    const inDungeon = s.screen === 'dungeon' && !!s.expedition;
    if (def.use.dish) {
      // Platos del Refugio: en el Bastión; preparan la siguiente incursión aunque la barra esté llena
      if (inDungeon || s.expedition) return invError('Este plato se come en el Bastión, antes de bajar.');
      if (loc.kind !== 'grid') return;
      const grid = [...c[loc.container]];
      grid[loc.index] = st.qty > 1 ? { ...st, qty: st.qty - 1 } : null;
      applyContainers({ ...c, [loc.container]: grid });
      const fed = feed(needsOf(s.profile.needs), { sat: def.use.sat, hyd: def.use.hyd, rest: def.use.rest }) ?? needsOf(s.profile.needs);
      set((s2) => ({ profile: s2.profile ? { ...s2.profile, needs: toSaved(fed), prep: { ...(s2.profile.prep ?? {}), dish: st.itemId, dishCut: STATION_FX.dishPrep[refugeOf(s2.profile).kitchen] } } : s2.profile }));
      sfx('heal');
      toast(`Comes: ${def.name.toLowerCase()}. Bajarás preparad{o|a}.`, 'good', def.icon);
      return;
    }
    const cur = needsOf(inDungeon ? s.expedition!.needs : s.profile.needs);
    const buff = inDungeon && hasBuff(st.itemId);
    // Con beneficio se puede comer aunque la barra esté llena: la barra no pasa de 100
    const next = feed(cur, { sat: def.use.sat, hyd: def.use.hyd, rest: def.use.rest }) ?? (buff ? cur : null);
    if (!next) return invError(def.use.hyd ? 'No tienes sed.' : 'No tienes hambre.');
    if (loc.kind !== 'grid') return;
    const grid = [...c[loc.container]];
    grid[loc.index] = st.qty > 1 ? { ...st, qty: st.qty - 1 } : null;
    applyContainers({ ...c, [loc.container]: grid });
    if (inDungeon) set((s2) => {
      if (!s2.expedition || !s2.profile) return {};
      let exp = { ...s2.expedition, needs: next };
      if (buff) {
        exp = { ...exp, foodBuffs: startBuff(exp.foodBuffs, st.itemId) };
        const stats = expStats(s2.profile.character.classId, s2.profile.character.level, exp);
        const body = resizeBody(exp.body, stats.maxHp);
        exp = { ...exp, body, hp: summaryHp(body) };
      }
      return { expedition: exp, buffConfirm: null };
    });
    else { set((s2) => ({ profile: s2.profile ? { ...s2.profile, needs: toSaved(next) } : s2.profile, buffConfirm: null })); }
    sfx('heal');
    toast(`${def.use.hyd ? 'Bebes' : 'Comes'}: ${def.name.toLowerCase()}.${buff ? ` ${buffLine(st.itemId)}.` : ''}`, 'good', def.icon);
  },

  /** Cierra la confirmación de reemplazo de un beneficio (12/12). */
  closeBuffConfirm() { set({ buffConfirm: null }); },

  /** Comer o beber el primero de la mochila (panel de necesidades). */
  eatItem(itemId: string) {
    const c = containersFor(state);
    const idx = c ? c.backpack.findIndex((x) => x?.itemId === itemId) : -1;
    if (idx < 0) return invError(`No llevas ${getItem(itemId).name.toLowerCase()}.`);
    actions.eat({ kind: 'grid', container: 'backpack', index: idx });
  },

  /** Catre del Bastión: Descanso a 100, gratis y al momento. */
  sleepCot() {
    const p = state.profile;
    if (!p || state.expedition) return;
    const n = needsOf(p.needs);
    const prep = canSleepForPrep(p);
    if (n.rest >= 100 && !prep) return invError('Ya estás descansad{o|a}.');
    const cut = cotPrepCut(p);
    // Grizk cobra la cama (hostal de mercenarios): 5, 10 o 15 de oro según el nivel del Catre
    const price = cotGold(p);
    const paid = price > 0 ? spendGold(p, price) : { ok: true as const, profile: p };
    if (!paid.ok) return invError(`Grizk no fía: la noche cuesta ${price} de oro.`);
    const q = paid.profile;
    set({ profile: { ...q, needs: toSaved(sleep(n)), ...(prep ? { prep: { ...(q.prep ?? {}), cot: cut } } : {}) } });
    sfx('heal');
    const pay = price > 0 ? ` (−${price} de oro)` : '';
    toast(prep ? `Duermes en el catre de Grizk${pay}. Bajarás descansado: −${Math.round(cut * 100)} % de Descanso en la próxima incursión.` : `Duermes en el catre de Grizk${pay}. Descanso recuperado.`, 'good');
  },

  drinkPotion() {
    const s = state;
    if (!s.expedition) return;
    const id = quickPotion(s.expedition.backpack, s.profile?.quickPotion).itemId;
    const idx = id ? s.expedition.backpack.findIndex((x) => x?.itemId === id) : -1;
    if (idx < 0) return invError('No te quedan pociones de vida.');
    actions.useItem({ kind: 'grid', container: 'backpack', index: idx });
  },

  /** Elige la poción que beben Q y el botón (null = automática: la más floja que lleves). */
  setQuickPotion(itemId: string | null) {
    const p = state.profile;
    if (!p) return;
    if (itemId && !isHealPotion(itemId)) return invError('En este hueco solo van pociones de vida.');
    if ((p.quickPotion ?? null) === itemId) return;
    sfx('click');
    set({ profile: { ...p, quickPotion: itemId } });
    toast(itemId ? `Poción rápida: ${getItem(itemId).name}.` : 'Poción rápida: automática (la más floja que lleves).', 'info');
  },

  /** Suelta un objeto en el suelo de la mazmorra (crea o amplía una bolsa). */
  dropItem(loc: Loc) {
    const s = state;
    const c = containersFor(s);
    if (!c || !s.expedition) return;
    if (s.tutorial) return invError(TUTORIAL_BLOCK.item);
    const st = stackAt(c, loc);
    if (!st) return;
    const [x, y] = s.hud.playerTile;
    const existing = Object.values(s.bags).find((b) => b.x === x && b.y === y);
    const bag: Bag = existing ?? { id: makeUid('bag'), x, y, grid: emptyGrid(12), label: 'Bolsa en el suelo' };
    const grid = addToLoot(fitLoot(bag.grid), st);
    applyContainers(clearAt(c, loc));
    set((st2) => ({ bags: { ...st2.bags, [bag.id]: { ...bag, grid } } }));
    bus.emit('bags-changed');
    sfx('pickup');
  },

  // ── Mercader ──
  buy(itemId: string, vendorId: VendorId = 'nira') {
    const p = state.profile;
    if (!p) return;
    const r = buy(p, itemId, vendorId);
    if (!r.ok) return invError(r.error);
    sfx('coin');
    // 21/12: un plano comprado llega como objeto; se aprende desde su ficha
    set({ profile: r.profile });
    const b = r.bag;
    toast(b?.gold ? `Compras ${getItem(itemId).name}: ${b.where === 'stash' ? 'en tu almacén' : 'en tu mochila'}, con ${b.gold} ${b.gold === 1 ? 'moneda' : 'monedas'} dentro.` : `Compras ${getItem(itemId).name}.`, 'good', getItem(itemId).icon);
  },

  /** Refugio (Fase 9): mejorar un módulo. */
  upgradeModule(id: ModuleId) {
    const p = state.profile;
    if (!p || state.expedition) return;
    const r = upgradeModule(p, id);
    if (!r.ok) return invError(r.error);
    sfx('equip');
    const lvl = refugeOf(r.profile)[id];
    // Al construir una estación de crafteo, su encargado regala los materiales de la primera receta (data/tutorials.ts)
    const first = lvl === 1 ? STATION_FIRST_RECIPE[id as CraftStation] : undefined;
    const gift = first ? giveItems(r.profile, getRecipe(first).ingredients) : r.profile;
    set({ profile: gift });
    toast(`${r.note ?? 'Hecho.'}${first ? ' Te deja el material justo para estrenarla.' : ''}`, 'good');
    // Subida a nivel 2 o 3: aviso de lo que da (sale aunque se desactiven los mini tutoriales)
    if (lvl >= 2) actions.tutorialEvent(`station-up:${id}:${lvl}`);
  },

  /** Desguace en el taller de Orik: uno o varios objetos a la vez. */
  scrap(refs: SalvageRef[]) {
    const p = state.profile;
    if (!p || state.expedition) return;
    const r = salvage(p, refs, randomSeed());
    if (!r.ok) return invError(r.error);
    sfx('equip');
    set({ profile: r.profile });
    toast(`Orik desguaza ${refs.length > 1 ? `${refs.length} objetos` : 'el objeto'}: ${r.note}.`, 'good');
  },

  /** Destruir en el taller de Orik (13/11): uno o varios objetos, o parte de un montón. Desaparecen para siempre. */
  destroy(refs: DestroyRef[]) {
    const p = state.profile;
    if (!p || state.expedition) return;
    if (state.tutorial) return invError(TUTORIAL_BLOCK.item);
    const r = destroyItems(p, refs);
    if (!r.ok) return invError(r.error);
    sfx('click');
    set({ profile: r.profile });
    toast(`Orik lo echa a la fragua: ${r.count === 1 ? 'un objeto destruido' : `${r.count} objetos destruidos`}.`, 'info');
  },

  /** Crafteo común (todas las estaciones): fabrica n y lo coloca en la mochila o el almacén. */
  craft(recipeId: string, n: number, fine: boolean, dest: 'backpack' | 'stash') {
    const p = state.profile;
    if (!p || state.expedition) return;
    const r = craftItems(p, recipeId, n, fine, randomSeed());
    if (!r.ok) return invError(r.error);
    const placed = storeCrafted(r.crafted.profile, r.crafted.made, dest);
    // 03/12: fabricar va siempre a la mochila; si no cabe, no se fabrica y se avisa
    if (dest === 'backpack' && !fitsBackpack(r.crafted.profile, r.crafted.made)) return invError('No tienes sitio en la mochila.');
    const rec = getRecipe(recipeId);
    const units = r.crafted.made.reduce((a, m) => a + m.qty, 0);
    // Oficios (13/12): fabricar da experiencia al oficio de la receta (también los componentes)
    const craftId = recipeCraft(rec);
    const gained = craftId ? addCraftXp(placed.profile, craftId, makeXp(rec, n), recipeCraftLevel(rec), `r:${rec.id}`) : null;
    // 20/12: fabricar cuenta para los encargos de esa estación
    set({ profile: craftQuests(gained ? gained.profile : placed.profile, rec.station, n, r.crafted.fineCount) });
    sfx('equip');
    const def = getItem(rec.result);
    toast(`${def.name} ×${units}${r.crafted.fineCount ? ` · ${r.crafted.fineCount} con acabado fino` : ''}.${gained ? craftXpText(gained.gain) : ''}${placed.toReception ? RECEPTION_NOTE : ''}`, 'good', def.icon);
    if (gained) craftGainToasts(gained.gain, true);
  },

  /** Atril rúnico: grabar una runa en un hueco de un objeto. */
  applyRune(loc: RuneLoc, slotIdx: number, runeId: string) {
    const p = state.profile;
    if (!p || state.expedition) return;
    const r = applyRune(p, loc, slotIdx, runeId);
    if (!r.ok) return invError(r.error);
    // 13/12 (oficios, fase 9): grabar da la misma experiencia de Encantamiento que fabricar la runa
    const lvR = RUNE_LEVEL[runeId] ?? 1;
    const gained = addCraftXp(r.profile, 'enchant', makeXp(RUNE_RECIPES.find((x) => x.result === runeId)!, 1), lvR, `g:${runeId}`);
    set({ profile: gained.profile });
    sfx('equip');
    toast(`${r.note ?? 'Runa grabada.'}${craftXpText(gained.gain)}`, 'good');
    craftGainToasts(gained.gain, true);
  },

  /** Recepción de excedentes: retirar, vender, desguazar o descartar. */
  reception(kind: 'withdraw' | 'sell' | 'scrap' | 'discard', index: number) {
    const p = state.profile;
    if (!p || state.expedition) return;
    const r = kind === 'scrap' ? receptionSalvage(p, index, randomSeed()) : { withdraw: receptionWithdraw, sell: receptionSell, discard: receptionDiscard }[kind](p, index);
    if (!r.ok) return invError(r.error);
    sfx(kind === 'sell' ? 'coin' : kind === 'discard' ? 'click' : 'equip');
    set({ profile: r.profile });
    toast({ withdraw: `Recoges el objeto: ${r.note}.`, sell: `Nira te paga ${r.note}.`, scrap: `Orik desguaza: ${r.note}`, discard: 'Lo dejas para la pila de desechos.' }[kind], 'good');
  },

  /** Maese Brand repara un objeto o, sin `ref`, todo lo dañado (cobra del almacén). */
  repair(ref?: RepairRef) {
    const p = state.profile;
    if (!p) return;
    const r = repair(p, ref);
    if (!r.ok) return invError(r.error);
    sfx('equip');
    set({ profile: r.profile });
    toast(r.count === 1 ? `Maese Brand lo deja como nuevo por ${r.cost} de oro.` : `Maese Brand repara ${r.count} objetos por ${r.cost} de oro.`, 'good');
  },

  /** Compra la siguiente página propia del almacén (la confirmación la pide el Alijo). */
  buyStashPage() {
    const p = state.profile;
    if (!p) return;
    const r = buyStashPage(p);
    if (!r.ok) return invError(r.error);
    sfx('coin');
    const page = pageCount(r.profile.stash) - 1;
    set({ profile: r.profile, stashPage: page });
    toast(`Página ${page + 1} del almacén comprada.`, 'good');
    actions.tutorialEvent('unlock:stash-page');
  },

  /** Compra la página «Compartido» (una vez, para todos los personajes). */
  buySharedPage() {
    const p = state.profile;
    if (!p) return;
    const r = buySharedPage(p);
    if (!r.ok) return invError(r.error);
    sfx('coin');
    set({ profile: r.profile, stashPage: 'shared' });
    void saveNow();
    toast('Página «Compartido» comprada: todos tus personajes pueden usarla.', 'good');
    actions.tutorialEvent('unlock:shared-page');
  },

  // ── Atuendos (Tienda) ──
  /** Compra un atuendo con oro (la confirmación la pide la Tienda antes de llamar aquí). */
  buySkin(id: string): boolean {
    const p = state.profile;
    if (!p) return false;
    const r = buySkin(p, id);
    if (!r.ok) { toast(r.error, 'danger'); return false; }
    sfx('coin');
    set({ profile: r.profile });
    toast(`Atuendo comprado: ${getSkin(id).name}. Es tuyo para siempre.`, 'loot');
    actions.tutorialEvent('bastion:skin');
    return true;
  },
  /** Ponerse un atuendo o quitárselo (null). Solo cambia el aspecto. */
  equipSkin(id: string | null) {
    const p = state.profile;
    if (!p) return;
    set({ profile: equipSkin(p, id) });
    sfx('equip');
  },

  // ── Habilidades de clase ──
  /** Elegir qué habilidad de clase desbloquear (si hay un desbloqueo pendiente). */
  unlockClassSkill(id: string) {
    const p = state.profile;
    if (!p) return false;
    const next = unlockClassSkill(p, id);
    if (!next) return false;
    set({ profile: next });
    sfx('magic');
    toast(`Nueva habilidad de clase: ${getSkill(id).name}`, 'good');
    actions.tutorialEvent('unlock:class-skill');
    return true;
  },
  /** Llevar equipada otra habilidad de clase (fuera de combate). */
  equipClassSkill(id: string) {
    const p = state.profile;
    if (!p || state.combat) return;
    const next = equipClassSkill(p, id);
    if (!next) return;
    set({ profile: next });
    sfx('equip');
  },

  // ── Mercenarios ──
  hireMerc(mercId: string, expeditions: number, stance: MercStance) {
    const p = state.profile;
    if (!p) return;
    const r = hire(p, mercId, expeditions, stance);
    if (!r.ok) return invError(r.error);
    sfx('coin');
    set({ profile: r.profile });
    toast(`${getMerc(mercId).name} se une a ti durante ${expeditions} ${expeditions > 1 ? 'expediciones' : 'expedición'}.`, 'good');
  },

  dismissMerc() {
    const p = state.profile;
    if (!p?.contract) return;
    const name = getMerc(p.contract.mercId).name;
    set({ profile: dismiss(p) });
    toast(`Has rescindido el contrato con ${name}.`, 'info');
  },

  setMercStance(stance: MercStance) {
    const s = state;
    if (!s.profile) return;
    const merc = s.merc ? { ...s.merc, stance } : null;
    const profile = s.merc && !s.merc.rescued ? setStance(s.profile, stance) : !s.merc ? setStance(s.profile, stance) : s.profile;
    set({ profile, merc });
    if (merc) toast(`${getMerc(merc.id).name}: actitud ${STANCE_NAME[stance].toLowerCase()}.`, 'info');
  },

  interactMerc() {
    if (state.merc?.alive) set({ modal: { type: 'merc' } });
  },

  interactCaptive(mercId: string) {
    set({ modal: { type: 'captive', mercId } });
    if (state.merc?.alive || state.rival.disposition === 'allied') actions.tutorialEvent('ally:conflict');
  },

  freeCaptive(mercId: string) {
    const s = state;
    if (!s.expedition) return;
    // Solo cabe un aliado: con alguien ya contigo se decide en la conversación (allyPart / allyBetray)
    if (s.merc?.alive || s.rival.disposition === 'allied') return invError('Solo cabe un aliado.');
    const m = getMerc(mercId);
    // 09/12: liberado = liberado para siempre (ya no vuelve a salir encadenado)
    set({ merc: rescuedMerc(mercId), modal: null, ...(s.profile ? { profile: markRescued(s.profile, mercId) } : {}) });
    sfx('equip');
    toast(`${m.name} se une a ti. Desde ya podrás contratarlo con Grizk.`, 'good');
    bus.emit('merc-changed');
  },

  /** Vender una casilla (una unidad o toda la pila). 24/12 (BUG-04): por el mismo camino que la cesta, así también se puede recomprar. */
  sell(container: 'backpack' | 'stash', index: number, all = false) {
    actions.sellMany([{ container, index, qty: all ? undefined : 1 }]);
  },

  /** Vender de una vez todo lo marcado (casillas de la mochila y del almacén). Devuelve cuánto se ha ganado. */
  /** `quiet`: sin aviso (la pantalla de venta ya enseña «+N oro» junto al botón). */
  sellMany(locs: { container: 'backpack' | 'stash'; index: number; qty?: number }[], quiet = false): number {
    const p0 = state.profile;
    if (!p0 || !locs.length) return 0;
    const vendor = state.activeVendor ?? 'nira';
    let p = p0; let sold = 0; const bought: { stack: ItemStack; price: number }[] = []; let fail: string | null = null;
    for (const l of locs) {
      const item = p[l.container][l.index];
      if (!item) continue;
      const part = l.qty !== undefined && l.qty < item.qty;
      let r = sell(p, l.container, l.index, !part, vendor, l.qty ?? 1);
      if (!r.ok && r.error === NO_ROOM_FOR_GOLD) {
        const grouped = joinPages(splitPages(p.stash).map((pg) => groupGold(pg).grid));
        r = sell({ ...p, stash: grouped }, l.container, l.index, !part, vendor, l.qty ?? 1);
      }
      if (!r.ok) { fail = r.error; continue; }
      bought.push({ stack: part ? { ...item, uid: makeUid(), qty: l.qty! } : item, price: r.profile.gold - p.gold });
      p = r.profile; sold++;
    }
    const gain = p.gold - p0.gold;
    if (sold) {
      sfx('coin');
      set({ profile: p, buyback: [...bought.reverse(), ...state.buyback] }); // 24/12: todas, no solo las 5 últimas
      if (!quiet) { const one = sold === 1 ? getItem(bought[0].stack.itemId) : null; toast(`Vendes ${one ? one.name : `${sold} objetos`} por ${gain} de oro.`, 'good', one ? one.icon : 'coin'); }
      actions.tutorialEvent('bastion:sale');
    }
    if (fail) invError(sold ? `No se pudo vender todo: ${fail}` : fail);
    return gain;
  },

  /** Recomprar algo recién vendido al mismo precio (va a la mochila). */
  buyBack(i: number) {
    const p = state.profile;
    const b = state.buyback[i];
    if (!p || !b) return;
    const paid = spendGold(p, b.price);
    if (!paid.ok) return invError(`Te faltan monedas: cuesta ${b.price} de oro.`);
    const r = addToGrid(paid.profile.backpack, b.stack, LAYOUTS.backpack);
    if (r.leftover) return invError('No hay sitio en la mochila para recomprarlo.');
    sfx('pickup');
    set({ profile: { ...paid.profile, backpack: r.grid }, buyback: state.buyback.filter((_, k) => k !== i) });
    toast(`Recompras ${getItem(b.stack.itemId).name}.`, 'info', getItem(b.stack.itemId).icon);
  },

  /** Vaciar la mochila en el almacén (página abierta y luego las demás propias). Con `onlyMaterials`, solo minerales y materiales.
   *  No toca el equipo puesto ni el bolsillo seguro. Devuelve cuántos objetos no cupieron. */
  emptyBackpack(onlyMaterials = false): number {
    const p = state.profile;
    if (!p) return 0;
    let moved = 0;
    // Los sacos, primero: así las monedas sueltas que van detrás entran en ellos
    const order = p.backpack.map((st, i) => [st, i] as const).sort((a, b) => Number(isGoldContainer(b[0])) - Number(isGoldContainer(a[0])));
    order.forEach(([st, i]) => {
      if (!st || isCover(st)) return;
      if (onlyMaterials && getItem(st.itemId).category !== 'material') return;
      const before = state.profile!.backpack[i];
      const hadErr = state.invError;
      actions.quickMove({ kind: 'grid', container: 'backpack', index: i }, 'stash');
      if (state.profile!.backpack[i] !== before) moved++;
      else if (!hadErr) set({ invError: null });
    });
    const left = state.profile!.backpack.filter((st, i) => st && !isCover(st) && (!onlyMaterials || getItem(st.itemId).category === 'material') && i >= 0).length;
    set({ invError: null });
    if (moved) toast(left ? `Guardas ${moved} ${moved === 1 ? 'objeto' : 'objetos'}. ${left} no caben: compra otra página del almacén.` : `Guardas ${moved} ${moved === 1 ? 'objeto' : 'objetos'} en el almacén.`, left ? 'info' : 'good');
    else if (left) invError('No cabe nada más en el almacén.');
    else toast(onlyMaterials ? 'No llevas materiales.' : 'La mochila ya está vacía.', 'info');
    return left;
  },

  /** El intendente da el equipo de recluta a mano: gratis, si falta arma o armadura, una vez por vuelta al Bastión. */
  claimRecruitKit() {
    const p = state.profile;
    if (!p) return;
    if (!recruitGaps(p)) return invError('Ya llevas arma y armadura.');
    if (p.recruitClaimed) return invError('El intendente ya te dio lo suyo. Vuelve de otra incursión.');
    set({ profile: { ...grantRecruitKit(p), recruitClaimed: true } });
    sfx('equip');
    toast('El intendente te presta un equipo de recluta.', 'info');
  },

  acceptQuest(id: string, /** En Misiones ya se ve en la lista: sin aviso, que la tapaba (23/12). */ quiet = false) {
    const p = state.profile;
    if (!p) return;
    const r = acceptQuestCore(p, id);
    if (!r.ok) return invError(r.error);
    set({ profile: r.profile });
    sfx('click');
    if (!quiet) toast(`Misión aceptada: ${questDef(id).name}`, 'info');
    void saveNow();
  },

  abandonQuest(id: string) {
    const p = state.profile;
    if (!p) return;
    set({ profile: abandonQuestCore(p, id) });
    sfx('click');
    toast(`Dejas la misión: ${questDef(id).name}. Vuelve al tablón.`, 'info');
    void saveNow();
  },

  /** 20/12: cambiar un encargo del tablón por otro, pagando poco oro. */
  rerollQuest(id: string) {
    const p = state.profile;
    if (!p || !canReroll(p, id)) return;
    const paid = spendGold(p, rerollCost(id));
    if (!paid.ok) return invError(paid.error);
    set({ profile: rerollOffer(paid.profile, id) });
    sfx('coin');
    void saveNow();
  },

  /** 20/12: has visto el tablón de un mercader (quita su marca de «nuevo»). Guarda solo los de los tablones actuales. */
  seeOffers(vendor: VendorId) {
    const p = state.profile;
    if (!p) return;
    const ids = unseenOffers(p, vendor);
    if (!ids.length) return;
    const live = new Set(VENDOR_ORDER.flatMap((v) => boardQuests(p, v).map((x) => x.id)));
    set({ profile: { ...p, questSeen: [...(p.questSeen ?? []).filter((x) => live.has(x)), ...ids] } });
  },

  togglePinQuest(id: string) {
    const p = state.profile;
    if (!p) return;
    set({ profile: togglePinCore(p, id) });
    sfx('click');
    void saveNow();
  },

  claimQuest(id: string) {
    const p = state.profile;
    if (!p) return;
    const q = p.quests.find((x) => x.id === id);
    if (!q || q.claimed || !q.accepted || !isComplete(q, p)) return;
    const def = questDef(id);
    const xp = applyXp(p.character.level, p.character.xp, def.reward.xp);
    // Las entregas se gastan: primero de la mochila, luego del almacén
    let { backpack, stash } = p;
    if (def.type === 'deliver' || def.type === 'recover') {
      let left = def.count;
      const fromB = Math.min(left, countItem(backpack, def.target!));
      if (fromB) { backpack = removeItem(backpack, def.target!, fromB) ?? backpack; left -= fromB; }
      if (left) stash = removeItem(stash, def.target!, left) ?? stash;
    }
    const before = p.reputation[def.vendor] ?? 0;
    const after = before + def.reward.rep;
    set({
      profile: {
        ...earnGoldSafe({ ...p, backpack, stash }, def.reward.gold),
        character: { ...p.character, level: xp.level, xp: xp.xp },
        reputation: { ...p.reputation, [def.vendor]: after },
        // Las repetibles vuelven al tablón desde cero; las demás quedan cobradas
        quests: afterClaim(p, id).quests,
        // 20/12: derrotar a Belzar para Ulric cierra la historia principal: prestigio en el retrato
        ...(id === 'm_13' ? { oathDone: true } : {}),
      },
    });
    // 20/12: los encargos de oficio dan también experiencia de ese oficio
    { const cx = questCraftXp(def); if (cx && state.profile) { const g = addCraftXp(state.profile, cx.craft, cx.xp, 1); set({ profile: g.profile }); craftGainToasts(g.gain, true); } }
    // 20/12 (reputación con usos): al llegar a «De confianza», su regalo (una vez por mercader)
    { const pr = state.profile!; const g = REP_GIFT[def.vendor];
      if (!def.giver && rankOf(after) >= GIFT_RANK && !(pr.repGifts ?? []).includes(def.vendor)) {
        let np: Profile = { ...pr, repGifts: [...(pr.repGifts ?? []), def.vendor] };
        const names: string[] = [];
        if (g.blueprint) { np = { ...np, blueprints: [...new Set([...(np.blueprints ?? []), g.blueprint])] }; names.push(getItem(g.blueprint).name); }
        if (g.items?.length) { np = storeCrafted(np, g.items.map((x) => ({ uid: makeUid(), itemId: x.itemId, qty: x.qty })), 'stash').profile; names.push(...g.items.map((x) => `${getItem(x.itemId).name} ×${x.qty}`)); }
        set({ profile: np });
        toast(`${VENDORS[def.vendor].name} te hace un regalo por tu confianza: ${names.join(', ')}.`, 'good', getItem(g.blueprint ?? g.items![0].itemId).icon);
      } }
    if (id === 'm_13') toast('Juramento cumplido. Ulric descansa, y el fuego del Bastión se apaga.', 'good');
    // 21/12 (progresión): al terminar ciertos capítulos, un mercader te presenta a otro
    // 22/12: con ventana propia (VendorIntro.tsx); su mini tutorial sale al cerrarla
    { const intros = newIntros(p, state.profile!);
      if (dev.skipMinis) for (const [by, nv] of intros) toast(`${VENDORS[by].name} te ha presentado a ${VENDORS[nv].name}. Ya puedes visitarlo en el Bastión.`, 'good');
      else if (intros.length) set({ vendorIntros: [...state.vendorIntros, ...intros] }); }
    sfx('victory');
    // 20/12: la recompensa se enseña en una tarjeta (Misiones); fuera de ella, el aviso de siempre
    const cx0 = questCraftXp(def);
    if (!bus.has('quest-claimed')) toast(`Misión completada: +${def.reward.gold} oro, +${def.reward.xp} XP${def.reward.rep ? `, +${def.reward.rep} de reputación` : ''}`, 'good');
    else bus.emit('quest-claimed', { id, craft: cx0?.craft, xp: cx0?.xp });
    if (xp.levelsGained) toast('¡Subes de nivel!', 'good');
    if (rankOf(after) > rankOf(before)) {
      toast(`${VENDORS[def.vendor].name} te considera ahora «${REP_RANKS[rankOf(after)].name}»: ${Math.round(REP_RANKS[rankOf(after)].discount * 100)}% de descuento y ${RANK_PERK[rankOf(after)]}.`, 'good');
      actions.tutorialEvent('bastion:rank-up');
    }
  },
  backToLobby() {
    set({ screen: 'lobby', summary: null });
    // 20/12 (misiones, fase 6): aviso cuando los tablones de encargos se acaban de renovar
    const runs = state.profile?.questRuns ?? 0;
    if (runs > 0 && runs % QUEST_REFRESH_RUNS === 0) toast('Los mercaderes tienen encargos nuevos en Misiones.', 'info');
    // Seguro: al volver al Bastión con piezas reforjadas esperando, un aviso con quién las tiene
    const rf = state.profile?.reforged ?? [];
    if (rf.length) {
      const who = [...new Set(rf.map((r) => VENDORS[r.vendor].name))];
      toast(`${who.join(' y ')} ${who.length > 1 ? 'te han' : 'te ha'} reforjado ${rf.length === 1 ? 'una pieza' : `${rf.length} piezas`}. Pasa a recogerla${rf.length === 1 ? '' : 's'}.`, 'good');
    }
  },

  // ── Seguro de equipo por bajada ──
  /** Recoge las piezas reforjadas de un mercader (una o todas). */
  collectReforged(vendor: VendorId, uid?: string) {
    const p = state.profile;
    if (!p) return;
    const r = collectReforged(p, vendor, uid);
    if (!r.taken) return invError('No te cabe: haz sitio en la mochila o en el almacén.');
    sfx('pickup');
    set({ profile: r.profile });
    toast(r.left ? `Recoges ${r.taken}. Te quedan ${r.left}: haz sitio.` : r.taken === 1 ? 'Recoges la pieza reforjada.' : `Recoges ${r.taken} piezas reforjadas.`, 'good');
    void saveNow();
  },
  /** Ranuras marcadas para asegurar en la próxima bajada (se recuerdan). */
  setInsurePlan(slots: EquipSlot[]) {
    const p = state.profile;
    if (p) set({ profile: { ...p, insurePlan: slots } });
  },
  /** 11/12 (B07): quita el seguro de una pieza (puesta o no) y devuelve lo pagado. */
  refundInsuranceUid(uid: string) {
    const p = state.profile; if (!p) return;
    const r = refundInsurance(p, [uid]);
    if (!r.ok) { toast(r.error, 'danger'); return; }
    set({ profile: r.profile }); void saveNow();
    if (r.back) toast(`Te devuelven ${r.back} de oro del seguro.`, 'good');
  },
  /** 04/12: compra o devuelve el seguro de unas ranuras al momento. */
  insureNow(slots: EquipSlot[], on: boolean) {
    const p = state.profile; if (!p) return;
    const r = on ? buyInsurance(p, slots) : refundInsurance(p, slots.map((sl) => p.equipment[sl]?.uid).filter((x): x is string => !!x));
    if (!r.ok) { toast(r.error, 'danger'); return; }
    set({ profile: r.profile }); void saveNow();
  },
  setClassAsk(on: boolean) {
    const p = state.profile;
    if (p) set({ profile: { ...p, classAsk: on } });
  },
  setHealAsk(on: boolean) {
    const p = state.profile;
    if (p) set({ profile: { ...p, healAsk: on } });
  },
  setInsureAsk(on: boolean) {
    const p = state.profile;
    if (p) set({ profile: { ...p, insureAsk: on } });
  },
  ...expeditionActions,
  ...combatActions,
  ...medicalActions,
};

/** Los parámetros de la URL se leen una sola vez (exposeDebug se llama al montar varias pantallas). */
let urlFlagsRead = false;

export function exposeDebug(extra: Record<string, unknown> = {}) {
  if (DEBUG) {
    // En las pruebas, poner `profile.gold` a mano deja ese oro en monedas de verdad en el almacén (el oro es físico)
    const debugSet = (patch: Partial<GameState>) => {
      const pr = patch.profile;
      if (pr && pr.gold !== gridGold(pr.stash)) patch = { ...patch, profile: setGoldExactly(pr, pr.gold) };
      set(patch);
    };
    (window as unknown as Record<string, unknown>).__GRAVEVOW__ = { getState, getSave, actions, dev, setState: debugSet, ...extra };
    // Aliados (13/11): ?debug&ally=bram (entras con ese contrato) &captive=tobias (prisionero en el mapa) &kael=N (Kael sale, con N puntos de traición)
    const q = new URLSearchParams(window.location.search);
    if (urlFlagsRead) return;
    urlFlagsRead = true;
    if (q.get('ally')) dev.forceContract = q.get('ally');
    if (q.get('captive')) dev.forceCaptive = q.get('captive');
    if (q.has('kael')) { dev.forceKael = true; dev.kaelTrustOnEnter = Number(q.get('kael')) || 0; }
  }
}
