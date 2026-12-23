// Imagen para compartir el enlace (1200×630): la ilustración del Bastión con el logo y el lema de la portada.
// Uso: node scripts/landing-compartir.cjs http://localhost:5173/ [salida]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1200, height: 630 } })).newPage();
  await p.addInitScript(() => localStorage.setItem('gv-consent', '{"analytics":false}'));
  await p.goto(process.argv[2] || 'http://localhost:5173/'); await p.waitForTimeout(1200);
  await p.evaluate(async () => {
    const logo = document.querySelector('.hero6-logo').outerHTML, d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;z-index:999;background:#07060a;overflow:hidden';
    d.innerHTML = `<img src="./art/varkhollow.webp" style="position:absolute;height:100%;right:0;max-width:none"><div style="position:absolute;inset:0;background:linear-gradient(90deg,#07060a 4%,rgba(7,6,10,.7) 38%,rgba(7,6,10,0) 62%)"></div><div style="position:absolute;left:56px;top:50%;transform:translateY(-50%)">${logo}<p class="font-display" style="color:#e8b33a;font-size:29px;margin-top:20px">Confía en tu espada.<br>En nadie más.</p></div>`;
    document.body.append(d); d.querySelector('.hero6-logo').style.fontSize = '74px'; await d.querySelector('img').decode();
  });
  await p.waitForTimeout(300); await p.screenshot({ path: process.argv[3] || 'public/art/compartir.jpg', type: 'jpeg', quality: 86 }); await b.close();
})();
