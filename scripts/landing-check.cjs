// Comprueba la landing en escritorio, tableta y móvil: menú, anclas, tráiler, preguntas, imágenes, sin scroll horizontal ni «demo».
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
    await p.click('[data-testid=faq] summary'); if (!(await p.isVisible('[data-testid=faq] details[open] p'))) errs.push(`${name}: las preguntas no se abren`);
    for (const id of ['trailer', 'mecanicas', 'hoja-de-ruta', 'preguntas']) { await p.evaluate((id) => document.getElementById(id).scrollIntoView(), id); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/${name}-${id}.png` }); }
    // Carrusel: con las flechas se ven todas y cada una cambia su título
    const seen = new Set(); for (let k = 0; k < 9; k++) { seen.add(await p.textContent('.carousel-cap h3')); await p.click('.carousel-cap .carousel-btn:last-child'); await p.waitForTimeout(900); if (name === 'movil' || name === 'escritorio') await p.locator('.carousel').screenshot({ path: `${OUT}/${name}-c${k}.png` }); }
    if (seen.size !== 9) errs.push(`${name}: el carrusel enseña ${seen.size} de 9`);
    await p.click('[data-testid=trailer-play]'); await p.waitForTimeout(700);
    if (!(await p.$('[data-testid=trailer-video]'))) errs.push(`${name}: el tráiler no se abre`);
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
