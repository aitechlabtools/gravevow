import type { VendorId } from '../../core/data/vendors';
import { Tienda } from './screens/Atuendos';
import { className } from '../../core/gender';
import { BestiaryTab } from './BestiaryTab';
import { dotTab, type TabId } from '../../core/tabs';
import { useEffect, useState } from 'react';
import { actions, dev, useGame } from '../state/store';
import { tutorialPending } from '../../core/expedition';
import { pendingBadges } from '../../core/tutorials';
import { canCraftSomething } from '../../core/crafting';
import { readyQuestCount } from '../../core/quests';
import { newStations } from '../../core/refuge';
import { xpForNextLevel } from '../../core/stats';
import { HeroBust, GoldAmount } from './common';
import { Crown } from './QuestJournal';
import { LevelBadge } from './kit/LevelBadge';
import { SettingsModal } from './TitleScreen';
import { sfx } from '../audio';
import { FullscreenButton } from './FullscreenButton';
import { useIsTouch } from '../../shared/device';
import { Jugar } from './screens/Jugar';
import { Alijo } from './screens/Alijo';
import { Personaje } from './screens/Personaje';
import { Mercaderes, servicesOf } from './screens/Mercaderes';
import { VendorIntroLayer } from './VendorIntro';
import { Misiones } from './screens/Misiones';
import type { VendorTarget } from './VendorsTab';
import { PillBar, type PillTab } from './kit';
import { useLayout } from '../../config/ui';
import { ClassUnlockNotice } from './ClassSkills';
import { DeskSheet } from './DeskSheet';
import { CraftsTab } from './CraftsTab';

export type LobbyTab = TabId;

