import { useEffect, useRef } from 'react';
import * as Art from '../shared/art';

// Sala isométrica de una zona, recortada sobre el fondo de la página: la misma línea gráfica que la escena de la portada
// (Diorama), con las baldosas, los muros y las criaturas reales de esa zona del juego.
export type RoomId = 'mazmorra' | 'cripta' | 'infierno';
interface Mob { sprite: string; gx: number; gy: number; flip?: boolean }
interface Room { tiles: string; torches: { x: number; y: number; face: 's' | 'e' }[]; decor: [string, number, number][]; mobs: Mob[]; pillars: [number, number][]; light: string; portal: [number, number]; dark: number }
const W = 9, H = 7;
const ROOMS: Record<RoomId, Room> = {
  mazmorra: { tiles: 'castillo', torches: [{ x: 2, y: 0, face: 's' }, { x: 6, y: 0, face: 's' }, { x: 0, y: 3, face: 'e' }], decor: [['barrel', 1.6, 1.6], ['crate', 2.4, 1.4], ['banner', 4.6, 1.3], ['bones', 5.6, 5.6], ['rubble', 1.8, 5.4]],
    mobs: [{ sprite: 'skeleton', gx: 6.2, gy: 2.4, flip: true }, { sprite: 'starving_wolf', gx: 3, gy: 5 }], pillars: [], light: '120,60,10', portal: [7.6, 4.8], dark: 0.62 },
  cripta: { tiles: 'catacumbas', torches: [{ x: 3, y: 0, face: 's' }, { x: 7, y: 0, face: 's' }, { x: 0, y: 4, face: 'e' }], decor: [['coffin', 1.8, 1.8], ['urn', 5.2, 1.4], ['candles', 2.2, 4.6], ['skull', 6.4, 5.4]],
    mobs: [{ sprite: 'drowned', gx: 6, gy: 2.6, flip: true }, { sprite: 'ghoul', gx: 2.8, gy: 3.4 }], pillars: [[7.6, 2.2]], light: '20,70,110', portal: [7.4, 5], dark: 0.6 },
  infierno: { tiles: 'rios', torches: [{ x: 2, y: 0, face: 's' }, { x: 6, y: 0, face: 's' }, { x: 0, y: 3, face: 'e' }], decor: [['brazier', 1.7, 1.7], ['stake', 4.4, 1.4], ['cage', 7.6, 1.6], ['bones', 2.4, 5.4]],
    mobs: [{ sprite: 'imp', gx: 5.8, gy: 2.6, flip: true }, { sprite: 'magma_elemental', gx: 2.8, gy: 3.6 }], pillars: [], light: '170,50,10', portal: [7.5, 4.9], dark: 0.5 },
};
const iso = (gx: number, gy: number) => ({ x: (gx - gy) * 16, y: (gx + gy) * 8 });
const CW = (W + H) * 16, CH = (W + H) * 8 + 40, OX = H * 16, OY = 34;

/** Dibuja la criatura con el mismo generador que el juego (sirve para bestias, voladores y humanoides). */
function sprite(id: string): Promise<HTMLImageElement> { const i = new Image(); i.src = Art.monsterUrl(id, 1); return i.decode().then(() => i); }

