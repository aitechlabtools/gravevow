// 23/12: cartel de rango nuevo en un oficio (Oficial, Experto…). Sale arriba en el centro unos segundos, sin parar el
// juego: en la mazmorra deja pasar los toques; en el Bastión, se cierra al tocarlo. En combate, en resultados y con una
// conversación abierta espera su turno. Si subes dos a la vez, salen uno detrás de otro.
import { useEffect } from 'react';
import { CRAFTS, RANK_COLOR } from '../../config/crafts';
import { nextUnlock, rankOf, unlocksBetween } from '../../core/crafts';
import { getItem, RARITY_INFO } from '../../core/data/items';
import { PixelIcon } from '../../shared/community';
import { useLayout } from '../../config/ui';
import { sfx } from '../audio';
import { holdsToasts, rankSeen } from '../state/internals';
import { useGame } from '../state/store';
import { ItemIcon } from './inventory';

const SHOWN_MS = 5500;
const WHAT = { mining: ['veta nueva', 'vetas nuevas'], gather: ['planta nueva', 'plantas nuevas'], skin: ['bestia nueva', 'bestias nuevas'] } as Record<string, [string, string]>;

export function RankBanner() {
  const cur = useGame((s) => s.rankUps[0]);
  const wait = useGame((s) => !!s.combat || s.screen === 'summary' || holdsToasts(s.modal));
  const inDungeon = useGame((s) => s.screen === 'dungeon');
  const phone = useLayout() === 'phone';
  const key = cur && !wait ? cur.key : null;
  useEffect(() => {
    if (key === null) return;
    sfx('victory');
    const t = window.setTimeout(() => rankSeen(key), SHOWN_MS);
    return () => window.clearTimeout(t);
  }, [key]);
  if (!cur || key === null) return null;
  const { gain } = cur, def = CRAFTS[gain.id], rank = rankOf(gain.levelTo);
  const news = unlocksBetween(gain.id, gain.levelFrom, gain.levelTo), max = phone ? 5 : 6;
  // Si justo en ese nivel no se abre nada, lo siguiente que te espera
  const next = news.length ? null : nextUnlock({ crafts: { [gain.id]: { level: gain.levelTo, xp: 0 } } }, gain.id);
  const [one, many] = WHAT[gain.id] ?? ['receta nueva', 'recetas nuevas'];
  return (
    <div className={`rank-wrap ${inDungeon ? 'in-dun' : ''}`} aria-live="polite">
      <button type="button" key={cur.key} className="rank-card" style={{ ['--rk' as string]: RANK_COLOR[rank.rarity] }} onClick={() => rankSeen(cur.key)} data-testid="rank-banner">
        <span className="rank-ico"><PixelIcon rows={def.icon} size={phone ? 36 : 72} color="var(--rk)" /></span>
        <span className="rank-txt">
          <span className="rank-over">Nuevo rango · Nivel {gain.levelTo}</span>
          <span className="rank-name">{rank.name}</span>
          <span className="rank-craft">{def.name}</span>
        </span>
        {news.length > 0 && <span className="rank-news">
          <span>{news.length} {news.length === 1 ? one : many}</span>
          <span className="rank-items">{news.slice(0, max).map((x) => <span key={x.itemId + x.name} className="slot" title={x.name} style={{ borderColor: RARITY_INFO[getItem(x.itemId).rarity].color + 'aa' }}><ItemIcon itemId={x.itemId} size={phone ? 24 : 36} /></span>)}{news.length > max && <b>+{news.length - max}</b>}</span>
        </span>}
        {next && <span className="rank-news rank-next"><span>Siguiente · Nivel {next.level}</span>
          <span className="rank-items">{next.itemId && <span className="slot" style={{ borderColor: RARITY_INFO[getItem(next.itemId).rarity].color + 'aa' }}><ItemIcon itemId={next.itemId} size={phone ? 24 : 36} /></span>}<b>{next.name}</b></span>
        </span>}
      </button>
    </div>
  );
}
