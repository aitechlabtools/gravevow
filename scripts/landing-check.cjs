// Comprueba la landing en escritorio, tableta y móvil: menú, anclas, carrusel, preguntas, imágenes, sin scroll horizontal ni «demo».
// Uso: node scripts/landing-check.cjs [url base] [carpeta]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:5173/';
const OUT = process.argv[3] || '/tmp/claude-0/landing';
(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(); const errs = [];
  for (const [name, w, h] of [['escritorio', 1920, 1080], ['tableta', 1180, 820], ['tableta-vertical', 820, 1180], ['movil-pequeno', 360, 640], ['movil-horizontal', 844, 390], ['movil', 390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: name.startsWith('movil'), hasTouch: name.startsWith('movil') });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
    await p.goto(BASE); await p.waitForTimeout(1200);
    await p.screenshot({ path: `${OUT}/${name}-portada.png` });
    const text = await p.evaluate(() => document.body.innerText);
    if (/\bdemo\b/i.test(text)) errs.push(`${name}: aparece «demo»`);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 1) errs.push(`${name}: scroll horizontal de ${over}px`);
    const broken = await p.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href')).filter((h) => h.length > 1 && !document.getElementById(h.slice(1))));
    if (broken.length) errs.push(`${name}: anclas rotas ${broken.join(', ')}`);
    if (await p.isVisible('[data-testid=nav-burger]')) {
      await p.click('[data-testid=nav-burger]'); await p.waitForTimeout(200);
      await p.screenshot({ path: `${OUT}/${name}-menu.png` });
      await p.click('[data-testid=nav-menu] a[href="#varkhollow"]'); await p.waitForTimeout(900);
    } else {
      await p.click('header a[href="#varkhollow"]'); await p.waitForTimeout(900);
      const on = await p.evaluate(() => document.querySelector('header a.is-on')?.textContent);
      if (on !== 'El mundo') errs.push(`${name}: el menú no resalta El mundo (${on})`);
    }
    await p.screenshot({ path: `${OUT}/${name}-varkhollow.png` });
    // Tráiler: póster con botón, sin descargar nada antes de pulsar; al pulsar, suena, con controles, subtítulos y en 16:9
    { await p.evaluate(() => document.getElementById('trailer').scrollIntoView({ behavior: 'instant', block: 'center' })); await p.waitForTimeout(300); const pre = await p.evaluate(() => performance.getEntriesByType('resource').some((r) => /gravevow-trailer\.mp4/.test(r.name))); if (pre) errs.push(`${name}: el tráiler se descarga sin pulsar`);
      await p.screenshot({ path: `${OUT}/${name}-trailer.png` }); await p.click('[data-testid=trailer-play]'); await p.waitForTimeout(1500); const v = await p.evaluate(() => { const v = document.querySelector('.tr8 video'), r = v.getBoundingClientRect(); const o = { t: v.currentTime, c: !!document.querySelector('[data-testid=trailer-ui]'), m: v.muted, s: v.textTracks.length, r: r.width / r.height, b: [...document.querySelectorAll('.tr8-ui button')].every((b) => b.offsetWidth >= 44 && b.offsetHeight >= 44), x: document.querySelector('[data-testid=trailer-sub]').textContent }; v.pause(); return o; }); if (!(v.t > 0) || !v.c || !v.b || !v.x || v.m || v.s !== 1 || Math.abs(v.r - 16 / 9) > .01) errs.push(`${name}: el tráiler no funciona ${JSON.stringify(v)}`); }
    // Orden de la página = orden del menú; cada apartado sigue marcado en todas sus secciones; las preguntas, desde el pie
    const ord = await p.evaluate(() => ['top', 'trailer', 'mecanicas', 'sistemas', 'varkhollow', 'zonas', 'hoja-de-ruta', 'discord', 'preguntas', 'apoyar'].map((i) => document.getElementById(i).getBoundingClientRect().top)); if (ord.some((v, i) => i && v <= ord[i - 1])) errs.push(`${name}: secciones desordenadas`);
    if (await p.isVisible('.nav-links')) for (const [id, want] of [['mecanicas', 'El juego'], ['sistemas', 'El juego'], ['varkhollow', 'El mundo'], ['zonas', 'El mundo'], ['hoja-de-ruta', 'Hoja de ruta'], ['discord', 'Comunidad'], ['preguntas', undefined]]) { await p.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: 'instant' }), id); await p.waitForTimeout(250); const on = await p.evaluate(() => document.querySelector('.nav-link.is-on')?.textContent); if (on !== want) errs.push(`${name}: en ${id} el menú marca ${on}`); }
    if (!(await p.$('footer a[href="#preguntas"]'))) errs.push(`${name}: faltan las preguntas en el pie`);
    await p.click('[data-testid=faq] summary'); if (!(await p.isVisible('[data-testid=faq] details[open] p'))) errs.push(`${name}: las preguntas no se abren`);
    for (const id of ['mecanicas', 'zonas', 'sistemas', 'hoja-de-ruta', 'discord', 'preguntas']) { await p.evaluate((id) => document.getElementById(id).scrollIntoView(), id); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/${name}-${id}.png` }); }
    // Carrusel: 3, 2 o 1 capturas por vista; los puntos llegan a las ocho; al pulsar una se amplía y se cierra
    await p.evaluate(() => document.getElementById('mecanicas').scrollIntoView()); await p.waitForTimeout(500);
    const vis = () => p.evaluate(() => { const t = document.querySelector('.car7-track').getBoundingClientRect(); return [...document.querySelectorAll('.car7-slide')].filter((e) => { const r = e.getBoundingClientRect(); return r.left > t.left - 4 && r.right < t.right + 4; }).map((e) => e.querySelector('figcaption').textContent); });
    const want = w >= 1100 ? 3 : w >= 640 ? 2 : 1, first = await vis(); if (first.length !== want) errs.push(`${name}: el carrusel enseña ${first.length} a la vez, no ${want}`);
    const seen = new Set(first); const dots = await p.$$('.car7-dots button'); if (dots.length !== 8 - want + 1) errs.push(`${name}: ${dots.length} puntos`); for (const d of dots) { await d.click(); await p.waitForTimeout(800); (await vis()).forEach((x) => seen.add(x)); }
// Franjas diagonales: el mosaico llega de lado a lado, no se repite y casi no asoma tras el texto (menos del 35 % de opacidad)
    const dia = await p.evaluate(() => [...document.querySelectorAll('.band8')].flatMap((b, n) => { const d = b.querySelector('.dia8'), r = d.getBoundingClientRect(), cs = getComputedStyle(d), a = parseFloat(cs.getPropertyValue('--a')) / 100, z = parseFloat(cs.getPropertyValue('--b')) / 100, e = [];
      { const k = document.querySelector('#hoja-de-ruta > div').getBoundingClientRect(); if (Math.abs(r.left - k.left - 16) > 1.5 || Math.abs(r.right - k.right + 16) > 1.5) e.push('no coincide con el contenedor'); } const im = [...d.querySelectorAll('img')].map((i) => i.src); if (d.querySelector('.is-dark')) e.push('hay siluetas'); if (im.length < 12) e.push(`solo ${im.length} piezas`); if (new Set(im).size !== im.length) e.push('piezas repetidas');
      for (const x of b.querySelectorAll('.band8-txt > *')) { const g = document.createRange(); g.selectNodeContents(x); const q = g.getBoundingClientRect(); if (q.bottom <= r.top) continue; const h = n ? (r.right - q.left) / r.width : (q.right - r.left) / r.width, t = (h + (q.bottom - r.top) / r.height) / 2, o = (t - a) / (z - a); if (o > .35) e.push(`«${x.textContent}» con dibujos detrás (${Math.round(o * 100)} %)`); }
      return e.map((m) => `${n ? 'enemigos' : 'objetos'}: ${m}`); })); dia.forEach((m) => errs.push(`${name}: ${m}`));
    if (seen.size !== 8) errs.push(`${name}: el carrusel enseña ${seen.size} de 8`);
    await dots[0].click(); await p.waitForTimeout(900); await p.click('.car7-shot >> nth=0'); await p.waitForTimeout(300); if (!(await p.isVisible('.car7-big img'))) errs.push(`${name}: la captura no se amplía`);
    const tapa = await p.evaluate(() => { const b = (q) => document.querySelector(q).getBoundingClientRect(), x = b('.car7-x'), i = b('.car7-big img'); return (x.left < i.right - 1 && x.right > i.left + 1 && x.top < i.bottom - 1 && x.bottom > i.top + 1) || x.top < 0 || x.right > innerWidth || i.bottom > innerHeight; }); if (tapa) errs.push(`${name}: la ✕ tapa la captura ampliada o algo se sale`);
    await p.screenshot({ path: `${OUT}/${name}-ampliada.png` }); await p.click('.car7-x'); await p.waitForTimeout(200); if (await p.isVisible('.car7-big')) errs.push(`${name}: la captura no se cierra`);
    // Zonas: ningún texto se pisa con una sala; portada: el botón de jugar se ve entero sin bajar
    const pis = await p.evaluate(() => { const b = (e) => e.getBoundingClientRect(), t = [...document.querySelectorAll('.zig7-txt h3, .zig7-txt p')].map(b), c = [...document.querySelectorAll('.zone-room')].map(b); let n = 0; for (const x of t) for (const y of c) if (x.left < y.right - y.width * .3 && x.right > y.left + y.width * .3 && x.top < y.bottom - y.height * .2 && x.bottom > y.top + y.height * .2) n++; return n; });
    if (pis) errs.push(`${name}: ${pis} textos de las zonas pisan una sala`);
    const cta = await p.evaluate(() => { scrollTo({ top: 0, behavior: 'instant' }); return document.querySelector('.hero6 .btn-play').getBoundingClientRect().bottom - innerHeight; });
    if (cta > 0) errs.push(`${name}: el botón de jugar queda ${Math.round(cta)} px por debajo`);
    const bad = await p.evaluate(async () => { const out = []; for (const i of document.images) { i.loading = 'eager'; await i.decode().catch(() => out.push(i.currentSrc || i.src)); } return out; });
    if (bad.length) errs.push(`${name}: imágenes rotas ${bad.join(', ')}`);
    const small = await p.evaluate(() => [...document.querySelectorAll('main a, section a, section button, header a, header button, summary, footer a')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height < 43.5 && !e.closest('p') && !e.closest('.carousel-thumbs'); }).map((e) => `${e.textContent.trim().slice(0, 20)} ${Math.round(e.getBoundingClientRect().height)}`));
    if (name !== 'escritorio' && small.length) errs.push(`${name}: botones bajos ${small.join(', ')}`);
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500);
    await p.screenshot({ path: `${OUT}/${name}-completa.png`, fullPage: true });
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'Todo bien');
  await b.close(); process.exit(errs.length ? 1 : 0);
})();
