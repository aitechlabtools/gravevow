import { Tri } from './kit/Tri';
import { useLayout } from '../../config/ui';
import { HEAL_POTIONS, POTION_SHORT, resourcePotions } from '../../core/quickPotion';
import { potionAmount, resourcePotionAmount } from '../../config/progression';
import { FullscreenButton } from './FullscreenButton';
import { buffLine } from '../../core/foodBuffs';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { g, className } from '../../core/gender';
import { actions, useGame } from '../state/store';
import { potionBlock, bombPreview, cooldownLeft, currentActor, fleeChance, intentDamage, opponents, readIntents, type Combatant, type CombatEvent } from '../../core/combat';
import { getMove } from '../../core/data/intents';
import { DEFEND_TELEGRAPHED } from '../../config/intents';
import { getSkill } from '../../core/data/skills';
import { combatLoadout } from '../../core/loadout';
import { getItem } from '../../core/data/items';
import { CLASSES } from '../../core/data/classes';
import { STATUSES } from '../../core/statuses';
import { BOMBS, BOMB_DMG_NAME } from '../../config/bombs';
const BOMB_ORDER = ['nail_bomb', 'pitch_flask', 'silver_shrapnel', 'sulfur_flask'];
import { countItem } from '../../core/inventory';
import { wornSkin } from '../../core/skins';
import { allyBackUrl, heroBackUrl, monsterUrl, FLYER_SPECS, uniqueHeight, uniqueUrl, UNIQUE_BEASTS, UNIQUE_SEQ, iconUrl, dangerSkullUrl, riskMarkUrl } from '../../shared/art';
import type { Appearance, ClassId, Equipment } from '../../core/types';
import { Fondo, salaDe, subzonaDe } from './combatZones';
import { getEnemy } from '../../core/data/enemies';
import { Bar, ItemIcon } from './inventory';
import { BodyFigure } from './BodyFigure';
import { HeroBust } from './common';
import { DungeonStatus } from './DungeonScreen';
import { LevelBadge } from './kit/LevelBadge';
import { TREATMENT_ITEM } from '../state/medicalActions';
import { bestTreatment, lockedHp, painfulRegions, REGIONS, regionMaxes, treatError, TREATMENT_NAME, urgencies, type Treatment } from '../../core/anatomy';
import { REGION_NAME, type Region } from '../../config/anatomy';

import { sfx } from '../audio';
import { ActionIcon, skillSlot, useLongPress, FX_COLOR as FX_COLORS, type Slot } from './combatActions';

const FX_COLOR = FX_COLORS;
const RANGED = new Set(['fire', 'frost', 'dark', 'holy']);

interface Float { id: number; targetId: string; text: string; color: string }

/** Casillas por página en la mochila de combate (3 × 2): todas las curas a la vista. */
const BAG_PAGE = 6;

