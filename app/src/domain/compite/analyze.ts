/**
 * Análisis de competencia (Compite), copiado de la versión clásica (`LV.analysis.analyze`).
 * Es una función pura: con la misma idea, presupuesto, sector y alcance responde siempre lo mismo,
 * y las pruebas de oro comprueban que coincide con `app.js` caso a caso.
 */
import { COMPITE } from '../../data/compite.generated';
import type {
  BusinessType,
  CompetitorType,
  Dimension,
  Factor,
  PropType,
  RiskKey,
  Scope,
  ScopeInfo,
  SectorProfile,
  TypeInfo,
} from '../../data/compite.types';
import { getSector, rankSectors } from '../idea/sectors';
import { fold } from '../idea/text';
import { buildRoadmap, type RoadPhase } from './roadmap';
import { buildRecommendations, type Recommendation } from './recommendations';
import { buildDiffs, buildStrengths, type Diffs, type Strength } from './insights';
import { avg, clamp, comma, DIMENSIONS, DIMS, eur, round1 } from './shared';

const {
  PROFILES,
  TYPES,
  SIGNALS,
  HAS_RULES,
  TYPE_RULES,
  SECTOR_TYPE_PRIOR,
  SCOPES,
  FACTOR_WEIGHTS,
  RISK_WEIGHTS,
  RISK_LABELS,
  PROP_LIFT,
  PROP_COST,
  PROP_WEEKS,
  PROP_DECAY,
  PROP_TYPE_LABEL,
} = COMPITE;

const GENERAL_PROFILE: SectorProfile = (() => {
  const profile = PROFILES['general'];
  if (!profile) throw new Error('Falta el perfil «general» de Compite');
  return profile;
})();

export const FACTORS = Object.keys(FACTOR_WEIGHTS) as Factor[];
export { DIMENSIONS, DIMS, PROP_TYPE_LABEL, RISK_LABELS, clamp, comma, eur, round1 };
export const FACTOR_META = COMPITE.FACTOR_META;

const SIGNAL_RES = SIGNALS.map((s) => ({ ...s, regex: new RegExp(s.re) }));
const HAS_RES = {
  aud: new RegExp(HAS_RULES.aud),
  prob: new RegExp(HAS_RULES.prob),
  money: new RegExp(HAS_RULES.money),
  chan: new RegExp(HAS_RULES.chan),
};
const TYPE_RES = TYPE_RULES.map(([type, weight, re]) => ({ type, weight, regex: new RegExp(re, 'g') }));
const TYPE_LABEL_SHORT: Readonly<Record<CompetitorType, string>> = {
  digital: 'App o plataforma',
  servicio: 'Servicio profesional',
  fisico: 'Producto físico',
  marketplace: 'Plataforma que conecta',
  suscripcion: 'Suscripción',
  diy: 'Hacerlo uno mismo',
  free: 'Contenido o ayuda gratuita',
};
const SEVERITY = ['', 'Bajo', 'Medio', 'Alto'] as const;
export { SEVERITY };

// ---------- Tipos del resultado ----------

export interface Band {
  readonly k: string;
  readonly l: string;
  readonly cls: string;
}
export interface ViabilityBand extends Band {
  readonly ico: string;
  readonly t: string;
}
export type Scores = Record<Dimension, number>;

export interface Competitor {
  readonly id: string;
  readonly name: string;
  readonly short: string;
  readonly ty: CompetitorType;
  readonly size: string;
  readonly w: number;
  thr: number;
  readonly gap: string;
  readonly sc: Scores;
  avg: number;
  price: { readonly l: string; readonly n: number };
  str: Dimension[];
  weak: Dimension[];
  tyL: string;
  share: number;
  direct: boolean;
  kind: string;
  thrL: string;
}

