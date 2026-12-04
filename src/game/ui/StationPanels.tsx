import { InlineLock } from './inventory';
// Bloque 2: estaciones del Bastión (partes en ruinas que se reconstruyen; tarjeta con encargado, coste y beneficio), el menú de crafteo común de todas las
// estaciones con recetas (fase 3: sin minijuegos) y la vista de runas. Todo se decide tocando; objetivos de 44 px.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { actions, useGame } from '../state/store';
import { MODULES, MODULE_ORDER, type ModuleId } from '../../core/data/refuge';
import { needsOf } from '../../core/needs';
import { canSleepForPrep, cotGold, missingFor, nextCost, ownedQty, refugeOf, upgradeBlock } from '../../core/refuge';
import { Card, usePixelScale } from './kit';
import { useLayout } from '../../config/ui';
import { STAT_LABELS } from '../../core/data/classes';
import { SLOT_LABELS, compareWithEquipped } from './inventory';
import { SheetHead, SheetStats } from './ItemSheet';
import { stationArtUrl, STATION_ART_W, STATION_ART_H } from './stationArt';
import { MATERIAL_SOURCES } from '../../config/stations';
import { VENDORS, type VendorId } from '../../core/data/vendors';
import { getItem, RARITY_INFO } from '../../core/data/items';
import { craftBlock, fineChance, maxCraftable, needs, recipeLock, stationLevel, stationRecipes, batchLimit, recipeFor } from '../../core/crafting';
import type { CraftRecipe, CraftStation } from '../../core/data/crafting';
import { RUNES } from '../../core/data/runes';
import { runeBlock, runeSlots, type RuneLoc } from '../../core/runes';
import { stackName, stackRarity } from '../../core/data/rarity';
import { isCover } from '../../core/inventory';
import { ItemIcon } from './inventory';
import { sfx } from '../audio';
import { Modal } from './common';
import { iconUrl } from '../../shared/art';
import type { ItemStack } from '../../core/types';
import type { VendorView } from './VendorsTab';

const BTN = { minHeight: 44 } as const;
const OK = '#7fbf6a';
const BAD = '#d0605a';
export type GoTo = (vendor: VendorId, view: VendorView) => void;

/** Coste con lo que tienes en verde y lo que falta en rojo; debajo, dónde conseguir lo que falta. */
function CostLines({ id, onGo, hints = true }: { id: ModuleId; onGo?: GoTo; hints?: boolean }) {
  const profile = useGame((s) => s.profile)!;
  const cost = nextCost(profile, id);
  if (!cost) return null;
  const miss = missingFor(profile, id);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
        {cost.items.map((m) => {
          const have = ownedQty(profile, m.itemId);
          return <span key={m.itemId} className="inline-flex items-center gap-1" style={{ color: have >= m.qty ? OK : BAD }}><ItemIcon itemId={m.itemId} size={18} />{getItem(m.itemId).name} {have}/{m.qty}</span>;
        })}
        {cost.gold > 0 && <span style={{ color: profile.gold >= cost.gold ? OK : BAD }}>{cost.gold} oro</span>}
      </div>
      {hints && miss.map((m) => {
        const src = MATERIAL_SOURCES[m.itemId];
        if (!src) return null;
        return (
          <div key={m.itemId} className="flex items-center gap-2 text-[12px] text-stone-400 bg-black/30 border border-stone-800 px-2 py-1" data-testid={`source-${id}-${m.itemId}`}>
            <span className="flex-1 min-w-0"><b className="text-stone-300">{getItem(m.itemId).name}:</b> {src.text}</span>
            {src.go && onGo && <button className="btn text-xs shrink-0" style={{ ...BTN, minWidth: 44 }} onClick={() => { sfx('click'); onGo(src.go!.vendor, src.go!.view); }}>Ir</button>}
          </div>
        );
      })}
    </div>
  );
}

/** Tarjeta de una estación: en ruinas, reconstruida o al máximo, con su encargado y el botón para reconstruirla o mejorarla. */
export function StationCard({ id, onGo, onEnter }: { id: ModuleId; onGo?: GoTo; onEnter?: (id: ModuleId) => void }) {
  const profile = useGame((s) => s.profile)!;
  const m = MODULES[id];
  const lvl = refugeOf(profile)[id];
  const next = m.levels[lvl + 1];
  const block = next ? upgradeBlock(profile, id) : null;
  const by = VENDORS[m.by];
  const locked = lvl < 1;
  const enter = onEnter && !locked && id !== 'cot';
  return (
    <div className={`panel p-3 flex flex-col gap-2 ${locked ? 'border-dashed' : ''}`} style={locked ? { background: 'repeating-linear-gradient(135deg,#121016 0 8px,#15131a 8px 16px)' } : undefined} data-testid={`module-${id}`}>
      <div className="flex items-center gap-2">
        <span className="text-xl" style={locked ? { filter: 'grayscale(1)', opacity: 0.6 } : undefined}>{m.icon}</span>
        <span className={`font-display tracking-[0.08em] ${locked ? 'text-stone-400' : 'text-parchment'}`}>{m.name}</span>
        <span className="ml-auto text-[12px] text-stone-400 whitespace-nowrap" data-testid={`module-level-${id}`}>{locked ? 'En ruinas' : `Nivel ${lvl}/3`}</span>
      </div>
      {!locked && <div className="flex gap-1">{[1, 2, 3].map((k) => <i key={k} className="block h-1.5 w-4" style={{ background: k <= lvl ? '#e8b33a' : '#3a3530' }} />)}</div>}
      <div className="text-sm text-stone-300">{locked ? m.purpose : <><span className="text-gold">{m.levels[lvl].name}.</span> {m.levels[lvl].effect}</>}</div>
      {locked && <div className="text-[12px] text-stone-400 italic">Mientras tanto: {m.fallback}</div>}
      <div className="text-[12px] text-stone-400">Encargado: <span style={{ color: by.color }}>{by.name}</span></div>
      {id === 'cot' && (
        <button className="btn" style={BTN} disabled={needsOf(profile.needs).rest >= 100 && !canSleepForPrep(profile)} onClick={() => { actions.sleepCot(); sfx('click'); }} data-testid="btn-cot">
          {canSleepForPrep(profile) ? 'Dormir · bajarás descansado' : `Dormir · Descanso ${Math.round(needsOf(profile.needs).rest)}`}
        </button>
      )}
      {enter && <button className="btn btn-gold" style={BTN} onClick={() => { sfx('click'); onEnter!(id); }} data-testid={`enter-${id}`}>Entrar</button>}
      {next ? (
        <div className="border-t border-stone-800 pt-2 mt-auto flex flex-col gap-2">
          <div className="text-sm"><span className="text-stone-400">{locked ? 'Reconstrucción' : `Nivel ${lvl + 1}`}: </span><span className="text-parchment">{next.name}.</span> <span className="text-stone-300">{next.effect}</span></div>
          <CostLines id={id} onGo={onGo} hints={locked || id === 'cot'} />
          <button className="btn btn-gold" style={BTN} disabled={!!block} onClick={() => actions.upgradeModule(id)} data-testid={`upgrade-${id}`}>
            {locked ? 'Reconstruir' : '▲ Mejorar'}
          </button>
        </div>
      ) : <div className="text-xs text-gold mt-auto" data-testid={`upgrade-max-${id}`}>Nivel 3/3 · está al máximo.</div>}
    </div>
  );
}

