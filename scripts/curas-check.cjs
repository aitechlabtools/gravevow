// Tocar para curar (Estado): eliges una cura de la mochila, el cuerpo marca dónde sirve y tocas la parte. Donde no sirve no
// gasta nada. En combate, el cuerpo de tu ficha abre el mismo panel, y curar o beber gasta el turno. Puesta al día el 23/12.
// Uso: node scripts/curas-check.cjs http://localhost:5173/play/ salida [dispositivo]
const [,, url = 'http://localhost:5173/play/', out = 'curas', dev] = process.argv;
(async () => {
  const { p, G, T, tap, fail, box, descend, part, myTurn, end, touch, wait } = await require('./lib/partida.cjs')(url, dev, {
    items: [['splint', 2], ['bandage', 3], ['water', 2]], patch: { wounds: { pct: { legL: 0.6, armR: 0.7 }, fractures: ['legL'] } } });
  const cls = (r, root) => p.getAttribute(`${root} ${T('body-row-' + r)}`, 'class');
  const n = (id) => G((i) => { const s = window.__GRAVEVOW__.getState(); return (s.expedition ?? s.profile).backpack.filter((x) => x && x.itemId === i).reduce((a, x) => a + x.qty, 0); }, id);
  const S = T('intendencia-status');
  await tap(T('tab-estado')); await p.waitForSelector(S);
  const pick = async (id, root = '') => { await tap(`${root} [data-testid^=slot-backpack][data-item=${id}]`); await wait(250); };
  const kb = await box('[data-testid^=slot-backpack][data-item=splint]'); if (touch && kb.height < 37.5) fail('casilla de la cura demasiado pequeña: ' + kb.height);
  await pick('splint');
  if (!(await cls('legL', S)).includes('drop-yes')) fail('la pierna rota no se marca con la férula');
  if (!(await cls('armR', S)).includes('drop-no')) fail('el brazo sin rotura debería apagarse');
  await p.screenshot({ path: out + '-1.png' });
  await part('armR', S); if ((await n('splint')) !== 2) fail('tocar donde no sirve gastó la férula');
  if (!(await cls('legL', S)).includes('drop-yes')) await pick('splint');
  await part('legL', S);
  const r = await G(() => window.__GRAVEVOW__.getState().profile.wounds?.fractures ?? []);
  if (r.includes('legL') || (await n('splint')) !== 1) fail('férula y pierna no curó: ' + JSON.stringify({ r, n: await n('splint') }));
  await p.screenshot({ path: out + '-2.png' });
  // Combate
  await descend();
  await G(() => window.__GRAVEVOW__.actions.startCombat('pve', 'e_a', 'bandit')); await myTurn();
  await G(() => { const g = window.__GRAVEVOW__, st = g.getState().combat.state, pl = st.combatants.find((c) => c.id === 'player'); pl.body.parts.legR.bleed = 1; pl.needs = { ...pl.needs, hyd: 30 }; for (const c of st.combatants) if (c.side === 'B') c.statuses.push({ id: 'stun', turns: 9 }); g.setState({ combat: { ...g.getState().combat } }); });
  await wait(200); await p.screenshot({ path: out + '-3.png' });
  await tap(T('combat-body')); await p.waitForSelector(T('combat-body-modal')); await wait(400); await p.screenshot({ path: out + '-4.png' });
  const M = T('combat-body-modal'), b0 = await n('bandage'), w0 = await n('water');
  await tap(`${M} ${T('status-side-bag')}`); await wait(300);
  await pick('bandage', M); await part('legR', M); await wait(500);
  const c1 = await G(() => window.__GRAVEVOW__.getState().combat.state.combatants.find((c) => c.id === 'player').body.parts.legR.bleed);
  if (c1 !== 0 || (await n('bandage')) !== b0 - 1) fail('vendar en combate no funcionó: ' + JSON.stringify({ c1, n: await n('bandage') }));
  if (await p.$(M)) fail('el panel debería cerrarse al gastar el turno');
  await myTurn(); await tap(T('act-bag')); await tap(T('use-water')); await wait(500);
  const hyd = await G(() => window.__GRAVEVOW__.getState().combat.state.combatants.find((c) => c.id === 'player').needs.hyd);
  if (hyd < 55 || (await n('water')) !== w0 - 1) fail('beber en combate no funcionó: ' + hyd);
  await end();
})().catch((e) => { console.log('FALLO:', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
