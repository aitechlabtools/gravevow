import { SKINNABLE } from '../../core/skinning';
// Bestiario (galería de trofeos, 18/11): casillas grandes con la criatura sobre el fondo del panel y su sombra.
// El conocimiento se ve en el color del borde: piedra (desconocida), bronce (vista), plata (derrotada) y oro (estudiada).
// Los jefes ocupan dos casillas, con corona: «Derrotado» o «Por derrotar» (silueta) en la esquina. Las victorias, con una
// calavera en la otra esquina. Al tocar una criatura se abre su ficha; lo que aún no conoces sale con candado.
// Estilos: bloque «Bestiario» de game.css (.bgrid, .btile, .bcard…).
import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../state/store';
import { ENEMIES, getEnemy } from '../../core/data/enemies';
import { enemyAttackShort } from '../../core/armor';
import { getSkill } from '../../core/data/skills';
import { getItem, RARITY_INFO } from '../../core/data/items';
import { STATUSES } from '../../core/statuses';
import { ZONES, type ZoneId } from '../../core/data/zones';
import { SUBZONE_ORDER, getSubzone } from '../../core/data/subzones';
import { bestiaryByZone, bestiaryProgress, knowledge, type Knowledge } from '../../core/bestiary';
import { BESTIARY_LORE } from '../../core/data/bestiaryLore';
import { BESTIARY_BASIC_KILLS, BESTIARY_FULL_KILLS } from '../../config/bestiary';
import { cachedUrl, drawFloorTs, iconUrl, monsterUrl, TILESETS } from '../../shared/art';
import { useLayout } from '../../config/ui';
import { sfx } from '../audio';
import { Px, useFitScale } from './QuestNotes';
import { bookIcon, crownIcon, floorShadow, skullIcon } from './uiIcons';
import { LockGlyph } from './inventory';

/** Color plano del borde según lo que sabes (colores del juego): piedra, bronce = oro apagado, plata y oro. */
const TIER_COLOR = ['#2a2830', '#9a6b1a', '#c8ccd8', '#e8b33a'] as const;
const TIER_NAME = ['Desconocida', 'Vista', 'Derrotada', 'Estudiada'] as const;
/** Baldosa de cada zona para su pestaña. */
const ZONE_TILE: Record<ZoneId, string> = { mazmorra: 'castillo', cripta: 'catacumbas', infierno: 'puertas' };

/** Parte dibujada de un sprite a escala 1: x e y del recorte, ancho y alto. */
type Box = { x: number; y: number; w: number; h: number };
const boxes = new Map<string, Box>();
/** Mide el sprite sin el margen transparente de los lados y de arriba (unos lienzos son de 20×26 y otros de 40×40): así todas
 *  las criaturas salen a la misma escala. El hueco de abajo se respeta: es lo que separa del suelo a las que vuelan. */
function measureSprite(sprite: string, done: (b: Box) => void) {
  const known = boxes.get(sprite);
  if (known) { done(known); return; }
  // Las dos poses a la vez: el recorte no puede cortar el ataque ni saltar al cambiar de pose
  const imgs = (['idle', 'attack'] as const).map((pose) => { const i = new Image(); i.src = monsterUrl(sprite, 1, pose); return i; });
  Promise.all(imgs.map((i) => i.decode())).then(() => {
    let l = Infinity, t = Infinity, r = 0;
    const H = Math.max(...imgs.map((i) => i.naturalHeight));
    for (const i of imgs) {
      const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight;
      const g = c.getContext('2d')!; g.drawImage(i, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 0) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); }
    }
    const b = r > 0 ? { x: l, y: t, w: r - l, h: H - t } : { x: 0, y: 0, w: imgs[0].naturalWidth, h: H };
    boxes.set(sprite, b); done(b);
  }).catch(() => undefined);
}
function useSpriteBox(sprite: string): Box {
  const [b, setB] = useState<Box>(() => boxes.get(sprite) ?? { x: 0, y: 0, w: 20, h: 26 });
  useEffect(() => { let on = true; measureSprite(sprite, (x) => { if (on) setB(x); }); return () => { on = false; }; }, [sprite]);
  return b;
}