/** El botón único de una estación: «Reconstruir» si está en ruinas, «Usar» si ya está en pie (mejorar va dentro de Usar). */
function useStationMain(id: ModuleId, onUse: (id: ModuleId) => void, onDetails: (id: ModuleId) => void) {
  const profile = useGame((s) => s.profile)!;
  const lvl = refugeOf(profile)[id];
  if (lvl < 1) {
    const block = upgradeBlock(profile, id);
    // Si ya se puede pagar, se reconstruye al momento (dorado); si no, el detalle dice qué falta (secundario)
    return { label: 'Reconstruir', gold: !block, disabled: false, testId: `ask-${id}`,
      run: () => { sfx('click'); if (block) onDetails(id); else actions.upgradeModule(id); } };
  }
  return { label: 'Usar', gold: true, disabled: false, testId: `enter-${id}`, run: () => { sfx('click'); onUse(id); } };
}

/** Marcas de nivel (en el sitio de la reputación de los mercaderes). */
export function LevelMarks({ lvl, testId }: { lvl: number; testId?: string }) {
  return (
    <div className="flex gap-1 justify-center" aria-label={`Nivel ${lvl} de 3`} data-testid={testId}>
      {[1, 2, 3].map((k) => <i key={k} className="block h-2 flex-1 max-w-[30%] border border-black" style={{ background: k <= lvl ? 'linear-gradient(#f2c75a,#8a5d14)' : '#2a2830' }} />)}
    </div>
  );
}

/** Arte de la estación dentro del arco: en ruinas (marcador con cascotes) si no está reconstruida; «▲ Mejora» o «!» si hay algo que hacer. */
export function StationArt({ id, scale, badge = true }: { id: ModuleId; scale: number; /** 04/12: sin la etiqueta encima (va en la fila de abajo) */ badge?: boolean }) {
  const profile = useGame((s) => s.profile)!;
  const lvl = refugeOf(profile)[id];
  const ready = !upgradeBlock(profile, id);
  const locked = lvl < 1;
  return (
    <>
      <div className="pb-2 pt-4">
        <img src={stationArtUrl(id, locked, lvl)} className="pixelated" alt={locked ? 'En ruinas' : ''} draggable={false} style={{ width: STATION_ART_W * scale, height: STATION_ART_H * scale }} />
      </div>
      {badge && !locked && ready && <span className="st-up" data-testid={`upgrade-ready-${id}`}>▲ Mejora</span>}
      {locked && ready && <span className="st-dot" aria-label="Ya puedes reconstruirla" data-testid={`ask-ready-${id}`}>!</span>}
    </>
  );
}

/**
 * Tarjeta de estación con el formato de los mercaderes: nombre, arte, nivel, encargado, marcas y un solo botón
 * («Reconstruir» o «Usar»). Tocar la tarjeta hace lo mismo que el botón, salvo en ruinas, que abre lo que pide la reconstrucción.
 */
export function StationTile({ id, onUse, onDetails }: { id: ModuleId; onUse: (id: ModuleId) => void; onDetails: (id: ModuleId) => void }) {
  const profile = useGame((s) => s.profile)!;
  const scale = usePixelScale('vendor');
  const phone = useLayout() === 'phone';
  const m = MODULES[id];
  const lvl = refugeOf(profile)[id];
  const by = VENDORS[m.by];
  const main = useStationMain(id, onUse, onDetails);
  return (
    <Card title={m.name} testId={`module-${id}`} tutDot={lvl >= 1} art={<StationArt id={id} scale={scale} />} className="cursor-pointer"
      onClick={() => { if (lvl < 1) { sfx('click'); onDetails(id); } else main.run(); }}>
      <div className={`text-center text-[12px] uppercase tracking-[0.12em] ${lvl < 1 ? 'text-stone-500' : 'text-gold'}`} data-testid={`module-level-${id}`}>
        {lvl < 1 ? 'En ruinas' : lvl >= 3 ? 'Nivel 3/3 · máximo' : `Nivel ${lvl}/3`}
      </div>
      <div className="text-center text-[12px]" style={{ color: by.color }}>Encargado: {by.name}</div>
      {!phone && <div className="text-center text-[12px] text-stone-400 leading-snug">{m.purpose}</div>}
      <LevelMarks lvl={lvl} />
      <div className="mt-auto flex flex-col gap-1">
        <button className={`btn w-full font-display tracking-[0.12em] uppercase ${main.gold ? 'btn-gold' : ''}`} style={{ minHeight: 'max(44px, var(--btn-h))' }}
          disabled={main.disabled} onClick={(e) => { e.stopPropagation(); main.run(); }} data-testid={main.testId}>{main.label}</button>
      </div>
    </Card>
  );
}

/** Presentación de la estación en su detalle: nombre, arte, estado y marcas de nivel. Sin acciones: la única va a la derecha, junto a sus requisitos. */
function StationPresent({ id }: { id: ModuleId }) {
  const profile = useGame((s) => s.profile)!;
  const scale = usePixelScale('vendor');
  const lvl = refugeOf(profile)[id];
  return (
    <Card title={MODULES[id].name} testId={`module-${id}`} tutDot={false} art={<StationArt id={id} scale={scale} />} className="w-full">
      <div className={`text-center text-[12px] uppercase tracking-[0.12em] ${lvl < 1 ? 'text-stone-500' : 'text-gold'}`} data-testid={`module-level-${id}`}>
        {lvl < 1 ? 'En ruinas' : lvl >= 3 ? 'Nivel 3/3 · máximo' : `Nivel ${lvl}/3`}
      </div>
      <LevelMarks lvl={lvl} />
    </Card>
  );
}

