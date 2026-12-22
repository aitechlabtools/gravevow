// Tráiler v7 (22/12, juego actual): escenarios guionizados sobre el juego real con ?debug. Graba: 5 subzonas, duelo con heridas,
// cofre legendario, el Bastión (mercaderes, forja y misiones), Kael y su traición, el portal y el móvil.
// La interfaz se graba a 1280×720 con densidad 1,5 (1920×1080 nítidos): así se lee en el vídeo.
// Después: npm run trailer:render (rótulos, montaje, música). Todo junto: npm run trailer.
// Uso: node scripts/trailer7-capture.cjs http://localhost:5173/play/ /tmp/claude-0/t7 [tomas,separadas,por,comas]
const { setup, session } = require('./lib/cine.cjs');
const fs = require('fs');
const BASE = process.argv[2] || 'http://localhost:5173/play/';
const OUT = process.argv[3] || '/tmp/claude-0/t7';
const ONLY = process.argv[4] ? process.argv[4].split(',') : null;
const want = (n) => !ONLY || ONLY.includes(n);
setup({ out: OUT, want, base: BASE });

(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  // ═══ Escritorio: se graba a 1920×1080 y se reduce a 1280×720 ═══
  const s = await session(b, { width: 1920, height: 1080 }, false);
  const { page, wait, ev, act, hover, record } = s;
  const myTurn = async () => { for (let k = 0; k < 60; k++) { if (await page.$('[data-testid=act-attack]:not([disabled])')) return true; await wait(100); } return false; };
  const heal = (x) => x.ev(() => { const G = window.__GRAVEVOW__; const p = G.getState().profile; G.setState({ profile: { ...p, wounds: null } }); });
  await s.start();
  await page.fill('[data-testid=name-input]', 'Aldric');
  await act('btn-create', 900); 
  await s.advanced(); await wait(300);
  // Mochila vacía: sin el aviso de sobrecarga
  await ev(() => { const G = window.__GRAVEVOW__; const p = G.getState().profile; G.setState({ profile: { ...p, backpack: p.backpack.map(() => null) } }); });
  await page.mouse.move(5, 5);

  // ── Las 10 subzonas, paso a paso (2,5 s cada una) ──
  const SUBS = ['afueras', 'catacumbas', 'carmesi', 'rios', 'trono'];
  for (const sub of SUBS) {
    if (!want('z-' + sub)) continue;
    await s.enter(sub);
    await s.cinematic(true);
    await s.walk();
    await s.stepRecord('z-' + sub, 75, 'cam.setZoom(5.2 + i*0.006)');
    await s.cinematic(false);
  }

  // ── Duelo continuo: golpe tuyo, golpe suyo, sin pausas. Se apunta cuándo cae cada golpe (para el sonido) ──
  if (want('c-duelo')) {
    await s.enter('rios');
    await ev(() => window.__GRAVEVOW__.actions.startCombat('pve', 'd_hell_knight', 'hell_knight'));
    await page.waitForSelector('[data-testid=act-attack]:not([disabled])', { timeout: 10000 }).catch(() => {});
    await ev(() => {
      const G = window.__GRAVEVOW__; G.setState({ toasts: [] });
      const st = G.getState().combat.state; for (const c of st.combatants) c.stats.eva = 0;
      window.__hits = []; let last = st.step;
      window.__hitTimer = setInterval(() => {
        const c = G.getState().combat; if (!c) return;
        const pl = c.state.combatants.find((x) => x.id === 'player'); if (pl.hp < pl.stats.maxHp * 0.5) pl.hp = pl.stats.maxHp;
        if (c.state.step === last) return; last = c.state.step;
        for (const e of c.state.events) if (e.type === 'damage' && e.source === 'hit') window.__hits.push({ t: Date.now() / 1000, who: e.targetId === 'player' ? 'hero' : 'foe', crit: e.crit });
      }, 10);
    });
    await record('c-duelo', async () => {
      for (let k = 0; k < 6; k++) {
        if (!(await myTurn())) break;
        if (k % 2 === 1 && (await page.$('[data-testid=act-special]:not([disabled])'))) {
          await page.click('[data-testid=act-special]'); await wait(120);
          const b = await page.$('[data-testid=special-menu] button[data-testid^=skill-]:not(.cd):not([aria-disabled])');
          if (b) await b.click(); else await page.keyboard.press('Escape');
          if (!b) await act('act-attack', 50);
        } else await act('act-attack', 50);
        await wait(150);
      }
      await wait(1200);
    });
    const hits = await ev(() => { clearInterval(window.__hitTimer); return window.__hits; });
    fs.writeFileSync(`${OUT}/c-duelo/hits.json`, JSON.stringify(hits));
    console.log('golpes', hits.map((h) => h.who).join(' '));
    await ev(() => window.__GRAVEVOW__.setState({ combat: null }));
  }
  // ── «Cada golpe deja marca»: golpe del Caballero infernal → la herida en el cuerpo → contragolpe de Aldric ──
  // Solo se fuerza en el guion: sin esquivas, el golpe del enemigo abre un sangrado leve donde cae (si la tirada no lo abrió)
  // y la vida no baja de la mitad. Se apunta cuándo cae cada golpe (hits.json) y cuándo se aplica la venda (marks.json, para el sonido).
  if (want('c-marca')) {
    await s.enter('rios');
    await ev(() => window.__GRAVEVOW__.dev.give('bandage', undefined, undefined, 3));
    await ev(() => window.__GRAVEVOW__.actions.startCombat('pve', 'd_hell_knight', 'hell_knight'));
    await page.waitForSelector('[data-testid=act-attack]:not([disabled])', { timeout: 10000 }).catch(() => {});
    await ev(() => {
      const G = window.__GRAVEVOW__; G.setState({ toasts: [] });
      const st = G.getState().combat.state; for (const c of st.combatants) c.stats.eva = 0;
      window.__hits = []; window.__marks = {}; let last = st.step;
      window.__hitTimer = setInterval(() => {
        const c = G.getState().combat; if (!c) return;
        const pl = c.state.combatants.find((x) => x.id === 'player'); if (pl.hp < pl.stats.maxHp * 0.5) pl.hp = pl.stats.maxHp;
        if (c.state.step === last) return; last = c.state.step;
        for (const e of c.state.events) {
          if (e.type !== 'damage' || e.source !== 'hit') continue;
          window.__hits.push({ t: Date.now() / 1000, who: e.targetId === 'player' ? 'hero' : 'foe', crit: e.crit });
          if (e.targetId === 'player' && e.region && !window.__marks.region) {
            window.__marks.region = e.region;
            if (!pl.body.parts[e.region].bleed) pl.body = { ...pl.body, parts: { ...pl.body.parts, [e.region]: { ...pl.body.parts[e.region], bleed: 1 } } };
          }
        }
      }, 10);
      // Puntero visible en la grabación (Chromium sin cabeza no lo dibuja)
      const cur = document.createElement('div'); cur.id = 'cine-cursor';
      cur.innerHTML = '<svg width="34" height="40" viewBox="0 0 17 20" shape-rendering="crispEdges"><path d="M1 1v15l4-4 3 7 3-1-3-7h6z" fill="#f3ead2" stroke="#07060a" stroke-width="1.4"/></svg>';
      Object.assign(cur.style, { position: 'fixed', left: '-60px', top: '-60px', zIndex: 99999, pointerEvents: 'none', filter: 'drop-shadow(0 0 6px rgba(232,179,58,.8))', transition: 'left .18s ease-out, top .18s ease-out' });
      cur.style.display = 'none';  // sin puntero en el tráiler (15/11): los clics siguen siendo reales
      document.body.appendChild(cur);
      addEventListener('mousemove', (e) => { cur.style.left = e.clientX - 2 + 'px'; cur.style.top = e.clientY - 2 + 'px'; }, true);
    });
    // Toda la secuencia corre dentro de la página con tiempos fijos (sin esperas de ida y vuelta de Playwright): el puntero se
    // desliza con CSS y cada clic es un clic real sobre el botón del juego.
    await ev(() => {
      const $ = (id) => document.querySelector(`[data-testid=${id}]`);
      const cur = document.getElementById('cine-cursor');
      window.__aim = (id) => { const el = $(id); if (!el) return null; const r = el.getBoundingClientRect(); cur.style.left = r.x + r.width / 2 - 2 + 'px'; cur.style.top = r.y + r.height / 2 - 2 + 'px'; return el; };
      window.__press = (id) => { const el = $(id); if (!el) return false; el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); el.click(); return true; };
      window.__mine = () => !!document.querySelector('[data-testid=act-attack]:not([disabled])');
    });
    await page.mouse.move(1500, 700);
    const until = async (fn, ms = 8000) => { for (let k = 0; k < ms / 20; k++) { if (await ev(fn)) return true; await wait(20); } return false; };
    await record('c-marca', async () => {
      // 1 · Aldric abre (se recorta en el montaje) y el Caballero responde
      await ev(() => { window.__aim('act-attack'); });
      await wait(250); await ev(() => window.__press('act-attack'));
      await until(() => window.__marks.region);
      await ev(() => { window.__marks.foeHit = Date.now() / 1000; });
      // 2 · Se abre el cuerpo: la zona herida, a la vista
      await until(() => window.__mine()); await wait(500);
      await ev(() => { window.__marks.open = Date.now() / 1000; window.__press('combat-body'); }); await wait(1700);
      await ev(() => { window.__marks.close = Date.now() / 1000; window.__press('combat-body-close'); }); await wait(900);
      // 3 · Contragolpe de Aldric con su arma
      await ev(() => { window.__marks.heroTurn = Date.now() / 1000; window.__aim('act-attack'); });
      await wait(220); await ev(() => { window.__marks.heroClick = Date.now() / 1000; window.__press('act-attack'); });
      await wait(2600);
    });
    const out = await ev(() => { clearInterval(window.__hitTimer); document.getElementById('cine-cursor')?.remove(); return { hits: window.__hits, marks: window.__marks }; });
    fs.writeFileSync(`${OUT}/c-marca/hits.json`, JSON.stringify(out.hits));
    fs.writeFileSync(`${OUT}/c-marca/marks.json`, JSON.stringify(out.marks));
    console.log('marca', out.hits.map((h) => h.who).join(' '), JSON.stringify(out.marks));
    await ev(() => window.__GRAVEVOW__.setState({ combat: null }));
  }
  // ── Sal con vida: el personaje llega al portal y lo activa ──
  if (want('d-portal')) {
    await s.enter('puertas');
    await ev(() => {
      const sc = window.__GRAVEVOW__.scene();
      for (const e of sc.enemies) { e.dead = true; e.sprite.destroy(); e.shadow?.destroy(); e.marker?.destroy(); }
      const px = sc.portal.x, py = sc.portal.y;
      const near = [[4, 0], [0, 4], [-4, 0], [0, -4], [3, 1], [1, 3], [3, 0], [0, 3], [2, 0], [0, 2]].map(([dx, dy]) => [px + dx, py + dy]).find(([x, y]) => sc.walkableTile(x, y));
      sc.debugTeleport(near[0], near[1]);
      const path = []; let [x, y] = near; while (x !== px || y !== py) { if (x !== px) x += Math.sign(px - x); else y += Math.sign(py - y); path.push([x, y]); }
      sc.path = path.filter(([x, y]) => sc.walkableTile(x, y));
    });
    await s.cinematic(true);
    await s.stepRecord('d-portal', 140, "cam.setZoom(5.2 + i*0.01); const k = window.__cine; if (!sc.path.length && !sc.player.moving && sc.channel < 0 && !k.started) { k.started = true; sc.startChannel(); } if (k.started && !k.flashed && sc.channel >= 0.97) { k.flashed = true; k.flashAt = i; sc.channel = -1; cam.flash(400, 180, 110, 255); }");
    const fl = await ev(() => window.__cine.flashAt); fs.writeFileSync(`${OUT}/d-portal/marks.json`, JSON.stringify({ flashFrame: fl }));
    await s.cinematic(false);
  }

  // ── La traición de Kael (el trato se graba abajo, con la interfaz grande) ──
  if (want('t-traicion')) {
    await heal(s); await ev(() => { window.__GRAVEVOW__.dev.forceKael = true; });
    await s.enter('afueras'); 
    const r = await ev(() => { const r = window.__GRAVEVOW__.scene().rival; return r ? [Math.floor(r.x), Math.floor(r.y)] : null; });
    if (r) {
      await ev(([x, y]) => window.__GRAVEVOW__.scene().debugTeleport(x + 1, y), r); await wait(400);
      await ev(() => window.__GRAVEVOW__.actions.interactRival()); await wait(600);
      if (await page.$('[data-testid=rival-ally]')) await act('rival-ally', 500);
      await ev(() => window.__GRAVEVOW__.actions.closeModal()); await wait(300);
      await ev(() => window.__GRAVEVOW__.actions.startCombat('betrayal-by-rival', null));
      await page.waitForSelector('[data-testid=combat]', { timeout: 8000 }).catch(() => {});
      await record('t-traicion', async () => { await wait(1300); if (await myTurn()) await act('act-attack', 1500); await wait(600); });
      await ev(() => window.__GRAVEVOW__.setState({ combat: null }));
    }
    await ev(() => { window.__GRAVEVOW__.dev.forceKael = false; });
  }
  await s.ctx.close();

  // ═══ Interfaz a 1280×720 con densidad 1,5: el Bastión, el cofre y el trato con Kael ═══
  if (['n-bastion', 'n-forja', 'n-misiones', 'b-cofre', 'k-kael'].some(want)) {
    const u = await session(b, { width: 1280, height: 720 }, false, 1.5);
    const page = u.page, ev = u.ev, act = u.act, wait = u.wait;
    // Fotogramas con captura directa: el screencast de Chromium ignora la densidad y saldría borroso
    const film = async (name, fn) => {
      if (!want(name)) return;
      const dir = `${OUT}/${name}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
      await ev(() => window.__GRAVEVOW__.setState({ toasts: [] }));
      const frames = []; let on = true;
      const loop = (async () => { while (on) { const f = `${dir}/${String(frames.length).padStart(5, '0')}.jpg`; const t = Date.now() / 1000; await page.screenshot({ path: f, type: 'jpeg', quality: 93 }); frames.push({ f, t }); } })();
      await fn(); on = false; await loop;
      fs.writeFileSync(`${dir}/frames.json`, JSON.stringify(frames)); console.log(name, frames.length, 'fotogramas', (frames.at(-1).t - frames[0].t).toFixed(1) + 's');
    };
    await u.start(); await page.fill('[data-testid=name-input]', 'Aldric'); await act('btn-create', 900);
    await ev(async () => {
      const { CRAFT_RECIPES } = await import('/src/core/data/crafting.ts');
      const d = window.__GRAVEVOW__, pr = d.getState().profile; const st = pr.stash.map(() => null);
      CRAFT_RECIPES.find((r) => r.id === 'c_dread_blade').ingredients.forEach((m, k) => { st[k] = { uid: 'm' + k, itemId: m.itemId, qty: m.qty * 2 }; });
      const done = (id) => ({ id, progress: 1, accepted: true, claimed: true });
      d.setState({ toasts: [], profile: { ...pr, stash: st, tutorialDone: true, questRuns: 1, shop: undefined, blueprints: CRAFT_RECIPES.map((r) => r.blueprint).filter(Boolean), crafts: { weapons: { level: 30, xp: 210 }, enchant: { level: 12, xp: 40 } },
        refuge: { ...pr.refuge, cot: 3, kitchen: 2, bench: 2, infirmary: 2, forge: 3, alchemy: 2, tannery: 1, armory: 2, runic: 1 }, character: { ...pr.character, level: 42 }, gold: 860,
        reputation: { nira: 420, brand: 820, vesper: 340, garth: 150, valerius: 720, eldrin: 310, orik: 320, grizk: 130 }, quests: [...pr.quests, done('s_brand_0'), done('s_brand_1'), done('s_brand_2')] } });
    });
    await page.mouse.move(4, 700);
    await act('tab-merchants', 700);
    await film('n-bastion', async () => { await wait(500); for (const v of ['nira', 'vesper', 'garth', 'orik']) { await page.hover(`[data-testid=vendor-${v}]`).catch(() => {}); await wait(450); } });
    await page.screenshot({ path: `${OUT}/ui-bastion.png` });
    await act('vendor-brand', 400); await page.mouse.move(4, 700);
    await page.screenshot({ path: `${OUT}/ui-tienda.png` });
    await act('vendor-view-station', 500);
    await ev(() => document.querySelector('[data-testid=recipe-c_knight_sword]').scrollIntoView({ block: 'start' })); await act('recipe-c_tempered_sword', 300);
    await film('n-forja', async () => { await wait(450); await act('recipe-c_dread_blade', 2300); });
    await page.screenshot({ path: `${OUT}/ui-forja.png` });
    await act('tab-quests', 400);
    for (const v of ['garth', 'valerius', 'brand']) { await act(`quests-vendor-${v}`, 150); await ev(() => { const e = document.querySelector('[data-testid^="accept-g:"]'); if (e) window.__GRAVEVOW__.actions.acceptQuest(e.dataset.testid.slice(7)); }); }
    await ev(() => { const d = window.__GRAVEVOW__, pr = d.getState().profile; let k = 0; d.setState({ toasts: [], profile: { ...pr, quests: pr.quests.map((q) => (q.accepted && !q.claimed ? { ...q, progress: k++ ? 1 : 99 } : q)) } }); });
    await wait(300); await page.screenshot({ path: `${OUT}/ui-misiones.png` });
    await film('n-misiones', async () => { await wait(1300); await act('quests-vendor-valerius', 1300); });
    await u.advanced(); await wait(500);
    // Sin sobrecarga: solo lo que cabe
    await ev(() => { const G = window.__GRAVEVOW__; const p = G.getState().profile; G.setState({ profile: { ...p, backpack: p.backpack.map(() => null) } }); });
    await page.addStyleTag({ content: '[data-testid=hud-dungeon]{display:none!important}' });
    { const s = u; const record = film; void s;
  // ── Cofre con botín legendario (Trono de las Cadenas) ──
  if (want('b-cofre')) {
    await s.enter('trono');
    await ev(() => { const G = window.__GRAVEVOW__; const g = Array.from({ length: 12 }, () => null);
      [['belzar_chain', 'legendary'], ['chain_axe', 'epic', ['vampire', 'bleeding']], ['throne_greatsword', 'epic', ['executioner']], ['dukes_rapier', 'rare', ['frost']], ['belzar_broken_crown', 'legendary'], ['silver_helm', 'rare', ['hermit']]]
        .forEach(([id, rarity, affixes], i) => { g[i] = { uid: 'ch' + i, itemId: id, qty: 1, rarity, ...(affixes ? { affixes } : {}) }; });
      G.setState({ chests: { ...G.getState().chests, cine: g } }); });
    await record('b-cofre', async () => {
      await wait(300); await ev(() => window.__GRAVEVOW__.actions.openChest('cine', 'boss', true)); await wait(1700); await act('btn-take-all', 1200);
    });
    await ev(() => window.__GRAVEVOW__.actions.closeModal()); await wait(300);
  }

      if (want('k-kael')) {
        await ev(() => { window.__GRAVEVOW__.dev.forceKael = true; }); await s.enter('afueras');
        const r = await ev(() => { const r = window.__GRAVEVOW__.scene().rival; return r ? [Math.floor(r.x), Math.floor(r.y)] : null; });
        if (r) { await ev(([x, y]) => window.__GRAVEVOW__.scene().debugTeleport(x + 1, y), r); await wait(500);
          await record('k-kael', async () => { await wait(500); await ev(() => window.__GRAVEVOW__.actions.interactRival()); await wait(1900); if (await page.$('[data-testid=rival-ally]')) await act('rival-ally', 1200); }); }
      }
    }
    await u.ctx.close();
  }

  // ═══ Móvil en horizontal 960×444 a doble resolución (1920×888, se monta sin escalar), con toques reales en el joystick ═══
  if (want('n-movil')) {
    const m = await session(b, { width: 960, height: 444 }, true, 2);
    await m.start();
    await m.page.fill('[data-testid=name-input]', 'Aldric'); await m.act('btn-create');
    await m.advanced();
    // Mochila vacía (sin sobrecarga) y Aldric a unas casillas de un enemigo, que se queda quieto (solo en el guion)
    await m.ev(() => { const G = window.__GRAVEVOW__; const p = G.getState().profile; G.setState({ profile: { ...p, backpack: p.backpack.map(() => null) } }); });
    await m.enter('catacumbas');
    const ok = await m.ev(() => {
      const sc = window.__GRAVEVOW__.scene(); const px = sc.player.x, py = sc.player.y;
      const live = sc.enemies.filter((e) => !e.dead).sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py));
      for (const e of live) {
        for (const [dx, dy] of [[6, 0], [0, 6], [-6, 0], [0, -6], [5, 0], [0, 5], [-5, 0], [0, -5], [4, 0], [0, 4], [-4, 0], [0, -4]]) {
          const tx = Math.floor(e.x) + dx, ty = Math.floor(e.y) + dy; let clear = true;
          const n = Math.max(Math.abs(dx), Math.abs(dy)); for (let k = 1; k <= n; k++) if (!sc.walkableTile(Math.floor(e.x) + Math.round(dx * k / n), Math.floor(e.y) + Math.round(dy * k / n))) clear = false;
          if (!clear || !sc.walkableTile(tx, ty)) continue;
          e.speed = 0; e.aggro = 0; for (const o of live) if (o !== e) o.aggro = 0;
          sc.debugTeleport(tx, ty); window.__mob = e;
          const n2 = Math.max(Math.abs(dx), Math.abs(dy)); window.__route = Array.from({ length: n2 - 1 }, (_, i) => [tx - Math.sign(dx) * (i + 1), ty - Math.sign(dy) * (i + 1)]); return true;
        }
      }
      return false;
    });
    console.log('móvil: enemigo cerca', ok);
    await m.wait(600);
    // Paso a paso a 30 fps exactos (igual que los planos de mazmorra), con la interfaz del móvil visible: camina hacia el enemigo
    await m.ev(() => { const sc = window.__GRAVEVOW__.scene(); sc.path = window.__route.filter(([x, y]) => sc.walkableTile(x, y)); });
    await m.stepRecord('n-movil', 60, '');
    // Captura fija para la web (l6-movil)
    await m.enter('puertas'); await m.ev(() => { const sc = window.__GRAVEVOW__.scene(); const p = sc.portal; const t = [[2, 1], [1, 2], [-2, 1], [2, 0], [0, 2], [-2, 0], [0, -2]].map(([x, y]) => [p.x + x, p.y + y]).find(([x, y]) => sc.walkableTile(x, y)); if (t) sc.debugTeleport(t[0], t[1]); }); await m.wait(1500);
    await m.page.screenshot({ path: `${OUT}/ui-movil.png` });
    await m.ctx.close();
  }

  await b.close();
})().catch((e) => { console.error('FALLO', e); process.exit(1); });