export interface Proposal {
  readonly id: string;
  readonly type: PropType;
  readonly tl: string;
  readonly title: string;
  readonly why: string;
  readonly how: string;
  readonly unique: string;
  readonly have: boolean;
  readonly fx: Readonly<Record<string, number>>;
  readonly lift: Readonly<Partial<Record<Factor, number>>>;
  readonly cost: number;
  readonly weeks: number;
  gain?: number;
}

export interface Economics {
  readonly fix: number;
  readonly mg: number;
  readonly v: number;
  readonly life: number;
  readonly min: number;
  readonly ratio: number;
  readonly cac: number;
  readonly unit: number;
  readonly ltv: number;
  readonly ltvcac: number;
  readonly be: number;
  readonly reach: number;
  readonly reachRatio: number;
  readonly runway: number;
  readonly budget: number;
}

export interface Clarity {
  readonly words: number;
  readonly has: {
    readonly aud: boolean;
    readonly prob: boolean;
    readonly money: boolean;
    readonly chan: boolean;
    readonly num: boolean;
  };
  readonly clarity: number;
  readonly missing: string[];
  readonly confidence: { readonly l: string; readonly cls: string };
}

export interface CanvasRow {
  readonly id: string;
  readonly l: string;
  readonly s: string;
  readonly m: number;
  readonly me: number;
  readonly x: boolean;
}

export interface AnalysisInput {
  readonly name?: string | undefined;
  readonly text?: string | undefined;
  readonly budget?: number | string | undefined;
  readonly sector?: string | undefined;
  readonly scope?: string | undefined;
  readonly type?: string | undefined;
}

export interface Analysis {
  readonly name: string;
  readonly text: string;
  readonly budget: number;
  readonly words: number;
  readonly auto: boolean;
  readonly sector: { readonly id: string; readonly label: string; readonly color: string };
  readonly type: TypeInfo & { readonly id: BusinessType };
  readonly scope: ScopeInfo & { readonly id: Scope };
  readonly signals: readonly { readonly id: string; readonly l: string }[];
  readonly clarity: number;
  readonly confidence: Clarity['confidence'];
  readonly missing: readonly string[];
  readonly has: Clarity['has'];
  readonly market: {
    readonly sat: number;
    readonly satL: Band;
    readonly unserved: number;
    readonly pool: number;
    readonly trend: { readonly l: string; readonly cls: string };
    readonly gr: number;
    readonly gaps: readonly { readonly d: Dimension; readonly mkt: number }[];
    readonly mkt: Scores;
  };
  readonly comps: readonly Competitor[];
  readonly me: { readonly name: string; readonly short: string; readonly sc: Scores };
  readonly props: readonly Proposal[];
  readonly allProps: readonly Proposal[];
  readonly haveN: number;
  readonly F: Readonly<Record<Factor, number>>;
  /** Nombres y pesos de los 6 factores (tablas fijas, como en la clásica). */
  readonly FL: typeof COMPITE.FACTOR_META;
  readonly W: typeof FACTOR_WEIGHTS;
  readonly fixed: { readonly capital: number; readonly normativo: number; readonly claridad: number };
  readonly viab: number;
  readonly risk: number;
  readonly prob: number;
  readonly band: ViabilityBand;
  readonly rband: Band;
  readonly riskParts: readonly { readonly k: RiskKey; readonly l: string; readonly v: number }[];
  readonly econ: Economics;
  readonly P: SectorProfile;
  readonly strengths: readonly Strength[];
  readonly diffs: Diffs;
  readonly canvas: readonly CanvasRow[];
  readonly recs: readonly Recommendation[];
  readonly road: readonly RoadPhase[];
  readonly summary: string;
}

// ---------- Bandas ----------

