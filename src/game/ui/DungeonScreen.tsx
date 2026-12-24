import { DEBUG } from '../../shared/debug';
import { DeskSheet } from './DeskSheet';
import { BuffRow } from './FoodBuffRings';
import { QuestTracker } from './QuestTracker';
import { expStats } from '../../core/foodBuffs';
import { NeedsAlert, nextText } from './NeedsBars';
import { BodyMap, StatusNeeds } from './EstadoParts';
import { BodyFigure, usefulOn, woundsOf } from './BodyFigure';
import { StatusAlerts } from './StatusAlerts';
import type { Region } from '../../config/anatomy';
import { currentMini } from '../../core/tutorials';
import { CarryBar, OverloadChip, PactChip } from './CarryBar';
import { effectiveMaxMp, exhaustionLoss, needsOf } from '../../core/needs';
import { offenseMult, initiativeMult, REGIONS, type Body } from '../../core/anatomy';
import { playerCombatant } from '../../core/combatants';
import { getPact } from '../../core/data/altars';
import { useClearOnDrop, useDrag, startPointerDrag, dragJustEnded } from './pointerDrag';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import Phaser from 'phaser';
import { DungeonScene, activeScene } from '../engine/DungeonScene';
import { actions, getState, useGame, exposeDebug } from '../state/store';
import { CLASSES } from '../../core/data/classes';
import { getItem } from '../../core/data/items';
import { countItem, stackAt, type Loc, type ContainerId } from '../../core/inventory';
import type { ItemStack } from '../../core/types';
import { QuickPotionSlot, useQuickPotion } from './QuickPotion';
import { timeLeft } from '../../core/expedition';
import { CombatScreen } from './CombatScreen';
import { expBody } from '../state/medicalActions';
import { ItemCard } from './screens/ItemCard';
import { SheetDrawer } from './screens/Alijo';
import { DialogBust, useBustSide } from './DialogBust';
import { Bar, EquipmentView, GridView, StatsList, ItemIcon, LockGlyph } from './inventory';
import { HeroBust, PlayerSprite, MonsterSprite, Modal, formatTime, ItemActions } from './common';
import { SettingsModal } from './TitleScreen';
import { chestType } from '../../core/data/chests';
import { TouchControls } from './TouchControls';
import { useIsTouch } from '../../shared/device';
import { FullscreenButton } from './FullscreenButton';
import { HudIcon } from './hudIcons';
import { TOUCH_CFG, safe, useTouchSize } from '../../config/touch';
import { getMerc } from '../../core/data/mercenaries';
import { mercBaseStats } from '../../core/mercenaries';
import { getWanderer } from '../../core/data/wanderers';
import { monsterUrl, riskArrowUrl } from '../../shared/art';
import { TutorialGuide } from './TutorialGuide';
import { ExpeditionMinis } from './ExpeditionMinis';
import { RISK_TIER, SHARE_FAIR_RATIO, GRIZK_REP, type RiskLevel, type RiskTier } from '../../config/wanderers';
import { riskTier, shareVerdict } from '../../core/social';
import { planPayment } from '../../core/share';
import { useLayout } from '../../config/ui';
import { SORT_ICON } from './kit/tabIcons';
import { PixelIcon } from '../../shared/community';
import { TAB_ICONS } from './kit/tabIcons';
import { IconSeg, LevelBadge } from './kit';
import { SplitPicker } from './pointerDrag';
import { BAG_SIZES } from '../../config/gold';

export function DungeonScreen() {
  const host = useRef<HTMLDivElement>(null);
  const touch = useIsTouch();
  const modal = useGame((s) => s.modal);
  const combat = useGame((s) => s.combat);
  const tutorial = useGame((s) => s.tutorial);

  useEffect(() => {
    if (!host.current) return;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: host.current,
      backgroundColor: '#07060a',
      pixelArt: true,
      roundPixels: true,
      banner: false,
      audio: { noAudio: true },
      scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
      scene: [DungeonScene],
    });
    exposeDebug({ scene: () => activeScene, game });
    const t = setInterval(() => actions.tick(), 250);
    return () => {
      clearInterval(t);
      game.destroy(true);
    };
  }, []);

  // Teclas rápidas de exploración
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const s = getState();
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (s.combat) return; // el combate gestiona sus teclas
      if (s.modal?.type === 'interact') {
        const n = Number(e.key);
        if (n >= 1 && n <= s.modal.options.length) {
          e.preventDefault();
          activeScene?.chooseInteraction(n - 1);
          return;
        }
      }
      if (k === 'escape') {
        e.preventDefault();
        if (s.modal?.type === 'rival' && s.tutorial && s.rival.disposition !== 'allied') return; // tutorial: hay que aliarse
        if (s.modal) actions.closeModal();
        else actions.openModal({ type: 'pause' });
      } else if (k === 'h') {
        e.preventDefault();
        if (s.modal?.type === 'body') actions.closeModal();
        else if (!s.modal) actions.openModal({ type: 'body' });
      } else if (k === 'i') {
        e.preventDefault();
        if (s.modal?.type === 'inventory') actions.closeModal();
        else if (!s.modal) actions.openModal({ type: 'inventory' });
      } else if (!s.modal && (k === 'e' || k === ' ')) {
        e.preventDefault();
        activeScene?.interact();
      } else if (!s.modal && k === 'q') {
        e.preventDefault();
        actions.drinkPotion();
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  return (
    <div className="relative h-full w-full no-pan bg-void">
      <div ref={host} className="absolute inset-0" data-testid="game-canvas" />
      <div className="vignette" />
      <Hud />
      <DeskSheet />
      <DropOutConfirm />
      {touch && <TouchControls />}
      {modal?.type === 'loot' && <LootModal />}
      {modal?.type === 'rival' && <RivalModal />}
      {modal?.type === 'confirmBetray' && <ConfirmBetray />}
      {modal?.type === 'rivalDemand' && <RivalDemand />}
      {modal?.type === 'inventory' && <DungeonInventory />}
      {modal?.type === 'pause' && <PauseModal />}
      {modal?.type === 'chestLock' && <ChestLockModal chestId={modal.chestId} table={modal.table} />}
      {modal?.type === 'interact' && <InteractMenu options={modal.options} />}
      {modal?.type === 'captive' && <CaptiveModal mercId={modal.mercId} />}
      {modal?.type === 'merc' && <MercModal />}
      {modal?.type === 'body' && <BodyModal />}
      {combat && <CombatScreen />}
      {tutorial && <TutorialGuide />}
      <ExpeditionMinis />
    </div>
  );
}

function Hud() {
  const s = useGame((x) => x);
  const touch = useIsTouch();
  const size = useTouchSize();
  const exp = s.expedition;
  if (!exp || !s.profile) return null;
  // Tres variantes: escritorio (ratón), tableta (dedo en pantalla grande) y móvil (tira compacta)
  const variant: HudVariant = !touch ? 'desktop' : size === 'phone' ? 'phone' : 'tablet';
  return (
    <>
      {variant === 'phone' ? <PhoneStrip /> : <PlayerPanel variant={variant} />}
      {variant === 'desktop' && <DesktopPotion />}
      <HudClock variant={variant} />
      <div className="absolute z-10 flex flex-col items-end gap-2" style={variant === 'desktop' ? { right: 12, top: 12 } : { right: safe('right', TOUCH_CFG.edge[size]), top: safe('top', TOUCH_CFG.edge[size]) }}>
        <HudButtons variant={variant} />
        <QuestTracker variant={variant} />
        {variant === 'phone' && <PhoneRight />}
      </div>
      <BesideHero><BuffRow size={variant === 'phone' ? 40 : 44} vertical={variant === 'desktop'} /></BesideHero>
      {/* Aliado y misiones fijadas: debajo de la ficha del héroe, del mismo ancho */}
      {variant !== 'phone' && <UnderHero><Companions width="w-full" /></UnderHero>}

      {/* Centro abajo: canalización del portal y lo que se puede usar (en táctil, sin tecla y sobre los pulgares) */}
      <div className="absolute left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2 pointer-events-none max-w-[44vw]"
        style={{ bottom: touch ? safe('bottom', 16) : '1.5rem' }}>
        {s.hud.channel > 0 && (
          <div className="panel p-2 w-72 max-w-full text-center border-arcane" data-testid="hud-channel">
            <div className="text-arcane text-sm mb-1">{s.hud.channelLabel ?? 'Canalizando el portal… no te muevas'}</div>
            <div className="bar"><div style={{ width: `${s.hud.channel * 100}%`, background: '#a35ae0' }} /></div>
          </div>
        )}
        {/* En táctil, lo que hará «Usar» va encima del propio botón */}
        {s.hud.prompt && !s.modal && !s.combat && !touch && (
          <div className="panel px-4 py-2 fade-in text-center" data-testid="hud-prompt"><kbd className="bg-gold text-black px-1.5 mr-2">E</kbd>{s.hud.prompt}</div>
        )}
      </div>
    </>
  );
}

/** Beneficios a la derecha de la ficha, centrados en vertical (en escritorio, uno encima del otro). */
function BesideHero({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const fit = () => { const hero = document.querySelector('[data-testid=hud-player]') as HTMLElement | null; if (!hero) return; const r = hero.getBoundingClientRect(), p = el.offsetParent?.getBoundingClientRect() ?? { left: 0, top: 0 };
      el.style.left = `${r.right - p.left + 8}px`; el.style.top = `${r.top - p.top + (r.height - el.offsetHeight) / 2}px`; };
    fit(); const ro = new ResizeObserver(fit); const hero = document.querySelector('[data-testid=hud-player]'); if (hero) ro.observe(hero); ro.observe(el); addEventListener('resize', fit);
    return () => { ro.disconnect(); removeEventListener('resize', fit); };
  });
  return <div ref={ref} className="absolute z-10">{children}</div>;
}

/** Columna pegada debajo de la ficha del héroe (mismo borde izquierdo y ancho). */
function UnderHero({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const hero = document.querySelector('[data-testid=hud-player]') as HTMLElement | null, el = ref.current;
    if (!hero || !el) return;
    const fit = () => { el.style.left = `${hero.offsetLeft}px`; el.style.top = `${hero.offsetTop + hero.offsetHeight + 8}px`; el.style.width = `${hero.offsetWidth}px`; };
    fit(); const ro = new ResizeObserver(fit); ro.observe(hero); addEventListener('resize', fit);
    return () => { ro.disconnect(); removeEventListener('resize', fit); };
  });
  return <div ref={ref} className="absolute z-10 flex flex-col gap-2">{children}</div>;
}

