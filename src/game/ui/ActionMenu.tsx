// Menú de acciones de la mazmorra (24/12, decidido con Pau): botones con icono y verbo. Con ratón, un bocadillo sobre el personaje;
// en táctil, una fila abajo en el centro, entre los pulgares, con su ✕ aparte. Al elegir, la barra sale en el mismo sitio.
// El nombre solo se pone si hace falta: dos opciones con el mismo verbo, o lo que falta para poder hacerlo.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { activeScene } from '../engine/DungeonScene';
import { actions, useGame } from '../state/store';
import type { MenuOption } from '../state/internals';
import { iconUrl } from '../../shared/art';
import { useIsTouch } from '../../shared/device';
import { MiniBust } from './QuestNotes';
import { doorIcon, portalIcon } from './uiIcons';

/** El dibujo de la acción, a escala entera, en una caja de `size` px. */
export function ActionIcon({ icon, size = 36 }: { icon: string; size?: number }) {
  const [kind, id] = icon.split(':') as [string, string | undefined];
  let img: ReactNode = null;
  if (kind === 'npc' && id) img = <MiniBust sprite={id} scale={size >= 36 ? 2 : 1} />;
  else {
    let src = '', w = 12, h = 12;
    if (kind === 'item' && id) src = iconUrl(id, 1);
    else if (kind === 'portal') { src = portalIcon(1); w = h = 9; }
    else if (kind === 'door') src = doorIcon(1);
    else if (kind === 'tex' && id && activeScene?.textures.exists(id)) {
      const t = activeScene.textures.get(id).getSourceImage() as HTMLCanvasElement;
      w = t.width; h = t.height; src = activeScene.textures.getBase64(id);
    }
    const k = Math.max(1, Math.floor((size + 6) / Math.max(w, h))); // hasta 6 px de más: los cofres y trampas van a doble tamaño
    if (src) img = <img src={src} width={w * k} height={h * k} alt="" className="pixelated" draggable={false} style={{ maxWidth: 'none' }} />;
  }
  return <span className="act-ic" style={{ width: size, height: size }} aria-hidden>{img}</span>;
}

/** Coloca su contenido encima de la cabeza del personaje, o abajo en el centro si no cabe (o con `low`). */
function OverHero({ children, low = false, testId }: { children: ReactNode; low?: boolean; testId?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    let raf = 0;
    const place = () => {
      raf = requestAnimationFrame(place);
      const el = ref.current; if (!el) return;
      const at = low ? null : activeScene?.headOnScreen(), box = el.offsetParent?.getBoundingClientRect();
      const fits = !!at && !!box && at.y - 10 - el.offsetHeight >= box.top + 8 && at.y < box.bottom;
      el.classList.toggle('is-low', !fits);
      if (!fits) { el.style.left = '50%'; el.style.top = ''; return; }
      const half = el.offsetWidth / 2 + 8;
      const x = Math.min(Math.max(at.x - box.left, half), box.width - half);
      el.style.left = `${Math.round(x)}px`; el.style.top = `${Math.round(at.y - box.top - 10)}px`;
      el.style.setProperty('--tip', `${Math.round(at.x - box.left - x)}px`);
    };
    place();
    return () => cancelAnimationFrame(raf);
  }, [low]);
  return <div ref={ref} className="act-pop" data-testid={testId}>{children}</div>;
}

function Look({ o, small }: { o: MenuOption; small?: string }) {
  return (
    <>
      <ActionIcon icon={o.icon ?? 'door'} />
      <span className="act-tx"><b>{o.verb}{(o.n ?? 1) > 1 && <> ×{o.n}</>}</b>{small && <small>{small}</small>}</span>
    </>
  );
}

/** Lo que se puede usar (solo con teclado: en táctil lo enseña su botón) y la barra mientras se hace. */
export function ActionHint() {
  const near = useGame((s) => s.hud.near), prompt = useGame((s) => s.hud.prompt);
  const channel = useGame((s) => s.hud.channel), hud = useGame((s) => s.hud);
  const busy = useGame((s) => !!s.modal || !!s.combat);
  const touch = useIsTouch();
  if (channel > 0) {
    const of = hud.channelOf;
    return (
      <OverHero low={touch} testId="hud-channel">
        <div className="act-row on" role="status">
          <span className="act-fill" style={{ width: `${channel * 100}%` }} />
          <ActionIcon icon={hud.channelIcon ?? 'portal'} />
          <span className="act-tx"><b>{hud.channelLabel}…</b><small>No te muevas</small></span>
          {of && <span className="act-of" data-testid="channel-of">{of[0]}/{of[1]}</span>}
        </div>
      </OverHero>
    );
  }
  if (!near?.length || !prompt || busy || touch) return null;
  const one = near.length === 1 ? near[0] : null;
  return (
    <OverHero testId="hud-prompt">
      <div className={`act-row ${one?.blocked ? 'off' : 'on'}`}>
        <kbd className="act-key">E</kbd>
        {one ? <Look o={one} small={one.blocked ? one.name : undefined} /> : near.slice(0, 4).map((o, i) => <ActionIcon key={i} icon={o.icon ?? 'door'} />)}
        <span className="sr-only">{prompt}</span>
      </div>
    </OverHero>
  );
}

/** Varias cosas al alcance: se elige una. Se cierra tocando fuera o con Esc. */
export function ActionMenu({ options }: { options: MenuOption[] }) {
  const touch = useIsTouch();
  const opened = useRef(Date.now());
  // El altar: el beneficio y el precio se leen enteros antes de aceptar
  const plain = !options[0]?.verb;
  const named = (o: MenuOption) => (o.blocked || options.filter((x) => x.verb === o.verb).length > 1 ? o.name : undefined);
  return (
    <>
      {/* En táctil, el toque que abre el menú llega también como clic: los primeros 300 ms no cuentan */}
      <div className="act-out" onClick={() => { if (Date.now() - opened.current > 300) actions.closeModal(); }} aria-hidden />
      <OverHero low={touch} testId="interact-menu">
        <div className={`act-list ${plain ? 'plain' : ''}`} role="menu" aria-label="¿Qué quieres hacer?">
          {options.map((o, i) => (
            <button key={i} type="button" className={`act-row ${o.blocked ? 'off' : ''}`} onClick={() => activeScene?.chooseInteraction(i)} data-testid={`interact-${i}`} autoFocus={i === 0} role="menuitem" aria-label={o.label}>
              {plain ? <span className="act-plain">{o.label}</span> : <Look o={o} small={named(o)} />}
              {!touch && <kbd className="act-n">{i + 1}</kbd>}
            </button>
          ))}
          {touch && <button type="button" className="act-x" onClick={() => actions.closeModal()} aria-label="Cancelar" data-testid="interact-cancel">✕</button>}
        </div>
      </OverHero>
    </>
  );
}
