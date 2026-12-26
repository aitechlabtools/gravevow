import { describe, expect, it } from 'vitest';
import { generateDungeon } from '../src/core/dungeonGen';
import { buildDungeon } from '../src/core/dungeon';
import { SUBZONES, SUBZONE_ORDER } from '../src/core/data/subzones';
import { TUTORIAL_MAP, TUTORIAL_WEAPON_TILE, tutorialRoomCenter, TUTORIAL_STEPS } from '../src/core/data/tutorial';
import { comprueba, planifica } from '../src/game/decor/colocar';
import { GRUPOS, PROPS, ZONAS } from '../src/game/decor/zonas';
import { FUERA, SUELOS } from '../src/game/decor/suelos';
import { MUROS } from '../src/game/decor/muros';
import { FONDOS } from '../src/game/decor/fondos-muros';
import { PORTADA, salaDe, subzonaDe } from '../src/game/decor/fondos';

describe('decorado nuevo: datos', () => {
  it('los grupos usan objetos que existen y lo que choca cae en casillas enteras', () => {
    for (const [id, G] of Object.entries(GRUPOS)) for (const [p, x, y] of G.partes) {
      expect(PROPS[p], `${id}: ${p}`).toBeTruthy(); const s = PROPS[p].solido; if (!s) continue;
      const x0 = x - s[0] / 2, y0 = y - s[1] / 2; expect([Number.isInteger(x0), Number.isInteger(y0), x0 >= 0, y0 >= 0, x0 + s[0] <= G.w, y0 + s[1] <= G.h], `${id}: ${p}`).toEqual(Array(6).fill(true));
    }
  });
  it('cada sala de cada subzona tiene su escena, con materiales y grupos que existen', () => {
    for (const s of SUBZONE_ORDER) {
      const Z = ZONAS[s]; for (const n of ['Sala del Umbral', ...SUBZONES[s].roomNames, SUBZONES[s].bossRoom]) expect(Z.salas[n], `${s}: ${n}`).toBeTruthy();
      for (const [n, e] of [...Object.entries(Z.salas), ['pasillo', Z.pasillo] as const]) {
        for (const m of [e.suelo[0], e.suelo[1], e.tira?.suelo]) if (m) expect(SUELOS[m], `${s} ${n}: ${m}`).toBeTruthy();
        for (const g of e.grupos) expect(GRUPOS[g], `${s} ${n}: ${g}`).toBeTruthy(); for (const p of e.pared ?? []) expect(PROPS[p]?.tipo, `${s} ${n}: ${p}`).toBe('muro');
        for (const p of e.calcos ?? []) expect(PROPS[p] && !PROPS[p].solido, `${s} ${n}: ${p}`).toBe(true); if (e.muro) expect(MUROS[e.muro]).toBeTruthy();
      }
      for (const g of Z.relleno) expect(GRUPOS[g], `${s}: ${g}`).toBeTruthy(); for (const p of [...Z.fuera.props, ...Z.pilar]) expect(PROPS[p], `${s}: ${p}`).toBeTruthy(); for (const p of [...Z.pilar, ...Object.values(Z.pilarSegun ?? {}).flat()]) expect(PROPS[p].solido).toEqual([1, 1]); expect(FUERA[Z.fuera.suelo] && MUROS[Z.muro]).toBeTruthy();
    }
  });
});
describe('decorado nuevo: colocación', () => {
  for (const s of SUBZONE_ORDER) it(`${s}: 60 mapas sin nada tapado ni aislado, y siempre igual`, () => {
    for (let k = 0; k < 60; k++) {
      const def = generateDungeon(9000 + k * 13, { subzone: s, captive: k % 3 ? null : 'bruna' }), antes = JSON.stringify(def), plan = planifica(def)!;
      expect(comprueba(def, plan), `semilla ${9000 + k * 13}`).toEqual([]); expect(JSON.stringify(def)).toBe(antes);
      if (k < 5) expect(JSON.stringify([...planifica(def)!.solidos])).toBe(JSON.stringify([...plan.solidos]));
      for (const r of def.rooms) if (!r.id.startsWith('opt_')) expect(plan.piezas.filter((p) => p.sala === r.id).length, `${r.name} vacía`).toBeGreaterThan(0);
    }
  });
});

