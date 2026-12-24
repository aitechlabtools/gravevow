// Resultados al salir de la mazmorra, en páginas (13/11):
//  1 · La expedición: título, personaje, tiempo, subzona, experiencia (barra animada), subida de nivel y criaturas.
//  2 · Botín conseguido (solo lo nuevo, por rareza) o, al morir, lo que se queda abajo y lo que salvó el bolsillo.
//  3 · Tu cuerpo: solo si Vesper tiene algo que curar (heridas, sangrado, fracturas, vida baja o tras caer).
// Siguiente / ◂ Atrás, Intro y flechas, deslizar en táctil. «Saltar» va al Bastión, salvo si vuelves herido: entonces a «Tu cuerpo».
import { Tri } from './kit/Tri';
import { Seal } from './kit/Seal';
import { VENDORS } from '../../core/data/vendors';
import { useEffect, useRef, useState } from 'react';
import { RECRUIT_NOTE } from '../../config/recruit';
import { COIN_ID } from '../../config/gold';
import { useCure } from './CureOffer';
import { actions, toast, useGame } from '../state/store';
import { getItem, RARITY_INFO } from '../../core/data/items';
import { stackRarity } from '../../core/data/rarity';
import { getEnemy } from '../../core/data/enemies';
import { getSubzone, isSubzoneId } from '../../core/data/subzones';
import { xpForNextLevel } from '../../core/stats';
import { pendingUnlocks } from '../../core/classSkills';
import { bodyHp, REGIONS, REGION_NAME } from '../../core/anatomy';
import { baseBody } from '../state/medicalActions';
import { needsOf } from '../../core/needs';
import { StatusAlerts } from './StatusAlerts';
import { MiniBust } from './QuestNotes';
import { g } from '../../core/gender';
import { ItemIcon } from './inventory';
import { BodyFigure, regionWord } from './BodyFigure';
import { PlayerSprite, GoldAmount, formatTime } from './common';
import { monsterUrl } from '../../shared/art';
import { useLayout } from '../../config/ui';
import { startMusic } from '../music/director';

const EFFECT: Record<string, string> = {
  bleed: 'Pierde vida poco a poco hasta cortarlo.',
  frac: 'Rota: pega o se mueve peor hasta entablillarla.',
  off: 'Inutilizada: no responde hasta curarla.',
};