/** Ancho mínimo del panel de estación para enseñar niveles y mejora en columna propia (280) + recetas (200) + ficha legible (~480). */
const STATION_WIDE_MIN = 1000;
/** 03/12: estaciones con la estructura nueva (franja arriba, imagen de la estación en la columna del mercader): todas menos el Catre, que tiene su panel. */
export const STRIP = new Set<ModuleId>(MODULE_ORDER);

/** Lo que aporta un nivel, en pocas palabras (03/12): «Lotes ×10 · 10 % fino», «Runas»… */
function levelGist(effect: string): string {
  const out: string[] = [];
  const lot = /lotes de (?:hasta )?(\d+)/i.exec(effect); if (lot) out.push(`Lotes ×${lot[1]}`);
  const fine = /(\d+) % de acabado fino/.exec(effect); if (fine) out.push(`${fine[1]} % fino`);
  if (/runas/i.test(effect)) out.push('Runas');
  const rend = /rinde un (\d+) %/.exec(effect); if (rend) out.push(`+${rend[1]} % desguace`);
  return out.length ? out.join(' · ') : effect;
}

/** Detalle de una estación: reconstruirla o mejorarla, con los tres niveles, el coste y el retrato del encargado. */
export function StationDetail({ id, onGo, children }: { id: ModuleId; onUse?: (id: ModuleId) => void; onGo?: GoTo; children?: React.ReactNode }) {
  const profile = useGame((s) => s.profile)!;
  const phone = useLayout() === 'phone';
  const m = MODULES[id];
  const lvl = refugeOf(profile)[id];
  const next = m.levels[lvl + 1];
  const block = next ? upgradeBlock(profile, id) : null;
  const locked = lvl < 1;
  const tablet = useLayout() === 'tablet';
  // Plegar niveles y mejora en una cabecera también en escritorio cuando el sitio no da para cinco columnas (portátil 1280–1600 px):
  // se mide el ancho real del panel, no el de la pantalla.
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(0);
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setBoxW(el.clientWidth));
    ro.observe(el);
    setBoxW(el.clientWidth);
    return () => ro.disconnect();
  }, [boxW > 0 && boxW < STATION_WIDE_MIN, locked]);
  const narrow = boxW > 0 && boxW < STATION_WIDE_MIN;
  const [showSide, setShowSide] = useState(false);
  const levelRows = (
          <div className="flex flex-col">
            {[1, 2, 3].map((k) => (
              <div key={k} className={`flex items-center gap-2 px-2 py-1.5 text-[14px] border-b border-[#2a2730] ${k === lvl ? 'text-gold' : k < lvl ? 'text-stone-300' : 'text-stone-500'}`} data-testid={`station-level-${id}-${k}`} title={m.levels[k].effect}>
                <b className="font-display w-12 shrink-0">Nv {k}</b><span className="flex-1 min-w-0 truncate">{levelGist(m.levels[k].effect)}</span>{k <= lvl && <span className="text-heal">✓</span>}
              </div>
            ))}
          </div>
  );
  const cost = next ? (
            <div className="panel p-3 flex flex-col gap-2" data-testid={`station-cost-${id}`}>
              <div className="font-display text-gold text-[13px] tracking-[0.1em] uppercase">{locked ? 'Para reconstruirla' : `Mejora · nivel ${lvl + 1}`}</div>
              <CostLines id={id} onGo={onGo} hints={locked || id === 'cot'} />
              <button className={`btn font-display tracking-[0.12em] uppercase ${block ? '' : 'btn-gold'}`} style={{ minHeight: 'max(44px, var(--btn-h))' }} disabled={!!block}
                onClick={() => { sfx('click'); actions.upgradeModule(id); setShowSide(false); }} data-testid={`upgrade-${id}`}>
                {locked ? 'Reconstruir' : '▲ Mejorar'}
              </button>
            </div>
          ) : <div className="panel p-3 text-[13px] text-gold" data-testid={`upgrade-max-${id}`}>Nivel 3/3 · está al máximo.</div>;
  // 03/12 (prueba en la Curtiduría): franja arriba con nivel y «Mejorar»; recetas y ficha a todo el ancho
  if (!locked && STRIP.has(id)) return (
    <div className="flex flex-col w-full h-full min-h-0" style={{ gap: 'var(--gap)', height: !phone ? 'calc(100vh - 128px)' : undefined }} data-testid={`station-detail-${id}`} data-detail-built="">
      <div className={`panel flex items-center gap-3 px-3 shrink-0 ${phone ? 'py-1' : 'py-2'}`} data-testid={`station-strip-${id}`}>
        <div className="flex flex-col gap-1 min-w-0">
          <span className="font-display text-gold text-[15px] tracking-[0.08em] uppercase truncate" data-testid={`module-level-${id}`}>{m.name} · Nv {lvl}/3</span>
          {!phone && <div style={{ width: 150 }}><LevelMarks lvl={lvl} /></div>}
        </div>
        <span className="flex-1" />
        {next ? <button className={`btn ${block ? '' : 'btn-gold'}`} style={{ minHeight: 44 }} onClick={() => { sfx('click'); setShowSide(true); }} data-testid={`station-upgrade-${id}`}>▲ Mejorar</button>
          : <span className="text-[13px] text-gold font-display" data-testid={`upgrade-max-${id}`}>Nivel máximo</span>}
      </div>
      <div className="min-w-0 min-h-0 flex-1">{children}</div>
      {showSide && <Modal wide={m.levels.slice(1).some((l) => levelGist(l.effect).length > 22)} onClose={() => setShowSide(false)} testId={`station-upgrade-modal-${id}`}>
        {/* 04/12: niveles a la izquierda, requisitos a la derecha, Cerrar | Mejorar abajo */}
        <div className="upm">
          <h2 className="upm-title font-display">{next ? `Mejorar a nivel ${lvl + 1}` : 'Nivel máximo'}</h2>
          <div className="upm-cols" style={{ ['--n' as string]: Math.max(3, (nextCost(profile, id)?.items.length ?? 0) + ((nextCost(profile, id)?.gold ?? 0) > 0 ? 1 : 0)) }}>
            <section>
              <span className="upm-cap">Niveles</span>
              {[1, 2, 3].map((k) => (
                <div key={k} className={`upm-row ${k <= lvl ? 'done' : k === lvl + 1 ? 'next' : 'lock'}`} data-testid={`station-level-${id}-${k}`} title={m.levels[k].effect}>
                  <b className="font-display shrink-0">Nv {k}</b><span className="flex-1 min-w-0 leading-snug py-1.5">{levelGist(m.levels[k].effect)}</span>
                  <span className="upm-mark">{k <= lvl ? '✓' : k === lvl + 1 ? '▲' : <InlineLock />}</span>
                </div>
              ))}
            </section>
            {next && <section data-testid={`station-cost-${id}`}>
              <span className="upm-cap">Requisitos</span>
              {(nextCost(profile, id)?.items ?? []).map((it) => { const have = ownedQty(profile, it.itemId); return (
                <div key={it.itemId} className="upm-row"><ItemIcon itemId={it.itemId} size={22} /><span className="flex-1 min-w-0 truncate">{getItem(it.itemId).name}</span><b style={{ color: have >= it.qty ? OK : BAD }}>{have}/{it.qty}</b></div>); })}
              {(nextCost(profile, id)?.gold ?? 0) > 0 && <div className="upm-row"><img src={iconUrl('coin', 2)} width={22} height={22} className="pixelated" alt="" /><span className="flex-1">Oro</span><b style={{ color: profile.gold >= nextCost(profile, id)!.gold ? OK : BAD }}>{nextCost(profile, id)!.gold}</b></div>}
            </section>}
          </div>
          <div className="upm-foot">
            <button className="btn" style={{ minHeight: 52 }} onClick={() => setShowSide(false)} data-testid={`upgrade-close-${id}`}>Cerrar</button>
            {next && <button className={`btn ${block ? '' : 'btn-gold'}`} style={{ minHeight: 52 }} disabled={!!block} onClick={() => { sfx('click'); actions.upgradeModule(id); setShowSide(false); }} data-testid={`upgrade-${id}`}>▲ Mejorar</button>}
          </div>
        </div>
      </Modal>}
    </div>
  );
  if (!locked && (phone || tablet || narrow)) return (
    <div ref={boxRef} className="flex flex-col w-full" style={{ gap: 'var(--gap)' }} data-testid={`station-detail-${id}`} data-detail-built="">
      <button type="button" className="btn flex items-center gap-3 text-left" style={{ minHeight: 44 }} aria-expanded={showSide} onClick={() => { sfx('click'); setShowSide(!showSide); }} data-testid={`station-upgrade-${id}`}>
        <span style={{ lineHeight: 0 }}><StationArt id={id} scale={1} /></span>
        <span className="font-display text-parchment text-[14px] flex-1">{m.name} · Nivel {lvl}/3</span>
        <span className={`text-[13px] font-display ${block ? 'text-stone-300' : 'text-gold'}`}>{next ? 'Niveles y mejora' : 'Niveles'} {showSide ? '▴' : '▾'}</span>
      </button>
      {showSide && <div className="grid items-start" style={{ gridTemplateColumns: '1fr 1fr', gap: 'var(--gap)' }}>
        {cost}
        {levelRows}
      </div>}
      <div className="min-w-0 min-h-0" style={{ height: (tablet || (narrow && !phone)) && !showSide ? 'calc(100vh - 190px)' : undefined }}>{children}</div>
    </div>
  );
  if (!locked) return (
    <div ref={boxRef} className="grid w-full" style={{ gridTemplateColumns: phone ? '190px minmax(0,1fr)' : tablet ? '230px minmax(0,1fr)' : '320px minmax(0,1fr)', gap: 'var(--gap)', height: !phone && !tablet ? 'calc(100vh - 128px)' : undefined }} data-testid={`station-detail-${id}`} data-detail-built="">
      <div className="flex flex-col min-w-0 min-h-0" style={{ gap: 'var(--gap)' }}>
        <div className="flex flex-col" style={{ gap: 'var(--gap)' }}>
          <StationPresent id={id} />
          <div data-testid={`station-upgrade-${id}`}>{cost}</div>
          {levelRows /* 03/12: cada nivel en una línea, solo lo que aporta */}
        </div>
      </div>
      <div className="min-w-0 min-h-0 h-full">{children}</div>
    </div>
  );
  // En ruinas: cabecera con nombre y estado, arte ancho, escalones de nivel, siguiente mejora, requisitos en fichas y «Reconstruir»
  return <RuinPanel id={id} onGo={onGo} block={block}>{children}</RuinPanel>;
}

