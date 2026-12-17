// Pruebas de oro de la ficha de Compite: pone en la clásica una idea con ajustes distintos (modelo activo,
// sector, ámbito, presupuesto, nombre, perfil…), pulsa «Analizar mi idea» y guarda tus datos antes y
// después en tests/unit/fixtures/ficha-golden.json. La nueva tiene que guardar exactamente lo mismo.
//
// Uso (desde app/), con la clásica servida: `python3 -m http.server 8765` en la raíz del repositorio y
// `node scripts/clasica/oro-ficha.mjs [url]` (por defecto http://127.0.0.1:8765/).
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PAGE = process.argv[2] ?? 'http://127.0.0.1:8765/';
const OUT = new URL('../../tests/unit/fixtures/ficha-golden.json', import.meta.url);
const IDEAS = JSON.parse(
  readFileSync(new URL('../../tests/unit/fixtures/ideas.json', import.meta.url), 'utf8'),
);

let seed = 20261220;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (list) => list[Math.floor(rand() * list.length)];
const chance = (p) => rand() < p;

const MDL = [
  null,
  { id: 'saas', sub: '', custom: '', base: 'auto', at: 1 },
  { id: 'serv', sub: '', custom: '', base: 'auto', at: 1 },
  { id: 'info', sub: 'crea', custom: '', base: 'auto', at: 1 },
  { id: 'otro', sub: '', custom: 'Granja', base: 'local', at: 1 },
  { id: 'otro', sub: '', custom: '', base: 'auto', at: 1 },
  { id: 'trade', sub: '', custom: '', base: 'auto', at: 1 },
];
const cases = IDEAS.slice(0, 40).map((idea, i) => ({
  text: idea + (i % 3 ? '' : ' Cobraría 20 € al mes. Lo haría en Madrid.'),
  mdl: pick(MDL),
  sector: chance(0.3) ? pick(['salud', 'moda', 'general']) : 'auto',
  scope: chance(0.3) ? pick(['local', 'nacional', 'global']) : 'auto',
  adj: chance(0.4)
    ? {
        model: pick(['auto', 'serv', 'shop']),
        budget: pick(['', '900', '12000']),
        st: pick(['auto', 's_ret']),
      }
    : null,
  name: chance(0.3) ? pick(['', 'Mi marca']) : null,
  pitch: chance(0.3) ? 'Ya tenía una frase.' : '',
  audience: chance(0.3) ? 'Ya tenía público' : '',
  cap: chance(0.3) ? pick(['c0', 'c1', 'c2', 'c3']) : '',
  // Un análisis anterior con nombre automático, para probar que se cambia o se respeta.
  prev: chance(0.3) ? pick(['Viejo', '']) : null,
}));

// Primeras frases muy largas, para el recorte de la frase de la idea.
const LONG =
  'Una plataforma para que los vecinos de un mismo barrio compartan herramientas, coches, bicicletas y habilidades con un sistema de reservas, valoraciones y seguro incluido para todos';
for (const extra of [
  '',
  '. Cobraría 3 € por préstamo.',
  ' y empresas pequeñas de la zona sin intermediarios ni comisiones abusivas.',
])
  cases.push({
    text: LONG + extra,
    mdl: null,
    sector: 'auto',
    scope: 'auto',
    adj: null,
    name: null,
    pitch: '',
    audience: '',
    cap: '',
    prev: null,
  });

const browser = await chromium.launch();
const ctx = await browser.newContext({ reducedMotion: 'reduce' });
const page = await ctx.newPage();
await page.goto(PAGE);
await page.waitForFunction(() => window.LV?.ACT?.['inf-run'] && window.ValidEst?.data);
const golden = [];
for (const c of cases) {
  const before = await page.evaluate((c) => {
    const S = window.LV.state;
    S.mdl = c.mdl ?? { id: '', sub: '', custom: '', base: 'auto', at: 0 };
    S.idea = { name: c.name ?? '', pitch: c.pitch, audience: c.audience, sector: c.sector };
    S.me = { ...S.me, cap: c.cap };
    S.compite = {
      ...S.compite,
      brief: {
        text: c.text,
        budget: 2000,
        scope: c.scope,
        adj: c.adj ?? { model: 'auto', budget: '', st: 'auto' },
      },
      ran: null,
      autoName: c.prev ?? '',
    };
    if (c.prev !== null && c.name === null) S.idea.name = c.prev;
    window.LV.save();
    return JSON.stringify(S);
  }, c);
  await page.evaluate(() => window.LV.ACT['inf-run']());
  await page.waitForFunction(() => window.LV.state.compite.ran, null, { timeout: 15000 });
  const after = await page.evaluate(() => {
    const S = window.LV.state;
    return { compite: S.compite, idea: S.idea };
  });
  golden.push({ before: JSON.parse(before), after });
}
await browser.close();
writeFileSync(OUT, JSON.stringify(golden));
console.log(`Escrito ${OUT.pathname}: ${String(golden.length)} casos`);