export function ZoneRoom({ id, label }: { id: RoomId; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d')!, r = ROOMS[id], ts = Art.TILESETS[r.tiles];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, last = 0, frame = 0, on = false, dead = false;
    // Escala entera en píxeles de pantalla: el pixel art no se deforma
    const fit = () => { const d = window.devicePixelRatio || 1, w = cv.parentElement!.clientWidth; const k = Math.max(1, Math.floor((w * d) / CW)); cv.style.width = `${(CW * k) / d}px`; cv.style.height = `${(CH * k) / d}px`; };
    cv.width = CW; cv.height = CH; fit(); window.addEventListener('resize', fit);
    let io: IntersectionObserver | undefined;
    const go = async () => {
      const mobs = await Promise.all(r.mobs.map(async (m) => ({ ...m, img: await sprite(m.sprite) }))); if (dead) return;
      const floors = [0, 1, 2, 3].map((v) => Art.drawFloorTs(v, ts)), walls = [0, 1].map((v) => Art.drawWallTs(v, ts));
      const torch = [0, 1, 2].map(Art.drawTorch), portal = [0, 1, 2, 3, 4, 5].map(Art.drawPortal), shadow = Art.drawShadow(), pillar = Art.drawPillar();
      const decor = r.decor.map(([k, x, y]) => ({ img: Art.drawDecor(k), x, y }));
      const light = document.createElement('canvas'); light.width = CW; light.height = CH; const l = light.getContext('2d')!;
      const draw = () => {
        ctx.clearRect(0, 0, CW, CH); ctx.save(); ctx.translate(OX, OY);
        for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const p = iso(x + 0.5, y + 0.5); ctx.drawImage(floors[(x * 7 + y * 13) % 4], p.x - 16, p.y - 8); }
        const q: { d: number; f: () => void }[] = [];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x === 0 || y === 0) { const b = iso(x + 1, y + 1), im = walls[(x * 3 + y) % 5 === 0 ? 1 : 0]; q.push({ d: x + y + 1, f: () => ctx.drawImage(im, b.x - 16, b.y - im.height) }); }
        for (const t of r.torches) { const p = t.face === 's' ? iso(t.x + 0.5, 1) : iso(1, t.y + 0.5); q.push({ d: t.x + t.y + 1.01, f: () => ctx.drawImage(torch[(frame + t.x) % 3], p.x - 4, p.y - 22) }); }
        for (const o of decor) { const p = iso(o.x, o.y); q.push({ d: o.x + o.y, f: () => ctx.drawImage(o.img, Math.round(p.x - o.img.width / 2), Math.round(p.y - o.img.height + 3)) }); }
        for (const [x, y] of r.pillars) { const p = iso(x, y); q.push({ d: x + y, f: () => ctx.drawImage(pillar, p.x - 16, p.y - 37) }); }
        for (const m of mobs) { const p = iso(m.gx, m.gy); q.push({ d: m.gx + m.gy, f: () => { ctx.drawImage(shadow, p.x - 7, p.y - 3); ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y + 2)); if (m.flip) ctx.scale(-1, 1); ctx.drawImage(m.img, -Math.round(m.img.width / 2), -m.img.height); ctx.restore(); } }); }
        { const p = iso(...r.portal); q.push({ d: r.portal[0] + r.portal[1], f: () => ctx.drawImage(portal[Math.floor(frame / 2) % 6], p.x - 14, p.y - 36) }); }
        q.sort((a, b) => a.d - b.d).forEach((x) => x.f()); ctx.restore();
        // Sombra solo sobre lo dibujado: el fondo de la página queda limpio
        l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, CW, CH); l.fillStyle = `rgba(4,3,8,${r.dark})`; l.fillRect(0, 0, CW, CH); l.globalCompositeOperation = 'destination-out';
        const fl = (k: number) => (reduce ? 1 : 0.94 + Math.sin(frame / 2.3 + k) * 0.05);
        const spots = r.torches.map((t, k) => ({ p: t.face === 's' ? iso(t.x + 0.5, 1.4) : iso(1.4, t.y + 0.5), rad: 62 * fl(k), c: r.light }));
        spots.push({ p: iso(r.portal[0], r.portal[1] - 0.6), rad: 50, c: '90,40,150' });
        for (const s of spots) { const x = s.p.x + OX, y = s.p.y + OY - 6, g = l.createRadialGradient(x, y, 0, x, y, s.rad); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = g; l.fillRect(0, 0, CW, CH); }
        ctx.globalCompositeOperation = 'source-atop'; ctx.drawImage(light, 0, 0);
        for (const s of spots) { const x = s.p.x + OX, y = s.p.y + OY - 8, g = ctx.createRadialGradient(x, y, 0, x, y, s.rad * 0.7); g.addColorStop(0, `rgba(${s.c},.34)`); g.addColorStop(1, `rgba(${s.c},0)`); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH); }
        ctx.globalCompositeOperation = 'source-over';
      };
      draw();
      if (reduce) return;
      const loop = (t: number) => { if (!on) return; raf = requestAnimationFrame(loop); if (t - last < 100) return; last = t; frame++; draw(); };
      io = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) raf = requestAnimationFrame(loop); }); io.observe(cv); // solo se anima a la vista
    };
    void go();
    return () => { dead = true; on = false; cancelAnimationFrame(raf); io?.disconnect(); window.removeEventListener('resize', fit); };
  }, [id]);
  return <canvas ref={ref} className="pixelated zone-room" role="img" aria-label={label} />;
}