/** Estación en ruinas (antes de reconstruirla). */
function RuinPanel({ id, onGo, block, children }: { id: ModuleId; onGo?: GoTo; block: string | null; children?: React.ReactNode }) {
  const profile = useGame((s) => s.profile)!;
  const phone = useLayout() === 'phone';
  const m = MODULES[id];
  const cost = nextCost(profile, id);
  const artRef = useRef<HTMLDivElement>(null);
  const [art, setArt] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = artRef.current; if (!el || typeof ResizeObserver === 'undefined') return;
    const f = () => setArt({ w: el.clientWidth, h: el.clientHeight }); const ro = new ResizeObserver(f); ro.observe(el); f(); return () => ro.disconnect();
  }, []);
  // Escritorio y tableta: el dibujo ocupa todo el alto libre (escala entera); móvil: franja fija
  const scale = art.h ? Math.max(1, Math.min(Math.floor((art.h - 12) / STATION_ART_H), Math.floor((art.w - 24) / STATION_ART_W))) : 2;
  const reqs = cost ? [...cost.items.map((it) => ({ key: it.itemId, name: getItem(it.itemId).name, have: ownedQty(profile, it.itemId), need: it.qty, icon: it.itemId, src: MATERIAL_SOURCES[it.itemId] })),
    ...(cost.gold > 0 ? [{ key: 'gold', name: 'Oro', have: profile.gold, need: cost.gold, icon: null as string | null, src: undefined }] : [])] : [];
  return (
    <div className="flex flex-col w-full ruin mx-auto" style={{ gap: phone ? 8 : 14, maxWidth: 980, height: phone ? '100%' : 'calc(100vh - 128px)' }} data-testid={`station-detail-${id}`}>
      <h3 className="font-display text-gold uppercase tracking-[0.08em] text-center" style={{ fontSize: phone ? 16 : 20 }} data-testid={`module-${id}`}>{m.name}</h3>
      <span hidden data-testid={`module-level-${id}`}>En ruinas</span>
      {phone ? (
        <div className="flex flex-1 min-h-0" style={{ gap: 10 }}>
        <div ref={artRef} className="ruin-art" style={phone ? { width: '38%', flex: 'none' } : { flex: 1, minHeight: 140 }}><img src={stationArtUrl(id, true)} className="pixelated" alt="En ruinas" draggable={false} style={{ width: STATION_ART_W * scale, height: STATION_ART_H * scale }} /></div>
          <div className="flex-1 min-w-0 flex flex-col justify-center" style={{ gap: 8 }}>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${reqs.length}, minmax(0,1fr))` }} data-testid={`station-cost-${id}`}>
        {reqs.map((r) => {
          const ok = r.have >= r.need;
          const go = !ok && r.src?.go && onGo ? r.src.go : null;
          const body = (<>
            {r.icon ? <ItemIcon itemId={r.icon} size={28} /> : <span className="text-gold text-[22px] leading-none">●</span>}
            <span className="text-[13px] text-parchment">{r.name}</span>
            <span className="ruin-qty">{r.have} / {r.need}</span>
          </>);
          return go
            ? <button key={r.key} type="button" className="ruin-req bad" title={`${r.src!.text} Toca para ir.`} onClick={() => { sfx('click'); onGo!(go.vendor, go.view); }} data-testid={`req-${id}-${r.key}`}>{body}</button>
            : <div key={r.key} className={`ruin-req ${ok ? 'ok' : 'bad'}`} title={ok ? undefined : r.src?.text} data-testid={`req-${id}-${r.key}`}>{body}</div>;
        })}
      </div>
      <div className="flex flex-col gap-1">
        <button className={`btn font-display tracking-[0.12em] uppercase ${block ? '' : 'btn-gold'}`} style={{ minHeight: 'max(44px, var(--btn-h))' }} disabled={!!block}
          onClick={() => { sfx('click'); actions.upgradeModule(id); }} data-testid={`upgrade-${id}`}>Reconstruir</button>
      </div>
          </div>
        </div>
      ) : (<>
      <div ref={artRef} className="ruin-art" style={phone ? { width: '38%', flex: 'none' } : { flex: 1, minHeight: 140 }}><img src={stationArtUrl(id, true)} className="pixelated" alt="En ruinas" draggable={false} style={{ width: STATION_ART_W * scale, height: STATION_ART_H * scale }} /></div>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${reqs.length}, minmax(0,1fr))` }} data-testid={`station-cost-${id}`}>
        {reqs.map((r) => {
          const ok = r.have >= r.need;
          const go = !ok && r.src?.go && onGo ? r.src.go : null;
          const body = (<>
            {r.icon ? <ItemIcon itemId={r.icon} size={28} /> : <span className="text-gold text-[22px] leading-none">●</span>}
            <span className="text-[13px] text-parchment">{r.name}</span>
            <span className="ruin-qty">{r.have} / {r.need}</span>
          </>);
          return go
            ? <button key={r.key} type="button" className="ruin-req bad" title={`${r.src!.text} Toca para ir.`} onClick={() => { sfx('click'); onGo!(go.vendor, go.view); }} data-testid={`req-${id}-${r.key}`}>{body}</button>
            : <div key={r.key} className={`ruin-req ${ok ? 'ok' : 'bad'}`} title={ok ? undefined : r.src?.text} data-testid={`req-${id}-${r.key}`}>{body}</div>;
        })}
      </div>
      <div className="flex flex-col gap-1">
        <button className={`btn font-display tracking-[0.12em] uppercase ${block ? '' : 'btn-gold'}`} style={{ minHeight: 'max(44px, var(--btn-h))' }} disabled={!!block}
          onClick={() => { sfx('click'); actions.upgradeModule(id); }} data-testid={`upgrade-${id}`}>Reconstruir</button>
      </div>
      </>)}
      {children}
    </div>
  );
}

