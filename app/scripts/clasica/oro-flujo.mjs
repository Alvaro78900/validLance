// Pruebas de oro del flujo de Compite (mercado, anuncios, mapa de competidores, riesgos y plan): pasa ideas
// por `LV.flow` de la versión clásica con ajustes de mercado y rivales distintos, y guarda lo que responde en
// tests/unit/fixtures/flujo-golden.json. Las pruebas unitarias comprueban que la nueva responde lo mismo.
//
// Se quitan `rep` (el análisis, que ya tiene sus propias pruebas de oro) y la función `eco.radius`.
// Los 12 primeros casos se guardan enteros y el resto como huella sha-256 del resultado con las claves ordenadas.
//
// Uso (desde app/), con la clásica servida: `python3 -m http.server 8765` en la raíz del repositorio y
// `node scripts/clasica/oro-flujo.mjs [url]` (por defecto http://127.0.0.1:8765/).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PAGE = process.argv[2] ?? 'http://127.0.0.1:8765/';
const OUT = new URL('../../tests/unit/fixtures/flujo-golden.json', import.meta.url);
const IDEAS = JSON.parse(
  readFileSync(new URL('../../tests/unit/fixtures/ideas.json', import.meta.url), 'utf8'),
);

let seed = 20261218;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (list) => list[Math.floor(rand() * list.length)];
const chance = (p) => rand() < p;

const BUDGETS = [0, 300, 2000, 5000, 15000, 50000, 400000];
const SECTORS = [
  'nutricion',
  'eventos',
  'tecnologia',
  'emprendimiento',
  'educacion',
  'salud',
  'moda',
  'mascotas',
  'viajes',
  'hogar',
  'finanzas',
  'inversion',
  'general',
];
const SCOPES = ['local', 'nacional', 'global'];
const TYPES = ['servicio', 'digital', 'fisico', 'marketplace', 'suscripcion'];
const GEO = [null, null, 0.05, 3, 25, 100, 250];
const SEG = [null, null, 0, 1, 12.5, 60, 100];
const rival = (i) => ({
  id: 'u' + String(i),
  name: 'Rival ' + String(i),
  x: Math.round(rand() * 20) / 2,
  ...(chance(0.8) ? { y: Math.round(rand() * 20) / 2 } : {}),
  share: pick([0, 1, 5, 12, 40]),
});
const mkt = () => {
  const m = {};
  const geo = pick(GEO);
  const seg = pick(SEG);
  if (geo != null) m.geo = geo;
  if (seg != null) m.seg = seg;
  return m;
};
const rivals = () => (chance(0.3) ? Array.from({ length: pick([1, 2, 4]) }, (_, i) => rival(i)) : []);

const cases = [];
IDEAS.forEach((idea) => {
  cases.push({
    basis: {
      name: chance(0.5) ? '' : 'Mi idea',
      text: idea,
      budget: pick(BUDGETS),
      sector: chance(0.7) ? 'auto' : pick(SECTORS),
      scope: chance(0.6) ? 'auto' : pick(SCOPES),
      ...(chance(0.25) ? { type: pick(TYPES) } : {}),
    },
    mkt: mkt(),
    rivals: rivals(),
  });
});
for (const sector of SECTORS)
  for (const scope of SCOPES)
    cases.push({
      basis: { name: 'Prueba', text: 'Algo para la gente', budget: 2000, sector, scope },
      mkt: mkt(),
      rivals: rivals(),
    });
cases.push({ basis: { name: '', text: '', budget: 0 }, mkt: {}, rivals: [null, { id: 'x', name: 'Sin x' }] });

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(PAGE);
await page.waitForFunction(() => window.LV?.flow && window.LV?.report);
const outputs = await page.evaluate((list) => {
  const sortKeys = (v) =>
    Array.isArray(v)
      ? v.map(sortKeys)
      : v && typeof v === 'object'
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, sortKeys(v[k])]),
          )
        : v;
  return list.map(({ basis, mkt, rivals }) => {
    // Copias, para que la caché de la clásica no comparta objetos entre casos.
    const out = { ...window.LV.flow(structuredClone(basis), structuredClone(mkt), structuredClone(rivals)) };
    delete out.rep;
    out.eco = { ...out.eco };
    delete out.eco.radius;
    return JSON.stringify(sortKeys(out));
  });
}, cases);
await browser.close();

const golden = cases.map((input, i) => {
  const json = outputs[i];
  const out = JSON.parse(json);
  return i < 12
    ? { input, output: out }
    : {
        input,
        som: out.market.som,
        verdict: out.ads.verdict,
        sha: createHash('sha256').update(json).digest('hex'),
      };
});
writeFileSync(OUT, JSON.stringify(golden));
console.log(`Escrito ${OUT.pathname}: ${String(golden.length)} casos`);