export function viabilityBand(value: number): ViabilityBand {
  return value >= 72
    ? {
        k: 'alta',
        l: 'Alta viabilidad',
        cls: 'ok',
        ico: 'check',
        t: 'Hay base sólida: pasa a validar con clientes reales.',
      }
    : value >= 55
      ? {
          k: 'media',
          l: 'Viable con ajustes',
          cls: 'warn',
          ico: 'bulb',
          t: 'Se sostiene, pero refuerza la diferenciación y cuida el capital.',
        }
      : value >= 40
        ? {
            k: 'incierta',
            l: 'Viabilidad incierta',
            cls: 'warn',
            ico: 'alert',
            t: 'Señales mixtas: valida en pequeño antes de invertir.',
          }
        : {
            k: 'baja',
            l: 'Replantear la idea',
            cls: 'risk',
            ico: 'alert',
            t: 'El riesgo supera a la oportunidad. Cambia el enfoque.',
          };
}

export function riskBand(value: number): Band {
  return value < 30
    ? { k: 'bajo', l: 'Riesgo bajo', cls: 'ok' }
    : value < 50
      ? { k: 'medio', l: 'Riesgo medio', cls: 'warn' }
      : value < 68
        ? { k: 'alto', l: 'Riesgo alto', cls: 'risk' }
        : { k: 'muy-alto', l: 'Riesgo muy alto', cls: 'risk' };
}

export function saturationBand(value: number): Band {
  return value < 35
    ? { k: 'baja', l: 'Baja', cls: 'ok' }
    : value < 60
      ? { k: 'media', l: 'Media', cls: 'warn' }
      : value < 80
        ? { k: 'alta', l: 'Alta', cls: 'risk' }
        : { k: 'muy-alta', l: 'Muy alta', cls: 'risk' };
}

// ---------- Puntuaciones ----------

function viability(f: Readonly<Record<Factor, number>>): number {
  return clamp(Math.round(FACTORS.reduce((sum, k) => sum + FACTOR_WEIGHTS[k] * f[k], 0)), 0, 95);
}

function riskScore(f: Readonly<Record<Factor, number>>, fixed: Analysis['fixed']): number {
  const w = RISK_WEIGHTS;
  const value =
    10 +
    0.9 *
      (w.room * (100 - f.room) +
        w.capital * fixed.capital +
        w.normativo * fixed.normativo +
        w.captacion * (100 - f.acq) +
        w.operativa * (100 - f.ops) +
        w.claridad * fixed.claridad);
  return clamp(Math.round(value), 3, 97);
}

const successChance = (viab: number, risk: number): number =>
  clamp(Math.round(0.6 * viab + 0.4 * (100 - risk) - 16), 4, 86);

export interface Adoption {
  readonly F: Record<Factor, number>;
  readonly viab: number;
  readonly risk: number;
  readonly prob: number;
  readonly n: number;
  readonly cv: Record<string, number>;
  readonly band: ViabilityBand;
  readonly rband: Band;
}

/** Cómo quedaría el análisis si adoptas algunas propuestas de Océano Azul (`LV.analysis.withAdopt`). */
export function withAdopt(
  report: Pick<Analysis, 'F' | 'props' | 'fixed'>,
  adopt: Readonly<Record<string, boolean>> = {},
): Adoption {
  const f = { ...report.F };
  const cv: Record<string, number> = {};
  let order = 0;
  let n = 0;
  for (const prop of report.props) {
    if (!adopt[prop.id] || prop.have) continue;
    const decay = PROP_DECAY[Math.min(order, 3)] ?? 1;
    order++;
    n++;
    for (const [k, lift] of Object.entries(prop.lift) as [Factor, number][]) {
      f[k] = clamp(f[k] + lift * decay, 0, 97);
    }
    for (const [k, fx] of Object.entries(prop.fx)) cv[k] = (cv[k] ?? 0) + fx * decay;
  }
  const viab = viability(f);
  const risk = riskScore(f, report.fixed);
  return {
    F: f,
    viab,
    risk,
    prob: successChance(viab, risk),
    n,
    cv,
    band: viabilityBand(viab),
    rband: riskBand(risk),
  };
}