export function SummaryScreen() {
  const summary = useGame((s) => s.summary);
  const profile = useGame((s) => s.profile);
  const cure = useCure();
  const layout = useLayout();
  const phone = layout === 'phone';
  // La página del cuerpo se decide al llegar: curarse no la quita (ahí se ve que quedas entero)
  const [hurt] = useState(() => !!cure && !summary?.tutorialNote);
  // 21/12: 4 páginas: la expedición, criaturas abatidas (si hay), el botín y Estado (si vuelves herido)
  const hasKills = !!summary && Object.keys(summary.kills ?? {}).length > 0;
  const kinds = ['run', ...(hasKills ? ['kills'] : []), 'loot', ...(hurt ? ['body'] : [])] as const;
  const pages = kinds.length;
  const [page, setPage] = useState(1);
  const sx = useRef<number | null>(null);
  const next = () => setPage((p) => Math.min(pages, p + 1));
  const prev = () => setPage((p) => Math.max(1, p - 1));
  const leave = () => { if (profile?.settings.music) startMusic('lobby'); actions.backToLobby(); };
  const skip = () => (hurt && page < pages ? setPage(pages) : leave());
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight' || (e.key === 'Enter' && page < pages)) { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  if (!summary || !profile) return null;
  const ok = summary.reason === 'extracted';
  const title = ok ? 'Has escapado' : summary.reason === 'timeout' ? 'La cripta se ha cerrado' : 'Has muerto';
  const last = page === pages;
  const kind = kinds[page - 1];
  const onBody = kind === 'body';
  return (
    <div className="h-full flex flex-col select-none" data-testid="summary" data-page={page} data-pages={pages}
      style={{ background: ok ? 'radial-gradient(ellipse at 50% 20%, #24211c 0%, #0b0a0d 60%)' : 'radial-gradient(ellipse at 50% 20%, #3a1018 0%, #0b0608 60%)',
        padding: 'max(var(--pad), env(safe-area-inset-top)) max(var(--pad), env(safe-area-inset-right)) max(var(--pad), env(safe-area-inset-bottom)) max(var(--pad), env(safe-area-inset-left))', touchAction: 'pan-y' }}
      onPointerDown={(e) => { sx.current = e.clientX; }}
      onPointerUp={(e) => { if (sx.current !== null) { const d = e.clientX - sx.current; if (d < -60) next(); else if (d > 60) prev(); } sx.current = null; }}
      onPointerCancel={() => { sx.current = null; }}>
      <div className="flex items-center justify-between" style={{ minHeight: 44 }}>
        <span className="text-[12px] tracking-[0.25em] uppercase text-stone-400 w-44 whitespace-nowrap"></span>
        {/* 21/12: los puntos vuelven arriba (y siguen llevando a su página) */}
        <div className="flex justify-center gap-2 items-center" role="navigation" aria-label={`Página ${page} de ${pages}`} data-testid="summary-dots">
        {/* 21/12: cada punto lleva a su página (zona de toque de 28 px; el rombo sigue siendo pequeño) */}
        {Array.from({ length: pages }, (_, i) => <button key={i} type="button" className={`grid place-items-center w-7 -mx-1.5 h-7`} onClick={() => setPage(i + 1)} aria-label={`Ir a la página ${i + 1}`} aria-current={i + 1 === page ? 'page' : undefined} data-testid={`summary-dot-${i + 1}`}><span className={`inline-block w-2.5 h-2.5 rotate-45 ${i + 1 === page ? 'bg-gold' : 'bg-stone-600 hover:bg-stone-400'}`} /></button>)}
      </div>
        <span className="w-44 flex justify-end">
          {!last && (
            <button className="text-sm text-stone-400 underline underline-offset-4 px-2 hover:text-parchment" style={{ minHeight: 44, minWidth: 44 }} onClick={skip} data-testid="summary-skip"
              title={hurt ? 'Vuelves herido: pasa a «Tu cuerpo»' : 'Volver al Bastión'}>Saltar</button>
          )}
        </span>
      </div>
      <div key={page} className={`flex-1 min-h-0 fade-in overflow-y-auto scroll-thin ${phone ? 'py-0.5' : 'py-4'}`}>
        {kind === 'run' && <PageRun phone={phone} title={title} ok={ok} />}
        {kind === 'kills' && <PageKills phone={phone} />}
        {kind === 'loot' && <PageLoot phone={phone} ok={ok} />}
        {kind === 'body' && <PageBody phone={phone} />}
      </div>
      <div className={`flex justify-center gap-3 ${phone ? 'pt-2 pb-2' : 'pt-3 pb-6'}`}>
        {/* 21/12: también en «Estado», a la izquierda del busto */}
        {page > 1 && <button className="btn px-5" style={{ minHeight: 'var(--btn-h)' }} onClick={prev} data-testid="summary-prev"><Tri dir="left" />Atrás</button>}
        {!last && <button className="btn btn-gold no-ring px-10 text-lg" style={{ minHeight: 'var(--btn-h)' }} onClick={next} data-testid="summary-next" autoFocus>Siguiente</button>}
        {last && onBody && cure && (() => { const short = !cure.free && profile!.gold < cure.price ? cure.price - profile!.gold : 0;
          return <span data-testid="cure-offer" className="contents"><span className="estado-vesper-bust flex items-end justify-center overflow-hidden" style={{ height: 'var(--btn-h)', padding: '0 6px' }} title="Hermana Vesper"><MiniBust sprite={VENDORS.vesper.sprite} scale={3} /></span><button className="btn btn-gold no-ring px-8 text-lg flex items-center gap-2" style={{ minHeight: 'var(--btn-h)' }} onClick={() => actions.vesperTreat()} disabled={short > 0} data-testid="cure-btn">
            {cure.free ? 'Curarme gratis' : short ? `Te faltan ${short} de oro` : `Curarme por ${cure.price} de oro`}
          </button></span>; })()}
        {last && onBody && cure && (
          <button className="btn px-5" style={{ minHeight: 'var(--btn-h)' }} data-testid="cure-later"
            onClick={() => { toast('Puedes curarte más tarde en la Enfermería o en Estado.', 'info'); leave(); }}>Ahora no</button>
        )}
        {last && !(onBody && cure) && <button className="btn btn-gold no-ring px-10 text-lg" style={{ minHeight: 'var(--btn-h)' }} onClick={leave} data-testid="btn-back-lobby" autoFocus>Volver al Bastión</button>}
      </div>
    </div>
  );
}


