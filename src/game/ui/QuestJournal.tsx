// Diario de misiones (25/11): tres columnas en escritorio y tableta.
// Izquierda «Tus misiones» (tarjetas compactas, listas para cobrar primero) · centro el detalle de la elegida · derecha el «Tablón de encargos»
// con filtro por mercader (Todos por defecto). Estados: disponible (gris), en progreso (dorado), completada (verde).
import { vendorMet } from '../../core/intro';
import { useEffect, useState } from 'react';
import { actions, useGame } from '../state/store';
import { VENDORS, VENDOR_ORDER, type VendorId } from '../../core/data/vendors';
import { MAX_ACTIVE_QUESTS } from '../../core/data/quests';
import { CRAFTS } from '../../config/crafts';
import { unseenOffers, questCraftXp, acceptBlock, activeQuests, boardQuests, isComplete, isDone, isGenerated, isMain, isStory, mainChapter, questDef, questProgress, ulricMet } from '../../core/quests';
import { MAIN, MAIN_CHAPTERS, STORY } from '../../core/data/storyChains';
import { bus } from '../state/bus';
import { rerollCost } from '../../core/data/questTemplates';
import type { QuestProgress } from '../../core/types';
import { iconUrl } from '../../shared/art';
import { RANK_PERK, REP_RANKS, rankOf } from '../../config/reputation';
import { sfx } from '../audio';
import { Modal, MonsterSprite } from './common';
import { ClaimButton, ObjectiveArt, Px, objective } from './QuestNotes';
import { loopIcon, repIcon, xpIcon } from './uiIcons';


/** Qué hay que hacer, en una línea. */
function goalText(id: string): string {
  const q = questDef(id);
  const verb = q.type === 'deliver' ? 'Entregar' : q.type === 'kill' || q.type === 'kill_boss' ? 'Eliminar' : q.type === 'mine' ? 'Picar' : q.type === 'open_chest' ? 'Abrir' : 'Completar';
  return `${verb}: ${objective(q).label.toLowerCase()}`;
}

