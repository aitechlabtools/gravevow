// Misiones en partida (13/12, g295): arriba a la derecha bajo los botones, en los tres dispositivos; «+N» en móvil;
// panel al tocar; progreso en vivo; «✓ Misión completada»; botón «☆ Fijar» / «★ Fijada» en la ventana de Misiones; «!» en el mapa.
// Uso: node scripts/misiones-partida-check.cjs   (con `npx vite --port 5173` en marcha)
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:5173/play/';
(async () => {
  const b = await chromium.launch(); const fails = [];
  const ok = (c, m) => { if (!c) fails.push(m); };
  for (const [n, W, H, t] of [['escritorio', 1920, 1080, false], ['tableta', 1180, 820, true], ['movil', 844, 390, true]]) {
    const p = await (await b.newContext({ viewport: { width: W, height: H }, hasTouch: t, isMobile: t })).newPage();
    p.on('pageerror', (e) => fails.push(`${n}: error de página ${e.message}`));
    const tap = async (s) => { await p.waitForSelector(s, { state: 'attached', timeout: 15000 }); await p.$eval(s, (e) => e.click()); await p.waitForTimeout(350); };
    const quests = (l) => p.evaluate((l) => { const g = window.__GRAVEVOW__; const pr = g.getState().profile; g.setState({ profile: { ...pr, quests: l.map(([id, progress, pinned]) => ({ id, progress, claimed: false, accepted: true, pinned })) } }); }, l);
    await p.goto(BASE + '?debug'); await p.evaluate(() => { indexedDB.deleteDatabase('gravevow'); localStorage.clear(); }); await p.reload();
    await tap('[data-testid=btn-play]'); await p.fill('[data-testid=name-input]', 'Veyra'); await tap('[data-testid=class-warrior]'); await tap('[data-testid=btn-create]');
    await p.evaluate(() => { const d = window.__GRAVEVOW__; const pr = d.getState().profile; d.setState({ profile: { ...pr, tutorialDone: true, stats: { ...pr.stats, expeditions: 5 } } }); });
    // Ventana de Misiones: fijar con la chincheta
    await quests([['q_garra_bandits', 2, false]]);
    await tap('[data-testid=tab-quests]'); await tap('[data-testid=quest-q_garra_bandits]');
    ok(/Fijar/.test(await p.textContent('[data-testid=pin-q_garra_bandits]')), `${n}: botón Fijar en Misiones`);
    await tap('[data-testid=pin-q_garra_bandits]');
    ok(await p.evaluate(() => window.__GRAVEVOW__.getState().profile.quests[0].pinned), `${n}: Fijar fija la misión`);
    ok(/★ Fijada/.test(await p.textContent('[data-testid=pin-q_garra_bandits]')), `${n}: el botón pasa a «★ Fijada»`);
    await tap('[data-testid=tab-play]');
    await p.evaluate(async () => { await window.__GRAVEVOW__.actions.enterDungeon('afueras'); }); await p.waitForTimeout(2500);
    // Posición: bajo los botones, alineada a la derecha; nada en la columna izquierda
    const pos = await p.evaluate(() => { const t = document.querySelector('[data-testid=hud-pinned]').getBoundingClientRect(); const bt = document.querySelector('[data-testid=hud-pinned]').parentElement.firstElementChild.getBoundingClientRect(); return { t: [t.top, t.right], b: [bt.bottom, bt.right] }; });
    ok(pos.t[0] >= pos.b[0] && Math.abs(pos.t[1] - pos.b[1]) < 2, `${n}: misiones bajo los botones y alineadas a la derecha ${JSON.stringify(pos)}`);
    ok((await p.$$('.qt-line')).length === 1 && (await p.evaluate(() => Math.min(...[...document.querySelectorAll('.qt-line')].map((e) => e.getBoundingClientRect().height)))) >= 44, `${n}: línea de 44 px`);
    // En vivo y completada
    await p.evaluate(() => { const g = window.__GRAVEVOW__; g.setState({ expedition: { ...g.getState().expedition, kills: { bandit: 3 } } }); }); await p.waitForTimeout(200);
    ok(!!(await p.$('[data-testid=hud-quest-done]')), `${n}: «✓ Misión completada» al cumplirla`);
    // Panel
    await tap('[data-testid=hud-quest-q_garra_bandits]');
    const pr = await p.evaluate(() => { const r = document.querySelector('[data-testid=hud-quest-panel]')?.getBoundingClientRect(); return r && [r.left, r.right, r.bottom]; });
    ok(pr && pr[0] >= 0 && pr[1] <= innerWidthOf(W) && pr[2] <= H, `${n}: el panel se abre dentro de la pantalla ${pr}`);
    if (t) { await p.touchscreen.tap(W / 2, H / 2); await p.waitForTimeout(250); ok(!(await p.$('[data-testid=hud-quest-panel]')), `${n}: el panel se cierra tocando fuera`); }
    // Varias: en móvil una y «+2»
    await p.evaluate(() => { const g = window.__GRAVEVOW__; g.setState({ expedition: { ...g.getState().expedition, kills: {} } }); });
    await quests([['q_garra_bandits', 2, true], ['q_grizk_chalice', 0, true], ['q_orvel_iron', 1, true]]); await p.waitForTimeout(300);
    const lines = (await p.$$('.qt-line')).length;
    if (n === 'movil') { ok(lines === 1 && /\+2/.test(await p.textContent('[data-testid=hud-pinned-more]')), `${n}: una y «+2»`); await tap('[data-testid=hud-pinned-more]'); ok((await p.$$('.qt-line')).length === 3, `${n}: «+2» despliega el resto`); }
    else ok(lines === 3, `${n}: las tres a la vista`);
    // «!» en el mapa sobre los bandidos (misión de caza fijada y sin cumplir)
    await p.waitForTimeout(700);
    ok(await p.evaluate(() => window.__GRAVEVOW__.scene().enemies.some((e) => e.enemyId === 'bandit' && e.qmark && e.qmark.alpha === 1)), `${n}: «!» sobre los bandidos`);
    await p.close();
  }
  console.log(fails.length ? fails.join('\n') : 'Todo bien');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
function innerWidthOf(w) { return w; }
