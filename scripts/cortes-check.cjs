// Botones cortados o tapados (23/12, punto 7): abre pantallas, ventanas y combate en varios tamaños y comprueba que cada botón
// visible se ve entero, no lo tapa otra cosa y no se sale de la pantalla. Lo que está al borde de una lista desplazable no cuenta.
// Uso: node scripts/cortes-check.cjs http://localhost:5173/play/ salida [tamaño,…|todos]
const { chromium, devices } = require('playwright');
const [,, URL = 'http://localhost:5173/play/', OUT = 'cortes', ONLY = 'todos'] = process.argv;
require('fs').mkdirSync(OUT, { recursive: true });
const M = (w, h) => ({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const SIZES = { 'pc-1440': { viewport: { width: 1440, height: 900 } }, 'pc-1366': { viewport: { width: 1366, height: 650 } }, 'ipad-pro11': devices['iPad Pro 11 landscape'], 'iphone14': devices['iPhone 14 landscape'], 'iphone-se': M(667, 375) };
const probe = () => {
  const out = [], W = innerWidth, H = innerHeight;
  const layers = [...document.querySelectorAll('[data-modal], .ui-drawer.open, [data-testid=combat]')], top = layers.at(-1);
  for (const e of (top ?? document).querySelectorAll('button, [role=button], a.btn')) {
    const s = getComputedStyle(e), r = e.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || s.visibility === 'hidden' || +s.opacity === 0 || s.pointerEvents === 'none' || e.closest('[aria-hidden=true]')) continue;
    if (/^body-row-/.test(e.dataset.testid ?? '')) continue; // zonas del cuerpo: el dibujo va encima y también responde
    const name = e.dataset.testid || (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 28);
    let scroll = false, cut = 0, l = r.left, t = r.top, rr = r.right, b = r.bottom;
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
      const c = getComputedStyle(a); if (!/hidden|auto|scroll|clip/.test(c.overflowX + c.overflowY)) continue;
      if (/auto|scroll/.test(c.overflowY) && a.scrollHeight > a.clientHeight + 1) { scroll = true; break; }
      const q = a.getBoundingClientRect(); cut = Math.max(cut, q.left - l, q.top - t, rr - q.right, b - q.bottom);
    }
    if (scroll) continue;
    if (cut > 2) out.push(`cortado ${Math.round(cut)} px: ${name}`);
    if (l < -1 || t < -1 || rr > W + 1 || b > H + 1) { out.push(`fuera de la pantalla: ${name}`); continue; }
    const hit = document.elementFromPoint((l + rr) / 2, (t + b) / 2);
    if (hit && !e.contains(hit) && !hit.contains(e)) out.push(`tapado por ${hit.dataset?.testid || String(hit.className).slice(0, 40) || hit.tagName}: ${name}`);
  }
  return [...new Set(out)];
};
(async () => {
  const b = await chromium.launch(); let n = 0;
  for (const [size, o] of Object.entries(SIZES)) {
    if (ONLY !== 'todos' && !ONLY.split(',').includes(size)) continue;
    const c = await b.newContext(o); await c.addInitScript(() => { try { localStorage.setItem('gv-consent', '{"analytics":false}'); } catch {} });
    const p = await c.newPage(); p.setDefaultTimeout(6000); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const G = (f, a) => p.evaluate(f, a), A = (f, ...a) => p.evaluate(([f, a]) => window.__GRAVEVOW__.actions[f](...a), [f, a]);
    const look = async (name) => { await p.waitForTimeout(500); const r = await G(probe); await p.screenshot({ path: `${OUT}/${size}-${name}.png` }); for (const x of r) { n++; console.log(`✗ ${size} | ${name} | ${x}`); } };
    const click = async (id) => { const e = await p.$(`[data-testid="${id}"]`); if (!e || !(await e.isVisible())) return false; return (o.hasTouch ? e.tap({ timeout: 2500 }) : e.click({ timeout: 2500 })).then(() => true, () => false); };
    // En táctil, doble toque (con ratón el juego cambiaría a la interfaz de escritorio)
    const dbl = async (sel) => { if (!o.hasTouch) return p.dblclick(sel, { timeout: 3000 }); const q = await (await p.waitForSelector(sel, { timeout: 3000 })).boundingBox(), x = q.x + q.width / 2, y = q.y + q.height / 2; await p.touchscreen.tap(x, y); await p.waitForTimeout(90); await p.touchscreen.tap(x, y); };
    const step = async (name, f) => { try { await f(); } catch (e) { console.log('?', size, name, String(e.message).split('\n')[0]); } };
    await p.goto(URL + '?debug'); await p.waitForSelector('[data-testid=btn-play]'); await look('inicio');
    await click('btn-play'); await p.waitForSelector('[data-testid=name-input]'); await look('crear');
    await click('seg-aspecto'); await look('aspecto'); await click('look-done');
    await p.fill('[data-testid=name-input]', 'Aldric'); await click('btn-create'); await p.waitForSelector('[data-testid=tab-stash]');
    await G(() => { const g = window.__GRAVEVOW__, pr = g.getState().profile, set = (i, q = 1) => ({ uid: 'z' + i, itemId: i, qty: q });
      g.setState({ profile: { ...pr, gold: 5000, tutorialSeen: { ...pr.tutorialSeen, dungeon: true }, character: { ...pr.character, level: 30 }, equipment: { ...pr.equipment, mainHand: set('knight_sword'), offHand: set('bastion_shield'), helmet: set('knight_helm'), armor: set('chainmail') } } }); });
    for (const t of ['play', 'character', 'crafts', 'stash', 'estado', 'merchants', 'quests', 'bestiary', 'shop']) { await click('tab-' + t); await look(t); }
    await step('ajustes', async () => { await p.keyboard.press('Escape'); await look('ajustes'); await p.keyboard.press('Escape'); await p.waitForTimeout(200); });
    await step('ficha', async () => { await click('tab-stash'); await dbl('[data-testid=slot-equip-mainHand]'); await look('ficha-espada'); await p.keyboard.press('Escape'); await G(() => document.querySelector('.ui-drawer-shade')?.click()); await p.waitForTimeout(300); if (await p.$('[data-testid=settings]')) await p.keyboard.press('Escape'); });
    await step('oficios', async () => { await click('tab-merchants'); await p.waitForTimeout(200); for (const v of ['vesper', 'nira', 'orik', 'garth', 'eldrin', 'grizk', 'valerius', 'brand']) { await click('tab-merchants'); if (!(await click('vendor-' + v))) continue; for (const id of await p.$$eval('[data-testid^="vendor-view-"]', (l) => l.map((e) => e.dataset.testid))) if (await click(id)) await look(`${v}-${id.slice(12)}`); await click('vendor-back'); } });
    await step('mision', async () => { await click('tab-quests'); await (o.hasTouch ? p.tap('[data-testid^=quest-open-]') : p.click('[data-testid^=quest-open-]')); await look('ventana-mision'); await p.keyboard.press('Escape'); });
    await click('tab-play'); await p.waitForTimeout(200); await click('btn-enter-dungeon');
    await step('mazmorra', async () => { await p.waitForSelector('[data-testid=btn-inventory]', { timeout: 15000 }); await p.waitForTimeout(1200); await look('mazmorra'); });
    await step('inventario', async () => { await A('openModal', { type: 'inventory' }); await look('inventario'); await dbl('[data-testid=dungeon-inventory] [data-testid=slot-equip-mainHand]').catch(() => {}); await look('inventario-ficha'); await A('closeModal'); });
    await step('estado', async () => { await A('openModal', { type: 'body' }); await look('estado-mazmorra'); await A('closeModal'); });
    await step('cofre', async () => { await A('openChest', 'cc', 'common', true); await look('cofre'); await A('closeModal'); });
    await step('pausa', async () => { await A('openModal', { type: 'pause' }); await look('pausa'); await A('closeModal'); });
    await step('rival', async () => { await A('interactRival'); await look('encuentro'); if (await click('rival-talk')) await look('encuentro-hablar'); await A('closeModal'); });
    await step('combate', async () => { await A('startCombat', 'pve', 'e_x', 'skeleton'); await p.waitForSelector('[data-testid=act-attack]:not([disabled])', { timeout: 20000 }); await look('combate');
      for (const a of ['act-attack', 'act-special', 'act-item', 'act-items', 'act-more', 'act-flee']) { if (a === 'act-flee') continue; if (await click(a)) { await look('combate-' + a.slice(4)); if (!(await click('btn-menu-back'))) await p.keyboard.press('Escape'); await p.waitForTimeout(500); await p.waitForSelector('[data-testid=act-attack]:not([disabled])', { timeout: 15000 }).catch(() => {}); } } });
    if (errs.length) console.log('ERRORES', size, errs.slice(0, 3).join(' | '));
    await c.close();
  }
  console.log(n ? `BOTONES CON FALLO: ${n}` : 'ningún botón cortado ni tapado'); await b.close(); process.exit(n ? 1 : 0);
})();