/** Aliado (Kael) y mercenario: barras pequeñas bajo los botones de la derecha. */
function Companions({ width }: { width: string }) {
  const rival = useGame((s) => s.rival);
  const merc = useGame((s) => s.merc);
  return (
    <>
      {/* Un solo aliado: errante (con su triángulo) o mercenario (contrato o rescatado) */}
      {rival.disposition === 'allied' && (() => {
        const w = getWanderer(rival.who);
        return (
          <AllyCard sprite={w.sprite} name={w.name.split(' ')[0]} hp={rival.hp} max={w.stats.maxHp} width={width} onClick={() => actions.interactRival()} testId="hud-ally"
            tag={<span className="flex items-center gap-1 shrink-0" title={RISK_TIER[riskTier(rival)].label}><RiskBadge tier={riskTier(rival)} size={18} />
              {rival.witnessed && <span className="text-blood ml-1" title="Te vio traicionar a tu aliado anterior: se fía menos" data-testid="hud-ally-witness">👁</span>}</span>} />
        );
      })()}
      {merc?.alive && (() => {
        const m = getMerc(merc.id);
        return <AllyCard sprite={m.sprite} name={m.name.split(' ')[0]} hp={merc.hp} max={mercBaseStats(m).maxHp} width={width} onClick={() => actions.interactMerc()} testId="hud-merc"
          tag={<span className="flex items-center shrink-0" title={merc.rescued ? 'Rescatado' : 'Contrato de Grizk'}><RiskBadge tier="low" size={18} /></span>} />;
      })()}
      {rival.disposition === 'hostile' && <div className="panel px-3 py-1 text-sm text-blood border-blood" data-testid="hud-rival-hostile">{getWanderer(rival.who).name.split(' ')[0]} es hostil</div>}
      {rival.disposition === 'fleeing' && <div className="panel px-3 py-1 text-sm text-ember border-blood" data-testid="hud-rival-fleeing">¡{getWanderer(rival.who).name.split(' ')[0]} huye con tu botín!</div>}
    </>
  );
}

/** 09/12: tarjeta del compañero: busto, nombre corto, su riesgo o contrato y la vida con cifra. */
function AllyCard({ sprite, name, hp, max, tag, width, onClick, testId }: { sprite: string; name: string; hp: number; max: number; tag: ReactNode; width: string; onClick: () => void; testId: string }) {
  return (
    <button className={`panel p-2 ${width} border-heal text-left flex items-center gap-2`} onClick={onClick} data-testid={testId} style={{ minHeight: 44 }}>
      <span className="hud-bust ally-bust" aria-hidden><img src={monsterUrl(sprite, 5)} style={{ top: -15 }} className="pixelated" alt="" draggable={false} /></span>
      <span className="min-w-0 flex-1">
        {/* 11/12: una línea: icono (triángulo de riesgo o escudo) y nombre a la izquierda, vida a la derecha; sin texto de riesgo */}
        <span className="flex items-center justify-between gap-2 text-sm mb-1"><span className="flex items-center gap-1.5 min-w-0">{tag}<span className="text-heal truncate">{name}</span></span><span className="text-stone-200 shrink-0" data-testid={`${testId}-hp`}>{Math.max(0, Math.round(hp))}/{max}</span></span>
        <Bar value={hp} max={max} color="#5fd19a" />
      </span>
    </button>
  );
}

type HudVariant = 'desktop' | 'tablet' | 'phone';

/** Escritorio: la poción abajo a la derecha, en el mismo sitio que en tableta y móvil, con la tecla debajo. */
function DesktopPotion() {
  const { qty: potions, itemId } = useQuickPotion();
  return (
    <div className="absolute z-10 flex flex-col items-center gap-1" style={{ right: 24, bottom: 20 }}>
      <button className={`touch-btn ${potions ? '' : 'is-idle'}`} style={{ width: 64, height: 64 }} onClick={() => { if (potions) actions.drinkPotion(); }} aria-disabled={!potions} aria-label={`Beber poción (${potions})`} title="Beber poción (Q)" data-testid="btn-potion">
        <ItemIcon itemId={itemId ?? 'health_potion'} size={26} />
        <kbd className="absolute -top-1 -left-1 text-xs bg-black/80 px-1 border border-stone-600 text-stone-300">Q</kbd>
      </button>
    </div>
  );
}

function hudPos(variant: HudVariant, size: ReturnType<typeof useTouchSize>) {
  return variant === 'desktop' ? { left: 12, top: 12 } : { left: safe('left', TOUCH_CFG.edge[size]), top: safe('top', TOUCH_CFG.edge[size]) };
}

/** Escritorio y tableta: un solo bloque arriba a la izquierda con todo lo del jugador. */
function PlayerPanel({ variant }: { variant: HudVariant }) {
  const s = useGame((x) => x);
  const size = useTouchSize();
  const exp = s.expedition!;
  const ch = s.profile!.character;
  const stats = expStats(ch.classId, ch.level, exp);
  const needs = needsOf(exp.needs);
  return (
    <div className="absolute z-10 panel p-3" style={{ ...hudPos(variant, size), width: 296 }} data-testid="hud-player">
      <div className="flex items-center gap-2 mb-2">
        <div className="hud-bust" aria-hidden><HeroBust size={48} /></div>
        {/* 09/12: el nivel en el rombo dorado, junto al retrato; el nombre más grande */}
        <LevelBadge level={ch.level} testId="hud-level" />
        <div className="min-w-0 flex-1 font-display text-lg truncate leading-tight">{ch.name}</div>
        {/* 09/12: el cuadrado de Estado (silueta) vuelve a la ficha; vida y recurso, solo barras */}
        <BodyFigure body={exp.body} unit={3} onClick={() => actions.openModal({ type: 'body' })} testId="hud-body-fig" label="Estado" />
      </div>
      <Bar value={exp.hp} max={stats.maxHp} color="#c4283b" testId="hud-hp" />
      <div className="h-1" />
      <Bar value={exp.mp} max={effectiveMaxMp(stats.maxMp, needs, getPact(exp.pact)?.mpLoss ?? 0)} color={CLASSES[ch.classId].resource === 'impetus' ? '#e08a3d' : '#3d7be0'} />
      {/* 09/12: supervivencia, sobrecarga y pacto solo cuando importan; oro, botín y carga ya se ven en la mochila */}
      <div className="flex gap-1.5 flex-wrap items-center empty:hidden mt-2"><NeedsAlert needs={needs} onOpen={() => actions.openModal({ type: 'body' })} />{!s.tutorial && <OverloadChip />}{!s.tutorial && <PactChip />}</div>
    </div>
  );
}

/** Móvil: tira de 44 px con figura del cuerpo, vida y recurso con número, necesidades en iconos y botín. */
function PhoneStrip() {
  const s = useGame((x) => x);
  const size = useTouchSize();
  const exp = s.expedition!;
  const ch = s.profile!.character;
  const stats = expStats(ch.classId, ch.level, exp);
  const needs = needsOf(exp.needs);
  const maxMp = effectiveMaxMp(stats.maxMp, needs, getPact(exp.pact)?.mpLoss ?? 0);
  return (
    <div className="absolute z-10 flex flex-col items-start gap-1.5" style={hudPos('phone', size)}>
      <div className="panel hud-strip" data-testid="hud-player">
        {/* 11/12: busto a la izquierda del rombo; héroe y aliado con el mismo ancho */}
        <span className="hud-strip-bust" aria-hidden><HeroBust size={34} scale={3} /></span>
        <LevelBadge level={ch.level} title={`${ch.name} · Nivel ${ch.level}`} testId="hud-level" />
        <div className="hud-strip-bars">
          <ThinBar value={exp.hp} max={stats.maxHp} color="#c4283b" testId="hud-hp" />
          <ThinBar value={exp.mp} max={maxMp} color={CLASSES[ch.classId].resource === 'impetus' ? '#e08a3d' : '#3d7be0'} />
        </div>
      </div>
      <NeedsAlert needs={needs} onOpen={() => actions.openModal({ type: 'body' })} />
      {!s.tutorial && <OverloadChip />}{!s.tutorial && <PactChip />}
      <AllyIcons />
    </div>
  );
}

/** Barra fina con el número a la derecha (móvil). */
function ThinBar({ value, max, color, testId }: { value: number; max: number; color: string; testId?: string }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className="hud-thin" data-testid={testId}>
      <div className="hud-thin-bar"><div style={{ width: `${pct}%`, background: color }} /></div>
      <span className="hud-thin-num">{Math.ceil(value)}</span>
    </div>
  );
}

/** Reloj arriba en el centro. En el móvil la sala sale solo 3 s al entrar, al tocar el reloj o si un aviso la señala. */
function HudClock({ variant }: { variant: HudVariant }) {
  const s = useGame((x) => x);
  const size = useTouchSize();
  const room = s.hud.room;
  const tipRoom = useGame((x) => { const m = currentMini(x.miniQueue); return !!m && m.steps.some((st) => st.target === 'hud-room'); });
  const [peek, setPeek] = useState(true);
  useEffect(() => { setPeek(true); const t = window.setTimeout(() => setPeek(false), 3000); return () => window.clearTimeout(t); }, [room]);
  const exp = s.expedition!;
  const left = timeLeft(exp, s.now);
  const urgent = left < 120000;
  const phone = variant === 'phone';
  const showRoom = !phone || peek || tipRoom || !!s.tutorial;
  const top = variant === 'desktop' ? 12 : safe('top', TOUCH_CFG.edge[size]);
  return (
    <div className="absolute left-1/2 -translate-x-1/2 z-10 text-center flex flex-col items-center" style={{ top }}>
      <button className={`panel font-display ${phone ? 'px-3 text-xl' : variant === 'tablet' ? 'px-4 py-0.5 text-2xl' : 'px-5 py-1 text-3xl'} ${urgent ? 'text-blood animate-pulse' : 'text-parchment'}`}
        style={{ minHeight: variant === 'desktop' ? undefined : 44, cursor: phone ? 'pointer' : 'default' }} onClick={phone ? () => setPeek((v) => !v) : undefined} aria-label="Tiempo restante" data-testid="hud-timer">{s.tutorial ? 'Tutorial' : formatTime(left)}</button>
      <div className={`mt-1 text-stone-300 tracking-widest uppercase font-display pointer-events-none hud-room ${phone ? 'text-xs' : 'text-sm'} ${showRoom ? '' : 'is-hidden'}`} data-testid="hud-room">{room}</div>
      {variant === 'desktop' && s.dungeon && <div className="text-xs text-stone-300 mt-0.5 pointer-events-none" data-testid="hud-dungeon">{s.dungeon.name}{s.dungeon.seed !== undefined && DEBUG ? ` · mapa ${s.dungeon.seed}` : ''}</div>}
    </div>
  );
}

/** Inventario, menú y pantalla completa: iconos en todos los formatos. Escritorio: la tecla debajo; tableta: el nombre. */
/** Icono de Estado (el mismo de la pestaña del Bastión). */
function CareCross() {
  return (
    <PixelIcon rows={TAB_ICONS.estado} size={24} color="currentColor" />
  );
}

/** Conviene curarse: sangrado, fractura, una parte inutilizada o menos de la mitad de la vida. */
function needsCare(body: Body | undefined, hp: number, maxHp: number): boolean {
  if (hp < maxHp * 0.5) return true;
  if (!body) return false;
  return Object.values(body.parts).some((p) => p.bleed > 0 || p.fracture || p.hp <= 0);
}