export function QuestJournal({ onHelp, initial, phone }: { onVisit?: (v: VendorId) => void; onHelp: () => void; initial?: VendorId | null; phone?: boolean }) {
  const profile = useGame((s) => s.profile)!;
  // Listas para cobrar primero, luego las fijadas
  const active = activeQuests(profile).sort((a, b) => Number(isComplete(b, profile)) - Number(isComplete(a, profile)) || Number(!!b.pinned) - Number(!!a.pinned));
  return <VendorJournal active={active} initial={initial ?? null} onHelp={onHelp} phone={phone} />;
}
// Detalle de una misión (se abre en ventana desde Misiones): objetivo, recompensa y acciones.
// ── Escritorio (05/12): dos columnas. Izquierda una sola lista a toda altura con pestañas (Activas · Tablón · Antiguas)
// y filtro de mercader; derecha el detalle compacto de la elegida (activa o del tablón) con sus acciones abajo.
function DeskDetail({ p, board, block }: { p: QuestProgress; board: boolean; block: string | null }) {
  const profile = useGame((s) => s.profile)!;
  const [confirm, setConfirm] = useState(false);
  const q = questDef(p.id), v = VENDORS[q.vendor];
  const prog = board ? 0 : Math.min(questProgress(p, profile), q.count);
  const done = !board && prog >= q.count;
  const goal = q.type === 'deliver' && !board ? `${goalText(q.id)} (mochila y alijo)` : goalText(q.id);
  return (
    <div className="qx-detail" data-testid="quest-detail">
      <div className="qx-phead">
        <div className="qx-phead-art"><ObjectiveArt q={q} big seal={done ? (q.type === 'deliver' ? 'Lista' : 'Cumplida') : undefined} /></div>
        <div className="min-w-0 flex flex-col justify-center gap-1">
          <span className="qj-vname" style={{ color: v.color }}>{v.name}</span>
          <span className="qj-title !text-[18px] leading-tight">{q.name}</span>
          <span className="qx-desc !text-left">{q.description}</span>
        </div>
      </div>
      <div className="qx-top">
        <Bust id={q.vendor} big />
        <span className="min-w-0 flex-1"><span className="block font-display text-[18px]" style={{ color: v.color }}>{v.name}{q.repeatable && <span className="ml-1 align-middle"><Px src={loopIcon(2)} title="Repetible" /></span>}</span></span>
      </div>
      <div className="qx-art qx-dtop"><ObjectiveArt q={q} big seal={done ? (q.type === 'deliver' ? 'Lista' : 'Cumplida') : undefined} /></div>
      <div className="text-center qx-dtop">
        <div className="qj-title">{q.name}</div>
        <p className="qx-desc">{q.description}</p>
      </div>
      <div className="qx-box">
        <div className="flex items-center justify-between"><span className="qj-cap !mb-0">Objetivo</span><b className={`font-display text-[16px] font-normal ${done ? 'text-[#5fd19a]' : 'text-parchment'}`}>{prog}/{q.count}</b></div>
        <div className="qx-check"><span className={`qx-tick ${done ? 'on' : ''}`} aria-hidden>{done ? '✓' : ''}</span><span>{goal}</span></div>
        <div className="qj-bar big"><span style={{ width: `${(prog / q.count) * 100}%`, background: done ? '#5fd19a' : undefined }} /></div>
      </div>
      <div className="qx-rwsec"><div className="qj-cap">Recompensas</div>
        <div className="qx-rwbig" data-testid={`quest-rewards-${q.id}`}>
          <div><span className="qx-rwi"><Px src={iconUrl('coin', 4)} /></span><b className="text-gold">+{q.reward.gold}</b><span>Oro</span></div>
          <div><span className="qx-rwi"><Px src={xpIcon(4)} /></span><b className="text-arcane">+{q.reward.xp}</b><span>Experiencia</span></div>
          <div><span className="qx-rwi"><Px src={repIcon(v.color, 4)} /></span><b style={{ color: v.color }}>+{q.reward.rep}</b><span>Reputación</span></div>
        </div></div>
      <div className="qj-actions">
        {board
          ? <button className={`btn ${block ? '' : 'btn-gold'} font-display uppercase tracking-[0.08em] w-full`} style={{ minHeight: 48 }} disabled={!!block} title={block ?? undefined}
              onClick={() => { actions.acceptQuest(q.id); sfx('click'); }} data-testid={`accept-${q.id}`}>{block ? 'Tablón lleno' : 'Aceptar encargo'}</button>
          : <>
            <div className="flex gap-2">
                {done && <ClaimButton q={q} done className="flex-1" />}
                <button className={`btn font-display px-4 ${p.pinned ? 'btn-gold' : ''}`} style={{ minHeight: 48 }} onClick={() => actions.togglePinQuest(q.id)} aria-pressed={!!p.pinned} title="Se recuerda en Jugar y en la mazmorra" data-testid={`pin-${q.id}`}>{p.pinned ? '★ Fijada' : '☆ Fijar'}</button>
                <button className="btn qx-danger flex-1 font-display uppercase tracking-[0.08em]" style={{ minHeight: 48 }} onClick={() => setConfirm(true)} data-testid={`abandon-${q.id}`}>Abandonar misión</button>
              </div>
            {confirm && (
              <Modal onClose={() => setConfirm(false)} testId="abandon-modal">
                <div className="panel-title mb-2">¿Abandonar misión?</div>
                <p className="font-body text-lg text-stone-200 leading-snug">Perderás el progreso.</p>
                <div className="flex gap-2 mt-3">
                  <button className="btn btn-danger font-display flex-1" style={{ minHeight: 48 }} onClick={() => { actions.abandonQuest(q.id); setConfirm(false); }} data-testid={`abandon-yes-${q.id}`}>Abandonar</button>
                  <button className="btn font-display flex-1" style={{ minHeight: 48 }} onClick={() => setConfirm(false)}>Cancelar</button>
                </div>
              </Modal>
            )}
          </>}
      </div>
    </div>
  );
}

