// Misiones: tablón, aceptar (máximo 5), fijar, dejar y recordatorio en Jugar y en la mazmorra.
// Uso: node scripts/misiones-check.cjs http://localhost:5173/play/ [carpeta] [dispositivo de Playwright]
const { chromium, devices } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:5173/play/';
const OUT = process.argv[3] || 'misiones-shots';
const DEV = process.argv[4];
require('fs').mkdirSync(OUT, { recursive: true });

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext(DEV ? devices[DEV] : { viewport: { width: 1440, height: 900 } });
  // Sin el aviso de cookies (en el móvil tapa «Crear»)
  await ctx.addInitScript(() => { try { localStorage.setItem('gv-consent', '{"analytics":false}'); } catch {} });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const tap = (sel) => (DEV ? p.tap(sel) : p.click(sel));
  const shot = (n) => p.screenshot({ path: `${OUT}/${n}.png` });
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); console.log('✓ ' + msg); };
  const G = (fn, arg) => p.evaluate(fn, arg);

  // En móvil las dos vistas van en un selector; en el resto se ven juntas
  const mine = async () => { if (await p.$('[data-testid=quests-mine]')) await tap('[data-testid=quests-mine]'); };
  const openMine = async (id) => { await mine(); const s = `[data-testid=quests-active] [data-testid="quest-${id}"]`; await tap((await p.$(`${s} .vj-cmain`)) ? `${s} .vj-cmain` : s); };

  await p.goto(BASE + '?debug');
  await tap('[data-testid=btn-play]');
  await p.fill('[data-testid=name-input]', 'Aldric');
  await tap('[data-testid=btn-create]');
  // 20/12: «Polvo eres» (esqueletos, Bastión en ruinas) se abre a nivel 10 y tras las hierbas de Vesper
  await G(() => { const d = window.__GRAVEVOW__; const pr = d.getState().profile; d.setState({ profile: { ...pr, character: { ...pr.character, level: 10 }, quests: [...pr.quests, { id: 's_vesper_2', progress: 0, claimed: true, accepted: false }, { id: 's_vesper_0', progress: 1, claimed: true, accepted: true }, { id: 's_nira_1', progress: 1, claimed: true, accepted: true }, { id: 's_orik_0', progress: 1, claimed: true, accepted: true }] /* 21/12: enfermería reconstruida; Nira presentó a Orik y Orik a Garth */ } }); });
  await tap('[data-testid=tab-quests]');
  await p.waitForSelector('[data-testid=quests-vendor-panel]');
  ok(!(await p.$('[data-testid=claim-s_vesper_1]')), 'al empezar no llevas misiones aceptadas');
  await shot('01-tablon');

  // 20/12: Hermana Vesper da su paso de historia (ocupa hueco desde el 22/12) y se aceptan 4 secundarias
  await tap('[data-testid=quests-vendor-vesper]'); await tap('[data-testid=accept-s_vesper_1]');
  const offers = [];
  for (const v of ['nira', 'garth', 'garth', 'orik'] /* 21/12: a nivel 10 aún no conoces a Eldrin */) { await tap(`[data-testid=quests-vendor-${v}]`); const id = await p.getAttribute('[data-testid=quests-vendor-panel] [data-mode=board][data-testid^="quest-g:"]', 'data-testid'); offers.push(id.slice(6)); await tap(`[data-testid="accept-${id.slice(6)}"]`); }
  const gen = await G(() => window.__GRAVEVOW__.getState().profile.quests.filter((x) => x.accepted && x.id.startsWith('g:')).map((x) => x.id));
  ok(gen.length === 4, 'cuatro secundarias aceptadas, más un capítulo');
  const RATS = gen[2];
  await G((r) => { window.__RATS = r; }, RATS);
  const READY = await G(() => window.__GRAVEVOW__.getState().profile.quests.find((x) => x.accepted && /^g:(nira|garth)_/.test(x.id) && !/:nira_coins:/.test(x.id) && x.id !== window.__RATS).id);
  await tap('[data-testid=quests-vendor-nira]');
  ok((await p.textContent('[data-testid=quests-count]')).includes('5/5'), 'se aceptan 5 misiones');
  const full = '[data-testid=quests-vendor-panel] [data-testid^="accept-g:"]';
  ok(await p.isDisabled(full), 'con 5 aceptadas no se puede aceptar otra');
  ok(/Lleno/.test(await p.textContent(full)), 'el encargo dice «Lleno»');
  await tap('[data-testid=quests-vendor-vesper]');
  ok(!(await p.$('[data-testid=accept-q_lord]')), '«El trono vacío» no sale antes del nivel 20');
  ok(!(await p.$('[data-testid=pin-s_vesper_1]')), 'Fijar no se ve sin abrir la nota');
  await tap('[data-testid=quests-vendor-panel] [data-mode=board] .vj-ctop'); ok(!(await p.$('[data-testid=quest-detail]')), 'una misión sin aceptar no se abre: ya lo enseña todo');
  await mine(); ok(!(await p.$('[data-testid=quest-empty]')), 'con 5/5 no hay huecos libres');
  await openMine('s_vesper_1');
  await p.waitForSelector('[data-testid=quest-detail]'); await p.waitForTimeout(450);
  await shot('03-detalle');
  await tap('[data-testid=pin-s_vesper_1]');
  ok(/★/.test(await p.textContent('[data-testid=quests-active] [data-testid=quest-s_vesper_1]')), 'la misión fijada lleva la estrella');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await openMine(RATS);
  await tap(`[data-testid="abandon-${RATS}"]`);
  await tap(`[data-testid="abandon-yes-${RATS}"]`);
  ok(!(await p.$(`[data-testid=quests-active] [data-testid="quest-${RATS}"]`)), 'dejar una la quita de Mis misiones');
  ok(!(await p.$('[data-testid=quest-detail]')), 'al dejarla se cierra el detalle');
  ok(!!(await p.$('[data-testid=quest-empty]')), 'aparece un hueco libre');
  // Lista para cobrar: Cobrar sale en la nota, sin abrirla
  await G((id) => { const s = window.__GRAVEVOW__.getState(); const q = s.profile.quests.find((x) => x.id === id); q.progress = 999; window.__GRAVEVOW__.actions.setHud({}); }, READY);
  await tap('[data-testid=tab-play]'); await tap('[data-testid=tab-quests]');
  await tap(`[data-testid=quests-vendor-${READY.split(':')[1].split('_')[0]}]`);
  await p.waitForSelector(`[data-testid="claim-${READY}"]`);
  await p.waitForTimeout(400); await shot('03c-lista');
  ok(!!(await p.$(`.vj-card.done[data-testid="quest-${READY}"]`)), 'la cumplida sale en verde y tiene Cobrar');
  await tap('[data-testid=quests-help]');
  ok(/Si dejas una misión/.test(await p.textContent('[data-testid=quests-help-modal]')), 'el «?» explica cómo funcionan');
  await tap('[data-testid=quests-help-ok]');
  // El tablón sigue a la vista con todos los mercaderes que dan encargos
  ok(!!(await p.$('[data-testid=quests-vendor-panel]')) && (!!(await p.$('[data-testid=quests-active]')) || !!(await p.$('[data-testid=quests-mine]'))), 'las misiones del mercader y las tuyas, a la vista o a un toque');
  if (!DEV) ok(!(await p.$eval('[data-testid=screen-quests]', (e) => e.scrollHeight > e.clientHeight + 2)), 'en escritorio la pantalla no necesita desplazarse');
  await tap('[data-testid=tab-merchants]'); await p.waitForSelector('[data-testid=screen-merchants]');
  // El mercader ya no tiene pestaña Misiones: su aviso de encargos lleva a Misiones con él elegido
  const RV = READY.split(':')[1].split('_')[0];
  await tap(`[data-testid=vendor-${RV}]`);
  ok(!(await p.$('[data-testid=vendor-view-quests]')), 'el mercader no tiene pestaña Misiones');
  await shot('03b-mercader');
  await tap('[data-testid=vendor-quests-link]');
  await p.waitForSelector('[data-testid=screen-quests]');
  ok((await p.getAttribute(`[data-testid=quests-vendor-${RV}]`, 'aria-pressed')) === 'true', 'el aviso «encargo listo» abre Misiones con ese mercader elegido');
  await tap('[data-testid=tab-quests]');
  await p.waitForTimeout(300);
  await shot('02-aceptadas');

  // (Que las de zonas muy bajas pasen a «Encargos antiguos» se prueba en tests/vendors.test.ts)
  await tap('[data-testid=tab-play]');
  await p.waitForSelector('[data-testid=jugar-pinned]');
  ok(/Polvo eres/.test(await p.textContent('[data-testid=jugar-pinned]')), 'la misión fijada se recuerda en Jugar');
  await shot('04-jugar');
  await G(() => { window.__GRAVEVOW__.getState().profile.tutorialSeen.dungeon = true; });
  await tap('[data-testid=btn-enter-dungeon]'); await p.waitForTimeout(1500);
  await p.waitForSelector('[data-testid=hud-pinned]');
  // 20/12: se cambia el estado de verdad (no mutándolo: otra actualización lo pisaba) y se espera a que se pinte
  await G(() => { const d = window.__GRAVEVOW__; const e = d.getState().expedition; d.setState({ expedition: { ...e, kills: { ...e.kills, skeleton: 2 } } }); });
  ok(await p.waitForFunction(() => /2\/3/.test(document.querySelector('[data-testid=hud-pinned]')?.textContent ?? ''), null, { timeout: 4000 }).then(() => true, () => false), 'en la mazmorra se ve el progreso con las bajas de esta bajada');
  await shot('05-mazmorra');

  console.log('errores', errs.length ? errs : 'ninguno');
  await b.close();
  if (errs.length) process.exit(1);
})().catch((e) => { console.error('✗', e.message); process.exit(1); });
