// Colocación del decorado (26/12). Puro y determinista: mismo mapa, mismo decorado. No toca el generador ni gasta su azar.
//
// Reglas:
//  1. Nada sobre cofres, puertas, trampas, altares, portal, prisioneros, errantes, vetas, plantas o criaturas, ni en su contorno.
//  2. Las bocas de los pasillos y los pasillos quedan libres de objetos que choquen.
//  3. Lo que choca nunca separa el mapa: tras cada grupo se comprueba que todo lo que era alcanzable lo sigue siendo.
//  4. Como mucho el 22 % de la sala ocupado. Lo alto va contra los muros del fondo, donde no tapa a nadie.
//  5. Un grupo no se repite en la misma sala (salvo que su escena lo pida) y, como mucho, dos veces por mapa si es de relleno.
import { buildDungeon, type DungeonDef, type EntityDef, type RoomDef } from '../../core/dungeon';
import type { SubzoneId } from '../../core/data/subzones';
import type { Luz } from './lienzo';
import { CHICA, ESPECIALES, GRUPOS, PROPS, SALA_SALIDA, TUTORIAL, ZONAS, type Escena, type Grupo } from './zonas';
import type { Alzado } from './muros';
import { azar } from './lienzo';

export interface Pieza { prop: string; x: number; y: number; espejo: boolean; muro?: 'n' | 'o'; sala: string }
export interface PuntoLuz extends Luz { x: number; y: number }
export interface Plan {
  subzona: SubzoneId;
  suelo: Map<string, string>;
  muros: { x: number; y: number; estilo: string; alzado: Alzado; v: number }[];
  piezas: Pieza[];
  solidos: Set<string>;
  luces: PuntoLuz[];
  fuera: { x: number; y: number; d: number; de: string; prop?: string }[];
  grupos: { id: string; sala: string; x: number; y: number }[];
}
export const llave = (x: number, y: number) => `${x},${y}`;
const mezcla = (seed: number) => { let a = (seed ^ 0x6d2b79f5) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Ruido suave (casillas) para que las manchas del suelo sean manchas y no confeti. */
const ruido = (x: number, y: number, s: number) => { const k = 2.6, X = x / k, Y = y / k, i = Math.floor(X), j = Math.floor(Y), f = X - i, h = Y - j, m = (a: number, b: number, t: number) => a + (b - a) * t * t * (3 - 2 * t); return m(m(azar(i, j, s), azar(i + 1, j, s), f), m(azar(i, j + 1, s), azar(i + 1, j + 1, s), f), h); };
const alto = (p: string) => PROPS[p].tipo === 'pie';

/** Casillas que ocupa un objeto que choca. */
export function huella(prop: string, x: number, y: number, espejo: boolean): [number, number][] {
  const s = PROPS[prop].solido; if (!s) return [];
  const [a, b] = espejo ? [s[1], s[0]] : s, x0 = Math.round(x - a / 2), y0 = Math.round(y - b / 2), out: [number, number][] = [];
  for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) out.push([x0 + i, y0 + j]);
  return out;
}

