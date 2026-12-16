/**
 * Detalles que se leen de la idea, igual que `LV.intake` de la clásica:
 * público, necesidad, precio, presupuesto y alcance (local, nacional o internacional).
 * `text` es la idea tal cual; `folded` es la misma en minúsculas y sin tildes.
 */
import { CITIES, REGIONS } from '../../data/classic.generated';
import { capitalize, clean, fold, shorten } from './text';

/* ---------------- Público ---------------- */

export function audienceOf(idea: string): string {
  const text = clean(idea);
  const patterns = [
    /dirigid[oa] a ([^,.;]{4,60})/i,
    /(?:mi |nuestro |el )?cliente(?:s)? (?:ideal(?:es)? )?(?:es|son|ser[aá]n?|ser[ií]an) ([^,.;]{4,60})/i,
    /\bpara ((?:los |las |el |la |un |una |unos |unas )?[^,.;]{4,50}?)(?=,|\.|;| que | con | en | y | a partir| por | desde| de [0-9]|$)/i,
  ];
  for (const re of patterns) {
    const m = re.exec(text);
    if (!m) continue;
    let who = (m[1] ?? '').trim().replace(/^(?:los|las|el|la|un|una|unos|unas)\s+/i, '');
    const first = fold(who.split(' ')[0]);
    if (
      /(ar|er|ir)$/.test(first) ||
      /^(mi|tu|su|que|ti|mis|tus|sus|cada|todo|todos|poder|ello|esto|eso)$/.test(first) ||
      who.length < 4
    ) {
      continue;
    }
    if (
      /^(gente|personas|usuarios|clientes|duenos|dueños|quienes|todos|alumnos|profesionales)$/.test(fold(who))
    ) {
      const longer = new RegExp(`\\bpara ((?:los |las )?${who} que [^,.;]{4,50})`, 'i').exec(text);
      if (longer) who = (longer[1] ?? '').trim().replace(/^(?:los|las)\s+/i, '');
    }
    return shorten(who, 46);
  }
  return '';
}

/* ---------------- Necesidad ---------------- */

export function needOf(idea: string): string {
  const text = clean(idea);
  const m =
    /(?:problema|necesidad)(?: de| que tienen| es)?(?: que)?\s+([^.;]{8,80})/i.exec(text) ??
    /(?:que (?:necesitan|quieren|buscan)|que no (?:saben|pueden|encuentran|tienen))\s+([^.;,]{8,70})/i.exec(
      text,
    ) ??
    /\bpara (?:que (?:puedan |puedas )?)?((?:organizar|ahorrar|evitar|resolver|encontrar|aprender|ganar|reducir|controlar|gestionar|invertir|conseguir|cuidar|comprar)\b[^.;,]{4,60})/i.exec(
      text,
    );
  if (!m) return '';
  return shorten((m[1] ?? '').trim().replace(/[.,;:]+$/, ''), 70);
}

/* ---------------- Precio y presupuesto ---------------- */

export interface Price {
  readonly v: number;
  /** «mes», «hora», «sesión»… o «» si no se dice. */
  readonly per: string;
}

interface Amount {
  readonly v: number;
  readonly before: string;
  readonly after: string;
}

