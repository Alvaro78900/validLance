// Pruebas de oro del perfil de Astro, la hoja de ruta y el progreso de los módulos: crea muchos casos
// (siempre los mismos, con una semilla fija), los pasa por la versión clásica (LV.route, LV.me.set,
// LV.checks, LV.progress y LV.rt.ctx) y guarda lo que responde en tests/unit/fixtures/route-golden.json.
// Las pruebas unitarias comprueban que la versión nueva dice lo mismo.
//
// Uso (desde app/), con la clásica servida: `python3 -m http.server 8765` en la raíz del repositorio y
// `node scripts/clasica/oro-ruta.mjs [url]` (por defecto http://127.0.0.1:8765/).
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PAGE = process.argv[2] ?? 'http://127.0.0.1:8765/';
const OUT = new URL('../../tests/unit/fixtures/route-golden.json', import.meta.url);

// Generador con semilla: los casos salen iguales cada vez.
let seed = 20261217;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (list) => list[Math.floor(rand() * list.length)];
const some = (list) => list.filter(() => rand() < 0.35);
const chance = (p) => rand() < p;

const OCC = ['', 'est', 'emp', 'aut', 'paro', 'otra'];
const RES = ['nov', 'exp', 'tec', 'soc', 'red'];
const GOAL = ['', 'extra', 'vivir', 'validar', 'clase', 'crecer'];
const HOURS = [0, 3, 6, 12, 22, 35];
const WHEN = ['man', 'tar', 'noc', 'fin'];
const CAP = ['', 'c0', 'c1', 'c2', 'c3'];
const FAM = ['', 'saas', 'shop', 'serv', 'info', 'trade', 'crea', 'colab', 'local', 'pers', 'gen'];
const STEP_IDS = ['learn', 'idea', 'compete', 'income', 'price', 'talk', 'land', 'survey', 'traffic'];
const MORE_IDS = ['measure', 'presell', 'decide', 'mvp', 'roles', 'legal', 'first', 'present', 'review'];

const profile = () => ({
  occ: pick(OCC),
  res: some(RES),
  goal: pick(GOAL),
  hours: pick(HOURS),
  cap: pick(CAP),
  when: some(WHEN),
});
const ctx = () => ({
  fam: pick(FAM),
  idea: chance(0.5),
  ran: chance(0.4),
  est: chance(0.4),
  landPub: chance(0.2),
  landVisited: chance(0.3),
  progress: { valida: pick([0, 25, 40, 60, 100]), lanza: pick([0, 20, 40, 75]) },
});
const doneMap = () => Object.fromEntries(some([...STEP_IDS, ...MORE_IDS]).map((id) => [id, 1]));

const routeCases = Array.from({ length: 150 }, () => ({ profile: profile(), ctx: ctx(), done: doneMap() }));
routeCases.push(
  { profile: {}, ctx: {}, done: {} },
  { profile: { hours: 3, cap: 'c0', occ: 'emp', res: ['soc'] }, ctx: { fam: 'saas' }, done: {} },
  {
    profile: { hours: 35, cap: 'c3', occ: 'est', goal: 'clase', res: ['exp'] },
    ctx: { fam: 'crea', idea: true },
    done: {},
  },
);

// Cambios de perfil (LV.me.set): nombres, opciones que no existen, «primera vez» frente a «ya he emprendido»…
const NAMES = [
  'lucía',
  'LUCÍA PÉREZ',
  'Ana María',
  'josé-luis o’neil',
  '  ana   <b>bea</b> ',
  'x'.repeat(40),
  '',
  'ÁLVARO',
];
const patchCases = [
  ...NAMES.map((name) => ({ before: {}, patch: { name } })),
  { before: { res: ['nov'] }, patch: { res: ['nov', 'exp', 'tec'] } },
  { before: { res: ['exp'] }, patch: { res: ['exp', 'nov'] } },
  { before: { res: [] }, patch: { res: ['nov', 'exp', 'nov', 'zzz'] } },
  { before: {}, patch: { occ: 'emp', goal: 'vivir', hours: '12', cap: 'c2', when: ['noc', 'noc', 'luna'] } },
  { before: {}, patch: { occ: 'nada', goal: 'otro', hours: 7, cap: 'c9' } },
  { before: {}, patch: { goalTxt: `  llegar a 800 € <al mes>\n antes ${'de verano '.repeat(30)}` } },
  { before: {}, patch: { done: 1, skip: 0 } },
];

