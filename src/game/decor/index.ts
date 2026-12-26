// Decorado de las zonas (26/12, g437). Se engancha al final de DungeonScene.create(): cambia los dibujos del mapa, añade los objetos y su luz.
// Es solo aspecto: no toca el mapa, a los enemigos ni la luz de la que depende que te vean (tv.bright). Los datos están en zonas.ts.
import Phaser from 'phaser';
import type { DungeonScene } from '../engine/DungeonScene';
import * as Art from '../../shared/art';
import { azar } from './lienzo';
import { FUERA, SUELOS, pintaAlfombra, pintaSuelo } from './suelos';
import { VARIANTES, pintaMuro, type Alzado } from './muros';
import { PROPS, ZONAS, pilarDe } from './zonas';
import { pintaProp } from './pinta';
export { pintaProp };
import { llave, planifica, type Plan } from './colocar';
import { VER_ZONAS } from './flag';

type Img = Phaser.GameObjects.Image;
interface Marco { x: number; y: number; w: number; h: number; ax: number; ay: number }
const iso = (gx: number, gy: number) => ({ x: (gx - gy) * 16, y: (gx + gy) * 8 });
const ATLAS = 'nz', HOJA = 1024;

interface Dibujo { c: HTMLCanvasElement; ax: number; ay: number }
/** Lo ya dibujado en esta visita: la segunda vez que entras en una zona no se repite el trabajo. */
const hechos = new Map<string, Dibujo>();
/** Una sola textura con todo lo de la subzona: el móvil dibuja el mapa entero sin cambiar de textura. */
function atlas(plan: Plan): { c: HTMLCanvasElement; m: Map<string, Marco> } {
  const Z = ZONAS[plan.subzona], piezas = new Map<string, Dibujo>();
  const pon = (k: string, hace: () => Dibujo, clave = k) => { if (piezas.has(k)) return; let d = hechos.get(clave); if (!d) hechos.set(clave, (d = hace())); piezas.set(k, d); };
  for (const k of new Set([...plan.suelo.values(), Z.fuera.suelo])) if (k.startsWith('alfombra.')) { const [, t, b] = k.split('.'); pon(k, () => ({ c: pintaAlfombra(t, +b), ax: 16, ay: 8 })); } else for (let v = 0; v < (SUELOS[k] ?? FUERA[k]).n; v++) pon(`${k}#${v}`, () => ({ c: pintaSuelo(k, v), ax: 16, ay: 8 }));
  const falda = Z.fuera.falda ? { z: Z.fuera.z, c: Z.fuera.falda } : undefined, estilos = new Set(plan.muros.map((m) => m.estilo));
  for (const k of new Set([...plan.muros.map((m) => `${m.estilo}|${m.alzado}`), ...[...estilos].map((e) => `${e}|medio`)])) { const [e, a] = k.split('|') as [string, Alzado], f = a === 'bajo' ? falda : undefined; for (let v = 0; v < VARIANTES; v++) pon(`m|${k}|${v}`, () => pintaMuro(e, a, v, f), `m|${k}|${v}|${f?.c ?? ''}`); }
  for (const p of plan.piezas) pon(`p|${p.prop}|${p.muro ?? ''}`, () => pintaProp(p.prop, p.muro));
  for (const p of [...Z.pilar, ...Object.values(Z.pilarSegun ?? {}).flat(), ...plan.fuera.flatMap((f) => (f.prop ? [f.prop] : []))]) pon(`p|${p}|`, () => pintaProp(p));
  const orden = [...piezas].sort((a, b) => b[1].c.height - a[1].c.height), m = new Map<string, Marco>(); let x = 1, y = 1, h = 0;
  for (const [k, q] of orden) { if (x + q.c.width + 1 > HOJA) { x = 1; y += h + 1; h = 0; } m.set(k, { x, y, w: q.c.width, h: q.c.height, ax: q.ax, ay: q.ay }); x += q.c.width + 1; h = Math.max(h, q.c.height); }
  const c = document.createElement('canvas'); c.width = HOJA; c.height = y + h + 1; const g = c.getContext('2d')!; for (const [k, q] of m) g.drawImage(piezas.get(k)!.c, q.x, q.y);
  return { c, m };
}