/** 21/12: Página de las criaturas abatidas (antes iba en la primera). */
function PageKills({ phone }: { phone: boolean }) {
  const summary = useGame((s) => s.summary)!;
  const kills = Object.entries(summary.kills);
  return (
    <div className="min-h-full flex flex-col items-center justify-center gap-3 py-2 text-center">
      <h2 className={`font-display ${phone ? 'text-2xl' : 'text-4xl'} text-gold`}>Criaturas abatidas</h2>
      <div className={`flex flex-wrap gap-2 justify-center max-w-3xl`} data-testid="summary-kills">
              {kills.map(([id, n]) => {
                const e = getEnemy(id); const big = e.boss || e.elite;
                return (
                  <div key={id} className={`sum-tile ${phone ? 'xs' : ''} ${big ? 'gold' : ''}`} title={e.name}>
                    {/* 21/12: misma casilla que el botín: la criatura centrada y cuántas (el nombre, al pasar el ratón) */}
                    <span className="sum-art"><img src={monsterUrl(e.sprite, phone ? 1 : 2)} className="pixelated" alt={e.name} draggable={false} /></span>
                    <b>×{n}</b>
                  </div>
                );
              })}
            </div>
    </div>
  );
}

/** Página 1: la expedición. */
function PageRun({ phone, title, ok }: { phone: boolean; title: string; ok: boolean }) {
  const summary = useGame((s) => s.summary)!;
  const profile = useGame((s) => s.profile)!;
  const ch = profile.character;
  const need = xpForNextLevel(ch.level);
  const before = summary.xpBefore;
  const from = before && before.level === ch.level ? before.xp / xpForNextLevel(before.level) : 0;
  const [fill, setFill] = useState(from);
  useEffect(() => { const t = setTimeout(() => setFill(Math.min(1, ch.xp / Math.max(1, need))), 120); return () => clearTimeout(t); }, [ch.xp, need]);
  const sub = summary.subzone && isSubzoneId(summary.subzone) ? getSubzone(summary.subzone) : null;
  const skill = summary.levelsGained > 0 && pendingUnlocks(profile) > 0;
  const notes = [summary.tutorialNote && ['tutorial-note', summary.tutorialNote], summary.mercNote && ['merc-note', summary.mercNote], summary.wandererNote && ['wanderer-note', summary.wandererNote]].filter(Boolean) as [string, string][];
  return (
    <div className={`min-h-full grid items-center ${phone ? 'grid-cols-[2fr_3fr] gap-6 summary-run-phone' : 'grid-cols-1 justify-items-center content-center gap-3 py-2'}`}>
      <div className={`flex justify-center ${phone ? 'summary-hero-glow' : ''} ${ok ? '' : 'grayscale opacity-60'}`}><PlayerSprite scale={phone ? 8 : 8} animate={ok} /></div>
      <div className={`w-full ${phone ? 'max-w-md' : 'max-w-2xl text-center'}`}>
        <h1 className={`font-display ${phone ? 'text-3xl' : 'text-5xl'} ${ok ? 'text-gold' : 'text-blood'} title-glow`} data-testid="summary-title">{title}</h1>
        <p className={`font-body text-stone-300 ${phone ? 'text-sm' : 'text-xl'} mt-1`}>
          {ok ? 'El portal te escupe en el patio. Todo lo que traes es tuyo.' : summary.reason === 'timeout' ? 'El reloj llegó a cero. Las puertas de piedra se sellaron contigo dentro.' : 'Tu cuerpo queda en las criptas. Tu equipo, también.'}
        </p>
        {summary.reforged?.length ? (() => { const by = [...new Set(summary.reforged.map((r) => r.vendor))];
          return <div className={`panel flex items-center gap-2 px-3 py-2 ${phone ? 'mt-2 text-[13px]' : 'mt-3 text-base'} text-left`} style={{ borderColor: '#e8b33a' }} data-testid="summary-reforged">
            <Seal scale={2} title="Piezas aseguradas" /><span><b className="text-gold">Te {summary.reforged.length === 1 ? 'espera 1 pieza reforjada' : `esperan ${summary.reforged.length} piezas reforjadas`}</b> en el Bastión: {by.map((v) => `${VENDORS[v].name} (${summary.reforged!.filter((r) => r.vendor === v).map((r) => getItem(r.item.itemId).name).join(', ')})`).join(' y ')}.</span></div>; })() : null}
        <div className={`flex flex-wrap gap-2 ${phone ? 'mt-2' : 'mt-7 justify-center'}`}>
          <span className="panel px-3 py-1.5 text-sm">Tiempo <b className="text-parchment">{formatTime(summary.durationMs)}</b></span>
          {sub && <span className="panel px-3 py-1.5 text-sm" data-testid="summary-subzone">{sub.name}{summary.firstVisit && <span className="text-gold"> · primera vez</span>}</span>}
        </div>
        <div className={phone ? 'mt-3' : 'mt-8 mx-auto max-w-md'} data-testid="summary-xp">
          <div className="flex justify-between text-sm"><span className="text-stone-400" data-testid="summary-level">{summary.levelsGained > 0 ? <>Nivel {ch.level - summary.levelsGained} → <b className="text-gold">{ch.level}</b></> : <>Nivel {ch.level}</>}</span><span className="text-arcane">+{summary.xpGained}</span></div>
          <div className="h-3 bg-[#0d0c11] border border-stone-700 mt-1"><div className="h-full bg-arcane" style={{ width: `${fill * 100}%`, transition: 'width 700ms ease-out' }} /></div>
        </div>
        {/* 21/12: la subida de nivel va en la barra («Nivel 2 → 3»); solo queda el aviso de habilidad nueva, en una línea */}
        {skill && <div className={`text-sm text-gold font-body ${phone ? 'mt-1' : 'mt-2'}`} data-testid="summary-skill">Nueva habilidad de clase: la eliges al volver al Bastión.</div>}
        {notes.map(([id, text]) => <div key={id} className={`panel ${id === 'tutorial-note' ? 'panel-gold' : ''} ${phone ? 'p-2 mt-2 text-sm' : 'p-3 mt-3 text-lg'} font-body text-parchment`} data-testid={id}>{text}</div>)}
      </div>
    </div>
  );
}