export function planifica(def: DungeonDef): Plan | null {
  const sub = def.subzone as SubzoneId | undefined, Z = sub && ZONAS[sub];
  const tut = def.id === 'tutorial', semilla = def.seed ?? (tut ? 17 : undefined);
  if (!sub || !Z || semilla === undefined) return null; // los mapas hechos a mano se quedan como están
  const { tiles } = buildDungeon(def), W = def.width, Hh = def.height, rnd = mezcla(semilla ^ 0xdec0), s0 = semilla % 997;
  const suelo = (x: number, y: number) => tiles[y]?.[x] === 'floor', pared = (x: number, y: number) => tiles[y]?.[x] === 'wall';
  const en = (r: RoomDef, x: number, y: number) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  const salaDe = (x: number, y: number) => def.rooms.find((r) => en(r, x, y));
  const plan: Plan = { subzona: sub, suelo: new Map(), muros: [], piezas: [], solidos: new Set(), luces: [], fuera: [], grupos: [] };

  // ── Lo que no se puede ocupar ──
  const veto = new Set<string>(), firme = new Set<string>(), ocupada = new Set<string>(), duros = new Set<string>(), antorchas = new Set<string>(), secretas: [number, number][] = [];
  const aire = (x: number, y: number, r: number, cruz = false, duro = false) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (!cruz || !i || !j) { veto.add(llave(x + i, y + j)); if (duro) firme.add(llave(x + i, y + j)); } };
  for (const e of def.entities as (EntityDef & { x: number; y: number })[]) {
    if (e.kind === 'decor') continue;
    if (e.kind === 'torch') { antorchas.add(llave(e.x, e.y)); continue; }
    ocupada.add(llave(e.x, e.y));
    if (e.kind === 'pillar') duros.add(llave(e.x, e.y));
    if (e.kind === 'door' && e.lock?.type === 'secret') secretas.push([e.x, e.y]);
    const cede = e.kind === 'vein' || e.kind === 'plant' || e.kind === 'enemy';
    aire(e.x, e.y, 1, cede || e.kind === 'chest', !cede && e.kind !== 'pillar' && e.kind !== 'trap');
    if (e.kind === 'chest') aire(e.x, e.y, 1);
    if (e.kind === 'portal') aire(e.x, e.y, 2, true, true);
  }
  if (tut) for (const r of def.rooms) for (let y = r.y + 1; y < r.y + r.h - 1; y++) for (let x = r.x; x < r.x + r.w; x++) { veto.add(llave(x, y)); firme.add(llave(x, y)); } // guion fijo: el centro, libre
  // Bocas de pasillo: la casilla de la sala que da a un suelo de fuera, y la siguiente hacia dentro
  for (const r of def.rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
    if (suelo(x + dx, y + dy) && !salaDe(x + dx, y + dy)) { veto.add(llave(x, y)); veto.add(llave(x - dx, y - dy)); firme.add(llave(x, y)); }
  // Alcance de partida (con todas las puertas abiertas): lo que choca no puede recortarlo
  const ini = def.entities.find((e) => e.kind === 'spawn') as { x: number; y: number };
  const alcance = (extra?: Set<string>) => { const v = new Set([llave(ini.x, ini.y)]), q: [number, number][] = [[ini.x, ini.y]]; while (q.length) { const [x, y] = q.pop()!; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const k = llave(x + dx, y + dy); if (v.has(k) || !suelo(x + dx, y + dy) || duros.has(k) || plan.solidos.has(k) || extra?.has(k)) continue; v.add(k); q.push([x + dx, y + dy]); } } return v.size; };
  const total = alcance();

  // ── Suelos ──
  const escena = new Map<RoomDef, Escena>();
  const generica: Escena = { ...Z.pasillo, tira: undefined, grupos: [] };
  for (const r of def.rooms) escena.set(r, r.name === SALA_SALIDA || (tut && r.name === 'Salida') ? { ...Z.salas['Sala del Umbral'], tira: undefined, grupos: [], pared: Z.pasillo.pared, calcos: [] } : (tut ? TUTORIAL[r.name] : undefined) ?? Z.salas[r.name] ?? { ...generica, ...ESPECIALES[r.name] });
  const material = (e: Escena, x: number, y: number) => (e.suelo[1] && ruido(x, y, s0) < (e.suelo[2] ?? 0) * 0.62 + 0.19 && (e.suelo[2] ?? 0) > 0 ? e.suelo[1] : e.suelo[0]);
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) if (suelo(x, y)) { const r = salaDe(x, y), e = r ? escena.get(r)! : Z.pasillo; plan.suelo.set(llave(x, y), material(e, x, y)); }
  const tapiza = (x0: number, y0: number, w: number, h: number, t: NonNullable<Escena['tira']>) => {
    const dentro = (x: number, y: number) => x >= x0 && y >= y0 && x < x0 + w && y < y0 + h && suelo(x, y);
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (dentro(x, y)) plan.suelo.set(llave(x, y), t.alfombra ? `alfombra.${t.alfombra}.${(dentro(x, y - 1) ? 0 : 1) | (dentro(x + 1, y) ? 0 : 2) | (dentro(x, y + 1) ? 0 : 4) | (dentro(x - 1, y) ? 0 : 8)}` : t.suelo!);
  };
  for (const [r, e] of escena) if (e.tira) { const hor = r.w >= r.h, a = Math.min(e.tira.ancho, (hor ? r.h : r.w) - 2); if (hor) tapiza(r.x + (e.tira.alfombra ? 1 : 0), r.y + Math.floor((r.h - a) / 2), r.w - (e.tira.alfombra ? 2 : 0), a, e.tira); else tapiza(r.x + Math.floor((r.w - a) / 2), r.y + (e.tira.alfombra ? 1 : 0), a, r.h - (e.tira.alfombra ? 2 : 0), e.tira); }

  // ── Muros ──
  const cercaSecreta = (x: number, y: number) => secretas.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) <= 2);
  const fondo = new Map<string, boolean>();
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) if (pared(x, y)) {
    const atras = suelo(x, y + 1) || suelo(x + 1, y) || (suelo(x + 1, y + 1) && !suelo(x, y - 1) && !suelo(x - 1, y));
    // ¿Taparía algo que se pisa? Un muro alto sube dos casillas y media en diagonal
    let tapa = false; for (let k = 1; k <= 3 && !tapa; k++) tapa = suelo(x - k, y - k) || suelo(x - k + 1, y - k) || suelo(x - k, y - k + 1);
    const dueno = def.rooms.find((r) => x >= r.x - 1 && x <= r.x + r.w && y >= r.y - 1 && y <= r.y + r.h), estilo = (dueno && (escena.get(dueno)!.muro)) || (dueno ? Z.muro : Z.pasillo.muro ?? Z.muro);
    const alzado: Alzado = cercaSecreta(x, y) ? 'medio' : !atras ? 'bajo' : tapa ? 'medio' : 'alto';
    fondo.set(llave(x, y), alzado === 'alto'); plan.muros.push({ x, y, estilo, alzado, v: Math.floor(azar(x, y, s0 + 3) * 6) });
  }

  // ── Grupos ──
  const usos = new Map<string, number>();
  const pon = (r: RoomDef, id: string, G: Grupo, x0: number, y0: number, espejo: boolean, parcial: boolean, V: Set<string>) => {
    const mal = ([x, y]: [number, number]) => !en(r, x, y) || !suelo(x, y) || V.has(llave(x, y)) || ocupada.has(llave(x, y)) || plan.solidos.has(llave(x, y)) || duros.has(llave(x, y));
    let pos = G.partes.map(([p, x, y]) => ({ p, x: x0 + (espejo ? y : x), y: y0 + (espejo ? x : y) }));
    // En una sala apretada, el objeto principal manda: los demás entran si caben
    const cabe = pos.map((q) => !huella(q.p, q.x, q.y, espejo).some(mal)), jefe = pos.findIndex((q) => PROPS[q.p].solido);
    if (parcial ? jefe >= 0 && !cabe[jefe] : cabe.includes(false)) return false;
    pos = pos.filter((_, i) => cabe[i]); const casas = pos.flatMap((q) => huella(q.p, q.x, q.y, espejo));
    if (casas.length) { const ex = new Set(casas.map(([x, y]) => llave(x, y))); if (alcance(ex) !== total - plan.solidos.size - ex.size) return false; }
    for (const q of pos) {
      const P = PROPS[q.p], tx = Math.floor(q.x), ty = Math.floor(q.y);
      if (P.tipo === 'pie' && !P.solido && (!en(r, tx, ty) || ocupada.has(llave(tx, ty)) || duros.has(llave(tx, ty)))) continue; // lo pequeño que caería sobre un cofre, fuera
      if (P.tipo === 'suelo' && !suelo(tx, ty)) continue;
      plan.piezas.push({ prop: q.p, x: q.x, y: q.y, espejo, sala: r.id }); if (P.luz) plan.luces.push({ ...P.luz, x: q.x, y: q.y });
    }
    for (const [x, y] of casas) plan.solidos.add(llave(x, y));
    const [w, h] = espejo ? [G.h, G.w] : [G.w, G.h]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) ocupada.add(llave(x0 + i, y0 + j));
    plan.grupos.push({ id, sala: r.id, x: x0 + w / 2, y: y0 + h / 2 }); usos.set(id, (usos.get(id) ?? 0) + 1); return true;
  };
  const sitios = (r: RoomDef, G: Grupo) => {
    const out: [number, number, boolean][] = [];
    for (const esp of [false, true]) {
      const [w, h] = esp ? [G.h, G.w] : [G.w, G.h];
      for (let y = r.y; y + h <= r.y + r.h; y++) for (let x = r.x; x + w <= r.x + r.w; x++) {
        const N = y === r.y && Array.from({ length: w }, (_, i) => pared(x + i, y - 1)).every(Boolean), O = x === r.x && Array.from({ length: h }, (_, i) => pared(x - 1, y + i)).every(Boolean);
        const E = x + w === r.x + r.w && Array.from({ length: h }, (_, i) => pared(x + w, y + i)).every(Boolean), S = y + h === r.y + r.h && Array.from({ length: w }, (_, i) => pared(x + i, y + h)).every(Boolean);
        const cx = Math.abs(x + w / 2 - r.x - r.w / 2), cy = Math.abs(y + h / 2 - r.y - r.h / 2);
        if (G.en === 'pared' ? (esp ? O : N) : G.en === 'rincon' ? (N && O) || (N && E && !esp) || (O && S && esp) : G.en === 'centro' ? cx <= Math.max(1, r.w * 0.2) && cy <= Math.max(1, r.h * 0.2) : x > r.x && y > r.y && x + w < r.x + r.w && y + h < r.y + r.h) out.push([x, y, esp]);
      }
    }
    return out;
  };
  const intenta = (r: RoomDef, id: string, tope: number, parcial = false, V = veto, en0?: Grupo['en']) => {
    const G = en0 ? { ...GRUPOS[id], en: en0 } : GRUPOS[id], b = G.partes.reduce((n, [p]) => n + (PROPS[p].solido ? PROPS[p].solido![0] * PROPS[p].solido![1] : 0), 0), ya = [...plan.solidos].filter((k) => { const [x, y] = k.split(',').map(Number); return en(r, x, y); }).length;
    if (b && ya + b > tope) return false;
    const L = sitios(r, G).map((s) => ({ s, k: rnd() + (G.en === 'centro' ? -Math.hypot(s[0] + G.w / 2 - r.x - r.w / 2, s[1] + G.h / 2 - r.y - r.h / 2) * 0.6 : 0) + Math.min(4, ...plan.grupos.filter((q) => q.sala === r.id).map((q) => Math.hypot(q.x - s[0], q.y - s[1]))) * 0.22 })).sort((p, q) => q.k - p.k);
    const tapada = (x: number, y: number, w: number, h: number) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (ocupada.has(llave(x + i, y + j)) || duros.has(llave(x + i, y + j))) return true; return false; };
    for (const { s: [x, y, e] } of L) { const [w, h] = e ? [G.h, G.w] : [G.w, G.h]; if (!parcial && tapada(x, y, w, h)) continue; if (pon(r, id, G, x, y, e, parcial, V)) return true; }
    return false;
  };
  const orden = [...def.rooms].sort((a, b) => (a.id === 'portal' ? -1 : 0) - (b.id === 'portal' ? -1 : 0));
  // La salida: siempre igual
  const po = def.entities.find((e) => e.kind === 'portal') as { x: number; y: number } | undefined, rp = po && salaDe(po.x, po.y);
  if (po && rp) {
    const c = { sala: rp.id, espejo: false }; plan.piezas.push({ prop: 'circulo_salida', x: po.x + 0.5, y: po.y + 0.5, ...c });
    let menhires = 0;
    for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2]] as const) /* nunca delante del portal */ { const x = po.x + dx, y = po.y + dy, k = llave(x, y); if (menhires >= 3 || !en(rp, x, y) || ocupada.has(k) || duros.has(k) || (dx && dy ? veto.has(k) && !(tut && dy) && !def.entities.every((e) => e.kind === 'portal' || e.kind === 'decor' || !('x' in e) || Math.max(Math.abs(e.x - x), Math.abs(e.y - y)) > 1) : true)) continue; if (alcance(new Set([k])) !== total - plan.solidos.size - 1) continue; plan.solidos.add(k); ocupada.add(k); menhires++; plan.piezas.push({ prop: 'menhir', x: x + 0.5, y: y + 0.5, ...c }); plan.luces.push({ ...PROPS.menhir.luz!, x: x + 0.5, y: y + 0.5 }); }
    aire(po.x + 1, po.y + 1, 2, false, true); // por delante, despejado: el portal se tiene que ver entero
    for (const [dx, dy] of [[-1.3, 0.9], [1.0, -1.2]] as const) if (en(rp, Math.floor(po.x + 0.5 + dx), Math.floor(po.y + 0.5 + dy))) { plan.piezas.push({ prop: 'velas_violeta', x: po.x + 0.5 + dx, y: po.y + 0.5 + dy, ...c }); }
  }
  for (const r of orden) {
    const e = escena.get(r)!, area = r.w * r.h, tope = Math.max(2, Math.floor(area * 0.22)), meta = Math.max(2, Math.round(area / 9)); let n = 0;
    // La idea de la sala entra antes que nada, aunque haya que apretarse junto a una criatura o un cofre (nunca encima ni cerrando el paso)
    const [idea, ...resto] = e.grupos;
    if (idea) { const holgado = Math.max(tope, 6), c = GRUPOS[idea].en === 'centro'; if (intenta(r, idea, holgado) || intenta(r, idea, holgado, false, firme) || (c && (intenta(r, idea, holgado, false, firme, 'suelto') || intenta(r, idea, holgado, true, firme, 'suelto'))) || intenta(r, idea, holgado, true, firme) || (!c && intenta(r, idea, holgado, true, firme, 'suelto')) || (CHICA[idea] && (intenta(r, CHICA[idea], holgado, true, firme) || intenta(r, CHICA[idea], holgado, true, firme, 'rincon')))) n++; }
    resto.forEach((id, i) => { if (n < meta + 1 && (intenta(r, id, tope) || (i < 3 && intenta(r, id, tope, true)))) n++; });
    const libres = Z.relleno.map((id) => ({ id, k: (usos.get(id) ?? 0) * 2 + rnd() })).sort((a, b) => a.k - b.k);
    for (const { id } of libres) { if (n >= meta) break; if ((usos.get(id) ?? 0) >= 2 || e.grupos.includes(id)) continue; if (intenta(r, id, tope)) n++; }
    for (const { id } of libres) { if (n >= Math.min(3, meta)) break; if ((usos.get(id) ?? 0) < 3 && intenta(r, id, tope, true)) n++; }
  }

  // ── Cosas colgadas de los muros del fondo ──
  const detras = new Set<string>(); // casillas con algo alto delante: ahí no se cuelga nada
  for (const p of plan.piezas) if (alto(p.prop) && PROPS[p.prop].solido) for (const [x, y] of huella(p.prop, p.x, p.y, p.espejo)) detras.add(llave(x, y));
  for (const e of def.entities) if (e.kind === 'vein' || e.kind === 'pillar' || e.kind === 'chest') detras.add(llave(e.x, e.y));
  const colgados: [number, number, string][] = [], cuelga = (x: number, y: number, m: 'n' | 'o', lista: string[], sala: string) => {
    const bajo = !fondo.get(llave(x, y)); if (bajo) lista = lista.filter((p) => MEDIOS.has(p)); if (!lista.length || antorchas.has(llave(x, y)) || cercaSecreta(x, y)) return; const fx = m === 'n' ? x : x + 1, fy = m === 'n' ? y + 1 : y; if (!suelo(fx, fy) || detras.has(llave(fx, fy))) return;
    const cerca = colgados.filter(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 2); if (cerca.length) return; const op = lista.filter((p) => !colgados.some(([a, b, q]) => q === p && Math.abs(a - x) + Math.abs(b - y) < 5)); if (!op.length) return;
    const p = op[Math.floor(rnd() * op.length)]; colgados.push([x, y, p]); plan.piezas.push({ prop: p, x, y, espejo: m === 'o', muro: m, sala }); const L = PROPS[p].luz; if (L) plan.luces.push({ ...L, x: m === 'n' ? x + 0.5 : x + 1.4, y: m === 'n' ? y + 1.4 : y + 0.5 });
  };
  for (const m of plan.muros) {
    const r = def.rooms.find((q) => (m.x >= q.x && m.x < q.x + q.w && m.y === q.y - 1) || (m.y >= q.y && m.y < q.y + q.h && m.x === q.x - 1)), e = r ? escena.get(r)! : Z.pasillo, lista = [...(e.pared ?? []), ...(r && rnd() < 0.35 ? Z.pasillo.pared ?? [] : [])];
    if (m.alzado !== 'bajo' && rnd() < (r ? 0.8 : 0.5)) cuelga(m.x, m.y, suelo(m.x, m.y + 1) ? 'n' : 'o', lista, r?.id ?? 'pasillo');
  }

  // ── Calcos del suelo ──
  const calcados: [number, number, string][] = [];
  const calca = (x: number, y: number, p: string, sala: string) => {
    if (!suelo(x, y) || ocupada.has(llave(x, y)) || (po && Math.max(Math.abs(po.x - x), Math.abs(po.y - y)) <= 2) || calcados.some(([a, b, q]) => Math.hypot(a - x, b - y) < (q === p ? 3.2 : 1.6))) return false;
    if (secretas.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) <= 2)) return false;
    calcados.push([x, y, p]); const L = PROPS[p].luz; plan.piezas.push({ prop: p, x: x + 0.5, y: y + 0.5, espejo: rnd() < 0.5, sala }); if (L) plan.luces.push({ ...L, x: x + 0.5, y: y + 0.5 }); return true;
  };
  for (const r of def.rooms) { const c = escena.get(r)!.calcos ?? []; for (const p of c) for (let k = 0; k < 12; k++) if (calca(r.x + 1 + Math.floor(rnd() * (r.w - 2)), r.y + 1 + Math.floor(rnd() * (r.h - 2)), p, r.id)) break; }
  const pc = Z.pasillo.calcos ?? []; if (pc.length) for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) if (suelo(x, y) && !salaDe(x, y) && rnd() < 0.16) calca(x, y, pc[Math.floor(rnd() * pc.length)], 'pasillo');

  // ── Lo de fuera ──
  const visto = new Map<string, [number, string]>(), cola: [number, number][] = [];
  for (const m of plan.muros) { visto.set(llave(m.x, m.y), [0, llave(m.x, m.y)]); cola.push([m.x, m.y]); }
  for (let i = 0; i < cola.length; i++) { const [x, y] = cola[i], [d, de] = visto.get(llave(x, y))!; if (d >= 4) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const a = x + dx, b = y + dy, k = llave(a, b); if (visto.has(k) || suelo(a, b)) continue; visto.set(k, [d + 1, de]); cola.push([a, b]); plan.fuera.push({ x: a, y: b, d: d + 1, de }); } }
  // Lo oculto no se delata: cerca de una sala secreta no se dibuja nada fuera
  const ocultas = def.rooms.filter((r) => r.id.startsWith('opt_secret')); plan.fuera = plan.fuera.filter((f) => !ocultas.some((r) => f.x >= r.x - 7 && f.x <= r.x + r.w + 6 && f.y >= r.y - 7 && f.y <= r.y + r.h + 6 && plan.muros.some((m) => llave(m.x, m.y) === f.de && m.x >= r.x - 1 && m.x <= r.x + r.w && m.y >= r.y - 1 && m.y <= r.y + r.h)));
  const plantados: [number, number][] = [];
  for (const f of plan.fuera) {
    if (rnd() > Z.fuera.cada || f.d < 1 || plantados.some(([a, b]) => Math.max(Math.abs(a - f.x), Math.abs(b - f.y)) < 2)) continue;
    let tapa = false; for (let k = 1; k <= 5 && !tapa; k++) tapa = suelo(f.x - k, f.y - k) || suelo(f.x - k + 1, f.y - k) || suelo(f.x - k, f.y - k + 1);
    const p = Z.fuera.props[Math.floor(rnd() * Z.fuera.props.length)]; if (tapa && !BAJOS.has(p)) continue; f.prop = p; plantados.push([f.x, f.y]);
  }
  return plan;
}
/** Lo que cabe en un muro de un solo piso. */
const MEDIOS = new Set(['cadenas_muro', 'preso_muro', 'puerta_celda', 'cano', 'marcas_dias', 'zarpazos', 'nicho_ahogado', 'nicho_brasa', 'chorro']);
/** Lo que por su poca altura puede ir delante de una sala sin tapar el suelo. */
const BAJOS = new Set(['arbusto', 'escombros', 'huesos', 'calaveras', 'hongos', 'ceniza', 'tablones', 'flores']);

