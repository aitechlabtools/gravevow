// Cartel de rango nuevo en un oficio (ui/RankBanner.tsx): sale al fabricar y al recoger, cabe, no tapa la partida en la
// mazmorra, espera en combate y con dos seguidos sale uno detrás de otro.
// Uso: node scripts/rango-check.cjs http://localhost:5173/play/ salida [dispositivo]
const { chromium, devices } = require('playwright');
const [,, url = 'http://localhost:5173/play/', out = 'rango', dev] = process.argv;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext(dev ? devices[dev] : { viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); p.setDefaultTimeout(6000);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const fail = (m) => { console.log('FALLO:', m); process.exitCode = 1; };
  const tap = (s) => dev ? p.tap(s) : p.click(s); const G = (f, a) => p.evaluate(f, a);
  const B = '[data-testid=rank-banner]';
  const look = async (n) => { if (!(await p.waitForSelector(B).catch(() => null))) return fail(n + ': no sale el cartel'); await p.waitForTimeout(600); await p.screenshot({ path: `${out}-${n}.png` });
    const r = await G((s) => { const e = document.querySelector(s); if (!e) return null; const x = e.getBoundingClientRect(); return { x: x.left, y: x.top, r: innerWidth - x.right, b: innerHeight - x.bottom, h: x.height, t: e.innerText.replace(/\n/g, ' | ') }; }, B);
    if (!r) return fail(n + ': se ha ido demasiado pronto'); if (r.x < 4 || r.y < 0 || r.r < 4 || r.b < 4) fail(`${n}: se sale de la pantalla ${JSON.stringify(r)}`); console.log(n + ':', r.t); };
  await p.goto(url + '?debug'); await tap('[data-testid=btn-play]'); await p.fill('[data-testid=name-input]', 'Aldric'); await tap('[data-testid=btn-create]'); await p.waitForTimeout(400);
  await G(() => { const g = window.__GRAVEVOW__, pr = g.getState().profile; pr.tutorialSeen.dungeon = true; pr.tutorialDone = true; const st = pr.stash.slice(); let k = 0; while (st[k]) k++; st[k] = { uid: 'z1', itemId: 'scrap_metal', qty: 20 };
    g.setState({ profile: { ...pr, stash: st, crafts: { weapons: { level: 10, xp: 100000 } }, stats: { ...pr.stats, expeditions: 3 }, refuge: { ...(pr.refuge ?? {}), forge: 1 }, character: { ...pr.character, level: 16 } } }); });
  if (await p.waitForSelector('[data-testid=btn-class-unlock-later]', { timeout: 1500 }).catch(() => null)) await tap('[data-testid=btn-class-unlock-later]');
  // Fabricar de verdad: la experiencia sobrante hace saltar de rango
  await G(() => { const g = window.__GRAVEVOW__, pr = g.getState().profile; g.setState({ profile: { ...pr, crafts: { weapons: { level: 10, xp: 116 } } } }); });
  await tap('[data-testid=tab-merchants]'); await tap('[data-testid=vendor-brand]'); await tap('[data-testid=vendor-view-station]');
  await tap('[data-testid=recipe-c_scrap_bar]');
  for (let i = 0; i < 8 && !(await p.$(B)); i++) { await tap('[data-testid=craft-go]'); await p.waitForTimeout(150); }
  await look('fabricar');
  await tap(B); await p.waitForTimeout(200); if (await p.$(B)) fail('en el Bastión no se cierra al tocarlo');
  // Dos seguidos y con nombres largos
  const add = (id, a, z) => G(([id, a, z]) => { const g = window.__GRAVEVOW__, s = g.getState(); g.setState({ rankUps: [...s.rankUps, { key: Math.random(), gain: { id, xp: 5, first: false, levelFrom: a, levelTo: z, rankUp: 'x' } }] }); }, [id, a, z]);
  await add('armor', 40, 41); await add('mining', 10, 11); await look('gran-maestro'); await tap(B); await p.waitForTimeout(200); await look('segundo'); await tap(B);
  // En la mazmorra no estorba, y en combate espera
  await G(() => window.__GRAVEVOW__.actions.enterDungeon('mazmorra')); await p.waitForTimeout(2500);
  await add('gather', 20, 21); await look('mazmorra');
  if ((await G((s) => getComputedStyle(document.querySelector(s) ?? document.body).pointerEvents, B)) !== 'none') fail('en la mazmorra tapa los toques');
  await p.waitForSelector(B, { state: 'detached', timeout: 12000 }).catch(async () => fail('no se va solo ' + JSON.stringify(await G(() => { const s = window.__GRAVEVOW__.getState(); return { modal: s.modal?.type, combat: !!s.combat, n: s.rankUps.length }; }))));
  if (errs.length) fail(errs.join(' / ')); if (!process.exitCode) console.log('Todo bien');
  await b.close();
})();