/** Página 2: botín conseguido (o lo perdido al morir). */
function PageLoot({ phone, ok }: { phone: boolean; ok: boolean }) {
  const summary = useGame((s) => s.summary)!;
  const items = ok ? summary.gained ?? [] : summary.lost.filter((s) => s.itemId !== COIN_ID); // el oro va aparte
  // Solo icono, cantidad y borde de rareza: sin ficha (13/11)
  return (
    <div className="min-h-full flex flex-col items-center justify-center gap-3 py-2 text-center">
      <h2 className={`font-display ${phone ? 'text-2xl' : 'text-4xl'} ${ok ? 'text-gold' : 'text-blood'}`}>{ok ? 'Botín conseguido' : 'Lo que se queda abajo'}</h2>
      <div className="flex gap-2 flex-wrap justify-center text-sm">
        {ok ? (
          <>
            <span className="panel px-3 py-1.5 flex items-center gap-2" data-testid="summary-gold">Oro <GoldAmount value={summary.goldGained} /></span>
            <span className="panel px-3 py-1.5" data-testid="summary-value">Valor del botín <b className="text-gold">{summary.lootValue ?? summary.extractedValue}</b></span>
          </>
        ) : <span className="panel px-3 py-1.5">Oro perdido <b className="text-blood line-through">{summary.goldLost}</b></span>}
      </div>
      {items.length ? (
        <div className={`flex flex-wrap ${phone ? 'gap-1.5' : 'gap-2'} justify-center max-w-3xl`} data-testid={ok ? 'summary-loot' : 'summary-lost'}>
          {items.map((s, i) => {
            const r = stackRarity(s, getItem(s.itemId));
            const shine = ok && (r === 'legendary' || r === 'epic');
            return (
              <div key={s.uid} className={`sum-tile ${phone ? 'xs' : ''} ${shine ? 'loot-shine' : ''} ${ok ? '' : 'opacity-80'}`}
                style={{ borderColor: RARITY_INFO[r].color, animationDelay: `${i * 70}ms` }} data-item={s.itemId} role="img" aria-label={getItem(s.itemId).name}>
                <span className="sum-art" style={{ alignItems: 'center' }}><ItemIcon itemId={s.itemId} size={phone ? 32 : 48} /></span><b>×{s.qty}</b>
              </div>
            );
          })}
        </div>
      ) : (
        ok ? <p className="font-body text-stone-400 text-lg" data-testid="summary-empty">Sin botín</p>
          : <p className="font-body italic text-stone-300 text-xl" data-testid="summary-empty">No llevabas nada. Al menos eso.</p>
      )}
      {!ok && (
        <div>
          {!!summary.saved?.length && (
            <>
              <div className="text-[12px] tracking-[0.2em] uppercase text-heal mb-1">A salvo en el bolsillo</div>
              <div className="flex gap-2 justify-center" data-testid="summary-saved">
                {summary.saved.map((s) => <div key={s.uid} className="slot" style={{ borderColor: RARITY_INFO[stackRarity(s, getItem(s.itemId))].color }} title={getItem(s.itemId).name}><ItemIcon itemId={s.itemId} size={32} />{s.qty > 1 && <span className="qty">{s.qty}</span>}</div>)}
              </div>
            </>
          )}
        </div>
      )}
      {ok && summary.recruitKit && <RecruitNote phone={phone} />}
    </div>
  );
}