/** La criatura recortada a su dibujo, a escala entera. */
function BeastArt({ sprite, box, s, pose = 'idle', alt = '', style }: { sprite: string; box: Box; s: number; pose?: 'idle' | 'attack'; alt?: string; style?: CSSProperties }) {
  return (
    <span className="btile-art" style={{ width: box.w * s, height: box.h * s }}>
      <img src={monsterUrl(sprite, s, pose)} className="pixelated" alt={alt} draggable={false} style={{ marginLeft: -box.x * s, marginTop: -box.y * s, ...style }} />
    </span>
  );
}

export function BestiaryTab() {
  const rec = useGame((s) => s.profile!.bestiary);
  const kills = useGame((s) => s.profile!.stats.kills);
  const beaten = useGame((s) => s.profile!.bossesDefeated);
  const phone = useLayout() === 'phone';
  const bosses = Object.values(ENEMIES).filter((e) => e.boss).map((e) => e.id);
  const bossDown = (id: string) => beaten.includes(id) || (rec[id]?.kills ?? 0) > 0;
  const [zone, setZone] = useState<ZoneId>('mazmorra');
  const [open, setOpen] = useState<string | null>(null);
  const groups = bestiaryByZone();
  const ids = groups.find((g) => g.zone === zone)!.ids;
  const prog = bestiaryProgress(rec);
  return (
    <div className="h-full flex flex-col min-h-0 bscreen" style={{ padding: '0 max(var(--pad), env(safe-area-inset-right)) var(--pad) max(var(--pad), env(safe-area-inset-left))', gap: 'var(--gap)' }} data-testid="bestiary">
      <div className="flex items-center gap-x-5 gap-y-2 flex-wrap shrink-0">
        {!phone && <h2 className="font-display text-parchment tracking-[0.1em] text-[clamp(20px,1.7vw,32px)]">Bestiario</h2>}
        <div className="flex items-center gap-4 font-display text-[18px]" data-testid="bestiary-summary">
          <span className="bstat" title="Criaturas derrotadas"><Px src={skullIcon(2)} /><span className="text-parchment">{kills}</span></span>
          <span className="bstat" title="Jefes derrotados"><Px src={crownIcon(2)} /><span className="text-parchment">{bosses.filter(bossDown).length}</span><span className="text-stone-400 text-[14px]">/{bosses.length}</span></span>
          <span className="bstat" title="Criaturas conocidas" data-testid="bestiary-progress"><Px src={bookIcon(2)} /><span className="text-gold">{prog.known}</span><span className="text-stone-400 text-[14px]">/{prog.total}</span></span>
        </div>
        <div className="flex gap-2 ml-auto" role="tablist">
          {groups.map((g) => {
            const known = g.ids.filter((id) => knowledge(rec, id) > 0).length;
            const tile = cachedUrl(`ztile:${g.zone}`, () => drawFloorTs(1, TILESETS[ZONE_TILE[g.zone]]), 2);
            return (
              <button key={g.zone} role="tab" aria-selected={zone === g.zone} className={`bzone ${zone === g.zone ? 'on' : ''}`} onClick={() => { setZone(g.zone); sfx('click'); }}
                aria-label={ZONES[g.zone].name} data-testid={`bestiary-zone-${g.zone}`}>
                <span className="bzone-sw" style={{ backgroundImage: `url(${tile})` }} />
                <span className="bzone-txt">
                  <span className="bzone-name">{ZONES[g.zone].name}</span>
                  <span className="bzone-bar" aria-hidden><i style={{ width: `${(known / g.ids.length) * 100}%` }} /></span>
                </span>
                <span className="bzone-n">{known}/{g.ids.length}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="bgrid flex-1 min-h-0 scroll-thin" data-testid="bestiary-grid">
        {ids.map((id) => <BeastTile key={id} id={id} k={knowledge(rec, id)} kills={rec[id]?.kills ?? 0} down={bossDown(id)} onOpen={() => { setOpen(id); sfx('click'); }} />)}
      </div>
      {open && <BeastCard id={open} k={knowledge(rec, open)} kills={rec[open]?.kills ?? 0} onClose={() => setOpen(null)} />}
    </div>
  );
}

function BeastTile({ id, k, kills, down, onOpen }: { id: string; k: Knowledge; kills: number; down: boolean; onOpen: () => void }) {
  const e = ENEMIES[id];
  const boss = !!e.boss;
  const desktop = useLayout() === 'desktop';
  const box = useSpriteBox(e.sprite);
  // Las bajitas se miden como una persona (28 px): no salen más ampliadas que las demás
  const [ref, s] = useFitScale(box.w, Math.max(box.h, 28) + 6, desktop ? 22 : 14, 5);
  // Desconocida, o jefe aún sin derrotar: silueta negra (sin brillo)
  const silhouette = k === 0 || (boss && !down);
  return (
    <button type="button" onClick={() => k > 0 && onOpen()} disabled={k === 0} className={`btile ${boss ? 'boss' : ''} ${boss && down ? 'down' : ''} ${k === 0 ? 'unknown' : ''}`}
      style={{ ['--tier' as string]: TIER_COLOR[k] }} aria-label={k === 0 ? 'Criatura desconocida' : `${e.name} · ${TIER_NAME[k]}`} data-testid={`beast-${id}`} data-knowledge={k}>
      <span ref={ref} className="btile-stage">
        {boss && <span className="btile-crown"><Px src={crownIcon(3)} title="Jefe" /></span>}
        <span className="btile-fig">
          <BeastArt sprite={e.sprite} box={box} s={s} style={silhouette ? { filter: 'brightness(0)', opacity: k === 0 ? 0.6 : 1 } : undefined} />
          <img src={floorShadow(Math.max(2, Math.ceil(s / 2)))} className="pixelated btile-shadow" alt="" draggable={false} />
        </span>
        {kills > 0 && <span className="btile-kills" title={`${kills} ${kills === 1 ? 'derrotada' : 'derrotadas'}`} data-testid={`beast-kills-${id}`}><Px src={skullIcon(1)} />{kills}</span>}
        {boss && (down
          ? <span className="btile-stamp" data-testid={`beast-boss-${id}`}>Derrotado</span>
          : <span className="btile-threat" data-testid={`beast-boss-${id}`}>Por derrotar</span>)}
      </span>
      <span className="btile-name"><span>{k === 0 ? '???' : e.name}</span></span>
    </button>
  );
}

function Locked({ need, kills, what }: { need: number; kills: number; what: string }) {
  const n = Math.max(1, need - kills);
  return (
    <div className="bsec locked" data-testid="beast-locked">
      <div className="bsec-t"><LockGlyph />{what}</div>
      <div className="font-body text-[16px] text-stone-400">Derrótala {n === 1 ? 'una vez más' : `${n} veces más`}</div>
    </div>
  );
}

/** Peligro comparado con las criaturas de su misma zona (1 a 5): vida, daño y defensa. */
function danger(id: string): [string, number, string][] {
  const zone = Object.values(ZONES).find((z) => z.boss === id || z.elite === id || z.enemies.some((x) => x.id === id));
  const ids = zone ? [...zone.enemies.map((x) => x.id), zone.elite, zone.boss].filter(Boolean) as string[] : Object.keys(ENEMIES);
  const e = getEnemy(id);
  const rank = (f: (x: ReturnType<typeof getEnemy>) => number) => {
    const vals = ids.map((x) => f(getEnemy(x))).sort((a, b) => a - b);
    const lo = vals[0], hi = vals[vals.length - 1];
    return hi === lo ? 3 : Math.max(1, Math.min(5, 1 + Math.round(((f(e) - lo) / (hi - lo)) * 4)));
  };
  return [
    ['Vida', rank((x) => x.stats.maxHp), 'Frente a las criaturas de su zona'],
    ['Daño', rank((x) => Math.max(x.stats.atk, x.stats.mag)), 'Frente a las criaturas de su zona'],
    ['Defensa', rank((x) => x.stats.def + x.stats.res), 'Frente a las criaturas de su zona'],
  ];
}

function BeastCard({ id, k, kills, onClose }: { id: string; k: Knowledge; kills: number; onClose: () => void }) {
  const e = getEnemy(id);
  const zone = Object.values(ZONES).find((z) => z.boss === id || z.elite === id || z.enemies.some((x) => x.id === id));
  // Jefes y élites: la subzona donde salen (el jefe de zona, solo en la última de su zona)
  const sub = e.boss || e.elite ? SUBZONE_ORDER.map(getSubzone).find((s) => s.boss === id || s.elite === id) : undefined;
  const zoneBoss = Object.values(ZONES).some((z) => z.boss === id);
  // La criatura alterna reposo y ataque (las dos poses que ya existen)
  const [pose, setPose] = useState<'idle' | 'attack'>('idle');
  useEffect(() => { const t = setInterval(() => setPose((p) => (p === 'idle' ? 'attack' : 'idle')), 900); return () => clearInterval(t); }, []);
  useEffect(() => { const h = (ev: KeyboardEvent) => { if (ev.key === 'Escape') { ev.stopPropagation(); onClose(); } }; window.addEventListener('keydown', h, true); return () => window.removeEventListener('keydown', h, true); }, [onClose]);
  const box = useSpriteBox(e.sprite);
  const [ref, s] = useFitScale(box.w, box.h + 6, 30, 9);
  const loot = [...(e.loot.always ?? []).map((a) => a.itemId), ...e.loot.entries.map((l) => l.itemId)].filter((x, i, a) => x !== 'nothing' && a.indexOf(x) === i);
  // Se pinta sobre <body>: las animaciones del refugio crean un contexto que recortaría la ficha
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 fade-in bcard-wrap" onMouseDown={(ev) => ev.target === ev.currentTarget && onClose()} data-testid="beast-card">
      <div className="bcard" style={{ ['--tier' as string]: TIER_COLOR[k] }}>
        <div className="bcard-left">
          <div ref={ref} className="bcard-stage">
            <span className="btile-fig"><BeastArt sprite={e.sprite} box={box} s={s} pose={pose} alt={e.name} /><img src={floorShadow(Math.max(2, Math.ceil(s / 2)))} className="pixelated btile-shadow" alt="" draggable={false} /></span>
          </div>
          <div className="text-center">
            <h3 className="bk-name">{e.name}</h3>
            <div className="bk-cat">{k >= 2 && e.role && !e.boss && !e.elite ? e.role : (sub?.name ?? zone?.name)}{e.boss ? (zoneBoss ? ' · Jefe de zona' : ' · Jefe') : e.elite ? ' · Élite' : ''}{e.undead ? ' · No-muerto' : ''}</div>
          </div>
          <div className="bk-kills" title="Derrotas"><Px src={skullIcon(2)} /><b>{kills}</b><span>{kills === 1 ? 'Derrota' : 'Derrotas'}</span></div>
          <div className="bk-disc" data-testid="beast-knowledge" title={TIER_NAME[k]}>
            <div className="flex justify-between"><span>Descubrimiento</span><span style={{ color: TIER_COLOR[k] }}>{Math.min(kills, BESTIARY_FULL_KILLS)}/{BESTIARY_FULL_KILLS}</span></div>
            <div className="bk-segs">{Array.from({ length: BESTIARY_FULL_KILLS }, (_, i) => <span key={i} className={i < kills ? 'on' : ''} />)}</div>
          </div>
        </div>
        <div className="bcard-right scroll-thin">
          <button className="btn bcard-x" style={{ minWidth: 44, minHeight: 44 }} onClick={onClose} aria-label="Cerrar" data-testid="beast-close">✕</button>
          {k >= 1 && SKINNABLE[id] && (
            <div className="bk-sec" data-testid="beast-skin">
              <div className="bk-h">Desollable · Desuello {SKINNABLE[id].level}</div>
              <div className="bk-loot">
                {SKINNABLE[id].yield.map((y) => { const it = getItem(y.item); return <span key={y.item} className="bk-li" style={{ borderColor: RARITY_INFO[it.rarity].color }} title={`${it.name}${y.chance ? ' (a veces)' : ''}`}><Px src={iconUrl(it.icon, 3)} /></span>; })}
                <span className="text-stone-400 font-body text-[14px] self-center">con cuchillo de desollar</span>
              </div>
            </div>
          )}
          {k >= 2 ? (
            <div className="bk-fight">
              <div className="bk-h">Cómo pelea</div>
              <p className="bk-lore">{BESTIARY_LORE[id] ?? ''}</p>
              <div className="bk-hit" data-testid="bestiary-zones" title={`Ataque básico: ${e.basicAttack.name} (${e.basicAttack.kind === 'magical' ? 'mágico' : 'físico'})`}><span className="bk-ico" aria-hidden>⚔</span>{enemyAttackShort(id)}</div>
            </div>
          ) : <Locked need={BESTIARY_BASIC_KILLS} kills={kills} what="Cómo pelea" />}
          {k >= 3 ? (
            <>
              <div className="bk-sec">
                <div className="bk-h">Peligro</div>
                <div className="bk-danger">
                  {danger(id).map(([label, n, tip]) => (
                    <div key={label} title={tip}><span>{label}</span><span className="bk-pips">{Array.from({ length: 5 }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span></div>
                  ))}
                </div>
              </div>
              {e.skills.length > 0 && (
                <div className="bk-sec">
                  <div className="bk-h">Habilidades</div>
                  <div className="bk-skills">
                    {e.skills.map((sid) => {
                      const sk = getSkill(sid);
                      return (
                        <div key={sid} className="bk-skill" title={`${sk.description} · Usa una habilidad en el ${Math.round(e.skillChance * 100)}% de sus turnos.`}>
                          <span>{sk.name}</span>
                          {sk.applies?.filter((x) => !x.self).map((x) => <span key={x.status} className="chip" style={{ color: STATUSES[x.status].color, borderColor: STATUSES[x.status].color }}>{STATUSES[x.status].name}</span>)}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {!(SKINNABLE[id] && !e.boss) && <div className="bk-sec">
                <div className="bk-h">Botín</div>
                <div className="bk-loot">
                  {loot.map((iid) => { const it = getItem(iid); return <span key={iid} className="bk-li" style={{ borderColor: RARITY_INFO[it.rarity].color }} title={it.name}><Px src={iconUrl(it.icon, 3)} /></span>; })}
                  <span className="bk-gold"><Px src={iconUrl('coin', 2)} />{e.loot.gold[0]}–{e.loot.gold[1]}</span>
                </div>
              </div>}
            </>
          ) : (
            <>
              <div className="bk-rows">
                {([['✧', 'Habilidades'], ['▥', 'Estadísticas'], ['◇', 'Botín']] as const).map(([ic, t]) => (
                  <div key={t} className="bk-row" data-testid="beast-locked"><span className="bk-ico" aria-hidden>{ic}</span><span className="flex-1"><span className="bk-rt">{t}</span><span className="bk-sub">Sin descubrir</span></span><LockGlyph /></div>
                ))}
              </div>
              <div className="bk-foot"><LockGlyph /> Derrota a esta criatura {Math.max(1, BESTIARY_FULL_KILLS - kills) === 1 ? 'una vez más' : `${Math.max(1, BESTIARY_FULL_KILLS - kills)} veces más`}.</div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
