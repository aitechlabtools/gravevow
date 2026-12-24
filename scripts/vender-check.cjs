// BUG-03 y BUG-04 (24/12): la cesta dice cómo se marca de verdad (tocar el objeto y luego la cesta) y todo lo vendido
// se puede recomprar, también tras cambiar de pestaña. Uso: node scripts/vender-check.cjs http://localhost:5173/play/ [carpeta] [dispositivo de Playwright]
const start = require('./lib/partida.cjs');
const [, , url = 'http://localhost:5173/play/', out, dev] = process.argv;
(async () => {
  const { p, G, T, tap, fail, end, wait } = await start(url, dev, { items: [['leather_scrap', 5], ['health_potion', 2], ['water', 3], ['iron_ore', 2], ['bone_dust', 2], ['scrap_metal', 4], ['leather_hood', 1]] });
  const shot = (n) => out && p.screenshot({ path: `${out}/vender-${(dev || 'pc').replace(/\W+/g, '-')}-${n}.png` });
  const n = (id) => p.$$eval(`[data-testid^="${id}"]`, (l) => l.length);
  const cell = (i) => T(`slot-backpack-${i}`);
  await tap(T('tab-merchants')); await tap(T('vendor-nira')); await tap(T('vendor-view-sell')); await wait(500);
  if (!/Toca un objeto y luego toca aquí/.test(await p.textContent(T('sell-drop')))) fail('la cesta no explica los dos toques');
  await shot('1-vacia');
  // Dos toques: el objeto y la cesta
  await tap(cell(0)); await wait(350); if (await n('sale-row')) fail('un toque ya marca');
  await tap(T('sell-drop')); await wait(300); if ((await p.$$(T('sale-row'))).length !== 1) fail('tocar la cesta no marca lo elegido');
  // Quitar de la cesta con otro objeto elegido no lo mete de paso
  await tap(cell(3)); await wait(350); await tap(T('sale-remove')); await wait(300);
  const left = (await p.$$(T('sale-row'))).length; if (left) fail(`al quitar de la cesta quedan ${left}`);
  // Vender todo: sale entero en «Recomprar» y sigue ahí al ir a la Tienda y volver
  await tap(T('mark-all')); await wait(300); const sold = (await p.$$(T('sale-row'))).length;
  await tap(T('btn-sell-marked')); await wait(300); await tap(T('btn-confirm-sell')); await wait(500);
  if ((await n('buyback-')) !== sold) fail(`vendidos ${sold} y se pueden recomprar ${await n('buyback-')}`);
  const see = await G(() => { const a = document.querySelector('[data-testid=buyback-0]').getBoundingClientRect(), b = document.querySelector('[data-testid=sell-drop]').getBoundingClientRect(); return a.bottom <= b.bottom + 1; });
  if (!see) fail('recién vendido, «Recomprar» no se ve sin desplazarse');
  await wait(700); await shot('2-recomprar');
  await tap(T('vendor-view-shop')); await wait(300); await tap(T('vendor-view-sell')); await wait(400);
  if ((await n('buyback-')) !== sold) fail('se pierde al cambiar de pestaña');
  const h = await p.$eval(T('buyback-0'), (e) => e.getBoundingClientRect().height); if (h < 43.5) fail(`botón de ${h} px`);
  const before = await G(() => window.__GRAVEVOW__.getState().profile.backpack.filter(Boolean).length);
  for (let i = 0; i < sold; i++) { await tap(T('buyback-0')); await wait(150); }
  if (await n('buyback-')) fail('no se pudo recomprar todo'); if ((await G(() => window.__GRAVEVOW__.getState().profile.backpack.filter(Boolean).length)) <= before) fail('no vuelve a la mochila');
  await end(`vender y recomprar (${sold}):`);
})().catch((e) => { console.log('FALLO:', e.message.split('\n').slice(0, 3).join(' ')); process.exit(1); });