function amountsIn(folded: string): Amount[] {
  const out: Amount[] = [];
  const re =
    /(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?\s*(k\b|mil\b|millones\b|millon\b)?\s*(€|euros?\b|eur\b)?/g;
  for (let m = re.exec(folded); m; m = re.exec(folded)) {
    const unit = m[3];
    const currency = m[4];
    if (!currency && !(unit === 'k' || unit === 'mil')) continue;
    let v = Number((m[1] ?? '').replace(/\./g, '') + (m[2] ? `.${m[2]}` : ''));
    if (unit === 'k' || unit === 'mil') v *= 1e3;
    else if (unit === 'millones' || unit === 'millon') v *= 1e6;
    if (!Number.isFinite(v) || v < 0 || (v === 0 && !currency)) continue;
    const start = m.index;
    const end = m.index + m[0].length;
    out.push({ v, before: folded.slice(Math.max(0, start - 38), start), after: folded.slice(end, end + 32) });
  }
  return out;
}

const PRICE_AFTER =
  /(^|\s)(al mes|por mes|mensual\w*|al ano|anual\w*|a la hora|la hora|por (sesion|hora|clase|curso|paseo|persona|cliente|usuario|proyecto|pedido|reserva|menu|plato|producto|unidad|dia|noche|alumno|local|puesto|licencia|operacion)|cada (mes|sesion|paseo|clase|hora)|\/ ?(mes|h|hora|ano|sesion|unidad)|el mes|el ano)/;
const PRICE_BEFORE =
  /(cobr\w*|precio\w*|costar\w*|cuest\w*|tarifa\w*|ticket\w*|cuota\w*|suscripci\w*|mensualidad\w*|comision\w*|vender\w*|valdr\w*|vale|desde|salir\w* a|\ba|por)\s*(de|del|medio|unos|aprox\w*|entre|alrededor de)?\s*$/;
const BUDGET_BEFORE =
  /(presupuesto\w*|inversion inicial|invertir\w*|inversion|capital|dispongo|dispone\w*|tengo|ahorro\w*|con|partir de|empezar con|arrancar con|inicial\w*|hasta|invertido|puedo (gastar|invertir|poner))\s*(de|es|:|total de|inicial de|unos|aproximadamente|aprox\w*)?\s*$/;
const BUDGET_AFTER =
  /^\s*(de|como)?\s*(presupuesto|capital|inversion|para (empezar|arrancar|montar|lanzar|invertir|iniciar|el lanzamiento)|iniciales?|de partida)/;
const NO_MONEY =
  /sin presupuesto|presupuesto (cero|0|nulo)|no tengo (presupuesto|dinero|capital)|sin capital|sin inversion|sin dinero|sin gastar|cero euros|con nada de dinero|sin un euro|gastar 0/;

const PERIOD_NAMES: Readonly<Record<string, string>> = {
  ano: 'año',
  sesion: 'sesión',
  operacion: 'operación',
  dia: 'día',
};

function periodOf(after: string): string {
  const m =
    /(?:al|por|\/|cada|la|el|a la)\s*(mes|ano|hora|sesion|clase|curso|paseo|unidad|persona|cliente|usuario|proyecto|pedido|reserva|menu|plato|producto|alumno|local|puesto|licencia|operacion|dia|noche)/.exec(
      after,
    );
  if (m) {
    const word = m[1] ?? '';
    return PERIOD_NAMES[word] ?? word;
  }
  return /mensual/.test(after) ? 'mes' : /anual/.test(after) ? 'año' : '';
}

export function moneyOf(idea: string): { readonly price: Price | null; readonly budget: number | null } {
  const folded = fold(idea);
  let price: Price | null = null;
  let budget: number | null = null;
  for (const a of amountsIn(folded)) {
    const priceCue = PRICE_AFTER.test(a.after) || PRICE_BEFORE.test(a.before);
    const budgetCue = BUDGET_BEFORE.test(a.before) || BUDGET_AFTER.test(a.after);
    const strongBudget =
      budgetCue &&
      BUDGET_BEFORE.test(a.before) &&
      /presupuesto|inversion|capital|dispongo/.test(a.before.slice(-24));
    const kind = priceCue && !strongBudget ? 'price' : budgetCue ? 'budget' : a.v >= 500 ? 'budget' : 'price';
    if (kind === 'price' && !price) price = { v: a.v, per: periodOf(a.after) };
    if (kind === 'budget' && budget === null) budget = Math.round(a.v);
  }
  if (budget === null && NO_MONEY.test(folded)) budget = 0;
  return { price, budget };
}

/* ---------------- Alcance ---------------- */

export type ScopeId = 'local' | 'nacional' | 'global';

export interface Scope {
  readonly id: ScopeId;
  readonly where: string;
}

const PLACE = new RegExp(
  `(?:^|[^a-z])(${[...CITIES, ...REGIONS].map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![a-z])`,
);

const PLACE_NAMES: Readonly<Record<string, string>> = {
  'a coruna': 'A Coruña',
  'la coruna': 'La Coruña',
  'pais vasco': 'País Vasco',
  cataluna: 'Cataluña',
  andalucia: 'Andalucía',
  malaga: 'Málaga',
  cordoba: 'Córdoba',
  gijon: 'Gijón',
  'alcala de henares': 'Alcalá de Henares',
  leon: 'León',
  caceres: 'Cáceres',
  jaen: 'Jaén',
  cadiz: 'Cádiz',
  almeria: 'Almería',
  logrono: 'Logroño',
  castellon: 'Castellón',
  aragon: 'Aragón',
  'san sebastian': 'San Sebastián',
  mostoles: 'Móstoles',
  leganes: 'Leganés',
  alcorcon: 'Alcorcón',
  hospitalet: "L'Hospitalet",
  'region de murcia': 'Región de Murcia',
  canarias: 'Canarias',
};

/** `folded`: la idea en minúsculas y sin tildes. */
export function scopeOf(folded: string): Scope | null {
  if (
    /internacional|global\b|mundial|todo el mundo|a nivel mundial|europa|latam|latinoamerica|america latina|hispanohablante|paises|exportar/.test(
      folded,
    )
  ) {
    return { id: 'global', where: 'Internacional' };
  }
  if (
    /toda espana|todo el pais|a nivel nacional|\bnacional\b|en toda espana|por toda espana|todo espana/.test(
      folded,
    )
  ) {
    return { id: 'nacional', where: 'Toda España' };
  }
  const place = PLACE.exec(folded)?.[1];
  if (place !== undefined) return { id: 'local', where: PLACE_NAMES[place] ?? capitalize(place) };
  if (/\bbarrio\b|\bpueblo\b|\bciudad\b|\bzona\b|a domicilio|cerca de|de proximidad|\blocal\b/.test(folded)) {
    return { id: 'local', where: 'Tu zona' };
  }
  if (/\ben espana\b|espanoles?\b|mercado espanol|espana\b/.test(folded))
    return { id: 'nacional', where: 'España' };
  return null;
}
