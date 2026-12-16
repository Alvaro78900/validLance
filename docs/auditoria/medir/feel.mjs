import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
const cdp = await ctx.newCDPSession(p);
await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForSelector('#v3e-idea');
const entryFont = await p.evaluate(() => getComputedStyle(document.querySelector('#v3e-idea')).fontSize);
await p.fill('#v3e-idea', 'Una app para reservar clases de guitarra'); await p.click('.v3e-go'); await p.waitForTimeout(3000);
const R = {};
R.entrada_font = entryFont;
R.css = await p.evaluate(() => { const h = getComputedStyle(document.documentElement), bd = getComputedStyle(document.body), bt = getComputedStyle(document.querySelector('.bn a')), btn = getComputedStyle(document.querySelector('#v-hub button'));
  return { overscroll_html: h.overscrollBehaviorY, overscroll_body: bd.overscrollBehaviorY, tapHighlight_btn: btn.webkitTapHighlightColor, tapHighlight_bar: bt.webkitTapHighlightColor, userSelect_bar: bt.userSelect, userSelect_btn: btn.userSelect, touchAction_btn: btn.touchAction, touchAction_body: bd.touchAction }; });
// tiempo al cambiar de pestaña con CPU 4x y nodos reemplazados
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
R.cambio = [];
for (const v of ['valida', 'agentes', 'lanza', 'comunidad', 'hub', 'valida', 'hub']) {
  const r = await p.evaluate(async v => {
    let added = 0, removed = 0; const mo = new MutationObserver(ms => { for (const m of ms) { added += m.addedNodes.length; removed += m.removedNodes.length; } }); mo.observe(document.body, { childList: true, subtree: true });
    const t0 = performance.now(); document.querySelector(`.bn a[data-v=${v}]`).click();
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const t1 = performance.now();
    await new Promise(r => setTimeout(r, 400)); mo.disconnect(); return { v, ms: Math.round(t1 - t0), nodos_añadidos: added, nodos_quitados: removed };
  }, v); R.cambio.push(r); await p.waitForTimeout(600);
}
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
// posición de scroll al volver a una pestaña
await p.click('.bn a[data-v=hub]'); await p.waitForTimeout(600); await p.evaluate(() => { const s = document.scrollingElement; s.scrollTop = 900; const m = document.querySelector('main'); if (m) m.scrollTop = 900; });
await p.waitForTimeout(300); const before = await p.evaluate(() => Math.max(document.scrollingElement.scrollTop, document.querySelector('main')?.scrollTop || 0));
await p.click('.bn a[data-v=valida]'); await p.waitForTimeout(800); await p.click('.bn a[data-v=hub]'); await p.waitForTimeout(800);
const after = await p.evaluate(() => Math.max(document.scrollingElement.scrollTop, document.querySelector('main')?.scrollTop || 0));
R.scroll = { antes: before, al_volver: after };
// botón atrás
await p.click('.bn a[data-v=valida]'); await p.waitForTimeout(700); await p.click('.bn a[data-v=lanza]'); await p.waitForTimeout(700);
const h0 = await p.evaluate(() => ({ view: LV.state.view, hash: location.hash, len: history.length }));
await p.goBack().catch(() => {}); await p.waitForTimeout(1000);
const h1 = await p.evaluate(() => ({ view: LV.state.view, hash: location.hash, len: history.length }));
R.atras = { antes: h0, tras_atras: h1 };
// enlace directo
await p.goto('http://127.0.0.1:8765/index.html#lanza'); await p.waitForTimeout(3500);
R.enlace_directo_lanza = await p.evaluate(() => LV.state.view);
// campos con letra < 16px (iOS hace zoom)
const small = new Set();
for (const v of ['hub', 'panel', 'valida', 'compite', 'genera', 'lanza', 'comunidad', 'agentes']) {
  await p.evaluate(v => LV.go(v), v); await p.waitForTimeout(900);
  (await p.evaluate(() => [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),textarea,select')].filter(e => e.offsetParent).map(e => (e.id || e.name || e.className || e.tagName) + '=' + getComputedStyle(e).fontSize).filter(s => parseFloat(s.split('=').pop()) < 16))).forEach(s => small.add(s));
}
await p.evaluate(() => LV.go('hub')); await p.waitForTimeout(800); await p.click('#cp-fab'); await p.waitForTimeout(800); small.add(...(await p.evaluate(() => { const e = document.querySelector('#cp-in'); return [ 'cp-in=' + getComputedStyle(e).fontSize ]; })));
R.campos_menos_16px = [...small];
// almacenamiento real
R.localStorage = await p.evaluate(() => Object.keys(localStorage).sort().map(k => k + ':' + localStorage.getItem(k).length));
R.indexedDB = await p.evaluate(async () => (await indexedDB.databases()).map(d => d.name + ' v' + d.version));
R.manifest = await p.evaluate(async () => { const l = document.querySelector('link[rel=manifest]'); const j = await (await fetch(l.href)).json(); return { display: j.display, orientation: j.orientation, theme_color: j.theme_color, background_color: j.background_color, iconos: (j.icons || []).length, start_url: j.start_url, scope: j.scope }; });
R.meta = await p.evaluate(() => ({ themeColor: [...document.querySelectorAll('meta[name=theme-color]')].map(m => m.content + (m.media ? ' ' + m.media : '')), appleCapable: document.querySelector('meta[name=apple-mobile-web-app-capable],meta[name=mobile-web-app-capable]')?.content, viewport: document.querySelector('meta[name=viewport]').content }));
console.log(JSON.stringify(R, null, 1)); await b.close();
