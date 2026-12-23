// Primer personaje: el intendente recibe en grande, invita al tutorial y señala el botón, que dice «Tutorial».
// Cerrar a medias lo vuelve a ofrecer; saltarlo devuelve «Descender» y da paso a la bienvenida larga.
// Uso: node scripts/e2e-primer-descenso.cjs [url] [carpeta] [dispositivo de Playwright]
const { chromium, devices } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:5173/play/', OUT = process.argv[3] || '/tmp/primer-descenso', DEVICE = process.argv[4];
(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext(DEVICE ? { ...devices[DEVICE] } : { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const tap = async (s) => { await page.waitForSelector(s, { timeout: 8000 }); if (DEVICE) await page.tap(s); else await page.click(s); await page.waitForTimeout(350); };
  const ok = (c, m) => { if (!c) throw new Error(m); console.log('✓', m); };
  const btn = async () => (await page.textContent('[data-testid=btn-enter-dungeon]')).trim();
  const mini = () => page.evaluate(() => document.querySelector('[data-testid=mini-tutorial]')?.dataset.mini ?? null);
  await page.goto(BASE + '?debug&tutorial&minis');
  await tap('[data-testid=btn-play]');
  await page.fill('[data-testid=name-input]', 'Novata'); await tap('[data-testid=btn-create]'); await page.waitForTimeout(600);
  ok(await mini() === 'primer-descenso', 'el intendente recibe al primer personaje');
  ok(!!(await page.$('[data-testid=mini-card].big')), 'el mensaje sale en grande');
  ok(await btn() === 'Tutorial', 'el botón dice «Tutorial»');
  ok(!(await page.$('[data-testid=lobby-nav] .tut-dot')), 'sin «!» en las pestañas antes del tutorial');
  await page.screenshot({ path: `${OUT}/1-bienvenida.png` });
  await tap('[data-testid=mini-ok]'); await page.waitForTimeout(400);
  ok(!!(await page.$('[data-testid=mini-hole]')), 'después señala el botón');
  await page.screenshot({ path: `${OUT}/2-boton.png` });
  await tap('[data-testid=btn-enter-dungeon]'); await page.waitForSelector('[data-testid=tutorial-guide]');
  ok(true, 'pulsarlo empieza el tutorial');
  await page.waitForTimeout(800); await page.reload(); await page.waitForTimeout(1500);
  ok(/sin terminar/.test(await page.textContent('body')), 'al recargar avisa de que quedó a medias');
  await page.screenshot({ path: `${OUT}/3-a-medias.png` });
  await page.evaluate(() => { const g = window.__GRAVEVOW__; g.actions.dismissNotice(); g.actions.goto('lobby'); }); await page.waitForTimeout(600);
  ok(await btn() === 'Tutorial', 'y lo vuelve a ofrecer');
  await tap('[data-testid=btn-enter-dungeon]'); await page.waitForSelector('[data-testid=tutorial-guide]'); await page.waitForTimeout(600);
  await tap('[data-testid=tutorial-skip]'); await tap('[data-testid=tutorial-skip-yes]'); await page.waitForTimeout(900);
  ok(await btn() === 'Descender', 'saltado, el botón vuelve a «Descender»');
  ok(await mini() === 'bienvenida', 'y el intendente enseña el Bastión');
  await page.screenshot({ path: `${OUT}/4-despues.png` });
  console.log('errores:', errors.length ? errors : 'ninguno'); await b.close();
  if (errors.length) process.exit(1);
})().catch((e) => { console.error('FALLO', e.message); process.exit(1); });