function HudButtons({ variant }: { variant: HudVariant }) {
  // 09/12: sin nombres debajo; junto a la mochila, la cruz de Estado (parpadea si conviene curarse)
  void variant;
  const cap = (_desk: string, _tab: string) => null;
  const exp = useGame((x) => x.expedition);
  const maxHp = useGame((x) => (x.profile && x.expedition ? expStats(x.profile.character.classId, x.profile.character.level, x.expedition).maxHp : 1));
  const hurt = !!exp && needsCare(exp.body, exp.hp, maxHp);
  return (
    <div className="flex gap-2 items-start">
      <div className="hud-ibtn">
        <button className={`btn hud-ibtn-b hud-care ${hurt ? 'is-hurt' : ''}`} onClick={() => actions.openModal({ type: 'body' })} aria-label={hurt ? 'Estado: necesitas curarte' : 'Estado'} title={hurt ? 'Estado (H): necesitas curarte' : 'Estado (H)'} data-testid="hud-body" data-hurt={hurt ? '1' : undefined}><CareCross /></button>
      </div>
      <div className="hud-ibtn">
        <button className="btn hud-ibtn-b" onClick={() => actions.openModal({ type: 'inventory' })} aria-label="Inventario" title="Inventario" data-testid="btn-inventory"><HudIcon name="bag" px={24} /></button>
        {cap('I', 'Mochila')}
      </div>
      <div className="hud-ibtn">
        <button className="btn hud-ibtn-b" onClick={() => actions.openModal({ type: 'pause' })} aria-label="Menú" title="Menú" data-testid="btn-menu"><HudIcon name="menu" px={24} /></button>
        {cap('Esc', 'Menú')}
      </div>
      <div className="hud-ibtn">
        <FullscreenButton className="hud-ibtn-b" />
        {cap('F', 'Pantalla')}
      </div>
    </div>
  );
}

/** Móvil, derecha: avisos del errante (el aliado va a la izquierda, bajo la tira). */
function PhoneRight() {
  const rival = useGame((s) => s.rival);
  return (
    <>
      {rival.disposition === 'hostile' && <div className="panel px-3 py-1 text-sm text-blood border-blood" data-testid="hud-rival-hostile">{getWanderer(rival.who).name.split(' ')[0]} es hostil</div>}
      {rival.disposition === 'fleeing' && <div className="panel px-3 py-1 text-sm text-ember border-blood" data-testid="hud-rival-fleeing">¡{getWanderer(rival.who).name.split(' ')[0]} huye con tu botín!</div>}
    </>
  );
}

/** Móvil: aliado como icono de 44 px con su vida; al tocarlo, su tarjeta completa. */
function AllyIcons() {
  const rival = useGame((s) => s.rival);
  const merc = useGame((s) => s.merc);
  // 11/12: misma tira que la del héroe: busto | triángulo (o escudo) | barra de vida con número
  const strip = (sprite: string, icon: ReactNode, hp: number, max: number, label: string, onClick: () => void, testId: string) => (
    <button className="panel hud-strip hud-strip-ally" onClick={onClick} aria-label={label} data-testid={testId}>
      <span className="hud-strip-bust" aria-hidden><img src={monsterUrl(sprite, 4)} className="pixelated" alt="" draggable={false} /></span>
      <span className="hud-strip-ico">{icon}</span>
      <span className="hud-strip-bars"><ThinBar value={Math.max(0, hp)} max={max} color="#5fd19a" testId={`${testId}-hp`} /></span>
    </button>
  );
  return (
    <div className="flex flex-col gap-1.5">
      {rival.disposition === 'allied' && (() => {
        const w = getWanderer(rival.who);
        return strip(w.sprite, <RiskBadge tier={riskTier(rival)} size={18} />, rival.hp, w.stats.maxHp, `Aliado: ${w.name} · ${RISK_TIER[riskTier(rival)].label}`, () => actions.interactRival(), 'hud-ally');
      })()}
      {merc?.alive && (() => {
        const m = getMerc(merc.id);
        return strip(m.sprite, <RiskBadge tier="low" size={18} />, merc.hp, mercBaseStats(m).maxHp, `Aliado: ${m.name}`, () => actions.interactMerc(), 'hud-merc');
      })()}
    </div>
  );
}

function ChestLockModal({ chestId, table }: { chestId: string; table: string }) {
  const exp = useGame((s) => s.expedition)!;
  const type = chestType(table);
  const key = type.key!;
  const have = countItem(exp.backpack, key) + countItem(exp.pocket, key);
  return (
    <Modal onClose={() => actions.closeModal()} testId="chest-lock">
      <h2 className="panel-title text-xl">{type.name}</h2>
      <div className="flex items-center gap-4 mt-3">
        <ItemIcon itemId={key} size={48} />
        <div className="font-body text-lg leading-snug">
          Está cerrado con llave. Necesitas <b className="text-parchment">{getItem(key).name}</b>.
          <div className={`text-base mt-1 ${have ? 'text-heal' : 'text-blood'}`}>{have ? `Llevas ${have}. Se gastará una al abrirlo.` : 'No llevas ninguna. Las venden en el refugio o caen de las criaturas.'}</div>
        </div>
      </div>
      <div className="flex gap-2 mt-5 flex-wrap">
        {have > 0 && <button className="btn btn-gold py-2.5 px-5" onClick={() => actions.unlockChest(chestId, table)} data-testid="btn-unlock">Abrir con {getItem(key).name.toLowerCase()}</button>}
        <button className="btn py-2.5 px-5" onClick={() => actions.closeModal()} data-testid="btn-lock-close">Dejarlo</button>
      </div>
    </Modal>
  );
}

/** Cómo ve el aliado el reparto: palabra, color y barra con la marca de lo justo. */
const MOOD = { fair: ['Contento', '#5fd19a'], stingy: ['Conforme', '#e8913a'], greedy: ['Molesto', '#e05a5a'] } as const;

/** Franja del aliado en la ventana del botín: busto pequeño, estado en una palabra y barra. El «?» explica la regla. */
function ShareStrip({ given, total, single, who, compact }: { given: number; total: number; single?: boolean; who: string; compact?: boolean }) {
  const [help, setHelp] = useState(false);
  const v = shareVerdict(given, total, single);
  const [word, color] = MOOD[v];
  const pct = total > 0 ? Math.min(1, given / total) : 0;
  const w = getWanderer(who);
  return (
    <div className="share-strip" data-testid="share-meter" data-verdict={v}>
      <MonsterSprite sprite={w.sprite} scale={compact ? 1 : 2} />
      <b className="share-mood" style={{ color }}>{word}</b>
      <div className="share-bar">
        <div style={{ width: `${pct * 100}%`, background: color }} />
        <i style={{ left: `${SHARE_FAIR_RATIO * 100}%` }} />
      </div>
      <button className="share-help" onClick={() => setHelp(!help)} aria-label="Cómo funciona el reparto" data-testid="share-help">?</button>
      {help && <div className="share-tip" data-testid="share-tip">Llega a la marca y {w.name.split(' ')[0]} se fía más de ti. Si no le das nada, se fía menos. Lo apartado se puede recuperar hasta cerrar.</div>}
    </div>
  );
}

/** Montón de lo apartado para el aliado: tocar un objeto lo devuelve al botín. */
function SharePile({ pile, lootId, name, cols }: { pile: ItemStack[]; lootId: string; name: string; cols: number }) {
  // 11/12: lo dado en este reparto se arrastra de vuelta al botín (Alt: una parte). Tocar: lo devuelve; en táctil, si es un montón, pregunta cuántos.
  const [ask, setAsk] = useState<number | null>(null);
  const touch = useIsTouch();
  const askSt = ask !== null ? pile[ask] : null;
  const slots = Math.max(cols * 3, Math.ceil((pile.length + 1) / cols) * cols);
  return (
    <div>
      <div className="share-label share-ally">Para {name}</div>
      <div className="share-pile" data-drop={JSON.stringify({ type: 'ally', lootId })} data-testid="share-pile-drop" style={{ gridTemplateColumns: `repeat(${cols}, var(--slot))` }}>
        {Array.from({ length: slots }, (_, i) => {
          const it = pile[i];
          return it ? (
            <button key={it.uid} className="share-slot" onPointerDown={(e) => startPointerDrag(e, { kind: 'grid', container: 'pile' as ContainerId, index: i }, it.itemId, lootId)}
              onClick={() => { if (dragJustEnded()) return; if (touch && it.qty > 1 && !it.gold) setAsk(i); else actions.takeBackFromRival(lootId, i); }} title={`${getItem(it.itemId).name}: tócalo o arrástralo al botín para recuperarlo`} data-testid={`pile-${i}`}>
              <ItemIcon itemId={it.itemId} size={40} />{it.qty > 1 && <span className="share-qty">{it.qty}</span>}
            </button>
          ) : <span key={i} className="share-slot" />;
        })}
      </div>
      {askSt && ask !== null && <SplitPicker key={askSt.uid} itemId={askSt.itemId} qty={askSt.qty} all title="Devolver al botín" onClose={() => setAsk(null)} onOk={(n) => { actions.takeBackFromRival(lootId, ask, n >= askSt.qty ? undefined : n); setAsk(null); }} />}
    </div>
  );
}

