// Arranque común de las pruebas (23/12): abre el juego, crea un personaje y deja la partida lista (tutorial visto,
// nivel 16 para conocer a los ocho mercaderes, oro y lo que se pida). Así, si cambia el principio, se toca solo aquí.
const { chromium, devices } = require('playwright');
module.exports = async (url, dev, { level = 16, gold = 500, expeditions = 3, items = [], patch = {}, debug = '' } = {}) => {
  const b = await chromium.launch();
  const ctx = await b.newContext(dev ? devices[dev] : { viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('gv-consent', '{"analytics":false}'); } catch {} });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
  const G = (fn, arg) => p.evaluate(fn, arg);
  const T = (id) => `[data-testid=${id}]`;
  const tap = async (sel) => { await (dev ? p.tap(sel) : p.click(sel)); };
  const fail = (m) => { console.log('FALLO:', m); process.exitCode = 1; };
  const box = async (sel) => (await p.$(sel))?.boundingBox();
  await p.goto(url + '?debug' + debug); await tap(T('btn-play'));
  await p.fill(T('name-input'), 'Aldric'); await tap(T('btn-create')); await p.waitForSelector(T('tab-play'));
  await G(({ level, gold, expeditions, items, patch }) => { const g = window.__GRAVEVOW__, pr = g.getState().profile;
    const bp = pr.backpack.map(() => null); items.forEach(([itemId, qty = 1, more = {}], i) => { bp[i] = { uid: 'it' + i, itemId, qty, ...more }; });
    g.setState({ profile: { ...pr, backpack: bp, gold, tutorialDone: true, tutorialSeen: { ...pr.tutorialSeen, lobby: true, dungeon: true }, stats: { ...pr.stats, expeditions }, character: { ...pr.character, level }, ...patch } }); }, { level, gold, expeditions, items, patch });
  if (await p.waitForSelector(T('btn-class-unlock-later'), { timeout: 1500 }).catch(() => null)) await tap(T('btn-class-unlock-later'));
  /** «Descender», pasando los avisos de Vesper y Valerius. */
  const descend = async () => { await tap(T('tab-play')); await tap(T('btn-enter-dungeon')); for (let i = 0; i < 4; i++) { if (!(await p.waitForSelector(T('talk-skip'), { timeout: 700 }).catch(() => null))) break; await tap(T('talk-skip')); } await p.waitForSelector(T('hud-timer'), { timeout: 15000 }); await p.waitForTimeout(900); };
  /** Tocar una parte del cuerpo (la silueta exacta va encima del grupo). */
  const part = async (r, root = '') => { await p.$eval(`${root} ${T('body-row-' + r)}`, (e) => e.dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(200); };
  const myTurn = () => p.waitForSelector(`${T('act-attack')}:not([disabled])`, { timeout: 15000 });
  const end = async (msg = '') => { if (errs.length) fail('errores: ' + [...new Set(errs)].slice(0, 3).join(' / ')); console.log(dev || 'escritorio', msg, process.exitCode ? 'CON FALLOS' : 'Todo bien'); await b.close(); };
  return { b, p, G, T, tap, fail, box, descend, part, myTurn, end, touch: !!dev, phone: !!dev && /iPhone|Pixel|Galaxy/.test(dev), wait: (ms) => p.waitForTimeout(ms) };
};
