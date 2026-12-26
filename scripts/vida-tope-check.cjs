// Vida que no se puede curar (25/12): el aviso dice la parte que lo impide, no se gasta la poción y la barra la marca con rayado.
// Uso: node scripts/vida-tope-check.cjs http://localhost:5173/play/ [carpeta] [dispositivo de Playwright]
const start = require('./lib/partida.cjs');
const url = process.argv[2] || 'http://localhost:5173/play/', out = process.argv[3], dev = process.argv[4];
(async () => {
  const { p, G, T, tap, fail, descend, myTurn, end, wait } = await start(url, dev, { items: [['health_potion', 3]], level: 19 });
  const shot = (n) => out && p.screenshot({ path: `${out}/${dev ? dev.replace(/\W+/g, '-') : 'pc'}-${n}.png` });
  const share = (id) => G((i) => { const r = document.querySelector(`[data-testid=${i}]`), l = r.querySelector('.bar-locked'); if (!l) return 0; const b = l.parentElement, f = b.firstElementChild.getBoundingClientRect(), x = l.getBoundingClientRect(); return { pct: Math.round((x.width / b.clientWidth) * 100), over: Math.round(f.right - x.left) }; }, id);
  const last = () => G(() => window.__GRAVEVOW__.getState().invError ?? '');
  await descend(); await wait(1200);
  if (await share('hud-hp')) fail('sano, y la barra sale rayada');
  await G(() => window.__GRAVEVOW__.actions.drinkPotion()); if ((await last()) !== 'Ya tienes la vida al máximo.') fail('aviso con la vida entera: ' + (await last()));
  await G(() => { const g = window.__GRAVEVOW__, e = g.getState().expedition, b = structuredClone(e.body); b.parts.legL.hp = 0; b.parts.armR.hp = 0; g.setState({ expedition: { ...e, body: b, hp: Object.values(b.parts).reduce((n, x) => n + x.hp, 0) }, toasts: [], miniQueue: [] }); });
  await wait(600);
  const a = await share('hud-hp'); if (Math.abs(a.pct - 25) > 2 || a.over > 2) fail('rayado de la mazmorra: ' + JSON.stringify(a));
  await shot('mazmorra');
  await G(() => window.__GRAVEVOW__.actions.drinkPotion());
  if (!/brazo derecho y la pierna izquierda inutilizados. Necesitan cirugía/.test(await last())) fail('el aviso no dice qué lo impide: ' + (await last()));
  if ((await G(() => window.__GRAVEVOW__.getState().expedition.backpack.find((x) => x?.itemId === 'health_potion').qty)) !== 3) fail('gastó la poción');
  await G(() => window.__GRAVEVOW__.setState({ toasts: [], invError: null }));
  await G(() => window.__GRAVEVOW__.actions.startCombat('pve', 'e_a', 'bandit')); await myTurn(); await wait(500);
  const c = await share('hp-player'); if (Math.abs(c.pct - 25) > 2 || c.over > 2) fail('rayado del combate: ' + JSON.stringify(c));
  await shot('combate');
  // En combate tampoco se gasta (g429): ni la poción ni el turno
  await G(() => { const g = window.__GRAVEVOW__, cb = g.getState().combat, st = structuredClone(cb.state), me = st.combatants.find((x) => x.id === 'player'), full = structuredClone(window.__full = me.body); const sh = { head: 0.1, thorax: 0.25, abdomen: 0.15, armL: 0.1, legR: 0.15 }; for (const r in sh) { full.parts[r].hp = Math.ceil(full.total * sh[r]); full.parts[r].bleed = 0; } me.body = full; me.hp = Object.values(full.parts).reduce((n, x) => n + x.hp, 0); g.setState({ combat: { ...cb, state: st }, toasts: [], invError: null }); });
  await tap(T('act-bag')); await wait(300); const P = T('use-health_potion');
  if ((await p.getAttribute(P, 'aria-disabled')) !== 'true') fail('en combate la poción debería salir apagada');
  if (!/inutilizados. Necesitan cirugía/.test(await p.textContent(T('entry-info')))) fail('en combate la ficha no dice por qué');
  await p.$eval(P, (e) => e.click()); await wait(400);
  if ((await G(() => window.__GRAVEVOW__.getState().expedition.backpack.find((x) => x?.itemId === 'health_potion').qty)) !== 3) fail('en combate gastó la poción');
  await shot('combate-aviso'); await tap(T('btn-menu-back'));
  await myTurn();
  await end();
})().catch((e) => { console.log('FALLO:', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