function LootModal() {
  const s = useGame((x) => x);
  const layout = useLayout();
  const [sel, setSel] = useState<Loc | null>(null);
  const [sheet, setSheet] = useState(false); // 06/12 (móvil): doble toque abre la ficha, como en el Alijo
  // 23/12: al soltar lo elegido la ficha se cierra de verdad (si no, el siguiente toque la volvía a abrir)
  useEffect(() => { if (!sel) setSheet(false); }, [sel]);
  /** Reparto con aliado: montón del botín tocado (ventana mínima con «Para mí» y «Para …»). */
  const [pick, setPick] = useState<number | null>(null);
  useClearOnDrop(useCallback(() => setSel(null), []));
  if (s.modal?.type !== 'loot' || !s.expedition) return null;
  const session = s.modal.session;
  const lid = session.id;
  const grid = s.chests[lid] ?? s.bags[lid]?.grid ?? [];
  const share = session.shareAsked && s.rival.disposition === 'allied';
  const who = getWanderer(s.rival.who).name.split(' ')[0];
  const pile = session.pile ?? [];
  const same = (x: Loc | null, y: Loc) => !!x && JSON.stringify(x) === JSON.stringify(y);
  // Como en el Inventario: tocar elige; con algo elegido, tocar una casilla libre (del botín o de la mochila) lo lleva allí.
  const onSelect = (l: Loc) => {
    if (share && l.kind === 'grid' && l.container === 'loot') { setPick(l.index); setSel(null); return; }
    if (sel && sel.kind === 'grid' && l.kind === 'equip') { actions.transfer(sel, l, lid); setSel(null); return; }
    setSel(same(sel, l) ? null : l);
  };
  const onEmpty = (l: Loc) => { if (!sel) return; actions.transfer(sel, l, lid); setSel(null); };
  const pickStack = pick !== null ? grid[pick] : null;
  const picker = pickStack && pick !== null && (
    <SplitPicker key={pickStack.uid} itemId={pickStack.itemId} qty={pickStack.qty} all onClose={() => setPick(null)} buttons={[
      { label: 'Para mí', onOk: (n) => actions.takeFromLoot(lid, pick, n), testId: 'btn-take-part' },
      { label: `Para ${who}`, onOk: (n) => actions.giveToRival(lid, pick, n), cls: 'btn-ally', testId: 'btn-give' },
    ]} />
  );
  const phone = layout === 'phone';
  // «Coger» (y «Reparto justo»), 13/12: anclado con CSS al fondo de la columna del botín, a la altura de la carga de la mochila.
  // Antes se colocaba con márgenes calculados en cada render y saltaba cuando la casilla cambiaba de tamaño.
  const acts = (
    <div className="flex gap-2 items-center loot-acts">
      <button className="btn btn-gold loot-takeall" onClick={() => actions.takeAll(lid)} data-testid="btn-take-all">Coger</button>
      {share && <button className="btn btn-ally loot-takeall" onClick={() => { actions.fairShare(lid); setSel(null); }} data-testid="btn-fair-share">Reparto justo</button>}
    </div>
  );
  return (
    <>{picker}<DunFrame cls="dun-loot" title={session.title} testId="loot-modal" closeId="btn-close-loot" closeKey="Esc" onClose={() => actions.closeLoot()}
      sheet={phone && <SheetDrawer open={sheet && !!sel} onClose={() => setSheet(false)}><ItemCard loc={sel} mode="dungeon" lootId={lid} onClear={() => setSel(null)} compact /></SheetDrawer>}>
      <div className="dun-col flex flex-col gap-3 loot-left-col" style={{ ['--slot' as string]: 'var(--dun-slot, 56px)', ['--slot-big' as string]: 'var(--dun-slot, 56px)' }}>
        {share && <ShareStrip given={session.givenValue ?? 0} total={session.totalValue ?? 0} single={session.single} who={s.rival.who} compact={phone} />}
        <div data-testid="loot-grid">
          <GridView grid={grid} container="loot" cols={6} lootId={lid} equipment={s.expedition.equipment} mode="dungeon" selected={sel} onSelect={onSelect} onEmpty={onEmpty}
            onQuick={(l) => (phone ? (setSel(l), setSheet(true)) : actions.quickMove(l, 'backpack', lid))} onAlt={(l) => actions.quickMove(l, 'backpack', lid)} />
        </div>
        {acts}
        {share && <SharePile pile={pile} lootId={lid} name={who} cols={6} />}
      </div>
      <div className="dun-col"><InvBagColumn sel={sel} setSel={setSel} onSelect={onSelect} onEmpty={onEmpty} lootId={lid} onQuickBag={phone ? undefined : (l) => actions.quickMove(l, 'loot', lid)} onOpen={phone ? (l) => { setSel(l); setSheet(true); } : undefined} /></div>
    </DunFrame></>
  );
}

/** Triángulo de riesgo de traición: color y símbolo (se distingue sin color). */
/** 11/12: el mismo triángulo pequeño que lleva el aliado sobre la cabeza (hacia abajo), del color de su riesgo. */
export function RiskBadge({ tier, size = 16 }: { tier: RiskTier; size?: number }) {
  const r = RISK_TIER[tier];
  const scale = Math.max(1, Math.floor(size / 9));
  return (
    <span className="risk-badge" style={{ width: 9 * scale, height: 6 * scale }} title={r.label} aria-label={r.label} data-testid="risk-badge" data-risk={tier}>
      <img src={riskArrowUrl(r.color, scale)} className="pixelated" alt="" draggable={false} />
    </span>
  );
}

/**
 * Conversación dentro de la mazmorra (errantes, aliados, prisioneros): busto grande a la izquierda; a la derecha,
 * nombre (y a su derecha riesgo o cifra), lo que dice y las elecciones en una fila. En ordenador, abajo; en táctil, centrada.
 */
function TalkPanel({ sprite, name, side, line, children, onClose, testId, nameTestId = 'talk-name', lineTestId = 'talk-line', closeTestId }: {
  sprite: string; name: string; side?: ReactNode; line: ReactNode; children: ReactNode; onClose?: () => void; testId: string; nameTestId?: string; lineTestId?: string; closeTestId?: string;
}) {
  const layout = useLayout();
  const touch = layout !== 'desktop';
  // 09/12: recién abierta, se ignoran los toques un instante: el que la abrió no debe pulsar ninguna elección
  const opened = useRef(Date.now());
  const guard = (e: React.SyntheticEvent) => { if (Date.now() - opened.current < TALK_GUARD_MS) { e.stopPropagation(); e.preventDefault(); } };
  const bodyRef = useRef<HTMLDivElement>(null);
  // 22/12: como los diálogos del intendente: el busto mide lo mismo que nombre, frase y botones
  const phone = layout === 'phone';
  const rivalKey = useGame((s) => `${s.rival.who}${s.rival.disposition}${s.merc?.alive ? 1 : 0}`);
  const bust = useBustSide(bodyRef, `${typeof line === 'string' ? line : testId}|${phone}|${rivalKey}`, phone ? 89 : 123, phone ? 212 : 240);
  return (
    <div className={`talk-wrap fade-in ${touch ? 'talk-touch' : ''}`} data-modal onClickCapture={guard} onMouseDownCapture={guard} onMouseDown={(e) => e.target === e.currentTarget && onClose?.()} data-testid={testId}>
      <div className="talk panel-gold">
        <DialogBust sprite={sprite} side={bust} />
        <div className="talk-body" ref={bodyRef}>
          <div className="talk-head">
            <h2 className="talk-name" data-testid={nameTestId}>{name}</h2>
            <span className="flex-1" />
            {side}
            {onClose && <button className="btn talk-x" onClick={onClose} aria-label="Cerrar" title="Cerrar (Esc)" data-testid={closeTestId}>✕</button>}
          </div>
          <p className="talk-line" data-testid={lineTestId}>{line}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

/** Tiempo (ms) en que una conversación recién abierta no hace caso a los toques. */
const TALK_GUARD_MS = 400;

/** Elecciones: botones del tamaño de su texto, a la derecha; las peligrosas, a la izquierda, lejos del pulgar. */
const TalkActs = ({ children }: { children: ReactNode[] }) => <div className="talk-acts">{children.filter(Boolean)}</div>;

/** Riesgo de traición en una palabra con su triángulo. */
const TalkRisk = ({ tier }: { tier: RiskTier }) => <span className="talk-risk" style={{ color: RISK_TIER[tier].color }}><RiskBadge tier={tier} size={18} />{RISK_TIER[tier].label}</span>;

function CaptiveModal({ mercId }: { mercId: string }) {
  const m = getMerc(mercId);
  const busy = useGame((s) => !!s.merc?.alive || s.rival.disposition === 'allied');
  const kael = useGame((s) => s.rival.who === 'kael' && s.rival.disposition === 'allied');
  return (
    <TalkPanel sprite={m.sprite} name={m.name} side={<span className="talk-tag">Prisionero</span>} onClose={() => actions.closeModal()} testId="captive-modal"
      line={<>{noName(m.rescueLine ?? '')}{kael && ' Kael lo mira de reojo: «Dos bocas más que alimentar. Tú decides.»'}</>}>
      {busy ? <AllyChoice target={{ kind: 'captive', name: m.name, mercId }} /> : (
        <TalkActs>{[
          <button key="l" className="btn" onClick={() => actions.closeModal()}>Dejarlo para luego</button>,
          <button key="f" className="btn btn-gold" onClick={() => actions.freeCaptive(mercId)} data-testid="captive-free">Romper las cadenas</button>,
        ]}</TalkActs>
      )}
    </TalkPanel>
  );
}

function BodyModal() {
  const exp = useGame((s) => s.expedition);
  const profile = useGame((s) => s.profile);
  if (!exp || !profile) return null;
  return <DungeonStatus />;
}

/** ESTADO en la mazmorra (escritorio, 27/11): el cuerpo y las cuatro tarjetas a la izquierda y la mochila a la derecha.
 *  Tocar una cura y luego la parte (o arrastrarla hasta ella) la aplica con las reglas de siempre: fuera de combate no gasta
 *  turno y la cirugía tarda dos pulsos. Sin curación con monedas. Se abre con la figura del HUD o con H; se cierra con ✕, H o Escape. */
export function DungeonStatus({ combat }: { /** 11/12: la misma ventana en el combate. Curar gasta el turno (onUse) y sin turno no se puede. */ combat?: { body: Body; canAct: boolean; onUse: (itemId: string, region: Region) => void; onClose: () => void } } = {}) {
  const layout = useLayout();
  // 12/12: en tableta también; sin ratón no hay ventanita al pasar por encima, así que el doble toque abre la ficha
  const touchSheet = layout !== 'desktop';
  const [sheet, setSheet] = useState(false);
  const exp = useGame((s) => s.expedition)!;
  const profile = useGame((s) => s.profile)!;
  const [sel, setSel] = useState<Loc | null>(null);
  // 23/12: al soltar lo elegido la ficha se cierra de verdad (si no, el siguiente toque la volvía a abrir)
  useEffect(() => { if (!sel) setSheet(false); }, [sel]);
  useClearOnDrop(useCallback(() => setSel(null), []));
  const drag = useDrag();
  const tap = useTapMove(sel, setSel);
  const body = combat?.body ?? expBody(exp, profile);
  useEffect(() => {
    if (!combat) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); combat.onClose(); } };
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true);
  }, [combat]);
  const stackOf = (l: Loc | null) => (l?.kind === 'grid' && (l.container === 'backpack' || l.container === 'pocket') ? exp[l.container][l.index] : null);
  const isCure = (id?: string | null) => !!id && ['treat', 'heal'].includes(getItem(id).use?.kind ?? '') && getItem(id).use?.kind !== undefined && !(getItem(id).use?.kind === 'treat' && (getItem(id).use as { treat?: string }).treat === 'painkiller');
  const selId = stackOf(sel)?.itemId ?? null;
  const pick = isCure(selId) ? selId : null;
  const shown = drag && !drag.lootId && isCure(drag.itemId) ? drag.itemId : pick;
  const apply = (l: Loc, r: Region) => {
    const id = stackOf(l)?.itemId; if (!id || !usefulOn(body, id, r)) return;
    if (combat) { if (combat.canAct) combat.onUse(id, r); setSel(null); return; }
    if (getItem(id).use?.kind === 'treat') actions.treat(id, r); else actions.useItem(l);
    setSel(null);
  };
  useEffect(() => {
    const f = (e: Event) => { const { region, from } = (e as CustomEvent<{ region: Region; from?: Loc }>).detail; if (from) apply(from, region); };
    window.addEventListener('cr-drop-body', f); return () => window.removeEventListener('cr-drop-body', f);
  });
  const n = needsOf(exp.needs);
  const hurtN = REGIONS.filter((r) => woundsOf(body, r).some((k) => k !== 'hurt' && k !== 'operated')).length;
  const [side, setSide] = useState<'wounds' | 'bag'>(() => (hurtN ? 'wounds' : 'bag'));
  // 11/12: parte elegida: tocar el cuerpo (sin cura elegida) resalta sus heridas en los avisos, y al revés
  const [part, setPart] = useState<Region | null>(null);
  const pickPart = (r: Region) => { if (sel) { apply(sel, r); return; } setPart(part === r ? null : r); setSide('wounds'); };
  // 09/12: interruptor cruz (heridas) / mochila en la cabecera, a la altura de Ordenar y ✕; con heridas abre por las heridas
  const switcher = (
    <IconSeg className="seg-switch" label="Ver" value={side} onChange={setSide} iconSize={24} options={[
      { id: 'wounds', label: 'Heridas', icon: TAB_ICONS.estado, testId: 'status-side-wounds', badge: hurtN, alert: hurtN > 0 },
      { id: 'bag', label: 'Mochila', node: <HudIcon name="bag" px={24} />, testId: 'status-side-bag' },
    ]} />
  );

  return (
    <><StatusAlign on /><DunFrame title="Estado" testId={combat ? 'combat-body-modal' : 'body-modal'} closeId={combat ? 'combat-body-close' : 'body-close'} closeKey={combat ? 'Esc' : 'H'} noSort onClose={combat?.onClose}
      top={<div className="flex items-center gap-2 min-w-0">{switcher}{!combat && !(layout === "desktop") && sel && !pick && side === 'bag' && <ItemActions loc={sel} mode="dungeon" onClear={() => setSel(null)} buttonsOnly />}</div>}
      sheet={touchSheet && !combat && <SheetDrawer open={sheet && !!sel} onClose={() => setSheet(false)}><ItemCard loc={sel} mode="dungeon" onClear={() => setSel(null)} compact /></SheetDrawer>}>
        <div className="dun-col flex flex-col dstatus-left" data-testid="intendencia-status">
          <div className="flex-1 min-h-0 flex items-center justify-center estado-doll" style={{ visibility: 'hidden' }}><BodyMap body={body} shown={shown} onPick={pickPart} sel={part} tall /></div>
          <StatusNeeds body={body} needs={n} prep={exp.prep ?? null} eta={(k) => nextText(k, n, exp.body)} />
        </div>
        <div className="dun-col flex flex-col min-h-0" data-testid="dungeon-status-bag">
          {/* 09/12: la mochila sigue montada debajo (oculta) para que la ventana y el cuerpo no cambien de tamaño al cambiar */}
          <div className="relative flex-1 min-h-0 flex flex-col">
            <div className="flex-1 min-h-0 flex flex-col" style={{ visibility: side === 'wounds' ? 'hidden' : undefined }} aria-hidden={side === 'wounds'}>
              <InvBagColumn sel={sel} setSel={setSel} onSelect={combat ? (l) => setSel(l) : tap.onSelect} onEmpty={combat ? () => setSel(null) : tap.onEmpty} onOpen={touchSheet && !combat ? (l) => { setSel(l); setSheet(true); } : undefined} />
            </div>
            {side === 'wounds' && <div className="absolute inset-0 flex flex-col overflow-y-auto st-alerts-box"><StatusAlerts body={body} needs={n} pact={exp.pact ?? null} sel={part} onSel={setPart} /></div>}
          </div>
        </div>
    </DunFrame></>
  );
}

