// BUG-11 (24/12): ficha del aliado en combate. Encima de la tuya y con foto; en móvil, a su izquierda y sin foto.
// Ni la ficha tapa a los enemigos ni al aliado. Uso: node scripts/aliado-combate-check.cjs http://localhost:5173/play/ [carpeta] [dispositivo de Playwright] [ancho alto]
const start = require('./lib/partida.cjs');
const [, , url = 'http://localhost:5173/play/', out, dev, w, h] = process.argv;
(async () => {
  const { p, G, fail, descend, myTurn, end, wait } = await start(url, dev, { level: 60, debug: '&ally=bram' });
  if (w) await p.setViewportSize({ width: +w, height: +h });
  await descend();
  for (const [foe, name] of [['crypt_leech', 'Tobías el Ermitaño'], ['skeleton', 'Hermano Odo']]) {
    await G((en) => { const g = window.__GRAVEVOW__; g.setState({ combat: null, modal: null }); const x = g.scene().enemies.filter((e) => !e.dead); g.actions.startCombat('pve', x[0].id, en, { entityId: x[1].id, enemyId: en }); }, foe);
    await G((n) => { const g = window.__GRAVEVOW__, c = structuredClone(g.getState().combat); const a = c.state.combatants.find((x) => x.side === 'A' && x.control !== 'player'); a.name = n; a.hp = 1088; a.stats.maxHp = 1200; g.setState({ combat: c }); }, name);
    await myTurn(); await wait(900);
    const r = await G(() => {
      const box = (e) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, r: b.right, b: b.bottom }; };
      const all = (s) => [...document.querySelectorAll(s)];
      const card = document.querySelector('.ally-card'), hero = document.querySelector('.cb-party > .cb-card.hero');
      // El dibujo sin su margen transparente: se busca la caja con píxeles
      const art = (im) => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let t = c.height, b = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const y = Math.floor(i / 4 / c.width); if (y < t) t = y; if (y > b) b = y; } const q = im.getBoundingClientRect(); return { x: q.x + q.width * 0.2, r: q.right - q.width * 0.2, y: q.y + (q.height * t) / c.height, b: q.y + (q.height * (b + 1)) / c.height }; };
      return { h: innerHeight, card: box(card), hero: box(hero), foes: all('.combat-stage .w-max.foe img').map(art), ally: art(document.querySelector('.combat-stage .w-max.ally img')), foto: !!card.querySelector('img')?.getBoundingClientRect().width, cut: [...card.querySelectorAll('.cb-name,.cb-num')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').map((e) => e.textContent), font: Math.min(...[...card.querySelectorAll('.cb-name,.cb-num')].map((e) => parseFloat(getComputedStyle(e).fontSize))), txt: card.textContent };
    });
    const tapa = (c, f) => Math.max(0, Math.min(c.r, f.r) - Math.max(c.x, f.x)) > 2 && Math.min(c.b, f.b) - Math.max(c.y, f.y) > 2;
    const low = r.h <= 560;
    if (r.foto === low) fail(low ? 'en móvil sale la foto' : 'falta la foto');
    if (r.cut.length) fail('texto cortado: ' + r.cut);
    if (r.font < 12) fail('letra de ' + r.font + ' px');
    if (r.card.x < 0) fail('la ficha se sale por la izquierda');
    if (low ? r.card.r > r.hero.x : r.card.b > r.hero.y) fail('la ficha no está en su sitio');
    r.foes.forEach((f, i) => { if (tapa(r.card, f)) fail(`${foe}: la ficha del aliado tapa al enemigo ${i + 1}`); if (tapa(r.hero, f)) fail(`${foe}: tu ficha tapa al enemigo ${i + 1} (${Math.round(f.b - r.hero.y)} px)`); });
    if (tapa(r.card, r.ally)) fail(`la ficha tapa al aliado (${Math.round(r.ally.b - r.card.y)} px)`);
    if (out) await p.screenshot({ path: `${out}/${(dev || 'pc').replace(/\W+/g, '-')}${h || ''}-${foe}.png` });
  }
  await end('aliado en combate:');
})().catch((e) => { console.log('FALLO:', e.message.split('\n')[0]); process.exit(1); });
