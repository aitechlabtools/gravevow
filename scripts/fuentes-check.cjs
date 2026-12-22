// Bloque 2, fase 4: materias nuevas en las tiendas, planos en Brand con reputación (comprar = aprender) y resumen.
// Uso: node scripts/fuentes-check.cjs http://localhost:5173/play/ salida [dispositivo]
const { leaveSummary, summaryPage } = require('./lib/summary.cjs');
const traer = require('./tienda-ayuda.cjs');
const { chromium, devices } = require('playwright');
const [,, url = 'http://localhost:5173/play/', out = 'fuentes', dev] = process.argv;
// 21/12: en el móvil, la ficha de la tienda se cierra con Escape si no hay botón de cerrar a mano
const closeCard = async (p) => { const c = await p.$('[data-testid=shop-card-close]'); if (c) await c.tap().catch(() => c.click()); else if (await p.$('[data-testid=item-sheet].open')) await p.click('[data-testid=item-sheet].open [aria-label="Cerrar la ficha"]'); await p.waitForTimeout(350); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext(dev ? devices[dev] : { viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const tap = (sel) => dev ? p.tap(sel) : p.click(sel);
  const fail = (m) => { console.log('FALLO:', m); process.exitCode = 1; };
  const G = (fn, arg) => p.evaluate(fn, arg);
  const small = async (sel, what) => { const bb = await (await p.$(sel))?.boundingBox(); if (!bb) fail('no está: ' + what); else if (dev && bb.height < 43.5) fail(what + ' menor de 44 px: ' + bb.height); };
  const wide = async (where) => { const w = await G(() => document.documentElement.scrollWidth - window.innerWidth); if (w > 1) fail(where + ': se sale de la pantalla por ' + w + ' px'); };

  await p.goto(url + '?debug'); await tap('[data-testid=btn-play]');
  await p.fill('[data-testid=name-input]', 'Aldric'); await tap('[data-testid=btn-create]'); 
  await G(() => { const g = window.__GRAVEVOW__, pr = g.getState().profile;
    pr.tutorialSeen.dungeon = true; pr.tutorialDone = true;
    g.setState({ profile: { ...pr, character: { ...pr.character, level: 15 } /* 21/12: con todos los mercaderes presentados */, gold: 5000, reputation: { ...pr.reputation, brand: 400 } } }); });
  await tap('[data-testid=tab-merchants]'); // Garth vende harina; Orik, madera (21/12)
  await p.waitForSelector('[data-testid=vendor-garth]'); await tap('[data-testid=vendor-garth]');
  await traer(p, 'flour'); await p.waitForSelector('[data-testid=shop-row-flour]'); await small('[data-testid=shop-row-flour]', 'Fila de la harina');
  await tap('[data-testid=shop-row-flour]'); if (/iPhone|Pixel|Galaxy/.test(dev || '')) await p.dblclick('[data-testid=shop-row-flour]'); /* 21/12: en el móvil la ficha se abre con doble toque */ await tap('[data-testid=buy-flour]'); await closeCard(p);
  await tap('[data-testid=vendor-back]');
  await tap('[data-testid=vendor-orik]'); await traer(p, 'old_wood'); await p.waitForSelector('[data-testid=shop-row-old_wood]');
  await tap('[data-testid=shop-row-old_wood]'); if (/iPhone|Pixel|Galaxy/.test(dev || '')) await p.dblclick('[data-testid=shop-row-old_wood]'); await tap('[data-testid=buy-old_wood]'); await closeCard(p);
  const has = await G(() => { const pr = window.__GRAVEVOW__.getState().profile; const all = [...pr.backpack, ...pr.stash]; return ['flour', 'old_wood'].map((id) => all.some((x) => x && x.itemId === id)); });
  if (!has[0] || !has[1]) fail('no se compraron harina y madera: ' + has);
  await tap('[data-testid=vendor-back]');

  // Brand: plano raro con reputación «De confianza»; 21/12: comprarlo NO lo aprende: llega como objeto
  await tap('[data-testid=vendor-brand]'); await traer(p, 'bp_tempered_sword'); await p.waitForSelector('[data-testid=shop-row-bp_tempered_sword]');
  await p.$eval('[data-testid=shop-row-bp_tempered_sword]', (e) => e.scrollIntoView({ block: 'center' }));
  await small('[data-testid=shop-row-bp_tempered_sword]', 'Fila del plano');
  await wide('Tienda de Brand');
  await p.screenshot({ path: out + '-brand.png' });
  await tap('[data-testid=shop-row-bp_tempered_sword]'); if (/iPhone|Pixel|Galaxy/.test(dev || '')) await p.dblclick('[data-testid=shop-row-bp_tempered_sword]'); await tap('[data-testid=buy-bp_tempered_sword]'); await closeCard(p);
  const st = await G(() => { const pr = window.__GRAVEVOW__.getState().profile; return { known: (pr.blueprints || []).includes('bp_tempered_sword'), left: [...pr.backpack, ...pr.stash].some((x) => x && x.itemId === 'bp_tempered_sword') }; });
  if (st.known || !st.left) fail('el plano comprado debía llegar como objeto, sin aprender: ' + JSON.stringify(st));
  await tap('[data-testid=vendor-back]');
  // 21/12: se aprende a mano desde su casilla («Aprender»)
  const learned = await G(() => { const g = window.__GRAVEVOW__, pr = g.getState().profile;
    for (const c of ['backpack', 'stash']) { const i = pr[c].findIndex((x) => x && x.itemId === 'bp_tempered_sword'); if (i >= 0) { g.actions.learnBlueprint({ kind: 'grid', container: c, index: i }); break; } }
    const q = g.getState().profile; return { known: (q.blueprints || []).includes('bp_tempered_sword'), left: [...q.backpack, ...q.stash].some((x) => x && x.itemId === 'bp_tempered_sword') }; });
  if (!learned.known || learned.left) fail('«Aprender» no aprendió el plano: ' + JSON.stringify(learned));

  console.log(dev || 'escritorio', 'errores', errs.length ? errs : 'ninguno');
  if (errs.length) process.exitCode = 1;
  await b.close();
})();
