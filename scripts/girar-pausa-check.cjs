// BUG-12 (24/12): con el móvil en vertical la bajada se para de verdad (reloj, enemigos y combate) y sigue igual al volver.
// Uso: node scripts/girar-pausa-check.cjs http://localhost:5173/play/ [carpeta] [dispositivo de Playwright, en horizontal]
const start = require('./lib/partida.cjs');
const [, , url = 'http://localhost:5173/play/', out, dev = 'iPhone 14 landscape'] = process.argv;
(async () => {
  const { p, G, T, tap, fail, descend, myTurn, end, wait } = await start(url, dev, { level: 30, items: [['health_potion', 3]] });
  const v = p.viewportSize();
  const gira = async (vertical) => { await p.setViewportSize(vertical ? { width: Math.min(v.width, v.height), height: Math.max(v.width, v.height) } : v); await wait(400); if (!!(await p.$(T('rotate-notice'))) !== vertical) fail(vertical ? 'no sale el aviso de girar' : 'el aviso no se va'); };
  const reloj = async () => { const [m, s] = (await p.textContent(T('hud-timer'))).match(/(\d+):(\d+)/).slice(1).map(Number); return m * 60 + s; };
  await descend(); await wait(1500);
  const a = await reloj(); await gira(true); if (out) await p.screenshot({ path: `${out}/girar.png` });
  await wait(8000); await gira(false); const b = await reloj();
  if (a - b > 2) fail(`8 s en vertical han costado ${a - b} s`);
  await wait(4000); const c = await reloj(); if (b - c < 3) fail(`al volver, el reloj no sigue (${b - c} s en 4 s)`);
  // En combate: con el aviso puesto, nadie ataca
  await G(() => { const g = window.__GRAVEVOW__, e = g.scene().enemies.find((x) => !x.dead); g.actions.startCombat('pve', e.id, 'skeleton'); /* no el que toque: el jefe puede matarte de un golpe */ });
  await myTurn(); await tap(T('act-attack')); await wait(150); await gira(true);
  const st = () => G(() => { const k = window.__GRAVEVOW__.getState().combat?.state; return k && JSON.stringify([k.step, k.combatants.map((x) => x.hp)]); });
  const x = await st(); await wait(4000); if ((await st()) !== x) fail('el combate avanza con el aviso puesto');
  await gira(false); await wait(500);
  if (!(await G(() => window.__GRAVEVOW__.getState().combat?.state.outcome))) await myTurn().catch(async () => { if (!(await G(() => window.__GRAVEVOW__.getState().combat?.state.outcome))) fail('el combate no sigue al volver'); });
  await end(`girar el móvil (antes ${a} s, después ${b} s):`);
})().catch((e) => { console.log('FALLO:', e.message.split('\n')[0]); process.exit(1); });
