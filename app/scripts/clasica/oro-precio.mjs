// Pruebas de oro de «dónde queda tu precio»: pide a la clásica (`ValidEst.engine.bandPos` y `tierOf`)
// la posición y el tramo de muchos precios frente a las bandas de mercado de sus plantillas de oficio,
// y lo guarda en tests/unit/fixtures/precio-golden.json. La nueva tiene que responder exactamente igual.
//
// Uso (desde app/), con la clásica servida: `python3 -m http.server 8765` en la raíz del repositorio y
// `node scripts/clasica/oro-precio.mjs [url]` (por defecto http://127.0.0.1:8765/).
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PAGE = process.argv[2] ?? 'http://127.0.0.1:8765/';
const OUT = new URL('../../tests/unit/fixtures/precio-golden.json', import.meta.url);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(PAGE);
await page.waitForFunction(() => window.ValidEst && window.ValidEst.engine && window.ValidEst.data);
const golden = await page.evaluate(() => {
  const { engine, data } = window.ValidEst;
  const cases = [];
  const bands = Object.entries(data.PRESETS)
    .filter(([, p]) => p.band)
    .map(([id, p]) => ({ id, band: p.band }));
  // Una banda rara (sin anchura) para el caso sin posición.
  bands.push({ id: 'plana', band: { lo: 10, mid: 10, hi: 10 } });
  for (const { id, band } of bands) {
    const span = Math.max(band.hi - band.lo, 1);
    for (let k = -4; k <= 14; k++) {
      const price = Math.round((band.lo + (span * k) / 10) * 100) / 100;
      const pos = engine.bandPos(price, band);
      cases.push({ id, price, pos, tier: engine.tierOf(pos) });
    }
  }
  cases.push({ id: 'nulo', price: null, pos: null, tier: engine.tierOf(null) });
  return cases;
});
writeFileSync(OUT, `${JSON.stringify(golden)}\n`);
console.log(`Guardados ${golden.length} casos en ${OUT.pathname}`);
await browser.close();