/** «▲ Mejorar» dentro de una estación en uso: dorado si la mejora ya se puede pagar; no sale en el nivel 3. */
export function UpgradeButton({ id, onOpen }: { id: ModuleId; onOpen: (id: ModuleId) => void }) {
  const profile = useGame((s) => s.profile)!;
  const lvl = refugeOf(profile)[id];
  if (lvl < 1 || lvl >= 3) return <span className="text-[12px] text-gold" data-testid={`upgrade-max-${id}`}>Nivel 3/3 · máximo</span>;
  const ready = !upgradeBlock(profile, id);
  return <button className={`btn ${ready ? 'btn-gold' : ''}`} style={BTN} onClick={() => { sfx('click'); onOpen(id); }} data-testid={`upgrade-open-${id}`}>▲ Mejorar</button>;
}

/** El Catre de Grizk (hostal de mercenarios): tu Descanso, «Dormir · N oro» y los tres niveles con su precio. */
export function CotPanel({ extra }: { extra?: React.ReactNode }) {
  const profile = useGame((s) => s.profile)!;
  const lvl = refugeOf(profile).cot;
  const rest = Math.round(needsOf(profile.needs).rest);
  const prep = canSleepForPrep(profile);
  const price = cotGold(profile);
  const phone = useLayout() === 'phone';
  // 03/12: misma estructura que las estaciones de fabricar: la franja (nivel y mejora) la pone StationDetail
  const recover = lvl >= 2 ? `100 % · −${lvl === 2 ? 10 : 15} % al bajar` : '100 %';
  return (
    // 04/12: una columna: catre y su nombre, barra de Descanso, recuperación y precio, y Dormir
    <div className={`panel p-3 h-full min-h-0 ${phone ? 'cot-phone' : 'flex flex-col gap-3 overflow-y-auto scroll-thin'}`} data-testid="cot-panel">
      {extra && <div className="hidden">{extra}</div>}
      <div className="cot-hero" data-testid="cot-levels">
        <span hidden data-testid={`cot-level-${lvl}`}>{MODULES.cot.levels[lvl].name}</span>
      </div>
      <div className={phone ? 'cot-side' : 'cot-side cot-side-d'}>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between"><span className="text-[13px] uppercase tracking-[0.12em] text-stone-300">Descanso</span>
          <span className="font-display text-[26px] leading-none" style={{ color: '#9fb4ff' }} data-testid="cot-rest">{rest}<span className="text-[14px] text-stone-400"> / 100</span></span></div>
        <div className="h-3 border border-black bg-[#0d0c11]"><i className="block h-full" style={{ width: `${rest}%`, background: '#7aa2ff' }} /></div>
        <div className="text-[14px] text-center" style={{ color: rest >= 100 ? '#7fbf6a' : '#d0b070' }}>● {rest >= 100 ? 'Descanso completo' : rest >= 50 ? 'Algo de cansancio' : 'Agotamiento'}</div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="cot-fig"><span style={{ color: '#9fb4ff' }} className="text-[20px]">☾</span><b style={{ color: '#9fb4ff' }}>{recover}</b><span>Recuperación</span></div>
        <div className="cot-fig"><img src={iconUrl('coin', 2)} width={20} height={20} className="pixelated" alt="" /><b className="text-gold">{price} oro</b><span>Precio por noche</span></div>
      </div>
      <button className="btn btn-gold font-display tracking-[0.12em] uppercase shrink-0" style={{ minHeight: 52 }} disabled={(rest >= 100 && !prep) || profile.gold < price} onClick={() => { actions.sleepCot(); sfx('click'); }} data-testid="btn-cot">
        Dormir
      </button>
      {profile.gold < price && <div className="text-[13px] text-[#d0905a] text-center" data-testid="cot-no-gold">Te faltan {price - profile.gold} de oro. Grizk no fía.</div>}
      </div>
    </div>
  );
}

