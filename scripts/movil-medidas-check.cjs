// Medidas en móvil (g430): recorre las pantallas y avisa de textos de menos de 12 px y zonas de toque de menos de 44 px
// (cuenta la zona ampliada con ::before/::after y la etiqueta de las casillas de marcar).
// Uso: node scripts/movil-medidas-check.cjs http://localhost:5173/play/ [dispositivo de Playwright]
const start = require('./lib/partida.cjs');
const url = process.argv[2] || 'http://localhost:5173/play/', dev = process.argv[3] || 'iPhone 14 landscape';
const measure = () => {
  const seen = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (r.width < 1 || r.height < 1 || c.visibility === 'hidden' || e.closest('[aria-hidden=true]')) return null;
    const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return null; const t = document.elementFromPoint(x, y); return t && (e.contains(t) || t.contains(e)) ? r : null; };
  const name = (e) => e.dataset.testid || `${e.closest('[data-testid]')?.dataset.testid ?? ''} ${typeof e.className === 'string' ? e.className.split(' ')[0] : e.tagName}`;
  const out = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, e = n.parentElement; if (!n.textContent.trim()) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 11.9 && seen(e)) out.add(`texto ${f.toFixed(1)} px: ${name(e)} «${n.textContent.trim().slice(0, 16)}»`); }
  for (const e of document.querySelectorAll('button,[role=button],[role=tab],a[href],input,select')) { if (e.disabled || (e.type === 'checkbox' && e.closest('label')) || !seen(e)) continue; const r = e.getBoundingClientRect(); let W = r.width, H = r.height;
    for (const s of ['::before', '::after']) { const c = getComputedStyle(e, s); if (c.content !== 'none' && c.position === 'absolute') { W = Math.max(W, parseFloat(c.width) || 0); H = Math.max(H, parseFloat(c.height) || 0); } }
    if (/^stash-page-/.test(e.dataset.testid ?? '') && W >= 37.5 && H >= 43.5) continue; // en el iPhone SE no caben siete de 44 en la fila
    if (Math.min(W, H) < 43.5) out.add(`toque ${W.toFixed(0)}×${H.toFixed(0)}: ${name(e)}`); }
  return [...out];
};
(async () => {
  const items = [['health_potion', 3], ['greater_health_potion', 2], ['lily_elixir', 2], ['ash_potion', 1], ['focus_tonic', 2], ['greater_focus_tonic', 1], ['bandage', 3]];
  const { p, G, T, tap, fail, descend, myTurn, end, wait } = await start(url, dev, { level: 30, gold: 900, expeditions: 30, items, patch: { needs: { hyd: 30, nut: 30, rest: 30 }, wounds: { pct: { legL: 0.3 }, fractures: ['legL'] } } });
  let n = 0; const look = async (where) => { await wait(350); n++; for (const x of await p.evaluate(measure)) fail(`${where}: ${x}`); };
  for (const t of await p.$$eval('[role=tab][data-testid^=tab-]', (l) => l.map((e) => e.dataset.testid))) { await tap(T(t)); await look(t); }
  for (const v of ['nira', 'orik', 'garth', 'grizk', 'brand', 'valerius', 'vesper', 'eldrin']) {
    await tap(T('tab-merchants')); const b = await p.$(T('vendor-back')); if (b) await b.tap(); await wait(250); await tap(T('vendor-' + v)); await look(v);
    for (const x of await p.$$eval('[data-testid^=vendor-view-]', (l) => l.map((e) => e.dataset.testid))) { await tap(T(x)); await look(`${v} ${x.slice(12)}`); }
  }
  await descend(); await wait(1200); await p.touchscreen.tap(380, 150); await look('mazmorra');
  for (const m of ['inventory', 'body']) { await G((type) => window.__GRAVEVOW__.actions.openModal({ type }), m); await look('mazmorra ' + m); }
  await G(() => { const g = window.__GRAVEVOW__; g.setState({ modal: null }); g.actions.startCombat('pve', 'e_a', 'bandit'); }); await myTurn(); await look('combate');
  await tap(T('act-bag')); await look('combate mochila');
  const cut = await p.$$eval('.cmdgrid.is-bag .cmd', (l) => l.filter((e) => e.getBoundingClientRect().bottom > innerHeight).length); if (cut) fail(`combate mochila: ${cut} botones cortados por abajo`);
  await G(() => { const g = window.__GRAVEVOW__; g.setState({ combat: null }); g.actions.finishExpedition('extracted'); }); await wait(2500);
  for (let k = 1; k < 6; k++) { await look('resumen ' + k); const b = await p.$(T('summary-next')); if (!b) break; await b.tap(); }
  await end(`${n} pantallas:`);
})().catch((e) => { console.log('FALLO:', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
