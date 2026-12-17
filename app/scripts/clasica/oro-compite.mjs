// Pruebas de oro de Compite: pasa muchas ideas (siempre las mismas, con una semilla fija) por el análisis
// de la versión clásica (LV.analysis.analyze) y guarda lo que responde en tests/unit/fixtures/compite-golden.json.
// Las pruebas unitarias comprueban que la versión nueva responde exactamente lo mismo.
//
// Para que el archivo no pese mucho, los 15 primeros casos se guardan enteros y el resto como una huella
// (sha-256 del resultado con las claves ordenadas) más las tres notas principales, para ver rápido qué falla.
//
// Uso (desde app/), con la clásica servida: `python3 -m http.server 8765` en la raíz del repositorio y
// `node scripts/clasica/oro-compite.mjs [url]` (por defecto http://127.0.0.1:8765/).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PAGE = process.argv[2] ?? 'http://127.0.0.1:8765/';
const OUT = new URL('../../tests/unit/fixtures/compite-golden.json', import.meta.url);
const IDEAS = JSON.parse(
  readFileSync(new URL('../../tests/unit/fixtures/ideas.json', import.meta.url), 'utf8'),
);

let seed = 20261217;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (list) => list[Math.floor(rand() * list.length)];
const chance = (p) => rand() < p;

const NAMES = ['', 'Huerto', 'Café en bici', 'Una marca con un nombre bastante largo para recortar', 'App'];
const BUDGETS = [0, 300, 500, 2000, 5000, 15000, 50000, 'abc', '1200', 6e6, -40];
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
  'nope',
];
const SCOPES = ['local', 'nacional', 'global', 'x'];
const TYPES = ['servicio', 'digital', 'fisico', 'marketplace', 'suscripcion', 'diy'];
const EXTRA = [
  ' Para madres primerizas, con garantía de devolución y reseñas verificadas.',
  ' Cobraría 15 € al mes por suscripción; llegaría por Instagram y grupos de WhatsApp.',
  ' Es un problema real: cuesta tiempo y es caro. Servicio a domicilio en mi barrio de Sevilla.',
  ' Plataforma que conecta particulares, con comisión por reserva, para toda España.',
  ' Producto artesanal premium, ecológico y km 0, con envío en 24 h y comunidad de miembros.',
  ' Con inteligencia artificial y personalizado según tus objetivos, por un experto titulado.',
];

const cases = [];
IDEAS.forEach((idea, i) => {
  cases.push({
    name: pick(NAMES),
    text: chance(0.4) ? idea + pick(EXTRA) : idea,
    budget: pick(BUDGETS),
    sector: chance(0.75) ? 'auto' : pick(SECTORS),
    scope: chance(0.7) ? 'auto' : pick(SCOPES),
    ...(chance(0.25) ? { type: pick(TYPES) } : {}),
  });
  if (i % 2 === 0) cases.push({ name: '', text: idea + pick(EXTRA) + pick(EXTRA), budget: pick(BUDGETS) });
});
cases.push({}, { text: '' }, { name: '   ', text: '   ', budget: 0, sector: 'auto', scope: 'auto' });
for (const sector of SECTORS)
  for (const scope of SCOPES.slice(0, 3))
    cases.push({ name: 'Prueba', text: 'Algo para la gente', budget: 2000, sector, scope });

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(PAGE);
await page.waitForFunction(() => window.LV?.analysis?.analyze);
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
  return list.map((input) => {
    const out = window.LV.analysis.analyze(input);
    delete out.P;
    return JSON.stringify(sortKeys(out));
  });
}, cases);
await browser.close();

const golden = cases.map((input, i) => {
  const json = outputs[i];
  const out = JSON.parse(json);
  return i < 15
    ? { input, output: out }
    : {
        input,
        viab: out.viab,
        risk: out.risk,
        prob: out.prob,
        sha: createHash('sha256').update(json).digest('hex'),
      };
});
writeFileSync(OUT, JSON.stringify(golden));
console.log(`Escrito ${OUT.pathname}: ${String(golden.length)} casos`);