/** Busto del mercader: su sprite recortado por arriba. */
/** 20/12: icono por tipo de encargo (iconos de objetos que ya existen). */
const TYPE_ICON: Record<string, string> = {
  kill: 'iron_sword', kill_boss: 'executioner_axe', gather: 'sickle_rusty', skin: 'skinning_knife', mine: 'pick', craft: 'repair_kit',
  recover: 'relic_key', explore: 'key', challenge: 'iron_helm', deliver: 'pouch', open_chest: 'iron_key', extract: 'sack', extract_value: 'coins', extract_zone: 'key',
};
const TYPE_NAME: Record<string, string> = {
  kill: 'Cazar', kill_boss: 'Jefe', gather: 'Recoger', skin: 'Desollar', mine: 'Picar', craft: 'Fabricar', recover: 'Recuperar', explore: 'Explorar',
  challenge: 'Reto', deliver: 'Entregar', open_chest: 'Cofres', extract: 'Volver con vida', extract_value: 'Botín', extract_zone: 'Explorar',
};
export function TypeIcon({ type }: { type: string }) {
  return <span className="vj-ti" title={TYPE_NAME[type]} aria-label={TYPE_NAME[type]}><Px src={iconUrl(TYPE_ICON[type] ?? 'sack', 2)} /></span>;
}
const THANKS: Record<VendorId, string> = {
  nira: 'Trato hecho. Vuelve cuando quieras.', brand: 'Buen trabajo. El yunque te lo agradece.', valerius: 'Cumpliste. Así se sirve al Bastión.',
  grizk: 'Un placer hacer negocios contigo.', vesper: 'Que la luz te acompañe abajo.', garth: 'Hoy se come bien gracias a ti.',
  orik: 'Funciona. No preguntes cómo.', eldrin: 'Fascinante. Apuntado.',
};

/** 20/12: tarjeta al cobrar: el mercader, lo que ganas y su frase. */
function ClaimCard({ id, craft, xp, onClose }: { id: string; craft?: string; xp?: number; onClose: () => void }) {
  const q = questDef(id), v = VENDORS[q.vendor], ul = q.giver === 'ulric';
  // Historia principal: quién da el siguiente capítulo
  const next = MAIN.some((m) => m.id === id) ? MAIN.find((m) => m.chapter === q.chapter! + 1) : undefined;
  const line = next ? `Ve a ver a ${next.giver ? 'Lord Ulric' : VENDORS[next.vendor].name}.` : q.id === 'm_13' ? 'Cumplí. Ahora puedo descansar.' : undefined;
  return (
    <Modal onClose={onClose} testId="claim-card">
      <div className="vj-claim">
        {ul ? <span className="qx-bust big vj-ulric" aria-hidden><Crown big /></span> : <Bust id={q.vendor} big />}
        <div className="vj-cap">{ul ? 'Lord Ulric' : v.name}</div>
        <div className="vj-claim-t">{q.name}</div>
        <div className="vj-qr vj-claim-r font-display">
          <span className="text-gold"><Px src={iconUrl('coin', 3)} />+{q.reward.gold}</span>
          <span className="text-arcane"><Px src={xpIcon(3)} />+{q.reward.xp}</span>
          {q.reward.rep > 0 && <span style={{ color: v.color }}><Px src={repIcon(v.color, 3)} />+{q.reward.rep}</span>}
          {craft && xp ? <span className="text-stone-300">+{xp} {CRAFTS[craft as keyof typeof CRAFTS].name}</span> : null}
        </div>
        <p className="vj-line-q">{next ? line : `«${line ?? (ul ? 'Un paso más. Sigue.' : THANKS[q.vendor])}»`}</p>
        <button className="btn btn-gold font-display vj-btn" onClick={onClose} data-testid="claim-card-ok">Seguir</button>
      </div>
    </Modal>
  );
}

