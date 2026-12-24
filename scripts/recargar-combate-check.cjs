// BUG-08 (24/12): recargar (F5) durante un combate. Misma pelea y mismo turno; la derrota y la victoria se mantienen.
// Uso: node scripts/recargar-combate-check.cjs http://localhost:5173/play/ [carpeta] [dispositivo de Playwright]
const start = require('./lib/partida.cjs');
const url = process.argv[2] || 'http://localhost:5173/play/', out = process.argv[3], dev = process.argv[4];
(async () => {
  const { p, G, T, tap, fail, descend, myTurn, end, wait } = await start(url, dev, { items: [['health_potion', 3], ['iron_sword', 1]], level: 12 });
  const shot = (n) => out && p.screenshot({ path: `${out}/${dev ? dev.replace(/\W+/g, '-') : 'pc'}-${n}.png` });
  const st = () => G(() => { const s = window.__GRAVEVOW__.getState(), c = s.combat?.state; return { pant: s.screen, ronda: c?.round, vidas: c?.combatants.map((x) => x.hp).join('/'), azar: c?.rngState, fin: c?.outcome ?? null, hp: s.expedition?.hp, sacos: Object.keys(s.bags).length, razon: s.summary?.reason, muertes: s.profile?.stats.deaths, xp: s.expedition?.xpGained, muertos: window.__GRAVEVOW__.scene?.()?.enemies?.filter((e) => e.dead).length, t: s.expedition ? Math.round((s.expedition.durationMs - (Date.now() - s.expedition.startedAt)) / 1000) : null }; });
  const f5 = async () => { await p.reload(); await p.waitForFunction(() => window.__GRAVEVOW__?.getState().profile); await wait(1500); const b = await p.$(T('btn-play')); if (b) await tap(T('btn-play')); await wait(600); };
  const same = (a, b, what, keys) => { for (const k of keys) if (a[k] !== b[k]) fail(`${what}: ${k} era ${a[k]} y ahora es ${b[k]}`); };
  const pelea = async () => { const e = await G(() => { const s = window.__GRAVEVOW__.scene(), x = s.enemies.find((e) => !e.dead && !/boss|elite/.test(e.id)); return [x.id, x.enemyId]; }); await G(([i, en]) => window.__GRAVEVOW__.actions.startCombat('pve', i, en), e); return e; };
  const pon = (id, hp) => G(([i, h]) => { const g = window.__GRAVEVOW__, c = structuredClone(g.getState().combat); const x = c.state.combatants.find((y) => (i ? y.id === i : y.control === 'player')); if (x.body) for (const r of Object.values(x.body.parts)) r.hp = Math.min(r.hp, h ? 1 : 0); x.hp = h; g.setState({ combat: c }); }, [id, hp]);
  await descend();

  // 1 · Nada más empezar: no se puede esquivar la pelea
  await pelea(); await myTurn(); let a = await st(); await f5(); await myTurn(); let b = await st();
  same(a, b, 'al empezar', ['ronda', 'vidas', 'azar', 'hp']);
  // 2 · A media pelea, tras un golpe
  await tap(T('act-attack')); await wait(300); if (!(await st()).fin) await myTurn(); a = await st(); await wait(2000); const t0 = (await st()).t; await f5(); b = await st();
  same(a, b, 'a media pelea', ['ronda', 'vidas', 'azar', 'hp', 'fin']); if (b.t > t0 + 1) fail(`recargar da ${b.t - t0} s más de reloj`);
  await shot('media-pelea');
  // 3 · Victoria: recargar en el resultado no repite la pelea ni duplica el saco
  if (!b.fin) { await myTurn(); await pon(await G(() => window.__GRAVEVOW__.getState().combat.state.combatants.find((x) => x.side === 'B').id), 1); for (let i = 0; i < 12 && !(await st()).fin; i++) { const x = await p.$(`${T('act-attack')}:not([disabled])`); if (x) await tap(T('act-attack')); await wait(500); } }
  a = await st(); if (a.fin !== 'victory') fail('no gana: ' + a.fin); await f5(); b = await st(); same(a, b, 'victoria', ['fin', 'sacos', 'xp']);
  await tap(T('btn-combat-continue')); await wait(900); b = await st(); if (b.muertos < 1) fail('tras recargar en la victoria, el enemigo sigue vivo en el mapa'); if (b.sacos > a.sacos) fail('se duplica el saco');
  await G(() => window.__GRAVEVOW__.setState({ modal: null })); await wait(2300);
  // 4 · Derrota: F5 en la pantalla de derrota, dos veces, y al continuar cuenta como muerte
  await pelea(); await myTurn(); await pon(null, 1);
  for (let i = 0; i < 30 && !(await st()).fin; i++) { const x = await p.$(`${T('act-guard')}:not([disabled])`); if (x) await tap(T('act-guard')); await wait(400); if (i > 3) await pon(null, 1).catch(() => 0); }
  a = await st(); if (a.fin !== 'defeat') fail('no pierde: ' + a.fin);
  for (let k = 0; k < 2; k++) { await f5(); b = await st(); same(a, b, 'derrota, recarga ' + (k + 1), ['fin', 'hp', 'pant']); }
  await shot('derrota-tras-f5');
  await tap(T('btn-combat-continue')); await p.reload(); await p.waitForFunction(() => window.__GRAVEVOW__?.getState().profile); await wait(1200); // F5 justo al pulsar «Continuar»
  b = await st();
  if (b.fin === 'defeat') { await tap(T('btn-combat-continue')); await wait(800); b = await st(); }
  const armas = await G(() => { const q = window.__GRAVEVOW__.getState().profile; return { muertes: q.stats.deaths, activa: !!q.activeExpedition, espada: q.backpack.some((x) => x?.itemId === 'iron_sword') || Object.values(q.equipment).some((x) => x?.itemId === 'iron_sword') }; });
  if (armas.muertes !== 1 || armas.activa || armas.espada) fail('la muerte no se ha aplicado: ' + JSON.stringify(armas));
  await end('recargar en combate:');
})().catch((e) => { console.log('FALLO:', e.message.split('\n')[0]); process.exit(1); });
