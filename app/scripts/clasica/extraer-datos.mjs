// Copia de la versión clásica (app.js, minificado) las tablas de datos que la versión nueva necesita
// para leer la idea igual que ella: sectores, nichos, modelos de negocio, reglas y opciones del perfil.
//
// Uso (desde app/): node scripts/clasica/extraer-datos.mjs
// Escribe src/data/classic.generated.ts. No se edita a mano: si cambia app.js, se vuelve a generar.
//
// Cómo funciona: busca cada tabla por un trozo de texto que solo aparece una vez, recorre los
// corchetes y llaves hasta cerrarla (saltándose el texto entre comillas) y la evalúa aparte, sin red
// y sin acceso a nada (node:vm). Solo se guardan datos (textos y números), nunca código.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import * as prettier from 'prettier';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const SRC = readFileSync(root + 'app.js', 'utf8');
const OUT = fileURLToPath(new URL('../../src/data/classic.generated.ts', import.meta.url));

function once(marker) {
  const i = SRC.indexOf(marker);
  if (i < 0 || SRC.indexOf(marker, i + 1) >= 0) throw new Error(`Marcador no único o ausente: ${marker}`);
  return i;
}

/** Devuelve el literal ({…} o […]) que empieza en la primera llave o corchete desde `from`. */
function literalFrom(from) {
  let i = from;
  while (SRC[i] !== '{' && SRC[i] !== '[') i++;
  const start = i;
  let depth = 0;
  for (; i < SRC.length; i++) {
    const c = SRC[i];
    if (c === '"' || c === "'" || c === '`') {
      const q = c;
      for (i++; SRC[i] !== q; i++) if (SRC[i] === '\\') i++;
      continue;
    }
    if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') {
      depth--;
      if (depth === 0) return SRC.slice(start, i + 1);
    }
  }
  throw new Error('Literal sin cerrar');
}

const evaluate = (code, ctx = {}) =>
  vm.runInNewContext(`(${code})`, Object.assign(Object.create(null), ctx), { timeout: 1000 });
const table = (marker, ctx) => evaluate(literalFrom(once(marker)), ctx);
// Los nichos llevan dentro fichas de competidores hechas con funciones; aquí no hacen falta.
const IGNORE = { S: () => null, u: () => null, h: () => '' };

// Lectura de la idea (LV.intake): pesos de cada modelo de negocio y empujón según el sector.
const MODEL_RULES = table(',k={trade:[[3,"gestion');
const SECTOR_MODEL_PRIOR = table('const H={tecnologia:{saas:1.2}');
const CITIES = table('const v=["madrid"');
const REGIONS = table('I=["cataluna"');
// Sectores (BasicAI): palabras clave fuertes, débiles y de formación.
const SECTOR_RULES = table('var se={nutricion:{s:"');
const sectorsAll = table('const l=[{id:"nutricion"');
const SECTORS = sectorsAll.map((s) => ({
  id: s.id,
  label: s.label,
  color: s.color ?? '',
  kw: s.kw,
  audience: s.audience ?? '',
  problem: s.problem ?? '',
}));
// Nichos con competidores verificados (LV.niches): solo lo que sirve para reconocerlos.
const nichesAll = table('M=[{id:', IGNORE);
const NICHES = nichesAll.map((n) => ({ id: n.id, label: n.l, keywords: n.k, sector: n.sec ?? '' }));
// Modelos de negocio (LV.MP): textos de cada tarjeta.
const MODEL_BASE = table('M={id:"",n:"Sin modelo"');
const modelsRaw = table('k={saas:{id:"saas"');
const creaRaw = evaluate(
  literalFrom(once('k.crea=Object.assign({},k.info,') + 'k.crea=Object.assign({},k.info,'.length),
);
const pickModel = (m) => ({
  id: m.id,
  name: m.n,
  bar: m.b,
  short: m.s ?? '',
  icon: m.ic,
  engine: m.eng ?? '',
  sector: m.sec ?? '',
  description: m.d ?? '',
  example: m.eg ?? '',
  hero: m.hero ?? '',
  watch: m.watch ?? [],
  adapts: m.ad ?? [],
  legalStep: m.lz ?? null,
  note: m.note ?? '',
  thresholds: m.thr ?? MODEL_BASE.thr,
});
const MODELS = Object.fromEntries(
  [...Object.values(modelsRaw), { ...modelsRaw.info, ...creaRaw }].map((m) => [
    m.id,
    pickModel({ ...MODEL_BASE, ...m }),
  ]),
);
// Perfil de Astro (LV.route.OPTS): las opciones de cada pregunta.
const PROFILE_OPTIONS = table('const l={occ:[{id:"est"');
// Trámites de Lanza: la ruta de trámites según la forma jurídica, los extras y el modelo.
const LANZA_STEPS = table('K=[{id:"idea",g:0').map((s) => ({
  id: s.id,
  group: s.g,
  title: s.t,
  detail: s.d ?? '',
  days: s.n,
  cost: s.cost ?? 0,
  monthly: s.mo ?? 0,
  after: s.a ?? [],
  forms: s.f ?? null,
  extra: s.c ?? null,
  models: s.m ?? null,
  last: !!s.last,
}));