export function CombatScreen() {
  const combat = useGame((s) => s.combat)!;
  const expedition = useGame((s) => s.expedition);
  const suspended = useGame((s) => s.suspended);
  const profile = useGame((s) => s.profile)!;
  const cs = combat.state;
  const actor = currentActor(cs);
  const playerTurn = actor?.control === 'player';
  const [target, setTarget] = useState<string | null>(null);
  const [floats, setFloats] = useState<Float[]>([]);
  const [anim, setAnim] = useState<{ step: number; actorId: string | null; hit: Set<string>; fx: string | null; fromLeft: boolean }>({ step: 0, actorId: null, hit: new Set(), fx: null, fromLeft: true });
  const floatId = useRef(0);
  // Panel de heridas y necesidades en combate (fase 8): curar, comer o beber gasta el turno
  const [bodyOpen, setBodyOpen] = useState(false);
  const acted = useRef(false);
  useEffect(() => { if (acted.current) { acted.current = false; setBodyOpen(false); } }, [cs.log.length]);

  const sideA = cs.combatants.filter((c) => c.side === 'A');
  const sideB = cs.combatants.filter((c) => c.side === 'B');
  const player = cs.combatants.find((c) => c.control === 'player')!;
  const foes = opponents(cs, player);
  const tgt = foes.find((f) => f.id === target) ?? foes[0];

  // Animaciones y sonidos a partir de los eventos del último paso
  useEffect(() => {
    if (cs.step === 0 || cs.step === anim.step) return;
    const evs: CombatEvent[] = cs.events;
    const act = evs.find((e) => e.type === 'action') as Extract<CombatEvent, { type: 'action' }> | undefined;
    const hit = new Set<string>();
    const nf: Float[] = [];
    let anyCrit = false, anyDmg = false, anyMiss = false;
    for (const e of evs) {
      if (e.type === 'damage') {
        if (e.source === 'hit') hit.add(e.targetId);
        anyDmg = true;
        anyCrit ||= e.crit;
        nf.push({ id: ++floatId.current, targetId: e.targetId, text: `${e.crit ? '¡' : ''}-${e.amount}${e.crit ? '!' : ''}`, color: e.status ? STATUSES[e.status].color : e.crit ? '#f8dc7a' : '#ff6a5a' });
      } else if (e.type === 'heal' && e.amount > 0) nf.push({ id: ++floatId.current, targetId: e.targetId, text: `+${e.amount}`, color: '#5fd19a' });
      else if (e.type === 'mana' && e.amount > 0) nf.push({ id: ++floatId.current, targetId: e.targetId, text: `+${e.amount}`, color: '#6fa8ff' });
      else if (e.type === 'miss') { anyMiss = true; nf.push({ id: ++floatId.current, targetId: e.targetId, text: 'Esquiva', color: '#d9d3c1' }); }
      else if (e.type === 'status' && e.applied) nf.push({ id: ++floatId.current, targetId: e.targetId, text: STATUSES[e.status].name, color: STATUSES[e.status].color });
      else if (e.type === 'mana' && e.amount < 0) nf.push({ id: ++floatId.current, targetId: e.targetId, text: `${e.amount}`, color: '#6fa8ff' });
      else if (e.type === 'intent') nf.push({ id: ++floatId.current, targetId: e.actorId, text: e.broken ? '¡Interrumpido!' : e.label === 'Se recupera' || e.label.startsWith('Fase') ? e.label : `⚠ ${e.label}`, color: e.broken ? '#5fd19a' : '#f8dc7a' });
      else if (e.type === 'skip') nf.push({ id: ++floatId.current, targetId: e.actorId, text: 'Pierde el turno', color: STATUSES[e.status].color });
    }
    const actorC = act ? cs.combatants.find((c) => c.id === act.actorId) : null;
    setAnim({ step: cs.step, actorId: act?.actorId ?? null, hit, fx: act && RANGED.has(act.fx) ? act.fx : null, fromLeft: actorC?.side === 'A' });
    // La pose de golpe y la de ataque duran un momento: si no, el personaje se quedaba rojo hasta el turno siguiente.
    const step = cs.step;
    setTimeout(() => setAnim((a) => (a.step === step ? { ...a, actorId: null, hit: new Set() } : a)), 650);
    setFloats((f) => [...f, ...nf]);
    const ids = new Set(nf.map((x) => x.id));
    setTimeout(() => setFloats((f) => f.filter((x) => !ids.has(x.id))), 1150);
    if (act?.fx === 'fire') sfx('fire');
    else if (act?.fx === 'frost') sfx('frost');
    else if (act?.fx === 'dark' || act?.fx === 'holy') sfx('magic');
    else if (act?.fx === 'item') sfx('heal');
    else if (act?.fx === 'shield' || act?.fx === 'defend') sfx('equip');
    if (anyCrit) setTimeout(() => sfx('crit'), 120);
    else if (anyDmg) setTimeout(() => sfx('hit'), 120);
    else if (anyMiss) sfx('miss');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cs.step]);

  // Turnos de la IA con un ritmo legible
  useEffect(() => {
    if (cs.outcome || !actor || actor.control === 'player' || suspended) return; // 24/12: con el aviso de girar el móvil, nadie ataca
    const t = setTimeout(() => actions.combatAI(), 950);
    return () => clearTimeout(t);
  }, [cs.step, cs.outcome, actor, suspended]);



  // Barra D: Atacar · Ataque especial · Habilidad · Mochila y Huir. «Ataque especial» y «Mochila» se abren en el mismo sitio.
  const [menu, setMenu] = useState<'main' | 'special' | 'bag'>('main');
  const [page, setPage] = useState(0);
  const [focus, setFocus] = useState(0);
  useEffect(() => { setMenu('main'); setPage(0); setFocus(0); }, [cs.step]);

  const doAttack = () => tgt && actions.combatAct({ type: 'attack', targetId: tgt.id });
  const doSkill = (id: string) => actions.combatAct({ type: 'skill', skillId: id, targetId: getSkill(id).target === 'enemy' ? tgt?.id : undefined });

  const myRes = CLASSES[profile.character.classId].resource;
  // 24/12: todas las curas que lleves, leídas de su ficha: vida, recurso de tu clase, antídoto; después heridas, comida y bombas
  const has = (id: string) => !!expedition && countItem(expedition.backpack, id) > 0;
  const usableItems = [...HEAL_POTIONS, ...resourcePotions(myRes), 'antidote'].filter(has);
  // Comer o beber en combate también va por la Mochila (gasta el turno); ya no hay botones en el panel de necesidades
  if (expedition) for (const st of expedition.backpack) { const u = st ? getItem(st.itemId).use : null; if (st && u?.kind === 'need' && !u.dish && !usableItems.includes(st.itemId)) usableItems.push(st.itemId); }
  const kit = combatLoadout(profile.character.classId, expedition?.equipment ?? profile.equipment, profile.classSkills.equipped);
  const res = player.resourceName;
  const twoHanded = kit.left.skills.length === 0;
  // Arriba los 2 de la mano derecha (rojo); abajo los 2 de la izquierda (azul). Un arma a dos manos llena los 4.
  const specialIds = twoHanded ? kit.right.skills.slice(0, 4) : [...kit.right.skills.slice(0, 2), ...kit.left.skills.slice(0, 2)];
  const specials: (Slot & { hand: 'right' | 'left'; cd: number })[] = specialIds.filter((id) => player.skills.includes(id)).map((id, i) => {
    const hand = twoHanded || i < 2 ? 'right' : 'left';
    return { ...skillSlot(id, String(i + 1), hand === 'right' ? 'weapon' : 'offhand', hand === 'right' ? `Mano derecha · ${kit.right.label}` : `Mano izquierda · ${kit.left.label}`, player, () => doSkill(id)), hand, cd: cooldownLeft(player, id) };
  });
  const ready = specials.filter((x) => !x.disabled).length;
  const waiting = specials.filter((x) => x.cd > 0).length;
  const classSlot = player.skills.includes(kit.classSkill) ? skillSlot(kit.classSkill, '3', 'class', className(profile.character.classId, profile.character.appearance.sex), player, () => doSkill(kit.classSkill)) : null;
  const classCd = classSlot ? cooldownLeft(player, kit.classSkill) : 0;
  const phone = useLayout() === 'phone'; // en el móvil no cabe la unidad: el nombre ya la dice
  const cureText = (id: string) => { const u = getItem(id).use; return u?.kind === 'heal' ? ` · +${potionAmount(u.amount, player.stats.maxHp)}${phone ? '' : ' vida'}` : u?.kind === 'mana' ? ` · +${resourcePotionAmount(u.amount, player.stats.maxMp)}${phone ? '' : ` ${res.toLowerCase()}`}` : ''; };
  // 25/12: si no haría nada, sale apagada y la ficha dice por qué (como una habilidad en recarga)
  const cureBlock = (id: string) => { const u = getItem(id).use, reason = (u && potionBlock(player, u)) || undefined; return { disabled: !!reason, reason }; };
  const bagEntries: Slot[] = usableItems.map((id) => ({
    id, key: '', name: getItem(id).name, short: POTION_SHORT[id], fx: 'bag', source: 'basic' as const, sourceLabel: `x${countItem(expedition!.backpack, id)}${cureText(id)}`, cost: 0, ...cureBlock(id),
    // Comida y bebida (12/12): pasan por «comer» para pedir confirmación si reemplazan un beneficio
    desc: [getItem(id).description, buffLine(id)].filter(Boolean).join(' '), lines: [], onUse: () => (getItem(id).use?.kind === 'need' ? actions.eatItem(id) : actions.combatAct({ type: 'item', itemId: id })), testId: `use-${id}`, itemId: id,
  }));
  const cures = bagEntries.splice(0, usableItems.filter((id) => getItem(id).use?.kind !== 'need').length);
  // Bombas y frascos: al enemigo marcado (o a todos); la ficha dice el daño esperado y el estado. Gastan el turno.
  for (const id of BOMB_ORDER) {
    if (!expedition || !tgt || countItem(expedition.backpack, id) <= 0) continue;
    const b = BOMBS[(getItem(id).use as { bomb: string }).bomb];
    const hits = b.target === 'all' ? foes : [tgt];
    const exp = hits.map((f) => `${f.name}: ~${bombPreview(player, f, b)}`).join(' · ');
    const st = b.status ? ` ${b.status.chance < 1 ? `${Math.round(b.status.chance * 100)} % de ` : ''}${STATUSES[b.status.id].name.toLowerCase()} ${b.status.turns} turno${b.status.turns > 1 ? 's' : ''}.` : '';
    bagEntries.push({
      id, key: '', name: getItem(id).name, fx: 'bag', source: 'basic' as const, sourceLabel: `${b.target === 'all' ? 'A todos' : `A ${tgt.name}`} · x${countItem(expedition.backpack, id)}`, cost: 0, disabled: false,
      desc: `${b.target === 'all' ? 'Alcanza a todos los enemigos' : `Alcanza a ${tgt.name}`}. Daño ${BOMB_DMG_NAME[b.dmg]} esperado: ${exp}.${st}${b.undeadMult ? ` ×${b.undeadMult} contra no muertos.` : ''} No se esquiva. Gasta el turno.`,
      lines: [], onUse: () => actions.combatAct({ type: 'item', itemId: id, targetId: tgt.id }), testId: `use-${id}`, itemId: id,
    });
  }
  // Tratamientos: uno por herida que tenga remedio en la mochila, con la región a la vista antes de gastarlo (gasta el turno)
  if (player.body && expedition) {
    const have = (t: Treatment) => countItem(expedition.backpack, TREATMENT_ITEM[t]) > 0;
    if (painfulRegions(player.body).length && !player.body.painFree && have('painkiller')) {
      bagEntries.unshift({
        id: 'painkiller', key: '', name: 'Analgésico', fx: 'bag', source: 'basic' as const, sourceLabel: `Dolor · x${countItem(expedition.backpack, 'painkiller')}`, cost: 0, disabled: false,
        desc: getItem('painkiller').description, lines: [], onUse: () => actions.combatAct({ type: 'item', itemId: 'painkiller' }), testId: 'treat-painkiller', itemId: 'painkiller',
      });
    }
    // Cirugía: dos turnos tuyos; si te golpean entre medias, se pierde
    if (have('surgery') && !player.surgery) for (const r of REGIONS.filter((x) => !treatError(player.body!, 'surgery', x))) {
      bagEntries.push({
        id: `surgery:${r}`, key: '', name: 'Cirugía', fx: 'bag', source: 'basic' as const, sourceLabel: `${REGION_NAME[r]} · 2 turnos`, cost: 0, disabled: false,
        desc: `${getItem('surgery_kit').description} Si te golpean antes de tu próximo turno, el equipo se pierde.`, lines: [], onUse: () => actions.combatAct({ type: 'item', itemId: 'surgery_kit', region: r }), testId: `treat-surgery-${r}`, itemId: 'surgery_kit',
      });
    }
    for (const u of urgencies(player.body)) {
      if (u.need === 'disabled') continue;
      const t = bestTreatment(player.body, u, have);
      if (!t) continue;
      const itemId = TREATMENT_ITEM[t];
      bagEntries.unshift({
        id: `${itemId}:${u.region}`, key: '', name: TREATMENT_NAME[t], fx: 'bag', source: 'basic' as const,
        sourceLabel: `${REGION_NAME[u.region]} · x${countItem(expedition.backpack, itemId)}`, cost: 0, disabled: false, desc: getItem(itemId).description, lines: [],
        onUse: () => actions.combatAct({ type: 'item', itemId, region: u.region }), testId: `treat-${t}-${u.region}`, itemId,
      });
    }
  }
  bagEntries.unshift(...cures);
  const pages = Math.max(1, Math.ceil(bagEntries.length / BAG_PAGE));
  const shownBag = bagEntries.slice(page * BAG_PAGE, (page + 1) * BAG_PAGE);
  const list: Slot[] = menu === 'special' ? specials : shownBag;
  const focused = list[focus] ?? list[0];
  const tutorialRun = useGame((x) => !!x.tutorial);
  const fleeTxt = tutorialRun ? 'Aquí no hay a dónde huir' : cs.canFlee ? `${Math.round(fleeChance(player, foes) * 100)} %` : combat.kind.startsWith('betrayal') ? 'A muerte' : 'Imposible';
  const openSpecial = () => { setMenu('special'); setFocus(0); };
  const openBag = () => { setMenu('bag'); setPage(0); setFocus(0); };
  // Ataque anunciado contra ti: la Guardia se marca y dice cuánto ahorra
  const threat = cs.outcome ? null : readIntents(cs, player).threat;
  const threatDmg = threat ? intentDamage(threat, player) : 0;
  const guardTxt = threat ? `≈${threatDmg} → ≈${Math.max(1, Math.round(threatDmg * 0.5 * DEFEND_TELEGRAPHED))}` : 'Mitad de daño';
  const mainCmds: { label: string; sub: string; color: string; icon: string; onUse: () => void; testId: string; disabled: boolean; alert?: boolean }[] = [
    { label: 'Atacar', sub: `${player.basicAttack.name} · sin coste`, color: '#ff6a5a', icon: player.basicAttack.fx ?? 'slash', onUse: doAttack, testId: 'act-attack', disabled: false },
    { label: 'Ataque especial', sub: specials.length ? `${ready} listo${ready === 1 ? '' : 's'}${waiting ? ` · ${waiting} en recarga` : ''}` : 'Ninguno', color: '#a56bff', icon: specials[0]?.fx ?? 'slash', onUse: openSpecial, testId: 'act-special', disabled: !specials.length },
    { label: classSlot?.name ?? 'Habilidad', sub: !classSlot ? '—' : classCd ? `Recarga: ${classCd} turno${classCd > 1 ? 's' : ''}` : classSlot.cost ? `${classSlot.cost} ${res.toLowerCase()}` : 'sin coste', color: '#e8b33a', icon: classSlot?.fx ?? 'holy', onUse: () => classSlot && !classSlot.disabled && classSlot.onUse(), testId: 'act-class', disabled: !classSlot || classSlot.disabled },
    // Guardia (Fase 8): la respuesta de cualquier clase a un ataque anunciado
    { label: 'Guardia', sub: guardTxt, color: '#5aa0ff', icon: 'shield', onUse: () => actions.combatAct({ type: 'defend' }), testId: 'act-guard', disabled: false, alert: !!threat },
    { label: 'Mochila', sub: bagEntries.length ? `${bagEntries.length} usable${bagEntries.length > 1 ? 's' : ''}` : 'Nada', color: '#8c8693', icon: 'bag', onUse: openBag, testId: 'act-bag', disabled: !bagEntries.length },
    { label: 'Huir', sub: fleeTxt, color: '#8c8693', icon: 'flee', onUse: () => actions.combatAct({ type: 'flee' }), testId: 'act-flee', disabled: !cs.canFlee },
  ];
  // Cirugía a medias: el primer botón la termina (cualquier otra acción la abandona y el equipo se pierde)
  if (player.surgery) mainCmds[0] = { label: 'Terminar cirugía', sub: `2 de 2 · ${REGION_NAME[player.surgery.region]}`, color: '#7fd65a', icon: 'holy', onUse: () => actions.combatAct({ type: 'surgery' }), testId: 'act-surgery', disabled: false };
  // Coste de la habilidad señalada (ratón, teclado o mantener pulsado): se marca en la barra de recurso
  const spendPreview = !playerTurn || cs.outcome ? 0 : menu === 'special' ? (focused?.itemId ? 0 : (focused as { cd?: number } | undefined)?.cd ? 0 : focused?.cost ?? 0) : menu === 'main' && focus === 2 && classSlot && !classCd ? classSlot.cost : 0;
  const useEntry = (e: Slot | undefined) => { if (e && !e.disabled) e.onUse(); };
  const back = () => { setMenu('main'); setFocus(menu === 'special' ? 1 : 3); };
  const nextPage = () => { setPage((p) => (p + 1) % pages); setFocus(0); };

  // Teclado: 1-5 en la barra; dentro de un submenú 1-4, Esc vuelve y Tab pasa de página (Mochila)
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (cs.outcome) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); actions.closeCombat(); }
        return;
      }
      if (!playerTurn) return;
      const n = Number(e.key);
      // Tab cambia de objetivo cuando hay dos enemigos (en la Mochila pasa de página)
      if (e.key === 'Tab' && menu !== 'bag' && foes.length > 1) { e.preventDefault(); const i = foes.findIndex((f) => f.id === tgt?.id); setTarget(foes[(i + 1) % foes.length].id); return; }
      if (menu === 'main') {
        if (n >= 1 && n <= 6) { e.preventDefault(); const c = mainCmds[n - 1]; if (!c.disabled) c.onUse(); }
        return;
      }
      if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); back(); return; }
      if (e.key === 'Tab' && menu === 'bag' && pages > 1) { e.preventDefault(); nextPage(); return; }
      if (n >= 1 && n <= list.length) { e.preventDefault(); useEntry(list[n - 1]); return; }
      if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key) && list.length) { e.preventDefault(); setFocus((f) => (f + (e.key === 'ArrowDown' || e.key === 'ArrowUp' ? 2 : 1)) % list.length); }
      if (e.key === 'Enter') { e.preventDefault(); useEntry(focused); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  // Escena
  const room = useGame((s) => s.hud.room);
  const dzone = useGame((s) => s.dungeon?.zone);
  const dsub = useGame((s) => s.dungeon?.subzone);
  // 26/12 (g438): el fondo es la sala en la que estás, vista de frente
  const fsub = subzonaDe(dsub, dzone), fsala = salaDe(fsub, room || '', foes.some((f) => f.boss));
  const allies = sideA.filter((c) => c.control !== 'player');
  const playerX = allies.length > 1 ? 19 : allies.length ? 22 : 27;
  const lastLines = cs.log.slice(-2);
  // Los avisos no tapan el combate: el último sale como una línea más del registro
  const note = useGame((s) => s.toasts[s.toasts.length - 1]);

  return (
    <div className="absolute inset-0 z-40 flex flex-col fade-in bg-void" data-testid="combat">
      <div className="relative flex-1 min-h-0 overflow-hidden combat-stage">
        <Fondo sub={fsub} sala={fsala} />
        {/* Pantalla completa también en combate (la pantalla de combate tapa el HUD de la mazmorra) */}
        <div className="absolute z-20" style={{ top: 'max(8px, env(safe-area-inset-top))', right: 'max(8px, env(safe-area-inset-right))' }}><FullscreenButton /></div>
        {anim.fx && <div key={`p${anim.step}`} className={`proj absolute w-5 h-5 rounded-full ${anim.fromLeft ? 'proj-up' : 'proj-down'}`} style={{ background: FX_COLOR[anim.fx], boxShadow: `0 0 24px 8px ${FX_COLOR[anim.fx]}` }} />}

        {/* Enemigos al fondo; tu grupo en primer plano */}
        {sideB.map((c, i) => {
          const x = 75 + (i - (sideB.length - 1) / 2) * 16;
          const fly = c.sprite in FLYER_SPECS;
          const elite = !!(c.ref && c.ref !== 'rival' && c.ref !== 'merc' && getEnemy(c.ref).elite);
          const uh = uniqueHeight(c.sprite); // 20/12: las criaturas con dibujo propio, a su tamaño
          const h = c.boss ? 45 : fly ? 20 : uh ? Math.round(((elite ? 42 : 38) * uh) / 26) : c.sprite === 'rat' ? 15 : c.sprite === 'hound' ? 24 : c.sprite === 'imp' ? 30 : elite ? 42 : 38;
          return <StageFighter key={c.id} c={c} x={x} bottom={fly && c.hp > 0 ? 52 : 41} h={h} shadowW={c.boss ? 15 : 11} shadowBottom={fly && c.hp > 0 ? 39 : 41.5} flip anim={anim} floats={floats}
            active={actor?.id === c.id} selectable={playerTurn && c.hp > 0 && sideB.length > 1} selected={tgt?.id === c.id && sideB.length > 1} onSelect={() => setTarget(c.id)} fly={fly} />;
        })}
        {allies.map((c, i) => <StageFighter key={c.id} c={c} x={allies.length > 1 ? 36 + i * 13 : 39} bottom={allies.length > 1 ? 11 - i * 3 : 9} h={allies.length > 1 ? 37 : 40} shadowW={allies.length > 1 ? 11 : 12} shadowBottom={allies.length > 1 ? 11.5 - i * 3 : 9.5} anim={anim} floats={floats} active={actor?.id === c.id} dim />)}
        <StageFighter c={player} x={playerX} bottom={4.5} h={52} shadowW={17} shadowBottom={5} anim={anim} floats={floats} active={actor?.id === player.id} hero={{ classId: profile.character.classId, appearance: profile.character.appearance, equipment: expedition?.equipment ?? profile.equipment, skin: wornSkin(profile) }} />

        {/* Fichas (24/11): enemigos arriba a la izquierda; tu grupo abajo a la derecha, sobre los botones */}
        <div className="cb-foes">
          {sideB.map((c) => <FoeCard key={c.id} c={c} intent={intentLine(c, cs.combatants)} target={foes.length > 1 && c.hp > 0 ? { on: tgt?.id === c.id, pick: () => setTarget(c.id) } : undefined} />)}
        </div>
        <div className="cb-party">
          {allies.length > 0 && <div className="cb-allies">{allies.map((c) => <AllyStrip key={c.id} c={c} />)}</div>}
          <HeroCard c={player} level={profile.character.level} spend={spendPreview} onBody={player.body && !combat.state.outcome ? () => setBodyOpen(true) : undefined} />
        </div>
      </div>

      {/* Barra inferior: mensaje (o ficha) + órdenes */}
      <div className="combat-bar grid grid-cols-[1fr_minmax(0,1.15fr)] gap-2.5 p-2.5 border-t-2 border-[#6b4a12] bg-[#0b0a0f]" data-testid="combat-actions">
        {cs.outcome ? (
          <div className="col-span-2 panel p-4"><Result /></div>
        ) : (
          <>
            <div className="panel px-4 py-3 font-body text-lg md:text-xl leading-snug overflow-hidden" data-testid="combat-log" aria-live="polite">
              {menu !== 'main' && playerTurn && focused ? (
                <EntryInfo e={focused} res={res} />
              ) : (
                <>
                  {lastLines.map((l, i) => <div key={cs.log.length - 2 + i} className={i === lastLines.length - 1 ? 'text-parchment' : 'text-stone-400'}>{g(l)}</div>)}
                  {!playerTurn && <div className="text-stone-400 italic">{actor ? `${actor.name} está actuando…` : '…'}</div>}
                  {note && <div className="combat-note" data-testid="combat-note">{note.icon && <img src={iconUrl(note.icon, 2)} width={20} height={20} className="pixelated" alt="" />}<span>{note.text}</span></div>}
                </>
              )}
            </div>
            <div className={`cmdgrid ${menu !== 'main' && playerTurn ? `sub ${menu === 'bag' ? 'is-bag' : ''}` : 'main'}`} data-testid={!playerTurn || menu === 'main' ? 'main-menu' : menu === 'special' ? 'special-menu' : 'bag-menu'}>
              {!playerTurn || menu === 'main' ? (
                <>
                  {mainCmds.slice(0, 2).map((c, i) => <Cmd key={c.testId} k={i + 1} label={c.label} sub={c.sub} color={c.color} icon={c.icon} disabled={!playerTurn || c.disabled} testId={c.testId} onClick={c.onUse} on={playerTurn && i === focus} onHover={() => setFocus(i)} />)}
                  {/* Abajo, cada mitad partida en dos: Grito | Guardia y Mochila | Huir */}
                  {[[2, 3], [4, 5]].map((pair) => (
                    <div key={pair.join()} className="cmdpair">
                      {pair.map((i) => { const c = mainCmds[i]; return <Cmd key={c.testId} k={i + 1} label={c.label} sub={c.sub} color={c.color} icon={c.icon} disabled={!playerTurn || c.disabled} testId={c.testId} onClick={c.onUse} on={playerTurn && (i === focus || !!c.alert)} alert={playerTurn && c.alert} onHover={() => setFocus(i)} half />; })}
                    </div>
                  ))}
                </>
              ) : (
                <>
                  <div className="cmdback">
                    <button className="cmd back" style={{ ['--c' as string]: '#8c8693' }} onClick={back} data-testid="btn-menu-back"><Tri dir="left" solo /><span className="cmd-label">Volver</span><kbd>Esc</kbd></button>
                    {menu === 'bag' && pages > 1 && <button className="cmd back" style={{ ['--c' as string]: '#e8b33a' }} onClick={nextPage} data-testid="btn-page-next"><span className="cmd-label">{page + 1} / {pages}<Tri /></span><span className="text-[12px] opacity-65">Página</span><kbd>Tab</kbd></button>}
                  </div>
                  {list.map((e, i) => (
                    <Cmd key={e.id} k={i + 1} label={e.short ?? e.name} sub={e.itemId ? e.sourceLabel ?? '' : e.cost ? `${e.cost} ${res.toLowerCase()}` : 'sin coste'}
                      color={e.itemId ? '#e8b33a' : (e as { hand?: string }).hand === 'left' ? '#5aa0ff' : '#ff6a5a'} icon={e.fx} itemId={e.itemId}
                      cd={(e as { cd?: number }).cd} disabled={e.disabled} testId={e.testId} on={i === focus} onHover={() => setFocus(i)}
                      onLong={() => setFocus(i)} onClick={() => useEntry(e)} />
                  ))}
                </>
              )}
            </div>
          </>
        )}
      </div>
      {/* 11/12: la misma ventana de Estado que en la mazmorra (avisos, cuerpo, necesidades y mochila); curar gasta el turno */}
      {bodyOpen && player.body && expedition && (
        <DungeonStatus combat={{ body: player.body, canAct: playerTurn, onClose: () => setBodyOpen(false),
          onUse: (id, r) => { acted.current = true; setBodyOpen(false); actions.combatAct({ type: 'item', itemId: id, region: r }); } }} />
      )}
    </div>
  );
}