// ── Menú de crafteo común ───────────────────────────────────────────
const GROUPS: { id: string; name: string; test: (r: CraftRecipe) => boolean }[] = [
  { id: 'parts', name: 'Componentes', test: (r) => ['material'].includes(getItem(r.result).category) && !RUNES[r.result] },
  { id: 'runes', name: 'Runas', test: (r) => !!RUNES[r.result] },
  { id: 'weapons', name: 'Armas y equipo de mano', test: (r) => ['mainHand', 'offHand'].includes(getItem(r.result).slot ?? '') },
  { id: 'armor', name: 'Protección', test: (r) => ['helmet', 'armor', 'gloves', 'boots'].includes(getItem(r.result).slot ?? '') },
  { id: 'use', name: 'Consumibles', test: (r) => getItem(r.result).category === 'potion' },
  { id: 'other', name: 'Otros', test: () => true },
];
const groupOf = (r: CraftRecipe) => GROUPS.find((g) => g.test(r))!.id;

export function CraftPanel({ station, onBack, extra }: { station: CraftStation; onBack?: () => void; extra?: React.ReactNode }) {
  const profile = useGame((s) => s.profile)!;
  const screenLayout = useLayout();
  // En escritorio estrecho (portátil, la estación plegada) la ficha usa los tamaños de tableta: se mide el ancho del panel.
  const craftRef = useRef<HTMLDivElement>(null);
  const [craftW, setCraftW] = useState(0);
  useLayoutEffect(() => {
    const el = craftRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setCraftW(el.clientWidth));
    ro.observe(el);
    setCraftW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const craftLayout = screenLayout === 'desktop' && craftW > 0 && craftW < 900 ? 'tablet' : screenLayout;
  const all = useMemo(() => stationRecipes(station).sort((a, b) => a.level - b.level || getItem(a.result).value - getItem(b.result).value), [station]);
  const [onlyCan, setOnlyCan] = useState(false);
  const [sel, setSel] = useState<string>(all[0]?.id ?? '');
  const [qty, setQty] = useState(1);
  const [fine, setFine] = useState(false);
  const lvl = stationLevel(profile, station);
  const v2 = STRIP.has(station as ModuleId);
  const [q, setQ] = useState('');
  const [grp, setGrp] = useState('all');
  const [rr, setRr] = useState('all');
  const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const shown = all.filter((r) => (!onlyCan || (!recipeLock(profile, r) && maxCraftable(profile, r) > 0))
    && (!q || norm(getItem(r.result).name).includes(norm(q))) && (grp === 'all' || groupOf(r) === grp) && (rr === 'all' || getItem(r.result).rarity === rr));
  const r = all.find((x) => x.id === sel) ?? all[0];
  const lock = r ? recipeLock(profile, r) : null;
  const max = r ? maxCraftable(profile, r, fine) : 0;
  const n = Math.max(1, Math.min(batchLimit(profile, station), qty));
  const block = r ? (lock ?? craftBlock(profile, r.id, n, fine)) : 'Nada que hacer.';
  const def = r ? getItem(r.result) : null;
  const craftCmp = def?.slot ? compareWithEquipped({ uid: '__craft', itemId: def.id, qty: 1 }, profile.equipment) : null;
  const pick = (id: string) => { setSel(id); setQty(1); setFine(false); sfx('click'); };
  // Primera vez en la estación: su encargado la explica (data/tutorials.ts, «station.<id>»)
  useEffect(() => { if (lvl >= 1) actions.tutorialEvent(`station:${station}`); }, [station, lvl >= 1]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={craftRef} className={`flex flex-col gap-2 ${craftLayout !== 'phone' ? 'h-full min-h-0' : ''}`} data-testid={`craft-${station}`}>
      {(extra || onBack) && <div className="flex flex-wrap items-center gap-2 justify-end">
        {extra}
        {onBack && <button className="btn text-xs" style={BTN} onClick={onBack} data-testid="craft-back">◂ Volver</button>}
      </div>}
      <div className={`grid gap-2 ${craftLayout !== 'phone' ? 'flex-1 min-h-0' : ''}`} style={{ gridTemplateColumns: craftLayout === 'phone' ? 'minmax(200px, 34%) minmax(0, 1fr)' : 'minmax(0, 1fr) minmax(0, 1fr)' }}>
        <div className="panel p-2 overflow-y-auto scroll-thin" style={craftLayout === 'phone' ? { contain: 'size', minHeight: 200 } : undefined}>
          {v2 ? (
            <div className="flex flex-col gap-1.5 mb-2" data-testid="craft-tools">
              {craftLayout !== 'phone' && <input className="btn text-sm text-left !justify-start !pl-2" style={{ minHeight: 44 }} placeholder="Buscar receta…" value={q} onChange={(e) => setQ(e.target.value)} data-testid="craft-search" aria-label="Buscar receta" />}
              <div className="flex gap-1.5">
                <select className="btn text-sm flex-1 min-w-0 !pl-2 !pr-3" style={{ minHeight: 44 }} value={grp} onChange={(e) => setGrp(e.target.value)} data-testid="craft-filter-kind" aria-label="Filtrar por tipo">
                  <option value="all">Tipo</option>{GROUPS.filter((g) => all.some((x) => groupOf(x) === g.id)).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
                <select className="btn text-sm flex-1 min-w-0 !pl-2 !pr-3" style={{ minHeight: 44 }} value={rr} onChange={(e) => setRr(e.target.value)} data-testid="craft-filter-rarity" aria-label="Filtrar por rareza">
                  <option value="all">Rareza</option>{(['common', 'uncommon', 'rare', 'epic', 'legendary'] as const).map((k) => <option key={k} value={k}>{RARITY_INFO[k].name}</option>)}
                </select>
                <button className={`btn icon-btn shrink-0 ${onlyCan ? 'btn-gold' : ''}`} style={{ width: 44, minWidth: 44, minHeight: 44, padding: 0 }} aria-pressed={onlyCan} onClick={() => { sfx('click'); setOnlyCan(!onlyCan); }} data-testid="craft-only-can" aria-label="Solo las que puedo hacer" title="Solo las que puedo hacer">✓</button>
              </div>
            </div>
          ) : <button type="button" role="checkbox" aria-checked={onlyCan} className="w-full flex items-center gap-2 text-left text-[13px] text-stone-300 px-1 mb-1" style={{ minHeight: 44 }} onClick={() => { sfx('click'); setOnlyCan(!onlyCan); }} data-testid="craft-only-can">
            <span className={`inline-flex items-center justify-center w-5 h-5 border ${onlyCan ? 'border-gold bg-gold text-black' : 'border-stone-500'}`}>{onlyCan ? '✓' : ''}</span>Solo las que puedo hacer
          </button>}
          {GROUPS.map((g) => {
            const rs = shown.filter((x) => groupOf(x) === g.id);
            if (!rs.length) return null;
            return (
              <div key={g.id}>
                <div className="font-display text-[12px] text-stone-400 mt-1 mb-1">{g.name}</div>
                <div className="flex flex-col gap-1">
                  {rs.map((x) => {
                    const it = getItem(x.result);
                    const lk = recipeLock(profile, x);
                    const can = !lk && maxCraftable(profile, x) > 0;
                    return (
                      <button key={x.id} className={`flex items-center gap-2 px-2 text-left border ${x.id === r?.id ? 'border-parchment bg-stone-800' : 'border-stone-800 bg-black/30'} ${lk ? 'opacity-55' : ''}`} style={BTN} onClick={() => pick(x.id)} data-testid={`recipe-${x.id}`}>
                        <ItemIcon itemId={x.result} size={22} />
                        <span className="text-sm leading-tight min-w-0 break-words" style={{ color: RARITY_INFO[it.rarity].color }}>{it.name}</span>
                        {lk ? <span className="ml-auto text-[12px] text-stone-400 whitespace-nowrap"><InlineLock />{lk.includes('plano') ? 'Plano' : `Nv ${x.level}`}</span>
                          : <span className="ml-auto w-2.5 h-2.5 rounded-full shrink-0" style={{ background: can ? OK : '#3a3530' }} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {!shown.length && <p className="text-sm text-stone-400 italic p-2">Nada que puedas hacer ahora mismo.</p>}
        </div>
        {r && def && (
          <div className="panel p-3 flex flex-col gap-2 min-w-0" data-testid="craft-detail">
            {/* 03/12: la misma ficha que la tienda (ItemSheet.tsx) */}
            <SheetHead itemId={def.id} color={RARITY_INFO[def.rarity].color} big={craftLayout === 'phone' ? 64 : 96}
              name={<>{def.name}{r.qty > 1 ? ` ×${r.qty}` : ''}</>}
              sub={<>{RARITY_INFO[def.rarity].name}{def.slot ? ` · ${SLOT_LABELS[def.slot]}${def.hands === 2 ? ' (2 manos)' : ''}` : ''}{def.levelReq && def.slot ? ` · Nv ${def.levelReq}` : ''}</>} />
            <SheetStats small={craftLayout === 'phone'} cols={v2 && craftLayout !== 'phone' ? 2 : 1} rows={Object.entries(def.stats ?? {}).map(([k, v]) => ({ key: k, label: STAT_LABELS[k as keyof typeof STAT_LABELS] ?? k, value: v as number, diff: craftCmp?.diffs.find(([x]) => x === k)?.[1] ?? 0 }))}
              note={craftCmp?.wornName && craftCmp.diffs.length > 0 ? `Frente a lo que llevas: ${craftCmp.wornName}` : undefined} />
            {fineChance(profile, r, fine) > 0 && <div className="text-[13px] text-stone-400 text-center">Acabado fino: {Math.round(fineChance(profile, r, fine) * 100)} % de salir con una rareza más.</div>}
            <div className="mt-auto flex flex-col gap-2">
            <div className="font-display text-[13px] text-stone-300">{v2 ? 'Materiales' : 'Necesitas'}</div>
            <div className="flex flex-col gap-1">
              {needs(r, n, fine).map((m) => {
                const have = ownedQty(profile, m.itemId);
                const sub = recipeFor(m.itemId);
                const src = MATERIAL_SOURCES[m.itemId];
                if (v2) return (
                  <div key={m.itemId} className="flex items-center gap-2 text-sm border-b border-[#2a2730] px-1" style={{ minHeight: 44 }} data-testid={`craft-need-${m.itemId}`} title={have < m.qty && (sub || src) ? (sub ? `Se hace en ${MODULES[sub.station as ModuleId].name} (nivel ${sub.level})` : src!.text) : undefined}>
                    <ItemIcon itemId={m.itemId} size={22} /><span className="truncate flex-1">{getItem(m.itemId).name}</span>
                    <span className="font-semibold whitespace-nowrap" style={{ color: have >= m.qty ? OK : BAD }}>{have}/{m.qty}</span>
                    {sub && sub.station === station && have < m.qty ? <button className="btn icon-btn shrink-0" style={{ width: 44, minWidth: 44, minHeight: 44, padding: 0 }} onClick={() => pick(sub.id)} aria-label="Ir a su receta" title="Ir a su receta" data-testid={`craft-go-recipe-${m.itemId}`}>↗</button> : <span className="w-11 shrink-0" />}
                  </div>
                );
                return (
                  <div key={m.itemId} className="border bg-black/30 px-2 py-1 flex flex-col gap-1" style={{ borderColor: have >= m.qty ? '#3a3530' : BAD }}>
                    <div className="flex items-center gap-2 text-sm" style={BTN}>
                      <ItemIcon itemId={m.itemId} size={22} /><span className="truncate">{getItem(m.itemId).name}</span>
                      <span className="ml-auto font-semibold whitespace-nowrap" style={{ color: have >= m.qty ? OK : BAD }}>{have} / {m.qty}</span>
                    </div>
                    {have < m.qty && (sub || src) && (
                      <div className="flex items-center gap-2 text-[12px] text-stone-400">
                        <span className="flex-1">{sub ? `Se hace en ${MODULES[sub.station as ModuleId].name} (nivel ${sub.level}).` : src!.text}</span>
                        {sub && sub.station === station && <button className="btn text-xs shrink-0" style={BTN} onClick={() => pick(sub.id)}>Ir a su receta</button>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {r.fine && <label className="flex items-center gap-2 text-sm" style={BTN}><input type="checkbox" className="w-5 h-5" checked={fine} onChange={(e) => setFine(e.target.checked)} data-testid="craft-fine" />Añadir {getItem(r.fine).name.toLowerCase()} (más acabado fino)</label>}
            </div>
            {v2 && block && <div className="text-[13px] text-center px-2 py-2 bg-[#2a1c0e] text-[#e0a060]" data-testid="craft-block"><InlineLock />{block}</div>}
            <div className="flex flex-col gap-2 border-t border-stone-800 pt-2">
              <div className="flex items-center border border-stone-700 self-stretch [&>b]:flex-1">
                <button className="btn w-11 shrink-0" style={BTN} onClick={() => setQty(Math.max(1, n - 1))} disabled={n <= 1} aria-label="Menos">−</button>
                <b className="w-11 text-center" data-testid="craft-qty">{n}</b>
                <button className="btn w-11 shrink-0" style={BTN} onClick={() => setQty(n + 1)} disabled={n >= batchLimit(profile, station)} aria-label="Más" data-testid="craft-more">+</button>
                <button className="btn text-xs" style={BTN} onClick={() => setQty(Math.max(1, max))} disabled={max < 1}>Máx.</button>
              </div>
              <button className={`btn font-display uppercase tracking-[0.1em] ${block ? '' : 'btn-gold'}`} style={{ minHeight: 48 }} disabled={!!block} onClick={() => actions.craft(r.id, n, fine, 'backpack')} data-testid="craft-go">Fabricar</button>
            </div>
            {!v2 && block && <div className="text-xs text-[#d0905a]" data-testid="craft-block">{block}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Runas ───────────────────────────────────────────────────────────
type Target = { loc: RuneLoc; st: ItemStack };

/** Elige un objeto (equipado, mochila o almacén), toca un hueco y toca la runa. */
export function RunePanel({ onBack, extra }: { onBack: () => void; extra?: React.ReactNode }) {
  const profile = useGame((s) => s.profile)!;
  const targets: Target[] = [
    ...Object.entries(profile.equipment).flatMap(([slot, st]) => (st && runeSlots(st) ? [{ loc: { kind: 'equip', slot } as RuneLoc, st }] : [])),
    ...(['backpack', 'stash'] as const).flatMap((container) => profile[container].flatMap((st, index) => (st && !isCover(st) && runeSlots(st) ? [{ loc: { kind: 'grid', container, index } as RuneLoc, st }] : []))),
  ];
  const [uid, setUid] = useState<string | null>(null);
  const [hole, setHole] = useState(0);
  const t = targets.find((x) => x.st.uid === uid) ?? null;
  const runeIds = Object.keys(RUNES);
  const where = (l: RuneLoc) => (l.kind === 'equip' ? 'Equipado' : l.container === 'backpack' ? 'Mochila' : 'Almacén');
  useEffect(() => { actions.tutorialEvent('station:runes'); }, []);
  return (
    <div className="flex flex-col gap-2" data-testid="runes">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-parchment tracking-[0.08em]">Grabar runas</span>
        <span className="text-[12px] text-stone-400 [@media(max-height:560px)]:hidden">Común y poco común: 1 hueco · rara y épica: 2 · legendaria: no se encanta. Una runa nueva sustituye a la del hueco.</span>
        <span className="ml-auto" />{extra}
        <button className="btn text-xs" style={BTN} onClick={onBack} data-testid="runes-back">◂ Volver</button>
      </div>
      <div className="grid gap-2" style={{ gridTemplateColumns: 'minmax(200px, 38%) minmax(0, 1fr)' }}>
        <div className="panel p-2 overflow-y-auto scroll-thin flex flex-col gap-1" style={{ maxHeight: 'min(74vh, 860px)' }}>
          {targets.map(({ loc, st }) => {
            const def = getItem(st.itemId);
            return (
              <button key={st.uid} className={`flex items-center gap-2 px-2 text-left border ${st.uid === uid ? 'border-parchment bg-stone-800' : 'border-stone-800 bg-black/30'}`} style={BTN} onClick={() => { setUid(st.uid); setHole(0); sfx('click'); }} data-testid={`rune-target-${st.uid}`}>
                <ItemIcon itemId={st.itemId} size={22} />
                <span className="truncate text-sm" style={{ color: RARITY_INFO[stackRarity(st, def)].color }}>{stackName(st, def)}</span>
                <span className="ml-auto text-[12px] text-stone-400">{where(loc)} · {(st.runes ?? []).filter(Boolean).length}/{runeSlots(st)}</span>
              </button>
            );
          })}
          {!targets.length && <p className="text-sm text-stone-400 italic p-2">No tienes nada que admita runas.</p>}
        </div>
        <div className="panel p-3 flex flex-col gap-3 min-w-0">
          {!t ? <p className="text-sm text-stone-400 italic">Toca un objeto de la lista.</p> : <>
            <div className="flex items-center gap-2"><ItemIcon itemId={t.st.itemId} size={32} /><span className="font-display text-parchment">{stackName(t.st, getItem(t.st.itemId))}</span></div>
            <div className="flex gap-2" data-testid="rune-holes">
              {Array.from({ length: runeSlots(t.st) }, (_, i) => {
                const cur = t.st.runes?.[i];
                return (
                  <button key={i} className={`border flex items-center gap-2 px-3 ${hole === i ? 'border-gold' : 'border-stone-700'} bg-black/40`} style={{ minHeight: 52, minWidth: 120 }} onClick={() => { setHole(i); sfx('click'); }} data-testid={`rune-hole-${i}`}>
                    {cur ? <><ItemIcon itemId={cur} size={22} /><span className="text-sm">{getItem(cur).name}</span></> : <span className="text-sm text-stone-400">Hueco {i + 1} vacío</span>}
                  </button>
                );
              })}
            </div>
            <div className="font-display text-[13px] text-stone-300">Tus runas</div>
            <div className="grid gap-1 md:grid-cols-2">
              {runeIds.map((id) => {
                const have = ownedQty(profile, id);
                const why = runeBlock(profile, t.st, hole, id);
                return (
                  <button key={id} className="border border-stone-800 bg-black/30 px-2 flex items-center gap-2 text-left disabled:opacity-50" style={BTN} disabled={!!why} title={why ?? ''} onClick={() => actions.applyRune(t.loc, hole, id)} data-testid={`rune-apply-${id}`}>
                    <ItemIcon itemId={id} size={22} />
                    <span className="min-w-0 flex-1"><span className="block text-sm truncate">{getItem(id).name} ×{have}</span><span className="block text-[12px] text-stone-400 truncate">{why ?? getItem(id).description}</span></span>
                  </button>
                );
              })}
            </div>
          </>}
        </div>
      </div>
    </div>
  );
}
