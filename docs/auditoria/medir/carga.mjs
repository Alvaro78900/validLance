// Tiempo hasta poder usar la app (sitio publicado), con CPU 4x y red 4G emulada.
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const URL = 'https://alvaro78900.github.io/validLance/';
const NETS = {
  sin_limite: null,
  '4G_rapido_9Mbps_60ms': { latency: 60, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 },
  '4G_lento_1.6Mbps_150ms': { latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 },
};
const b = await chromium.launch({ args: [`--proxy-server=${process.env.HTTPS_PROXY}`] });
async function run(netName, warm) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 120)));
  if (warm) { await p.goto(URL); await p.waitForFunction(() => window.__lvOK && navigator.serviceWorker.controller, null, { timeout: 120000 }).catch(() => {}); await p.waitForSelector('#v3e-idea',{state:'visible'}); await p.fill('#v3e-idea','Una app para reservar clases de guitarra'); await p.click('.v3e-go'); await p.waitForTimeout(4000); }
  await cdp.send('Network.enable'); if (!warm) await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (NETS[netName]) await cdp.send('Network.emulateNetworkConditions', { offline: false, ...NETS[netName] });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  let bytes = 0; cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; });
  const t0 = Date.now();
  await p.goto(URL, { waitUntil: 'commit', timeout: 180000 });
  if (warm) { await p.waitForFunction(() => window.__lvOK && window.LV && LV.v3barra && LV.state && LV.state.view === 'hub' && document.querySelector('#v-hub button') && document.querySelector('#v-hub button').offsetParent, null, { timeout: 180000 }); const tw = Date.now() - t0; const nav = await p.evaluate(() => { const fcp = performance.getEntriesByName('first-contentful-paint')[0]; return Math.round(fcp?.startTime || 0); }); const r = { red: netName, visita: '2ª (con caché)', fcp_ms: nav, campo_visible_ms: '-', app_lista_ms: tw, load_ms: '-', entrar_hasta_inicio_ms: '-', kB_transferidos: Math.round(bytes / 1024), errores: errs.length }; await ctx.close(); return r; }
  await p.waitForSelector('#v3e-idea', { state: 'visible', timeout: 180000 });
  const tInput = Date.now() - t0;
  await p.waitForFunction(() => window.__lvOK && window.LV && LV.v3entrada && LV.v3barra && document.readyState === 'complete', null, { timeout: 180000 });
  const tReady = Date.now() - t0;
  const nav = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; const fcp = performance.getEntriesByName('first-contentful-paint')[0]; return { fcp: Math.round(fcp?.startTime || 0), dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }; });
  // escribir la idea y entrar: hasta ver «Tu proyecto»/Inicio con la barra
  await p.fill('#v3e-idea', 'Una app para reservar clases de guitarra');
  const t1 = Date.now(); await p.click('.v3e-go');
  await p.waitForFunction(() => LV.state && LV.state.view === 'hub' && !document.documentElement.classList.contains('v3e-on') && document.querySelector('.bn') && getComputedStyle(document.querySelector('.bn')).display !== 'none', null, { timeout: 60000 }).catch(() => {});
  const tHub = Date.now() - t1;
  const r = { red: netName, visita: warm ? '2ª (caché)' : '1ª', fcp_ms: nav.fcp, campo_visible_ms: tInput, app_lista_ms: tReady, load_ms: nav.load, entrar_hasta_inicio_ms: tHub, kB_transferidos: Math.round(bytes / 1024), errores: errs.length };
  await ctx.close(); return r;
}
const out = [];
for (const n of Object.keys(NETS)) { out.push(await run(n, false)); console.error(JSON.stringify(out.at(-1))); }
out.push(await run('4G_lento_1.6Mbps_150ms', true)); console.error(JSON.stringify(out.at(-1)));
console.table(out); await b.close();