export function Lobby() {
  const profile = useGame((s) => s.profile)!;
  const [tab, setTab] = useState<LobbyTab>('play');
  const [settings, setSettings] = useState<false | 'menu' | 'guide'>(false);
  const backupRemind = useGame((s) => !!s.backup?.remind);
  const touch = useIsTouch();
  // Esc abre Ajustes si no hay otra ventana abierta (el propio panel se cierra con Esc)
  useEffect(() => {
    if (settings) return;
    const h = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || (e.target as HTMLElement)?.tagName === 'INPUT' || document.querySelector('[data-modal]')) return;
      e.preventDefault(); setSettings('menu');
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [settings]);
  const [switcher, setSwitcher] = useState(false);
  /** Acceso directo a un mercader concreto (p. ej., «Contrato» en Jugar abre los contratos de Grizk). */
  const [vendorTarget, setVendorTarget] = useState<VendorTarget | null>(null);
  const [questVendor, setQuestVendor] = useState<VendorId | null>(null);
  const layout = useLayout();
  const ch = profile.character;
  const questsReady = readyQuestCount(profile);
  // En el propio Bastión no se avisa: cada mercader ya lleva su marca
  const stationsReady = tab === 'merchants' ? 0 : newStations(profile);
  useEffect(() => { if (tab === 'merchants') actions.stationsSeen(); }, [tab, profile]);
  // Lesiones que traes (partes dañadas o con fractura): aviso «!n» en Estado
  const injuries = (() => { const w = profile.wounds; if (!w) return 0; const set = new Set<string>(w.fractures ?? []); for (const [r, v] of Object.entries(w.pct ?? {})) if ((v ?? 1) < 1) set.add(r); return set.size; })();
  // 23/12: primer personaje, antes del tutorial: el intendente te recibe e invita a bajar (sin «!» que distraigan)
  const firstRun = tutorialPending(profile) && !dev.skipTutorial;
  useEffect(() => { if (firstRun) actions.tutorialEvent('lobby:first'); }, [firstRun]);
  const tutBadges = pendingBadges(useGame((s) => s.tutorials));
  // 22/12: solo una pestaña lleva el «!»; al ver su explicación pasa a la siguiente (core/tabs.ts)
  const dot = dev.skipMinis || firstRun ? null : dotTab(tutBadges);
  const tabs: PillTab<LobbyTab>[] = ([
    { id: 'play', label: 'Jugar' }, { id: 'character', label: 'Habilidades' }, { id: 'crafts', label: 'Oficios' }, { id: 'stash', label: 'Alijo' }, { id: 'estado', label: 'Estado', badge: injuries, badgeLabel: injuries === 1 ? 'lesión' : 'lesiones', alert: true }, { id: 'merchants', label: 'Bastión', badge: stationsReady },
    { id: 'quests', label: 'Misiones', badge: questsReady }, { id: 'bestiary', label: 'Bestiario' }, { id: 'shop', label: 'Atuendos' },
  ] as PillTab<LobbyTab>[]).map((t) => ({ ...t, dot: t.id === dot }));
  // Cada pestaña lanza su disparador de mini tutorial («tab:<id>»): solo sale la primera vez
  const go = (t: LobbyTab) => { setTab(t); sfx('click'); actions.tutorialEvent(`tab:${t}`); };
  // Bienvenida del intendente (data/tutorials.ts, «bienvenida»): una vez por personaje, al volver de la primera bajada
  const welcome = profile.tutorialDone && !profile.tutorialSeen.lobby;
  // La bienvenida es de la cuenta: si ya se vio con otro personaje no vuelve a salir, así que este queda «asentado» sin ella
  const welcomeSeen = useGame((s) => !!s.tutorials?.seen.includes('bienvenida'));
  useEffect(() => { if (welcome) { if (welcomeSeen) actions.markTutorial('lobby'); else actions.tutorialEvent('lobby:welcome'); } }, [welcome, welcomeSeen]);
  // Mini tutoriales por hechos, cuando ya se ha visto la bienvenida: volver tras caer y volver con algo que fabricar
  const settled = profile.tutorialSeen.lobby;
  useEffect(() => { if (settled && profile.fallen) actions.tutorialEvent('bastion:fallen'); }, [settled, profile.fallen]);
  useEffect(() => { if (settled && canCraftSomething(profile)) actions.tutorialEvent('bastion:can-craft'); }, [settled]); // eslint-disable-line react-hooks/exhaustive-deps
  const xpPct = Math.round((ch.xp / xpForNextLevel(ch.level)) * 100);

  return (
    <div className="h-full flex flex-col relative" style={{ background: 'var(--color-void)' }}>
      {/* Barra superior: quién eres, pestañas en píldora, oro, pantalla completa y ajustes */}
      <header className="ui-nav" data-testid="lobby-nav">
        <div className="flex items-center min-w-0">
        {/* Retrato, nombre y experiencia. Tocarlo abre el cambio de personaje. En el móvil, más compacto */}
        <button className={`flex items-center shrink-0 text-left ${layout === 'phone' ? 'gap-1.5' : 'gap-2'}`} style={{ minHeight: 44, minWidth: 44 }} data-testid="nav-chip"
          onClick={() => { sfx('click'); setSwitcher(!switcher); }} aria-label="Cambiar de personaje" aria-expanded={switcher}>
          <div className={`relative flex overflow-hidden bg-[#0d0c11] border-2 ${profile?.oathDone ? 'prestige-frame' : switcher ? 'border-gold' : 'border-stone-700'}`} title={profile?.oathDone ? 'Juramento cumplido' : undefined} data-prestige={profile?.oathDone ? '' : undefined}>{profile?.oathDone && <Crown className="prestige-crown" />}{/* 11/12: en escritorio, el busto ocupa del borde de arriba del rombo de nivel a la barra de experiencia */}<HeroBust size={layout === 'phone' ? 32 : 50} scale={layout === 'phone' ? undefined : 4} /></div>
          <div className={`nav-chip-txt min-w-0 ${layout === 'phone' ? 'w-[96px]' : 'w-28'} leading-tight`}>
            {layout === 'phone' ? <>
              {/* 04/12: en el móvil, nombre y nivel en una línea y la barra de experiencia más gruesa debajo */}
              <div className="flex items-center gap-1.5 min-w-0"><span className="font-display text-xs truncate" data-testid="hero-name">{ch.name}</span><LevelBadge level={ch.level} size="sm" testId="hero-level" /></div>
              <div className="h-2 bg-stone-800 mt-1 border border-stone-700"><div className="h-full bg-arcane" style={{ width: `${xpPct}%` }} /></div>
            </> : <>
            <div className="font-display truncate text-sm flex items-center gap-1.5"><LevelBadge level={ch.level} size="sm" testId="hero-level" /><span className="truncate" data-testid="hero-name">{ch.name}</span> <span className="text-gold">▾</span></div>
            <div className="text-[12px] text-stone-300 truncate">{className(ch.classId, ch.appearance.sex)}</div>
            <div className="h-1 bg-stone-800 mt-1"><div className="h-full bg-arcane" style={{ width: `${xpPct}%` }} /></div>
            </>}
          </div>
        </button>
        </div>
        <PillBar tabs={tabs} active={tab} onChange={go} />
        <div className={`flex items-center justify-end min-w-0 ${layout === 'phone' ? 'gap-1.5' : 'gap-2.5'}`}>
        <GoldAmount value={profile.gold} className={layout === 'phone' ? 'text-sm' : 'text-lg'} />
        <FullscreenButton className="icon-btn nav-fs" />
        {/* 13/12: con 9 pestañas, en el móvil la Guía se abre desde Ajustes (ya la tiene) para que quepa el nombre de la pestaña activa */}
        {layout !== 'phone' && <button className="btn icon-btn" onClick={() => { sfx('click'); setSettings('guide'); }} style={{ minWidth: 44, minHeight: 44 }}
          aria-label="Guía" title={touch ? undefined : 'Guía'} data-testid="btn-lobby-guide"><span className="font-display text-lg leading-none" aria-hidden>?</span></button>}
        <button className="btn icon-btn relative" onClick={() => { sfx('click'); setSettings('menu'); }} style={{ minWidth: 44, minHeight: 44 }}
          aria-label={backupRemind ? 'Ajustes (copia de seguridad recomendada)' : 'Ajustes'} title={touch ? undefined : 'Ajustes (Esc)'} data-testid="btn-lobby-settings">
          <GearIcon />{backupRemind && <span className="gear-dot" data-testid="gear-dot" />}
        </button>
        </div>
      </header>

      <main className="flex-1 min-h-0 relative">
        <div key={tab} className="fade-in h-full">
          {tab === 'play' && <Jugar onNavigate={(t) => { if (t === 'contracts') setVendorTarget({ vendor: 'grizk', view: 'contracts' }); if (t === 'insure') setVendorTarget({ vendor: 'valerius', view: 'insure' }); go(t === 'contracts' || t === 'insure' ? 'merchants' : t); }} />}
          {tab === 'character' && <Personaje onStash={() => go('stash')} />}
          {tab === 'crafts' && <CraftsTab />}
          {tab === 'stash' && <Alijo onShop={() => go('shop')} />}
          {tab === 'estado' && <Alijo section="status" onShop={() => go('shop')} />}
          {tab === 'merchants' && <Mercaderes target={vendorTarget} onConsumed={() => setVendorTarget(null)} onQuests={(v) => { setQuestVendor(v); go('quests'); }} />}
          {tab === 'quests' && <Misiones vendor={questVendor} onVisit={(v) => { setVendorTarget({ vendor: v, view: 'quests' }); go('merchants'); }} />}
          {tab === 'shop' && <Tienda />}
          {tab === 'bestiary' && <BestiaryTab />}
        </div>
      </main>
      {switcher && <CharacterSwitcher onClose={() => setSwitcher(false)} />}
      {settings && <SettingsModal onClose={() => setSettings(false)} onExit={() => actions.goto('title')} guideOnly={settings === 'guide'} />}
      <DeskSheet />
      <VendorIntroLayer onVisit={(v) => { setVendorTarget({ vendor: v, view: servicesOf(v)[0] }); go('merchants'); }} />
      {profile.tutorialSeen.lobby && <ClassUnlockNotice onOpen={() => go('character')} />}
    </div>
  );
}

