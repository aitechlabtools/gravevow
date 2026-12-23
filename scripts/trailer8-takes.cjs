// Guion de cada toma del tráiler v8. Lo único preparado es el punto de partida (dónde está el héroe y qué lleva); lo que pasa lo hace el juego.
module.exports = ({ F, page, ev, wait, act, enter, lobby }) => ({
  async explora() {
    for (let t = 0; t < 30; t++) { await enter();
      const ok = await ev(() => { const sc = window.__GRAVEVOW__.scene(); let best = null; for (const e of sc.enemies) { if (e.enemyId !== 'bandit') continue; const ex = Math.floor(e.x), ey = Math.floor(e.y); const prev = new Map([[ex + ',' + ey, null]]), q = [[ex, ey, 0]];
          while (q.length) { const [x, y, d] = q.shift(); if (d === 15) { if (sc.enemies.every((o) => o === e || Math.hypot(o.x - x, o.y - y) > 7)) { const path = []; let c = prev.get(x + ',' + y); while (c) { path.push(c); c = prev.get(c[0] + ',' + c[1]); } const open = path.filter(([a, b]) => [[1, 0], [0, 1], [-1, 0], [0, -1]].every(([i, j]) => sc.walkableTile(a + i, b + j))).length; if (!best || open > best.open) best = { x, y, path, open, id: e.id, k: e.enemyId }; } continue; }
            for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const k = x + i + ',' + (y + j); if (prev.has(k) || !sc.walkableTile(x + i, y + j)) continue; prev.set(k, [x, y]); q.push([x + i, y + j, d + 1]); } } }
        if (!best || best.open < 6) return null; for (const e of sc.enemies) if (e.id !== best.id) e.aggro = 0; else { e.wander = 0; } window.__best = best; sc.debugTeleport(best.x, best.y); return [best.k, best.open, best.path.length]; });
      console.log('explora intento', t, JSON.stringify(ok)); if (ok) break; }
    await wait(1500); await F.begin('explora'); await F.frames(8); await ev(() => { window.__GRAVEVOW__.scene().path = window.__best.path; });
    await F.until(() => !!window.__GRAVEVOW__.getState().combat, 260); F.mark('combate');
    await F.until(() => !!document.querySelector('[data-testid=act-attack]:not([disabled])'), 150); F.mark('turno'); await F.frames(14);
    await F.hover('act-guard'); await F.frames(10); await F.hover('act-special'); await F.frames(9); F.mark('clic1'); await F.click('act-special'); await F.frames(12);
    if (await page.$('[data-testid=special-menu] button[data-testid^=skill-]:not([aria-disabled])')) { await F.click('[data-testid=special-menu] button[data-testid^=skill-]:not([aria-disabled])'); } else { await page.keyboard.press('Escape'); await F.click('act-attack'); }
    F.mark('golpe1'); await F.frames(30); await F.until(() => !!document.querySelector('[data-testid=act-attack]:not([disabled])') || !window.__GRAVEVOW__.getState().combat, 200); F.mark('turno2');
    // Sigue atacando hasta ganar; después, un par de segundos con la victoria en pantalla
    const won = () => ev(() => window.__film.sfx.some(([k]) => k === 'victory')); for (let k = 0; k < 4 && !(await won()); k++) { await F.frames(5); await F.click('act-attack'); await F.frames(20); await F.until(() => window.__film.sfx.some(([k]) => k === 'victory') || !!document.querySelector('[data-testid=act-attack]:not([disabled])'), 90); }
    F.mark('victoria'); await F.frames(75); await F.end();
  },
  // Se acerca a un cofre, lo abre, elige, se lo lleva todo y se pone lo mejor
  async cofre() {
    for (let t = 0; t < 30; t++) { await enter();
      const ok = await ev(() => { const G = window.__GRAVEVOW__, sc = G.scene(); for (const c of sc.chests.filter((c) => c.table === 'rich')) { const prev = new Map([[c.x + ',' + c.y, null]]), q = [[c.x, c.y, 0]];
          while (q.length) { const [x, y, d] = q.shift(); if (d === 5) { if (sc.enemies.some((o) => Math.hypot(o.x - x, o.y - y) < 5 || Math.hypot(o.x - c.x, o.y - c.y) < 5)) break; const path = []; let k = prev.get(x + ',' + y); while (k && !(k[0] === c.x && k[1] === c.y)) { path.push(k); k = prev.get(k[0] + ',' + k[1]); } if (Math.abs(x - c.x) + Math.abs(y - c.y) < 4) continue;
              for (const e of sc.enemies) e.aggro = 0; window.__c = { id: c.id, table: c.table, path }; sc.debugTeleport(x, y); return [c.id, c.table, path.length]; }
            for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const k = x + i + ',' + (y + j); if (prev.has(k) || !sc.walkableTile(x + i, y + j)) continue; prev.set(k, [x, y]); q.push([x + i, y + j, d + 1]); } } } return null; });
      console.log('cofre intento', t, JSON.stringify(ok)); if (ok) break; }
    await ev(() => { const G = window.__GRAVEVOW__, e = G.getState().expedition; const put = [['health_potion', 3], ['bandage', 2], ['iron_ore', 6]];
      G.setState({ expedition: { ...e, backpack: e.backpack.map((_, i) => (put[i] ? { uid: 'i' + i, itemId: put[i][0], qty: put[i][1] } : null)) } });
      const g = Array.from({ length: 12 }, () => null); [['tempered_sword', 'rare'], ['ring_of_embers', 'rare'], ['cut_amethyst', 'rare', 2], ['rune_swift', 'uncommon'], ['silver_plate', 'epic'], ['mana_potion', 'common', 2], ['bone_amulet', 'uncommon'], ['gold_coins', 'common', 1]].forEach(([id, r, q = 1], i) => { g[i] = { uid: 'ch' + i, itemId: id, qty: q, rarity: r }; }); window.__grid = g; });
    await wait(1500); await F.begin('cofre'); await F.frames(4); await ev(() => { window.__GRAVEVOW__.scene().path = window.__c.path; });
    await F.until(() => { const sc = window.__GRAVEVOW__.scene(); return !sc.path.length && !sc.player.moving; }, 120); await F.frames(7); F.mark('abre');
    await ev(() => { const G = window.__GRAVEVOW__, a = G.actions; const s = G.getState(); G.setState({ chests: { ...s.chests, [window.__c.id]: window.__grid } }); a.openChest(window.__c.id, window.__c.table, true); });
    const cell = async (grid, icon) => { const h = await page.evaluateHandle(([g, k]) => [...document.querySelectorAll(`${g} .slot-grid > *`)].filter((e) => e.querySelector('img'))[k], [grid, icon]); const e = h.asElement(); if (!e) return console.log('sin casilla', grid, icon); const r = await e.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    await F.frames(26);
    for (let k = 0; k < 3; k++) { const p = await cell('[data-testid=loot-grid]', 0); if (!p) break; await page.mouse.move(...p); await F.frames(6); await page.mouse.dblclick(...p); await F.frames(7); }
    await F.hover('btn-take-all'); await F.frames(6); F.mark('coge'); await F.click('btn-take-all'); await F.frames(18);
    await ev(() => window.__GRAVEVOW__.actions.closeModal()); await F.frames(3); F.mark('inventario'); await ev(() => window.__GRAVEVOW__.actions.openModal({ type: 'inventory' })); await page.mouse.move(640, 716); await F.frames(26);
    // La espada, el anillo y el amuleto, puestos con doble clic: los atributos suben a la vista
    for (const id of ['tempered_sword', 'ring_of_embers', 'bone_amulet']) { const k = await ev((id) => { const e = window.__GRAVEVOW__.getState().expedition; return e.backpack.filter((x) => x && x.itemId && !String(x.uid).startsWith('cover')).findIndex((x) => x.itemId === id); }, id); const p = await cell('[data-testid=grid-backpack]'.replace(/^/, ':is(body) ').replace(' [data-testid=grid-backpack]', ':has([data-testid=grid-backpack])'), k); if (!p) continue; await page.mouse.move(...p); await F.frames(9); F.mark('equipa_' + id); await page.mouse.dblclick(...p); await F.frames(12); }
    await F.frames(50); await F.end();
  },
  // Se cruza con un errante, se alía con él y, en cuanto flaquea, le traiciona. Lo decide el propio juego (checkBetrayal); aquí solo se le deja el momento a tiro
  async alianza() {
    const WHO = process.env.QUIEN || 'brann';
    for (let t = 0; t < 60; t++) { await enter(process.env.ZONA || 'afueras');
      const ok = await ev((WHO) => { const G = window.__GRAVEVOW__, sc = G.scene(), r = sc.rival; if (!r || G.getState().rival.who !== WHO) return G.getState().rival.who ?? 'nadie'; const rx = Math.floor(r.x), ry = Math.floor(r.y); const prev = new Map([[rx + ',' + ry, null]]), q = [[rx, ry, 0]];
        while (q.length) { const [x, y, d] = q.shift(); if (d === 4) { const path = []; let k = prev.get(x + ',' + y); while (k && !(k[0] === rx && k[1] === ry)) { path.push(k); k = prev.get(k[0] + ',' + k[1]); } for (const e of sc.enemies) { e.aggro = 0; if (Math.hypot(e.x - x, e.y - y) < 4) return 'enemigo cerca'; } window.__p = path; sc.debugTeleport(x, y); return [WHO, path.length]; }
          for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const k = x + i + ',' + (y + j); if (prev.has(k) || !sc.walkableTile(x + i, y + j)) continue; prev.set(k, [x, y]); q.push([x + i, y + j, d + 1]); } } return 'sin camino'; }, WHO);
      console.log('alianza intento', t, JSON.stringify(ok)); if (!Array.isArray(ok)) continue;
      await wait(1300); await F.begin('alianza'); await F.frames(3); await ev(() => { window.__GRAVEVOW__.scene().path = window.__p; });
      await F.until(() => { const sc = window.__GRAVEVOW__.scene(); return !sc.path.length && !sc.player.moving; }, 90); await F.frames(4); F.mark('habla'); await page.keyboard.press('e'); await F.until(() => !!document.querySelector('[data-testid=rival-next],[data-testid=rival-ally]'), 30); await F.frames(26);
      if (await page.$('[data-testid=rival-next]')) { await F.click('rival-next'); await F.frames(12); }
      await F.hover('rival-ally'); await F.frames(12); F.mark('alia'); await F.click('rival-ally'); await F.frames(40);
      if ((await ev(() => window.__GRAVEVOW__.getState().rival.disposition)) !== 'allied') { await F.end(); console.log('no acepta'); continue; }
      await ev(() => window.__GRAVEVOW__.actions.closeModal()); F.mark('juntos'); await F.frames(6);
      // Caminan juntos hacia una sala abierta
      await ev(() => { const sc = window.__GRAVEVOW__.scene(), p = sc.player, x0 = Math.floor(p.x), y0 = Math.floor(p.y); const prev = new Map([[x0 + ',' + y0, null]]), q = [[x0, y0, 0]]; while (q.length) { const [x, y, d] = q.shift(); if (d === 7) { const path = []; let k = [x, y]; while (k) { path.push(k); k = prev.get(k[0] + ',' + k[1]); } sc.path = path.reverse().slice(1); return; } for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const k = x + i + ',' + (y + j); if (prev.has(k) || !sc.walkableTile(x + i, y + j)) continue; prev.set(k, [x, y]); q.push([x + i, y + j, d + 1]); } } });
      await F.frames(46);
      // El momento de debilidad: herido y con el aviso ya dado. El juego hace el resto
      await ev(() => { const G = window.__GRAVEVOW__, s = G.getState(); G.setState({ toasts: [], expedition: { ...s.expedition, hp: Math.round(s.expedition.hp * 0.2) }, rival: { ...s.rival, traitor: true, warned: true, alliedAt: s.rival.alliedAt - 600000 } }); G.scene().betrayTimer = 0.1; });
      const f = await F.until(() => !!window.__GRAVEVOW__.getState().combat, 90); F.mark('traicion'); if (!f) { await F.end(); continue; } await F.frames(100); await F.end(); break; }
  },
  // La forja de armas: elige una espada, mira sus atributos y lo que pide, y la fabrica
  async oficio() {
    await lobby({ refuge: { forge: 3 } }); await ev(() => { const G = window.__GRAVEVOW__, p = G.getState().profile; const st = [...p.stash]; [['grip', 6], ['scrap_metal', 10]].forEach(([i, q], k) => { st[30 + k] = { uid: 'f' + k, itemId: i, qty: q }; }); G.setState({ profile: { ...p, stash: st, vendorsMet: { ...(p.vendorsMet ?? {}), brand: true } } }); });
    await act('tab-merchants', 600); await act('vendor-brand', 500); if (process.env.VER) await page.screenshot({ path: '/tmp/ver_brand.jpg' }); await act('vendor-view-station', 700); await page.mouse.move(640, 715);
    console.log(await ev(() => [...document.querySelectorAll('[data-testid^=recipe-]')].map((e) => e.dataset.testid.slice(7)).join(' '))); if (process.env.VER) await page.screenshot({ path: '/tmp/ver_forja.jpg' });
    const want = process.env.RECETA || 'c_knight_sword'; await ev((w) => document.querySelector(`[data-testid="recipe-${w}"]`)?.scrollIntoView({ block: 'center' }), want); await wait(300);
    await F.begin('oficio'); await F.frames(12); F.mark('elige'); await F.click(`recipe-${want}`); await F.frames(18);
    // Baja hasta los materiales y «Fabricar», lo pulsa y vuelve arriba para ver subir el oficio
    const roll = async (down, n) => { await ev(() => { let e = document.querySelector('[data-testid=craft-go]'); while (e && !(e.scrollHeight > e.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; window.__sc = e; window.__s0 = e?.scrollTop ?? 0; }); for (let i = 1; i <= n; i++) { await ev(([down, t]) => { const e = window.__sc; if (!e) return; const k = t * t * (3 - 2 * t); e.scrollTop = window.__s0 + ((down ? e.scrollHeight : 0) - window.__s0) * k; }, [down, i / n]); await F.frames(1); } };
    await roll(true, 14); await F.hover('craft-go'); await F.frames(9); F.mark('fabrica'); await F.click('craft-go'); await F.frames(18); await roll(false, 14); await F.frames(40); await F.end();
  },
  // Vesper: abre el capítulo de su historia y lo acepta
  async mision() {
    await lobby({ refuge: { tannery: 1, forge: 0 } }); await act('tab-quests', 600); await act('quests-vendor-vesper', 400); await page.mouse.move(640, 715);
    await F.begin('mision'); await F.frames(14); const h = await page.$$('[data-testid=quests-vendor-panel] .qt-open'); const r = await h[1].boundingBox(); await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await F.frames(8); await page.mouse.down(); await page.mouse.up(); await F.frames(26);
    const a = await page.$('[data-testid^="accept-"]:not([data-testid=accept-why])'); const q = await a.boundingBox(); await page.mouse.move(q.x + q.width / 2, q.y + q.height / 2); await F.frames(9); F.mark('acepta'); await page.mouse.down(); await page.mouse.up(); await F.frames(18);
    if (await page.$('[data-testid=quest-detail]')) await page.keyboard.press('Escape'); await F.frames(34); await F.end();
  },
  // La Enfermería, de ruina a estación, y el Bastión con ella en pie
  async bastion() {
    await lobby({ refuge: { tannery: 1, infirmary: 0, forge: 0 } }); await act('tab-merchants', 600); await act('vendor-vesper', 500); await act('vendor-view-station', 700); await page.mouse.move(640, 715);
    await F.begin('bastion'); await F.frames(22); await F.hover('upgrade-infirmary'); await F.frames(10); F.mark('reconstruye'); await F.click('upgrade-infirmary'); await F.frames(60); F.mark('vuelve'); await F.click('vendor-back'); await F.frames(60); await F.end();
  },
  // En la segunda subzona (Interior del castillo): vuelve al portal con la mochila llena y un enemigo detrás; activa la salida, extrae de verdad y cobra
  async huida() {
    for (let t = 0; t < 40; t++) { await enter('castillo');
      const ok = await ev(() => { const G = window.__GRAVEVOW__, sc = G.scene(), px = Math.floor(sc.portal.x), py = Math.floor(sc.portal.y); const prev = new Map([[px + ',' + py, null]]), q = [[px, py, 0]]; let best = null;
        while (q.length) { const [x, y, d] = q.shift(); if (d === 17) { const path = []; let k = [x, y]; while (k) { path.push(k); k = prev.get(k[0] + ',' + k[1]); } best = path; break; }
          for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const k = x + i + ',' + (y + j); if (prev.has(k) || !sc.walkableTile(x + i, y + j)) continue; prev.set(k, [x, y]); q.push([x + i, y + j, d + 1]); } }
        if (!best) return null; if (sc.rival) return 'está Kael'; const foe = sc.enemies.find((e) => e.enemyId === 'hollow_armor'), two = sc.enemies.find((e) => e.enemyId === 'skeleton'); if (!foe || !two) return null;
        for (const e of sc.enemies) { e.aggro = 0; if (e !== foe && e !== two && best.some(([a, b]) => Math.hypot(e.x - a, e.y - b) < 3)) return 'ocupado'; }
        // Una armadura hueca dos pasos por detrás y un esqueleto a tres, a su velocidad normal
        two.x = best[0][0] + 0.5; two.y = best[0][1] + 0.5; two.homeX = two.x; two.homeY = two.y; two.target = null; two.aggro = 30;
        foe.x = best[1][0] + 0.5; foe.y = best[1][1] + 0.5; foe.homeX = foe.x; foe.homeY = foe.y; foe.target = null; foe.aggro = 30; window.__run = best.slice(4); sc.debugTeleport(best[3][0], best[3][1]); return [foe.enemyId, foe.speed]; });
      console.log('huida intento', t, JSON.stringify(ok)); if (!Array.isArray(ok)) continue;
      await ev(() => { const G = window.__GRAVEVOW__, e = G.getState().expedition; const put = [['health_potion', 1], ['bandage', 1], ['knight_sword', 1], ['ring_of_embers', 1], ['cut_amethyst', 2], ['rune_swift', 1], ['bone_amulet', 1], ['silver_helm', 1], ['iron_ore', 6]]; const inv = e.backpack.map(() => null); G.setState({ expedition: { ...e, goldFound: 34, backpack: inv } }); window.__put = put; });
      await ev(async () => { const inv = await import('/src/core/inventory.ts'), G = window.__GRAVEVOW__, e = G.getState().expedition; let g = e.backpack; const cols = inv.LAYOUTS.backpack; for (const [k, [id, q]] of window.__put.entries()) g = inv.addToGrid(g, { uid: 'h' + k, itemId: id, qty: q }, cols).grid; G.setState({ expedition: { ...e, backpack: g } }); });
      await ev(() => { window.__GRAVEVOW__.scene().path = []; }); await wait(500);
      // Queda poco tiempo de expedición: la misma cuenta atrás del juego, casi agotada
      await ev(async () => { const { timeLeft } = await import('/src/core/expedition.ts'), G = window.__GRAVEVOW__, e = G.getState().expedition; const left = timeLeft(e, Date.now()); G.setState({ expedition: { ...e, startedAt: e.startedAt - (left > 1000 ? left - 48000 : (left - 48) * 1000) } }); });
      await F.begin('huida'); await ev(() => { window.__GRAVEVOW__.scene().path = window.__run; });
      await F.until(() => { const sc = window.__GRAVEVOW__.scene(), s = window.__GRAVEVOW__.getState(); return !!s.combat || (!sc?.path.length && !sc?.player.moving); }, 220); await F.frames(5); F.mark('activa'); await page.keyboard.press('e');
      await F.until(() => !!window.__GRAVEVOW__.getState().combat || !!document.querySelector('[data-testid=summary]'), 160); const mal = await ev(() => !!window.__GRAVEVOW__.getState().combat); F.mark('resultado'); if (mal) { await F.end(); console.log('lo alcanzan, otra vez'); continue; }
      await F.frames(66); await F.click('summary-next'); F.mark('pagina2'); await F.frames(66); await F.end(); break; }
  },
  async pantallas() { // vistas para preparar las tomas del Bastión (no se montan)
    const fs = require('fs'); fs.mkdirSync('/tmp/t8/ver', { recursive: true }); const S = (n) => page.screenshot({ path: `/tmp/t8/ver/${n}.jpg`, type: 'jpeg', quality: 85 });
    await lobby(); await act('tab-quests', 600); await act('quests-vendor-vesper', 400); await S('misiones');
    await act('tab-merchants', 700); await S('bastion'); await act('vendor-vesper', 600); await S('vesper'); await act('vendor-view-station', 700); await S('enfermeria');
    await act('vendor-back', 500); await act('vendor-nira', 500); await act('vendor-view-station', 700); await S('curtiduria'); console.log(await ev(() => [...document.querySelectorAll('[data-testid^=recipe-]')].map((e) => e.dataset.testid.slice(7)).join(' ')));
  },
});
