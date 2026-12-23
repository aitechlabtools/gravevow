// Pestaña Jugar con menos texto (12/11, puesta al día el 23/12): la tarjeta de destino enseña lugar, zona y dificultad,
// sin líneas fijas; el mapa de zonas se abre con su botón y «Descender» baja.
// Uso: node scripts/jugar-ficha-check.cjs http://localhost:5173/play/ salida [dispositivo]
const [,, url = 'http://localhost:5173/play/', out = 'jugar', dev] = process.argv;
(async () => {
  const { p, T, tap, fail, box, descend, end, touch, wait } = await require('./lib/partida.cjs')(url, dev);
  await tap(T('tab-play')); await p.waitForSelector(T('expedition-panel')); await wait(400);
  const vis = await p.$eval(T('screen-play'), (e) => e.innerText);
  for (const t of ['mapa nuevo cada vez', 'de oro en riesgo', 'minutos para encontrar el portal']) if (vis.includes(t)) fail('sigue a la vista: ' + t);
  if (!(await p.textContent(T('zone-name')))?.trim()) fail('la tarjeta no dice adónde bajas');
  for (const id of ['btn-zone-map', 'btn-enter-dungeon']) { const b = await box(T(id)); if (!b || (touch && b.height < 43.5)) fail(id + ' no está o mide menos de 44 px'); }
  await p.screenshot({ path: out + '-jugar.png' });
  await tap(T('btn-zone-map')); await wait(500); await p.screenshot({ path: out + '-mapa.png' });
  if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) fail('el mapa de zonas se sale de la pantalla');
  await p.keyboard.press('Escape'); await wait(300); { const c = await p.$('[data-modal] [aria-label^=Cerrar]'); if (c) await c.click(); await wait(300); }
  await descend();
  await end();
})().catch((e) => { console.log('FALLO:', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
