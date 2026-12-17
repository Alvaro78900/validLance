// Pruebas de oro de la lectura de la idea de Compite: pasa ideas con ajustes distintos por
// `LV.intake.parse(texto, ajustes)` de la clásica y guarda lo que responde en
// tests/unit/fixtures/lectura-compite-golden.json. El presupuesto del perfil de Astro se prueba poniendo
// un `me.cap` en la clásica y guardando el que calcula (`profileBudget`), que es lo que recibe la nueva.
//
// Uso (desde app/), con la clásica servida: `python3 -m http.server 8765` en la raíz del repositorio y
// `node scripts/clasica/oro-lectura-compite.mjs [url]` (por defecto http://127.0.0.1:8765/).
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PAGE = process.argv[2] ?? 'http://127.0.0.1:8765/';
const OUT = new URL('../../tests/unit/fixtures/lectura-compite-golden.json', import.meta.url);
const IDEAS = JSON.parse(
  readFileSync(new URL('../../tests/unit/fixtures/ideas.json', import.meta.url), 'utf8'),
);

let seed = 20261219;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (list) => list[Math.floor(rand() * list.length)];
const chance = (p) => rand() < p;

const SECTORS = ['auto', 'nutricion', 'tecnologia', 'educacion', 'salud', 'inversion', 'general'];
const MODELS = ['auto', 'saas', 'serv', 'shop', 'info', 'trade', 'colab', 'local', 'crea', 'pers'];
const STS = ['auto', 's_ret', 'a_freemium', 't_prop', 'e_valor', 'i_memb', 'nope'];
const SCOPES = ['auto', 'local', 'nacional', 'global'];
const BUDGETS = ['', null, 0, 750, '1200', 'abc', 30000.6, -5];
const NAMES = ['', '  Mi   Huerto  ', 'Bici'];
const CAPS = [null, null, 'c0', 'c1', 'c2', 'c3'];
const EXTRA = [
  '',
  ' Cobraría 25 € la sesión; tengo 3.000 € para empezar.',
  ' Para dueños de perros en Valencia, con suscripción mensual.',
  ' Plataforma que conecta profesores y familias por comisión en toda España.',
];

const cases = [];
IDEAS.forEach((idea) => {
  const custom = chance(0.6);
  cases.push({
    text: idea + pick(EXTRA),
    opts: custom
      ? {
          sector: pick(SECTORS),
          model: pick(MODELS),
          st: pick(STS),
          secPrior: chance(0.3) ? pick(['salud', 'moda', 'tecnologia']) : null,
          scope: pick(SCOPES),
          budget: pick(BUDGETS),
          name: pick(NAMES),
        }
      : {},
    cap: pick(CAPS),
  });
});
// Ideas largas (de 40 a 90 palabras), para el nivel de detalle alto.
for (let i = 0; i < 40; i++) {
  const parts =
    i % 2
      ? [pick(IDEAS), ...EXTRA.slice(1), pick(IDEAS), pick(IDEAS)]
      : [pick(IDEAS), pick(IDEAS), pick(IDEAS), pick(IDEAS), pick(IDEAS)];
  const words = parts.join(' ').split(/\s+/);
  cases.push({
    text: words.slice(0, 40 + (i % 20) * 3).join(' '),
    opts: chance(0.5) ? { budget: 900 } : {},
    cap: pick(CAPS),
  });
}
// Textos largos sin pistas de público, precio ni canal: la puntuación queda en medio.
const FILLER =
  'huerto verde bonito tranquilo sencillo agradable cuidado natural barrio tarde mañana semana'.split(' ');
for (let n = 44; n <= 66; n += 2)
  cases.push({
    text: Array.from({ length: n }, (_, i) => FILLER[i % FILLER.length]).join(' '),
    opts: {},
    cap: null,
  });
cases.push({ text: '', opts: {}, cap: null }, { text: 'Hola', opts: { model: 'saas' }, cap: 'c2' });

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(PAGE);
await page.waitForFunction(
  () => window.LV?.intake?.parse && window.ValidEst?.data && window.LV?.route?.capEur,
);
const golden = await page.evaluate((list) => {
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
  const S = window.LV.state;
  const before = S.me;
  const out = list.map((c) => {
    S.me = c.cap ? { cap: c.cap } : {};
    const profileBudget = c.cap ? window.LV.route.capEur(S.me) : null;
    const res = window.LV.intake.parse(c.text, c.opts);
    return { ...c, profileBudget, output: JSON.parse(JSON.stringify(sortKeys(res))) };
  });
  S.me = before;
  return out;
}, cases);
await browser.close();
writeFileSync(OUT, JSON.stringify(golden));
console.log(`Escrito ${OUT.pathname}: ${String(golden.length)} casos`);
