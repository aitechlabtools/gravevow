// Barras de desplazamiento innecesarias (23/12, cambio 8): abre las pantallas en varios tamaños y apunta cada zona que se
// desborda. Un desborde pequeño (menos de 60 px o del 12 %) casi siempre es un fallo de medida, no contenido de más.
// Uso: node scripts/barras-check.cjs http://localhost:5173/play/ salida [tamaño|todos] [nuevo|lleno]
const { chromium, devices } = require('playwright');
const fs = require('fs');
const [,, URL = 'http://localhost:5173/play/', OUT = 'barras', ONLY = 'todos', ESTADO = 'lleno'] = process.argv;
const T = (w, h) => ({ viewport: { width: w, height: h } });
const M = (w, h) => ({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const SIZES = {
  'pc-1920': T(1920, 950), 'pc-1440': T(1440, 900), 'pc-1536': T(1536, 730), 'pc-1366': T(1366, 650), 'pc-1280': T(1280, 720),
  'ipad-pro11': devices['iPad Pro 11 landscape'], 'ipad-mini': M(1024, 768), 'iphone14': devices['iPhone 14 landscape'], 'iphone-se': M(667, 375), 'android': M(915, 412),
};
const probe = () => {
  const r = [];
  for (const e of document.querySelectorAll('*')) {
    const s = getComputedStyle(e); if (!/auto|scroll/.test(s.overflowY + s.overflowX)) continue;
    const b = e.getBoundingClientRect(); if (b.width < 8 || b.height < 8 || s.visibility === 'hidden') continue;
    const dy = /auto|scroll/.test(s.overflowY) ? e.scrollHeight - e.clientHeight : 0, dx = /auto|scroll/.test(s.overflowX) ? e.scrollWidth - e.clientWidth : 0;
    if (dy > 0 || dx > 0) r.push({ q: e.dataset.testid || e.closest('[data-testid]')?.dataset.testid + ' > .' + String(e.className).split(' ').slice(0, 3).join('.'), dy, dx, h: e.clientHeight });
  }
  return r;
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(); let small = 0;
  for (const [n, o] of Object.entries(SIZES)) {
    if (ONLY !== 'todos' && !ONLY.split(',').includes(n)) continue;
    const c = await b.newContext(o); await c.addInitScript(() => { try { localStorage.setItem('gv-consent', '{"analytics":false}'); } catch {} });
    const p = await c.newPage(); p.setDefaultTimeout(8000);
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const G = (f, a) => p.evaluate(f, a);
    const look = async (name) => {
      await p.waitForTimeout(350);
      for (const x of await G(probe)) {
        const bad = !(/^class-about/.test(x.q)) && (x.dy > 0 && (x.dy < 60 || x.dy < x.h * 0.12)) || x.dx > 0; if (bad) small++;
        console.log(`${bad ? '✗' : '·'} ${n} | ${name} | ${x.q} | vertical ${x.dy} de ${x.h}${x.dx ? ' | horizontal ' + x.dx : ''}`);
        if (bad) await p.screenshot({ path: `${OUT}/${n}-${name}.png` }).catch(() => {});
      }
    };
    const click = async (id) => { const e = await p.$(`[data-testid="${id}"]`); if (!e || !(await e.isVisible())) return false; await (o.hasTouch ? e.tap({ timeout: 3000 }) : e.click({ timeout: 3000 })).catch(() => {}); return true; };
    await p.goto(URL + '?debug'); await p.waitForSelector('[data-testid=btn-play]'); await look('inicio');
    await click('btn-play'); await p.waitForSelector('[data-testid=name-input]'); await look('crear');
    await p.fill('[data-testid=name-input]', 'Aldric'); await click('btn-create'); await p.waitForSelector('[data-testid=tab-stash]');
    if (ESTADO === 'lleno') await G(() => {
      const g = window.__GRAVEVOW__, pr = g.getState().profile;
      const refuge = Object.fromEntries(Object.keys(pr.refuge ?? {}).map((k) => [k, pr.refuge[k]]));
      g.setState({ profile: { ...pr, gold: 5000, questRuns: 60, refuge, character: { ...pr.character, level: 30 }, equipment: { ...pr.equipment, armor: { uid: 'ar', itemId: 'chainmail', qty: 1 }, weapon: { uid: 'we', itemId: 'iron_sword', qty: 1 } } } });
    });
    const shut = async () => { for (let i = 0; i < 3; i++) { const x = await p.$('[data-testid=settings]'); if (x) await p.keyboard.press('Escape'); } };
    for (const t of ['play', 'character', 'crafts', 'stash', 'estado', 'merchants', 'quests', 'bestiary', 'shop']) {
      if (!(await click('tab-' + t))) { console.log('?', n, 'sin pestaña', t); continue; }
      await look(t);
      if (t === 'stash') {
        for (const s of ['seg-gear', 'seg-bag', 'seg-stash']) if (await click(s)) await look('stash-' + s);
        await click('seg-gear');
        const w = await p.$('[data-testid=slot-equipment-weapon], [data-testid=equip-weapon]'); if (w) { await (o.hasTouch ? w.tap() : w.click()).catch(() => {}); await look('stash-ficha'); }
        await p.keyboard.press('Escape'); await shut();
      }
      if (t === 'crafts') for (const id of await p.$$eval('[data-testid^="craft-tab-"],[data-testid^="station-tab-"],[data-testid^="craft-"][role=tab]', (l) => l.map((e) => e.dataset.testid))) if (await click(id)) await look('oficio-' + id);
      if (t === 'merchants') for (const v of ['vesper', 'nira', 'orik', 'garth', 'eldrin', 'grizk', 'valerius', 'brand']) {
        await click('tab-merchants'); if (!(await click('vendor-' + v))) continue; await look('mercader-' + v);
        for (const id of await p.$$eval('[data-testid^="vendor-view-"]', (l) => l.map((e) => e.dataset.testid))) if (await click(id)) await look(`mercader-${v}-${id.slice(12)}`);
        for (const back of ['vendor-back', 'btn-back', 'vendors-back']) if (await click(back)) break;
      }
    }
    // Mazmorra: inventario, ficha, estado
    await shut(); await click('tab-play'); await p.waitForTimeout(300);
    await click('btn-enter-dungeon'); const dun = await p.waitForSelector('[data-testid=btn-inventory]', { timeout: 15000 }).catch(() => null);
    if (!dun) { console.log('?', n, 'no entra en la mazmorra'); await p.screenshot({ path: `${OUT}/${n}-noentra.png` }); } else {
      await p.waitForTimeout(1200); await look('mazmorra');
      await G(() => window.__GRAVEVOW__.actions.openModal({ type: 'inventory' })); await p.waitForSelector('[data-testid=dungeon-inventory]'); await look('mazmorra-inventario');
      await p.screenshot({ path: `${OUT}/${n}-inv.png` });
      const s = await p.$('[data-testid=dungeon-inventory] [data-testid^=slot-backpack-]:not(.empty)'); if (s) { if (o.hasTouch) { await s.tap().catch(() => {}); await p.waitForTimeout(90); await s.tap().catch(() => {}); } else await s.dblclick().catch(() => {}); await look('mazmorra-ficha'); }
      await G(() => { window.__GRAVEVOW__.actions.closeModal(); window.__GRAVEVOW__.actions.openChest('barras', 'common', true); }); await look('mazmorra-cofre');
      await G(() => { window.__GRAVEVOW__.actions.closeModal(); window.__GRAVEVOW__.actions.openModal({ type: 'body' }); }); await look('mazmorra-estado');
    }
    if (errs.length) console.log('ERRORES', n, errs.slice(0, 3).join(' | '));
    await c.close();
  }
  console.log(small ? `SOSPECHOSAS: ${small}` : 'ninguna barra innecesaria');
  await b.close(); process.exit(small ? 1 : 0);
})();
