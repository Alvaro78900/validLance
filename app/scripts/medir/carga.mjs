// Tiempo hasta poder usar la versión nueva, con CPU 4× y red 4G emulada (igual que la auditoría).
// Uso: con `npm run build && npm run preview` en marcha → `node scripts/medir/carga.mjs [url]`
import { chromium } from '@playwright/test';

const URL = process.argv[2] ?? 'http://127.0.0.1:4173/validLance/nueva/';
const NETS = {
  sin_limite: null,
  '4G_rapido_9Mbps_60ms': { latency: 60, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 },
  '4G_lento_1.6Mbps_150ms': { latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 },
};
const usable = () =>
  document.documentElement.dataset.ready === '1' &&
  !!document.querySelector('.tabbar a[aria-current="page"]') &&
  !!document.querySelector('#sec-proyecto .card, #sec-proyecto .skeleton');

const browser = await chromium.launch();
async function run(netName, warm) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (warm) {
    await page.goto(URL);
    await page.waitForFunction(
      () => navigator.serviceWorker.controller !== null || navigator.serviceWorker.ready,
      null,
      {
        timeout: 60000,
      },
    );
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 60000 });
  }
  await cdp.send('Network.enable');
  if (!warm) await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (NETS[netName]) await cdp.send('Network.emulateNetworkConditions', { offline: false, ...NETS[netName] });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  let bytes = 0;
  cdp.on('Network.loadingFinished', (e) => {
    bytes += e.encodedDataLength;
  });
  const t0 = Date.now();
  await page.goto(URL, { waitUntil: 'commit', timeout: 120000 });
  await page.waitForFunction(usable, null, { timeout: 120000, polling: 16 });
  const ready = Date.now() - t0;
  await ctx.close();
  return {
    red: netName,
    visita: warm ? '2ª (con caché)' : '1ª',
    usable_ms: ready,
    kB_transferidos: Math.round(bytes / 1024),
    errores: errors.length,
  };
}

const out = [];
for (const net of Object.keys(NETS)) out.push(await run(net, false));
out.push(await run('4G_lento_1.6Mbps_150ms', true));
console.table(out);
console.log(JSON.stringify(out));
await browser.close();
