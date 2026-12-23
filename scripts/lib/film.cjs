// Grabación a 30 fps exactos del juego real (tráiler v8): el reloj de la página es simulado y solo avanza 1/30 s por fotograma, así que
// el lienzo, la interfaz y las animaciones CSS salen fluidos aunque el ordenador vaya lento. Apunta en qué fotograma suena cada efecto.
const fs = require('fs');
const CLOCK = () => {
  try { localStorage.setItem('gv-consent', '{"analytics":false}'); } catch { /* */ }
  const R = { now: performance.now.bind(performance), raf: window.requestAnimationFrame.bind(window), D: Date };
  let v = R.now(), hold = false, id = 1; const base = R.D.now() - v, T = new Map(), F = new Map();
  performance.now = () => v; const VD = class extends R.D { constructor(...a) { if (a.length) super(...a); else super(base + v); } static now() { return Math.floor(base + v); } }; window.Date = VD;
  const add = (fn, ms, every, a) => { const k = id++; T.set(k, { fn, at: v + Math.max(0, +ms || 0), every: every ? Math.max(1, +ms || 1) : 0, a }); return k; };
  window.setTimeout = (fn, ms, ...a) => add(fn, ms, false, a); window.setInterval = (fn, ms, ...a) => add(fn, ms, true, a);
  window.clearTimeout = window.clearInterval = (k) => { T.delete(k); };
  window.requestAnimationFrame = (fn) => { const k = id++; F.set(k, fn); return k; }; window.cancelAnimationFrame = (k) => { F.delete(k); };
  const run = (dt) => { const end = v + dt; for (let g = 0; g < 5000; g++) { let b = null; for (const [k, t] of T) if (t.at <= end && (!b || t.at < b[1].at)) b = [k, t]; if (!b) break; const [k, t] = b; v = Math.max(v, t.at); if (t.every) t.at += t.every; else T.delete(k); try { typeof t.fn === 'function' && t.fn(...t.a); } catch (e) { console.error(e); } }
    v = end; const q = [...F.values()]; F.clear(); for (const fn of q) try { fn(v); } catch (e) { console.error(e); } };
  const seen = new WeakSet(); const css = (dt) => { for (const a of document.getAnimations()) { try { if (!seen.has(a)) { if (a.playState === 'finished' || a.playState === 'idle') continue; seen.add(a); a.pause(); a.currentTime = 0; continue; }
    if (a.playState !== 'paused') continue; const n = (+a.currentTime || 0) + dt, e = a.effect?.getComputedTiming().endTime ?? Infinity; if (n >= e && Number.isFinite(+e)) a.finish(); else a.currentTime = n; } catch { /* */ } } };
  let last = R.now(); const pump = () => { const n = R.now(); if (!hold) run(Math.min(100, n - last)); last = n; R.raf(pump); }; R.raf(pump);
  window.__film = { sfx: [], f: 0, on() { hold = true; this.sfx = []; this.f = 0; css(0); }, off() { hold = false; for (const a of document.getAnimations()) try { a.play(); } catch { /* */ } }, tick(dt) { this.f++; run(dt); css(dt); }, freeze() { css(0); } };
};
async function filmSession(b, out, { width = 1280, height = 720, dsf = 1.5 } = {}) {
  const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: dsf }); await ctx.addInitScript(CLOCK);
  // Cada efecto que pide el juego queda anotado con su fotograma
  await ctx.route('**/src/game/audio.ts*', async (r) => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace(/export function sfx\((\w+)[^)]*\) \{/, (m, n) => `${m} window.__film?.sfx.push([${n}, window.__film.f]);`) }); });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  let cur = null; const ev = (f, a) => page.evaluate(f, a);
  const sel = (id) => (/^[[.#]/.test(id) ? id : `[data-testid="${id}"]`);
  const F = { page, ev, ctx, errs,
    async begin(name) { await page.addStyleTag({ content: '[data-testid=hud-channel] .bar>div{transition:none!important}' }); /* la barra del portal cambia en cada fotograma: su transición CSS no dejaba que llegara al final */ const dir = `${out}/${name}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); cur = { name, dir, n: 0, marks: {} }; await ev(() => { window.__GRAVEVOW__?.setState({ toasts: [] }); window.__film.on(); }); },
    async frames(n, each) { for (let i = 0; i < n; i++) { if (each) await each(cur.n); await ev((dt) => window.__film.tick(dt), 1000 / 30); 
      // React pinta después del reloj: se espera a que termine y se congelan en su primer instante las animaciones recién nacidas.
      // Sin esto, una ventana salía un fotograma ya visible y al siguiente volvía a empezar (parpadeo).
      await ev(async () => { for (let k = 0; k < 3; k++) { await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); }); window.__film.freeze(); } });
      await ev(() => { for (const n of document.querySelector('[data-testid=hud-dungeon]')?.childNodes ?? []) if (/mapa/.test(n.nodeValue ?? '')) n.nodeValue = ''; });
      await page.screenshot({ path: `${cur.dir}/${String(cur.n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93, animations: 'allow', caret: 'initial', scale: 'device' }); } },
    async until(fn, max = 300, arg) { for (let i = 0; i < max; i++) { if (await ev(fn, arg)) return true; await F.frames(1); } console.log(cur.name, 'no llegó', String(fn).slice(0, 80)); return false; },
    mark(k) { cur.marks[k] = cur.n; },
    async hover(id) { const e = await page.$(sel(id)); if (!e) { console.log('falta', id); return false; } const r = await e.boundingBox(); await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); return true; },
    async click(id) { if (!(await F.hover(id))) return false; await page.mouse.down(); await page.mouse.up(); return true; },
    async end() { const s = await ev(() => { const s = window.__film.sfx; window.__film.off(); return s; }); fs.writeFileSync(`${cur.dir}/info.json`, JSON.stringify({ n: cur.n, marks: cur.marks, sfx: s })); console.log(cur.name, cur.n, 'fotogramas', JSON.stringify(cur.marks), JSON.stringify(s).slice(0, 400), errs.splice(0).join(' | ')); },
  };
  return F;
}
module.exports = { filmSession };
