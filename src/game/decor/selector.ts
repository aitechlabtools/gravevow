// Solo en desarrollo, con ?zonas en la dirección: botón «Zonas» para ver cualquiera de las diez subzonas sin tener el nivel, con los enemigos quietos.
// Cambia el mapa de la expedición en curso; no toca el personaje ni guarda nada por su cuenta. Mejor probarlo en una ventana privada.
import type { DungeonScene } from '../engine/DungeonScene';
import { SUBZONES, SUBZONE_ORDER, type SubzoneId } from '../../core/data/subzones';
import { generateDungeon } from '../../core/dungeonGen';
import { noRival } from '../../core/social';
import { getState, set } from '../state/internals';

let quietos = false;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function ve(id: SubzoneId) {
  const ex = getState().expedition; if (!ex) return; quietos = true;
  const dungeon = generateDungeon(Math.floor(Math.random() * 1e9), { subzone: id, wanderer: false });
  set({ screen: 'lobby', dungeon: null }); await espera(120);
  set({ dungeon, screen: 'dungeon', rival: noRival(), merc: null, combat: null, modal: null, tutorial: null, chests: {}, mined: {}, bags: {}, expedition: { ...ex, zone: SUBZONES[id].zone, subzone: id } });
}
export function ponSelector(sc: DungeonScene) {
  document.getElementById('nz-zonas')?.remove();
  const d = document.createElement('div'); d.id = 'nz-zonas'; d.style.cssText = 'position:fixed;right:8px;top:50%;transform:translateY(-50%);z-index:60;display:flex;flex-direction:column;align-items:flex-end;gap:4px;font:14px/1.2 "Cinzel",serif;max-height:76vh';
  const b = (t: string, f: () => void, on = false) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = t; e.style.cssText = `min-height:44px;padding:0 12px;background:${on ? '#e8b33a' : '#121017'};color:${on ? '#1c1206' : '#e8e2d4'};border:1px solid #6b4a12;cursor:pointer;white-space:nowrap`; e.onclick = (x) => { x.stopPropagation(); f(); }; for (const k of ['pointerdown', 'mousedown', 'touchstart'] as const) e.addEventListener(k, (x) => x.stopPropagation()); return e; };
  const lista = document.createElement('div'); lista.style.cssText = 'display:none;grid-template-columns:auto auto;gap:4px;overflow:auto';
  for (const id of SUBZONE_ORDER) lista.append(b(`${SUBZONES[id].index}. ${SUBZONES[id].name}`, () => void ve(id), id === sc.def.subzone));
  const q = b('', () => { quietos = !quietos; pinta(); }), pinta = () => { q.textContent = quietos ? 'Enemigos: quietos' : 'Enemigos: normales'; if (quietos) sc.updateEnemies = () => {}; else delete (sc as Partial<DungeonScene>).updateEnemies; }; pinta(); lista.append(q);
  d.append(b('Zonas', () => { lista.style.display = lista.style.display === 'none' ? 'grid' : 'none'; }), lista); document.body.append(d);
  sc.events.once('shutdown', () => d.remove()); sc.events.once('destroy', () => d.remove());
}