const SRC_COLOR: Record<string, string> = { basic: '#d9d3c1', class: '#e8b33a', weapon: '#a56bff', offhand: '#8fa8c8' };

function Cmd({ k, label, sub, color, icon, itemId, disabled, on, onClick, onHover, onLong, testId, half, cd, alert }: { k: number; label: string; sub: string; color: string; icon: string; itemId?: string; disabled?: boolean; on?: boolean; onClick?: () => void; onHover?: () => void; onLong?: () => void; testId: string; half?: boolean; cd?: number; alert?: boolean }) {
  const lp = useLongPress(() => onLong?.());
  return (
    <button className={`cmd ${on && !disabled ? 'on' : ''} ${half ? 'half' : ''} ${cd ? 'cd' : ''} ${alert ? 'cmd-alert' : ''}`} aria-disabled={disabled || undefined} style={{ ['--c' as string]: color }} disabled={disabled && !onLong} {...(onLong ? lp.handlers : {})}
      onClick={() => { if (lp.consume() || disabled) return; onClick?.(); }} onPointerEnter={(e) => { if (e.pointerType === 'mouse') onHover?.(); }} data-testid={testId}>
      <kbd>{k}</kbd>
      {itemId ? <ItemIcon itemId={itemId} size={24} /> : <ActionIcon fx={icon} size={24} color={color} />}
      <span className="flex flex-col leading-tight min-w-0"><span className="cmd-label">{label}</span><span className="cmd-sub">{cd ? `Recarga: ${cd} turno${cd > 1 ? 's' : ''}` : sub}</span></span>
      {cd ? <span className="cdturns" aria-label={`${cd === 1 ? 'Falta 1 turno' : `Faltan ${cd} turnos`}`}>{cd}</span> : null}
    </button>
  );
}

