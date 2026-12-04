import { InlineLock } from './inventory';
// Contratos de Grizk: rejilla de bustos por zona y ficha del elegido (duración, actitud y contratar).
// Rediseño visual del 22/11 (maqueta en mockups/contratos). Estilos: bloque «Contratos de Grizk» de game.css.
import { useEffect, useRef, useState } from 'react';
import { actions, useGame } from '../state/store';
import { getMerc, MERC_ORDER } from '../../core/data/mercenaries';
import { contractPrice, hireBlock, isUnlocked, mercBaseStats, STANCE_DESC, STANCE_NAME } from '../../core/mercenaries';
import { CONTRACT_OPTIONS } from '../../config/contracts';
import { getSkill } from '../../core/data/skills';
import { getZone } from '../../core/data/zones';
import { MonsterSprite } from './common';
import { sfx } from '../audio';
import { iconUrl, monsterUrl } from '../../shared/art';
import { useLayout } from '../../config/ui';
import { REP_RANKS } from '../../config/reputation';
import type { MercStance } from '../../core/types';

const ZONES = ['mazmorra', 'cripta', 'infierno'] as const;

/** Recorte del busto (de pecho para arriba) dentro del sprite de 20 × 26: un cuadrado de 14 × 14 desde (3, 1). */
const CROP = { x: 3, y: 1, side: 14 };

/** Busto cuadrado de pecho para arriba, como el retrato de Grizk, a escala entera. Oscuro si aún no se conoce. */
function Bust({ sprite, scale, dark, dim }: { sprite: string; scale: number; dark?: boolean; dim?: boolean }) {
  const side = CROP.side * scale;
  return (
    <span className={`ct-bust ${dark ? 'ct-dark' : dim ? 'ct-dim' : ''}`} style={{ width: side + 4, height: side + 4 }} aria-hidden>
      <img src={monsterUrl(sprite, scale)} className="pixelated" alt="" draggable={false} style={{ marginLeft: -CROP.x * scale, marginTop: -CROP.y * scale }} />
    </span>
  );
}

