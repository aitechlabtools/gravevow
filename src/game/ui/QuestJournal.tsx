// Diario de misiones (25/11): tres columnas en escritorio y tableta.
// Izquierda «Tus misiones» (tarjetas compactas, listas para cobrar primero) · centro el detalle de la elegida · derecha el «Tablón de encargos»
// con filtro por mercader (Todos por defecto). Estados: disponible (gris), en progreso (dorado), completada (verde).
import { vendorMet } from '../../core/intro';
import { useEffect, useState, type ReactNode } from 'react';
import { actions, useGame } from '../state/store';
import { VENDORS, VENDOR_ORDER, type VendorId } from '../../core/data/vendors';
import { MAX_ACTIVE_QUESTS } from '../../core/data/quests';
import { CRAFTS } from '../../config/crafts';
import { unseenOffers, questCraftXp, acceptBlock, activeQuests, boardQuests, isComplete, isDone, boardSize, isGenerated, isMain, isStory, mainChapter, questDef, questProgress, ulricMet } from '../../core/quests';
import { MAIN, MAIN_CHAPTERS, STORY } from '../../core/data/storyChains';
import { bus } from '../state/bus';
import { rerollCost } from '../../core/data/questTemplates';
import type { QuestProgress } from '../../core/types';
import { iconUrl } from '../../shared/art';
import { RANK_PERK, REP_RANKS, rankOf } from '../../config/reputation';
import { sfx } from '../audio';
import { Modal, MonsterSprite } from './common';
import { ClaimButton, ObjectiveArt, Px, useFitScale } from './QuestNotes';
import { storyIcon, repIcon, scrollIcon, xpIcon } from './uiIcons';


export function QuestJournal({ onHelp, initial, phone }: { onVisit?: (v: VendorId) => void; onHelp: () => void; initial?: VendorId | null; phone?: boolean }) {
  const profile = useGame((s) => s.profile)!;
  // Listas para cobrar primero, luego las fijadas
  const active = activeQuests(profile).sort((a, b) => Number(isComplete(b, profile)) - Number(isComplete(a, profile)) || Number(!!b.pinned) - Number(!!a.pinned));
  return <VendorJournal active={active} initial={initial ?? null} onHelp={onHelp} phone={phone} />;
}
// Detalle de una misión (se abre en ventana desde Misiones): objetivo, recompensa y acciones.
// ── Escritorio (05/12): dos columnas. Izquierda una sola lista a toda altura con pestañas (Activas · Tablón · Antiguas)
// y filtro de mercader; derecha el detalle compacto de la elegida (activa o del tablón) con sus acciones abajo.
function DeskDetail({ p }: { p: QuestProgress }) {
  const profile = useGame((s) => s.profile)!;
  const [confirm, setConfirm] = useState(false);
  const q = questDef(p.id), v = VENDORS[q.vendor];
  const prog = Math.min(questProgress(p, profile), q.count);
  const done = prog >= q.count;
  const hist = isStory(q.id) || isMain(q.id);
  const cx = questCraftXp(q);
  return (
    <div className="qd" data-testid="quest-detail">
      <div className="qd-head">
        {q.giver ? <span className="qx-bust big vj-ulric" aria-hidden><Crown big /></span> : <Bust id={q.vendor} big />}
        <div className="min-w-0"><div className="qd-v">{q.giver ? 'Lord Ulric' : v.name}</div>
          <div className="qd-k"><KindMark id={q.id} label={isMain(q.id) ? `Historia principal · Capítulo ${q.chapter} de ${MAIN_CHAPTERS}` : hist ? `Historia · Capítulo ${q.chapter} de ${STORY[q.vendor].length}` : 'Secundaria'} /></div></div>
      </div>
      <div className="qd-obj">
        <div className="qd-art"><ObjectiveArt q={q} big /></div>
        <div className="min-w-0 flex flex-col justify-center gap-1.5">
          <div className="qd-t">{q.name}</div>
          {q.line && <div className="qd-l">«{q.line}»</div>}
        </div>
      </div>
      <div className="qd-box">
        <div className="flex items-center justify-between"><span className="vj-cap">Objetivo</span><b className={done ? 'vj-ok' : ''}>{prog}/{q.count}</b></div>
        <div className="qx-check"><span className={`qx-tick ${done ? 'on' : ''}`} aria-hidden>{done ? '✓' : ''}</span><span>{q.description}{q.type === 'deliver' && <em className="qd-h"> Cuenta lo de la mochila y el alijo.</em>}</span></div>
        <span className="vj-bar"><i style={{ width: `${(prog / q.count) * 100}%` }} className={done ? 'ok' : ''} /></span>
      </div>
      <div className="vj-cap">Recompensas</div>
      <div className="qd-rw" data-testid={`quest-rewards-${q.id}`}>
        <div><b className="text-gold"><Px src={iconUrl('coin', 2)} />+{q.reward.gold}</b><span>Oro</span></div>
        <div><b className="text-arcane"><Px src={xpIcon(2)} />+{q.reward.xp}</b><span>Experiencia</span></div>
        {q.reward.rep > 0 && <div><b style={{ color: v.color }}><Px src={repIcon(v.color, 2)} />+{q.reward.rep}</b><span>Reputación</span></div>}
        {cx && <div><b>+{cx.xp}</b><span>{CRAFTS[cx.craft].name}</span></div>}
      </div>
      <div className="qd-foot">
        <button className="btn qx-danger font-display vj-btn" onClick={() => setConfirm(true)} data-testid={`abandon-${q.id}`}>Abandonar</button>
        <button className={`btn font-display vj-btn ${p.pinned ? 'btn-gold' : ''}`} onClick={() => actions.togglePinQuest(q.id)} aria-pressed={!!p.pinned} title="Se recuerda en Jugar y en la mazmorra" data-testid={`pin-${q.id}`}>★ {p.pinned ? 'Fijada' : 'Fijar'}</button>
        {done && <ClaimButton q={q} done className="vj-btn" />}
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
    </div>
  );
}

