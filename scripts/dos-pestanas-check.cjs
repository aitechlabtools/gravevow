// BUG-09 (24/12): dos pestañas con la misma partida. Manda la última que se abre; la otra guarda, se para y avisa.
// Y la pausa con el juego oculto (otra aplicación u otra pestaña). Uso: node scripts/dos-pestanas-check.cjs http://localhost:5173/play/ [carpeta] [dispositivo de Playwright]
const start = require('./lib/partida.cjs');
const [, , url = 'http://localhost:5173/play/', out, dev] = process.argv;
(async () => {
  const X = await start(url, dev, { level: 12, gold: 500 }); const { p: A, T, fail, wait } = X;
  const oro = (p) => p.evaluate(() => window.__GRAVEVOW__.getState().profile?.gold);
  const pant = (p) => p.evaluate(() => window.__GRAVEVOW__.getState().screen);
  const pon = (p, n) => p.evaluate((g) => { const k = window.__GRAVEVOW__, pr = k.getState().profile; k.setState({ profile: { ...pr, gold: g } }); }, n);
  const listo = (p) => p.waitForFunction(() => !['boot', undefined].includes(window.__GRAVEVOW__?.getState().screen), null, { timeout: 10000 });
  const abre = async () => { const p = await A.context().newPage(); p.setDefaultTimeout(8000); const t = Date.now(); await p.goto(url + '?debug'); await listo(p); return [p, Date.now() - t]; };

  // 1 · Un cambio recién hecho en A (sin guardar aún) llega a B; A se para con su aviso
  await pon(A, 777); const [B, ms] = await abre(); await wait(300);
  if ((await oro(B)) !== 777) fail('la segunda no recibe lo último: ' + (await oro(B)));
  if ((await pant(A)) !== 'taken' || !(await A.$(T('screen-taken')))) fail('la primera no avisa'); if (ms > 6000) fail(`tarda ${ms} ms en abrir`);
  if (out) await A.screenshot({ path: `${out}/dos-pestanas-${dev ? 'movil' : 'pc'}.png` });
  // 2 · A ya no guarda nada, ni aunque algo cambie allí
  await pon(B, 888); await wait(400); await pon(A, 111); await wait(500); await B.reload(); await listo(B);
  if ((await oro(B)) !== 888) fail('la primera ha pisado la partida: ' + (await oro(B)));
  if ((await pant(B)) === 'taken') fail('recargar te echa de tu propia partida');
  // 3 · «Jugar aquí» devuelve la partida a A y para B
  await A.bringToFront(); await A.click(T('btn-taken-here')); await wait(300); await listo(A); await wait(300);
  if ((await oro(A)) !== 888 || (await pant(B)) !== 'taken') fail(`«Jugar aquí»: oro ${await oro(A)}, la otra en ${await pant(B)}`);
  await B.close();
  // 4 · A mitad de una bajada: sigue en la nueva, en el mismo sitio y con el mismo tiempo
  await A.click(T('btn-play')); await X.descend(); await wait(1200);
  const run = (p) => p.evaluate(() => { const s = window.__GRAVEVOW__.getState(); return s.expedition ? { left: Math.round((s.expedition.startedAt + s.expedition.durationMs - Date.now()) / 1000), map: s.dungeon.id ?? s.dungeon.seed, screen: s.screen } : { screen: s.screen }; });
  const a = await run(A), ini = Date.now(); const [C] = await abre(); await wait(400); const c = await run(C), real = (Date.now() - ini) / 1000;
  if (c.screen !== 'dungeon' || c.map !== a.map || a.left - c.left > real + 1 || c.left > a.left) fail(`la bajada no pasa bien: ${JSON.stringify([a, c])}`);
  if ((await pant(A)) !== 'taken') fail('la primera sigue en la mazmorra');
  // 5 · Con el juego oculto, el reloj no corre
  const oculta = (v) => C.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  const t0 = (await run(C)).left; await oculta(true); await wait(6000); await oculta(false); const t1 = (await run(C)).left;
  if (t0 - t1 > 1) fail(`6 s oculto han costado ${t0 - t1} s`); await wait(3000); if (t1 - (await run(C)).left < 2) fail('al volver, el reloj no sigue');
  // 6 · Cerrar y abrir de nuevo no hace esperar
  await C.close(); await A.close(); const p = await X.b.contexts()[0].newPage(); const t = Date.now(); await p.goto(url + '?debug'); await listo(p); const n = Date.now() - t;
  const t2 = Date.now(); await p.reload(); await listo(p); const normal = Date.now() - t2; if (n - normal > 3000) fail(`abrir tras cerrar tarda ${n} ms y una recarga normal ${normal} ms`);
  await X.end(`dos pestañas (abrir ${ms} ms, tras cerrar ${n} ms):`);
})().catch((e) => { console.log('FALLO:', e.message.split('\n').slice(0, 3).join(' ')); process.exit(1); });
