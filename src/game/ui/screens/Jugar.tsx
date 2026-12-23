import { InlineLock } from '../inventory';
// Pantalla «Jugar» (opción D): héroe grande en el centro bajo un haz de luz, tarjeta de zona arriba a la izquierda,
// panel de expedición con «Descender» abajo a la izquierda y nivel + accesos rápidos abajo a la derecha.
import { useEffect, useState } from 'react';
import { actions, dev, useGame } from '../../state/store';
import { tutorialPending } from '../../../core/expedition';
import { ZONES, ZONE_ORDER, defaultSubzone, subzoneLock, zoneLock, type ZoneId } from '../../../core/data/zones';
import { SUBZONE_ORDER, getSubzone, isSubzoneId, subzonesOf, type SubzoneDef, type SubzoneId } from '../../../core/data/subzones';
import { overlevelPenalty } from '../../../config/subzones';
import { LevelBadge } from '../kit';
import { getEnemy } from '../../../core/data/enemies';
import { getMerc } from '../../../core/data/mercenaries';
import { pinnedQuests, questDef, questProgress } from '../../../core/quests';
import { PlayerSprite, MonsterSprite, Modal } from '../common';
import { zoneBackdrop, zoneFor } from '../combatZones';
import { usePixelScale } from '../kit';
import { useLayout } from '../../../config/ui';
import { DISCORD_HINT, DISCORD_URL, DiscordIcon, EXTERNAL, HeartIcon, SUPPORT_HINT, SUPPORT_URL } from '../../../shared/community';
import { sfx } from '../../audio';
import { xpIcon, skullIcon } from '../uiIcons';
import { MAP_ICON } from '../kit/tabIcons';
import { PixelIcon } from '../../../shared/community';
import { iconUrl, dangerSkullUrl } from '../../../shared/art';
import { startMusic } from '../../music/director';
import { DescendTalk, descendSteps } from '../DescendTalk';
import { useCure } from '../CureOffer';
import type { EquipSlot } from '../../../core/types';

/** La subzona elegida se recuerda mientras dure la sesión (al cambiar de pestaña y volver). */
let lastPick: SubzoneId | null = null;

export type QuickTarget = 'quests' | 'merchants' | 'bestiary' | 'contracts' | 'insure';

