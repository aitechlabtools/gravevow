// BUG-05 (24/12): menú de acciones con dos cuervos muertos juntos y un cofre al lado. Con cuchillo, una línea «×2» que los hace seguidos desde
// el más cercano; sin él, los cuervos no estorban para abrir el cofre. Uso: node scripts/menu-acciones-check.cjs http://localhost:5173/play/ [carpeta] [dispositivo de Playwright]
const start = require('./lib/partida.cjs');
const [, , url = 'http://localhost:5173/play/', out, dev] = process.argv;
(async () => {
  const { p, G, T, tap, fail, descend, end, touch, wait } = await start(url, dev, { level: 10, patch: { crafts: { skin: { level: 5, xp: 0 } } } });
  await descend();
  // Un cofre alcanzable, sin nadie cerca, y dos cuervos tendidos a su lado
  await G(() => { const s = window.__GRAVEVOW__.scene(); s.enemies.forEach((e) => { e.aggro = 0; });
    const c = s.chests.find((x) => !x.opened); c.table = 'common'; // sin cerradura
    const lib = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => [c.x + a, c.y + b]).find(([x, y]) => s.walkableTile(x, y));
    const [a, b] = s.enemies.filter((e) => !e.dead); s.debugTeleport(...lib);
    [[a, 0.2], [b, 0.6]].forEach(([e, k]) => { e.dead = true; e.enemyId = 'carrion_crow'; e.tex = 'carrion_crow'; e.x = s.player.x + k * 0.9; e.y = s.player.y + k * 0.5; s.layCorpse(e); }); window.__ids = [a.id, b.id]; c.img.setTexture('chest_common'); });
  const pon = (cuchillo) => G((k) => { const g = window.__GRAVEVOW__, e = g.getState().expedition; g.setState({ modal: null, expedition: { ...e, backpack: e.backpack.map((_, i) => (k && i === 0 ? { uid: 'cu', itemId: 'skinning_knife', qty: 1 } : null)) } }); }, cuchillo);
  const usa = async () => { await wait(400); if (touch) await tap(T('touch-action')); else await p.keyboard.press('e'); await wait(400); };
  const lineas = () => p.$$eval('[data-testid^=interact-]:not([data-testid=interact-menu]):not([data-testid=interact-cancel])', (l) => l.map((e) => e.textContent));
  const shot = (n) => out && p.screenshot({ path: `${out}/acciones-${dev ? dev.replace(/\W+/g, '-') : 'pc'}-${n}.png` });
  const hechos = () => G(() => window.__ids.map((i) => !!window.__GRAVEVOW__.getState().mined[i]));
  const dentro = async (sel) => { const e = await p.$(sel); if (!e) { await shot('sin'); return fail('no sale ' + sel); } const b = await e.boundingBox(), v = p.viewportSize(); if (b.x < 0 || b.y < 0 || b.x + b.width > v.width || b.y + b.height > v.height) fail(`${sel} se sale: ${JSON.stringify(b)}`); return b; };
  // Con cuchillo: una línea ×2 y el baúl. Tocar fuera cierra sin hacer nada
  await pon(true); await wait(400); await shot('0-aviso'); await usa(); if (touch && !(await p.$(T('interact-menu')))) await usa(); // el primer toque pasa a pantalla completa
  const con = await lineas(); await shot('1-menu'); await dentro(T('interact-menu'));
  if (con.length !== 2 || !con.some((l) => /^Desollar ×2\d?$/.test(l)) || !con.some((l) => /^Abrir\d?$/.test(l))) fail('con cuchillo: ' + JSON.stringify(con));
  for (const b of await p.$$('[data-testid^=interact-]:not([data-testid=interact-menu])')) if ((await b.boundingBox()).height < 44) fail('botón de menos de 44 px');
  if (touch) { // la ✕ cancela y queda separada de los botones
    const x = await dentro(T('interact-cancel')), u = await (await p.$(T('interact-1'))).boundingBox(); if (x.x - (u.x + u.width) < 16 || x.width < 44) fail('la ✕ está muy pegada'); await tap(T('interact-cancel')); await wait(300); if (await p.$(T('interact-menu'))) fail('la ✕ no cancela'); await usa(); await wait(100); }
  await (touch ? p.touchscreen.tap(20, p.viewportSize().height - 20) : p.mouse.click(20, p.viewportSize().height - 20)); await wait(300); if (await p.$(T('interact-menu'))) fail('tocar fuera no cierra el menú');
  // Los dos seguidos con una pulsación: 1/2 y 2/2, empezando por el más cercano
  await usa(); await tap(T('interact-' + con.findIndex((l) => /^Desollar/.test(l)))); await wait(1200);
  if ((await p.textContent(T('channel-of'))) !== '1/2' || !/^Desollando/.test((await p.textContent(T('hud-channel'))))) fail('la barra no dice «Desollando 1/2»'); await dentro(T('hud-channel')); await shot('2-barra');
  await p.waitForFunction(() => window.__GRAVEVOW__.getState().mined[window.__ids[0]], null, { timeout: 8000 }); await wait(500);
  if ((await hechos())[1]) fail('desuella los dos a la vez'); if ((await p.textContent(T('channel-of')).catch(() => '')) !== '2/2') fail('no sigue con el segundo');
  // Moverse interrumpe la tanda
  await G(() => { const s = window.__GRAVEVOW__.scene(); const [x, y] = window.__sitio = [Math.floor(s.player.x), Math.floor(s.player.y)]; s.path = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => s.walkableTile(a, b)).slice(0, 1); }); await wait(400);
  if (await p.$(T('hud-channel'))) fail('moverse no interrumpe'); await wait(3500); if ((await hechos())[1]) fail('sigue aunque te hayas movido'); await G(() => window.__GRAVEVOW__.scene().debugTeleport(...window.__sitio)); await wait(400);
  // Queda uno: con una sola línea de cada cosa, y se puede acabar
  await usa(); const uno = await lineas(); if (!uno.some((l) => /^Desollar\d?$/.test(l))) fail('queda uno: ' + JSON.stringify(uno)); await tap(T('interact-' + uno.findIndex((l) => /^Desollar/.test(l)))); await wait(4500); if (!(await hechos())[1]) fail('no se acaba el segundo');
  // Sin cuchillo no estorban para abrir el cofre; lejos de él, dice qué hace falta
  await G(() => { const s = window.__GRAVEVOW__.scene(); s.enemies.filter((e) => !e.dead).slice(0, 2).forEach((e, i) => { e.dead = true; e.enemyId = 'carrion_crow'; e.x = s.player.x + 0.1 + i * 0.3; e.y = s.player.y + 0.1 + i * 0.3; s.layCorpse(e); }); });
  await pon(false); const una = await G(() => window.__GRAVEVOW__.scene().interactables().map((x) => x.label)); if (una.length !== 1 || !/Abrir/.test(una[0])) fail('sin cuchillo: ' + JSON.stringify(una)); await wait(400); await shot('3-una');
  const falta = await G(() => { const s = window.__GRAVEVOW__.scene(); s.chests.forEach((c) => { c.antes = c.x; c.x = -9; }); return s.interactables().map((x) => x.name); }); if (falta[0] !== 'Necesitas un cuchillo') fail('no dice qué falta: ' + JSON.stringify(falta)); await wait(400); await shot('4-falta');
  // Muchas cosas a la vez: cabe en pantalla
  await pon(true); await G(() => { const s = window.__GRAVEVOW__.scene(), g = window.__GRAVEVOW__; s.chests.forEach((c) => { c.x = c.antes; }); const t = [Math.floor(s.player.x), Math.floor(s.player.y)]; g.setState({ bags: { a: { id: 'a', x: t[0], y: t[1], grid: [], label: 'Saco del combate' }, b: { id: 'b', x: t[0], y: t[1], grid: [], label: 'Pertenencias de Iskra' } } }); s.portal.x = t[0]; s.portal.y = t[1]; });
  await usa(); const cinco = await lineas(); await shot('5-cinco'); await dentro(T('interact-menu')); if (cinco.length !== 5 || !cinco.some((l) => /Pertenencias de Iskra/.test(l))) fail('esperaba 5: ' + JSON.stringify(cinco));
  await end(`menú de acciones ${JSON.stringify(con)}:`);
})().catch((e) => { console.log('FALLO:', e.message.split('\n').slice(0, 3).join(' ')); process.exit(1); });