/** Corona de la historia principal (pixel, minimalista). */
export function Crown({ big, className = '' }: { big?: boolean; className?: string }) {
  const k = big ? 3 : 2;
  return <svg className={`inline-block align-middle ${className}`} width={7 * k} height={5 * k} viewBox="0 0 7 5" shapeRendering="crispEdges" aria-hidden><path fill="#e8b33a" d="M0 0h1v1h1v1h1V0h1v2h1V1h1V0h1v5H0z" /></svg>;
}

function Bust({ id, big, legend }: { id: VendorId; big?: boolean; legend?: boolean }) {
  return <span className={`qx-bust ${big ? 'big' : ''} ${legend ? 'legend' : ''}`} title={legend ? 'Leyenda' : undefined} style={{ borderColor: VENDORS[id].color }} aria-hidden><MonsterSprite sprite={VENDORS[id].sprite} scale={big ? 4 : 3} /></span>;
}

/** Selector de mercader con su busto (un <select> nativo no admite imágenes). */
// ── Misiones por mercader (20/12, fase 1 de docs/diseno-misiones.md) ──
// Izquierda los 8 mercaderes · centro el elegido (reputación, historia y sus encargos) · derecha «Tus misiones». En móvil, «Tus misiones» es una pestaña.
type VFilter = 'all' | 'board' | 'active';
function repInfo(rep: number) {
  const r = rankOf(rep), cur = REP_RANKS[r], next = REP_RANKS[r + 1];
  return { r, name: cur.name, pct: next ? Math.round(((rep - cur.rep) / (next.rep - cur.rep)) * 100) : 100, next };
}
function VendorJournal({ active, initial, onHelp, phone }: { active: QuestProgress[]; initial: VendorId | null; onHelp: () => void; phone?: boolean }) {
  const profile = useGame((s) => s.profile)!;
  const [vid, setVid] = useState<VendorId | 'ulric'>(initial ?? VENDOR_ORDER.find((id) => readyOf(profile, id) > 0) ?? 'nira');
  const main = mainChapter(profile);
  const mainBy = main && main.open && !main.progress.accepted ? (main.def.giver ?? main.def.vendor) : null;
  const [filter, setFilter] = useState<VFilter>('all');
  const [open, setOpen] = useState<QuestProgress | null>(null);
  const [mine, setMine] = useState(false);
  const nEnc = active.filter((p) => !isStory(p.id)).length;
  const [claimed, setClaimed] = useState<{ id: string; craft?: string; xp?: number } | null>(null);
  useEffect(() => { const off = bus.on('quest-claimed', (c) => setClaimed(c)); return () => { off(); }; }, []);
  const openNow = open && profile.quests.find((x) => x.id === open.id);
  useEffect(() => { if (open?.accepted && !openNow?.accepted) setOpen(null); }, [open, openNow]); // al abandonarla se cierra el detalle
  return (
    <div className={`vj ${phone ? 'vj-phone' : ''}`} data-testid="quest-journal">
      <section className="panel vj-col vj-vendors scroll-thin" data-testid="quests-vendors">
        <div className="vj-cap">Mercaderes</div>
        {/* 21/12 (progresión): solo los mercaderes que ya conoces */}
        {VENDOR_ORDER.filter((id) => vendorMet(profile, id)).map((id) => {
          const v = VENDORS[id], rep = repInfo(profile.reputation[id] ?? 0), ready = readyOf(profile, id);
          return (
            <button key={id} type="button" className={`vj-v ${vid === id ? 'on' : ''}`} onClick={() => { setVid(id); setMine(false); sfx('click'); }} aria-pressed={vid === id} data-testid={`quests-vendor-${id}`}>
              <Bust id={id} />
              <span className="min-w-0 flex-1"><span className="vj-vn">{v.name}{mainBy === id && <Crown className="ml-1.5" />}</span><span className={`vj-vr ${rep.r >= 4 ? 'legend' : ''}`}>{rep.name}</span></span>
              {ready > 0 ? <span className="vj-n ready" title="Listas para cobrar">{ready}</span> : unseenOffers(profile, id).length > 0 && vid !== id ? <span className="vj-new" title="Encargos nuevos" data-testid={`quests-new-${id}`} /> : null}
            </button>
          );
        })}
        {ulricMet(profile) && (
          <button type="button" className={`vj-v ${vid === 'ulric' ? 'on' : ''}`} onClick={() => { setVid('ulric'); setMine(false); sfx('click'); }} aria-pressed={vid === 'ulric'} data-testid="quests-vendor-ulric">
            <span className="qx-bust vj-ulric" aria-hidden><Crown big /></span>
            <span className="min-w-0 flex-1"><span className="vj-vn">Lord Ulric{mainBy === 'ulric' && <Crown className="ml-1.5" />}</span><span className="vj-vr">El señor que no muere</span></span>
            {readyOf(profile, 'ulric') > 0 && <span className="vj-n ready">{readyOf(profile, 'ulric')}</span>}
          </button>
        )}
      </section>
      {(!phone || !mine) && <VendorPanel vid={vid} filter={filter} setFilter={setFilter} onOpen={setOpen} phone={phone} onMine={() => setMine(true)} nActive={nEnc} />}
      {(!phone || mine) && (
        <section className="panel vj-col vj-mine scroll-thin" data-testid="quests-active">
          <div className="vj-head"><span className="vj-cap">Mis misiones</span><b className="vj-cap ml-auto" data-testid="quests-count" title="Encargos (la historia no ocupa hueco)">{nEnc}/{MAX_ACTIVE_QUESTS}</b>
            {phone && <button className="vj-link" onClick={() => setMine(false)}>‹ Volver</button>}
            <button className="vj-link" onClick={() => { onHelp(); sfx('click'); }} aria-label="Cómo funcionan las misiones" data-testid="quests-help">?</button></div>
          {active.map((p) => <MineCard key={p.id} p={p} onOpen={() => { setOpen(p); sfx('click'); }} />)}
          {Array.from({ length: Math.max(0, MAX_ACTIVE_QUESTS - nEnc) }, (_, i) => <span key={i} className="vj-slot" data-testid={i ? undefined : 'quest-empty'} />)}
        </section>
      )}
      {claimed && <ClaimCard {...claimed} onClose={() => setClaimed(null)} />}
      {open && (
        <Modal onClose={() => setOpen(null)} testId="quest-modal" wide>
          <DeskDetail p={profile.quests.find((x) => x.id === open.id) ?? open} board={!open.accepted} block={acceptBlock(profile)} />
        </Modal>
      )}
    </div>
  );
}
function MineCard({ p, onOpen }: { p: QuestProgress; onOpen: () => void }) {
  const profile = useGame((s) => s.profile)!;
  const q = questDef(p.id), prog = Math.min(questProgress(p, profile), q.count), done = prog >= q.count;
  return (
    <button type="button" className="vj-mc" onClick={onOpen} data-testid={`quest-${q.id}`} data-mode="active">
      <span className="vj-mv">{isMain(q.id) && <Crown className="mr-1" />}{q.giver ? 'Lord Ulric' : VENDORS[q.vendor].name}{p.pinned && <span className="text-gold"> ★</span>}</span>
      <span className="vj-mt"><TypeIcon type={q.type} />{q.name}</span>
      <span className="vj-bar"><i style={{ width: `${(prog / q.count) * 100}%` }} className={done ? 'ok' : ''} /></span>
      <span className="vj-mf">{done ? <span className="vj-ok" data-testid={`quest-ready-${q.id}`}>✓ Completada</span> : <span />}<span>{prog}/{q.count}</span></span>
    </button>
  );
}
const readyOf = (profile: Parameters<typeof activeQuests>[0], id: VendorId | 'ulric') => activeQuests(profile, id).filter((q) => isComplete(q, profile)).length;