/** Se decide una vez por visita: si el aparato no puede, las siguientes salas ya entran ligeras. */
let ligero = false;
interface LuzFija { r: number; g: number; b: number }
export function aplicaDecor(sc: DungeonScene) {
  if ((import.meta.env.DEV || import.meta.env.VITE_DEBUG === '1') && VER_ZONAS) void import('./selector').then((m) => m.ponSelector(sc));
  const plan = planifica(sc.def); if (!plan) return;
  const Z = ZONAS[plan.subzona], { c, m } = atlas(plan), def = sc.def;
  if (sc.textures.exists(ATLAS)) sc.textures.remove(ATLAS);
  const tex = sc.textures.addCanvas(ATLAS, c)!; for (const [k, q] of m) tex.add(k, 0, q.x, q.y, q.w, q.h);
  const viste = (img: Img, k: string) => { const q = m.get(k)!; return img.setTexture(ATLAS, k).setDisplayOrigin(q.ax, q.ay); };
  const nueva = (k: string, x: number, y: number, prof: number, espejo = false) => { const q = m.get(k)!, img = sc.add.image(Math.round(x), Math.round(y), ATLAS, k).setDepth(prof).setVisible(false); if (espejo) img.setFlipX(true).setDisplayOrigin(q.w - q.ax, q.ay); else img.setDisplayOrigin(q.ax, q.ay); return img; };
  const variante = (k: string, x: number, y: number) => { const n = (SUELOS[k] ?? FUERA[k])?.n; return n === undefined ? k : k.endsWith('damero') ? `${k}#${(x + y) & 1}` : `${k}#${Math.floor(azar(x, y, 17) * n)}`; };

  const pilar = (x: number, y: number) => pilarDe(Z, def.rooms.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)?.name, azar(x, y, 23));

  // ── Suelo y muros: los mismos sprites con otro dibujo ──
  const muro = new Map(plan.muros.map((q) => [llave(q.x, q.y), q])), vivos: { img: Img; k: string; n: number; v: number }[] = [];
  for (const tv of sc.tiles) {
    const k = llave(tv.x, tv.y);
    for (const img of [...tv.imgs]) if (img.texture.key.startsWith('decor_')) { tv.imgs.splice(tv.imgs.indexOf(img), 1); tv.tall.delete(img); img.destroy(); } // el decorado suelto de siempre deja paso a las escenas
    if (tv.wall) { const q = muro.get(k)!, p = iso(tv.x + 0.5, tv.y + 0.5); viste(tv.imgs[0].setPosition(p.x, p.y), `m|${q.estilo}|${q.alzado}|${q.v}`); continue; }
    const s = plan.suelo.get(k)!, f = variante(s, tv.x, tv.y); viste(tv.imgs[0], f);
    if (/agua|sangre|lava|hundida/.test(s)) vivos.push({ img: tv.imgs[0], k: s, n: SUELOS[s].n, v: +f.split('#')[1] });
    for (const img of tv.imgs) if (img.texture.key === 'pillar') { viste(img, `p|${pilar(tv.x, tv.y)}|`); }
  }
  for (const d of sc.doors.values()) if (d.lock?.type === 'secret') { // sigue pareciendo un muro como los de al lado
    const v = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => muro.get(llave(d.x + a, d.y + b))).find(Boolean); if (!v) continue; const p = iso(d.x + 0.5, d.y + 0.5); viste(d.img.setPosition(p.x, p.y), `m|${v.estilo}|medio|${v.v}`);
  }

  // ── Objetos ──
  const altas: { img: Img; x: number; y: number; alto: number }[] = [], ocupadas = new Set([sc.player, ...sc.enemies.filter((e) => !e.dead), ...(sc.merc ? [sc.merc] : []), ...(sc.rival ? [sc.rival] : [])].map((s) => llave(Math.floor(s.x), Math.floor(s.y))));
  for (const [, i] of sc.bagSprites) ocupadas.add(llave(Math.floor((i.x / 16 + i.y / 8) / 2), Math.floor((i.y / 8 - i.x / 16) / 2))); // al retomar una expedición puede haber alguien o un saco donde ahora va un objeto: ese no choca
  for (const p of plan.piezas) {
    const d = PROPS[p.prop], k = `p|${p.prop}|${p.muro ?? ''}`, q = m.get(k)!; let img: Img, casa = llave(Math.floor(p.x), Math.floor(p.y));
    if (p.muro) { const b = p.muro === 'n' ? iso(p.x, p.y + 1) : iso(p.x + 1, p.y); img = nueva(k, b.x, b.y, (p.x + p.y + 1) * 10 + 1); casa = llave(p.x, p.y); }
    else { const b = iso(p.x, p.y); img = nueva(k, b.x, b.y, d.tipo === 'suelo' ? -8 + azar(p.x, p.y, 3) * 0.5 : (p.x + p.y) * 10 + (d.solido ? 0 : 0.2), p.espejo); }
    const tv = sc.tileIndex.get(casa); if (!tv) { img.destroy(); continue; } tv.imgs.push(img); if (d.tipo === 'pie' && q.h > 20) altas.push({ img, x: b2(img).x, y: b2(img).y, alto: q.ay });
  }
  for (const k of plan.solidos) if (!ocupadas.has(k)) sc.pillars.add(k);

  // ── Fuera de los muros ──
  const fuera: { img: Img; de: string; d: number; brillo: number }[] = [], apagado = [1, 0.82, 0.62, 0.42, 0.25, 0.12];
  for (const f of plan.fuera) {
    const p = iso(f.x + 0.5, f.y + 0.5), s = variante(Z.fuera.suelo, f.x, f.y), img = nueva(s, p.x, p.y + Z.fuera.z, -20); fuera.push({ img, de: f.de, d: f.d, brillo: Z.fuera.brillo ?? 0 });
    if (Z.fuera.brillo) vivos.push({ img, k: Z.fuera.suelo, n: FUERA[Z.fuera.suelo].n, v: +s.split('#')[1] });
    if (f.prop) fuera.push({ img: nueva(`p|${f.prop}|`, p.x, p.y + Z.fuera.z, (f.x + f.y + 1) * 10, azar(f.x, f.y, 5) > 0.5), de: f.de, d: f.d, brillo: 0 });
  }

  // ── Luces fijas: cuánto recibe cada casilla, calculado una vez ──
  const fija = new Map<string, LuzFija>(), halos: { img: Img; casa: string; a: number; fase: number }[] = [];
  const colores = new Map<string, string>();
  const halo = (c: [number, number, number]) => { const k = c.map((v) => Math.round(v * 255)).join(','); if (!colores.has(k)) { const n = `nz_halo_${colores.size}`; colores.set(k, n); if (sc.textures.exists(n)) sc.textures.remove(n); sc.textures.addCanvas(n, Art.drawGlow(64, `rgba(${k},0.5)`)); } return colores.get(k)!; };
  const luces = [...plan.luces]; for (const e of def.entities) if (e.kind === 'pillar') { const L = PROPS[pilar(e.x, e.y)].luz; if (L) luces.push({ ...L, r: L.r * 0.8, x: e.x + 0.5, y: e.y + 0.5 }); }
  const po = def.entities.find((e) => e.kind === 'portal'); if (po && po.kind === 'portal') luces.push({ c: [0.66, 0.34, 1], r: 6.4, z: 18, f: 1.25, x: po.x + 0.5, y: po.y + 0.5 });
  luces.sort((a, b) => b.r - a.r); const conHalo: [number, number][] = [];
  for (const L of luces) {
    const ox = Math.floor(L.x), oy = Math.floor(L.y), R = Math.ceil(L.r);
    for (let y = oy - R; y <= oy + R; y++) for (let x = ox - R; x <= ox + R; x++) {
      const k = llave(x, y), d = Math.hypot(x + 0.5 - L.x, y + 0.5 - L.y); if (d > L.r || !sc.tileIndex.has(k) || !sc.losClear(ox, oy, x, y)) continue;
      const i = Math.pow(1 - d / L.r, 0.85) * 0.8 * (L.f ?? 1), a = fija.get(k) ?? { r: 0, g: 0, b: 0 }; a.r += L.c[0] * i; a.g += L.c[1] * i; a.b += L.c[2] * i; fija.set(k, a);
    }
    if (L.r >= 2.6 && !conHalo.some(([a, b]) => Math.hypot(a - L.x, b - L.y) < 2.4)) { conHalo.push([L.x, L.y]); // dos halos juntos no se distinguen y cuestan el doble
      const p = iso(L.x, L.y); halos.push({ img: sc.add.image(p.x, p.y - (L.z ?? 0), halo(L.c)).setBlendMode(Phaser.BlendModes.ADD).setDepth(99989).setScale(Math.min(1.9, L.r / 2.8)).setVisible(false), casa: llave(ox, oy), a: 0.4 * Math.min(1.2, L.f ?? 1), fase: azar(ox, oy, 7) * 10 }); }
  }

  // ── Motas del aire ──
  const q = Z.motas; if (sc.textures.exists('nz_mota')) sc.textures.remove('nz_mota'); { const t = document.createElement('canvas'); t.width = t.height = 1; const g = t.getContext('2d')!; g.fillStyle = q.color; g.fillRect(0, 0, 1, 1); sc.textures.addCanvas('nz_mota', t); }
  const motas = sc.add.particles(0, 0, 'nz_mota', { follow: sc.player.sprite, x: { min: -190, max: 190 }, y: { min: -100, max: 100 }, lifespan: 5200, speedY: q.sube ? { min: -13, max: -4 } : { min: 3, max: 11 }, speedX: { min: -5, max: 5 }, alpha: { start: 0.85, end: 0 }, frequency: Math.round(5200 / (q.n * 3)), maxAliveParticles: q.n * 3 }).setDepth(99998);

  const claro = new Map<DungeonScene['tiles'][number], number>(), luzDe = (tv?: DungeonScene['tiles'][number]) => (tv && claro.get(tv)) ?? 0;
  let fase = 0, tFase = 0, tFps = 0, lentos = 0;
  const aligera = () => { ligero = true; motas.destroy(); for (const h of halos) h.img.destroy(); halos.length = 0; for (let i = fuera.length - 1; i >= 0; i--) if (fuera[i].d > 2) { fuera[i].img.destroy(); fuera.splice(i, 1); } };
  if (ligero) aligera();
  sc.updateLighting = (time: number) => {
    const P = sc.player, px = Math.floor(P.x), py = Math.floor(P.y), flick = sc.torches.map((t) => 0.86 + Math.sin(time / 130 + t.phase) * 0.07 + Math.sin(time / 47 + t.phase * 3) * 0.05), v = sc.cameras.main.worldView, mg = 80, A = Z.ambiente, T = Z.antorcha;
    // Aparato lento: si va por debajo de 40 fotogramas durante 5 segundos seguidos, se quitan halos, motas, movimiento del agua y paisaje lejano
    if (!ligero && time - tFps > 1000) { tFps = time; lentos = sc.game.loop.actualFps < 40 && document.visibilityState === 'visible' ? lentos + 1 : 0; if (lentos >= 5) aligera(); }
    if (!ligero && time - tFase > 520) { tFase = time; fase++; for (const w of vivos) if (w.img.visible) w.img.setFrame(`${w.k}#${(w.v + fase) % w.n}`, false, false); }
    const palp = 0.95 + Math.sin(time / 170) * 0.05;
    for (const tv of sc.tiles) {
      const k = `${tv.x},${tv.y}`, dist = Math.hypot(tv.x - px, tv.y - py), visto = sc.cineReveal > 0 || (dist <= 11 && sc.losClear(px, py, tv.x, tv.y)), b = Math.max(sc.cineReveal, sc.lightAt(tv.x, tv.y, flick)), F = fija.get(k), fm = F ? Math.max(F.r, F.g, F.b) : 0;
      if (visto && (b > 0.08 || fm > 0.25)) tv.explored = true;
      tv.bright = visto ? b : 0; // la del juego, sin tocar: de ella depende que un enemigo te vea
      claro.set(tv, visto ? Math.max(b, Math.min(1, fm)) : 0); // la que se ve
      const cx = (tv.x - tv.y) * 16, cy = (tv.x + tv.y + 1) * 8;
      if (!tv.explored || cx < v.x - mg || cx > v.right + mg || cy < v.y - mg || cy > v.bottom + mg + 40) { for (const i of tv.imgs) ver(i, false); continue; }
      const dj = Math.hypot(tv.x + 0.5 - P.x, tv.y + 0.5 - P.y), j = visto && dj < 5.2 ? Math.pow(1 - dj / 5.2, 0.75) * 0.9 : 0; let ant = 0; if (visto) for (let i = 0; i < sc.torches.length; i++) { const l = sc.torches[i].light.get(k); if (l) ant += l * 0.95 * flick[i]; }
      const a = visto ? 1 : 0.62, f = (visto ? 1 : 0.42) * palp;
      let r = A[0] * a + j + ant * T[0] + (F ? F.r * f : 0) + sc.cineReveal, g = A[1] * a + j * 0.93 + ant * T[1] + (F ? F.g * f : 0) + sc.cineReveal, bl = A[2] * a + j * 0.82 + ant * T[2] + (F ? F.b * f : 0) + sc.cineReveal;
      const tope = Math.max(r, g, bl); if (tope > 1) { r /= tope; g /= tope; bl /= tope; } // se baja todo a la vez: el fuego sigue siendo naranja donde se juntan varias luces
      const tinte = ((r * 255) << 16) | ((g * 255) << 8) | (bl * 255);
      for (const i of tv.imgs) { let al = 1; if (tv.tall.has(i) && i.depth > P.sprite.depth) { const sx = i.x - P.sprite.x, sy = i.y - P.sprite.y; if (Math.abs(sx) < 30 && sy > 0 && sy < 44) al = 0.35; } ver(i, true); i.setTint(tinte).setAlpha(al); }
    }
    // Lo alto se vuelve translúcido si detrás hay alguien (tú, un enemigo, un aliado) o un cofre
    const seres = [P, ...sc.enemies.filter((e) => !e.dead && e.sprite.visible), ...(sc.rival && !sc.rival.gone ? [sc.rival] : []), ...(sc.merc && !sc.merc.gone ? [sc.merc] : [])].map((s) => ({ x: s.sprite.x, y: s.sprite.y, d: s.sprite.depth })).concat(sc.chests.map((c) => ({ x: c.img.x, y: c.img.y, d: c.img.depth })));
    for (const t of altas) if (t.img.visible && seres.some((s) => t.img.depth > s.d && Math.abs(s.x - t.x) < 18 && t.y - s.y > -2 && t.y - s.y < t.alto - 4)) t.img.setAlpha(0.4);
    for (const f of fuera) {
      const o = sc.tileIndex.get(f.de)!, vis = o.explored && f.img.x > v.x - mg && f.img.x < v.right + mg && f.img.y > v.y - mg && f.img.y < v.bottom + mg + 50; ver(f.img, vis); if (!vis) continue;
      const k = apagado[f.d], F = fija.get(f.de), l = luzDe(o) * 0.4, base = f.brillo, c = (i: 0 | 1 | 2, x: number) => Math.min(255, ((A[i] * 0.95 + l + (F ? x * 0.35 : 0)) * k * (1 - base * 0.5) + base * k * (luzDe(o) > 0 ? 1 : 0.7)) * 255);
      f.img.setTint((c(0, F?.r ?? 0) << 16) | (c(1, F?.g ?? 0) << 8) | c(2, F?.b ?? 0));
    }
    sc.torches.forEach((t, i) => { const e = sc.tileIndex.get(`${t.x},${t.y}`)?.explored; t.glow.setAlpha(e ? 0.5 * flick[i] : 0).setScale(0.9 + flick[i] * 0.2); });
    for (const h of halos) { const tv = sc.tileIndex.get(h.casa), on = !!tv?.explored; ver(h.img, on); if (on) h.img.setAlpha(h.a * (luzDe(tv) > 0 ? 1 : 0.22) * (0.88 + Math.sin(time / 150 + h.fase) * 0.09)); }
    const pv = sc.tileIndex.get(`${sc.portal.x},${sc.portal.y}`); sc.portal.glow.setAlpha(pv?.explored ? 0.75 : 0); sc.portal.img.setTint(luzDe(pv) > 0 ? 0xffffff : 0x9a8fb0);
    // Personajes: igual que siempre (se ven en casillas vistas e iluminadas)
    const ser = (s: { x: number; y: number; sprite: Img | Phaser.GameObjects.Sprite; shadow: Img; marker?: Img; qmark?: Img }) => { const tv = sc.tileIndex.get(`${Math.floor(s.x)},${Math.floor(s.y)}`), l = luzDe(tv), on = l > 0.18, c = Math.round(255 * Math.max(0.45, l)); s.sprite.setVisible(on).setTint((c << 16) | (c << 8) | c); s.shadow.setVisible(on); s.marker?.setVisible(on); s.qmark?.setVisible(on); };
    for (const e of sc.enemies) if (!e.dead) ser(e);
    if (sc.rival && !sc.rival.gone) { ser(sc.rival); const cerca = Math.hypot(sc.rival.x - P.x, sc.rival.y - P.y) < 9; sc.rival.marker?.setVisible(sc.rival.sprite.visible || cerca); if (sc.kaelGlow) { const q = iso(sc.rival.x, sc.rival.y); sc.kaelGlow.setPosition(q.x, q.y - 10).setVisible(sc.rival.sprite.visible || cerca); } }
    if (sc.merc && !sc.merc.gone) ser(sc.merc);
    if (sc.captive) { ser(sc.captive); sc.captive.chains.setVisible(sc.captive.sprite.visible); }
    for (const [, img] of sc.bagSprites) { const gx = (img.x / 16 + img.y / 8) / 2, gy = (img.y / 8 - img.x / 16) / 2; img.setVisible(!!sc.tileIndex.get(`${Math.floor(gx)},${Math.floor(gy)}`)?.explored); }
  };
  sc.updateLighting(sc.time.now);
}
/** Muestra u oculta sacando el dibujo de la lista de Phaser: lo oculto ni se recorre ni se ordena en cada fotograma. */
const ver = (i: Img, on: boolean) => { if (on === i.visible && !!i.displayList === on) return; i.setVisible(on); if (on) i.addToDisplayList(); else i.removeFromDisplayList(); };
const b2 = (i: Img) => ({ x: i.x, y: i.y });