function EntryInfo({ e, res }: { e: Slot; res: string }) {
  return (
    <div className="flex flex-col gap-1 h-full" data-testid="entry-info">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-display text-parchment text-lg">{e.name}</span>
        <span className="font-pixel text-xs text-[#9cc3ff] whitespace-nowrap">{e.itemId ? e.sourceLabel : e.cost ? `${e.cost} ${res.toLowerCase()}` : 'sin coste'}</span>
      </div>
      {e.lines.length > 0 && <div className="font-pixel text-[12px]" style={{ color: SRC_COLOR[e.source] }}>{[e.sourceLabel && !e.itemId ? e.sourceLabel : '', ...e.lines].filter(Boolean).join(' · ')}</div>}
      <div className="text-base text-stone-200 leading-snug">{e.desc}</div>
      {e.reason && <div className="font-pixel text-xs text-[#ff7a6a]">{e.reason}</div>}
    </div>
  );
}

/** Lo que prepara un enemigo, en una línea: ataque, objetivo, región, daño esperado y qué hacer (Fase 8). */
function intentLine(c: Combatant, all: Combatant[]): { text: string; hint: string; short: string } | null {
  if (!c.intent || c.hp <= 0) return null;
  const mv = getMove(c.intent.move);
  const t = all.find((x) => x.id === c.intent!.targetId);
  const who = mv.aoe ? 'todos' : t?.control === 'player' ? 'ti' : t?.name.split(' ')[0] ?? '—';
  const dmg = mv.kind === 'strike' && t ? intentDamage(c, t) : 0;
  const when = c.intent.wait > 1 ? ` · en ${c.intent.wait} turnos` : '';
  const brk = mv.breakAt ? ` · ${c.intent.breaks} de ${mv.breakAt} para romperlo` : '';
  return {
    text: `⚠ ${mv.name} → ${who}${c.intent.region ? ` (${REGION_NAME[c.intent.region].toLowerCase()})` : ''}${dmg ? ` ≈${dmg}` : ''}`,
    hint: `${mv.hint}${when}${brk}`,
    // Móvil: solo el aviso, a quién va y el daño
    short: `⚠ ${who === 'ti' ? 'a ti' : who}${dmg ? ` ≈${dmg}` : ''}`,
  };
}