function VendorPanel({ vid, filter, setFilter, onOpen, phone, onMine, nActive }: { vid: VendorId | 'ulric'; filter: VFilter; setFilter: (f: VFilter) => void; onOpen: (p: QuestProgress) => void; phone?: boolean; onMine: () => void; nActive: number }) {
  const profile = useGame((s) => s.profile)!;
  const ul = vid === 'ulric';
  const v = ul ? null : VENDORS[vid], rep = repInfo(ul ? 0 : profile.reputation[vid] ?? 0), lv = profile.character.level;
  // Historia del mercader: 10 capítulos (solo se ve el título del actual)
  const story = ul ? [] : STORY[vid];
  const cur = story.findIndex((q) => !isDone(profile, q.id));
  const main = mainChapter(profile);
  const mainHere = main && !main.progress.accepted && (main.def.giver ?? main.def.vendor) === vid ? main : null;
  const act = activeQuests(profile, vid), board = ul ? [] : boardQuests(profile, vid);
  useEffect(() => { if (mainHere?.open) actions.tutorialEvent('quest:main'); }, [!!mainHere?.open]);
  useEffect(() => { if (!ul) actions.seeOffers(vid); }, [vid, board.map((b) => b.id).join()]);
  const list = filter === 'active' ? act : filter === 'board' ? board : [...act, ...board];
  const block = acceptBlock(profile);
  return (
    <section className="panel vj-col vj-center scroll-thin" data-testid="quests-vendor-panel">
      <div className="vj-who">
        {ul ? <span className="qx-bust big vj-ulric" aria-hidden><Crown big /></span> : <Bust id={vid} big />}
        <div className="min-w-0 flex-1">
          <div className="vj-name">{ul ? 'Lord Ulric de Umbravel' : v!.name}</div>
          <div className={`vj-role ${rep.r >= 4 ? 'legend' : ''}`} data-testid="quests-rep">{ul ? 'El señor que no muere' : rep.name}</div>
          {!ul && <div className="vj-bar rep" title={rep.next ? `${profile.reputation[vid] ?? 0}/${rep.next.rep} para «${rep.next.name}»: ${RANK_PERK[REP_RANKS.indexOf(rep.next)]}` : 'Rango máximo'}><i style={{ width: `${rep.pct}%` }} /></div>}
        </div>
        {phone && <button className="vj-link" onClick={onMine} data-testid="quests-mine">Mis misiones {nActive}/{MAX_ACTIVE_QUESTS}</button>}
      </div>
      {mainHere && (
        <div className="vj-main" data-testid="main-chapter">
          <Crown big />
          <div className="min-w-0 flex-1">
            <div className="vj-cap">Historia principal · capítulo {Math.min(mainHere.def.chapter!, MAIN_CHAPTERS)} de {MAIN_CHAPTERS}{mainHere.def.giver ? ' · Ulric' : ''}</div>
            <div className="vj-qt">{mainHere.def.name}</div>
            <div className="vj-qd">{mainHere.def.description}</div>
            {mainHere.def.line && <div className="vj-line-q">«{mainHere.def.line}»</div>}
          </div>
          {mainHere.open
            ? <button className="btn btn-gold font-display vj-btn" onClick={() => { actions.acceptQuest(mainHere.def.id); sfx('click'); }} data-testid={`accept-${mainHere.def.id}`}>Aceptar</button>
            : <span className="vj-lock">Nivel {mainHere.def.minLevel}</span>}
        </div>
      )}
      {story.length > 0 && (
        <div data-testid="quests-story">
          <div className="vj-cap">Historia · capítulo {cur < 0 ? story.length : cur + 1} de {story.length}</div>
          <div className="vj-steps">
            {story.map((q, i) => {
              const st = isDone(profile, q.id) ? 'done' : i === cur ? 'cur' : 'lock';
              return (<span key={q.id} className="contents">
                {i > 0 && <span className={`vj-line ${st !== 'lock' ? 'on' : ''}`} />}
                <span className={`vj-dotc ${st}`} title={`${q.name}${st === 'lock' && (q.minLevel ?? 1) > lv ? ` · nivel ${q.minLevel}` : ''}`} data-testid={`story-${q.id}`}>{st === 'done' ? '✓' : i + 1}{st === 'cur' && <em className="vj-stt cur">{q.name}{(q.minLevel ?? 1) > lv ? <small>Nivel {q.minLevel}</small> : null}</em>}</span>
              </span>);
            })}
          </div>
        </div>
      )}
      <div className="vj-sep" />
      <div className="vj-head">
        <span className="vj-h2">Encargos</span>
        <span className="ml-auto flex" role="tablist">
          {([['all', 'Todos'], ['board', 'Nuevos'], ['active', 'Activos']] as const).map(([k, t], i) => (
            <span key={k} className="flex items-center">{i > 0 && <span className="vj-sepdot">·</span>}
              <button role="tab" aria-selected={filter === k} className={`vj-link ${filter === k ? 'on' : ''}`} onClick={() => { setFilter(k); sfx('click'); }} data-testid={`quests-filter-${k}`}>{t}</button></span>
          ))}
        </span>
      </div>
      {list.map((p) => <VendorQuestRow key={p.id} p={p} block={block} onOpen={() => onOpen(p)} />)}
      {!list.length && <p className="vj-empty" data-testid={`quests-none-${vid}`}>Sin encargos.</p>}
    </section>
  );
}