/** Busto del mercader: su sprite recortado por arriba. */
/** 20/12: icono por tipo de encargo (iconos de objetos que ya existen). */
const TYPE_ICON: Record<string, string> = {
  kill: 'iron_sword', kill_boss: 'executioner_axe', gather: 'sickle_rusty', skin: 'skinning_knife', mine: 'pick', craft: 'repair_kit',
  recover: 'relic_key', build: 'repair_kit', explore: 'key', challenge: 'iron_helm', deliver: 'pouch', open_chest: 'iron_key', extract: 'sack', extract_value: 'coins', extract_zone: 'key',
};
const TYPE_NAME: Record<string, string> = {
  kill: 'Cazar', kill_boss: 'Jefe', gather: 'Recoger', skin: 'Desollar', mine: 'Picar', craft: 'Fabricar', recover: 'Recuperar', build: 'Reconstruir', explore: 'Explorar',
  challenge: 'Reto', deliver: 'Entregar', open_chest: 'Cofres', extract: 'Volver con vida', extract_value: 'Botín', extract_zone: 'Explorar',
};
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
function repInfo(rep: number) {
  const r = rankOf(rep), cur = REP_RANKS[r], next = REP_RANKS[r + 1];
  return { r, name: cur.name, pct: next ? Math.round(((rep - cur.rep) / (next.rep - cur.rep)) * 100) : 100, next };
}
function VendorJournal({ active, initial, onHelp, phone }: { active: QuestProgress[]; initial: VendorId | null; onHelp: () => void; phone?: boolean }) {
  const profile = useGame((s) => s.profile)!;
  const [vid, setVid] = useState<VendorId | 'ulric'>(initial ?? VENDOR_ORDER.find((id) => readyOf(profile, id) > 0) ?? 'nira');
  const main = mainChapter(profile);
  const mainBy = main && main.open && !main.progress.accepted ? (main.def.giver ?? main.def.vendor) : null;
  const [open, setOpen] = useState<QuestProgress | null>(null);
  const [mine, setMine] = useState(false);
  const nEnc = active.length;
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
            <button key={id} type="button" className={`vj-v ${vid === id && !mine ? 'on' : ''}`} onClick={() => { setVid(id); setMine(false); sfx('click'); }} aria-pressed={vid === id} data-testid={`quests-vendor-${id}`}>
              <Bust id={id} big={!phone} />
              <span className="min-w-0 flex-1"><span className="vj-vn">{v.name}</span><span className={`vj-vr ${rep.r >= 4 ? 'legend' : ''}`}>{rep.name}</span></span>
              {mainBy === id && <span className="vj-crown" title="Siguiente capítulo de la historia principal"><Crown /></span>}
              {ready > 0 ? <span className="vj-n ready" title="Listas para cobrar">{ready}</span> : unseenOffers(profile, id).length > 0 && vid !== id && mainBy !== id ? <span className="vj-new" title="Encargos nuevos" data-testid={`quests-new-${id}`} /> : null}
            </button>
          );
        })}
        {ulricMet(profile) && (
          <button type="button" className={`vj-v ${vid === 'ulric' && !mine ? 'on' : ''}`} onClick={() => { setVid('ulric'); setMine(false); sfx('click'); }} aria-pressed={vid === 'ulric'} data-testid="quests-vendor-ulric">
            <span className="qx-bust vj-ulric" aria-hidden><Crown big /></span>
            <span className="min-w-0 flex-1"><span className="vj-vn">Lord Ulric</span><span className="vj-vr">El señor que no muere</span></span>
            {readyOf(profile, 'ulric') > 0 && <span className="vj-n ready">{readyOf(profile, 'ulric')}</span>}
          </button>
        )}
      </section>
      {(!phone || !mine) && <VendorPanel vid={vid} onOpen={setOpen} phone={phone} onHelp={onHelp} onMine={() => setMine(true)} nActive={nEnc} />}
      {(!phone || mine) && (
        <section className="panel vj-col vj-mine scroll-thin" data-testid="quests-active">
          {phone ? <><ViewSwitch mine n={nEnc} go={() => setMine(false)} onHelp={onHelp} /><div className="vj-segs" aria-hidden>{Array.from({ length: MAX_ACTIVE_QUESTS }, (_, i) => <i key={i} className={active[i] ? kindOf(active[i].id) : ''} />)}</div></> : <>
          <div className="vj-head"><span className="vj-cap">Mis misiones</span><b className="vj-cap ml-auto" data-testid="quests-count" title="Misiones aceptadas, historia incluida">{nEnc}/{MAX_ACTIVE_QUESTS}</b>
            <button className="vj-link" onClick={() => { onHelp(); sfx('click'); }} aria-label="Cómo funcionan las misiones" data-testid="quests-help">?</button></div>
          <div className="vj-segs" aria-hidden>{Array.from({ length: MAX_ACTIVE_QUESTS }, (_, i) => <i key={i} className={active[i] ? kindOf(active[i].id) : ''} />)}</div></>}
          {active.map((p) => phone ? <QuestCard key={p.id} p={p} block={null} mine onOpen={() => setOpen(p)} /> : <MineCard key={p.id} p={p} onOpen={() => { setOpen(p); sfx('click'); }} />)}
{Array.from({ length: Math.max(0, MAX_ACTIVE_QUESTS - nEnc) }, (_, k) => <span key={k} className="vj-slot2" data-testid={k ? undefined : 'quest-empty'}>Hueco libre</span>)}
        </section>
      )}
      {claimed && <ClaimCard {...claimed} onClose={() => setClaimed(null)} />}
      {open && (
        <Modal onClose={() => setOpen(null)} testId="quest-modal" wide>
          <DeskDetail p={profile.quests.find((x) => x.id === open.id) ?? open} />
        </Modal>
      )}
    </div>
  );
}
type Kind = 'main' | 'story' | 'side';
/** Familia de la misión: historia principal (corona), historia del mercader (libro) o secundaria (pergamino). */
const kindOf = (id: string): Kind => (isMain(id) ? 'main' : isStory(id) ? 'story' : 'side');
const KIND_NAME: Record<Kind, string> = { main: 'Historia principal', story: 'Historia', side: 'Secundaria' };
function KindMark({ id, label }: { id: string; label?: string }) {
  const k = kindOf(id);
  return <span className={`vj-kind ${k}`} title={KIND_NAME[k]} aria-label={KIND_NAME[k]}>{k === 'main' ? <Crown /> : <Px src={k === 'story' ? storyIcon(2) : scrollIcon(2)} />}{label}</span>;
}
function MineCard({ p, onOpen }: { p: QuestProgress; onOpen: () => void }) {
  const profile = useGame((s) => s.profile)!;
  const q = questDef(p.id), prog = Math.min(questProgress(p, profile), q.count), done = prog >= q.count;
  return (
    <button type="button" className={`vj-mc2 ${kindOf(q.id)} ${done ? 'done' : ''}`} onClick={onOpen} data-testid={`quest-${q.id}`} data-mode="active">
      <span className="vj-ctop"><FitTile type={q.type} />
      <span className="min-w-0 flex-1 flex flex-col gap-1">
        <span className="vj-mv"><KindMark id={q.id} />{q.giver ? 'Lord Ulric' : VENDORS[q.vendor].name}{p.pinned && <span className="text-gold"> ★</span>}</span>
        <span className="vj-mt">{q.name}</span>
        <span className="flex items-center gap-2"><span className="vj-bar"><i style={{ width: `${(prog / q.count) * 100}%` }} className={done ? 'ok' : ''} /></span><span className="vj-mn">{prog}/{q.count}</span></span>
        {done && <span className="vj-ok" data-testid={`quest-ready-${q.id}`}>✓ Lista para cobrar</span>}
      </span></span>
    </button>
  );
}
const readyOf = (profile: Parameters<typeof activeQuests>[0], id: VendorId | 'ulric') => activeQuests(profile, id).filter((q) => isComplete(q, profile)).length;