// Compite (LV.analysis): perfiles de cada sector, tipos de negocio y las reglas del análisis.
// Las expresiones regulares se guardan como texto (su `source`) y se compilan en la versión nueva.
const isRegExp = (v) => Object.prototype.toString.call(v) === '[object RegExp]';
const noRegExp = (v) =>
  isRegExp(v)
    ? v.source
    : Array.isArray(v)
      ? v.map(noRegExp)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, noRegExp(x)]))
        : v;
const COMPITE = {
  PROFILES: table('const l={nutricion:{n:[82'),
  TYPES: table('S={digital:{l:"Producto digital"'),
  SIGNALS: noRegExp(table('K=[{id:"personal",l:"Personalización",w:9')),
  HAS_RULES: noRegExp(table('Q={aud:/para |dirigid')),
  TYPE_RULES: noRegExp(table('he=[["servicio",1,/servicio')),
  SECTOR_TYPE_PRIOR: table('ee={tecnologia:{digital:2}'),
  SCOPES: table('se={local:{l:"Local",fix:.85'),
  FACTOR_WEIGHTS: table('ae={dem:.2,room:.2'),
  FACTOR_META: table('ge={dem:{l:"Demanda y problema"'),
  RISK_WEIGHTS: table('xe={room:.22,capital:.22'),
  RISK_LABELS: table('X={mercado:"Competencia y saturación"'),
  PROP_LIFT: table('J={crear:{dif:14'),
  PROP_COST: table('ce={crear:.12'),
  PROP_WEEKS: table('A={crear:3,aumentar:2'),
  PROP_DECAY: table('P=[1,.85,.7,.6]'),
  PROP_TYPE_LABEL: table('W={crear:"Crear",aumentar'),
  DIMENSIONS: table('D={precio:{l:"Precio accesible"'),
};
const OUT_COMPITE = fileURLToPath(new URL('../../src/data/compite.generated.ts', import.meta.url));

const json = (v) => JSON.stringify(v);
const body = `// Generado por scripts/clasica/extraer-datos.mjs a partir de app.js (versión clásica).
// No lo edites a mano: si cambia la clásica, vuelve a generarlo.
import type {
  ClassicModel,
  ClassicNiche,
  ClassicProfileOptions,
  ClassicSector,
  ClassicSectorRule,
  LanzaStep,
} from './classic.types';

export const MODEL_RULES: Readonly<Record<string, readonly (readonly [number, string])[]>> = ${json(MODEL_RULES)};
export const SECTOR_MODEL_PRIOR: Readonly<Record<string, Readonly<Record<string, number>>>> = ${json(SECTOR_MODEL_PRIOR)};
export const CITIES: readonly string[] = ${json(CITIES)};
export const REGIONS: readonly string[] = ${json(REGIONS)};
export const SECTOR_RULES: Readonly<Record<string, ClassicSectorRule>> = ${json(SECTOR_RULES)};
export const SECTORS: readonly ClassicSector[] = ${json(SECTORS)};
export const NICHES: readonly ClassicNiche[] = ${json(NICHES)};
export const MODELS: Readonly<Record<string, ClassicModel>> = ${json(MODELS)};
export const PROFILE_OPTIONS: ClassicProfileOptions = ${json(PROFILE_OPTIONS)};
export const LANZA_STEPS: readonly LanzaStep[] = ${json(LANZA_STEPS)};
`;
const config = (await prettier.resolveConfig(OUT)) ?? {};
writeFileSync(OUT, await prettier.format(body, { ...config, filepath: OUT }));
const compiteBody = `// Generado por scripts/clasica/extraer-datos.mjs a partir de app.js (versión clásica).
// No lo edites a mano: si cambia la clásica, vuelve a generarlo. Va aparte porque solo lo usa Compite.
import type { CompiteTables } from './compite.types';

export const COMPITE: CompiteTables = ${json(COMPITE)};
`;
writeFileSync(OUT_COMPITE, await prettier.format(compiteBody, { ...config, filepath: OUT_COMPITE }));
console.log(
  `Escrito ${OUT}: ${SECTORS.length} sectores, ${NICHES.length} nichos, ${Object.keys(MODELS).length} modelos`,
);