export function Jugar({ onNavigate }: { onNavigate: (t: QuickTarget) => void }) {
  const profile = useGame((s) => s.profile)!;
  const ch = profile.character;
  const layout = useLayout();
  const phone = layout === 'phone';
  const merc0 = profile.contract ? getMerc(profile.contract.mercId) : null;
  const heroScale = useHeroScale(usePixelScale('hero'), !!merc0, phone);
  const firstTime = profile.stats.expeditions === 0;
  // Subzona propuesta: la elegida en esta sesión, si no la última a la que bajaste, si no la que toca por nivel
  const initial = (): SubzoneId => {
    const open = SUBZONE_ORDER.filter((id) => !subzoneLock(getSubzone(id), ch.level, profile.bossesDefeated));
    const fallback = open[open.length - 1] ?? defaultSubzone('mazmorra', ch.level, profile.bossesDefeated).id;
    if (firstTime) return 'afueras';
    for (const c of [lastPick, profile.lastSubzone]) if (isSubzoneId(c) && !subzoneLock(getSubzone(c), ch.level, profile.bossesDefeated)) return c;
    return fallback;
  };
  const [subId, setSubIdRaw] = useState<SubzoneId>(initial);
  const setSubId = (z: SubzoneId) => { lastPick = z; setSubIdRaw(z); };
  const [map, setMap] = useState(false);
  // 11/12: al cambiar de personaje (o si la subzona deja de estar abierta para este), vuelve a una que pueda elegir
  const who = `${ch.name}|${ch.classId}`;
  const [prevWho, setPrevWho] = useState(who);
  useEffect(() => {
    const changed = who !== prevWho;
    if (changed) setPrevWho(who);
    if (changed || (!firstTime && subzoneLock(getSubzone(subId), ch.level, profile.bossesDefeated))) { lastPick = null; setSubIdRaw(initial()); }
  }, [who, ch.level, profile.bossesDefeated.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const sub = getSubzone(subId);
  const zone = ZONES[sub.zone];
  const lock = firstTime ? null : subzoneLock(sub, ch.level, profile.bossesDefeated);
  const easy = !firstTime && overlevelPenalty(sub.levels[1], ch.level);
  const merc = profile.contract ? getMerc(profile.contract.mercId) : null;
  const pins = pinnedQuests(profile);
  // El mercenario, un poco más pequeño y detrás: el protagonista eres tú (escala entera)
  const mercScale = Math.max(2, heroScale - Math.max(1, Math.round(heroScale / 3)));
  // 04/12: más atrás (más pequeño y más arriba) y separado para que los dos pedestales no se pisen
  const mercGap = 2 * (heroScale + mercScale) + heroScale;

  // Seguro por bajada: si hay algo que asegurar (y no lo has desactivado), antes de bajar se pregunta
  const cure = useCure();
  const [insuring, setInsuring] = useState<ReturnType<typeof descendSteps> | null>(null);
  const go = (slots?: EquipSlot[]) => {
    setInsuring(null);
    sfx('portal');
    if (profile.settings.music) startMusic('dungeon');
    void actions.enterDungeon(firstTime ? 'mazmorra' : subId, slots);
  };
  const descend = () => {
    if (lock) return;
    const st = firstTime ? [] : descendSteps(profile, !!cure);
    if (st.length) { sfx('click'); setInsuring(st); return; }
    go();
  };

  const edge = { left: 'max(var(--pad), env(safe-area-inset-left))', right: 'max(var(--pad), env(safe-area-inset-right))', bottom: 'max(var(--pad), env(safe-area-inset-bottom))' };

  return (
    <div className="relative h-full overflow-hidden" data-testid="screen-play">
      {insuring && <DescendTalk steps={insuring} onGo={go} onClose={() => setInsuring(null)} onPick={() => { setInsuring(null); onNavigate('insure'); }} />}
      {/* Haz de luz y héroe en el centro; si hay un mercenario contratado, aparece a su lado */}
      <div className="beam" />
      <div className="absolute left-1/2 -translate-x-1/2 flex items-end" style={{ bottom: phone ? '11%' : '14%', gap: merc ? mercGap : 0 }} data-testid="play-heroes">
        <Figure label={<span className="inline-flex items-center gap-2"><LevelBadge level={ch.level} size="sm" />{ch.name}</span>} scale={heroScale} phone={phone}>
          <PlayerSprite scale={heroScale} />
        </Figure>
        {merc && (
          <Figure label={<span className="text-heal">{merc.name}</span>} scale={mercScale} phone={phone} testId="play-merc" lift={4 * mercScale}>
            <MonsterSprite sprite={merc.sprite} scale={mercScale} animate className="-scale-x-100" />
          </Figure>
        )}
      </div>

      {/* Abajo a la izquierda: la zona (con el mapa) y, debajo, la expedición con «Descender» */}
      <div className="absolute flex flex-col" style={{ left: edge.left, bottom: edge.bottom, width: phone ? 250 : 324, gap: 'var(--gap)' }}>
      {/* 11/12: un solo panel: imagen, ubicación y mapa; línea; mazmorra y niveles, aviso de dificultad, XP y oro, y Descender */}
      <section className="panel panel-gold overflow-hidden" data-testid="zone-card">
        <button className="block w-full text-left relative" onClick={() => !firstTime && setMap(true)} aria-label={`Destino: ${sub.name}, ${zone.name}. Abrir el mapa de zonas`} disabled={firstTime}>
          <ZoneArt sub={sub} height={phone ? 44 : 88} />
        </button>
        <div className={phone ? 'px-3 pt-1.5 pb-2.5' : 'px-4 pt-3 pb-4'} data-testid="expedition-panel">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <div className={`font-display text-parchment leading-tight ${phone ? 'text-base' : 'text-xl'}`} data-testid="zone-name">{sub.name}</div>
            </div>
            {!firstTime && <button className="btn icon-btn shrink-0" style={{ minWidth: 44, minHeight: 44 }} onClick={() => { setMap(true); sfx('click'); }} aria-label="Cambiar de zona (mapa de zonas)" title="Mapa de zonas" data-testid="btn-zone-map"><PixelIcon rows={MAP_ICON} size={26} color="currentColor" /></button>}
          </div>
          <div className={`exp-sep ${phone ? 'my-1.5' : 'my-3'}`} />
          <div className="flex items-baseline justify-between gap-2">
            <span className={`font-display text-gold uppercase tracking-wide truncate ${phone ? 'text-sm' : 'text-base'}`} data-testid="zone-zone">{zone.name}</span>
            <span className="text-[13px] text-stone-300 shrink-0">Nv {sub.levels[0]}–{sub.levels[1]}</span>
          </div>
          {easy && <>
            <div className="text-xs text-ember mt-1" data-testid="zone-easy-note">⚠ Demasiado fácil</div>
            <div className={`grid grid-cols-2 gap-1.5 ${phone ? 'mt-1' : 'mt-1.5'}`}>
              <div className="exp-rate" title="Experiencia"><img src={xpIcon(2)} className="pixelated" alt="Experiencia" /><b className="text-arcane">{Math.round(easy.xp * 100)} %</b></div>
              <div className="exp-rate" title="Oro"><img src={iconUrl('coins2', 2)} width={24} height={24} className="pixelated" alt="Oro" /><b className="text-gold">{Math.round(easy.gold * 100)} %</b></div>
            </div>
          </>}
          {lock && <div className="text-xs text-blood mt-1" data-testid="zone-lock">{lock}</div>}
          {!profile.equipment.mainHand && <div className="text-xs text-ember mt-1">Vas sin arma. Revisa tu equipo en el Alijo.</div>}
          <button className="btn btn-gold cta w-full mt-2 exp-cta" onClick={descend} disabled={!!lock} data-testid="btn-enter-dungeon">{tutorialPending(profile) && !dev.skipTutorial ? 'Tutorial' : 'Descender'}</button>
        </div>
      </section>
      </div>

      {/* Comunidad (Apoyar y Discord) y misiones fijadas; el nivel ya sale sobre el personaje y los accesos están en el menú */}
      <div className="absolute flex flex-col items-end gap-3" style={{ right: edge.right, bottom: edge.bottom }}>
        {/* Comunidad: enlaces externos en otra pestaña (la partida sigue aquí) */}
        <div className="flex flex-col items-center gap-2" data-testid="jugar-community">
          <QuickLink label="Apoyar" href={SUPPORT_URL} hint={SUPPORT_HINT} icon={<HeartIcon size={22} />} testId="quick-kofi" />
          <QuickLink label="Discord" href={DISCORD_URL} hint={DISCORD_HINT} icon={<DiscordIcon size={24} />} testId="quick-discord" />
        </div>
        {pins.length > 0 && (
          <button className="panel p-2 text-left border-gold max-w-[260px]" onClick={() => onNavigate('quests')} data-testid="jugar-pinned">
            {pins.map((p) => { const q = questDef(p.id); const n = questProgress(p, profile); return <div key={p.id} className="text-sm flex justify-between gap-3"><span className="truncate text-gold">★ {q.name}</span><span className={n >= q.count ? 'text-heal' : 'text-stone-300'}>{n}/{q.count}</span></div>; })}
          </button>
        )}
      </div>

      {map && <ZoneMap current={subId} onPick={(z) => { setSubId(z); setMap(false); sfx('click'); }} onClose={() => setMap(false)} />}
    </div>
  );
}

/**
 * Escala del héroe según el alto de la pantalla: lo más grande posible (≈80 % del alto libre; 68 % en móvil),
 * siempre entera y nunca menor que la de config/ui.ts. El sprite mide 40 px de alto.
 */
function useHeroScale(min: number, withMerc: boolean, phone: boolean): number {
  const calc = () => {
    if (typeof window === 'undefined') return min;
    // Alto útil bajo la barra superior. El héroe (26 px de alto en su escala 1) llena el foco de luz: de los pies (a un 8–9 %
    // del suelo) hasta cerca del techo, dejando sitio para su nombre.
    const main = window.innerHeight - (phone ? 56 : 70);
    const label = phone ? 18 : 30;
    let s = Math.max(min, Math.floor((main * (phone ? 0.8 : 0.78) - label) / 26));
    // A lo ancho, el grupo tiene que caber entre los paneles de la izquierda y los botones de la derecha
    // (el pedestal puede asomar por debajo de ellos; cuenta el cuerpo, 20 px, más un margen).
    const room = window.innerWidth - 2 * (phone ? 270 : 350);
    const mercOf = (k: number) => Math.max(2, k - Math.max(1, Math.round(k / 4)));
    const widthAt = (k: number) => (withMerc ? 22 * k + 2 * k + 22 * mercOf(k) : 22 * k);
    while (s > min && widthAt(s) > room) s--;
    return s;
  };
  const [s, setS] = useState(calc);
  useEffect(() => {
    const upd = () => setS(calc());
    window.addEventListener('resize', upd);
    return () => window.removeEventListener('resize', upd);
  }, [min, withMerc, phone]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setS(calc()), [withMerc, phone]); // eslint-disable-line react-hooks/exhaustive-deps
  return s;
}

function Figure({ label, scale, phone, children, testId, lift = 0 }: { label: React.ReactNode; scale: number; phone: boolean; children: React.ReactNode; testId?: string; lift?: number }) {
  return (
    <div className="flex flex-col items-center" data-testid={testId} style={lift ? { marginBottom: lift } : undefined}>
      <div className="font-display text-parchment mb-1 whitespace-nowrap" style={{ fontSize: phone ? 13 : 18 }}>{label}</div>
      <div className="relative flex justify-center">
        <div className="pedestal" style={{ width: 24 * scale, height: 6 * scale, bottom: -3 * scale }} />
        <div className="relative breathe">{children}</div>
      </div>
    </div>
  );
}

function ZoneArt({ sub, height, k = 1 }: { sub: SubzoneDef; height: number; /** 11/12: escala entera (2 en las tarjetas grandes del mapa). */ k?: number }) {
  // Ilustración provisional: el fondo de combate de la subzona (320×180), recortado. La definitiva (240×120) la dibujará el usuario.
  const src = zoneBackdrop(zoneFor(sub.backdrops, '', 0, true));
  return <div className="w-full overflow-hidden bg-black flex justify-center" style={{ height }}><img src={src} alt="" className="pixelated max-w-none" style={{ width: 320 * k, height: 180 * k, marginTop: -(180 * k - height) / 2 }} draggable={false} /></div>;
}

function QuickLink({ label, href, hint, icon, testId }: { label: string; href: string; hint: string; icon: React.ReactNode; testId: string }) {
  return (
    <a className="btn quick" href={href} {...EXTERNAL} title={hint} aria-label={`${hint} (se abre en una pestaña nueva)`} data-testid={testId}
      onClick={() => sfx('click')}>
      {icon}
      <span className="leading-none">{label}</span>
    </a>
  );
}

/**
 * 11/12: mapa de zonas en dos pasos con tarjetas de imagen: primero las tres zonas; al tocar una, sus subzonas (con «Volver»).
 * Se ve igual en escritorio, tableta y móvil (en el móvil, tarjetas más bajas). Las reglas de acceso no cambian.
 */
function ZoneMap({ current, onPick, onClose }: { current: SubzoneId; onPick: (z: SubzoneId) => void; onClose: () => void }) {
  const profile = useGame((s) => s.profile)!;
  const phone = useLayout() === 'phone';
  const curZone = getSubzone(current).zone;
  const [zone, setZone] = useState<ZoneId | null>(null);
  const artH = phone ? 84 : 170;
  // Requisito corto: «Nv 60 + jefe de La Cripta», «Derrota al jefe de La Mazmorra»
  const short = (t: string) => t.replace(/^Necesitas nivel (\d+) y derrotar al jefe de (.*?)\.?$/, 'Nv $1 + jefe de $2').replace(/^Derrota antes al jefe de (.*?)\.?$/, 'Derrota al jefe de $1').replace(/\.$/, '');
  const card = (key: string, art: SubzoneDef, name: string, lv: [number, number], here: boolean, lock: string | null, note: import('react').ReactNode, onClick: () => void, testId: string, title?: string, boss?: import('react').ReactNode) => (
    <button key={key} className={`zm-card ${here ? 'here' : ''} ${lock ? 'locked' : ''}`} onClick={() => !lock && onClick()} disabled={!!lock} aria-pressed={here} title={lock ?? title} data-testid={testId}>
      <span className="zm-art"><ZoneArt sub={art} height={artH} k={phone ? 1 : 2} />{lock && <span className="zm-lock"><InlineLock /></span>}{here && <span className="zm-here">◆ Estás aquí</span>}{boss}</span>
      <span className="zm-info"><span className="zm-name">{name}</span><span className="zm-lv">Nv {lv[0]}–{lv[1]}</span>
        {lock ? <span className="zm-req">{short(lock)}</span> : note}</span>
    </button>
  );
  const z = zone ? ZONES[zone] : null;
  return (
    <Modal onClose={onClose} wide testId="zone-map">
      <div className="flex items-center gap-2 mb-3">
        {zone && <button className="btn icon-btn" style={{ minWidth: 44, minHeight: 44 }} onClick={() => { setZone(null); sfx('click'); }} aria-label="Volver a las zonas" data-testid="btn-zone-back"><svg width="12" height="14" viewBox="0 0 6 7" shapeRendering="crispEdges" aria-hidden><path d="M5 0v7L0 3.5z" fill="currentColor" /></svg></button>}
        <h2 className="panel-title text-xl flex-1">{z ? z.name : 'Mapa de zonas'}</h2>
        <button className="btn icon-btn" style={{ minWidth: 44, minHeight: 44 }} onClick={onClose} aria-label="Cerrar" data-testid="btn-zone-map-close">✕</button>
      </div>
      {!zone ? (
        <div className="zm-grid" style={{ gridTemplateColumns: `repeat(${ZONE_ORDER.length}, minmax(0,1fr))` }} data-testid="zone-picker">
          {ZONE_ORDER.map((id) => card(id, id === curZone ? getSubzone(current) : subzonesOf(id)[0], ZONES[id].name, ZONES[id].levels, id === curZone,
            zoneLock(ZONES[id], profile.character.level, profile.bossesDefeated), null, () => { setZone(id); sfx('click'); }, `zone-${id}`))}
        </div>
      ) : (
        <div className="zm-grid" style={{ gridTemplateColumns: `repeat(${subzonesOf(zone).length}, minmax(0,1fr))` }} data-testid={`zone-${zone}-subs`}>
          {subzonesOf(zone).map((sub) => card(sub.id, sub, sub.name, sub.levels, sub.id === current, subzoneLock(sub, profile.character.level, profile.bossesDefeated),
            overlevelPenalty(sub.levels[1], profile.character.level) ? <span className="zm-easy">⚠ Demasiado fácil</span> : null, () => onPick(sub.id), `sub-${sub.id}`, sub.tagline,
            subzonesOf(zone).slice(-1)[0].id === sub.id ? (() => { const done = profile.bossesDefeated.includes(z!.boss); return <span className={`zm-boss ${done ? 'done' : ''}`} title={`Jefe: ${getEnemy(z!.boss).name}${done ? ' (derrotado)' : ''}`} data-testid="zone-boss"><img src={done ? skullIcon(2) : dangerSkullUrl(2)} className="pixelated" alt="Jefe" /><b>{done ? '✓' : '✕'}</b></span>; })() : undefined))}
        </div>
      )}
    </Modal>
  );
}

