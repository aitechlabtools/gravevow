// Bestiario (g431): nombres enteros en dos líneas como mucho, corona sin tapar su rótulo, cabecera en una fila y criaturas a
// escala parecida. Recorre las tres zonas. Uso: node scripts/bestiario-medidas-check.cjs http://localhost:5173/play/ [dispositivo]
const start = require('./lib/partida.cjs');
const url = process.argv[2] || 'http://localhost:5173/play/', dev = process.argv[3];
(async () => {
  const { p, T, tap, fail, end, wait } = await start(url, dev, { level: 30, gold: 900, expeditions: 30 });
  const zones = ['mazmorra', 'cripta', 'infierno']; let n = 0;
  await tap(T('tab-bestiary'));
  for (const z of zones) { await tap(T('bestiary-zone-' + z)); await wait(200);
    await p.evaluate(() => { const b = window.__GRAVEVOW__.getState().profile.bestiary; document.querySelectorAll('.btile').forEach((e, i) => { b[e.dataset.testid.slice(6)] = { seen: 1, kills: e.classList.contains('boss') && i % 2 ? 0 : 128 }; }); }); }
  await tap(T('tab-play')); await tap(T('tab-bestiary'));
  for (const z of zones) { await tap(T('bestiary-zone-' + z)); await wait(900);
    const r = await p.evaluate(() => { const out = [], tiles = [...document.querySelectorAll('.btile')], sc = [];
      if (document.querySelector('[data-testid=bestiary]').firstElementChild.offsetHeight > 60) out.push('la cabecera ocupa dos filas');
      for (const e of tiles) { const id = e.dataset.testid.slice(6), nm = e.querySelector('.btile-name'), tx = nm.firstElementChild.getBoundingClientRect(), nr = nm.getBoundingClientRect();
        if (tx.width > nr.width || tx.height > parseFloat(getComputedStyle(nm).lineHeight) * 2 + 2) out.push(id + ': nombre cortado o en más de dos líneas');
        const c = e.querySelector('.btile-crown'), l = e.querySelector('.btile-threat,.btile-stamp'), k = e.querySelector('.btile-kills'), art = e.querySelector('.btile-art').getBoundingClientRect(), st = e.querySelector('.btile-stage').getBoundingClientRect();
        const hit = (a, b) => { const A = a.getBoundingClientRect(), B = b.getBoundingClientRect(); return A.left < B.right && B.left < A.right && A.top < B.bottom && B.top < A.bottom; };
        if (c && l && hit(c, l)) out.push(id + ': la corona tapa el rótulo'); if (k && l && hit(k, l)) out.push(id + ': las victorias tapan el rótulo');
        if (art.width > st.width || art.top < st.top) out.push(id + ': la criatura se sale');
        sc.push([id, e.querySelector('.btile-art').offsetWidth, e.querySelector('.btile-art img').naturalWidth, e.dataset.testid]); }
      return { out, n: tiles.length }; });
    n += r.n; for (const x of r.out) fail(`${z}: ${x}`);
    // Escala = ancho pintado entre el ancho a escala 1 del mismo sprite
    const sc = await p.evaluate(async () => { const a = await import('/src/shared/art.ts').catch(() => null), d = await import('/src/core/data/enemies.ts').catch(() => null); if (!a || !d) return [];
      return Promise.all([...document.querySelectorAll('.btile')].map(async (e) => { const i = new Image(); i.src = a.monsterUrl(d.ENEMIES[e.dataset.testid.slice(6)].sprite, 1); await i.decode(); return e.querySelector('.btile-art img').naturalWidth / i.naturalWidth; })); });
    if (sc.length) { const lo = Math.min(...sc), hi = Math.max(...sc); console.log(`${z}: escalas de ${lo} a ${hi}`); if (sc.some((x) => x % 1)) fail(z + ': escala no entera'); if (hi / lo > 1.7) fail(`${z}: escalas muy distintas (${lo} y ${hi})`); }
  }
  await tap(T('beast-ember_imp')); await wait(700); const c = await p.$(T('beast-card')); if (!c) fail('la ficha no se abre'); if (process.argv[4]) await p.screenshot({ path: process.argv[4] });
  await end(`${n} criaturas:`);
})().catch((e) => { console.log('FALLO:', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
