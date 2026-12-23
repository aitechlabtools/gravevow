// Bloque 2, fase 6: bombas en combate (mochila → bomba al objetivo marcado, frasco a los dos). Ficha con daño esperado.
// Uso: node scripts/bombas-check.cjs http://localhost:5173/play/ salida [dispositivo]
const [,, url = 'http://localhost:5173/play/', out = 'bombas', dev] = process.argv;
(async () => {
  const { p, G, T, tap, fail, descend, myTurn, end } = await require('./lib/partida.cjs')(url, dev, { level: 5, items: [['nail_bomb', 2], ['pitch_flask', 1]] });
  const small = async (sel, what) => { const bb = await (await p.$(sel))?.boundingBox(); if (!bb) fail('no está: ' + what); else if (dev && bb.height < 43.5) fail(what + ' menor de 44 px: ' + bb.height); };
  const hp = () => G(() => Object.fromEntries(window.__GRAVEVOW__.getState().combat.state.combatants.map((c) => [c.id, c.hp])));
  const count = (id) => G((id) => window.__GRAVEVOW__.getState().expedition.backpack.filter((x) => x && x.itemId === id).reduce((t, x) => t + x.qty, 0), id);
  await descend();
  await G(() => window.__GRAVEVOW__.actions.startCombat('pve', 'e_a', 'bandit', { entityId: 'e_b', enemyId: 'bandit' }));
  await myTurn();
  // Todos aguantan: así la prueba mide las bombas y no la suerte del combate
  await G(() => { for (const c of window.__GRAVEVOW__.getState().combat.state.combatants) if (c.side === 'B') { c.stats.maxHp = c.hp = 500; c.stats.eva = 0; c.stats.atk = 1; } });

  // Bomba de clavos al segundo enemigo
  await tap('[data-testid=info-e_b]');
  await tap('[data-testid=act-bag]'); await p.waitForSelector('[data-testid=use-nail_bomb]');
  await small('[data-testid=use-nail_bomb]', 'Bomba de clavos');
  if (!/A Bandido saqueador II/.test(await p.textContent('[data-testid=use-nail_bomb]'))) fail('la bomba no dice a quién va');
  await p.screenshot({ path: out + '-mochila.png' });
  const h0 = await hp();
  await tap('[data-testid=use-nail_bomb]'); await p.waitForTimeout(300);
  const h1 = await hp();
  if (!(h1.e_b < h0.e_b) || h1.e_a !== h0.e_a) fail('la bomba no fue solo al objetivo: ' + JSON.stringify([h0, h1]));
  if ((await count('nail_bomb')) !== 1) fail('no se gastó la bomba');

  // Frasco de brea: a los dos
  await myTurn();
  await G(() => { const pl = window.__GRAVEVOW__.getState().combat.state.combatants.find((x) => x.control === 'player'); pl.hp = pl.stats.maxHp; });
  await tap('[data-testid=act-bag]'); await p.waitForSelector('[data-testid=use-pitch_flask]');
  const h2 = await hp();
  await tap('[data-testid=use-pitch_flask]'); await p.waitForTimeout(300);
  const h3 = await hp();
  if (!(h3.e_a < h2.e_a && h3.e_b < h2.e_b)) fail('el frasco no alcanzó a los dos: ' + JSON.stringify([h2, h3]));
  const burn = await G(() => window.__GRAVEVOW__.getState().combat.state.combatants.filter((c) => c.side === 'B' && c.statuses.some((x) => x.id === 'burn')).length);
  if (burn !== 2) fail('no quemó a los dos');
  await p.screenshot({ path: out + '-brea.png' });
  const w = await G(() => document.documentElement.scrollWidth - window.innerWidth); if (w > 1) fail('se sale por ' + w + ' px');
  await end();
})().catch((e) => { console.log('FALLO:', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