it('tutorial: con decorado, el camino y los sitios del guion quedan libres', () => {
  const plan = planifica(TUTORIAL_MAP)!; expect(plan).toBeTruthy(); expect(comprueba(TUTORIAL_MAP, plan)).toEqual([]);
  const libres = [TUTORIAL_WEAPON_TILE, ...TUTORIAL_MAP.rooms.map((_, i) => tutorialRoomCenter(i)), ...TUTORIAL_STEPS.flatMap((s) => (s.target && 'tile' in s.target ? [s.target.tile] : []))];
  for (const [x, y] of libres) expect(plan.solidos.has(`${x},${y}`), `${x},${y}`).toBe(false);
  for (const k of plan.solidos) { const y = +k.split(',')[1]; expect(y === 2 || y === 6, k).toBe(true); }
  expect(new Set(plan.grupos.map((g) => g.sala)).size).toBeGreaterThanOrEqual(6);
});
// Nada del decorado puede parecer botín (decisión del 26/12)
it('sin oro ni monedas de adorno', () => { expect(Object.keys(PROPS).filter((p) => /^(oro|monedas)$/.test(p))).toEqual([]); });

// La persecución va en línea recta (DungeonScene.updateEnemies): los objetos no pueden convertirse en un escondite.
it('persecución: los objetos apenas estorban más que los pilares de siempre', () => {
  const r = 0.22, fila: string[] = []; let peor = 0;
  for (const s of SUBZONE_ORDER) {
    let antes = 0, despues = 0, n = 0;
    for (let k = 0; k < 25; k++) {
      const def = generateDungeon(300 + k * 7, { subzone: s }), plan = planifica(def)!, { tiles } = buildDungeon(def), pil = new Set(def.entities.filter((e) => e.kind === 'pillar').map((e) => `${e.x},${e.y}`));
      const llega = (ex: number, ey: number, px: number, py: number, dec: boolean) => { const w = (x: number, y: number) => { const q = `${Math.floor(x)},${Math.floor(y)}`; return tiles[Math.floor(y)]?.[Math.floor(x)] === 'floor' && !pil.has(q) && !(dec && plan.solidos.has(q)); }, st = (x: number, y: number) => w(x - r, y - r) && w(x + r, y - r) && w(x - r, y + r) && w(x + r, y + r); for (let i = 0; i < 400; i++) { const dx = px - ex, dy = py - ey, d = Math.hypot(dx, dy); if (d < 0.75) return 1; const a = (dx / d) * 0.05, b = (dy / d) * 0.05; if (a && st(ex + a, ey)) ex += a; if (b && st(ex, ey + b)) ey += b; } return 0; };
      for (const e of def.entities) if (e.kind === 'enemy') { const q = def.rooms.find((o) => e.x >= o.x && e.x < o.x + o.w && e.y >= o.y && e.y < o.y + o.h); if (!q) continue; for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { const c = `${x},${y}`; if (Math.hypot(x - e.x, y - e.y) > 5 || pil.has(c) || plan.solidos.has(c)) continue; n++; antes += llega(e.x + 0.5, e.y + 0.5, x + 0.5, y + 0.5, false); despues += llega(e.x + 0.5, e.y + 0.5, x + 0.5, y + 0.5, true); } }
    }
    const a = (antes / n) * 100, d = (despues / n) * 100; peor = Math.max(peor, a - d); fila.push(`${s} ${a.toFixed(1)} -> ${d.toFixed(1)}`);
  }
  console.log(fila.join('\n')); expect(peor).toBeLessThan(12);
}, 60000);
describe('fondos de combate', () => {
  it('cada muro del mapa tiene su versión de frente y cada subzona, su portada', () => {
    for (const m of Object.keys(MUROS)) expect(FONDOS[m], m).toBeTruthy();
    for (const s of SUBZONE_ORDER) expect(ZONAS[s].salas[PORTADA[s]], s).toBeTruthy();
  });
  it('se pinta la sala en la que estás; la del jefe, si es el jefe; y una de la subzona, si no se conoce', () => {
    for (const s of SUBZONE_ORDER) {
      for (const n of SUBZONES[s].roomNames) expect(salaDe(s, n)).toBe(n);
      expect(salaDe(s, 'lo que sea', true)).toBe(SUBZONES[s].bossRoom);
      const r = salaDe(s, ''); expect(SUBZONES[s].roomNames).toContain(r); expect(salaDe(s, '')).toBe(r);
    }
    expect(subzonaDe('rios')).toBe('rios'); expect(subzonaDe(undefined, 'cripta')).toBe('osario'); expect(subzonaDe(null)).toBe('afueras');
  });
});
