/**
 * Lectura de la idea que hace Compite antes de analizar (`LV.intake.parse(texto, ajustes)` de la clásica):
 * la misma lectura de la Fase 3 más tus ajustes (sector, modelo, estructura de precio, ámbito, presupuesto
 * y nombre), el nivel de detalle, la estructura de precio y la plantilla de oficio, y la «semilla» con la
 * que la clásica prepara Estrategia.
 */
import { EST_LITE } from '../../data/estrategia-lite.generated';
import type { EstModel } from '../../data/estrategia.types';
import { scoreModels, type ModelScore } from '../idea/businessModel';
import { audienceOf, moneyOf, needOf, scopeOf } from '../idea/details';
import { deriveName, type DerivedName } from '../idea/name';
import { detectNiche } from '../idea/niches';
import { getSector, rankSectors, type SectorScore } from '../idea/sectors';
import { clean, fold, toText } from '../idea/text';
import { quickClarity } from './analyze';
import { clamp } from './shared';

/** Presupuesto que se supone si no se dice nada. */
export const DEFAULT_BUDGET = 2000;

/** Tus ajustes de la ficha de Compite (`I()` de la clásica). `auto` o vacío: que lo deduzca. */
export interface BriefOptions {
  readonly sector?: string;
  readonly model?: string;
  readonly st?: string;
  /** Sector que sugiere el modelo de negocio elegido, si el texto no deja claro el sector. */
  readonly secPrior?: string | null;
  readonly scope?: string;
  readonly budget?: number | string | null;
  readonly name?: string;
  /** Presupuesto del perfil de Astro, en euros (si lo tiene). */
  readonly profileBudget?: number | null;
}

/** Estructuras de precio que se reconocen en el texto, por modelo. */
const STRUCT_RULES: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  trade: [
    [
      't_gest',
      'gestion de|gestionar|patrimonio|cartera de clientes|capital de terceros|comision de exito|gestora',
    ],
    ['t_sub', 'senales|suscripci|comunidad|newsletter|canal|grupo|membresia|analisis diario|cuota'],
    ['t_ment', 'mentor|clases|sesion|individual|1 ?a ?1'],
  ],
  serv: [
    ['s_proy', 'por proyecto|presupuesto cerrado|paquete|proyecto'],
    ['s_ret', 'iguala|mensual|cuota|seguimiento|suscripci|plan mensual'],
  ],
  info: [
    ['i_memb', 'membresia|comunidad de pago|suscripci|mensual'],
    ['i_cohort', 'programa|mentoria|cohorte|bootcamp|acompan|alto precio'],
  ],
  shop: [
    ['e_vol', '\\bpacks?\\b|lotes?|mayorista|por volumen'],
    [
      'e_valor',
      'artesan|premium|lujo|personaliz|a medida|exclusiv|sostenible|natural|ecolog|cosmetic|hecho a mano|handmade',
    ],
    ['e_margen', 'marca propia|margen|reventa|dropshipping|importar'],
  ],
  crea: [
    ['c_spons', 'patrocin|colaboraci|marcas|branded'],
    ['c_memb', 'membres|mecenas|patreon|suscripci|de pago'],
  ],
  colab: [
    ['m_sub', 'cuota|suscripci|membresia|proveedores pagan'],
    ['m_fijo', 'tarifa fija|precio fijo por'],
  ],
  saas: [
    ['a_freemium', 'freemium|gratis|version gratuita|plan gratuito'],
    ['a_uso', 'por uso|\\bapi\\b|consumo|por llamada'],
  ],
  local: [
    ['l_cap', 'plazas|aforo|citas|reservas|sesiones|clinica|clases'],
    ['l_abono', 'abono|socios|cuota|gimnasio|membres'],
  ],
  pers: [
    ['p_spons', 'patrocin'],
    ['p_prem', 'premium|version de pago'],
    ['p_dona', 'donaci'],
  ],
};

/** Estructura de precio por defecto de cada modelo. */
const DEFAULT_STRUCT: Readonly<Record<string, string>> = {
  trade: 't_prop',
  serv: 's_hora',
  info: 'i_unico',
  shop: 'e_margen',
  crea: 'c_ads',
  colab: 'm_comision',
  saas: 'a_plan',
  local: 'l_ticket',
  pers: 'p_dona',
  cust: 'x_unit',
};