function VendorPanel({ vid, onOpen, phone, onHelp, onMine, nActive }: { vid: VendorId | 'ulric'; onOpen: (p: QuestProgress) => void; phone?: boolean; onHelp: () => void; onMine: () => void; nActive: number }) {
  const profile = useGame((s) => s.profile)!;
  const ul = vid === 'ulric';
  const v = ul ? null : VENDORS[vid], rep = repInfo(ul ? 0 : profile.reputation[vid] ?? 0);
  // Historia del mercader: 10 capítulos (solo se ve el título del actual)
  const story = ul ? [] : STORY[vid];
  const cur = story.findIndex((q) => !isDone(profile, q.id));
  const main = mainChapter(profile);
  const mainHere = main && !main.progress.accepted && (main.def.giver ?? main.def.vendor) === vid ? main : null;
  const act = activeQuests(profile, vid), board = ul ? [] : boardQuests(profile, vid);
  useEffect(() => { if (mainHere?.open) actions.tutorialEvent('quest:main'); }, [!!mainHere?.open]);
  useEffect(() => { if (!ul) actions.seeOffers(vid); }, [vid, board.map((b) => b.id).join()]);
  // La historia va aparte: en «Encargos», solo los del tablón
  const mainAct = act.find((p) => isMain(p.id)), storyP = [...act, ...board].find((p) => isStory(p.id) && !isMain(p.id));
  const enc = (l: QuestProgress[]) => l.filter((p) => !isStory(p.id) && !isMain(p.id));
  const slot = (id: string) => (isGenerated(id) ? Number(id.split(':')[4]) : 9); // cada misión en su sitio: aceptarla no la mueve
  const list = [...enc(act), ...enc(board)].sort((a, b) => slot(a.id) - slot(b.id));
  const block = acceptBlock(profile);
  return (
    <section className="panel vj-col vj-center scroll-thin" data-testid="quests-vendor-panel">
      {phone && <ViewSwitch mine={false} n={nActive} go={onMine} onHelp={onHelp} />}
      <div className="vj-who">
        {ul ? <span className="qx-bust big vj-ulric" aria-hidden><Crown big /></span> : <Bust id={vid} big />}
        <div className="min-w-0 flex-1">
          <div className="vj-name">{ul ? 'Lord Ulric de Umbravel' : v!.name}</div>
          <div className={`vj-role ${rep.r >= 4 ? 'legend' : ''}`} data-testid="quests-rep">{ul ? 'El señor que no muere' : rep.name}</div>
          {!ul && <div className="vj-bar rep" title={rep.next ? `${profile.reputation[vid] ?? 0}/${rep.next.rep} para «${rep.next.name}»: ${RANK_PERK[REP_RANKS.indexOf(rep.next)]}` : 'Rango máximo'}><i style={{ width: `${rep.pct}%` }} /></div>}
        </div>
      </div>
      {(mainHere || mainAct) && (
        <div className="vj-sec" data-testid="main-chapter">
          <div className="vj-sech"><span className="vj-cap"><Crown />Historia principal</span><span className="vj-chap">Capítulo {Math.min((mainHere ? mainHere.def : questDef(mainAct!.id)).chapter!, MAIN_CHAPTERS)} de {MAIN_CHAPTERS}</span></div>
          <QuestCard p={mainAct ?? mainHere!.progress} block={block} lock={mainHere && !mainHere.open ? mainHere.def.minLevel : undefined} onOpen={onOpen} />
        </div>
      )}
      {story.length > 0 && (
        <div className="vj-sec" data-testid="quests-story">
          <div className="vj-sech"><span className="vj-cap"><Px src={storyIcon(2)} />Historia de {v!.name.split(' ').at(-1)}</span><span className="vj-chap">Capítulo {cur < 0 ? story.length : cur + 1} de {story.length}</span></div>
          <div className="vj-steps2" aria-hidden>{story.map((q, i) => <i key={q.id} className={isDone(profile, q.id) ? 'done' : i === cur ? 'cur' : ''} title={i <= cur || cur < 0 ? q.name : undefined} data-testid={`story-${q.id}`} />)}</div>
          {cur >= 0 && <QuestCard p={storyP ?? { id: story[cur].id, progress: 0, claimed: false }} block={block} lock={!storyP ? story[cur].minLevel : undefined} onOpen={onOpen} />}
        </div>
      )}
      {!ul && <div className="vj-cap side"><Px src={scrollIcon(2)} />Secundarias</div>}
      {!ul && <div className={`vj-grid ${mainHere || mainAct ? 'tight' : ''}`}>
        {list.map((p) => <QuestCard key={p.id} p={p} block={block} onOpen={onOpen} />)}
        {list.length < 4 && boardSize(profile, vid) < 4 && <span className="vj-slot2" data-testid="quests-locked"><b>+1 misión</b>al llegar a «{REP_RANKS[1].name}»</span>}
      </div>}
    </section>
  );
}