/** Ficha de un enemigo: nombre, vida, estados e intención. Con dos, tocarla lo marca como objetivo. */
function FoeCard({ c, target, intent }: { c: Combatant; target?: { on: boolean; pick: () => void }; intent?: { text: string; hint: string; short: string } | null }) {
  const exposed = (c.exposed ?? 0) > 0 && c.hp > 0;
  // 09/12: la misma calavera roja que sobre su cabeza en el mapa (muy fuerte para ti)
  // 25/12: tres niveles, con tu estado al empezar la pelea; con dos enemigos, los dos llevan la misma
  const danger = useGame((s) => s.combat?.danger);
  const dangerTip = danger === 'deadly' ? 'Mortal: tal como empezaste la pelea, lo normal es que pierdas' : 'Arriesgado: tal como empezaste la pelea, puede salir mal';
  const pick = target ? { role: 'button', tabIndex: -1, 'aria-pressed': target.on, onClick: target.pick } : {};
  return (
    <div className={`cb-card cb-foe ${c.boss ? 'boss' : ''} ${target?.on ? 'tgt' : ''} ${target ? 'pick' : ''} ${c.hp <= 0 ? 'dead' : ''}`} data-testid={`info-${c.id}`} {...pick}>
      <div className="cb-row">{c.level !== undefined && <LevelBadge level={c.level} boss={!!c.boss} className="cb-lvl" testId={`lvl-${c.id}`} />}<span className="cb-name">{target?.on && <span data-testid={`target-${c.id}`} aria-label="Objetivo" role="img" className="mr-1.5"><Tri solo /></span>}{danger && c.hp > 0 && <img src={danger === 'deadly' ? dangerSkullUrl(2) : riskMarkUrl(2)} width={22} height={22} className="pixelated cb-danger" alt={danger === 'deadly' ? 'Mortal' : 'Arriesgado'} title={dangerTip} data-testid={`danger-${c.id}`} data-danger={danger} />}{c.name}</span><b className="cb-num" data-testid={`hpnum-${c.id}`}>{c.hp}/{c.stats.maxHp}</b></div>
      <Bar value={c.hp} max={c.stats.maxHp} color="#c4283b" testId={`hp-${c.id}`} />
      {(c.statuses.length > 0 || intent || exposed || c.defending) && (
        <div className="cb-chips">
          {c.statuses.map((st) => <span key={st.id} className="chip" style={{ color: STATUSES[st.id].color, borderColor: STATUSES[st.id].color }} title={`${STATUSES[st.id].name}: ${STATUSES[st.id].description}`}>{STATUS_ICON[st.id] ?? '•'}<span className="cb-full"> {STATUSES[st.id].name}</span> {st.turns}</span>)}
          {c.defending && <span className="chip" style={{ color: '#d9d3c1', borderColor: '#8c8693' }} title="En guardia">⛨<span className="cb-full"> En guardia</span></span>}
          {exposed && <span className="chip" style={{ color: '#5fd19a', borderColor: '#5fd19a' }} data-testid={`exposed-${c.id}`} title="Expuesto: recibe más daño hasta que se recupere">✦<span className="cb-full"> Expuesto</span></span>}
          {intent && <span className="intent" data-testid={`intent-${c.id}`} title={`${intent.text} · ${intent.hint}`}><span className="cb-full"><b>{intent.text}</b><span className="opacity-80"> · {intent.hint}</span></span><b className="cb-short">{intent.short}</b></span>}
        </div>
      )}
    </div>
  );
}