function MercModal() {
  const ms = useGame((s) => s.merc);
  const contract = useGame((s) => s.profile?.contract);
  if (!ms) return null;
  const m = getMerc(ms.id);
  return (
    <TalkPanel sprite={m.sprite} name={m.name} testId="merc-modal" onClose={() => actions.closeModal()} closeTestId="merc-close"
      side={<span className="talk-tag text-heal">{ms.rescued ? 'Rescatado' : `Contrato · ${contract?.left ?? 0}`} · ♥ {ms.hp}/{mercBaseStats(m).maxHp} · {ms.potions} pociones</span>}
      line={m.hire ?? 'Aquí estoy. Tú abres camino.'}>{null}
    </TalkPanel>
  );
}

/** «Osric: «…»» → «…»: el nombre ya está en el título. */
const noName = (l: string) => l.replace(/^[^«»:]{2,24}: (?=«)/, '');

function RivalModal() {
  const [beat, setBeat] = useState(0);
  const rival = useGame((s) => s.rival);
  const line = useGame((s) => s.rivalLine);
  const allied = rival.disposition === 'allied';
  // En el tutorial, con Osric solo cabe aliarse; ya aliados, no se le puede dejar ni traicionar
  const tut = useGame((s) => !!s.tutorial);
  const onlyAlly = tut && !allied;
  // Ya te acompaña un mercenario y este errante aún no es tu aliado: solo cabe uno
  const conflict = useGame((s) => !!s.merc?.alive) && !allied && !tut && rival.disposition === 'neutral';
  const w = getWanderer(rival.who);
  const first = w.name.split(' ')[0];
  const [askAtk, setAskAtk] = useState(false);
  // 22/12: en el tutorial, Osric habla en dos tiempos: se presenta y luego propone el trato, con la explicación del triángulo dentro
  if (onlyAlly) return (
    <TalkPanel sprite={w.sprite} name={w.name} nameTestId="rival-name" lineTestId="rival-line" testId="rival-modal" side={<TalkRisk tier={riskTier(rival)} />}
      line={beat === 0 ? noName(line ?? w.lines.greet[0]) : '«Te presto mi navaja. A cambio, una parte del botín. ¿Trato?»'}>
      {beat === 1 && <p className="talk-hint"><RiskBadge tier={riskTier(rival)} size={18} /><span><b>Triángulo</b>: <b style={{ color: RISK_TIER.low.color }}>verde</b>, de fiar · <b style={{ color: RISK_TIER.mid.color }}>naranja</b>, dudoso · <b style={{ color: RISK_TIER.high.color }}>rojo</b>, te la jugará.</span></p>}
      <TalkActs>{[beat === 0
        ? <button key="n" className="btn btn-gold" onClick={() => setBeat(1)} data-testid="rival-next">¿Qué propones?</button>
        : <button key="a" className="btn btn-gold" onClick={() => actions.rivalPropose()} data-testid="rival-ally">Aliarse con {first}</button>]}</TalkActs>
    </TalkPanel>
  );
  return (
    <TalkPanel sprite={w.sprite} name={w.name} nameTestId="rival-name" lineTestId="rival-line" testId="rival-modal"
      side={<TalkRisk tier={riskTier(rival)} />} onClose={onlyAlly ? undefined : () => actions.closeModal()} closeTestId="rival-close"
      line={askAtk ? `¿Atacar a ${first}? Lucharéis hasta que uno caiga o huya.` : line ? noName(line) : (allied ? '«¿Qué pasa? Mantén los ojos abiertos.»' : `${first} te observa, la mano cerca del arma. No parece hostil… todavía.`)}>
      {conflict ? <AllyChoice target={{ kind: 'rival', name: w.name, risk: rival.risk }} /> : (
        askAtk ? (
          <TalkActs>{[
            <button key="y" className="btn btn-danger" onClick={() => { setAskAtk(false); actions.rivalAttack(); }} data-testid="rival-attack-yes">Sí, atacar a {first}</button>,
            <button key="n" className="btn" onClick={() => setAskAtk(false)} data-testid="rival-attack-no">No</button>,
          ]}</TalkActs>
        ) : (
        // 09/12: las elecciones peligrosas van a la izquierda, lejos del pulgar y del botón «Usar»
        <TalkActs>{[
          !allied && !onlyAlly && <button key="x" className="btn btn-danger" onClick={() => setAskAtk(true)} data-testid="rival-attack">Atacar</button>,
          allied && !tut && <button key="b" className="btn btn-danger" onClick={() => actions.askBetray()} data-testid="rival-betray">Traicionar</button>,
          !onlyAlly && <button key="t" className="btn" onClick={() => actions.rivalTalk()} data-testid="rival-talk">Hablar</button>,
          !allied && !onlyAlly && <button key="i" className="btn" onClick={() => actions.rivalIgnore()} data-testid="rival-ignore">Seguir tu camino</button>,
          allied && !tut && <button key="l" className="btn" onClick={() => actions.rivalLeave()} data-testid="rival-leave">Separar caminos</button>,
          !allied && <button key="a" className="btn btn-gold" onClick={() => actions.rivalPropose()} data-testid="rival-ally">Aliarse</button>,
        ]}</TalkActs>
        )
      )}
    </TalkPanel>
  );
}

/** En el portal, el errante aliado pide su parte: pagar, negarte o atacarle. */
function RivalDemand() {
  const s = useGame((x) => x);
  const m = s.modal;
  if (m?.type !== 'rivalDemand' || !s.expedition) return null;
  const w = getWanderer(s.rival.who);
  const first = w.name.split(' ')[0];
  const pay = planPayment(s.expedition.backpack, s.expedition.pocket, m.amount);
  return (
    <TalkPanel sprite={w.sprite} name={`${first} quiere su parte`} testId="rival-demand" onClose={() => actions.closeModal()} closeTestId="rival-later"
      side={<b className="talk-amount" data-testid="rival-demand-plan">{m.amount} monedas</b>}
      line={<>{noName(m.line)}{pay.items.length > 0 && <span className="talk-note"> Te faltan monedas: se cobra el resto con {pay.items.map((x) => getItem(x.itemId).name).join(', ')}.</span>}{pay.short && <span className="talk-note"> Ni con todo llega: se lleva lo que tienes.</span>}</>}>
      <TalkActs>{[
        <button key="s" className="btn btn-danger" onClick={() => actions.confirmBetray()} data-testid="rival-strike">Atacarle</button>,
        <button key="r" className="btn btn-danger" onClick={() => actions.refuseRival()} data-testid="rival-refuse">Negarte</button>,
        <button key="p" className="btn btn-gold" onClick={() => actions.payRival()} data-testid="rival-pay">Pagar y cruzar</button>,
      ]}</TalkActs>
    </TalkPanel>
  );
}

function ConfirmBetray() {
  return (
    <Modal onClose={() => actions.closeModal()} testId="confirm-betray">
      <h2 className="panel-title text-xl text-blood mb-2">¿Traicionar a {getWanderer(getState().rival.who).name.split(' ')[0]}?</h2>
      <p className="font-body text-lg">Romperás la alianza y lo atacarás por sorpresa (empezará aturdido). <b className="text-blood">Lucharéis a muerte, sin posibilidad de huir.</b> Si ganas, te quedas con todo lo que lleva y su oro. Si pierdes, mueres aquí y la mazmorra se queda con tu equipo.</p>
      <div className="flex gap-2 mt-4">
        <button className="btn btn-danger" onClick={() => actions.confirmBetray()} data-testid="confirm-betray-yes">Sí, es una traición</button>
        <button className="btn" onClick={() => actions.closeModal()}>No, era un error</button>
      </div>
    </Modal>
  );
}

