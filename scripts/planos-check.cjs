// 21/12: los planos llegan como objetos y se aprenden desde su ficha («Aprender»). Uso: node scripts/planos-check.cjs
const { chromium, devices } = require('playwright'); const DEV = process.argv[2];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(DEV ? devices[DEV] : { viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('gv-consent', '{"analytics":false}'); } catch {} });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const G = (fn, a) => p.evaluate(fn, a); let ok = true; const chk = (c, m) => { console.log((c ? 'ok · ' : 'FALLO: ') + m); if (!c) ok = false; };
  await p.goto('http://localhost:5173/play/?debug'); await p.click('[data-testid=btn-play]');
  await p.fill('[data-testid=name-input]', 'Aldo'); await p.click('[data-testid=btn-create]');
  await G(() => window.__GRAVEVOW__.actions.closeModal());
  // Extraer con un plano en la mochila
  await G(() => window.__GRAVEVOW__.actions.enterDungeon('afueras')); await p.waitForTimeout(1200);
  await G(() => { const g = window.__GRAVEVOW__, e = g.getState().expedition; const bp = [...e.backpack]; const i = bp.findIndex((x) => !x); bp[i] = { uid: 'bpx', itemId: 'bp_tempered_sword', qty: 1 }; g.setState({ expedition: { ...e, backpack: bp } }); });
  await G(() => window.__GRAVEVOW__.actions.finishExpedition('extracted')); await p.waitForTimeout(800);
  chk(!(await p.$('[data-testid=blueprints-note]')), 'el resumen no dice «Plano aprendido»');
  let st = await G(() => { const q = window.__GRAVEVOW__.getState().profile; return { known: (q.blueprints || []).includes('bp_tempered_sword'), where: ['backpack', 'stash'].map((c) => q[c].findIndex((x) => x && x.itemId === 'bp_tempered_sword')) }; });
  chk(!st.known && st.where.some((i) => i >= 0), 'al extraer, el plano llega como objeto sin aprender ' + JSON.stringify(st));
  await G(() => window.__GRAVEVOW__.actions.backToLobby()); await p.waitForTimeout(500);
  await G(() => window.__GRAVEVOW__.actions.closeModal());
  if (DEV) await p.tap('[data-testid=tab-stash]'); else await p.click('text=Alijo'); await p.waitForTimeout(500);
  if (DEV) await p.tap('[data-item=bp_tempered_sword]'); else await p.click('[data-item=bp_tempered_sword]', { button: 'right' }); await p.waitForTimeout(400);
  chk(await p.isVisible('[data-testid=act-learn]'), 'la ficha del plano tiene «Aprender»');
  await p.screenshot({ path: '/tmp/planos-ficha' + (DEV ? '-tactil' : '') + '.png' });
  if (DEV) await p.tap('[data-testid=act-learn]'); else await p.click('[data-testid=act-learn]'); await p.waitForTimeout(300);
  st = await G(() => { const q = window.__GRAVEVOW__.getState().profile; return { known: (q.blueprints || []).includes('bp_tempered_sword'), left: [...q.backpack, ...q.stash].some((x) => x && x.itemId === 'bp_tempered_sword') }; });
  chk(st.known && !st.left, '«Aprender» lo aprende y gasta el plano');
  chk(!errs.length, 'sin errores de página ' + errs.join(' | '));
  await b.close(); process.exitCode = ok ? 0 : 1;
})();
