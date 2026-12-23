// Manejo de objetos: ▲ de mejora, comparación en la ficha, «Vaciar mochila», venta de varios marcados con su total y
// recompra. Puesta al día el 23/12 (ya no hay «Guardar materiales» ni «Marcar materiales»).
// Uso: node scripts/objetos-check.cjs http://localhost:5173/play/ salida [dispositivo]
const [,, url = 'http://localhost:5173/play/', out = 'objetos', dev] = process.argv;
(async () => {
  const cover = (uid) => ['cover', 1, { uid: 'cover:' + uid }];
  const { p, G, T, tap, fail, end, phone, wait } = await require('./lib/partida.cjs')(url, dev, { gold: 0, items: [
    ['knight_sword', 1, { uid: 'k', rarity: 'rare' }], cover('k'), cover('k'), ['health_potion', 4], ['iron_ore', 6], ['bone_dust', 5]] });
  const st = () => G(() => { const pr = window.__GRAVEVOW__.getState().profile; const l = (g) => g.filter((x) => x && x.itemId !== 'cover' && !x.gold && x.itemId !== 'gold_coins').map((x) => x.itemId).sort().join(); return { gold: pr.gold, bp: l(pr.backpack), stash: l(pr.stash) }; });
  const items = () => G(() => { const g = window.__GRAVEVOW__, pr = g.getState().profile, bp = pr.backpack.map(() => null); [['health_potion', 4], ['iron_ore', 6], ['bone_dust', 5]].forEach(([itemId, qty], i) => { bp[i] = { uid: 'v' + i, itemId, qty }; }); g.setState({ profile: { ...pr, backpack: bp } }); });
  await tap(T('tab-stash')); await wait(400);
  if (!(await p.$(T('slot-upgrade')))) fail('la espada mejor no lleva ▲');
  // Ficha: compara con lo puesto
  if (phone) await p.locator(T('slot-backpack-0')).dblclick(); else await G(() => window.dispatchEvent(new CustomEvent('gv:desk-sheet', { detail: { loc: { kind: 'grid', container: 'backpack', index: 0 }, mode: 'lobby' } })));
  await wait(500); const cmp = await p.textContent(`.ui-drawer.open ${T('item-card-compare')}`); if (!/^Frente a /.test(cmp)) fail('la ficha no compara: ' + cmp);
  await p.screenshot({ path: out + '-1-comparar.png' });
  await tap('.ui-drawer.open [aria-label="Cerrar la ficha"]'); await wait(700);
  // Vaciar mochila
  await tap(T('empty-backpack')); await wait(300);
  if (await p.$(T('btn-confirm-empty'))) { await p.screenshot({ path: out + '-2-vaciar.png' }); await tap(T('btn-confirm-empty')); await wait(300); }
  let s = await st(); if (s.bp || !s.stash.includes('knight_sword') || !s.stash.includes('iron_ore')) fail('vaciar la mochila no lo guardó todo: ' + JSON.stringify(s));
  // Venta: marcar todo y vender, con su total
  await items(); await tap(T('tab-merchants')); await tap(T('vendor-nira')); await tap(T('vendor-view-sell')); await wait(400);
  await tap(T('mark-all')); await wait(300);
  const n = (await p.$$(T('sale-row'))).length; if (!n) fail('«Marcar todo» no marca nada');
  const total = +(await p.textContent(T('sale-total'))).replace(/\D/g, ''); if (!(total > 0)) fail('el total de la venta es ' + total);
  await p.screenshot({ path: out + '-3-venta.png' });
  const g0 = (await st()).gold; await tap(T('btn-sell-marked')); await wait(300); if (await p.$(T('btn-confirm-sell'))) { await tap(T('btn-confirm-sell')); await wait(300); }
  s = await st(); if (s.gold - g0 !== total) fail(`cobra ${s.gold - g0} y el total decía ${total}`);
  // Recompra
  if (!(await p.$(T('buyback-0')))) fail('no sale la recompra'); else { await tap(T('buyback-0')); await wait(300); const r = await st(); if (!(r.gold < s.gold && r.bp.length + r.stash.length > s.bp.length + s.stash.length)) fail('recomprar no devolvió el objeto: ' + JSON.stringify(r)); }
  await p.screenshot({ path: out + '-4-recompra.png' });
  await end(`(vendidas ${n}, total ${total})`);
})().catch((e) => { console.log('FALLO:', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
