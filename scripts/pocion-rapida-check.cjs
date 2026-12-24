// Poción rápida (24/12): hueco junto al bolsillo, arrastrar para elegir, Q, y todas las curas en la mochila de combate.
// Uso: node scripts/pocion-rapida-check.cjs http://localhost:5173/play/ [carpeta] [dispositivo de Playwright]
const start = require('./lib/partida.cjs');
const url = process.argv[2] || 'http://localhost:5173/play/', out = process.argv[3], dev = process.argv[4];
(async () => {
  const items = [['health_potion', 3], ['greater_health_potion', 2], ['lily_elixir', 2], ['ash_potion', 1], ['focus_tonic', 2], ['greater_focus_tonic', 1], ['bandage', 3], ['ration', 1]];
  const { p, G, T, tap, fail, box, descend, myTurn, end, touch, wait } = await start(url, dev, { items, level: 19 });
  const shot = (n) => out && p.screenshot({ path: `${out}/${dev ? dev.replace(/\W+/g, '-') : 'pc'}-${n}.png` });
  const chosen = () => G(() => window.__GRAVEVOW__.getState().profile.quickPotion ?? null);
  const qty = (id) => G((i) => window.__GRAVEVOW__.getState().expedition.backpack.reduce((n, x) => n + (x?.itemId === i ? x.qty : 0), 0), id);
  const drag = async (from, to) => {
    const a = await box(from), b = await box(to), A = [a.x + a.width / 2, a.y + a.height / 2], B = [b.x + b.width / 2, b.y + b.height / 2 + (touch ? 46 : 0)]; // con el dedo, el objeto va 46 px por encima
    if (!touch) { await p.mouse.move(...A); await p.mouse.down(); await p.mouse.move(...B, { steps: 10 }); await wait(100); await p.mouse.up(); }
    else { const c = await p.context().newCDPSession(p); const t = (type, q) => c.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1] }] : [] }); await t('touchStart', A); await wait(450); for (let i = 1; i <= 10; i++) { await t('touchMove', [A[0] + (B[0] - A[0]) * i / 10, A[1] + (B[1] - A[1]) * i / 10]); await wait(25); } await t('touchEnd'); }
    await wait(450);
  };
  const inside = async (sel, what) => { const b = await box(sel), v = p.viewportSize(); if (!b) return fail(`no está ${what}`); if (b.width < 43.5 || b.height < 43.5) fail(`${what} mide ${b.width}×${b.height}`); if (b.x < 0 || b.y < 0 || b.x + b.width > v.width + 1 || b.y + b.height > v.height + 1) fail(`${what} se sale de la pantalla`); };
  const Q = T('quick-potion');
  // Misma distribución en todas partes: poción a la izquierda y bolsillo a la derecha, alineados con la mochila (en móvil, dentro de la mazmorra, el bolsillo va en columna a la derecha)
  const layout = async (where) => { const r = await G(() => { const b = (e) => e?.getBoundingClientRect(); const cells = [...document.querySelectorAll('[data-testid=grid-backpack] .slot')].map(b), pk = [...document.querySelectorAll('[data-testid=grid-pocket] .slot')].map(b), q = b(document.querySelector('[data-testid=quick-potion]')); return { L: Math.min(...cells.map((c) => c.left)), R: Math.max(...cells.map((c) => c.right)), pl: Math.min(...pk.map((c) => c.left)), pr: Math.max(...pk.map((c) => c.right)), ql: q.left, qr: q.right, txt: document.querySelector('[data-testid=quick-potion]').textContent }; });
    if (/[Q0-9]/.test(r.txt)) fail(`${where}: sobra texto en el hueco: ${r.txt}`);
    if (r.pl >= r.R) return; // bolsillo en columna
    if (r.qr > r.pl) fail(`${where}: la poción no está a la izquierda del bolsillo`);
    if (Math.abs(r.ql - r.L) > 2 || Math.abs(r.pr - r.R) > 2) fail(`${where}: no se alinea con la mochila (izq ${(r.ql - r.L).toFixed(1)}, der ${(r.pr - r.R).toFixed(1)})`); };
  await tap(T('tab-stash')); await wait(500); await p.$eval(Q, (e) => e.scrollIntoView({ block: 'end' })); await wait(200);
  if (!(await p.$(Q))) fail('no está el hueco en el Alijo');
  await layout('Alijo'); await shot('alijo');
  await descend();
  await G(() => window.__GRAVEVOW__.actions.openModal({ type: 'inventory' })); await wait(600);
  await inside(Q, 'el hueco'); await layout('mazmorra');
  // El primer toque en la mazmorra pone la pantalla completa, y ese cambio corta el gesto siguiente: se hace antes de medir nada
  if (touch) { await drag('[data-testid=grid-backpack] [data-item=bandage]', Q); await wait(500); await drag('[data-testid=grid-backpack] [data-item=bandage]', Q); }
  await drag('[data-testid=grid-backpack] [data-item=focus_tonic]', Q); if (await chosen()) fail('deja elegir un tónico');
  await drag('[data-testid=grid-backpack] [data-item=lily_elixir]', Q); if ((await chosen()) !== 'lily_elixir') fail('arrastrar no elige la poción: ' + (await chosen()));
  if ((await qty('lily_elixir')) !== 2) fail('elegir la poción la mueve o la gasta');
  await shot('elegida');
  await tap(Q); await wait(200); if (await chosen()) fail('tocar el hueco no vuelve a automático');
  await drag('[data-testid=grid-backpack] [data-item=lily_elixir]', Q);
  await G(() => window.__GRAVEVOW__.setState({ modal: null, toasts: [] })); await wait(300);
  // Herido: Q (o el botón) bebe la elegida
  await G(() => { const g = window.__GRAVEVOW__, e = g.getState().expedition, body = JSON.parse(JSON.stringify(e.body)); for (const r of Object.values(body.parts)) if (typeof r?.hp === 'number') r.hp = Math.ceil(r.hp * 0.4); g.setState({ expedition: { ...e, body, hp: Math.round(e.hp * 0.4) } }); });
  if (touch) await tap(T('touch-potion')); else await p.keyboard.press('q');
  await wait(400); if ((await qty('lily_elixir')) !== 1) fail('Q no bebe la elegida');
  // Combate: salen todas y la mayor cura
  await G(() => window.__GRAVEVOW__.actions.startCombat('pve', 'e_x', 'skeleton')); await myTurn(); await tap(T('act-bag')); await wait(400);
  for (const id of ['health_potion', 'greater_health_potion', 'lily_elixir', 'ash_potion', 'focus_tonic', 'greater_focus_tonic']) if (!(await p.$(T('use-' + id)))) fail('falta en la mochila de combate: ' + id); else await inside(T('use-' + id), id);
  const cut = await G(() => [...document.querySelectorAll('[data-testid=bag-menu] .cmd')].filter((c) => { const r = c.getBoundingClientRect(); return [...c.querySelectorAll('.cmd-label, .cmd-sub')].some((t) => { const q = t.getBoundingClientRect(); return q.right > r.right + 1 || q.bottom > r.bottom + 1 || q.top < r.top - 1; }); }).map((c) => c.textContent)); if (cut.length) fail('textos que se salen: ' + cut.join(' | '));
  await shot('combate');
  await G(() => { const c = window.__GRAVEVOW__.getState().combat.state.combatants.find((x) => x.control === 'player'); for (const r of Object.values(c.body.parts)) if (typeof r?.hp === 'number') r.hp = Math.ceil(r.hp * 0.3); c.hp = 20; });
  await tap(T('use-ash_potion')); await wait(900); if ((await qty('ash_potion')) !== 0) fail('la de flor de ceniza no se gasta en combate');
  if (!(await G(() => window.__GRAVEVOW__.getState().combat.state.log.some((l) => /flor de ceniza/i.test(l))))) fail('el combate no cuenta la poción');
  await end('poción rápida:');
})().catch((e) => { console.log('FALLO:', e.message.split('\n')[0]); process.exit(1); });
