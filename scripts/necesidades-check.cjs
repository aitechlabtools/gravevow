// Necesidades: el catre de Grizk, comer y beber desde el objeto en el Estado del Bastión, el HUD, el desgaste por pulso con
// su aviso y el combate. Puesta al día el 23/12 (ya no hay botones «Comer…» ni aviso «Tienes bebida en la mochila»).
// Uso: node scripts/necesidades-check.cjs http://localhost:5173/play/ salida [dispositivo]
const [,, url = 'http://localhost:5173/play/', out = 'necesidades', dev] = process.argv;
(async () => {
  const { p, G, T, tap, fail, box, descend, myTurn, end, touch, phone, wait } = await require('./lib/partida.cjs')(url, dev, {
    items: [['water', 3], ['ration', 2]], patch: { needs: { sat: 50, hyd: 40, rest: 20 } } });
  const needs = () => G(() => { const s = window.__GRAVEVOW__.getState(); return (s.expedition ?? s.profile).needs; });
  const water = () => G(() => { const s = window.__GRAVEVOW__.getState(); return (s.expedition ?? s.profile).backpack.filter((x) => x?.itemId === 'water').reduce((a, x) => a + x.qty, 0); });
  await tap(T('tab-merchants')); await p.waitForSelector(T('vendor-list'));
  if ((await p.$$('[data-testid^=vendor-card-]')).length !== 8) fail('el Bastión no tiene los 8 mercaderes');
  await tap(T('vendor-grizk')); await tap(T('vendor-view-station')); await p.waitForSelector(T('btn-cot'));
  const cb = await box(T('btn-cot')); if (touch && cb.height < 43.5) fail('botón del catre menor de 44 px: ' + cb.height);
  await p.screenshot({ path: out + '-1.png' });
  await tap(T('btn-cot')); await wait(200);
  const n0 = await needs(); if (n0.rest !== 100 || n0.sat !== 50) fail('el catre no repuso solo el descanso: ' + JSON.stringify(n0));
  // Estado: lo que falta se ve, y se bebe desde el odre
  await tap(T('tab-estado')); await p.waitForSelector(T('estado-needs'));
  for (const k of ['sat', 'hyd', 'rest']) if (!(await p.$(T('need-' + k)))) fail('falta la necesidad ' + k);
  await p.screenshot({ path: out + '-estado.png' });
  const drink = async () => {
    const s = '[data-testid^=slot-backpack][data-item=water]';
    if (phone) await p.locator(s).first().dblclick(); else await G(() => { const e = document.querySelector('[data-testid^=slot-backpack][data-item=water]'); const i = +e.dataset.testid.split('-').pop(), g = window.__GRAVEVOW__.getState(); window.dispatchEvent(new CustomEvent('gv:desk-sheet', { detail: { loc: { kind: 'grid', container: 'backpack', index: i }, mode: g.expedition ? 'dungeon' : 'lobby' } })); });
    await p.waitForSelector(`.ui-drawer.open ${T('act-eat')}`); await wait(350);
    if (!(await p.textContent(`.ui-drawer.open ${T('item-food')}`)).includes('+30 hidratación')) fail('la ficha no dice lo que aporta el agua');
    await p.screenshot({ path: out + '-ficha.png' }); await tap(`.ui-drawer.open ${T('act-eat')}`); await wait(250);
    await G(() => document.querySelector('.ui-drawer.open [aria-label="Cerrar la ficha"]')?.click()); await wait(500);
  };
  await drink(); const hyd = (await needs()).hyd; if (!(hyd > 40)) fail('beber en la base no subió la hidratación: ' + hyd);
  // Mazmorra: HUD y desgaste por pulso
  await descend();
  await G(() => { const g = window.__GRAVEVOW__, e = g.getState().expedition; g.setState({ expedition: { ...e, needs: { sat: 50, hyd: 30.1, rest: 100 } } }); });
  await G(() => { const g = window.__GRAVEVOW__, c = g.getState().clock.pulses; g.actions.medicalPulse(c); g.actions.medicalPulse(c + 6); }); await wait(200);
  const n1 = await needs(); if (!(n1.hyd < 30 && n1.sat < 50)) fail('el pulso no gastó las necesidades: ' + JSON.stringify(n1));
  if (!(await p.$(T('hud-needs')))) fail('con sed, el HUD no enseña las necesidades');
  if (!(await p.textContent('body')).includes('Sed')) fail('no avisa de la sed al cruzar 30');
  await tap(T('hud-body')); await p.waitForSelector(T('body-modal')); await wait(300); await p.screenshot({ path: out + '-2.png' });
  if (!(await p.$(`${T('body-modal')} ${T('need-warn-hyd')}`))) fail('el Estado no avisa de la sed');
  await G(() => window.__GRAVEVOW__.actions.closeModal()); await wait(200);
  const w0 = await water(); await G(() => { const g = window.__GRAVEVOW__, i = g.getState().expedition.backpack.findIndex((x) => x?.itemId === 'water'); g.actions.eat({ kind: 'grid', container: 'backpack', index: i }); }); await wait(200);
  const n2 = await needs(); if (!(n2.hyd > 55 && (await water()) === w0 - 1)) fail('beber en la mazmorra no funcionó: ' + JSON.stringify(n2));
  await G(() => window.__GRAVEVOW__.actions.startCombat('pve', 'e_a', 'bandit')); await myTurn();
  if (!(await G(() => window.__GRAVEVOW__.getState().combat.state.combatants.find((c) => c.id === 'player').needs))) fail('el combatiente no lleva necesidades');
  await end();
})().catch((e) => { console.log('FALLO:', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
