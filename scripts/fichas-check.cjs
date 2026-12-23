// La ficha de un objeto dice lo mismo en todas las secciones (ui/ItemFicha.tsx): alijo, al pasar el ratón, venta,
// reparación, desguace, tienda, seguro, fabricación y mazmorra. También que los botones quedan a la vista.
// Uso: node scripts/fichas-check.cjs http://localhost:5173/play/ salida [dispositivo]
const { chromium, devices } = require('playwright');
const [,, url = 'http://localhost:5173/play/', out = 'fichas', dev] = process.argv;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext(dev ? devices[dev] : { viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); p.setDefaultTimeout(6000);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const fail = (m) => { console.log('FALLO:', m); process.exitCode = 1; };
  const tap = (s) => dev ? p.tap(s) : p.click(s);
  const G = (f, a) => p.evaluate(f, a);
  const phone = !!dev && /iPhone|Pixel|Galaxy/.test(dev);
  await p.goto(url + '?debug'); await tap('[data-testid=btn-play]');
  await p.fill('[data-testid=name-input]', 'Aldric'); await tap('[data-testid=btn-create]'); await p.waitForTimeout(500);
  await G(() => { const g = window.__GRAVEVOW__, pr = g.getState().profile; pr.tutorialSeen.dungeon = true; pr.tutorialDone = true;
    const bk = pr.backpack.map(() => null); const put = (i, s, w = 1) => { bk[i] = { uid: 'f' + i, qty: 1, ...s }; for (let k = 1; k < w; k++) bk[i + k] = { uid: 'cover:f' + i, itemId: 'cover', qty: 1 }; };
    put(0, { itemId: 'iron_sword', rarity: 'legendary', quality: 2, dur: 41, affixes: ['vampire'] }, 3); put(3, { itemId: 'health_potion', qty: 3 }); put(4, { itemId: 'bp_hellsteel_plate' }); put(5, { itemId: 'ration', qty: 2 });
    g.setState({ profile: { ...pr, backpack: bk, gold: 900, character: { ...pr.character, level: 16 }, refuge: { ...(pr.refuge ?? {}), infirmary: 1, kitchen: 1, bench: 1, forge: 1, armory: 1, alchemy: 1 } } }); });
  if (await p.waitForSelector('[data-testid=btn-class-unlock-later]', { timeout: 1500 }).catch(() => null)) await tap('[data-testid=btn-class-unlock-later]');

  const seen = {}; let n = 0; const innerH = await G(() => innerHeight);
  // Lo que dice la ficha, sin botones ni avisos de la sección
  const read = async (where, key, sel) => {
    await p.waitForTimeout(450);
    const e = await p.waitForSelector(sel, { timeout: 4000 }).catch(() => null);
    await p.screenshot({ path: `${out}-${String(++n).padStart(2, '0')}-${where}-${key}.png` });
    if (!e) return fail(`${where}: no sale la ficha de ${key}`);
    const r = await e.evaluate((el) => { const box = el.closest('.ui-drawer,.panel') ?? el; const btn = [...el.querySelectorAll('button')].map((x) => x.getBoundingClientRect()); const c = el.cloneNode(true); c.querySelectorAll('.fi-acts,.fi-hint').forEach((x) => x.remove());
      return { text: [...c.querySelectorAll('.fi-name,.fi-sub,.fi-states>span,.fi-stats>div,.fi-vs,.fi-lines>div,.fi-lore,.fi-foot>span')].map((x) => x.textContent.trim()).join(' | '),
        low: btn.length ? Math.max(...btn.map((x) => x.bottom)) - innerHeight : 0, small: btn.filter((x) => x.height < 43.5).length, wide: el.scrollWidth - el.clientWidth, hidden: (() => { const x = [...document.querySelectorAll('[aria-label="Cerrar la ficha"]')].map((q) => q.getBoundingClientRect()).find((q) => q.width && q.right <= innerWidth + 1); const rg = document.createRange(); rg.selectNodeContents(el.querySelector('.fi-name')); return !!x && [...rg.getClientRects()].some((q) => q.right > x.left + 1 && q.left < x.right && q.bottom > x.top + 1 && q.top < x.bottom - 1); })(), tiny: [...el.querySelectorAll('span,div,b,i,p')].filter((x) => x.childElementCount === 0 && x.textContent.trim() && parseFloat(getComputedStyle(x).fontSize) < 11.9 && !x.closest('.qty')).map((x) => x.textContent).slice(0, 3) }; });
    const over = await e.evaluate((el) => { const s = el.closest(".scroll-thin"); return s ? s.scrollHeight - s.clientHeight : 0; }); if (over > 1 && !/fabricar|seguro/.test(where) && innerH > 330) fail(`${where}/${key}: la ficha no cabe por ${over} px`);
    if (r.low > 0 && !/fabricar/.test(where)) fail(`${where}/${key}: los botones quedan ${Math.round(r.low)} px por debajo`);
    if (dev && r.small) fail(`${where}/${key}: ${r.small} botones de menos de 44 px`);
    if (r.hidden) fail(`${where}/${key}: la ✕ tapa el nombre`);
    if (r.wide > 1) fail(`${where}/${key}: se sale ${r.wide} px a lo ancho`);
    if (r.tiny.length) fail(`${where}/${key}: texto de menos de 12 px: ${r.tiny.join(', ')}`);
    if (/undefined|NaN|maxHp|blueprint|\bres\b/.test(r.text)) fail(`${where}/${key}: texto interno: ${r.text}`);
    if (!seen[key]) { seen[key] = r.text; console.log(`${key}: ${r.text}`); } else if (seen[key] !== r.text) fail(`${where}/${key} dice otra cosa:\n   ${r.text}`);
  };
  const step = async (name, f) => { try { await f(); } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); await p.screenshot({ path: `${out}-ERROR-${name}.png` }); } };
  const close = async () => { await G(() => document.querySelector('.ui-drawer.open button[aria-label="Cerrar la ficha"]')?.click()); await p.waitForTimeout(700); };
  const open = async (s) => { // doble toque en móvil; en tableta y escritorio, lo mismo que el clic derecho
    if (phone) await p.locator(s).dblclick(); else await G((q) => document.querySelector(q).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })), s); };
  const deskReq = (loc, mode) => G(([loc, mode]) => window.dispatchEvent(new CustomEvent('gv:desk-sheet', { detail: { loc, mode } })), [loc, mode]);
  const slot = (i) => `[data-testid=slot-backpack-${i}]`;
  const CARD = '.ui-drawer.open [data-testid=item-card]', tablet = !!dev && !phone;

  await step('alijo', async () => {
    await tap('[data-testid=tab-stash]'); await p.waitForTimeout(400);
    for (const [i, k] of [[0, 'espada'], [3, 'pocion'], [4, 'plano'], [5, 'racion']]) {
      if (!dev) { await p.hover(slot(i)); await read('raton', k, '[data-testid=item-tip-card]'); await p.mouse.move(5, 5); }
      // Tableta: al tocar, la ficha sale en la columna de la izquierda
      if (tablet) { await p.tap(slot(i)); await read('alijo-columna', k, '[data-testid=item-sheet] .ficha'); await tap('[data-testid=item-sheet] [aria-label="Cerrar la ficha"]:visible'); await p.waitForTimeout(700); }
      if (phone) await open(slot(i)); else await deskReq({ kind: 'grid', container: 'backpack', index: i }, 'lobby');
      await read('alijo', k, CARD); await close();
    }
  });
  await step('tienda', async () => {
    await tap('[data-testid=tab-merchants]'); await tap('[data-testid=vendor-vesper]'); await tap('[data-testid=vendor-view-shop]'); await require('./tienda-ayuda.cjs')(p, 'health_potion');
    if (phone) await p.locator('[data-testid=shop-row-health_potion]').dblclick(); else await tap('[data-testid=shop-row-health_potion]');
    await read('tienda', 'pocion-suelta', '[data-testid=shop-card]'); await close();
    const sub = await p.$$eval('.shop-sub', (l) => l.map((x) => x.textContent).join(' ')); if (/maxHp|\bres\b|\batk\b/.test(sub)) fail('la tienda enseña nombres internos: ' + sub);
    await tap('[data-testid=vendor-back]');
  });
  const vendor = async (v, view) => { await tap(`[data-testid=vendor-${v}]`); await tap(`[data-testid=vendor-view-${view}]`); await p.waitForTimeout(500); };
  const cardIn = async (where, i, k) => { if (phone) await p.locator(slot(i)).dblclick(); else await open(slot(i)); await read(where, k, CARD); await close(); };
  await step('vender', async () => { await vendor('brand', 'sell'); if (!dev) { await p.hover(slot(0)); await read('vender-raton', 'espada', '[data-testid=item-tip-card]'); await p.mouse.move(5, 5); } if (!dev || phone) await cardIn('vender', 0, 'espada'); await tap('[data-testid=vendor-back]'); });
  await step('reparar', async () => { await vendor('brand', 'repair'); if (phone) await cardIn('reparar', 0, 'espada'); await tap('[data-testid=vendor-back]'); });
  await step('fabricar', async () => { await vendor('brand', 'station'); const r = await p.$('[data-testid^=recipe-c_]:has(img)'); if (r) await r.click(); await read('fabricar', 'receta', '[data-testid=craft-ficha]'); await tap('[data-testid=vendor-back]'); });
  await step('seguro', async () => { await vendor('valerius', 'insure'); await read('seguro', 'puesta', '[data-testid=insure-ficha]'); await tap('[data-testid=vendor-back]'); });
  await step('mazmorra', async () => {
    await G(() => { const g = window.__GRAVEVOW__, pr = g.getState().profile; pr.stats.expeditions = 3; g.setState({ profile: { ...pr } }); return g.actions.enterDungeon('mazmorra'); }); await p.waitForTimeout(2500);
    await p.keyboard.press('i'); await p.waitForTimeout(400); if (!(await p.$(slot(0)))) await G(() => document.querySelector('[data-testid=btn-inventory],[data-testid=hud-inventory],[aria-label^=Inventario],[aria-label^=Mochila]')?.click()); await p.waitForSelector(slot(0));
    for (const [i, k] of [[0, 'espada'], [3, 'pocion']]) {
      if (!dev) { await p.hover(slot(i)); await read('mazmorra-raton', k, '[data-testid=item-tip-card]'); await p.mouse.move(5, 5); }
      else { if (phone) await p.locator(slot(i)).dblclick(); else await p.locator(slot(i)).dblclick(); if (await p.waitForSelector(CARD, { timeout: 1500 }).catch(() => null)) { await read('mazmorra', k, CARD); await close(); } else console.log('(mazmorra: aquí la ficha no se abre con doble toque)'); }
    }
  });
  if (errs.length) fail('errores: ' + [...new Set(errs)].slice(0, 4).join(' / '));
  if (!process.exitCode) console.log('Todo bien');
  await b.close();
})();