/** Imagen de la misión: tan alta como el bloque de texto; el dibujo, al mayor múltiplo entero que quepa. */
function FitTile({ type }: { type: string }) {
  const [ref, k] = useFitScale(12, 12, 6, 6);
  return <div ref={ref} className="vj-tile fit" title={TYPE_NAME[type]}><Px src={iconUrl(TYPE_ICON[type] ?? 'sack', k)} /></div>;
}

function Reward({ q }: { q: ReturnType<typeof questDef> }) {
  const col = VENDORS[q.vendor].color, cx = questCraftXp(q);
  return <span className="vj-qr font-display"><span className="text-gold"><Px src={iconUrl('coin', 2)} />{q.reward.gold}</span><span className="text-arcane"><Px src={xpIcon(2)} />{q.reward.xp}</span>{q.reward.rep > 0 && <span style={{ color: col }}><Px src={repIcon(col, 2)} />{q.reward.rep}</span>}{cx && <span className="vj-cx">+{cx.xp} {CRAFTS[cx.craft].name}</span>}</span>;
}

/** Tarjeta de misión, igual para historia y secundarias: icono, título y objetivo; debajo, la recompensa; al pie, la acción o el progreso. */
function QuestCard({ p, block, mine, lock, onOpen }: { p: QuestProgress; block: string | null; /** Nivel que falta para poder aceptarla. */ lock?: number; /** En «Mis misiones» (móvil): dice de quién es y su familia. */ mine?: boolean; onOpen: (p: QuestProgress) => void }) {
  const profile = useGame((s) => s.profile)!;
  const q = questDef(p.id), accepted = !!p.accepted;
  const prog = accepted ? Math.min(questProgress(p, profile), q.count) : 0, done = accepted && prog >= q.count;
  return (
    <div className={`vj-card ${kindOf(q.id)} ${mine ? 'mine' : ''} ${lock ? 'lock' : ''} ${accepted ? 'on' : ''} ${done ? 'done' : ''}`} data-testid={`quest-${q.id}`} data-mode={accepted ? 'active' : 'board'}>
      <Open on={accepted} className="vj-cmain" onOpen={() => onOpen(p)} name={q.name}>
        <span className="vj-ctop"><FitTile type={q.type} /><span className="qd-art vj-cart"><ObjectiveArt q={q} big /></span>
          <span className="min-w-0 flex-1 flex flex-col gap-1">{mine && <span className="vj-mv"><KindMark id={q.id} />{q.giver ? 'Lord Ulric' : VENDORS[q.vendor].name}</span>}<span className="vj-qt">{q.name}{p.pinned && <span className="text-gold"> ★</span>}</span><span className="vj-qd">{q.description}</span>{q.line && !lock && !mine && <span className="vj-line-q">«{q.line}»</span>}</span></span>
        <Reward q={q} />
      </Open>
      <div className="vj-cact">
        {lock ? <span className="vj-lock">Disponible a nivel {lock}</span>
          : done ? <ClaimButton q={q} done className="flex-1" />
          : accepted ? <span className="vj-cprog"><span className="vj-bar"><i style={{ width: `${(prog / q.count) * 100}%` }} /></span><b>{prog}/{q.count}</b></span>
          : <>
            <button className="btn btn-gold font-display flex-1" disabled={!!block} title={block ?? undefined} onClick={() => { actions.acceptQuest(q.id); sfx('click'); }} data-testid={`accept-${q.id}`}>{block ? 'Lleno' : 'Aceptar'}</button>
            {isGenerated(q.id) && <button className="btn vj-rr" onClick={() => actions.rerollQuest(q.id)} title={`Cambiar por otra misión (${rerollCost(q.id)} de oro)`} aria-label="Cambiar misión" data-testid={`reroll-${q.id}`}>↻ <Px src={iconUrl('coin', 2)} />{rerollCost(q.id)}</button>}
          </>}
      </div>
    </div>
  );
}