/** Aliado: una tira fina con nombre y vida (no se pulsa). */
function AllyStrip({ c }: { c: Combatant }) {
  // 09/12: misma estructura que tu ficha (marco interior, busto en su caja), solo con nombre y vida.
  // 24/12 (BUG-11): en móvil va sin foto y a la izquierda de la tuya, para no tapar a los enemigos (.cb-allies en game.css)
  const unit = useFigureUnit();
  const side = unit * 10;
  return (
    <div className={`cb-card hero ally-card ${c.hp <= 0 ? 'dead' : ''}`} data-testid={`info-${c.id}`}>
      <span className="hud-bust cb-bust ally-bust-cb" style={{ ["--s" as string]: `${side + 4}px` }} aria-hidden>{/* 11/12: como el héroe, solo del pecho arriba (unos 9 píxeles del dibujo: cabeza y hombros) */}<img src={monsterUrl(c.sprite, Math.max(3, Math.floor(side / 9)))} style={{ top: -3 * Math.max(3, Math.floor(side / 9)) }} className="pixelated" alt="" draggable={false} /></span>
      <div className="cb-hero-info">
        <div className="cb-row"><span className="cb-name">{c.name.split(' ')[0]}</span></div>
        <div className="cb-bar"><Bar value={c.hp} max={c.stats.maxHp} color="#5fd19a" testId={`hp-${c.id}`} /><b className="cb-num" data-testid={`hpnum-${c.id}`}>{c.hp}/{c.stats.maxHp}</b></div>
      </div>
    </div>
  );
}

