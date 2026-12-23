// 20/12: partida de prueba de las misiones nuevas (historia del mercader, historia principal, encargos generados,
// objeto de misión, muerte, renovación de tablones y carga). Uso: node scripts/misiones-partida.cjs [URL] [carpeta]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:5173/play/';
const OUT = process.argv[3] || '/tmp/misiones-partida';
let fails = 0;
const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fails++; };
(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('gv-consent', '{"analytics":false}'); } catch {} });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const G = (fn, a) => p.evaluate(fn, a);
  const tap = async (s) => { await p.waitForSelector(s, { timeout: 10000 }); await p.click(s); await p.waitForTimeout(250); };
  const S = () => G(() => window.__GRAVEVOW__.getState().profile);
  const q = async (id) => (await S()).quests.find((x) => x.id === id);
  const setLv = (lv) => G((l) => { const d = window.__GRAVEVOW__; const pr = d.getState().profile; d.setState({ profile: { ...pr, character: { ...pr.character, level: l } } }); }, lv);
  const run = async (sub, reason = 'extracted', fn) => {
    await G(() => window.__GRAVEVOW__.actions.closeModal());
    await G((z) => window.__GRAVEVOW__.actions.enterDungeon(z), sub); await p.waitForTimeout(1200);
    const inside = await G(() => !!window.__GRAVEVOW__.getState().expedition);
    if (!inside) console.log('NO BAJA', sub, JSON.stringify(await G(() => window.__GRAVEVOW__.getState().toasts?.map((t) => t.text))));
    if (fn) await fn();
    await G((r) => window.__GRAVEVOW__.actions.finishExpedition(r), reason); await p.waitForTimeout(800);
    await G(() => window.__GRAVEVOW__.actions.backToLobby()); await p.waitForTimeout(400);
  };
  // 23/12: se acepta desde la ventana de la misión
  const take = async (id) => { await tap(`[data-testid=quests-vendor-panel] [data-testid="quest-open-${id}"]`); await tap(`[data-testid="accept-${id}"]`); };
  const misiones = async (v) => { await tap('[data-testid=tab-quests]'); if (v) await tap(`[data-testid=quests-vendor-${v}]`); };
  const claim = async (id) => { await tap(`[data-testid="claim-${id}"]`); await p.waitForSelector('[data-testid=claim-card]'); const t = await p.textContent('[data-testid=claim-card]'); await tap('[data-testid=claim-card-ok]'); return t; };

  await p.goto(BASE + '?debug'); await tap('[data-testid=btn-play]');
  await p.fill('[data-testid=name-input]', 'Probadora'); await tap('[data-testid=btn-create]');
  await G(() => { const d = window.__GRAVEVOW__; d.dev.skipMinis = true; const pr = d.getState().profile; d.setState({ profile: { ...pr, tutorialDone: true, tutorialSeen: { lobby: true, dungeon: true } } }); });

  // 1 · Primera visita
  await misiones('vesper');
  ok(!!(await p.$('[data-testid=main-chapter]')), 'Hermana Vesper da el capítulo 1 de la historia principal');
  // 21/12 (progresión): al empezar conoces a Vesper y Nira
  ok((await p.$$('[data-testid=quests-vendors] [data-testid^=quests-vendor-]')).length === 2, 'Vesper y Nira al empezar, sin Ulric');
  await take('m_1');
  await tap('[data-testid=quests-vendor-nira]');
  ok(!!(await p.$('[data-testid=quest-s_nira_1]')) && !(await p.$('[data-testid=quest-s_nira_0]')), 'Nira empieza por «Primer género» (reconstruir va después)');
  // Se dan por hechas las cuatro reconstrucciones para seguir con el resto de la partida
  await G(() => { const d = window.__GRAVEVOW__, pr = d.getState().profile; d.setState({ profile: { ...pr, refuge: { ...pr.refuge, tannery: 1, kitchen: 1, infirmary: 1, bench: 1 }, quests: [...pr.quests, ...['nira', 'garth', 'vesper', 'orik'].map((v) => ({ id: `s_${v}_0`, progress: 1, accepted: true, claimed: true }))] } }); });
  await tap('[data-testid=quests-vendor-vesper]'); await tap('[data-testid=quests-vendor-nira]');
  await take('s_nira_1');
  const offer = await p.getAttribute('[data-testid=quests-vendor-panel] [data-mode=board][data-testid^="quest-g:"]', 'data-testid');
  await take(offer.slice(6));
  ok((await p.textContent('[data-testid=quests-count]')).includes('3/5'), 'la historia ocupa hueco: 3/5 con un encargo y dos capítulos');
  await p.screenshot({ path: `${OUT}/01-misiones.png` });

  // 2 · Primera bajada: salir con vida desde las Afueras
  await run('afueras');
  ok((await q('s_nira_1')).progress === 1, 'Nira 1 (sal con vida) cumplido al volver');
  ok((await q('m_1')).progress === 1, 'capítulo principal 1 (Afueras) cumplido');
  await misiones('nira');
  const c1 = await claim('s_nira_1');
  ok(/Primer género/.test(c1) && /Nira/.test(c1), 'la tarjeta al cobrar enseña el capítulo y al mercader');
  await tap('[data-testid=quests-vendor-vesper]');
  const c2 = await claim('m_1');
  ok(/Ve a ver a Garth/.test(c2), 'al cobrar el capítulo principal dice a quién ir después (Garth)');
  await tap('[data-testid=quests-vendor-garth]');
  ok(/nivel 10/i.test(await p.textContent('[data-testid=main-chapter]')), 'el capítulo 2 en Garth pide nivel 10 (el del Bastión en ruinas)');

  // 3 · Objeto de misión: la vajilla en un cofre del Bastión en ruinas
  await setLv(10); await misiones('garth');
  await take('m_2');
  let got = false;
  await run('castillo', 'extracted', async () => {
    for (let i = 0; i < 40 && !got; i++) {
      await G((k) => { const d = window.__GRAVEVOW__, e = d.getState().expedition; d.setState({ expedition: { ...e, backpack: e.backpack.map(() => null) } }); const a = d.actions; a.openChest(`prueba_${k}`, 'common', true); a.takeAll(`prueba_${k}`); a.closeModal(); }, i);
      got = await G(() => window.__GRAVEVOW__.getState().expedition.backpack.some((x) => x?.itemId === 'q_dinnerware'));
    }
  });
  ok(got, 'la vajilla del señor sale en un cofre del Bastión en ruinas');
  await misiones('garth');
  const c3 = await claim('m_2');
  ok(/Ve a ver a Orik/.test(c3), 'cobrada la vajilla: siguiente, Orik');
  ok(!(await S()).stash.some((x) => x?.itemId === 'q_dinnerware') && !(await S()).backpack.some((x) => x?.itemId === 'q_dinnerware'), 'la vajilla se entrega al cobrar');

  // 4 · Si mueres con el objeto, se pierde y la misión sigue
  await setLv(15); await misiones('nira');
  await G(() => { const d = window.__GRAVEVOW__; const pr = d.getState().profile; d.setState({ profile: { ...pr, quests: pr.quests.map((x) => /^s_nira_[2-5]$/.test(x.id) ? x : x).concat(['s_nira_2', 's_nira_3', 's_nira_4', 's_nira_5'].map((id) => ({ id, progress: 0, claimed: true, accepted: false }))) } }); });
  await misiones('nira');
  await take('s_nira_6');
  got = false;
  await run('afueras', 'died', async () => {
    for (let i = 0; i < 40 && !got; i++) {
      // 21/12: se vacía la mochila entre cofre y cofre (con tantos cofres se llenaba y el libro no cabía)
      await G((k) => { const d = window.__GRAVEVOW__, e = d.getState().expedition; d.setState({ expedition: { ...e, backpack: e.backpack.map(() => null) } }); const a = d.actions; a.openChest(`m_${k}`, 'common', true); a.takeAll(`m_${k}`); a.closeModal(); }, i);
      got = await G(() => window.__GRAVEVOW__.getState().expedition.backpack.some((x) => x?.itemId === 'q_ledger'));
    }
  });
  ok(got, 'el libro de cuentas sale en un cofre');
  ok(!(await S()).backpack.some((x) => x?.itemId === 'q_ledger'), 'al morir con él, se pierde');
  ok((await q('s_nira_6')).accepted && !(await q('s_nira_6')).claimed, 'la misión sigue aceptada para la próxima bajada');

  // 5 · Renovación de tablones y carga
  await misiones('grizk');
  const before = await p.$$eval('[data-testid=quests-vendor-panel] [data-mode=board][data-testid^="quest-g:"]', (els) => els.map((e) => e.dataset.testid).join());
  const runs = (await S()).questRuns ?? 0;
  for (let i = runs % 3; i < 3; i++) await run('afueras');
  await misiones('grizk');
  const after = await p.$$eval('[data-testid=quests-vendor-panel] [data-mode=board][data-testid^="quest-g:"]', (els) => els.map((e) => e.dataset.testid).join());
  ok(before !== after, 'cada 3 bajadas el tablón trae encargos nuevos');
  const gen = (await S()).quests.find((x) => x.id.startsWith('g:') && x.accepted);
  await G(() => window.__GRAVEVOW__.actions.openSelect()); await p.waitForTimeout(500);
  await p.reload(); await tap('[data-testid=btn-play]'); await p.waitForTimeout(800);
  if (await p.$('[data-testid^=btn-play-char-]')) await tap('[data-testid^=btn-play-char-]');
  await p.waitForTimeout(600);
  ok(!!(await S()).quests.find((x) => x.id === gen?.id && x.accepted), 'tras recargar, el encargo generado aceptado sigue ahí');
  ok(errs.length === 0, `sin errores en la página${errs.length ? ': ' + errs.join(' | ') : ''}`);
  console.log(fails ? `FALLOS: ${fails}` : 'errores: ninguno');
  await b.close(); process.exit(fails ? 1 : 0);
})();
