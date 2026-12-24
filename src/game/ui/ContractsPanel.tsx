import { Tri } from './kit/Tri';
import { InlineLock } from './inventory';
// Contratos de Grizk: rejilla de bustos por zona y ficha del elegido (duración y contratar).
// Rediseño visual del 22/11 (maqueta en mockups/contratos). Estilos: bloque «Contratos de Grizk» de game.css.
import { useEffect, useRef, useState } from 'react';
import { actions, useGame } from '../state/store';
import { getMerc, MERC_ORDER } from '../../core/data/mercenaries';
import { contractPrice, hireBlock, isUnlocked, mercBaseStats } from '../../core/mercenaries';
import { CONTRACT_OPTIONS } from '../../config/contracts';
import { ActionIcon } from './combatActions';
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

export function ContractsPanel({ open: openP, setOpen: setOpenP }: { open?: boolean; setOpen?: (v: boolean) => void } = {}) {
  const profile = useGame((s) => s.profile)!;
  const layout = useLayout();
  const phone = layout === 'phone';
  const [sel, setSel] = useState<string>(profile.contract?.mercId ?? 'bram');
  const [exps, setExps] = useState(3);
  const [openS, setOpenS] = useState(false);
  const open = openP ?? openS; const setOpen = setOpenP ?? setOpenS;
  const stance: MercStance = 'cautious'; // 04/12: sin selector; siempre prudente (la lógica de combate no cambia)
  const m = getMerc(sel);
  const st = mercBaseStats(m);
  const block = hireBlock(profile, m);
  const contract = profile.contract;
  const unlocked = isUnlocked(profile, m);
  const price = contractPrice(profile, m.id, exps);
  const disc = Math.round((1 - (CONTRACT_OPTIONS.find((o) => o.expeditions === exps)?.mult ?? 1)) * 100);
  const hiredHere = contract?.mercId === m.id;
  // En ordenador, los bustos se ajustan al hueco de la página: si es estrecha, ficha compacta como en tableta
  const [box, sz] = useBoxSize();
  // rejilla 3 × 3: el busto llena la casilla (alto de la casilla menos nombre y lugar), a escala entera
  const k = Math.max(2, Math.min(16, Math.floor(((sz.h - 24) / 3 - (phone ? 50 : 58)) / 14), Math.floor((sz.w / 3 - 24) / 14))); // 04/12: sin pie de zona, el busto crece
  const ks = phone ? Math.max(3, Math.min(8, Math.floor(Math.min((sz.h - 60) / 30, (sz.w * 0.4 - 20) / 24)))) : Math.max(6, Math.min(24, Math.floor(Math.min((sz.h - 190) / 28, (sz.w * 0.4 - 40) / 22)))); // 04/12: el personaje llena el escenario
  // 03/12: dos vistas. 1) Rejilla 3 × 3 de bustos (como los mercaderes del Bastión). 2) Ficha del elegido en dos columnas.
  if (!open) return (
    <div ref={box} className="flex flex-col gap-2 h-full min-h-0" data-testid="contracts">

      <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gridAutoRows: 'minmax(0,1fr)', gap: 'var(--gap)' }} data-testid="merc-list">
        {ZONES.flatMap((z) => MERC_ORDER.map(getMerc).filter((d) => d.zone === z)).map((d) => {
          const known = isUnlocked(profile, d);
          const locked = known && !!hireBlock(profile, d) && !d.captive;
          const hired = contract?.mercId === d.id;
          return (
            <button key={d.id} type="button" className={`panel vtile text-left ${hired ? 'ct-hired' : ''}`} onClick={() => { sfx('click'); setSel(d.id); setOpen(true); }} data-testid={`merc-${d.id}`} title={known ? d.name : 'Desconocido'}>
              <span className="vtile-name font-display">{known ? d.name.split(' ')[0] : '¿?'}</span>
              <span className="vtile-port ct-port" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                <Bust sprite={d.sprite} scale={k} dark={!known} dim={locked} />
                {locked && <span className="ct-rank" title={`Necesitas el rango «${REP_RANKS[d.rank].name}» con Grizk`}><InlineLock />{phone ? '' : REP_RANKS[d.rank].name}</span>}
              </span>
              {hired && <span className="vtile-info justify-center pb-2"><span className="text-heal uppercase tracking-[0.12em] text-[12px] truncate">Contratado</span></span>}
            </button>
          );
        })}
      </div>
    </div>
  );
  return (
    <div ref={box} className={`flex flex-col gap-2 h-full min-h-0 ct ${phone ? "ct-phone" : ""} ${layout === "desktop" ? "ct-desk" : ""}`} data-testid="contracts">

      <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: phone ? 'minmax(0,2fr) minmax(0,3fr)' : 'minmax(0,2fr) minmax(0,3fr)', gap: 'var(--gap)' }} data-testid="merc-detail">
        {<div className="ct-detail ct-stage" data-testid="merc-stage">
          <div className="ct-stage-name" style={phone ? { fontSize: 13, top: 8 } : undefined}>{unlocked ? m.name : 'Prisionero desconocido'}{<small className="block text-stone-300" style={{ fontSize: phone ? 11 : 15, fontFamily: 'inherit' }}>{m.title} · {getZone(m.zone).name}</small>}</div>
          <div className="ct-stage-floor" style={phone ? { marginTop: 20 } : undefined}>
            <div className="pedestal" style={{ width: 22 * ks, height: 5 * ks, bottom: -2.5 * ks }} />
            <div className="relative" style={unlocked ? undefined : { filter: 'brightness(0)' }}><MonsterSprite sprite={m.sprite} scale={ks} animate={unlocked} /></div>
          </div>
        </div>}
        <div className="ct-detail">
          {unlocked ? <>
            {m.hire && <p className="ct-quote" data-testid="merc-quote">«{m.hire}»</p>}
            {!phone && <div className="ct-lbl ct-cap ct-opt">Atributos</div>}
            <div className={`ct-stats ct-stats4 ${layout === 'desktop' ? 'ct-stats-big' : ''}`}>
              {STAT_ICONS.map(([icon, label, key]) => (
                <span key={key} className="ct-stat" title={label} aria-label={`${label} ${st[key]}`}><span className="ct-stat-val"><img src={iconUrl(icon, layout === 'desktop' ? (sz.h >= 700 ? 4 : 3) : 2)} className="pixelated" alt="" />{st[key]}</span></span>
              ))}
            </div>
            {<>{!phone && <div className="ct-lbl ct-cap ct-opt">Habilidades</div>}
            <div className="ct-skills2">{m.skills.map((id) => { const sk = getSkill(id); return <div key={id} className="ct-skill-card" title={sk.description} data-testid={`merc-skill-${id}`}><span className="ct-skill-ic"><ActionIcon fx={sk.fx ?? 'holy'} color="#c9a6ff" size={layout === 'desktop' && sz.h >= 700 ? 56 : 28} /></span><b className="ct-skill-name">{sk.name}</b><span className="ct-skill-desc">{sk.description}</span></div>; })}</div></>}
          </> : <p className="ct-blurb">Grizk ha oído que alguien sigue encadenado en {getZone(m.zone).name}. Rompe sus cadenas y extraed con vida.</p>}
          <div className="ct-buy">
            {!block && !contract && (
              <>
                <div className="ct-sep" />
                {!phone && <div className="ct-lbl ct-cap">Duración del contrato</div>}
                <div className="ct-dur" data-testid="contract-len">
                  <button className="btn ct-step" disabled={exps <= 1} onClick={() => setExps(exps - 1)} aria-label="Menos expediciones" data-testid="contract-minus">−</button>
                  <b className="ct-dur-n" data-testid="contract-exps">{exps} {phone ? 'exp.' : exps === 1 ? 'expedición' : 'expediciones'}</b>
                  <button className="btn ct-step" disabled={exps >= 5} onClick={() => setExps(exps + 1)} aria-label="Más expediciones" data-testid="contract-plus">+</button>
                  <span className="flex-1" />
                  <span className="ct-dur-price"><span className="inline-flex items-center gap-1.5"><img src={iconUrl('coin', layout === 'desktop' ? 3 : 2)} className="pixelated" alt="" />{price}</span>{disc > 0 && <i className="ct-disc">−{disc} %</i>}</span>
                </div>
              </>
            )}
            {hiredHere ? (
              <div className="ct-hiredrow" data-testid="contract-active">
                <span className="flex-1"><b className="text-heal">Contratado</b> · quedan {contract!.left} {contract!.left === 1 ? 'expedición' : 'expediciones'}</span>
                <button className="btn btn-danger" onClick={() => actions.dismissMerc()} data-testid="contract-dismiss">Rescindir</button>
              </div>
            ) : block ? (
              <div className="btn ct-cta ct-off" data-testid="merc-block"><InlineLock />{block}</div>
            ) : contract ? (
              <button className="btn ct-cta" onClick={() => setSel(contract.mercId)} data-testid="merc-hire">Ya tienes a {getMerc(contract.mercId).name.split(' ')[0]} contratado</button>
            ) : (
              <button className="btn btn-gold ct-cta" disabled={profile.gold < price} onClick={() => actions.hireMerc(m.id, exps, stance)} data-testid="merc-hire">
                {profile.gold < price ? `Te faltan ${price - profile.gold} de oro` : `Contratar${profile.mercDiscounts.includes(m.id) ? ' (mitad por rescatarlo)' : ''}`}
              </button>
            )}
          </div>
        </div>
      </div>
      {!setOpenP && <button type="button" className="btn w-full justify-center font-display tracking-[0.1em] uppercase shrink-0" style={{ minHeight: 48 }} onClick={() => { sfx('click'); setOpen(false); }} data-testid="merc-back"><Tri dir="left" />Mercenarios</button>}
    </div>
  );
}
