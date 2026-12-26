// Acabado de los objetos: volumen, contorno e inclinación sobre el muro. Sin Phaser, para poder usarlo también en el menú y el combate.
import { Lienzo } from './lienzo';
import { PROPS } from './zonas';

/** Dibuja un objeto ya acabado (volumen y contorno). `muro`: lo inclina sobre la cara norte o la oeste; «f», de frente (fondos de combate). */
export function pintaProp(id: string, muro?: 'n' | 'o' | 'f'): { c: HTMLCanvasElement; ax: number; ay: number } {
  const d = PROPS[id];
  if (d.tipo !== 'muro') { const p = new Lienzo(); d.dibuja(p); if (d.tipo === 'pie') { if (!d.solido) p.vol(); p.con(); } return p.corta(); }
  const w = 16 * (d.an ?? 1), h = 48, p = new Lienzo(w, h, 0, h); d.dibuja(p); if (!d.sinBorde) p.con(); if (muro === 'f') return { c: p.c, ax: 0, ay: h };
  const c = document.createElement('canvas'); c.width = w; c.height = h + w / 2; const g = c.getContext('2d')!;
  for (let x = 0; x < w; x++) g.drawImage(p.c, x, 0, 1, h, x, muro === 'o' ? Math.floor((w - 1 - x) / 2) : Math.floor(x / 2), 1, h);
  if (muro === 'o') { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(6,4,10,0.22)'; g.fillRect(0, 0, c.width, c.height); }
  return { c, ax: muro === 'o' ? w : 0, ay: h };
}
