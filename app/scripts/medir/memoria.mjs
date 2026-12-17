// 5 minutos de uso (pestañas, la ruta de Tu proyecto, ajustes, hojas): memoria, nodos y errores.
// Compara tras la primera vuelta (todas las pestañas ya abiertas: se quedan montadas a propósito
// para que el cambio sea instantáneo) con el final. Así se ve si hay fuga, no el coste de abrirlas.
// Uso: con la vista previa en marcha → `node scripts/medir/memoria.mjs [url] [segundos]`
import { chromium } from '@playwright/test';

const URL = process.argv[2] ?? 'http://127.0.0.1:4173/validLance/nueva/';
const SECONDS = Number(process.argv[3] ?? 300);
const browser = await chromium.launch({ args: ['--js-flags=--expose-gc'] });
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
await page.goto(URL);
await page.evaluate(() => {
  localStorage.setItem(
    'lv_panel_v1',
    JSON.stringify({
      ver: '5',
      idea: { name: 'Café en bici', pitch: 'Café repartido en bici' },
      mdl: { id: 'saas' },
      me: {
        v: 1,
        name: 'Lucía',
        occ: 'est',
        res: ['nov'],
        goal: 'extra',
        hours: 6,
        when: [],
        cap: 'c1',
        done: true,
        at: 1,
      },
      route: { done: {}, sig: '', at: 1, open: false },
    }),
  );
});
await page.reload();
await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
await page.waitForLoadState('networkidle');
await cdp.send('Performance.enable');

async function snapshot() {
  await cdp.send('HeapProfiler.collectGarbage');
  const { metrics } = await cdp.send('Performance.getMetrics');
  const get = (n) => metrics.find((m) => m.name === n)?.value ?? 0;
  return {
    heap_MB: +(get('JSHeapUsedSize') / 1048576).toFixed(2),
    nodos: get('Nodes'),
    escuchadores: get('JSEventListeners'),
    // Nodos que de verdad están en la página. Si «nodos» crece y estos no, hay nodos sueltos retenidos (fuga).
    nodos_en_pagina: await page.evaluate(() => {
      const walker = document.createTreeWalker(document, NodeFilter.SHOW_ALL);
      let n = 1;
      while (walker.nextNode()) n++;
      return n;
    }),
  };
}

const start = await snapshot();
const t0 = Date.now();
let actions = 0;
const tabs = ['valida', 'agentes', 'lanza', 'comunidad', 'proyecto'];
let before = start;
let loops = 0;
while (Date.now() - t0 < SECONDS * 1000) {
  for (const tab of tabs) {
    await page.click(`.tabbar a[href="#/${tab}"]`);
    actions++;
  }
  // Tu proyecto: abrir y cerrar la ruta completa.
  await page.getByRole('button', { name: 'Ver la ruta completa' }).click();
  await page.getByRole('button', { name: 'Ocultar la ruta completa' }).click();
  await page.click('a[aria-label="Ajustes"]');
  await page.getByRole('button', { name: 'Borrar ajustes de esta versión' }).click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: 'Ver registro' }).click();
  await page.getByRole('button', { name: 'Volver' }).click();
  actions += 7;
  await page.waitForTimeout(400);
  if (++loops === 1) before = await snapshot();
}
const after = await snapshot();
console.table({ al_abrir: start, tras_una_vuelta: before, tras_uso: after });
console.log(
  JSON.stringify({
    segundos: SECONDS,
    acciones: actions,
    vueltas: loops,
    start,
    before,
    after,
    crecimiento_nodos_pct: +((100 * (after.nodos - before.nodos)) / before.nodos).toFixed(1),
    errores: errors,
  }),
);
await browser.close();