/** Estructuras que cobran cada mes: el tipo de negocio pasa a «suscripción». */
const SUBSCRIPTION = new Set(['t_sub', 'i_memb', 'c_memb', 's_ret', 'l_abono', 'p_prem', 'm_sub']);

const MODEL_TYPE: Readonly<Record<string, string>> = {
  colab: 'marketplace',
  shop: 'fisico',
  info: 'digital',
  saas: 'digital',
  crea: 'digital',
  pers: 'digital',
  serv: 'servicio',
  local: 'servicio',
  trade: 'servicio',
};

const SCOPE_WHERE: Readonly<Record<string, string>> = {
  local: 'Local',
  nacional: 'Toda España',
  global: 'Internacional',
};

/** Tipo de negocio para el análisis a partir del modelo y la estructura de precio. */
export function businessTypeOf(model: string, struct: string): string {
  return SUBSCRIPTION.has(struct) ? 'suscripcion' : (MODEL_TYPE[model] ?? '');
}

export const modelById = (id: string): EstModel | null => EST_LITE.MODELS.find((m) => m.id === id) ?? null;

export const structName = (id: string): string => EST_LITE.STRUCTS[id]?.n ?? '';

/** La primera estructura cuyo patrón aparece en el texto; si ninguna, la de por defecto del modelo. */
export function pickStruct(model: string, folded: string): string {
  for (const [id, pattern] of STRUCT_RULES[model] ?? [])
    if (new RegExp(`(?:${pattern})`).test(folded)) return id;
  return DEFAULT_STRUCT[model] ?? DEFAULT_STRUCT['serv'] ?? '';
}

/** La plantilla de oficio del modelo y estructura con más palabras en común con el texto (si hay alguna). */
export function pickPreset(model: string, struct: string, folded: string): string | null {
  const presets = EST_LITE.PRESETS;
  const ids = Object.keys(presets).filter((id) => presets[id]?.m === model && presets[id].st === struct);
  if (!ids.length) return null;
  let best = ids[0] ?? null;
  let bestScore = -1;
  for (const id of ids) {
    const preset = presets[id];
    if (!preset) continue;
    const score = fold(`${preset.n} ${preset.t ?? ''}`)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 4)
      .reduce((sum, w) => sum + (folded.includes(w) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      best = id;
    }
  }
  return bestScore > 0 ? best : null;
}

const LEVELS = [
  { l: 'Muy básica', m: 'Con tan poco texto usaremos los valores medios del sector.' },
  { l: 'Básica', m: 'Análisis general: faltan datos para personalizar el precio y los canales.' },
  { l: 'Media', m: 'Buen punto de partida: el análisis ya se adapta a tu idea.' },
  { l: 'Alta', m: 'Análisis detallado y bastante personalizado.' },
  { l: 'Muy alta', m: 'Máxima precisión: público, precio y canales se personalizan.' },
] as const;

/** Cómo empezar la frase que falta (los botones «añadir» de la ficha). */
export const STEMS = {
  aud: 'Mi cliente ideal es ',
  prob: 'El problema que resuelvo es ',
  money: 'Cobraría ',
  chan: 'Llegaría a mis primeros clientes por ',
  bud: 'Puedo invertir ',
  where: 'Lo ofrecería en ',
  len: 'Lo que lo hace diferente es ',
} as const;
export type StemKey = keyof typeof STEMS;

export interface DetailLevel {
  readonly words: number;
  readonly clarity: number;
  readonly score: number;
  readonly level: number;
  readonly label: string;
  readonly msg: string;
  readonly missing: readonly { readonly k: StemKey; readonly l: string; readonly stem: string }[];
  readonly confidence: { readonly l: string; readonly cls: string };
  readonly has: ReturnType<typeof quickClarity>['has'];
}