/** Tamaño de una caja, al día al cambiar de tamaño. */
function useBoxSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [sz, setSz] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(() => setSz({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  return [ref, sz] as const;
}

const STAT_ICONS = [['amulet_heart', 'Vida', 'maxHp'], ['sword', 'Ataque', 'atk'], ['shield', 'Defensa', 'def'], ['boots_swift', 'Velocidad', 'spd']] as const;

export function ContractsPanel() {
  const profile = useGame((s) => s.profile)!;
  const layout = useLayout();
  const phone = layout === 'phone';
  const [sel, setSel] = useState<string>(profile.contract?.mercId ?? 'bram');
  const [exps, setExps] = useState(3);
  const [open, setOpen] = useState(false);
  const [stance, setStance] = useState<MercStance>(profile.contract?.stance ?? 'aggressive');
  const m = getMerc(sel);
  const st = mercBaseStats(m);
  const block = hireBlock(profile, m);
  const contract = profile.contract;
  const unlocked = isUnlocked(profile, m);
  const price = contractPrice(profile, m.id, exps);
  // En ordenador, los bustos se ajustan al hueco de la página: si es estrecha, ficha compacta como en tableta
  const [box, sz] = useBoxSize();
  // rejilla 3 × 3: el busto llena la casilla (alto de la casilla menos nombre y lugar), a escala entera
  const k = Math.max(2, Math.min(10, Math.floor(((sz.h - 24) / 3 - (phone ? 52 : 70)) / 14)));
  const ks = phone ? 4 : Math.max(6, Math.min(24, Math.floor(Math.min((sz.h - 190) / 28, (sz.w * 0.4 - 40) / 22)))); // 04/12: el personaje llena el escenario
  const compact = phone; // 03/12: con la ficha a media página hay sitio para historia y habilidades
  // 03/12: dos vistas. 1) Rejilla 3 × 3 de bustos (como los mercaderes del Bastión). 2) Ficha del elegido en dos columnas.
  if (!open) return (
    <div ref={box} className="flex flex-col gap-2 h-full min-h-0" data-testid="contracts">
      {contract && (
        <div className="ct-active" data-testid="contract-active">
          <MonsterSprite sprite={getMerc(contract.mercId).sprite} scale={2} />
          <b className="ct-active-name">{getMerc(contract.mercId).name}</b>
          <span className="ct-active-left">{contract.left} {contract.left === 1 ? 'expedición' : 'expediciones'}</span>
          <span className="flex-1" />
          {(['aggressive', 'cautious'] as const).map((s) => (
            <button key={s} className={`btn ${contract.stance === s ? 'btn-gold' : ''}`} onClick={() => actions.setMercStance(s)} title={STANCE_DESC[s]} data-testid={`contract-stance-${s}`}>{STANCE_NAME[s]}</button>
          ))}
          <button className="btn btn-danger" onClick={() => actions.dismissMerc()} data-testid="contract-dismiss">Rescindir</button>
        </div>
      )}

      <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gridAutoRows: 'minmax(0,1fr)', gap: 'var(--gap)' }} data-testid="merc-list">
        {ZONES.flatMap((z) => MERC_ORDER.map(getMerc).filter((d) => d.zone === z)).map((d) => {
          const known = isUnlocked(profile, d);
          const locked = known && !!hireBlock(profile, d) && !d.captive;
          const hired = contract?.mercId === d.id;
          return (
            <button key={d.id} type="button" className={`panel vtile text-left ${hired ? 'ct-hired' : ''}`} onClick={() => { sfx('click'); setSel(d.id); setOpen(true); }} data-testid={`merc-${d.id}`} title={known ? d.name : 'Desconocido'}>
              <span className="vtile-name font-display">{known ? d.name.split(' ')[0] : '¿?'}</span>
              <span className="vtile-port" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Bust sprite={d.sprite} scale={k} dark={!known} dim={locked} />
                {locked && <span className="ct-rank" title={`Necesitas el rango «${REP_RANKS[d.rank].name}» con Grizk`}><InlineLock />{phone ? '' : REP_RANKS[d.rank].name}</span>}
              </span>
              <span className="vtile-info justify-center pb-2"><span className="text-gold uppercase tracking-[0.12em] text-[12px] truncate">{hired ? 'Contratado' : getZone(d.zone).name}</span></span>
            </button>
          );
        })}
      </div>
    </div>
  );
  return (
    <div ref={box} className="flex flex-col gap-2 h-full min-h-0 ct" data-testid="contracts">
      <div className="flex items-center gap-2 shrink-0">
        <button type="button" className="btn font-display tracking-[0.1em] uppercase" style={{ minHeight: 44 }} onClick={() => { sfx('click'); setOpen(false); }} data-testid="merc-back">◂ Mercenarios</button>
      </div>
      {contract && (
        <div className="ct-active" data-testid="contract-active">
          <MonsterSprite sprite={getMerc(contract.mercId).sprite} scale={2} />
          <b className="ct-active-name">{getMerc(contract.mercId).name}</b>
          <span className="ct-active-left">{contract.left} {contract.left === 1 ? 'expedición' : 'expediciones'}</span>
          <span className="flex-1" />
          {(['aggressive', 'cautious'] as const).map((s) => (
            <button key={s} className={`btn ${contract.stance === s ? 'btn-gold' : ''}`} onClick={() => actions.setMercStance(s)} title={STANCE_DESC[s]} data-testid={`contract-stance-${s}`}>{STANCE_NAME[s]}</button>
          ))}
          <button className="btn btn-danger" onClick={() => actions.dismissMerc()} data-testid="contract-dismiss">Rescindir</button>
        </div>
      )}

      <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: phone ? 'minmax(0,1fr)' : 'minmax(0,2fr) minmax(0,3fr)', gap: 'var(--gap)' }} data-testid="merc-detail">
        {!phone && <div className="ct-detail ct-stage" data-testid="merc-stage">
          <div className="ct-stage-name">{unlocked ? m.name : 'Prisionero desconocido'}</div>
          <div className="ct-stage-floor">
            <div className="pedestal" style={{ width: 22 * ks, height: 5 * ks, bottom: -2.5 * ks }} />
            <div className="relative" style={unlocked ? undefined : { filter: 'brightness(0)' }}><MonsterSprite sprite={m.sprite} scale={ks} animate={unlocked} /></div>
          </div>
        </div>}
        <div className="ct-detail">
          {!phone && <div className="font-display text-gold uppercase tracking-[0.1em] text-[15px]">Contratar mercenario</div>}
          <div className="ct-sub">{phone && unlocked ? `${m.name} · ` : ''}{m.title} · {getZone(m.zone).name}</div>
          {unlocked ? <>
            {m.hire && <p className="ct-quote" data-testid="merc-quote">«{m.hire}»</p>}
            {!phone && <div className="ct-lbl ct-cap ct-opt">Atributos</div>}
            <div className="ct-stats ct-stats4">
              {STAT_ICONS.map(([icon, label, key]) => (
                <span key={key} className="ct-stat" title={label} aria-label={`${label} ${st[key]}`}><span className="ct-stat-val"><img src={iconUrl(icon, 2)} className="pixelated" alt="" />{st[key]}</span></span>
              ))}
            </div>
            {!compact && <><div className="ct-lbl ct-cap ct-opt">Habilidades</div>
            <div className="ct-skills2">{m.skills.map((id) => { const sk = getSkill(id); return <span key={id} className="ct-chip" title={sk.description}>{sk.name}</span>; })}</div></>}
          </> : <p className="ct-blurb">Grizk ha oído que alguien sigue encadenado en {getZone(m.zone).name}. Rompe sus cadenas y extraed con vida.</p>}
          <div className="ct-buy">
            {!block && (
              <>
                <div className="ct-sep" />
                {!phone && <div className="ct-lbl ct-cap">Duración del contrato</div>}
                <div className="ct-lens">
                  {CONTRACT_OPTIONS.map((o) => (
                    <button key={o.expeditions} className={`btn ct-len ${exps === o.expeditions ? 'ct-sel' : ''}`} onClick={() => setExps(o.expeditions)} data-testid={`contract-len-${o.expeditions}`}>
                      <b>{o.expeditions} {phone ? 'exp.' : o.expeditions === 1 ? 'expedición' : 'expediciones'}</b>
                      <span><img src={iconUrl('coin', 1)} className="pixelated" alt="" />{contractPrice(profile, m.id, o.expeditions)}</span>
                      {!phone && o.mult < 1 && <small className="ct-disc">−{Math.round((1 - o.mult) * 100)} %</small>}
                    </button>
                  ))}
                </div>
                {!phone && <div className="ct-lbl ct-cap">Comportamiento en combate</div>}
                <div className="ct-stances">
                  {(['aggressive', 'cautious'] as const).map((s) => (
                    <button key={s} className={`btn ${stance === s ? 'ct-sel' : ''}`} onClick={() => setStance(s)} title={STANCE_DESC[s]} data-testid={`hire-stance-${s}`}>{s === 'aggressive' ? '⚔' : '⛨'} {STANCE_NAME[s]}</button>
                  ))}
                </div>
                <div className="ct-sep" />
              </>
            )}
            {!block && !phone && <div className="ct-sum flex justify-between items-center text-[14px]"><span><span className="ct-lbl ct-cap block">Resumen del contrato</span><span className="text-stone-300">{exps} {exps === 1 ? 'expedición' : 'expediciones'} · {STANCE_NAME[stance]}</span></span></div>}
            {block ? (
              <div className="btn ct-cta ct-off" data-testid="merc-block"><InlineLock />{block}</div>
            ) : (
              <button className="btn btn-gold ct-cta" disabled={!!contract || profile.gold < price} onClick={() => actions.hireMerc(m.id, exps, stance)} data-testid="merc-hire">
                {contract ? 'Ya tienes un contrato en vigor' : profile.gold < price ? `Te faltan ${price - profile.gold} de oro` : `Contratar · ${price} oro${profile.mercDiscounts.includes(m.id) ? ' (mitad por rescatarlo)' : ''}`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
