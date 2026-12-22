// 22/12: busto cuadrado de los diálogos (intendente, mini tutoriales y presentaciones de mercaderes).
// El dibujo llena siempre el recuadro: mismo recorte de cabeza y pecho para todos, a escala entera y sin deformar.
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { monsterUrl } from '../../shared/art';
import { VENDORS } from '../../core/data/vendors';
import type { Narrator } from '../../core/data/tutorials';
import { STATION_ART_H, STATION_ART_W, stationArtUrl } from './stationArt';

const W = STATION_ART_W, H = STATION_ART_H;
/** Ancho del recorte en píxeles del dibujo, y su eje (el centro del cuerpo). */
const CROP = 17, AXIS = 9.5;
/** Primera fila con dibujo de cada busto (los hay con aire encima). Sin valor: 1. */
const TOP: Record<string, number> = {
  intendant: 2, vendor_vesper: 0, vendor_garth: 3, vendor_orik: 3, vendor_collector: 3, vendor_brand: 3, vendor_eldrin: 0,
  merc_bram: 3, merc_ulric: 3, merc_nyx: 0, merc_tobias: 0, wand_osric: 3, wand_malek: 3, wand_varga: 3, wand_brann: 0, wand_iskra: 0, wand_odo: 0,
};

/** `who`: intendente o mercader. `sprite`: cualquier otro personaje (errantes, mercenarios, prisioneros). */
export function DialogBust({ who, sprite, side }: { who?: Narrator; sprite?: string; side: number }) {
  const id = sprite ?? (who === 'intendant' || !who ? 'intendant' : VENDORS[who].sprite);
  const inner = side - 4; // marco de 2 px
  const k = Math.max(1, Math.floor(inner / CROP));
  const src = id === 'intendant' ? stationArtUrl('intendant') : monsterUrl(id, k);
  const top = TOP[id] ?? 1;
  return (
    <div className="dlg-bust" style={{ width: side, height: side }} aria-hidden data-testid="dialog-bust">
      <img src={src} className="pixelated" alt="" draggable={false}
        style={{ width: W * k, height: H * k, left: Math.round(inner / 2 - AXIS * k), top: (1 - top) * k }} />
    </div>
  );
}

/**
 * Lado del recuadro = alto del bloque de contenido (nombre, texto y botones). Como un recuadro mayor estrecha el texto y
 * puede alargarlo, se repite hasta que cuadran. `key` cambia cuando cambia el contenido.
 */
export function useBustSide(body: RefObject<HTMLDivElement | null>, key: string, min: number, max: number): number {
  const [side, setSide] = useState(min);
  const last = useRef(0);
  useLayoutEffect(() => {
    const el = body.current, card = el?.parentElement, bust = card?.firstElementChild as HTMLElement | null;
    if (!el || !card || !bust) return;
    const fit = () => {
      let s = min;
      el.style.minHeight = '0';
      for (let i = 0; i < 8; i++) {
        bust.style.width = bust.style.height = `${s}px`;
        const h = Math.min(max, Math.max(min, Math.ceil(el.getBoundingClientRect().height)));
        if (h <= s) break;
        s = h;
      }
      bust.style.width = bust.style.height = `${s}px`;
      el.style.minHeight = `${s}px`;
      last.current = card.clientWidth;
      setSide(s);
    };
    fit();
    let live = true;
    void document.fonts?.ready.then(() => { if (live) fit(); });
    const ro = new ResizeObserver(() => { if (card.clientWidth !== last.current) fit(); });
    ro.observe(card);
    return () => { live = false; ro.disconnect(); };
  }, [body, key, min, max]);
  return side;
}