/** Contenedor con desplazamiento para las pantallas que aún no tienen su diseño propio. */
/** Desplegable de la barra superior: cambiar de personaje sin volver al menú principal. */
function CharacterSwitcher({ onClose }: { onClose: () => void }) {
  const roster = useGame((s) => s.roster);
  const activeId = useGame((s) => s.activeId);
  return (
    <>
      <div className="absolute inset-0 z-30" onClick={onClose} />
      <div className="absolute z-40 panel panel-gold p-2 flex flex-col gap-1 fade-in" data-testid="char-switcher"
        style={{ left: 'max(var(--pad), env(safe-area-inset-left))', top: 'calc(var(--nav-h) - 4px)', width: 280, maxHeight: 'calc(100% - var(--nav-h))', overflowY: 'auto' }}>
        <div className="text-[12px] font-display uppercase tracking-wider text-stone-400 px-1">Cambiar de personaje</div>
        {roster.map((r) => (
          <button key={r.id} className={`flex items-center gap-2 px-2 text-left ${r.id === activeId ? 'bg-[#2a2216]' : 'hover:bg-[#1c1920]'}`} style={{ minHeight: 48 }}
            onClick={() => { onClose(); if (r.id !== activeId) { sfx('click'); void actions.selectCharacter(r.id); } }} data-testid={`switch-char-${r.slot}`}>
            <div className={`relative flex overflow-hidden bg-[#0d0c11] border ${r.oath ? 'prestige-frame' : 'border-stone-700'}`} title={r.oath ? 'Juramento cumplido' : undefined}>{r.oath && <Crown className="prestige-crown" />}<HeroBust size={36} hero={{ ...r, skin: r.skin ?? undefined }} /></div>
            <div className="flex-1 min-w-0 leading-tight"><div className="font-display text-sm truncate">{r.name}</div><div className="text-[12px] text-stone-300">{className(r.classId, r.appearance.sex)} · Nv {r.level}</div></div>
            {r.id === activeId ? <span className="text-[12px] text-gold">ahora</span> : <span className="text-stone-400">›</span>}
          </button>
        ))}
        <button className="btn text-sm mt-1" style={{ minHeight: 44 }} onClick={() => { onClose(); void actions.openSelect(); }} data-testid="btn-all-chars">
          {roster.length < 4 ? 'Ver todos · Nuevo personaje' : 'Ver todos los personajes'}
        </button>
      </div>
    </>
  );
}

function GearIcon() {
  // Rueda dentada pixel art 16×16 a ×2 (provisional hasta el icono definitivo: docs/ASSETS.md)
  return (
    <svg viewBox="0 0 16 16" width="24" height="24" shapeRendering="crispEdges" aria-hidden className="shrink-0">
      <path fill="#07060a" d="M6 0h4v3H6zM6 13h4v3H6zM0 6h3v4H0zM13 6h3v4h-3zM2 2h3v3H2zM11 2h3v3h-3zM2 11h3v3H2zM11 11h3v3h-3zM3 4h10v8H3zM4 3h8v10H4z" />
      <path fill="#d9d3c1" d="M7 1h2v2H7zM7 13h2v2H7zM1 7h2v2H1zM13 7h2v2h-2zM3 3h2v2H3zM11 3h2v2h-2zM3 11h2v2H3zM11 11h2v2h-2zM5 4h6v1H5zM4 5h8v6H4zM5 11h6v1H5z" />
      <path fill="#8c8693" d="M4 10h8v1H4zM5 11h6v1H5z" />
      <path fill="#131118" d="M6 6h4v4H6z" />
      <path fill="#e8b33a" d="M7 7h2v2H7z" />
    </svg>
  );
}
