// 13/11: destruir en el Desguace de Orik (11/12: botón rojo abajo, ventana de confirmación, candado),
// dividir montones con el selector común y dar parte de un montón al aliado, y cuerpo del aliado caído.
// Uso: node scripts/destruir-check.cjs http://localhost:5173/play/ salida [dispositivo]
const { chromium, devices } = require('playwright');
const fs = require('fs');
const [,, url = 'http://localhost:5173/play/', out = 'destruir', dev] = process.argv;
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext(dev ? devices[dev] : { viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const tap = (sel) => dev ? p.tap(sel) : p.click(sel);
  let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLO ') + m); if (!c) { bad++; process.exitCode = 1; } };
  const G = (fn, arg) => p.evaluate(fn, arg);
  const tall = async (sel, what) => { const bb = await (await p.$(sel))?.boundingBox(); ok(!!bb && (!dev || bb.height >= 43.5), `${what} de 44 px o más (${bb && Math.round(bb.height)})`); };
  const count = (id) => G((id) => { const pr = window.__GRAVEVOW__.getState().profile; return [...pr.stash].filter((x) => x && x.itemId === id && !String(x.uid).startsWith('cover')).reduce((t, x) => t + x.qty, 0); }, id);
  const at = (id) => G((id) => window.__GRAVEVOW__.getState().profile.stash.findIndex((x) => x && x.itemId === id), id);

  await p.goto(url + '?debug'); await tap('[data-testid=btn-play]');
  await p.fill('[data-testid=name-input]', 'Aldric'); await tap('[data-testid=btn-create]');
  await G(() => { const g = window.__GRAVEVOW__, pr = g.getState().profile;
    pr.tutorialSeen.dungeon = true; pr.tutorialDone = true;
    const st = pr.stash.map(() => null); let k = 0; const put = (itemId, qty, extra) => { st[k] = { uid: 'd' + k, itemId, qty, ...extra }; k++; };
    put('recruit_sword', 1); put('health_potion', 5); put('belzar_chain', 1, { rarity: 'legendary' }); put('iron_ore', 6);
    g.setState({ profile: { ...pr, stash: st, character: { ...pr.character, level: 12 } } }); });

  // ── 1. Dividir con el selector común (Intendencia) ──
  await tap('[data-testid=tab-stash]');
  if (await p.$('[data-testid=alijo-seg] [data-testid=seg-storage]')) await tap('[data-testid=alijo-seg] [data-testid=seg-storage]');
  await p.waitForSelector(`[data-testid=slot-stash-${await at('iron_ore')}]`);
  // con ratón, las acciones del objeto salen con el botón derecho
  if (dev) await tap(`[data-testid=slot-stash-${await at('iron_ore')}]`); else await p.click(`[data-testid=slot-stash-${await at('iron_ore')}]`, { button: 'right' });
  await tap('[data-testid=act-split-stack]');
  // 01/12: dividir usa la ventana mínima (icono con la cantidad, barra y OK)
  await p.waitForSelector('[data-testid=split-picker]');
  await p.fill('[data-testid=split-range]', '1');
  ok((await p.textContent('[data-testid=split-n]')).trim() === '1', 'la barra elige la cantidad');
  await p.screenshot({ path: `${out}/dividir.png` });
  await tap('[data-testid=split-ok]');
  const piles = await G(() => window.__GRAVEVOW__.getState().profile.stash.filter((x) => x && x.itemId === 'iron_ore').map((x) => x.qty).sort());
  ok(JSON.stringify(piles) === '[1,5]', `dividir separa 1 de 6 sin crear ni perder: ${piles}`);
  ok(!(await p.$('[data-testid=act-destroy]')), 'en la Intendencia no hay botón de destruir');

  // ── 2. Destruir en el Desguace de Orik (11/12: dos botones abajo y ventana de confirmación) ──
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await tap('[data-testid=tab-merchants]'); await p.waitForSelector('[data-testid=vendor-orik]'); await tap('[data-testid=vendor-orik]');
  await tap('[data-testid=vendor-view-scrap]');
  ok(!(await p.$('[data-testid=orik-mode-destroy]')), 'ya no hay «Destruir» en la barra de arriba');
  ok((await p.getAttribute('[data-testid=mark-none]', 'aria-label')) === 'Vaciar selección', 'la papelera se llama «Vaciar selección»');
  ok(await p.$eval('[data-testid=destroy-go]', (e) => e.disabled) && await p.$eval('[data-testid=scrap-go]', (e) => e.disabled), 'sin selección, Destruir y Desguazar desactivados');
  const markStash = (id) => G((id) => { const i = window.__GRAVEVOW__.getState().profile.stash.findIndex((x) => x && x.itemId === id); window.dispatchEvent(new CustomEvent('cr-drop-sell', { detail: { kind: 'grid', container: 'stash', index: i } })); }, id);
  // Recluta: se puede marcar (solo destruir) y Desguazar sigue desactivado
  await markStash('recruit_sword'); await p.waitForTimeout(200);
  ok(!!(await p.$('[data-testid=row-destroy-only]')), 'el equipo de recluta sale como «Solo destruir»');
  ok(await p.$eval('[data-testid=scrap-go]', (e) => e.disabled), 'Desguazar desactivado si nada se puede desguazar');
  await tall('[data-testid=destroy-go]', 'Destruir');
  const db = await (await p.$('[data-testid=destroy-go]')).boundingBox(), sb = await (await p.$('[data-testid=scrap-go]')).boundingBox();
  ok(Math.abs(db.height - sb.height) < 1 && Math.abs(db.y - sb.y) < 1 && sb.x - (db.x + db.width) >= 12, 'los dos botones en la misma fila, mismo alto y separados');
  // La ventana no se salta: Cancelar, ✕, Escape y tocar fuera no destruyen
  for (const how of ['cancel', 'x', 'esc', 'fuera']) {
    await tap('[data-testid=destroy-go]'); await p.waitForSelector('[data-testid=confirm-destroy]');
    if (how === 'cancel') await tap('[data-testid=destroy-cancel]');
    if (how === 'x') await tap('[data-testid=destroy-x]');
    if (how === 'esc') await p.keyboard.press('Escape');
    if (how === 'fuera') { const bb = await p.$eval('[data-testid=confirm-destroy]', (e) => { const r = e.getBoundingClientRect(); const pan = e.firstElementChild.getBoundingClientRect(); return [Math.round((r.left + pan.left) / 2), Math.round(r.top + r.height / 2)]; }); if (dev) await p.touchscreen.tap(bb[0], bb[1]); else await p.mouse.click(bb[0], bb[1]); }
    await p.waitForTimeout(250);
    ok(await count('recruit_sword') === 1 && !(await p.$('[data-testid=confirm-destroy]')), `cerrar con ${how} no destruye`);
  }
  await tap('[data-testid=destroy-go]'); await p.waitForSelector('[data-testid=confirm-destroy]');
  ok(await p.evaluate(() => document.activeElement?.getAttribute('data-testid')) === 'destroy-cancel', 'el foco empieza en Cancelar');
  await p.screenshot({ path: `${out}/destruir.png` });
  await tap('[data-testid=btn-confirm-destroy]');
  ok(await count('recruit_sword') === 0, 'confirmando, el equipo de recluta se destruye');
  // Lo valioso: aviso destacado en la ventana
  await markStash('belzar_chain'); await p.waitForTimeout(200);
  await tap('[data-testid=destroy-go]'); await p.waitForSelector('[data-testid=confirm-destroy]');
  ok(!!(await p.$('[data-testid=destroy-warning]')), 'lo valioso sale con un aviso destacado');
  await tap('[data-testid=btn-confirm-destroy]');
  ok(await count('belzar_chain') === 0, 'y se destruye al confirmar');
  // Con candado no se puede marcar ni destruir
  await G(() => { const g = window.__GRAVEVOW__, pr = g.getState().profile; g.setState({ profile: { ...pr, stash: pr.stash.map((x) => (x && x.itemId === 'health_potion' ? { ...x, locked: true } : x)) } }); });
  await markStash('health_potion'); await p.waitForTimeout(200);
  ok(!(await p.$('[data-testid=work-row]')), 'lo protegido con candado no se marca para destruir');
  ok((await count('health_potion')) === 5, 'y sigue ahí');
  ok((await G(() => document.documentElement.scrollWidth - innerWidth)) <= 1, 'no se sale de la pantalla');

  // ── 3. Dar parte de un montón a Kael y su cuerpo al caer ──
  await G(async () => { const D = window.__GRAVEVOW__; D.dev.forceKael = true; await D.actions.enterDungeon('afueras'); });
  await p.waitForTimeout(1500);
  await G(() => { const D = window.__GRAVEVOW__; D.setState({ rival: { ...D.getState().rival, disposition: 'allied' } });
    const g = Array.from({ length: 12 }, () => null); g[0] = { uid: 'pp', itemId: 'health_potion', qty: 4 }; g[1] = { uid: 'ax', itemId: 'chain_axe', qty: 1, rarity: 'epic' };
    D.setState({ chests: { ...D.getState().chests, prueba: g } }); D.actions.openChest('prueba', 'common', true); });
  await p.waitForSelector('[data-testid=loot-modal]');
  const shareOn = await G(() => window.__GRAVEVOW__.getState().modal?.session?.shareAsked);
  if (!shareOn) await G(() => { const D = window.__GRAVEVOW__; const m = D.getState().modal; D.setState({ modal: { ...m, session: { ...m.session, shareAsked: true } } }); });
  await tap('[data-testid=loot-modal] [data-testid=slot-loot-0]');
  await p.waitForSelector('[data-testid=qty-picker]');
  await p.fill('[data-testid=split-range]', '2'); await tap('[data-testid=btn-give]');
  const after = await G(() => { const s = window.__GRAVEVOW__.getState(); return { chest: s.chests.prueba.filter(Boolean).map((x) => x.itemId + 'x' + x.qty), given: s.modal.session.given }; });
  ok(after.chest.includes('health_potionx2') && after.given.filter((x) => x === 'health_potion').length === 2, `dar 2 de 4: ${JSON.stringify(after)}`);
  await p.screenshot({ path: `${out}/dar.png` });
  await tap('[data-testid=btn-close-loot]');
  const bagItems = await G(() => window.__GRAVEVOW__.getState().rival.bagItemIds);
  // Kael cae en un combate a tu lado
  await G(() => window.__GRAVEVOW__.actions.startCombat('pve', 'e_bandit', 'bandit'));
  await p.waitForSelector('[data-testid=combat]', { timeout: 8000 }).catch(() => {});
  const bags0 = await G(() => Object.keys(window.__GRAVEVOW__.getState().bags).length);
  await G(() => { const D = window.__GRAVEVOW__; const c = D.getState().combat; const r = c.state.combatants.find((x) => x.id === 'rival');
    for (const x of c.state.combatants) if (x.side === 'B') x.hp = 1;
    if (r) { r.hp = 0; r.potions = 0; } D.setState({ combat: { ...c } }); });
  for (let k = 0; k < 20 && !(await G(() => window.__GRAVEVOW__.getState().combat?.state.outcome)); k++) {
    if (await p.$('[data-testid=act-attack]:not([disabled])')) await tap('[data-testid=act-attack]');
    await p.waitForTimeout(500);
  }
  const res = await G(() => { const s = window.__GRAVEVOW__.getState(); const bodies = Object.values(s.bags).filter((x) => /^Cuerpo de/.test(x.label));
    return { outcome: s.combat?.state.outcome, disp: s.rival.disposition, left: s.rival.bagItemIds.length, bodies: bodies.map((x) => x.grid.filter(Boolean).map((i) => i.itemId + 'x' + i.qty)) }; });
  ok(res.disp === 'dead' && res.bodies.length === 1, `Kael cae y deja un cuerpo: ${JSON.stringify(res)} (antes llevaba ${bagItems})`);
  ok(res.bodies[0]?.some((x) => x.startsWith('health_potion')) && res.left === 0, 'el cuerpo guarda lo que le diste y él queda vacío (sin duplicar)');
  await G(() => window.__GRAVEVOW__.actions.closeCombat()); await p.waitForTimeout(600);
  const bodies2 = await G(() => Object.values(window.__GRAVEVOW__.getState().bags).filter((x) => /^Cuerpo de/.test(x.label)).length);
  ok(bodies2 === 1, 'cerrar el combate no crea un segundo cuerpo');
  await p.screenshot({ path: `${out}/cuerpo.png` });

  ok(!errs.length, 'sin errores en la página: ' + errs.join(' | '));
  console.log(bad ? `${bad} fallos` : 'Todo bien');
  await b.close();
})().catch((e) => { console.error('FALLO', e); process.exit(1); });