function DungeonInventory() {
  const [sheet, setSheet] = useState(false);
  const s = useGame((x) => x);
  const layout = useLayout();
  const [sel, setSel] = useState<Loc | null>(null);
  // 23/12: al soltar lo elegido la ficha se cierra de verdad (si no, el siguiente toque la volvía a abrir)
  useEffect(() => { if (!sel) setSheet(false); }, [sel]);
  useClearOnDrop(useCallback(() => setSel(null), []));
  const clear = useCallback(() => setSel(null), []);
  const tap = useTapMove(sel, setSel);
  if (!s.expedition || !s.profile) return null;
  const ch = s.profile.character;
  const stats = expStats(ch.classId, ch.level, s.expedition);
  // Lo que cambia de verdad en combate: pacto del altar, necesidades (máximo del recurso) y heridas (daño e iniciativa)
  const effStats = (() => {
    const exp = s.expedition!, body = expBody(exp, s.profile!), needs = needsOf(exp.needs);
    const e = { ...playerCombatant(ch, exp.equipment, exp.hp, exp.mp, {}, undefined, { needs, pact: exp.pact ?? null, foodBuffs: exp.foodBuffs }).stats };
    e.atk = Math.round(e.atk * offenseMult(body)); e.mag = Math.round(e.mag * offenseMult(body));
    e.spd = Math.round(e.spd * initiativeMult(body, exhaustionLoss(needs)));
    return e;
  })();
  // 23/12: la columna del equipo cabe sin desplazar: el retrato (26 px de alto por escala) y las casillas se ajustan al hueco que
  // dejan los atributos; el alto lo manda la mochila
  const base = layout === 'phone' ? Math.max(4, Math.floor(window.innerHeight / 42)) : layout === 'tablet' ? 10 : 12;
  const [eqFit, setEqFit] = useState<{ scale: number; slot: number | null }>({ scale: base, slot: null });
  useLayoutEffect(() => {
    const fit = () => {
      const left = document.querySelector('[data-testid=dungeon-inventory] .dun-inv-left') as HTMLElement | null, st = left?.querySelector('[data-testid=stats]') as HTMLElement | null;
      const bag = document.querySelector('[data-testid=dungeon-inventory] .dun-bagcol') as HTMLElement | null, cell = left?.querySelector('[data-testid=equipment] .slot') as HTMLElement | null;
      if (!left || !st || !bag || !cell) return;
      const cs = getComputedStyle(left), H = layout === 'phone' ? left.clientHeight - (parseFloat(cs.paddingTop) || 0) : Math.min(bag.offsetHeight, left.clientHeight);
      const avail = H - st.offsetHeight - (parseFloat(cs.rowGap) || 0);
      if (avail < 80) return;
      const scale = Math.max(3, Math.min(base, Math.floor(avail / 26)));
      const label = cell.parentElement!.offsetHeight - cell.offsetHeight; // rótulo de la casilla
      const s = Math.floor((avail - 3 * 4) / 4 - label);
      const slot = layout === 'phone' || s >= 52 ? null : Math.max(layout === 'tablet' ? 44 : 34, s);
      setEqFit((p) => (p.scale === scale && p.slot === slot ? p : { scale, slot }));
    };
    fit(); const t = window.setTimeout(fit, 90); window.addEventListener('resize', fit);
    return () => { window.clearTimeout(t); window.removeEventListener('resize', fit); };
  });
  return (
    <><StatsAlign on /><DunFrame title="Inventario" testId="dungeon-inventory" closeId="btn-close-inventory" closeKey="I"
      top={layout !== 'desktop' && sel && <ItemActions loc={sel} mode="dungeon" onClear={clear} buttonsOnly />}
      sheet={layout !== 'desktop' && <SheetDrawer open={sheet && !!sel} onClose={() => setSheet(false)}><ItemCard loc={sel} mode="dungeon" onClear={clear} compact /></SheetDrawer>}>
      <div className={layout !== 'phone' ? 'dun-col flex flex-col gap-4 dun-inv-left' : 'dun-col flex flex-col gap-2 dun-inv-left'} style={eqFit.slot ? { ['--slot' as string]: `${eqFit.slot}px`, ['--slot-big' as string]: `${eqFit.slot}px`, ['--dun-slot' as string]: `${eqFit.slot}px` } : undefined}>
        <EquipmentView equipment={s.expedition.equipment} selected={sel} onSelect={tap.onSelect} onEmpty={tap.onEmpty} onOpen={layout !== 'desktop' ? (l) => { setSel(l); setSheet(true); } : undefined} mode="dungeon" portrait={<PlayerSprite scale={eqFit.scale} />} />
        <StatsList stats={stats} eff={effStats} resourceName={CLASSES[ch.classId].resourceName} grouped={layout !== 'phone' ? 'two' : true} />
      </div>
      <div className="dun-col"><InvBagColumn sel={sel} setSel={setSel} onSelect={tap.onSelect} onEmpty={tap.onEmpty} onOpen={layout !== 'desktop' ? (l) => { setSel(l); setSheet(true); } : undefined} /></div>
    </DunFrame></>
  );
}

/** Escritorio y tableta (Estado): la ficha de vida de arriba a la altura de la mochila; la línea de las necesidades a la del
 *  bolsillo y las necesidades centradas entre esa línea y el final de la barra de carga. */
function statusFit() {
  const root = document.querySelector(':is([data-testid=body-modal],[data-testid=combat-body-modal])'); if (!root) return;
  const left = root.querySelector('.dstatus-left') as HTMLElement | null, doll = root.querySelector('.estado-doll') as HTMLElement | null;
  const needs = root.querySelector('.estado-needs') as HTMLElement | null, bag = root.querySelector('[data-testid=bag-grid] .slot') as HTMLElement | null;
  const pocket = root.querySelector('[data-testid=pocket-row]') as HTMLElement | null, bar = root.querySelector('.dun-bagcol > :last-child') as HTMLElement | null;
  const head = root.querySelector('[data-testid=body-row-head]') as HTMLElement | null;
  // 09/12: el interruptor empieza en la primera casilla de la mochila y la ✕ acaba en la última (alineados en vertical)
  const sw = root.querySelector('.seg-switch') as HTMLElement | null, cl = root.querySelector('.dun-close') as HTMLElement | null, gridR = root.querySelector('[data-testid=bag-grid]') as HTMLElement | null;
  if (sw && cl && gridR && bar) {
    sw.style.transform = ''; cl.style.transform = '';
    const g = gridR.getBoundingClientRect(), bb2 = bar.getBoundingClientRect(), pk2 = pocket?.getBoundingClientRect();
    const L = Math.min(g.left, bb2.left), R = Math.max(g.right, bb2.right, pk2?.right ?? 0);
    sw.style.transform = `translateX(${Math.round(L - sw.getBoundingClientRect().left)}px)`;
    cl.style.transform = `translateX(${Math.round(R - cl.getBoundingClientRect().right)}px)`;
  }
  // 09/12: la zona de avisos encaja justo con el contorno de la mochila (de su primera casilla a la barra de carga)
  const box = root.querySelector('.st-alerts-box') as HTMLElement | null, grid = root.querySelector('[data-testid=bag-grid]') as HTMLElement | null;
  if (box && grid && bar && box.offsetParent) {
    const o = box.offsetParent.getBoundingClientRect(), g = grid.getBoundingClientRect(), b = bar.getBoundingClientRect(), pk = pocket?.getBoundingClientRect();
    const w = `${Math.max(g.right, b.right, pk?.right ?? 0) - Math.min(g.left, b.left)}px`;
    const st = box.style;
    st.setProperty('inset', 'auto', 'important'); st.setProperty('left', `${Math.min(g.left, b.left) - o.left}px`, 'important'); st.setProperty('top', `${g.top - o.top}px`, 'important');
    for (const k of ['width', 'min-width', 'max-width']) st.setProperty(k, w, 'important');
    st.setProperty('height', `${b.bottom - g.top}px`, 'important');
  }
  if (!left || !doll || !needs || !bag || !pocket || !bar || !head) return;
  const lt = left.getBoundingClientRect().top, pt = pocket.getBoundingClientRect().top + 6, bb = bar.getBoundingClientRect().bottom;
  needs.style.height = `${bb - pt - 4}px`; needs.style.paddingTop = '12px';
  doll.style.flex = 'none'; doll.style.padding = '0'; doll.style.transform = '';
  doll.style.height = `${pt - lt}px`;
  const d = head.getBoundingClientRect().top - bag.getBoundingClientRect().top;
  doll.style.transform = `translateY(${-d}px)`;
}

function StatusAlign({ on }: { on: boolean }) {
  // Se reajusta en cada pintado (la mochila puede cambiar de tamaño)
  useLayoutEffect(() => {
    if (!on) return;
    statusFit();
    window.addEventListener('resize', statusFit);
    return () => window.removeEventListener('resize', statusFit);
  });
  // 09/12: el cuerpo se enseña ya colocado: al abrir se ajusta en cada fotograma hasta que su medida no cambia.
  // Solo al montarse (antes se reiniciaba con cada pintado y, con el reloj de la mazmorra, tardaba en aparecer).
  useLayoutEffect(() => {
    if (!on) return;
    const show = () => { const d = document.querySelector(':is([data-testid=body-modal],[data-testid=combat-body-modal]) .estado-doll') as HTMLElement | null; if (d) d.style.visibility = 'visible'; };
    let last = '', same = 0, frames = 0, raf = 0;
    const settle = () => {
      statusFit();
      const h = document.querySelector(':is([data-testid=body-modal],[data-testid=combat-body-modal]) [data-testid=body-row-head]')?.getBoundingClientRect();
      const key = h ? `${Math.round(h.width)}x${Math.round(h.height)}` : '';
      same = key && key === last ? same + 1 : 0; last = key;
      if (same >= 2 || ++frames > 20) { show(); return; }
      raf = requestAnimationFrame(settle);
    };
    raf = requestAnimationFrame(settle);
    const t = window.setTimeout(show, 350);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(t); };
  }, [on]);
  return null;
}

/** Escritorio: los atributos empiezan (su línea) entre las dos últimas filas de la mochila y acaban a ras de la barra de carga. */
function StatsAlign({ on }: { on: boolean }) {
  useLayoutEffect(() => {
    if (!on) return;
    const fit = () => {
      const st = document.querySelector('.dun-inv-left [data-testid=stats]') as HTMLElement | null;
      const bag = document.querySelector('[data-testid=dungeon-inventory] [data-testid=bag-grid]') as HTMLElement | null;
      const bar = document.querySelector('[data-testid=dungeon-inventory] .dun-bagcol > :last-child') as HTMLElement | null;
      if (!st || !bag || !bar) return;
      const tops = [...new Set([...bag.querySelectorAll('.slot')].map((x) => Math.round(x.getBoundingClientRect().top)))].sort((a, b) => a - b);
      if (tops.length < 2) return;
      // 05/12: la casilla más pequeña (la primera puede ser un objeto grande, p. ej. una espada en vertical)
      const cell = Math.min(...[...bag.querySelectorAll('.slot')].map((x) => x.getBoundingClientRect().height).filter((h) => h > 0));
      const mid = (tops[tops.length - 2] + cell + tops[tops.length - 1]) / 2;
      const bottom = bar.getBoundingClientRect().bottom;
      st.style.height = `${Math.max(60, bottom - mid)}px`;
      st.style.marginTop = 'auto';
      st.style.marginBottom = `${Math.max(0, (st.parentElement!.getBoundingClientRect().bottom) - bottom)}px`;
      // Móvil: las casillas de equipo llenan el alto hasta la línea y la primera fila queda a ras de la mochila
      const left = st.parentElement!, eq = left.querySelector('[data-testid=equipment]') as HTMLElement | null;
      const b0 = (bag.querySelector('.slot') as HTMLElement).getBoundingClientRect().top;
      if (eq && left.closest('.is-phone')) {
        const size = Math.max(30, Math.floor((mid - 12 - b0 - 3 * 4) / 4) - 3);
        eq.style.setProperty('--slot', `${size}px`); eq.style.setProperty('--slot-big', `${size}px`);
        left.style.paddingTop = '0px';
        const e0 = (eq.querySelector('.slot') as HTMLElement | null)?.getBoundingClientRect().top;
        if (e0 !== undefined) left.style.paddingTop = `${Math.max(0, b0 - e0)}px`;
      }
    };
    fit(); const t = window.setTimeout(fit, 60);
    window.addEventListener('resize', fit);
    return () => { window.clearTimeout(t); window.removeEventListener('resize', fit); };
  });
  return null;
}