// Datos del proyecto para el progreso de los módulos y lo que la ruta sabe de él.
const MODELS = [
  { id: '' },
  { id: 'saas' },
  { id: 'info', sub: 'crea' },
  { id: 'otro', custom: 'Huertos', base: 'serv' },
  { id: 'otro', base: 'auto' },
  { id: 'shop' },
  { id: 'trade' },
  { id: 'serv' },
];
const LANZA_IDS = [
  'idea',
  'a_hac',
  'a_ss',
  'c_nif',
  's_nif',
  'nombre',
  'e_alta',
  'l_lic',
  'u_roi',
  'f_ven',
  'm_rgpd',
  'm_ctr',
  'm_vent',
  'm_iva',
  'm_cnmv',
];
const panel = () => ({
  mdl: pick(MODELS),
  idea: chance(0.5)
    ? { name: 'Huerta', pitch: chance(0.7) ? 'Verduras de cerca' : ' ' }
    : { name: '', pitch: '' },
  valida: {
    seen: [true, chance(0.5), chance(0.5), false],
    pub: [chance(0.5), chance(0.5), chance(0.3), false],
  },
  compite: {
    brief: { text: pick(['', 'corta', 'Una idea con más de doce letras']) },
    ran: chance(0.4) ? { at: 1 } : null,
    adopt: chance(0.5) ? { a: 1 } : {},
    road: Object.fromEntries(some(['r1', 'r2', 'r3', 'r4']).map((id) => [id, 1])),
    sel: chance(0.3) ? 'x' : null,
    rivals: chance(0.3) ? [{ n: 'Otro' }] : [],
    star: Object.fromEntries(some(['s1', 's2', 's3', 's4', 's5']).map((id) => [id, 1])),
  },
  lanza: {
    biz: pick(['', 'autonomo', 'cb', 'sl']),
    emp: chance(0.4),
    loc: chance(0.4),
    eu: chance(0.4),
    status: Object.fromEntries(some(LANZA_IDS).map((id) => [id, pick(['done', 'doing', 'todo'])])),
  },
  genera: {
    visited: chance(0.5),
    tweaked: chance(0.4),
    exported: chance(0.3),
    pub: chance(0.2) ? { url: 'x' } : null,
  },
  landing: { endpoint: chance(0.3) ? 'https://formspree.io/f/x' : '' },
  est: chance(0.4) ? { ver: 1, touched: true } : { ver: 1 },
});
const panelCases = Array.from({ length: 100 }, panel);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(PAGE);
await page.waitForFunction(
  () => window.LV?.route?.build && window.LV?.me?.set && window.LV?.rt?.ctx && window.LV?.progress,
);

const golden = await page.evaluate(
  ({ routeCases, patchCases, panelCases }) => {
    const R = window.LV.route;
    // Para que el archivo no pese mucho, los textos de cada paso se guardan solo en los 20 primeros casos.
    const compact = (built, withText) => ({
      fam: built.fam,
      hours: built.hours,
      usable: built.usable,
      total: built.total,
      nWeeks: built.nWeeks,
      notes: built.notes,
      block: built.block,
      nBlocks: built.nBlocks,
      weeks: built.weeks,
      phases: built.phases.map((p) =>
        withText
          ? [p.id, p.w0, p.w1, p.h, p.steps.map((s) => s.id), p.t, p.goal]
          : [p.id, p.w0, p.w1, p.h, p.steps.map((s) => s.id)],
      ),
      steps: built.steps.map((s) =>
        withText
          ? [s.id, s.ph, s.h, s.mod, s.min, s.w, s.we, s.t, s.why]
          : [s.id, s.ph, s.h, s.mod, s.min, s.w, s.we],
      ),
    });
    const route = routeCases.map(({ profile, ctx, done }, i) => {
      const built = R.build(profile, ctx);
      const auto = R.auto(ctx);
      return {
        profile,
        ctx,
        done,
        route: compact(built, i < 20 || i >= routeCases.length - 3),
        sig: R.sig(profile, ctx),
        auto,
        progress: R.progress(built, done, auto),
        next: R.next(built, done, auto, 3).map((s) => s.id),
        week: { ...R.week(built, done, auto), steps: R.week(built, done, auto).steps.map((s) => s.id) },
        slots: R.slots(profile, built),
      };
    });

    const S = window.LV.state;
    const freshMe = JSON.parse(JSON.stringify(S.me));
    const patches = patchCases.map(({ before, patch }) => {
      S.me = Object.assign(JSON.parse(JSON.stringify(freshMe)), before);
      window.LV.me.set(patch, true);
      const { at, ...me } = S.me;
      return { before, patch, me, atIsNumber: typeof at === 'number' && at > 0 };
    });

    // Para el progreso se cargan los datos encima de los de por defecto, como hace la clásica al abrir.
    const initial = JSON.parse(JSON.stringify(S));
    const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
    const merge = (c, e) => {
      Object.keys(e || {}).forEach((k) => {
        if (isObj(e[k]) && isObj(c[k])) merge(c[k], e[k]);
        else c[k] = e[k];
      });
      return c;
    };
    const progress = panelCases.map((p, i) => {
      const full = merge(JSON.parse(JSON.stringify(initial)), JSON.parse(JSON.stringify(p)));
      Object.keys(full).forEach((k) => {
        S[k] = full[k];
      });
      const ctx = window.LV.rt.ctx();
      return {
        panel: p,
        // Los nombres de las tareas, solo en los 20 primeros casos (pesan mucho y no cambian).
        checks: window.LV.checks().map((c) => (i < 20 ? [c.m, c.frac, c.label] : [c.m, c.frac])),
        progress: window.LV.progress(),
        lanza: window.LV.lanzaStats(),
        ctx,
      };
    });
    return { route, patches, progress };
  },
  { routeCases, patchCases, panelCases },
);
await browser.close();
writeFileSync(OUT, JSON.stringify(golden) + '\n');
console.log(
  `Guardados ${golden.route.length} casos de ruta, ${golden.patches.length} de perfil y ${golden.progress.length} de progreso`,
);