/** Lo completa que está la idea (de «Muy básica» a «Muy alta») y qué le falta (`detailOf`). */
export function detailOf(
  text: string,
  name: string,
  flags: { readonly noBudget?: boolean; readonly noWhere?: boolean } = {},
): DetailLevel {
  const quick = quickClarity(text, name);
  const has = quick.has;
  const missing: [StemKey, string][] = [];
  if (!has.aud) missing.push(['aud', 'a quién se lo vendes']);
  if (!has.prob) missing.push(['prob', 'qué problema resuelve']);
  if (!has.money) missing.push(['money', 'cuánto cobrarías']);
  if (!has.chan) missing.push(['chan', 'cómo llegarías a tus primeros clientes']);
  if (flags.noBudget) missing.push(['bud', 'cuánto puedes invertir']);
  if (flags.noWhere) missing.push(['where', 'dónde lo ofrecerías']);
  if (quick.words < 25 && missing.length < 2) missing.push(['len', 'qué te diferencia']);
  let score = quick.clarity + (flags.noBudget ? 0 : 6) + (flags.noWhere ? 0 : 4);
  if (quick.words >= 60) score += 6;
  score = clamp(Math.round(score), 0, 100);
  let level = quick.words ? (score < 22 ? 0 : score < 42 ? 1 : score < 62 ? 2 : score < 80 ? 3 : 4) : 0;
  if (level > 3 && (missing.length || quick.words < 40)) {
    level = 3;
    score = Math.min(score, 79);
  }
  const info = LEVELS[level] ?? LEVELS[0];
  return {
    words: quick.words,
    clarity: quick.clarity,
    score,
    level,
    label: info.l,
    msg: info.m,
    missing: missing.slice(0, 3).map(([k, l]) => ({ k, l, stem: STEMS[k] })),
    confidence: quick.confidence,
    has,
  };
}

export type BriefSource = 'texto' | 'perfil' | 'supuesto' | 'tuyo';

export interface BriefReading {
  readonly text: string;
  readonly words: number;
  readonly empty: boolean;
  readonly niche: { readonly id: string; readonly label: string; readonly hits: readonly string[] } | null;
  readonly sector: {
    readonly id: string;
    readonly label: string;
    readonly auto: boolean;
    readonly conf: 'alta' | 'media' | 'baja' | 'tuyo';
    readonly rank: readonly SectorScore[];
  };
  readonly model: {
    readonly id: string;
    readonly label: string;
    readonly st: string;
    readonly stName: string;
    readonly preset: string | null;
    readonly pct: number;
    readonly auto: boolean;
    readonly weak: boolean;
    readonly hits: readonly string[];
    readonly alts: readonly { readonly id: string; readonly label: string; readonly pct: number }[];
  };
  readonly scope: {
    readonly id: string;
    readonly where: string;
    readonly src: 'texto' | 'supuesto' | 'tuyo';
  };
  readonly budget: { readonly v: number; readonly src: BriefSource };
  readonly price: { readonly v: number; readonly per: string } | null;
  readonly name: DerivedName;
  readonly audience: string;
  readonly need: string;
  readonly detail: DetailLevel;
  /** Lo que se le pasa al análisis. */
  readonly inp: {
    readonly name: string;
    readonly text: string;
    readonly sector: string;
    readonly budget: number;
    readonly scope: string;
    readonly type: string;
  };
  /** Con qué arranca Estrategia. */
  readonly seed: {
    readonly model: string;
    readonly st: string;
    readonly preset: string | null;
    readonly price: number | null;
    readonly invest: number;
    readonly capital: number | null;
    readonly need: string;
  };
}

const isAuto = (value: string | undefined): boolean => !value || value === 'auto';

