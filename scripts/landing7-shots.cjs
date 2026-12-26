// Capturas de la landing v7 (23/12): juego real con ?debug, a 1280×720 (16:9), pantalla completa tal como la ve el jugador
// (con toda la interfaz, sin acercar la cámara ni ocultar nada). Sin nada que adelante la historia:
// zonas de la Mazmorra y, en el Bastión, solo Hermana Vesper y Nira.
// Uso: node scripts/landing7-shots.cjs http://localhost:5173/play/ [carpeta] [nombres,…]; luego: python3 scripts/landing7-post.py
const { setup, session } = require('./lib/cine.cjs');
const fs = require('fs');
const BASE = process.argv[2] || 'http://localhost:5173/play/', OUT = process.argv[3] || '/tmp/l7', ONLY = process.argv[4]?.split(',');
const want = (n) => !ONLY || ONLY.includes(n);
setup({ out: OUT + '/frames', want: () => false, base: BASE }); fs.mkdirSync(OUT, { recursive: true });
const GEAR = { mainHand: 'knight_sword', offHand: 'bastion_shield', helmet: 'knight_helm', armor: 'chainmail', gloves: 'gauntlets', boots: 'courtyard_boots' };
(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const s = await session(b, { width: 1280, height: 720 }, false, 1.5), { page, wait, ev, act } = s;
  const shot = async (n) => { await page.mouse.move(4, 716); await ev(() => window.__GRAVEVOW__.setState({ toasts: [] })); await wait(300);
    // El número de mapa solo existe con ?debug: el jugador no lo ve
    await ev(() => { for (const n of document.querySelector('[data-testid=hud-dungeon]')?.childNodes ?? []) if (/mapa/.test(n.nodeValue ?? '')) n.nodeValue = ''; });
    await page.screenshot({ path: `${OUT}/${n}.png` }); console.log('captura', n); };
  const step = async (n, f) => { if (!want(n)) return; try { await f(); } catch (e) { console.log('FALLO', n, String(e.message).split('\n')[0]); } };
  await s.start(); await page.fill('[data-testid=name-input]', 'Aldric'); await act('btn-create', 900);
  const base = (lv) => ev(([G0, lv]) => { const G = window.__GRAVEVOW__, p = G.getState().profile; const it = (id, q = 1) => ({ uid: 'l' + id, itemId: id, qty: q });
    const eq = { ...p.equipment }; for (const [k, v] of Object.entries(G0)) eq[k] = it(v);
    G.setState({ toasts: [], profile: { ...p, wounds: null, gold: 240, tutorialDone: true, tutorialSeen: { ...p.tutorialSeen, dungeon: true }, equipment: eq, character: { ...p.character, level: lv } } }); }, [GEAR, lv]);
  await base(9);
  // El Bastión en ruinas (castillo) pide nivel 10 y haber vencido al jefe de las Afueras
  const castillo = async () => { await ev(async () => { const G = window.__GRAVEVOW__, p = G.getState().profile, { SUBZONES } = await import('/src/core/data/subzones.ts'); G.setState({ profile: { ...p, wounds: null, bossesDefeated: [...new Set([...p.bossesDefeated, SUBZONES.afueras.boss])], character: { ...p.character, level: 12 } } }); }); await enter('castillo'); };
  const enter = async (z) => { await ev(() => { const D = window.__GRAVEVOW__; D.actions.closeModal(); D.setState({ expedition: null, screen: 'lobby', dungeon: null, merc: null, combat: null, modal: null }); }); await wait(700);
    await ev((z) => window.__GRAVEVOW__.actions.enterDungeon(z), z); for (let k = 0; k < 80 && !(await ev(() => !!window.__GRAVEVOW__.scene()?.enemies)); k++) await wait(150); await wait(900);
    await ev(() => window.__GRAVEVOW__.scene()?.enemies.forEach((e) => { e.aggro = 0; })); };
  // ── Bastión recién empezado: solo se conoce a Vesper y a Nira ──
  await step('misiones', async () => {
    await act('tab-quests', 500); await act('quests-vendor-vesper', 300);
    for (const k of [0, 1]) { const e = await page.$$('[data-testid=quests-vendor-panel] .qt-open'); if (e[k]) { await e[k].click(); await wait(250); const a = await page.$('[data-testid^="accept-"]:not([data-testid=accept-why])'); if (a) await a.click(); await wait(250); if (await page.$('[data-testid=quest-detail]')) await page.keyboard.press('Escape'); await wait(200); } }
    await shot('misiones');
  });
  await step('bastion', async () => { await act('tab-merchants', 700); await shot('bastion-mapa'); await act('vendor-vesper', 400); await act('vendor-view-station', 600); await shot('bastion'); });
  await step('oficios', async () => {
    await ev(async () => { const { CRAFT_RECIPES } = await import('/src/core/data/crafting.ts'); const d = window.__GRAVEVOW__, pr = d.getState().profile;
      window.__keep = { refuge: pr.refuge, stash: pr.stash, crafts: pr.crafts, blueprints: pr.blueprints, equipment: pr.equipment };
      const st = pr.stash.map(() => null); [['leather_scrap', 12], ['iron_ingot', 9], ['ragged_cloth', 14], ['iron_ore', 11], ['tanned_leather', 8], ['woven_cloth', 8]].forEach(([i, q], k) => { st[k] = { uid: 'm' + k, itemId: i, qty: q }; });
      d.setState({ profile: { ...pr, stash: st, blueprints: CRAFT_RECIPES.map((r) => r.blueprint).filter(Boolean), refuge: { ...pr.refuge, tannery: 2 }, crafts: Object.fromEntries((await import('/src/config/crafts.ts')).CRAFT_ORDER.map((c, i) => [c, { level: [12, 9, 14, 11, 7, 10, 5, 8, 13][i % 9], xp: [40, 90, 20, 70, 55, 30, 22, 45, 44][i % 9] }])) } }); });
    await act('tab-merchants', 500); if (await page.$('[data-testid=vendor-back]')) await act('vendor-back', 400); await act('vendor-nira', 400); await act('vendor-view-station', 700); await shot('oficios'); await act('tab-crafts', 600); await shot('oficios-niveles');
    await ev(() => { const d = window.__GRAVEVOW__; d.setState({ profile: { ...d.getState().profile, ...window.__keep } }); });
  });
  // ── Mazmorra ──
  // Varias tomas de cada una (el mapa cambia en cada descenso) para quedarse con la sala que mejor se vea. La cámara, la del juego.
  const place = (portal) => ev((portal) => { const sc = window.__GRAVEVOW__.scene(), foes = sc.enemies.map((e) => [e.x ?? e.tx, e.y ?? e.ty]); const inR = (r, [x, y]) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
    const rs = sc.def.rooms.filter((r) => !portal || inR(r, [sc.portal.x, sc.portal.y])).map((r) => ({ r, n: r.w * r.h + 12 * foes.filter((f) => inR(r, f)).length })).sort((a, b) => b.n - a.n); if (!rs.length) return 'sin sala';
    const { r } = rs[0], cx = portal ? sc.portal.x : r.x + r.w / 2, cy = portal ? sc.portal.y : r.y + r.h / 2; let best = null;
    for (let x = r.x; x < r.x + r.w; x++) for (let y = r.y; y < r.y + r.h; y++) { if (!sc.walkableTile(x, y) || foes.some((f) => Math.hypot(f[0] - x, f[1] - y) < 2.5)) continue; const d = Math.abs(Math.hypot(x - cx, y - cy) - (portal ? 2 : 0)); if (!best || d < best[2]) best = [x, y, d]; }
    if (!best) return 'sin casilla'; sc.enemies.forEach((e) => { e.aggro = 0; }); sc.debugTeleport(best[0], best[1]); return `${r.w}x${r.h}, ${foes.filter((f) => inR(r, f)).length} enemigos`; }, portal);
  for (const [n, portal] of [['exploracion', false], ['extraccion', true]]) await step(n, async () => { for (let k = 1; k <= 5; k++) { await enter('afueras').catch(() => enter('afueras')); const r = await place(portal).catch(() => 'sin mapa'); await wait(1200); console.log(k, r); await shot(k === 1 ? n : `${n}-${k}`); } });
  await step('botin', async () => {
    await castillo();
    await ev(() => { const G = window.__GRAVEVOW__, g = Array.from({ length: 12 }, () => null);
      const e = G.getState().expedition; G.setState({ expedition: { ...e, backpack: e.backpack.map((_, i) => [{ uid: 'a', itemId: 'health_potion', qty: 3 }, { uid: 'b', itemId: 'bandage', qty: 2 }, { uid: 'c', itemId: 'iron_ore', qty: 6 }][i] ?? null) } });
      [['silver_helm', 'rare'], ['ring_of_embers', 'rare'], ['rune_stone', 'uncommon'], ['focus_tonic', 'uncommon', 2], ['leather_scrap', 'common', 4], ['keen_dagger', 'uncommon'], ['bone_amulet', 'rare'], ['cut_amethyst', 'rare', 2]].forEach(([id, r, q = 1], i) => { g[i] = { uid: 'ch' + i, itemId: id, qty: q, rarity: r }; });
      G.setState({ chests: { ...G.getState().chests, cine: g } }); G.actions.openChest('cine', 'rich', true); });
    await wait(900); await shot('botin'); await ev(() => window.__GRAVEVOW__.actions.closeModal()); await wait(300);
  });
  await step('inventario', async () => { await castillo();
    await ev(() => { const G = window.__GRAVEVOW__, e = G.getState().expedition; const put = [['health_potion', 3], ['mana_potion', 2], ['bandage', 2], ['ration', 2], ['iron_ore', 6], ['leather_scrap', 4], ['iron_key', 1], ['bitter_herb', 3], ['cut_amethyst', 1], ['rune_swift', 1], ['ring_of_embers', 1]];
      G.setState({ expedition: { ...e, backpack: e.backpack.map((_, i) => (put[i] ? { uid: 'i' + i, itemId: put[i][0], qty: put[i][1] } : null)) } }); G.actions.openModal({ type: 'inventory' }); });
    await wait(900); await shot('inventario'); await ev(() => window.__GRAVEVOW__.actions.closeModal()); });
  await step('combate', async () => {
    await castillo(); await ev(() => window.__GRAVEVOW__.actions.setHud({ room: 'Gran Salón' })); await ev(() => window.__GRAVEVOW__.actions.startCombat('pve', 'e_x', 'hollow_armor'));
    await page.waitForSelector('[data-testid=act-attack]:not([disabled])', { timeout: 15000 }); await wait(500);
    await act('act-attack', 200); for (let k = 0; k < 80 && !(await page.$('[data-testid=act-attack]:not([disabled])')); k++) await wait(100); await wait(300); await shot('combate');
  });
  await b.close();
})();
