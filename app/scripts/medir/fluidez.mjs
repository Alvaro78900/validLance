// Cambio de pestaña con CPU 4× y procesador ocupado en reposo (la app quieta 10 s en cada pestaña).
// Uso: con la vista previa en marcha → `node scripts/medir/fluidez.mjs [url]`
import { chromium } from '@playwright/test';

const URL = process.argv[2] ?? 'http://127.0.0.1:4173/validLance/nueva/';
const TABS = ['valida', 'agentes', 'lanza', 'comunidad', 'proyecto'];
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await page.goto(URL);
await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
await page.waitForLoadState('networkidle');
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

// 1) Cambio de pestaña: desde el toque hasta que la pantalla nueva está pintada.
const switches = [];
for (let round = 0; round < 2; round++) {
  for (const tab of TABS) {
    const ms = await page.evaluate(async (id) => {
      const link = document.querySelector(`.tabbar a[href="#/${id}"]`);
      const t0 = performance.now();
      link.click();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const pane = document.getElementById(`sec-${id}`);
      return pane && !pane.hidden ? Math.round(performance.now() - t0) : -1;
    }, tab);
    switches.push({ vuelta: round === 0 ? '1ª (abre)' : '2ª (vuelve)', pestaña: tab, ms });
  }
}
console.table(switches);

// 2) Reposo: tiempo de procesador gastado en 10 s sin tocar nada.
await cdp.send('Performance.enable');
const idle = [];
for (const tab of ['proyecto', 'valida', 'agentes', 'lanza', 'comunidad']) {
  await page.evaluate((id) => {
    document.querySelector(`.tabbar a[href="#/${id}"]`).click();
  }, tab);
  await page.waitForTimeout(1500);
  const metric = async () => {
    const { metrics } = await cdp.send('Performance.getMetrics');
    const get = (n) => metrics.find((m) => m.name === n)?.value ?? 0;
    return { task: get('TaskDuration'), layout: get('LayoutCount'), t: Date.now() };
  };
  const a = await metric();
  await page.waitForTimeout(10000);
  const b = await metric();
  idle.push({
    pestaña: tab,
    procesador_ocupado: `${((100 * (b.task - a.task)) / ((b.t - a.t) / 1000)).toFixed(1)} %`,
    maquetaciones_por_segundo: ((b.layout - a.layout) / ((b.t - a.t) / 1000)).toFixed(1),
  });
}
console.table(idle);
console.log(JSON.stringify({ switches, idle }));
await browser.close();