/** La lectura completa de la idea con tus ajustes, exactamente como la clásica. */
export function parseBrief(rawText: unknown, options: BriefOptions = {}): BriefReading {
  const text = toText(rawText).trim();
  const folded = fold(text);
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;

  let rank = rankSectors(text);
  const guess: ModelScore = scoreModels(folded, rank[0]?.id ?? 'general');
  if ((guess.id === 'saas' && !guess.weak) || options.model === 'saas') {
    rank = rank
      .map((s) => (s.id === 'tecnologia' ? { id: s.id, label: s.label, score: s.score + 2 } : s))
      .sort((a, b) => b.score - a.score);
  }
  const [top, second] = rank;
  const autoSector = isAuto(options.sector);
  let sectorId = 'general';
  let conf: BriefReading['sector']['conf'] = 'baja';
  if (autoSector) {
    if (top && top.score >= 1.5) {
      sectorId = top.id;
      conf = top.score >= 4 && top.score >= 1.6 * (second?.score ?? 0) ? 'alta' : 'media';
    } else if (options.secPrior) {
      sectorId = options.secPrior;
      conf = 'media';
    }
  } else {
    sectorId = options.sector ?? 'general';
    conf = 'tuyo';
  }
  const found = detectNiche(text);
  const niche = found ? { id: found.niche.id, label: found.niche.label, hits: found.hits } : null;
  if (autoSector && found?.niche.sector && found.niche.sector !== sectorId) {
    sectorId = found.niche.sector;
    conf = 'alta';
  }
  const sector = getSector(sectorId);

  const scored = scoreModels(folded, sector.id);
  const autoModel = isAuto(options.model);
  const modelId = autoModel ? scored.id : (options.model ?? scored.id);
  const info = modelById(modelId);
  const st =
    (options.st && options.st !== 'auto' && info?.st.includes(options.st) ? options.st : '') ||
    pickStruct(modelId, folded);
  const preset = pickPreset(modelId, st, folded);

  const textScope = scopeOf(folded);
  const autoScope = isAuto(options.scope);
  const scope: BriefReading['scope'] = autoScope
    ? textScope
      ? { ...textScope, src: 'texto' }
      : { id: 'auto', where: '', src: 'supuesto' }
    : { id: options.scope ?? 'auto', where: SCOPE_WHERE[options.scope ?? ''] ?? '', src: 'tuyo' };

  const money = moneyOf(text);
  const ownBudget =
    options.budget !== '' &&
    options.budget !== null &&
    options.budget !== undefined &&
    Number.isFinite(Number(options.budget));
  const profileBudget = options.profileBudget ?? null;
  const budget: BriefReading['budget'] = ownBudget
    ? { v: Math.max(0, Math.round(Number(options.budget))), src: 'tuyo' }
    : money.budget !== null
      ? { v: money.budget, src: 'texto' }
      : profileBudget !== null
        ? { v: profileBudget, src: 'perfil' }
        : { v: DEFAULT_BUDGET, src: 'supuesto' };
  const price = money.price ? { v: money.price.v, per: money.price.per } : null;

  const ownName = clean(options.name);
  const name: DerivedName = ownName ? { v: ownName, auto: false } : deriveName(text);
  const need = needOf(text);
  const detail = detailOf(text, name.v, {
    noBudget: money.budget === null && !ownBudget && profileBudget === null,
    noWhere: !textScope && autoScope,
  });

  return {
    text,
    words,
    empty: text.length < 6,
    niche,
    sector: { id: sector.id, label: sector.label, auto: autoSector, conf, rank: rank.slice(0, 3) },
    model: {
      id: modelId,
      label: info ? info.n : modelId,
      st,
      stName: structName(st),
      preset,
      pct: autoModel ? scored.pct : 100,
      auto: autoModel,
      weak: autoModel && scored.weak,
      hits: scored.hits,
      alts: scored.alts.map((a) => ({ id: a.id, label: modelById(a.id)?.n ?? a.id, pct: a.pct })),
    },
    scope,
    budget,
    price,
    name,
    audience: audienceOf(text),
    need,
    detail,
    inp: {
      name: name.v || 'Tu idea',
      text,
      sector: sector.id,
      budget: budget.v,
      scope: scope.id,
      type: businessTypeOf(modelId, st),
    },
    seed: {
      model: modelId,
      st,
      preset,
      price: price ? price.v : null,
      invest: budget.v,
      capital: st === 't_prop' ? budget.v : null,
      need: need || sector.problem || '',
    },
  };
}

/** Lo que la clásica guarda de la lectura en `compite.ran.det` (sin los detalles internos). */
export function savedReading(reading: BriefReading) {
  const { detail } = reading;
  return JSON.parse(
    JSON.stringify({
      niche: reading.niche ?? null,
      sector: reading.sector,
      model: reading.model,
      scope: reading.scope,
      budget: reading.budget,
      price: reading.price,
      audience: reading.audience,
      need: reading.need,
      name: reading.name,
      detail: {
        level: detail.level,
        label: detail.label,
        score: detail.score,
        msg: detail.msg,
        words: detail.words,
        missing: detail.missing,
      },
      seed: reading.seed,
    }),
  ) as Record<string, unknown>;
}
