// 22/12 (g379): las nueve pestañas a la vista y un solo «!» que pasa de una a otra. Uso: node scripts/pestanas-check.cjs [url] [carpeta] [dispositivo]
const { chromium, devices } = require('playwright');
const [,, url = 'http://localhost:5173/play/', out = '/tmp', dev] = process.argv;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(dev ? devices[dev] : { viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('gv-consent', '{"analytics":false}'); } catch {} });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const tap = (s) => dev ? p.tap(s) : p.click(s); const G = (f, a) => p.evaluate(f, a);
  let bad = 0; const ok = (c, m) => { console.log(`${c ? 'ok' : 'FALLO'} · ${m}`); if (!c) bad++; };
  const tabs = () => G(() => [...document.querySelectorAll('.ui-pills [role=tab]')].map((e) => e.dataset.testid.slice(4)).join());
  const dots = () => G(() => [...document.querySelectorAll('.ui-pills .tut-dot')].map((e) => e.dataset.testid.slice(12)).join());
  const skip = async () => { for (let i = 0; i < 4; i++) { await p.waitForTimeout(350); const id = await G(() => window.__GRAVEVOW__.getState().miniQueue[0]); if (!id) return; await G((x) => window.__GRAVEVOW__.actions.miniDone(x), id); } };
  const patch = (o) => G((x) => { const d = window.__GRAVEVOW__, pr = d.getState().profile; d.setState({ profile: { ...pr, ...x, character: { ...pr.character, ...(x.character ?? {}) }, stats: { ...pr.stats, ...(x.stats ?? {}) } } }); }, o);
  const shot = (n) => p.screenshot({ path: `${out}/pestanas-${(dev ?? 'escritorio').slice(0, 6).trim()}-${n}.png` });
  const create = async (name) => { await p.fill('[data-testid=name-input]', name); await tap('[data-testid=btn-create]'); await p.waitForTimeout(500); };
  await p.goto(url + '?debug&minis'); await tap('[data-testid=btn-play]'); await create('Aldric');
  const n = async () => (await tabs()).split(',').length;
  ok(await n() === 9, 'las nueve pestañas desde el principio');
  ok(await dots() === 'merchants', 'un solo «!», en Bastión: ' + await dots());
  await patch({ tutorialDone: true }); await skip(); await shot('1'); // bienvenida
  for (const [t, next] of [['merchants', 'quests'], ['quests', 'estado'], ['estado', 'character'], ['character', 'crafts'], ['crafts', 'bestiary'], ['bestiary', 'shop'], ['shop', '']]) {
    await tap(`[data-testid=tab-${t}]`); await skip();
    ok(await dots() === next, `visto ${t}, el «!» pasa a ${next || 'ninguna'}: ${await dots()}`);
    if (t === 'merchants') await shot('2');
  }
  // Orik, presentado con el primero; el segundo personaje ya lo conoce
  await G(() => { const d = window.__GRAVEVOW__, pr = d.getState().profile; d.setState({ profile: { ...pr, quests: [...pr.quests, { id: 's_nira_1', progress: 1, accepted: true, claimed: true }] } }); });
  await G(() => window.__GRAVEVOW__.actions.createCharacter('Berta', 'mage', window.__GRAVEVOW__.getState().profile.character.appearance, true)); await p.waitForTimeout(600); await skip();
  ok(await n() === 9 && await dots() === '', 'segundo personaje: las nueve, sin repetir avisos');
  await tap('[data-testid=tab-merchants]'); await skip(); await p.waitForTimeout(300);
  ok(await G(() => !document.querySelector('[data-testid=vendor-orik][data-unknown]') && !!document.querySelector('[data-testid=vendor-garth][data-unknown]')), 'y conoce a Orik, pero no a Garth'); await shot('3');
  ok(!errs.length, 'sin errores ' + errs.join());
  await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('FALLO', e.message.slice(0, 500)); process.exit(1); });
