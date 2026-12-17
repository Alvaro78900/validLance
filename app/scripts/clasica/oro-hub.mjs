// Pruebas de oro del centro de control (el «hub» de la clásica): estado y nota de cada módulo, su avance
// y la recomendación de Astro, para muchos proyectos distintos (siempre los mismos, con semilla fija).
// Guarda lo que responde la clásica en tests/unit/fixtures/hub-golden.json.
//
// Uso (desde app/), con la clásica servida: `python3 -m http.server 8765` en la raíz del repositorio y
// `node scripts/clasica/oro-hub.mjs [url]` (por defecto http://127.0.0.1:8765/).
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PAGE = process.argv[2] ?? 'http://127.0.0.1:8765/';
const OUT = new URL('../../tests/unit/fixtures/hub-golden.json', import.meta.url);

let seed = 17122026;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (list) => list[Math.floor(rand() * list.length)];
const some = (list, p = 0.35) => list.filter(() => rand() < p);
const chance = (p) => rand() < p;

const MODELS = [
  { id: '' },
  { id: 'saas' },
  { id: 'info' },
  { id: 'info', sub: 'crea' },
  { id: 'otro', custom: 'Huertos', base: 'serv' },
  { id: 'otro', custom: 'Mi landing de ventas', base: 'auto' },
  { id: 'shop' },
  { id: 'trade' },
  { id: 'serv' },
];
const IDEAS = [
  { name: '', pitch: '' },
  { name: 'Huerta', pitch: 'Huertos urbanos en alquiler por meses' },
  { name: 'Ventas', pitch: 'Quiero crear una web y una landing para vender' },
  { name: 'Gestoría', pitch: 'Ayudo con el papeleo y darme de alta de autónomo' },
  { name: 'Encuestas', pitch: 'Quiero validar si hay demanda con una lista de espera' },
  { name: 'Precios', pitch: 'Una suscripción con buen margen para mi público objetivo' },
  { name: 'Café', pitch: 'Café de especialidad repartido en bici a oficinas del centro de la ciudad' },
];
const BRIEFS = [
  '',
  'corta',
  'Necesito una página de captación para mis clases',
  'Quiero saber el precio que cobrar',
];
const STEP_IDS = [
  'learn',
  'idea',
  'compete',
  'income',
  'price',
  'talk',
  'land',
  'survey',
  'traffic',
  'measure',
  'presell',
  'decide',
  'mvp',
  'legal',
  'first',
  'review',
];
const LANZA_IDS = ['idea', 'a_hac', 'a_ss', 'c_nif', 's_nif', 'nombre', 'e_alta', 'f_ven', 'm_rgpd', 'm_ctr'];

const panel = () => ({
  mdl: pick(MODELS),
  idea: pick(IDEAS),
  valida: {
    seen: [true, chance(0.5), chance(0.5), false],
    pub: [chance(0.5), chance(0.5), chance(0.4), chance(0.3)],
  },
  compite: {
    brief: { text: pick(BRIEFS) },
    ran: chance(0.45) ? { at: 1 } : null,
    adopt: chance(0.5) ? { a: 1 } : {},
    road: Object.fromEntries(some(['r1', 'r2', 'r3']).map((id) => [id, 1])),
    star: {},
    rivals: [],
  },
  lanza: {
    biz: pick(['', 'autonomo', 'sl']),
    emp: chance(0.3),
    status: Object.fromEntries(some(LANZA_IDS, 0.6).map((id) => [id, pick(['done', 'done', 'doing'])])),
  },
  genera: { visited: chance(0.5), tweaked: chance(0.3), pub: chance(0.35) ? { url: 'x' } : null },
  landing: { endpoint: chance(0.3) ? 'https://formspree.io/f/x' : '' },
  est: chance(0.5) ? { ver: 1, touched: true } : { ver: 1 },
  me: chance(0.5)
    ? {
        v: 1,
        name: 'Ana',
        occ: pick(['est', 'emp', 'paro']),
        res: some(['nov', 'soc']),
        goal: pick(['extra', 'vivir', 'clase']),
        hours: pick([3, 6, 12]),
        when: [],
        cap: pick(['c0', 'c2']),
        done: true,
      }
    : { done: false },
  route: { done: Object.fromEntries(some(STEP_IDS).map((id) => [id, 1])), sig: '', at: 0, open: false },
});
const cases = Array.from({ length: 140 }, panel);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(PAGE);
await page.waitForFunction(
  () => window.LV?.hub?.recommend && window.LV?.hubviz?.prog && window.LV?.rt?.hubStep,
);
const golden = await page.evaluate((cases) => {
  const S = window.LV.state;
  const initial = JSON.parse(JSON.stringify(S));
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const merge = (c, e) => {
    Object.keys(e || {}).forEach((k) => {
      if (isObj(e[k]) && isObj(c[k])) merge(c[k], e[k]);
      else c[k] = e[k];
    });
    return c;
  };
  return cases.map((p) => {
    const full = merge(JSON.parse(JSON.stringify(initial)), JSON.parse(JSON.stringify(p)));
    Object.keys(full).forEach((k) => {
      S[k] = full[k];
    });
    const mp = window.LV.mp();
    const rec = window.LV.hub.recommend();
    return {
      panel: p,
      cards: window.LV.hub.modules.map((m) => [m.id, ...m.s(), m.m(mp), window.LV.hubviz.prog(m.id)]),
      rec: [rec.id, rec.why, rec.src, rec.step ?? null],
    };
  });
}, cases);
await browser.close();
writeFileSync(OUT, JSON.stringify(golden) + '\n');
console.log(`Guardados ${golden.length} casos del centro de control`);
