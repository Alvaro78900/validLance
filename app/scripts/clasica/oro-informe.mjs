// Pruebas de oro del informe de Compite: analiza ideas en la clásica, marca al azar propuestas aplicadas,
// hitos hechos, recomendaciones con estrella, ajustes del mercado y rivales tuyos, pulsa «Copiar informe»
// (capturando el texto) y guarda tus datos de Compite y el informe en tests/unit/fixtures/informe-golden.json.
//
// Uso (desde app/), con la clásica servida: `python3 -m http.server 8765` en la raíz del repositorio y
// `node scripts/clasica/oro-informe.mjs [url]` (por defecto http://127.0.0.1:8765/).
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PAGE = process.argv[2] ?? 'http://127.0.0.1:8765/';
const OUT = new URL('../../tests/unit/fixtures/informe-golden.json', import.meta.url);
const IDEAS = JSON.parse(
  readFileSync(new URL('../../tests/unit/fixtures/ideas.json', import.meta.url), 'utf8'),
);

let seed = 20261221;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const chance = (p) => rand() < p;

// Una de cada tres ideas (de al menos 12 letras, como pide la clásica), para cubrir sectores y nichos.
const cases = IDEAS.filter((t, i) => i % 3 === 0 && t.trim().length >= 12).map((text, i) => ({
  text: text + (i % 4 ? '' : ' Cobraría 30 € al mes; tengo 4.000 €. Lo haría en Bilbao.'),
  marks: Array.from({ length: 40 }, () => chance(0.35)),
  mkt: chance(0.3) ? { geo: Math.round(rand() * 100), seg: Math.round(rand() * 60) } : {},
  rivals: chance(0.25) ? [{ id: 'u1', name: 'Rival de prueba', x: 3, y: 6, share: 5 }] : [],
}));

const browser = await chromium.launch();
const ctx = await browser.newContext({ reducedMotion: 'reduce' });
const page = await ctx.newPage();
await page.goto(PAGE);
await page.waitForFunction(() => window.LV?.ACT?.['inf-run'] && window.ValidEst?.data);
await page.evaluate(() => {
  window.LV.copy = (text) => {
    window.__informe = text;
    return Promise.resolve(true);
  };
});
const golden = [];
for (const c of cases) {
  await page.evaluate((c) => {
    const S = window.LV.state;
    S.compite.ran = null;
    S.compite.brief.text = c.text;
    window.LV.save();
  }, c);
  await page.evaluate(() => window.LV.ACT['inf-run']());
  await page.waitForFunction(() => window.LV.state.compite.ran, null, { timeout: 15000 });
  const out = await page.evaluate(async (c) => {
    const S = window.LV.state;
    const flow = window.LV.flow(S.compite.ran, {}, []);
    let i = 0;
    const mark = () => c.marks[i++ % c.marks.length];
    S.compite.adopt = {};
    for (const p of flow.rep.props) if (mark()) S.compite.adopt[p.id] = true;
    S.compite.road = {};
    for (const ph of flow.plan.phases) for (const m of ph.ms) if (mark()) S.compite.road[m.id] = true;
    S.compite.star = {};
    for (const r of flow.chain.recs) if (mark()) S.compite.star[r.id] = true;
    S.compite.mkt = c.mkt;
    S.compite.rivals = c.rivals;
    window.__informe = null;
    await window.LV.ACT['fl-copy']();
    return {
      compite: JSON.parse(JSON.stringify(S.compite)),
      estTouched: !!(S.est && S.est.touched),
      text: window.__informe,
    };
  }, c);
  golden.push(out);
}
await browser.close();
writeFileSync(OUT, JSON.stringify(golden));
console.log(
  `Escrito ${OUT.pathname}: ${String(golden.length)} informes, ${String(golden.filter((g) => g.estTouched).length)} con Estrategia tocada`,
);