/** Como en el Alijo: tocar un objeto lo elige (o lo suelta si ya estaba elegido); con uno elegido, tocar una casilla libre o una
 *  ranura de equipo lo lleva allí (o lo equipa, cambiando lo puesto). */
function useTapMove(sel: Loc | null, setSel: (l: Loc | null) => void) {
  const same = (a: Loc | null, b: Loc) => !!a && JSON.stringify(a) === JSON.stringify(b);
  const onSelect = (l: Loc) => {
    if (sel && sel.kind === 'grid' && l.kind === 'equip') { actions.transfer(sel, l); setSel(null); return; }
    setSel(same(sel, l) ? null : l);
  };
  const onEmpty = (l: Loc) => { if (!sel) return; actions.transfer(sel, l); setSel(null); };
  return { onSelect, onEmpty };
}

/** Marco común de Inventario y Estado en la mazmorra: siempre en ventana (28/11; en móvil, compacta),
 *  con la misma cabecera (título, Ordenar y ✕) y dos columnas que se desplazan por separado si no caben. */
/** 05/12: al arrastrar un objeto de la mochila fuera del inventario, pregunta si tirarlo al suelo. */
function DropOutConfirm() {
  const [loc, setLoc] = useState<Loc | null>(null);
  const exp = useGame((x) => x.expedition);
  useEffect(() => { const h = (e: Event) => setLoc((e as CustomEvent<Loc>).detail); window.addEventListener('gv-drop-out', h); return () => window.removeEventListener('gv-drop-out', h); }, []);
  if (!loc || !exp || loc.kind !== 'grid') return null;
  const st = exp.backpack[loc.index];
  if (!st) return null;
  return (
    <div className="fixed inset-0" style={{ zIndex: 90 }}><Modal onClose={() => setLoc(null)} testId="drop-out-confirm">
      <h2 className="panel-title text-lg mb-2">¿Soltar {getItem(st.itemId).name}{st.qty > 1 ? ` ×${st.qty}` : ''}?</h2>
      <p className="font-body text-stone-300 mb-4">Queda en una bolsa en el suelo, donde estás.</p>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn" style={{ minHeight: 48 }} onClick={() => setLoc(null)} data-testid="drop-out-cancel">Cancelar</button>
        <button className="btn btn-danger" style={{ minHeight: 48 }} onClick={() => { actions.dropItem(loc); setLoc(null); }} data-testid="drop-out-ok">Soltar</button>
      </div>
    </Modal></div>
  );
}

function DunFrame({ title, testId, closeId, closeKey, children, top, sheet, cls = '', noSort = false, onClose = () => actions.closeModal() }: { /** 09/12: sin «Ordenar» (Estado). */ noSort?: boolean; /** Clase extra de la ventana (botín: `dun-loot`). */ cls?: string; title: string; testId: string; closeId: string; closeKey: string; children: ReactNode; onClose?: () => void; /** Acciones del objeto elegido, en la cabecera junto a Ordenar y ✕. */ top?: ReactNode; /** Cajón de la ficha (móvil y tableta). */ sheet?: ReactNode }) {
  const layout = useLayout();
  // Misma rejilla que el cuerpo: el título sobre la columna izquierda; sobre la mochila, las acciones (desde su primera casilla)
  // y Ordenar (hasta su última casilla); en el móvil, ✕ queda encima del bolsillo.
  const head = (
    <div className="dun-head mb-3 shrink-0"><h2 className="panel-title text-xl shrink-0 self-center">{title}</h2>
      <div className="flex gap-2 items-center min-w-0">
        <div className="dun-top min-w-0 flex-1">{top}</div>
        {!noSort && <button className="btn icon-btn shrink-0" style={{ minWidth: 44, minHeight: 44 }} onClick={() => { actions.groupGold('backpack'); actions.sortContainer('backpack'); }} aria-label="Ordenar la mochila" title="Ordenar: agrupa el oro y ordena la mochila" data-testid="btn-sort-bag"><PixelIcon rows={SORT_ICON} size={24} color="currentColor" /></button>}
        <button className="btn icon-btn shrink-0 dun-close" style={{ minWidth: 44, minHeight: 44 }} onClick={onClose} aria-label={`Cerrar (${closeKey} o Escape)`} title={`Cerrar · ${closeKey}`} data-testid={closeId}>✕</button></div></div>
  );
  const phone = layout === 'phone';
  // 13/12: la ventana no se ve hasta que sus medidas se asientan (en el móvil la casilla se calcula en dos pasos);
  // después entra entera con un fundido. Así nada salta dentro (p. ej. «Coger» en el botín).
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => { let a = 0, b = 0; a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setReady(true)); }); return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); }; }, []);
  return (
    <div className={`absolute inset-0 z-50 flex items-center justify-center bg-black/70 ${ready ? 'fade-in' : 'dun-wait'}`} data-modal data-ready={ready || undefined} onMouseDown={(e) => e.target === e.currentTarget && onClose()} data-testid={testId} role="dialog" aria-label={title}>
      <div className={`panel panel-gold dun-win ${phone ? 'is-phone' : ''} ${cls}`}>{head}<div className="dun-grid">{children}</div></div>{sheet}
    </div>
  );
}

/** Columna de la mochila del inventario (escritorio): casillas que llenan el ancho, alineadas con la barra de carga. */
function InvBagColumn({ sel, setSel, onOpen, onSelect, onEmpty, lootId, onQuickBag }: { sel: Loc | null; setSel: (l: Loc | null) => void; onSelect?: (l: Loc) => void; onEmpty?: (l: Loc) => void; /** Botín abierto: la mochila acepta lo que se suelta desde él. */ lootId?: string; /** Doble toque en la mochila (botín: devolverlo al cofre). */ onQuickBag?: (l: Loc) => void; /** Móvil: doble toque abre la ficha en lugar de la acción rápida. */ onOpen?: (l: Loc) => void }) {
  const exp = useGame((x) => x.expedition)!;
  const tutorial = useGame((x) => x.tutorial);
  const ref = useRef<HTMLDivElement | null>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current; if (!el || typeof ResizeObserver === 'undefined') return;
    // Primera medida antes de pintar: sin ella las casillas cambian de tamaño en el primer cuadro
    { const cs = getComputedStyle(el); setW(el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0)); }
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(el); return () => ro.disconnect();
  }, []);
  // Al usar, mover o equipar lo elegido, la casilla deja de quedar marcada en amarillo.
  const selUid = useRef<string | null>(null);
  const selKey = useRef('');
  const key = sel ? JSON.stringify(sel) : '';
  if (key !== selKey.current) { selKey.current = key; selUid.current = null; }
  const atSel = sel ? stackAt({ backpack: exp.backpack, pocket: exp.pocket, equipment: exp.equipment, stash: [], shared: [], loot: [] }, sel) : null;
  useEffect(() => {
    if (!sel || (sel.kind === 'grid' && sel.container === 'loot')) { selUid.current = null; return; }
    if (!atSel || (selUid.current && atSel.uid !== selUid.current)) { setSel(null); selUid.current = null; return; }
    selUid.current = atSel.uid;
  }, [sel, atSel, setSel]);
  const layout = useLayout(), phone = layout === 'phone';
  // En el móvil, casillas de 44 px: así caben la mochila, la carga y el bolsillo sin desplazar.
  // Móvil: la cabecera alinea ✕ con el bolsillo y Ordenar con la última casilla de la mochila (medidas reales tras pintar)
  useLayoutEffect(() => {
    const el = ref.current; const win = el?.closest('.dun-win') as HTMLElement | null; if (!el || !win || !phone) return;
    const bag = el.querySelector('[data-testid=bag-grid]') as HTMLElement | null, pk = el.querySelector('[data-testid=pocket-col]') as HTMLElement | null;
    if (!bag || !pk) return;
    const b = { right: Math.max(...[...bag.querySelectorAll('.slot')].map((x) => x.getBoundingClientRect().right)) }, k = (pk.querySelector('.slot') ?? pk).getBoundingClientRect();
    win.style.setProperty('--dun-slot', `${k.width}px`); win.style.setProperty('--dun-close-mr', `${Math.max(0, pk.getBoundingClientRect().right - k.right)}px`); win.style.setProperty('--dun-pocket-gap', `${Math.max(0, k.left - b.right - 8)}px`);
  });
  // En el móvil la mochila (6) y el bolsillo (1, a la derecha) llenan juntos el ancho: así la carga y la cabecera acaban en el mismo borde.
  // Mochilas de 30 y 36 casillas: mismas casillas; la rejilla enseña 4 filas y el resto se ve con scroll
  const extra = Math.max(0, Math.max(...Object.values(BAG_SIZES)) - exp.backpack.length);
  const slot = w ? (phone ? Math.max(26, Math.min(64, Math.floor((w - 6 * 4 - 36) / 7), Math.floor((window.innerHeight - 48) / 7) - 4)) : Math.max(44, Math.min(84, Math.floor((w - 5 * 4 - 12) / 6), Math.floor((window.innerHeight - 280) / 7)))) : 60;
  // La rejilla siempre mide lo de la mochila más grande: las casillas que tu mochila no tiene salen apagadas
  // Móvil (01/12): la ventana mide dos columnas iguales del ancho de la mochila
  useLayoutEffect(() => { const win = ref.current?.closest('.dun-win') as HTMLElement | null; if (win) win.style.setProperty('--dun-slot', `${slot}px`); if (win && phone) { win.style.setProperty('--dun-bagw', `${slot * 7 + 24 + 12 + 12 + 12}px`); win.style.setProperty('--dun-btn', `${slot}px`); } }, [slot, phone]);
  // Móvil: Ordenar y ✕ acaban justo en el borde derecho de la última casilla (medido tras pintar)
  useLayoutEffect(() => {
    if (!phone) return;
    const fit = () => {
    const win = ref.current?.closest('.dun-win') as HTMLElement | null; const head = win?.querySelector('.dun-head>div') as HTMLElement | null;
    const cells = [...(ref.current?.querySelectorAll('[data-testid=bag-grid] .slot, [data-testid=pocket-col] .slot') ?? [])].map((x) => x.getBoundingClientRect());
    if (!head || !cells.length) return;
    const l = Math.min(...cells.map((r) => r.left)), r = Math.max(...cells.map((c) => c.right));
    win!.style.setProperty('--dun-bagvis', `${r - l}px`);
    const col = ref.current!.closest('.dun-col') as HTMLElement | null;
    // ✕ encima del bolsillo y Ordenar encima de la última columna de la mochila
    const pk = ref.current?.querySelector('[data-testid=pocket-col] .slot') as HTMLElement | null;
    const bagR = Math.max(...[...(ref.current?.querySelectorAll('[data-testid=bag-grid] .slot') ?? [])].map((x) => x.getBoundingClientRect().right));
    if (pk) head.style.gap = `${pk.getBoundingClientRect().left - bagR}px`;
    if (col) { head.style.justifySelf = 'start'; head.style.marginLeft = `${l - col.getBoundingClientRect().left}px`; }
    };
    fit(); const t = window.setTimeout(fit, 80);
    window.addEventListener('resize', fit);
    return () => { window.clearTimeout(t); window.removeEventListener('resize', fit); };
  });
  // 01/12: también en móvil el bolsillo va en fila bajo la mochila (como en escritorio) y se ven todas las casillas
  // 01/12 (3): en móvil a pantalla completa, el bolsillo vuelve a la derecha en columna: así caben las 6 filas con casillas más grandes
  const colPocket = phone;
  const lockedCells = extra > 0 && <div className="grid gap-1 slot-grid bag-locked" style={{ gridTemplateColumns: 'repeat(6, var(--slot))' }} data-testid="bag-locked">
    {Array.from({ length: extra }, (_, i) => <div key={i} className="slot slot-off" style={{ width: 'var(--slot)', height: 'var(--slot)' }} title="Consigue una mochila más grande para usar esta casilla" aria-hidden />)}
  </div>;
  return (
    <div ref={ref} className="dun-bagcol" style={{ ['--slot' as string]: `${slot}px`, ['--slot-big' as string]: `${slot}px` }}>
      {colPocket ? (
        // (Antes, en móvil) el bolsillo en columna a la derecha de la mochila (sobra ancho y falta alto)
        <div className="flex gap-3 items-start">
          <div data-testid="bag-grid" className="w-fit">
      <GridView grid={exp.backpack} container="backpack" cols={6} equipment={exp.equipment} mode="dungeon" selected={sel} onSelect={onSelect ?? setSel} onEmpty={onEmpty}
        lootId={lootId} onQuick={(l, st) => (onQuickBag ? onQuickBag(l) : onOpen ? onOpen(l) : getItem(st.itemId).slot ? actions.quickEquip(l) : getItem(st.itemId).use ? actions.useItem(l) : undefined)} />
      {lockedCells}
          </div>
          <div className="flex flex-col items-center gap-1" data-testid="pocket-col" title="Bolsillo seguro: no se pierde al morir" aria-label="Bolsillo seguro"><GridView grid={exp.pocket} container="pocket" cols={1} equipment={exp.equipment} mode="dungeon" selected={sel} onSelect={onSelect ?? setSel} onEmpty={onEmpty} onQuick={(l) => (onOpen ? onOpen(l) : actions.quickMove(l, 'backpack'))} /><span className="text-gold opacity-80 flex items-center justify-center" style={{ height: `${slot}px`, marginTop: -6 }} data-testid="pocket-lock"><LockGlyph /></span><span className="pocket-word">Bolsillo</span><QuickPotionSlot /></div>
        </div>
      ) : (<div data-testid="bag-grid">
      <GridView grid={exp.backpack} container="backpack" cols={6} equipment={exp.equipment} mode="dungeon" selected={sel} onSelect={onSelect ?? setSel} onEmpty={onEmpty}
        lootId={lootId} onQuick={(l, st) => (onQuickBag ? onQuickBag(l) : onOpen ? onOpen(l) : getItem(st.itemId).slot ? actions.quickEquip(l) : getItem(st.itemId).use ? actions.useItem(l) : undefined)} />
      {/* Escritorio: la rejilla siempre mide lo de la mochila más grande; las casillas que tu mochila no tiene salen apagadas con candado */}
      {lockedCells}
      </div>)}
      {!colPocket && <div className={`${phone ? 'mt-2' : 'mt-3'} flex items-center gap-3`} data-testid="pocket-row">
        {/* 24/12: el mismo orden que en el Alijo: poción rápida a la izquierda y bolsillo seguro a la derecha */}
        <QuickPotionSlot className="ml-1.5" />
        <span className="pocket-lock ml-auto text-gold flex items-center gap-2" title="Bolsillo seguro: no se pierde al morir" aria-label="Bolsillo seguro"><LockGlyph scale={3} /><span className="al-box-t pocket-word" style={{ margin: 0 }}>Bolsillo</span></span>
        <GridView grid={exp.pocket} container="pocket" cols={3} equipment={exp.equipment} mode="dungeon" selected={sel} onSelect={onSelect ?? setSel} onEmpty={onEmpty} onQuick={(l) => (onOpen ? onOpen(l) : actions.quickMove(l, 'backpack'))} />
      </div>}
      {!tutorial && <CarryBar className={phone ? 'mt-2 carry-fit' : 'mt-3'} />}
    </div>
  );
}