function VendorQuestRow({ p, block, onOpen }: { p: QuestProgress; block: string | null; onOpen: () => void }) {
  const profile = useGame((s) => s.profile)!;
  const q = questDef(p.id);
  const accepted = !!p.accepted;
  const prog = accepted ? Math.min(questProgress(p, profile), q.count) : 0, done = accepted && prog >= q.count;
  return (
    <div className="vj-q" data-testid={`quest-${q.id}`} data-mode={accepted ? 'active' : 'board'}>
      <button type="button" className="vj-qmain" onClick={onOpen} aria-label={`Ver ${q.name}`}>
        <span className="vj-qt"><TypeIcon type={q.type} />{q.name}{p.pinned && <span className="text-gold"> ★</span>}</span>
        <span className="vj-qd">{q.description}</span>
        <span className="vj-qr font-display"><span className="text-gold"><Px src={iconUrl('coin', 2)} />{q.reward.gold}</span><span className="text-arcane"><Px src={xpIcon(2)} />{q.reward.xp}</span>{q.reward.rep > 0 && <span style={{ color: VENDORS[q.vendor].color }}><Px src={repIcon(VENDORS[q.vendor].color, 2)} />{q.reward.rep}</span>}{(() => { const cx = questCraftXp(q); return cx ? <span className="text-stone-300" title={`Experiencia de ${CRAFTS[cx.craft].name}`}>+{cx.xp} {CRAFTS[cx.craft].name}</span> : null; })()}</span>
        {accepted && <span className="vj-qp"><span className="vj-bar"><i style={{ width: `${(prog / q.count) * 100}%` }} className={done ? 'ok' : ''} /></span><span>{prog}/{q.count}</span></span>}
      </button>
      {done ? <ClaimButton q={q} done className="vj-btn" />
        : !accepted && isGenerated(q.id) && <button className="vj-link vj-reroll" onClick={() => actions.rerollQuest(q.id)} title={`Cambiar por otro encargo (${rerollCost(q.id)} de oro)`} aria-label="Cambiar encargo" data-testid={`reroll-${q.id}`}>↻ <Px src={iconUrl('coin', 2)} />{rerollCost(q.id)}</button>}
      {!done && !accepted && <button className="btn btn-gold font-display vj-btn" disabled={!!block && !isStory(q.id)} title={isStory(q.id) ? undefined : block ?? undefined} onClick={() => { actions.acceptQuest(q.id); sfx('click'); }} data-testid={`accept-${q.id}`}>{block && !isStory(q.id) ? 'Lleno' : 'Aceptar'}</button>}
    </div>
  );
}