/** Tu ficha: el esqueleto de heridas (abre el menú) y la vida y el recurso. La zona que cambia parpadea. */
function HeroCard({ c, level, spend, onBody }: { c: Combatant; level: number; spend: number; onBody?: () => void }) {
  const unit = useFigureUnit();
  // 11/12: el busto mide lo mismo que el bloque de nivel + barras (de arriba del rombo a abajo de la barra de recurso)
  const infoRef = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState(unit * 13 + 4);
  useLayoutEffect(() => {
    const el = infoRef.current; if (!el) return;
    const fit = () => { const bars = el.querySelectorAll('.cb-bar .bar'); const last = bars[bars.length - 1]; const h = last ? Math.round(last.getBoundingClientRect().bottom - el.getBoundingClientRect().top) : Math.round(el.getBoundingClientRect().height); if (h > 0) setSide(h); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, []);
  const prev = useRef(c.body);
  const [flash, setFlash] = useState<Region[]>([]);
  useEffect(() => {
    const a = prev.current, b = c.body;
    prev.current = b;
    if (!a || !b || a === b) return;
    const changed = REGIONS.filter((r) => a.parts[r].hp !== b.parts[r].hp || a.parts[r].bleed !== b.parts[r].bleed || a.parts[r].fracture !== b.parts[r].fracture);
    if (!changed.length) return;
    setFlash(changed);
    const t = setTimeout(() => setFlash([]), 650);
    return () => clearTimeout(t);
  }, [c.body]);
  const imp = c.resourceName === 'Ímpetu';
  // 09/12: el marco del muñeco en rojo si hay alguna parte dañada
  const hurt = !!c.body && REGIONS.some((r) => c.body!.parts[r].bleed > 0 || c.body!.parts[r].fracture || c.body!.parts[r].hp < regionMaxes(c.body!.total)[r]);
  return (
    <div className="cb-card hero" data-testid={`info-${c.id}`}>
      {/* 09/12: como en la mazmorra: busto, rombo de nivel, nombre y barras; a la derecha, el muñeco del estado */}
      <span className="hud-bust cb-bust" style={{ width: side, height: side }} aria-hidden><HeroBust size={side - 2} scale={Math.max(2, Math.floor((side - 2) / 11))} /></span>
      <div className="cb-hero-info" ref={infoRef}>
        <div className="cb-row"><LevelBadge level={level} className="cb-lvl" testId="lvl-player" /><span className="cb-name">{c.name}</span>
          {(c.statuses.length > 0 || c.defending) && <span className="cb-chips">
            {c.defending && <span className="chip" style={{ color: '#d9d3c1', borderColor: '#8c8693' }} title="En guardia">⛨<span className="cb-full"> En guardia</span></span>}
            {c.statuses.map((st) => <span key={st.id} className="chip" style={{ color: STATUSES[st.id].color, borderColor: STATUSES[st.id].color }} title={`${STATUSES[st.id].name}: ${STATUSES[st.id].description}`}>{STATUS_ICON[st.id] ?? '•'}<span className="cb-full"> {STATUSES[st.id].name}</span> {st.turns}</span>)}
          </span>}
        </div>
        <div className="cb-bar"><Bar value={c.hp} max={c.stats.maxHp} color="#c4283b" locked={c.body ? lockedHp(c.body) : 0} testId={`hp-${c.id}`} /><b className="cb-num" data-testid={`hpnum-${c.id}`}>{c.hp}/{c.stats.maxHp}</b></div>
        {c.stats.maxMp > 0 && <div className="cb-bar" title={c.resourceName}><Bar value={c.mp} max={c.stats.maxMp} color={imp ? '#e08a3d' : '#3d7be0'} spend={spend} testId={`mp-${c.id}`} /><b className="cb-num" data-testid={`mpnum-${c.id}`}>{c.mp}/{c.stats.maxMp}</b></div>}
      </div>
      {c.body && <span className={`cb-fig-box ${hurt ? 'hurt' : ''}`}>{onBody
        ? <BodyFigure body={c.body} unit={unit} onClick={onBody} flash={flash} testId="combat-body" label="Heridas y necesidades (curar, comer o beber gasta el turno)" />
        : <span className="cb-figure"><BodyFigure body={c.body} unit={unit} flash={flash} testId={`body-${c.id}`} /></span>}</span>}
    </div>
  );
}

/** Icono de cada estado (va con el número de turnos; el nombre sale al pasar el ratón). */
const STATUS_ICON: Record<string, string> = { poison: '☠', burn: '♨', bleed: '◆', freeze: '❄', stun: '✱', protect: '⛨', empower: '▲', block: '▣', endure: '✚', evade: '↯', weaken: '▼', ward: '◈', sunder: '⚒', regen: '✚' };

/** Escala del esqueleto: ×2 en el móvil horizontal, ×4 en tableta y ×5 en pantallas grandes. */
function useFigureUnit(): number {
  const get = () => (window.innerHeight <= 560 ? 2 : window.innerWidth >= 1600 && window.innerHeight >= 900 ? 5 : 4);
  const [u, setU] = useState(get);
  useEffect(() => { const h = () => setU(get()); window.addEventListener('resize', h); return () => window.removeEventListener('resize', h); }, []);
  return u;
}

/** 21/12: fracción de la altura de la imagen donde empieza el dibujo (primera fila no transparente). */
const ART_TOP = new Map<string, number>();
function useArtTop(src: string): number {
  const [v, setV] = useState(() => ART_TOP.get(src) ?? 0);
  useEffect(() => {
    const k = ART_TOP.get(src); if (k !== undefined) { setV(k); return; }
    const im = new Image(); im.onload = () => {
      const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d'); if (!x) return;
      x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data; let top = 0;
      outer: for (let y = 0; y < im.height; y++) for (let i = 0; i < im.width; i++) if (d[(y * im.width + i) * 4 + 3]) { top = y; break outer; }
      const f = im.height ? top / im.height : 0; ART_TOP.set(src, f); setV(f);
    };
    im.src = src;
  }, [src]);
  return v;
}

/** Fotograma de una secuencia: reposo en bucle; ataque, daño y muerte una vez (la muerte se queda en el último). */
function useSeqFrame(pose: 'walk' | 'attack' | 'hurt' | 'dying' | null, key: string): number {
  const [f, setF] = useState(0);
  useEffect(() => {
    setF(0);
    if (!pose) return;
    const n = UNIQUE_SEQ[pose], ms = pose === 'walk' ? 170 : pose === 'dying' ? 160 : 110;
    let i = 0;
    const t = window.setInterval(() => { i++; if (pose === 'walk') setF(i % n); else if (i < n) setF(i); else window.clearInterval(t); }, ms);
    return () => window.clearInterval(t);
  }, [pose, key]);
  return f;
}

function StageFighter({ c, x, bottom, h, shadowW, shadowBottom, flip, anim, floats, active, selectable, selected, onSelect, hero, fly, dim }: {
  c: Combatant; x: number; bottom: number; h: number; shadowW: number; shadowBottom: number; flip?: boolean;
  anim: { step: number; actorId: string | null; hit: Set<string> }; floats: Float[]; active: boolean; selectable?: boolean; selected?: boolean; onSelect?: () => void;
  hero?: { classId: ClassId; appearance: Appearance; equipment: Equipment; skin: string | null }; fly?: boolean; dim?: boolean;
}) {
  const dead = c.hp <= 0;
  const acting = anim.actorId === c.id;
  const hurt = anim.hit.has(c.id);
  const pose = hurt ? 'hurt' : acting ? 'attack' : 'idle';
  const motion = acting ? (flip ? 'lunge-left' : 'lunge-right') : hurt ? 'hit-shake' : '';
  // Tu grupo se ve de espaldas (primer plano); los enemigos, de frente
  // 20/12: las criaturas con dibujo propio reproducen sus secuencias (reposo, ataque, daño y muerte)
  const uniq = !hero && !!flip && UNIQUE_BEASTS.has(c.sprite);
  const seqPose = dead ? 'dying' : hurt ? 'hurt' : acting ? 'attack' : 'walk';
  const seqF = useSeqFrame(uniq ? seqPose : null, dead ? 'dead' : `${anim.step}`); // 21/12: muerto, la caída no se repite en cada turno
  const idleSrc = uniq ? uniqueUrl(c.sprite, 'walk', 0, 8) : hero ? heroBackUrl(hero.classId, hero.appearance, 8, 'idle', hero.equipment, hero.skin) : !flip ? allyBackUrl(c.sprite, 8, 'idle') : monsterUrl(c.sprite, 8, 'idle');
  const artTop = useArtTop(idleSrc);
  const src = uniq ? uniqueUrl(c.sprite, seqPose, seqF, 8) : hero ? heroBackUrl(hero.classId, hero.appearance, 8, pose, hero.equipment, hero.skin) : !flip ? allyBackUrl(c.sprite, 8, pose) : monsterUrl(c.sprite, 8, pose);
  return (
    <>
      <div className={`fighter-shadow ${flip ? 'foe' : hero ? '' : 'ally'}`} style={{ left: `${x}%`, bottom: `${shadowBottom}%`, width: `${shadowW}%`, opacity: dead ? 0 : 1, transition: 'opacity .9s' }} />
      <div className={`absolute w-max ${flip ? 'foe' : hero ? '' : 'ally'} ${selectable ? 'cursor-pointer' : ''}`} style={{ left: `${x}%`, bottom: `${bottom}%`, height: `${h}%`, translate: '-50% 0', transition: 'bottom .45s ease-in' /* 21/12: los voladores caen al suelo al morir */ }} onClick={selectable ? onSelect : undefined} data-testid={`fighter-${c.id}`}>
        {/* 21/12: el triángulo, justo encima del dibujo (los sprites con margen vacío arriba lo dejaban demasiado alto) */}
        {(active || selected) && !dead && <div className={`absolute left-1/2 -translate-x-1/2 text-xl ${selected ? 'text-blood' : 'text-gold'} turn-arrow`} style={{ top: `calc(${artTop * 100}% - 1.6rem)` }}>▼</div>}
        <div key={dead ? `dead-${c.id}` : `${anim.step}-${c.id}`} className={`h-full ${dead ? (uniq ? '' : 'death-fade') : motion || (fly ? 'bob' : 'breathe')}`}>
          <img src={src} alt={c.name} draggable={false} className={`h-full w-auto max-w-none pixelated ${flip ? '-scale-x-100' : ''}`} style={dim ? { filter: 'brightness(.85)' } : undefined} />
        </div>
        {floats.filter((f) => f.targetId === c.id).map((f, i) => (
          <div key={f.id} className="dmg-float absolute left-1/2 font-pixel text-2xl font-semibold" style={{ top: `${10 + i * 12}%`, color: f.color, textShadow: '2px 2px 0 #000, -1px -1px 0 #000' }}>{f.text}</div>
        ))}
      </div>
    </>
  );
}

function Result() {
  const combat = useGame((s) => s.combat)!;
  const o = combat.state.outcome;
  const r = combat.rewards;
  const title = o === 'victory' ? '¡Victoria!' : o === 'fled' ? 'Has escapado' : 'Has caído';
  const color = o === 'victory' ? 'text-gold' : o === 'fled' ? 'text-stone-300' : 'text-blood';
  const coin = r && r.gold > 0 ? (r.gold <= 3 ? 'coins1' : r.gold <= 7 ? 'coins2' : 'coins3') : null;
  const loot = !!r && (r.items.length > 0 || r.gold > 0);
  const two = !!r && r.items.length + (coin ? 1 : 0) > 7, ico = two ? 24 : 36;
  const note = r?.bagId ? 'Ha caído un saco a tus pies.' : o === 'defeat' ? 'La cripta reclama tu cuerpo y todo lo que llevabas.' : o === 'fled' ? 'Te alejas a toda prisa. El enemigo vuelve a su guarida… por ahora.' : '';
  // 11/12: tres columnas: resultado y experiencia | botín en casillas | aviso del saco y Continuar
  return (
    <div className="cb-result" data-testid="combat-result">
      <div className="cb-res-col">
        <div className={`font-display cb-res-title ${color}`}>{title}</div>
        {r && <><div className="cb-res-xp text-arcane">+{r.xp} XP</div><div className="cb-res-sub">Experiencia obtenida</div></>}
      </div>
      <div className="cb-res-col cb-res-loot">
        {loot && <>
          <div className="cb-res-head">Botín obtenido</div>
          <div className={`cb-res-items ${two ? 'two' : ''}`}>
            {coin && <div className="cb-res-item" data-testid="combat-bag-gold"><span className="cb-res-slot"><img src={iconUrl(coin, 3)} width={ico} height={ico} alt="" className="pixelated" /><b>{r!.gold}</b></span><span>{r!.gold === 1 ? 'Moneda' : 'Monedas'}</span></div>}
            {r!.items.map((it) => <div key={it.uid} className="cb-res-item"><span className="cb-res-slot"><ItemIcon itemId={it.itemId} size={ico} />{it.qty > 1 && <b>{it.qty}</b>}</span><span>{getItem(it.itemId).name}</span></div>)}
          </div>
        </>}
      </div>
      <div className="cb-res-col cb-res-end">
        {note && <div className="cb-res-note" data-testid={r?.bagId ? 'combat-bag-note' : undefined}>{note}</div>}
        <button className="btn btn-gold cb-res-btn" onClick={() => actions.closeCombat()} data-testid="btn-combat-continue" autoFocus>Continuar</button>
      </div>
    </div>
  );
}

