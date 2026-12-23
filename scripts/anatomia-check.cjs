// Fase 4: anatomía. Silueta en el HUD, panel de heridas (venda y férula), tratamiento en combate,
// muerte por el tórax y enfermería de Vesper. Uso: node scripts/anatomia-check.cjs http://localhost:5173/play/ salida [dispositivo]
const [,, url = 'http://localhost:5173/play/', out = 'anatomia', dev] = process.argv;
(async () => {
  const { p, G, T, tap, fail, box, descend, part, end } = await require('./lib/partida.cjs')(url, dev, { level: 16, gold: 900,
    items: [['bandage', 3], ['splint', 1], ['tourniquet', 1]], patch: { wounds: { pct: { legL: 0.5 }, fractures: ['armR'] } } });
  // 1) Estado del Bastión: enseña la fractura y Vesper cura por oro
  await tap(T('tab-estado')); await p.waitForSelector(T('intendencia-status'));
  const vb = await box(T('cure-btn')); if (!vb || (dev && vb.height < 43.5)) fail('el botón de curarse no está o mide menos de 44 px');
  if (!(await p.$(T('body-wound-armR')))) fail('la silueta no marca la fractura');
  if (!/Fractura/i.test(await G(() => document.querySelector('[data-testid=body-row-armR] title')?.textContent ?? ''))) fail('el brazo no dice «Fractura»');
  await p.screenshot({ path: out + '-1.png' });
  // 2) Entrar herido: la silueta del HUD lo enseña y abre el panel
  await descend();
  const st0 = await G(() => { const e = window.__GRAVEVOW__.getState().expedition; return { hp: e.hp, frac: e.body.parts.armR.fracture, leg: e.body.parts.legL.hp }; });
  if (!st0.frac) fail('la fractura no viaja a la incursión');
  const hb = await box('[data-testid=hud-body]');
  if (!hb) fail('no hay silueta en el HUD');
  else if (dev && (hb.width < 44 || hb.height < 44)) fail('silueta del HUD menor de 44 px en táctil: ' + JSON.stringify(hb));
  await tap('[data-testid=hud-body]');
  await p.waitForSelector('[data-testid=body-modal]');
  await G(() => { const g = window.__GRAVEVOW__, e = g.getState().expedition; const body = structuredClone(e.body); body.parts.armL.bleed = 1; g.setState({ expedition: { ...e, body } }); });
  await p.waitForTimeout(150);
  await p.screenshot({ path: out + '-2.png' });
  // 27/11: se elige la cura en la mochila de la ventana y se toca la parte; donde no sirve se apaga
  const M = T('body-modal'), bag = `${M} ${T('dungeon-status-bag')}`;
  if (!(await p.isVisible(`${bag} [data-item=bandage]`))) await tap(`${M} ${T('status-side-bag')}`);
  await p.waitForTimeout(300);
  await tap(`${bag} [data-item=tourniquet]`); await p.waitForTimeout(200);
  if (!(await p.getAttribute(`${M} ${T('body-row-abdomen')}`, 'class')).includes('drop-no')) fail('ofrece torniquete en el abdomen');
  await tap(`${bag} [data-item=bandage]`); await p.waitForTimeout(200); await part('armL', M);
  await tap(`${bag} [data-item=splint]`); await p.waitForTimeout(200); await part('armR', M);
  const st1 = await G(() => { const e = window.__GRAVEVOW__.getState().expedition; const n = (id) => e.backpack.filter((x) => x && x.itemId === id).reduce((a, x) => a + x.qty, 0); return { bleed: e.body.parts.armL.bleed, frac: e.body.parts.armR.fracture, bandages: n('bandage'), splints: n('splint') }; });
  if (st1.bleed !== 0 || st1.frac || st1.bandages !== 2 || st1.splints !== 0) fail('los tratamientos no se aplicaron bien: ' + JSON.stringify(st1));
  await tap('[data-testid=body-close]');
  // 3) Combate: el sangrado aparece como remedio en la mochila y gasta el turno
  await G(() => window.__GRAVEVOW__.actions.startCombat('pve', 'e_a', 'bandit'));
  for (let k = 0; k < 40 && !(await p.$('[data-testid=act-attack]:not([disabled])')); k++) await p.waitForTimeout(150);
  await G(() => { const st = window.__GRAVEVOW__.getState().combat.state; const pl = st.combatants.find((c) => c.id === 'player'); pl.body.parts.legR.bleed = 2; });
  await G(() => window.__GRAVEVOW__.setState({ combat: { ...window.__GRAVEVOW__.getState().combat } }));
  if (!(await p.$(T('combat-body')))) fail('la ficha de combate no enseña la silueta');
  await tap('[data-testid=act-bag]'); await p.waitForTimeout(150);
  await p.screenshot({ path: out + '-3.png' });
  const tq = await p.$('[data-testid=treat-tourniquet-legR]');
  if (!tq) fail('no se ofrece el torniquete para el sangrado grave de la pierna');
  else { await tq.click(); await p.waitForTimeout(400); }
  const st2 = await G(() => { const pl = window.__GRAVEVOW__.getState().combat.state.combatants.find((c) => c.id === 'player'); return { bleed: pl.body.parts.legR.bleed, hp: pl.hp }; });
  if (st2.bleed !== 0) fail('el torniquete no cortó el sangrado en combate');
  // 3b) Cirugía en combate: brazo izquierdo a cero, enemigo aturdido; dos turnos y la región vuelve
  await G(() => {
    const g = window.__GRAVEVOW__, s = g.getState(), bp = [...s.expedition.backpack];
    const i = bp.findIndex((x) => !x); bp[i] = { uid: 'cir1', itemId: 'surgery_kit', qty: 1 };
    const st = s.combat.state, pl = st.combatants.find((c) => c.id === 'player');
    pl.body.parts.armL.hp = 0; pl.body.parts.legL.fracture = true;
    st.combatants.find((c) => c.side === 'B').statuses.push({ id: 'stun', turns: 6 });
    g.setState({ expedition: { ...s.expedition, backpack: bp }, combat: { ...s.combat } });
  });
  for (let k = 0; k < 40 && !(await p.$('[data-testid=act-bag]:not([disabled])')); k++) await p.waitForTimeout(150);
  await tap('[data-testid=act-bag]'); await p.waitForTimeout(150);
  const surg = await p.$('[data-testid=treat-surgery-armL]');
  if (!surg) fail('no se ofrece la cirugía en combate');
  else {
    await surg.click(); await p.waitForTimeout(500);
    for (let k = 0; k < 40 && !(await p.$('[data-testid=act-surgery]:not([disabled])')); k++) await p.waitForTimeout(150);
    await p.screenshot({ path: out + '-3b.png' });
    await tap('[data-testid=act-surgery]'); await p.waitForTimeout(400);
    const arm = await G(() => window.__GRAVEVOW__.getState().combat.state.combatants.find((c) => c.id === 'player').body.parts.armL);
    if (!(arm.hp > 0 && arm.operated)) fail('la cirugía en combate no levantó el brazo: ' + JSON.stringify(arm));
  }
  // 4) El tórax a cero es la muerte aunque quede vida en el resto
  await G(() => { const st = window.__GRAVEVOW__.getState().combat.state; const pl = st.combatants.find((c) => c.id === 'player'); pl.body.parts.thorax.hp = 1; pl.stats.def = 0; pl.stats.eva = 0; for (const c of st.combatants) if (c.side === 'B') c.statuses = []; });
  for (let i = 0; i < 40; i++) {
    const o = await G(() => window.__GRAVEVOW__.getState().combat?.state.outcome ?? null);
    if (o) break;
    await G(() => { const st = window.__GRAVEVOW__.getState().combat?.state; const pl = st?.combatants.find((x) => x.id === 'player'); if (pl && pl.hp > 0) { pl.body.parts.thorax.hp = 1; pl.body.parts.head.hp = 1; } }).catch(() => {});
    const a = await p.$('[data-testid=act-defend]:not([disabled]), [data-testid=act-attack]:not([disabled])'); if (a) await a.click();
    await p.waitForTimeout(300);
  }
  const end4 = await G(() => { const st = window.__GRAVEVOW__.getState().combat?.state; const pl = st?.combatants.find((x) => x.id === 'player'); const rest = pl ? Object.entries(pl.body.parts).filter(([r]) => r !== 'head' && r !== 'thorax').reduce((n, [, v]) => n + v.hp, 0) : 0; return { outcome: st?.outcome ?? null, hp: pl?.hp, rest }; });
  if (end4.outcome === 'defeat' && !(end4.hp === 0 && end4.rest > 0)) fail('muerte sin vida en el resto (no es por región vital): ' + JSON.stringify(end4));
  await p.screenshot({ path: out + '-4.png' });
  await end(JSON.stringify({ entrada: st0, tratado: st1, combate: st2, final: end4 }));
})().catch((e) => { console.log('FALLO:', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