function RecruitNote({ phone }: { phone: boolean }) {
  return (
    <div className={`panel border-heal ${phone ? 'p-2 text-xs' : 'p-3 text-sm'} text-left`} data-testid="recruit-kit">
      <span className="text-heal block">{RECRUIT_NOTE}</span>
      <span className="text-stone-300">Equipo de recluta en las ranuras vacías, vendas, pan y agua. No se vende ni se pierde al morir.</span>
    </div>
  );
}

/** Página 3: tu cuerpo y la cura de Vesper. */
function PageBody({ phone }: { phone: boolean }) {
  const summary = useGame((s) => s.summary)!;
  const profile = useGame((s) => s.profile)!;
  const cure = useCure();
  const body = baseBody(profile);
  const [open, setOpen] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);
  const [showW, setShowW] = useState(false);
  // Solo lo que pide atención (sangra, rota, inutilizada); los golpes sueltos, en una frase
  const serious = REGIONS.filter((r) => ['bleed', 'frac', 'off'].includes(regionWord(body, r).cls)).slice(0, 3);
  const bruised = REGIONS.filter((r) => regionWord(body, r).cls === 'hurt').length;
  // 21/12: el botón de curar va abajo, junto a «Ahora no»; el destello sale al subir la vida
  const hpNow = bodyHp(body); const hpPrev = useRef(hpNow);
  useEffect(() => { if (hpNow > hpPrev.current) { setFlash(true); setTimeout(() => setFlash(false), 700); } hpPrev.current = hpNow; }, [hpNow]);
  return (
    <div className={`min-h-full grid items-center justify-center ${phone ? 'grid-cols-[auto_auto] gap-8' : 'grid-cols-[auto_auto] gap-16 py-2'}`} data-testid="summary-body">
      <div className={`flex justify-center transition-[filter] duration-500 ${flash ? 'brightness-150' : ''}`}><BodyFigure body={body} unit={phone ? 14 : 26} testId="summary-figure" /></div>
      <div className={`text-left ${phone ? 'w-72' : 'w-96'}`}>
        <h2 className={`font-display ${phone ? 'text-2xl' : 'text-4xl'} text-parchment`}>Estado</h2>
        {/* 21/12: la vida, grande y con barra; sin saciedad, hidratación ni descanso (la cura no los cambia) */}
        <div className="mt-2 w-full" data-testid="summary-hp">
          <div className={`font-display ${phone ? 'text-xl' : 'text-3xl'} ${cure ? 'text-blood' : 'text-heal'}`}>Vida {bodyHp(body)}/{body.total}</div>
          <div className="h-2.5 mt-1 bg-black/60 border border-stone-700"><div className="h-full" style={{ width: `${Math.round((100 * bodyHp(body)) / Math.max(1, body.total))}%`, background: cure ? '#c4283b' : '#6fae5a' }} /></div>
        </div>
        {cure ? (
          <>
            {/* 21/12: la flecha despliega las fichas de heridas, como el Estado de la mazmorra */}
            <button className={`mt-3 flex items-center gap-2 font-display ${phone ? 'text-lg' : 'text-2xl'} text-parchment`} style={{ minHeight: 44 }}
              onClick={() => setShowW(!showW)} aria-expanded={showW} data-testid="summary-wounds">
              {serious.length + bruised} {serious.length + bruised === 1 ? 'herida' : 'heridas'}
              <span className={`text-gold text-base transition-transform ${showW ? 'rotate-180' : ''}`} aria-hidden>▾</span>
            </button>
            {showW && <div className={`sum-wounds overflow-y-auto ${phone ? 'max-h-28' : 'max-h-72'} mt-1`} data-testid="summary-wound-list"><StatusAlerts body={body} needs={needsOf(profile.needs)} pact={null} /></div>}
            <ul className={`mt-1 space-y-0.5 font-body ${phone ? 'text-sm' : 'text-lg'}`}>
              {serious.map((r) => {
                const w = regionWord(body, r);
                return (
                  <li key={r}>
                    <button className="text-left w-full flex items-baseline gap-2" style={{ minHeight: phone ? 28 : 32 }} onClick={() => setOpen(open === r ? null : r)} data-testid={`summary-wound-${r}`}>
                      <span className="text-parchment">{REGION_NAME[r]}</span>
                      <span className={w.cls === 'bleed' ? 'text-blood' : w.cls === 'frac' ? 'text-gold' : 'text-stone-400'}>{w.ico} {w.word}</span>
                    </button>
                    {open === r && <span className="block text-stone-400 text-sm -mt-1 mb-1">{EFFECT[w.cls]}</span>}
                  </li>
                );
              })}
            </ul>
          </>
        ) : <p className={`font-body text-heal ${phone ? 'mt-2' : 'mt-4 text-lg'}`} data-testid="summary-cured">{g('Vesper cose y entablilla. Quedas enter{o|a}.')}</p>}
        {summary.recruitKit && summary.reason !== 'extracted' && <div className="mt-2"><RecruitNote phone={phone} /></div>}
      </div>
    </div>
  );
}