/** Claridad de la descripción (`LV.analysis.quick`). */
export function quickClarity(text: unknown, name?: string): Clarity {
  const body = typeof text === 'string' ? text.trim() : '';
  const folded = fold(`${name ?? ''} ${body}`);
  const words = body ? body.split(/\s+/).filter(Boolean).length : 0;
  const has = {
    aud: HAS_RES.aud.test(folded),
    prob: HAS_RES.prob.test(folded),
    money: HAS_RES.money.test(folded),
    chan: HAS_RES.chan.test(folded),
    num: /\d/.test(body),
  };
  const clarity = clamp(
    Math.round(
      Math.min(40, words * 1.1) +
        (has.aud ? 15 : 0) +
        (has.prob ? 15 : 0) +
        (has.money ? 14 : 0) +
        (has.chan ? 10 : 0) +
        (has.num ? 6 : 0),
    ),
    0,
    100,
  );
  const missing: string[] = [];
  if (!has.aud) missing.push('a quién se lo vendes');
  if (!has.prob) missing.push('qué problema resuelve');
  if (!has.money) missing.push('cuánto cobrarías');
  if (!has.chan) missing.push('cómo llegarías a los primeros clientes');
  if (words < 25) missing.push('más detalle (al menos 25 palabras)');
  const confidence =
    clarity >= 70
      ? { l: 'Alta', cls: 'ok' }
      : clarity >= 45
        ? { l: 'Media', cls: 'warn' }
        : { l: 'Baja', cls: 'risk' };
  return { words, has, clarity, missing, confidence };
}

