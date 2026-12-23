// Tráiler v8 (23/12): tomas del juego real, a pantalla completa y con toda la interfaz (1280×720 a densidad 1,5 = 1920×1080), a 30 fps exactos.
// Uso: node scripts/trailer8-capture.cjs http://localhost:5173/play/ /tmp/t8 [tomas,…]   ·  Tomas: explora cofre oficio mision bastion huida
const { filmSession } = require('./lib/film.cjs'); const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:5173/play/', OUT = process.argv[3] || '/tmp/t8', ONLY = process.argv[4]?.split(',');
const GEAR = { mainHand: 'iron_sword', offHand: 'bastion_shield', helmet: 'knight_helm', armor: 'chainmail', gloves: 'gauntlets', boots: 'courtyard_boots' };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined }); const F = await filmSession(b, OUT), { page, ev } = F; const wait = (ms) => page.waitForTimeout(ms);
  const act = async (id, ms = 400) => { await page.waitForSelector(`[data-testid=${id}]`, { timeout: 9000 }); await page.click(`[data-testid=${id}]`); await wait(ms); };
  await page.goto(BASE + '?debug&noclass'); await ev(() => indexedDB.deleteDatabase('gravevow')); await page.reload(); await wait(1200);
  await act('btn-play'); await ev(() => document.fullscreenElement && document.exitFullscreen());
  await page.fill('[data-testid=name-input]', 'Aldric'); await act('btn-create', 900);
  await ev(([G0]) => { const G = window.__GRAVEVOW__, p = G.getState().profile, eq = { ...p.equipment }; for (const [k, v] of Object.entries(G0)) eq[k] = { uid: 'l' + v, itemId: v, qty: 1 };
    G.setState({ toasts: [], profile: { ...p, wounds: null, gold: 240, tutorialDone: true, tutorialSeen: { ...p.tutorialSeen, dungeon: true, lobby: true }, equipment: eq, backpack: p.backpack.map(() => null), character: { ...p.character, level: 14 }, stats: { ...p.stats, expeditions: 6, extractions: 5, kills: 40 } } }); }, [GEAR]);
  const enter = async (z = 'afueras') => { await ev(() => { const D = window.__GRAVEVOW__; D.actions.closeModal(); D.setState({ expedition: null, screen: 'lobby', dungeon: null, merc: null, combat: null, modal: null }); }); await wait(700);
    await ev((z) => window.__GRAVEVOW__.actions.enterDungeon(z), z); for (let k = 0; k < 80 && !(await ev(() => !!window.__GRAVEVOW__.scene()?.enemies)); k++) await wait(150); await wait(1200); };
  // Bastión al principio de la aventura: Vesper y Nira, materiales para fabricar y todo por reconstruir
  const lobby = async (extra = {}) => { await ev(async (extra) => { const G = window.__GRAVEVOW__; G.actions.closeModal(); G.setState({ expedition: null, screen: 'lobby', dungeon: null, merc: null, combat: null, modal: null });
    const p = G.getState().profile, st = p.stash.map(() => null); [['tanned_leather', 14], ['woven_cloth', 12], ['strap', 10], ['iron_ingot', 9], ['old_wood', 14], ['ragged_cloth', 16], ['leather_scrap', 12], ['bone_dust', 12], ['silver_ingot', 6], ['iron_ore', 10], ['bitter_herb', 10], ['ectoplasm', 6], ['water', 4], ['scrap_metal', 10], ['bitter_herb', 8]].forEach(([i, q], k) => { st[k] = { uid: 'm' + k, itemId: i, qty: q }; });
    const { CRAFT_RECIPES } = await import('/src/core/data/crafting.ts'), { CRAFT_ORDER } = await import('/src/config/crafts.ts');
    G.setState({ toasts: [], profile: { ...p, stash: st, gold: 900, wounds: null, backpack: p.backpack.map(() => null), blueprints: CRAFT_RECIPES.map((r) => r.blueprint).filter(Boolean), crafts: Object.fromEntries(CRAFT_ORDER.map((c, i) => [c, { level: [12, 9, 14, 11, 12, 13, 5, 8, 13][i % 9], xp: 40 }])), refuge: { ...p.refuge, ...(extra.refuge ?? {}) } } }); }, extra); await wait(700); };
  const takes = require('./trailer8-takes.cjs')({ F, page, ev, wait, act, enter, lobby });
  if (!ONLY || ONLY.some((n) => ['explora', 'cofre', 'huida', 'alianza'].includes(n))) await enter(); // la primera entrada usa el mapa fijo: se descarta
  for (const [n, f] of Object.entries(takes)) { if (ONLY && !ONLY.includes(n)) continue; try { await f(); } catch (e) { console.log('FALLO', n, e.message.split('\n')[0]); } }
  await b.close();
})().catch((e) => { console.error('FALLO', e); process.exit(1); });