/** Lo que se puede tocar de una misión: solo las aceptadas se abren (fijar, abandonar); las demás ya lo enseñan todo. */
function Open({ on, className, onOpen, name, children }: { on: boolean; className: string; onOpen: () => void; name: string; children: ReactNode }) {
  return on ? <button type="button" className={className} onClick={() => { onOpen(); sfx('click'); }} aria-label={`Ver ${name}`}>{children}</button> : <div className={`${className} still`}>{children}</div>;
}

/** Móvil: cambia entre los mercaderes y lo que llevas. Mismo sitio y tamaño en las dos vistas; el número verde son las listas para cobrar. */
function ViewSwitch({ mine, n, go, onHelp }: { mine: boolean; n: number; go: () => void; onHelp: () => void }) {
  const profile = useGame((s) => s.profile)!;
  const ready = activeQuests(profile).filter((q) => isComplete(q, profile)).length;
  const tab = (on: boolean, id: string, label: ReactNode) => <button type="button" role="tab" aria-selected={on} className={on ? 'on' : ''} onClick={() => { if (!on) { go(); sfx('click'); } }} data-testid={id}>{label}</button>;
  return <div className="vj-switch" role="tablist">
    {tab(!mine, 'quests-vendors-tab', 'Mercaderes')}
    {tab(mine, 'quests-mine', <>Mis misiones <b data-testid="quests-count">{n}/{MAX_ACTIVE_QUESTS}</b>{ready > 0 && <i title="Listas para cobrar">{ready}</i>}</>)}
    <button type="button" className="vj-q-help" onClick={() => { onHelp(); sfx('click'); }} aria-label="Cómo funcionan las misiones" data-testid="quests-help">?</button>
  </div>;
}