/** Nombre corto de un competidor: sin paréntesis y de 24 letras como mucho, sin cortar palabras. */
export function shortName(full: string): string {
  const text = full
    .replace(/\s*\(.*?\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= 24) return text;
  let out = '';
  for (const word of text.split(' ')) {
    const next = out ? `${out} ${word}` : word;
    if (next.length > 24) break;
    out = next;
  }
  return out.replace(/\s+(de|del|y|con|en|a|los|las|el|la|por|para)$/i, '') || text.slice(0, 22);
}

/** El sector como lo decide la clásica (`BasicAI.detectSector`). */
function detectSector(text: string): ReturnType<typeof getSector> {
  const top = rankSectors(text)[0];
  return top && top.score >= 1.5 ? getSector(top.id) : getSector('general');
}

const isScope = (value: unknown): value is Scope =>
  value === 'local' || value === 'nacional' || value === 'global';
const isType = (value: unknown): value is BusinessType =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(TYPES, value);

// ---------- Análisis ----------

export function analyze(input: AnalysisInput): Analysis {
  const name = (input.name ?? '').trim() || 'Tu idea';
  const text = (input.text ?? '').trim();
  const folded = fold(`${name} ${text}`);
  const budget = clamp(Math.round(Number(input.budget) || 0), 0, 5e6);
  const auto = !input.sector || input.sector === 'auto';
  const sector = auto ? detectSector(`${name} ${text}`) : getSector(input.sector ?? '');
  const P: SectorProfile = PROFILES[sector.id] ?? GENERAL_PROFILE;
  const [
    satBase,
    demBase,
    growth,
    cacBase,
    arpuBase,
    marginBase,
    fixBase,
    minBase,
    complexity,
    legal,
    lifeBase,
  ] = P.n;

  const on: Record<string, boolean> = {};
  for (const s of SIGNAL_RES) on[s.id] = s.regex.test(folded);
  const signals = SIGNAL_RES.filter((s) => on[s.id]).map((s) => ({ id: s.id, l: s.l }));
  const { words, has, clarity, missing, confidence } = quickClarity(text, name);

  const prior = SECTOR_TYPE_PRIOR[sector.id] ?? {};
  let typeId: BusinessType = 'servicio';
  let best = -1;
  for (const rule of TYPE_RES) {
    const hits = folded.match(rule.regex);
    const score = Math.min(3, hits ? hits.length : 0) * rule.weight + (prior[rule.type] ?? 0);
    if (score > best + 1e-9) {
      best = score;
      typeId = rule.type;
    }
  }
  if (isType(input.type)) typeId = input.type;

  let scopeId: Scope = 'local';
  if (/internacional|global|europa|mundo|latam/.test(folded)) scopeId = 'global';
  else if (/toda espana|nacional|todo el pais/.test(folded)) scopeId = 'nacional';
  else if (
    /barrio|ciudad|\blocal\b|pueblo|\bzona\b|a domicilio|cerca de|madrid|barcelona|valencia|sevilla|zaragoza|malaga|bilbao|granada|alicante|murcia|valladolid|palma|vigo|gijon|coruna|santander|pamplona|cordoba|toledo|salamanca/.test(
      folded,
    )
  )
    scopeId = 'local';
  else
    scopeId = typeId === 'digital' || typeId === 'suscripcion' || typeId === 'fisico' ? 'nacional' : 'local';
  if (isScope(input.scope)) scopeId = input.scope;

  const type = TYPES[typeId];
  const scope = SCOPES[scopeId];
  const sat = clamp(
    Math.round(satBase + scope.sat + (on['nicho'] ? -8 : 0) + (typeId === 'digital' ? 2 : 0)),
    8,
    97,
  );
  const satL = saturationBand(sat);
  const unserved = clamp(Math.round((100 - sat) * 0.55 + 4), 4, 60);

  const comps: Competitor[] = P.c.map((row, i) => {
    const [cName, ty, size, w, thr, s, gap] = row;
    return {
      id: `a${String(i)}`,
      name: cName,
      short: shortName(cName),
      ty,
      size,
      w,
      thr,
      gap,
      sc: { precio: s[0], facil: s[1], personal: s[2], confianza: s[3], rapidez: s[4] },
      avg: 0,
      price: { l: '', n: 0 },
      str: [],
      weak: [],
      tyL: '',
      share: 0,
      direct: false,
      kind: '',
      thrL: '',
    };
  });
  for (const c of comps) {
    if (scopeId === 'local' && c.size === 'Muy grande') c.thr = Math.max(1, c.thr - 1);
    c.avg = round1(avg(DIMS.map((d) => c.sc[d])));
    c.price =
      c.sc.precio >= 8
        ? { l: 'Gratis o muy barato', n: 1 }
        : c.sc.precio >= 6
          ? { l: 'Precio moderado', n: 2 }
          : { l: 'Precio alto', n: 3 };
    const order = DIMS.slice().sort((a, b) => c.sc[b] - c.sc[a]);
    c.str = order.slice(0, 2);
    c.weak = order.slice(-2).reverse();
    c.tyL = TYPE_LABEL_SHORT[c.ty];
  }
  const totalWeight = comps.reduce((sum, c) => sum + c.w, 0);
  const pool = 100 - unserved;
  for (const c of comps) c.share = Math.round((c.w / totalWeight) * pool);
  const rest = pool - comps.reduce((sum, c) => sum + c.share, 0);
  const biggest = comps.slice().sort((a, b) => b.share - a.share)[0];
  if (biggest) biggest.share += rest;
  const sameKind = (c: Competitor): boolean =>
    c.ty === typeId ||
    (typeId === 'suscripcion' && (c.ty === 'digital' || c.ty === 'fisico')) ||
    (typeId === 'digital' && c.ty === 'suscripcion');
  for (const c of comps) c.direct = sameKind(c) && c.ty !== 'diy' && c.ty !== 'free';
  const real = comps.filter((c) => c.ty !== 'diy' && c.ty !== 'free');
  while (comps.filter((c) => c.direct).length < 2) {
    const next = real.filter((c) => !c.direct).sort((a, b) => b.thr - a.thr || b.share - a.share)[0];
    if (!next) break;
    next.direct = true;
  }
  while (comps.filter((c) => c.direct).length > 3) {
    const next = comps.filter((c) => c.direct).sort((a, b) => a.thr - b.thr || a.share - b.share)[0];
    if (!next) break;
    next.direct = false;
  }
  for (const c of comps) {
    c.kind = c.direct ? 'Competidor directo' : 'Competidor indirecto';
    c.thrL = ['', 'Amenaza baja', 'Amenaza media', 'Amenaza alta'][c.thr] ?? '';
  }

  const mkt = {} as Scores;
  for (const d of DIMS) mkt[d] = round1(avg(comps.map((c) => c.sc[d])));
  const gaps = DIMS.filter((d) => Math.max(...comps.map((c) => c.sc[d])) <= 8 && mkt[d] <= 6).map((d) => ({
    d,
    mkt: mkt[d],
  }));
  const trend =
    growth >= 9
      ? { l: 'En crecimiento', cls: 'ok' }
      : growth >= 5
        ? { l: 'Crecimiento moderado', cls: 'warn' }
        : { l: 'Mercado maduro', cls: 'risk' };

  const mine: Scores = { precio: 5, facil: 6, personal: 5, confianza: 3, rapidez: 5 };
  if (on['precio']) mine.precio += 2;
  if (on['premium']) {
    mine.precio -= 2;
    mine.confianza += 1;
  }
  if (typeId === 'digital' || typeId === 'suscripcion') {
    mine.facil += 1;
    mine.rapidez += 1;
    mine.precio += 1;
  }
  if (typeId === 'fisico') {
    mine.precio -= 1;
    mine.rapidez -= 1;
  }
  if (typeId === 'servicio') {
    mine.facil -= 1;
    mine.personal += 1;
  }
  if (typeId === 'marketplace') {
    mine.facil += 1;
    mine.personal -= 1;
  }
  if (on['personal']) mine.personal += 3;
  if (on['ia']) {
    mine.personal += 1;
    mine.rapidez += 1;
    mine.facil += 1;
  }
  if (on['nicho']) mine.personal += 1;
  if (on['verif']) mine.confianza += 3;
  if (on['exp']) mine.confianza += 2;
  if (on['comunidad']) mine.confianza += 1;
  if (on['eco']) mine.confianza += 1;
  if (on['rapidez']) mine.rapidez += 3;
  if (on['local']) mine.rapidez += 1;
  const me = { name, short: name.length > 20 ? `${name.slice(0, 19)}…` : name, sc: {} as Scores };
  for (const d of DIMS) me.sc[d] = clamp(Math.round(mine[d]), 1, 10);

  const fix = Math.round(fixBase * type.fix * scope.fix);
  const mg = clamp(marginBase * type.mg, 0.15, 0.92);
  const yearly = arpuBase * type.arpu;
  const life = Math.max(2, Math.round(lifeBase * type.life));
  const min = Math.round((minBase * type.min * scope.min) / 50) * 50;
  const ratio = budget > 0 ? budget / min : 0.35;
  const cac = Math.round(
    cacBase *
      (sat > 70 ? 1.2 : sat < 45 ? 0.85 : 1) *
      (on['nicho'] ? 0.85 : 1) *
      (on['comunidad'] ? 0.9 : 1) *
      (on['local'] && scopeId === 'local' ? 0.9 : 1),
  );
  const unit = (yearly / 12) * mg;
  const ltv = Math.round(unit * life);
  const ltvcac = round1(ltv / Math.max(cac, 1));
  const be = Math.min(9999, Math.max(1, Math.ceil(fix / Math.max(unit, 0.5))));
  const reach = Math.floor((budget * 0.55) / Math.max(cac, 1));
  const econ: Economics = {
    fix,
    mg,
    v: Math.round(yearly),
    life,
    min,
    ratio,
    cac,
    unit: round1(unit),
    ltv,
    ltvcac,
    be,
    reach,
    reachRatio: reach / be,
    runway: fix ? budget / fix : 99,
    budget,
  };

  const allProps: Proposal[] = P.p.map((row, i) => ({
    id: `p${String(i)}`,
    type: row[0],
    tl: PROP_TYPE_LABEL[row[0]],
    title: row[1],
    why: row[2],
    how: row[3],
    unique: row[4],
    have: new RegExp(row[5]).test(folded),
    fx: row[6],
    lift: PROP_LIFT[row[0]],
    cost: Math.round((budget * PROP_COST[row[0]]) / 10) * 10,
    weeks: PROP_WEEKS[row[0]],
  }));
  const missingProps = allProps.filter((p) => !p.have);
  const haveProps = allProps.filter((p) => p.have);
  const props = missingProps.slice(0, 4).concat(haveProps).slice(0, 4);
  const haveN = haveProps.length;
  const signalPoints = SIGNAL_RES.reduce((sum, s) => sum + (on[s.id] ? s.w : 0), 0) + haveN * 4;
  const edge = avg(DIMS.map((d) => me.sc[d] - mkt[d]));
  const dif = clamp(Math.round(26 + Math.min(52, signalPoints) + edge * 3.5), 8, 96);
  const dem = clamp(
    Math.round(
      demBase * 0.85 +
        (has.prob ? 3 : -5) +
        (has.aud ? 2 : -4) +
        (growth >= 9 ? 2 : growth <= 4 ? -3 : 0) +
        (on['nicho'] ? 2 : 0),
    ),
    10,
    97,
  );
  const room = clamp(Math.round(100 - sat + 0.35 * (dif - 40) + (scopeId === 'local' ? 4 : 0)), 5, 97);
  const eco = clamp(
    Math.round(
      95 * (1 - Math.exp(-ratio)) +
        (has.money ? 4 : -6) +
        (mg - 0.5) * 16 +
        clamp((econ.reachRatio - 1) * 4, -6, 6),
    ),
    5,
    96,
  );
  const ops = clamp(
    Math.round(100 - (complexity - 1) * 11 - legal * 9 - type.ops - scope.ops + (on['ia'] ? 4 : 0)),
    8,
    96,
  );
  const acq = clamp(
    Math.round(
      18 +
        14 * Math.min(ltvcac, 4.5) +
        (has.chan ? 4 : 0) +
        (on['comunidad'] ? 3 : 0) +
        (on['nicho'] ? 3 : 0),
    ),
    8,
    94,
  );
  const F: Record<Factor, number> = { dem, room, dif, eco, ops, acq };
  const fixed = {
    capital: clamp(Math.round(100 * (1 - Math.min(ratio, 1.2) / 1.2)), 0, 100),
    normativo: legal * 30,
    claridad: 100 - clarity,
  };
  const viab = viability(F);
  const risk = riskScore(F, fixed);
  const riskParts = [
    { k: 'mercado' as const, l: RISK_LABELS.mercado, v: clamp(Math.round(100 - room), 0, 100) },
    { k: 'capital' as const, l: RISK_LABELS.capital, v: fixed.capital },
    { k: 'normativo' as const, l: RISK_LABELS.normativo, v: fixed.normativo },
    { k: 'captacion' as const, l: RISK_LABELS.captacion, v: 100 - acq },
    { k: 'operativa' as const, l: RISK_LABELS.operativa, v: 100 - ops },
    { k: 'claridad' as const, l: RISK_LABELS.claridad, v: fixed.claridad },
  ];

  const base = {
    name,
    text,
    budget,
    words,
    auto,
    sector: { id: sector.id, label: sector.label, color: sector.color },
    type: { id: typeId, ...type },
    scope: { id: scopeId, ...scope },
    signals,
    clarity,
    confidence,
    missing,
    has,
    market: { sat, satL, unserved, pool, trend, gr: growth, gaps, mkt },
    comps,
    me,
    props,
    allProps,
    haveN,
    F,
    FL: COMPITE.FACTOR_META,
    W: FACTOR_WEIGHTS,
    fixed,
    viab,
    risk,
    prob: successChance(viab, risk),
    band: viabilityBand(viab),
    rband: riskBand(risk),
    riskParts,
    econ,
    P,
  };
  const strengths = buildStrengths(base);
  const diffs = buildDiffs(base);
  const canvas = buildCanvas(base);
  const recs = buildRecommendations(base);
  const road = buildRoadmap(base);
  const summary = buildSummary(base);
  for (const prop of props) prop.gain = withAdopt(base, { [prop.id]: true }).viab - viab;
  return { ...base, strengths, diffs, canvas, recs, road, summary };
}

/** Lo que necesitan las piezas del informe: el análisis sin las piezas que se calculan después. */
export type AnalysisBase = Omit<Analysis, 'strengths' | 'diffs' | 'canvas' | 'recs' | 'road' | 'summary'>;

/** Lienzo de estrategia: las 5 dimensiones y los 2 factores propios del sector. */
function buildCanvas(r: AnalysisBase): CanvasRow[] {
  const rows: CanvasRow[] = DIMS.map((d) => ({
    id: d,
    l: DIMENSIONS[d].l,
    s: DIMENSIONS[d].s,
    m: r.market.mkt[d],
    me: r.me.sc[d],
    x: false,
  }));
  r.P.x.forEach((label, i) => {
    const key = `x${String(i + 1)}`;
    const covered = r.props.some((p) => p.have && p.fx[key]) || r.allProps.some((p) => p.have && p.fx[key]);
    rows.push({
      id: key,
      l: label,
      s: label
        .split(' ')
        .filter((w) => !/^(de|la|el|en|con|y|a|del|los|las|que|un|una|por|al|para|se|desde)$/i.test(w))
        .slice(0, 2)
        .join(' '),
      m: i ? 1.5 : 2,
      me: covered ? 6 : 1.5,
      x: true,
    });
  });
  return rows;
}

const BEST_LABEL: Readonly<Record<Factor, string>> = {
  dem: 'la demanda',
  room: 'el espacio libre',
  dif: 'tu diferenciación',
  eco: 'la economía del proyecto',
  ops: 'la operativa',
  acq: 'la captación',
};
const WORST_LABEL: Readonly<Record<Factor, string>> = {
  dem: 'la demanda',
  room: 'el espacio frente a la competencia',
  dif: 'la diferenciación',
  eco: 'la economía',
  ops: 'la operativa',
  acq: 'la captación de clientes',
};

/** El resumen en un párrafo. */
function buildSummary(r: AnalysisBase): string {
  const order = (Object.keys(r.F) as Factor[]).sort((a, b) => r.F[b] - r.F[a]);
  const best = order[0] ?? 'dem';
  const worst = order[order.length - 1] ?? 'dem';
  const topRisk = r.riskParts.slice().sort((a, b) => b.v - a.v)[0];
  return (
    `«${r.name}» saca ${String(r.viab)}/100: ${r.band.l.toLowerCase()}. ` +
    `Competencia ${r.market.satL.l.toLowerCase()} (${String(r.market.sat)} % de saturación): ` +
    `${r.F.room >= 55 ? 'queda espacio si tu propuesta es clara' : 'queda poco espacio sin diferenciarte'}. ` +
    `Tu mejor baza: ${BEST_LABEL[best]} (${String(r.F[best])}/100). ` +
    `Lo que más puedes mejorar: ${WORST_LABEL[worst]} (${String(r.F[worst])}/100). ` +
    `Mayor riesgo: «${(topRisk?.l ?? '').toLowerCase()}». ` +
    (r.econ.budget
      ? `Con tu presupuesto captas ≈ ${String(r.econ.reach)} clientes de pago antes de gastar el 55 % en marketing. ` +
        `Para cubrir costes fijos necesitas ≈ ${String(r.econ.be)}.`
      : 'Indica un presupuesto y calculo cuántos clientes podrías captar.')
  );
}