function PauseModal() {
  const [settings, setSettings] = useState(false);
  const [giveUp, setGiveUp] = useState(false);
  if (settings) return <SettingsModal onClose={() => setSettings(false)} />;
  return (
    <Modal onClose={() => actions.closeModal()} testId="pause">
      <h2 className="panel-title text-xl mb-1">Pausa</h2>
      <p className="font-body text-stone-300 mb-4">El reloj de la cripta no se detiene.</p>
      <div className="flex flex-col gap-2">
        <button className="btn btn-gold" onClick={() => actions.closeModal()}>Continuar</button>
        <button className="btn" onClick={() => setSettings(true)}>Ajustes</button>
        <div className="pause-sep" />
        {!giveUp ? (
          <button className="btn btn-danger" onClick={() => setGiveUp(true)} data-testid="btn-give-up">Abandonar la expedición…</button>
        ) : (
          <div className="panel p-3 border-blood">
            <p className="font-body text-lg mb-2">Rendirte cuenta como una muerte: <b className="text-blood">perderás todo lo que llevas encima</b>.</p>
            <div className="flex gap-2">
              <button className="btn btn-danger" onClick={() => void actions.finishExpedition('died')}>Rendirme</button>
              <button className="btn" onClick={() => setGiveUp(false)}>Seguir luchando</button>
            </div>
          </div>
        )}
      </div>
      <div className="mt-4 text-sm text-stone-300">Controles completos en Ajustes › Controles</div>
    </Modal>
  );
}

function InteractMenu({ options }: { options: string[] }) {
  return (
    <div className="absolute left-1/2 -translate-x-1/2 bottom-6 z-50 panel panel-gold p-3 w-80 fade-in" data-testid="interact-menu" role="menu">
      <div className="text-sm text-stone-300 mb-2">¿Qué quieres hacer?</div>
      <div className="flex flex-col gap-1.5">
        {options.map((o, i) => (
          <button key={o} className="btn text-left flex items-center gap-2" onClick={() => activeScene?.chooseInteraction(i)} data-testid={`interact-${i}`} autoFocus={i === 0} role="menuitem">
            <kbd className="text-xs bg-black/40 px-1.5">{i + 1}</kbd>{o}
          </button>
        ))}
      </div>
      <button className="btn w-full mt-2 text-sm" onClick={() => actions.closeModal()}>Cancelar <kbd className="opacity-60">Esc</kbd></button>
    </div>
  );
}


/**
 * Solo cabe un aliado (13/11): con alguien ya contigo, el nuevo (errante o prisionero) se decide aquí.
 * Quedarte con el tuyo, separar caminos o traicionarle; cada opción con su consecuencia en una línea.
 */
function AllyChoice({ target }: { target: { kind: 'rival'; name: string; risk: RiskLevel } | { kind: 'captive'; name: string; mercId: string } }) {
  const merc = useGame((s) => s.merc);
  const rival = useGame((s) => s.rival);
  const curMerc = merc?.alive ? getMerc(merc.id) : null;
  const cur = curMerc ? { name: curMerc.name, sprite: curMerc.sprite, tag: merc!.rescued ? 'Rescatado' : 'Contrato de Grizk' } : { name: getWanderer(rival.who).name, sprite: getWanderer(rival.who).sprite, tag: getWanderer(rival.who).title };
  const first = (n: string) => n.split(' ')[0];
  const newFirst = first(target.name), curFirst = first(cur.name);
  const red = target.kind === 'rival' && riskTier(rival) === 'high';
  const partLine = curMerc
    ? (merc!.rescued ? `${curFirst} sigue su propio camino y no llegará al Bastión.` : `${curFirst} vuelve al Bastión sano. Esta bajada del contrato se pierde, sin enfadar a Grizk.`)
    : `${curFirst} se lleva ya su parte del oro encontrado y se va sin rencor.`;
  // 11/12 (simple): tres tarjetas centradas: icono, verbo y a quién; el detalle (consecuencias) en el tooltip
  const rep = curMerc ? (merc!.rescued ? GRIZK_REP.betrayRescued : GRIZK_REP.betrayContract) : 0;
  const betrayTip = curMerc ? `Combate a muerte contra ${curFirst}. ${rep} de reputación con Grizk.${target.kind === 'rival' ? ` ${newFirst} se fiará menos de ti.` : ''}` : `Combate contra ${curFirst} (empieza aturdido). Si ganas, te quedas con lo que lleva.${rival.who === 'kael' ? ' Baja la confianza de Kael.' : ''}`;
  const opts: { id: string; icon: string; cls: string; label: string; line: string; tip: string; run: () => void }[] = [
    { id: 'keep', icon: '⛨', cls: 'ac-keep', label: 'Mantener', line: `Seguir con ${curFirst}`, tip: target.kind === 'captive' ? `${newFirst} sigue encadenado; puedes volver a por él.` : `${newFirst} se queda aquí.`, run: () => actions.allyKeep() },
    { id: 'part', icon: '⇋', cls: 'ac-part', label: 'Cambiar', line: target.kind === 'captive' ? `Liberar a ${newFirst}` : `Aliarte con ${newFirst}`, tip: partLine, run: () => actions.allyPart() },
    { id: 'betray', icon: '⚔', cls: 'ac-betray', label: 'Traicionar', line: `Atacar a ${curFirst}`, tip: betrayTip, run: () => actions.allyBetray() },
    ...(target.kind === 'captive' ? [{ id: 'release', icon: '⛓', cls: 'ac-keep', label: 'Soltar', line: 'Romper sus cadenas', tip: `No se une a ti. +${GRIZK_REP.releaseCaptive} de reputación con Grizk.`, run: () => actions.releaseCaptive(target.mercId) }] : []),
  ];
  return (
    <div data-testid="ally-choice" className="ally-choice">
      {red && <div className="panel border-blood text-blood px-3 py-2 mt-3 text-sm font-body">☠ Riesgo muy alto: es muy probable que {newFirst} te traicione.</div>}
      <span className="sr-only" data-testid="ally-current">{cur.name} · {cur.tag}</span>
      <div className="ac-sep" />
      <div className={`ac-opts ${opts.length > 3 ? 'four' : ''}`}>
        {opts.map((o) => (
          <button key={o.id} className={`ac-opt ${o.cls}`} onClick={o.run} title={o.tip} data-testid={`ally-${o.id}`}>
            <span aria-hidden className="ac-ico">{o.icon}</span>
            <span className="ac-label">{o.label}</span>
            <span className="ac-line">{o.line}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