/** Comprobación para las pruebas: todo lo que se podía pisar, menos lo ocupado, se sigue pudiendo pisar. */
export function comprueba(def: DungeonDef, plan: Plan): string[] {
  const { tiles } = buildDungeon(def), mal: string[] = [], suelo = (x: number, y: number) => tiles[y]?.[x] === 'floor', duros = new Set(def.entities.filter((e) => e.kind === 'pillar').map((e) => llave(e.x, e.y)));
  const ini = def.entities.find((e) => e.kind === 'spawn') as { x: number; y: number };
  const rec = (s: Set<string>) => { const v = new Set([llave(ini.x, ini.y)]), q = [[ini.x, ini.y]]; while (q.length) { const [x, y] = q.pop()!; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = llave(x + dx, y + dy); if (v.has(k) || !suelo(x + dx, y + dy) || duros.has(k) || s.has(k)) continue; v.add(k); q.push([x + dx, y + dy]); } } return v; };
  const a = rec(new Set()), b = rec(plan.solidos);
  for (const k of a) if (!b.has(k) && !plan.solidos.has(k)) mal.push(`casilla aislada ${k}`);
  for (const e of def.entities) { if (!('x' in e) || ['decor', 'torch', 'pillar'].includes(e.kind)) continue; if (plan.solidos.has(llave(e.x, e.y))) mal.push(`${e.kind} tapado en ${e.x},${e.y}`); if (a.has(llave(e.x, e.y)) && !b.has(llave(e.x, e.y))) mal.push(`${e.kind} inalcanzable en ${e.x},${e.y}`); }
  for (const k of plan.solidos) { const [x, y] = k.split(',').map(Number); if (!suelo(x, y)) mal.push(`choque fuera del suelo ${k}`); if (!def.rooms.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)) mal.push(`choque en un pasillo ${k}`); }
  return mal;
}
