/**
 * Estrategia: el diagnóstico (DAFO), qué hacer con cada punto (CAME), la comparativa con tus rivales,
 * el mapa y tu plan de 3 acciones. Todo sale de lo que has apuntado en los otros apartados; lo que
 * decides aquí se guarda en `compite.estrategia`. Funciones puras.
 */
import { isRecord, type PanelObject } from '../../classic/panel';
import { listAt, recordAt, textAt } from '../../classic/state';
import { boardGap, boardOf, type Board, type Point } from './board';
import type { SectionStatus } from './competitors';
import { priceDecision } from './decisions';
import { ME, advantages, lightsOf } from './express';
import { SIZES, edgeOf, myRivals, type MyRival } from './myRivals';
import { breakEven, featureInsights, initialsMap, marginOf, money, monthResult, precioData } from './precio';
import { segmentViews, type Step } from './publico';
import { COMPLAINT_THEMES, hasComplaint, themeCounts, themesOf, type ThemeId } from './themes';

export const MAX_PLAYS = 3;
export const MAX_OWN = 6;
const TEXT_MAX = 160;
const REPLY_MAX = 240;

export const QUADRANTS = [
  { id: 'f', name: 'Fortalezas', verb: 'Mantener', from: 'Tuyo', good: true },
  { id: 'd', name: 'Debilidades', verb: 'Corregir', from: 'Tuyo', good: false },
  { id: 'o', name: 'Oportunidades', verb: 'Explotar', from: 'De fuera', good: true },
  { id: 'a', name: 'Amenazas', verb: 'Afrontar', from: 'De fuera', good: false },
] as const;

export type Quadrant = (typeof QUADRANTS)[number]['id'];
export const quadrantOf = (id: Quadrant) => QUADRANTS.find((q) => q.id === id) ?? QUADRANTS[0];

const isQuadrant = (value: string): value is Quadrant => QUADRANTS.some((q) => q.id === value);

export interface Item {
  /** Cambia si cambia el hecho (así, si lo quitaste y aparece algo nuevo, vuelve a salir). */
  readonly id: string;
  /** La regla de la que sale: sirve para saber si ya está en tu plan. */
  readonly key: string;
  readonly q: Quadrant;
  /** En pocas palabras, para la cuadrícula. */
  readonly short: string;
  readonly text: string;
  /** Qué hacer con ello. */
  readonly move: string;
  /** De dónde sale. */
  readonly origin: string;
  readonly own: boolean;
}

export interface Play {
  readonly id: string;
  readonly text: string;
  readonly key: string;
  readonly q: Quadrant | '';
  readonly done: boolean;
}

export interface OwnItem {
  readonly id: string;
  readonly q: Quadrant;
  readonly text: string;
}

export interface StrategyData {
  readonly own: readonly OwnItem[];
  readonly hidden: readonly string[];
  readonly plays: readonly Play[];
  readonly replies: Readonly<Record<string, string>>;
}

const compiteOf = (panel: PanelObject) => recordAt(panel, 'compite');
const rawOf = (panel: PanelObject) => recordAt(compiteOf(panel), 'estrategia');
const withStrategy = (panel: PanelObject, change: Record<string, unknown>): PanelObject => ({
  ...panel,
  compite: { ...compiteOf(panel), estrategia: { ...rawOf(panel), ...change } },
});

const clean = (value: unknown, max = TEXT_MAX): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';

export function strategyData(panel: PanelObject | null): StrategyData {
  const raw = panel ? rawOf(panel) : {};
  const own = listAt(raw, 'own').flatMap((o): OwnItem[] => {
    if (!isRecord(o)) return [];
    const q = textAt(o, 'q');
    const id = textAt(o, 'id');
    const text = clean(o['text']);
    return id && text && isQuadrant(q) ? [{ id, q, text }] : [];
  });
  const plays = listAt(raw, 'plays')
    .flatMap((p): Play[] => {
      if (!isRecord(p)) return [];
      const id = textAt(p, 'id');
      const text = clean(p['text']);
      const q = textAt(p, 'q');
      if (!id || !text) return [];
      return [{ id, text, key: textAt(p, 'key'), q: isQuadrant(q) ? q : '', done: p['done'] === true }];
    })
    .slice(0, MAX_PLAYS);
  const replies = Object.entries(recordAt(raw, 'replies')).flatMap(([id, v]): [string, string][] => {
    const text = clean(v, REPLY_MAX);
    return text ? [[id, text]] : [];
  });
  return {
    own,
    hidden: listAt(raw, 'hidden').filter((h): h is string => typeof h === 'string'),
    plays,
    replies: Object.fromEntries(replies),
  };
}

export function withOwn(panel: PanelObject, q: Quadrant, text: string, id: string): PanelObject {
  const value = clean(text);
  const { own } = strategyData(panel);
  const inside = own.filter((o) => o.q === q);
  const repeated = inside.some((o) => o.text.toLowerCase() === value.toLowerCase());
  if (!value || repeated || inside.length >= MAX_OWN) return panel;
  return withStrategy(panel, { own: [...own, { id, q, text: value }] });
}

/** Quitar un punto: el tuyo se borra; el que sale de tus datos se esconde (se puede recuperar). */
export function withoutItem(panel: PanelObject, item: Pick<Item, 'id' | 'own'>): PanelObject {
  const data = strategyData(panel);
  if (item.own) return withStrategy(panel, { own: data.own.filter((o) => `own:${o.id}` !== item.id) });
  if (data.hidden.includes(item.id)) return panel;
  return withStrategy(panel, { hidden: [...data.hidden, item.id].slice(-100) });
}

export const withAllShown = (panel: PanelObject): PanelObject => withStrategy(panel, { hidden: [] });

export function withPlay(
  panel: PanelObject,
  play: { readonly text: string; readonly key?: string; readonly q?: Quadrant },
  id: string,
): PanelObject {
  const text = clean(play.text);
  const { plays } = strategyData(panel);
  const repeated = plays.some(
    (p) => (play.key && p.key === play.key) || p.text.toLowerCase() === text.toLowerCase(),
  );
  if (!text || repeated || plays.length >= MAX_PLAYS) return panel;
  return withStrategy(panel, {
    plays: [...plays, { id, text, key: play.key ?? '', q: play.q ?? '', done: false }],
  });
}

export const withoutPlay = (panel: PanelObject, id: string): PanelObject =>
  withStrategy(panel, { plays: strategyData(panel).plays.filter((p) => p.id !== id) });

export const withPlayToggled = (panel: PanelObject, id: string): PanelObject =>
  withStrategy(panel, {
    plays: strategyData(panel).plays.map((p) => (p.id === id ? { ...p, done: !p.done } : p)),
  });

export function withReply(panel: PanelObject, rivalId: string, text: string): PanelObject {
  const replies = { ...strategyData(panel).replies, [rivalId]: clean(text, REPLY_MAX) };
  return withStrategy(panel, {
    replies: Object.fromEntries(Object.entries(replies).filter(([, v]) => v)),
  });
}

/** «A», «A y B», «A, B y C» o «A, B y 2 más». */
export function listNames(names: readonly string[]): string {
  const [a = '', b = '', c = ''] = names;
  const and = (next: string) => (/^h?i(?![aeo])/i.test(next) ? 'e' : 'y');
  if (names.length <= 1) return a;
  if (names.length === 2) return `${a} ${and(b)} ${b}`;
  if (names.length === 3) return `${a}, ${b} ${and(c)} ${c}`;
  return `${a}, ${b} y ${String(names.length - 2)} más`;
}

/** Lo que cobra un rival: 0 si lo marcas como gratis; `null` si no lo sabes. */
const priceOf = (r: MyRival): number | null => r.price ?? (r.billing === 'free' ? 0 : null);

const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
const num = (n: number): string => String(n).replace('.', ',');

type Raw = Omit<Item, 'own'>;

function strengthsAndWeaknesses(panel: PanelObject, rivals: readonly MyRival[]): Raw[] {
  const out: Raw[] = [];
  const data = precioData(panel);
  const { v: price, u } = priceDecision(panel);
  const unit = u || '€';
  const margin = price === null ? null : marginOf(price, data.cost);
  const features = featureInsights(data.features, rivals);
  const F = (key: string, id: string, short: string, text: string, move: string, origin: string) =>
    out.push({ key, id, q: 'f', short, text, move, origin });
  const D = (key: string, id: string, short: string, text: string, move: string, origin: string) =>
    out.push({ key, id, q: 'd', short, text, move, origin });

  if (features.onlyYou.length) {
    const names = listNames(features.onlyYou);
    F(
      'f-feat',
      `f-feat:${features.onlyYou.join('|')}`,
      `Solo tú: ${names}`,
      `De lo que has mirado, solo tú incluyes ${names}.`,
      `Pon ${names} en lo primero que vea tu cliente.`,
      'Con lo que marcaste en Precio',
    );
  }
  const prices = rivals.map(priceOf).filter((p): p is number => p !== null);
  if (price !== null && margin && margin.profit > 0) {
    if (prices.length && prices.every((p) => price < p)) {
      F(
        'f-price',
        `f-price:${String(price)}`,
        'El más barato, y ganas',
        `Cobras menos que los rivales con precio apuntado y ganas ${money(margin.profit)} por venta.`,
        'Di claramente cuánto cuesta y qué incluye.',
        'Con tus números de Precio',
      );
    } else if (margin.pct >= 50) {
      F(
        'f-margin',
        `f-margin:${String(margin.pct)}`,
        `Margen del ${String(margin.pct)} %`,
        `De cada venta te queda el ${String(margin.pct)} % (${money(margin.profit)}).`,
        'Usa parte del margen en una prueba o una garantía.',
        'Con tus números de Precio',
      );
    }
  }
  const ratings = rivals
    .map((r) => r.rating)
    .filter((r): r is number => r !== undefined)
    .sort((a, b) => a - b);
  if (data.rating !== null && ratings.length) {
    const max = ratings[ratings.length - 1] ?? 0;
    const median = ratings[Math.floor((ratings.length - 1) / 2)] ?? 0;
    if (data.rating > max)
      F(
        'f-rating',
        `f-rating:${String(data.rating)}`,
        'Mejores opiniones',
        `Tu nota (${num(data.rating)}) es más alta que la de los rivales que has apuntado.`,
        'Enseña tus opiniones donde vendas.',
        'Con las notas que apuntaste',
      );
    else if (data.rating < median)
      D(
        'd-rating',
        `d-rating:${String(data.rating)}`,
        'Peores opiniones',
        `Tu nota (${num(data.rating)}) está por debajo de la de muchos rivales.`,
        'Pregunta a 3 clientes qué mejorarían.',
        'Con las notas que apuntaste',
      );
  }
  const lights = lightsOf(panel);
  for (const c of advantages(lights, rivals))
    F(
      `f-light:${c}`,
      `f-light:${c}`,
      `Ganas en ${lower(c)}`,
      `En ${lower(c)} te has puesto bien y a ningún rival marcado.`,
      `Explica con un ejemplo por qué eres mejor en ${lower(c)}.`,
      'Con lo que marcaste en Producto',
    );
  const edge = edgeOf(panel);
  if (edge)
    F(
      'f-edge',
      `f-edge:${edge}`,
      edge,
      edge,
      'Demuéstralo con un ejemplo, una garantía o una opinión.',
      'Lo has escrito tú en Producto',
    );

  if (features.youMissing.length) {
    const names = listNames(features.youMissing);
    D(
      'd-feat',
      `d-feat:${features.youMissing.join('|')}`,
      `Te falta: ${names}`,
      `Los rivales que has mirado incluyen ${names} y tú no.`,
      `Añade ${names} o explica por qué tu cliente no lo necesita.`,
      'Con lo que marcaste en Precio',
    );
  }
  if (margin && margin.profit <= 0) {
    D(
      'd-margin',
      `d-margin:${String(margin.profit)}`,
      'No ganas por venta',
      'Con tu precio y tu coste no ganas nada en cada venta.',
      'Sube el precio o baja el coste antes de vender.',
      'Con tus números de Precio',
    );
  } else if (price !== null) {
    const month = monthResult(price, data.cost, data.fixed, data.sales);
    const need = breakEven(price, data.cost, data.fixed);
    if (month !== null && month < 0 && need !== null)
      D(
        'd-month',
        `d-month:${String(month)}`,
        'Aún pierdes al mes',
        `Con las ventas que esperas, pierdes ${money(-month)} al mes (precio: ${money(price, unit)}).`,
        `Busca cómo llegar a ${String(need)} ventas al mes o baja gastos.`,
        'Con tus números de Precio',
      );
  }
  for (const c of lights.criteria.filter((x) => lights.marks[x]?.[ME] === 'r'))
    D(
      `d-light:${c}`,
      `d-light:${c}`,
      `Flaqueas en ${lower(c)}`,
      `En ${lower(c)} te has puesto mal.`,
      `Mejora ${lower(c)} antes de anunciarlo.`,
      'Con lo que marcaste en Producto',
    );
  return out;
}

function opportunitiesAndThreats(panel: PanelObject, rivals: readonly MyRival[]): Raw[] {
  const out: Raw[] = [];
  const { v: price, u } = priceDecision(panel);
  const unit = u || '€';
  const O = (key: string, id: string, short: string, text: string, move: string, origin: string) =>
    out.push({ key, id, q: 'o', short, text, move, origin });
  const A = (key: string, id: string, short: string, text: string, move: string, origin: string) =>
    out.push({ key, id, q: 'a', short, text, move, origin });

  const complaining = rivals.filter(hasComplaint).length;
  // Primero lo que se repite; si nada se repite, vale lo que diga cada uno (con su cuenta a la vista).
  const themes = themeCounts(rivals);
  const repeated = themes.filter((x) => x.count >= 2);
  for (const t of (repeated.length ? repeated : themes).slice(0, 3)) {
    const idea = COMPLAINT_THEMES.find((x) => x.id === t.id)?.ideas[0] ?? '';
    O(
      `o-theme:${t.id}`,
      `o-theme:${t.id}:${String(t.count)}`,
      `Quejas: ${lower(t.label)}`,
      `${String(t.count)} de ${String(complaining)} rivales con quejas apuntadas: «${t.label}».`,
      `${idea}.`,
      'Estimación por tus notas de quejas',
    );
  }
  const segments = segmentViews(panel);
  for (const s of segments) {
    const { id, name } = s.segment;
    if (s.level === 'gap')
      O(
        `o-seg:${id}`,
        `o-seg:${id}`,
        `Nadie va a por ${name}`,
        `Ningún rival que hayas mirado va a por «${name}».`,
        `Habla con 5 personas de «${name}» y mira si pagarían.`,
        'Con lo que marcaste en Público',
      );
    else if (s.mine && s.level === 'few')
      O(
        `o-few:${id}`,
        `o-few:${id}`,
        'Tu público, poco atendido',
        `Pocos rivales van a por «${name}», tu público.`,
        `Dirige tu mensaje solo a «${name}».`,
        'Con lo que marcaste en Público',
      );
    else if (s.mine && s.level === 'busy')
      A(
        'a-busy',
        `a-busy:${id}`,
        'Tu público, muy disputado',
        `Muchos rivales van a por «${name}», tu público.`,
        `Elige un grupo más concreto dentro de «${name}».`,
        'Con lo que marcaste en Público',
      );
  }
  const gap = boardGap(
    mapBoard(panel),
    ME,
    rivals.map((r) => r.id),
  );
  if (gap)
    O(
      'o-map',
      `o-map:${gap}`,
      'Hueco en tu mapa',
      `En tu mapa no hay ningún rival en: ${gap}.`,
      'Compruébalo con clientes antes de anunciarlo.',
      'Con el mapa que has colocado',
    );

  const group = (
    key: string,
    list: readonly MyRival[],
    short: (names: string) => string,
    text: (names: string, many: boolean) => string,
    move: string,
    origin: string,
  ) => {
    if (!list.length) return;
    const names = listNames(list.map((r) => r.name));
    A(
      key,
      `${key}:${list.map((r) => r.id).join('|')}`,
      short(names),
      text(names, list.length > 1),
      move,
      origin,
    );
  };
  const free = rivals.filter((r) => priceOf(r) === 0);
  group(
    'a-free',
    free,
    (n) => `Gratis: ${n}`,
    (n, many) => `${n} ${many ? 'tienen' : 'tiene'} una opción gratis.`,
    'Explica qué das tú que lo gratis no da.',
    'Con lo que apuntaste en Competidores',
  );
  if (price !== null) {
    group(
      'a-cheap',
      rivals.filter((r) => {
        const p = priceOf(r);
        return p !== null && p > 0 && p < price * 0.75;
      }),
      (n) => `Más baratos: ${n}`,
      (n, many) => `${n} ${many ? 'cobran' : 'cobra'} bastante menos que tus ${money(price, unit)}.`,
      'Enseña por qué lo tuyo merece la diferencia.',
      'Con los precios que apuntaste',
    );
  }
  group(
    'a-big',
    rivals.filter((r) => r.size === 'large'),
    (n) => `Grandes: ${n}`,
    (n, many) => `${n} ${many ? 'son empresas grandes' : 'es una empresa grande'}.`,
    'No compitas en todo: sirve mejor a un grupo concreto.',
    'Con lo que apuntaste en Competidores',
  );
  group(
    'a-rating',
    rivals.filter((r) => (r.rating ?? 0) >= 4.5),
    (n) => `Muy valorados: ${n}`,
    (n, many) => `${n} ${many ? 'tienen' : 'tiene'} muy buenas opiniones (4,5 o más).`,
    'Lee qué les alaban y busca otra razón para elegirte.',
    'Con las notas que apuntaste',
  );
  group(
    'a-promo',
    rivals.filter((r) => r.promo?.trim()),
    (n) => `Con promoción: ${n}`,
    (n, many) => `${n} ${many ? 'ofrecen promociones' : 'ofrece una promoción'}.`,
    'Prepara tu respuesta: una prueba, una garantía o algo difícil de copiar.',
    'Con las promociones que apuntaste',
  );
  return out;
}

const OWN_MOVE: Readonly<Record<Quadrant, string>> = {
  f: 'Haz que tu cliente lo note',
  d: 'Ponle remedio',
  o: 'Aprovéchalo',
  a: 'Prepárate',
};

/** Los puntos del diagnóstico: lo que sale de tus datos (sin lo que quitaste) y lo que añades tú. */
export function dafo(panel: PanelObject | null): readonly Item[] {
  if (!panel) return [];
  const rivals = myRivals(panel);
  const { own, hidden } = strategyData(panel);
  const derived = [...strengthsAndWeaknesses(panel, rivals), ...opportunitiesAndThreats(panel, rivals)]
    .filter((i) => !hidden.includes(i.id))
    .map((i): Item => ({ ...i, own: false }));
  const mine = own.map((o): Item => ({
    id: `own:${o.id}`,
    key: `own:${o.id}`,
    q: o.q,
    short: o.text,
    text: o.text,
    move: `${OWN_MOVE[o.q]}: ${o.text}`,
    origin: 'Lo has escrito tú',
    own: true,
  }));
  return [...derived, ...mine];
}

/* ---------- Comparativa ---------- */

export interface Cell {
  readonly text: string;
  readonly best: boolean;
}

export interface Matrix {
  /** La primera columna eres tú. */
  readonly columns: readonly { readonly id: string; readonly name: string; readonly sign: string }[];
  readonly rows: readonly { readonly id: string; readonly label: string; readonly cells: readonly Cell[] }[];
}

interface Value {
  readonly text: string;
  /** Para saber quién queda mejor (más es mejor); `null` si no se compara. */
  readonly score: number | null;
}

export function matrix(panel: PanelObject | null): Matrix {
  const rivals = myRivals(panel);
  const data = precioData(panel);
  const { v: price, u } = priceDecision(panel);
  const columns = [{ id: ME, name: 'Tú' }, ...rivals.map((r) => ({ id: r.id, name: r.name }))];
  const signs = initialsMap(rivals);
  const none: Value = { text: '', score: null };

  const values: readonly (readonly [string, string, readonly Value[]])[] = [
    [
      'price',
      'Precio',
      columns.map((c): Value => {
        const rival = rivals.find((r) => r.id === c.id);
        const p = rival ? priceOf(rival) : price;
        if (p === null) return none;
        return { text: p === 0 ? 'Gratis' : money(p, rival ? '€' : u || '€'), score: -p };
      }),
    ],
    [
      'rating',
      'Nota',
      columns.map((c): Value => {
        const r = c.id === ME ? data.rating : (rivals.find((x) => x.id === c.id)?.rating ?? null);
        return r === null ? none : { text: num(r), score: r };
      }),
    ],
    [
      'features',
      'Incluye',
      columns.map((c): Value => {
        const marks = data.features.map((f) => f.has[c.id]).filter((m) => m !== undefined);
        const yes = marks.filter((m) => m === 'y').length;
        return marks.length
          ? { text: `${String(yes)} de ${String(marks.length)}`, score: yes / marks.length }
          : none;
      }),
    ],
    [
      'complaints',
      'Quejas',
      columns.map((c): Value => {
        const rival = rivals.find((r) => r.id === c.id);
        const themes: readonly ThemeId[] = rival ? themesOf(rival) : [];
        if (!themes.length) return none;
        const first = COMPLAINT_THEMES.find((t) => t.id === themes[0])?.label ?? '';
        const more = themes.length > 1 ? ` +${String(themes.length - 1)}` : '';
        return { text: `${first}${more}`, score: null };
      }),
    ],
    [
      'size',
      'Tamaño',
      columns.map((c): Value => {
        const size = rivals.find((r) => r.id === c.id)?.size;
        const label = SIZES.find((s) => s.id === size)?.label;
        return label ? { text: label, score: null } : none;
      }),
    ],
  ];

  const rows = values.flatMap(([id, label, cells]) => {
    if (cells.every((v) => !v.text)) return [];
    const scores = cells.map((v) => v.score).filter((s): s is number => s !== null);
    const top = Math.max(...scores);
    const compare = scores.length >= 2 && scores.some((s) => s !== top);
    return [{ id, label, cells: cells.map((v) => ({ text: v.text, best: compare && v.score === top })) }];
  });
  return {
    columns: columns.map((c) => ({ ...c, sign: c.id === ME ? 'Tú' : (signs.get(c.id) ?? '') })),
    rows,
  };
}

/** Qué decir sobre cada queja. Solo sirve si de verdad lo cumples. */
const PITCH: Readonly<Record<ThemeId, string>> = {
  slow: 'Te damos un plazo claro y lo cumplimos.',
  price: 'El precio que te decimos es el que pagas.',
  service: 'Te contesta una persona, y pronto.',
  hard: 'Te lo ponemos fácil desde el primer día.',
  quality: 'Si algo no queda bien, lo arreglamos.',
  lock: 'Sin permanencia: te vas cuando quieras.',
  generic: 'Lo adaptamos a tu caso.',
};

export interface Battlecard {
  /** Frases que puedes decir si te comparan con este rival. */
  readonly say: readonly string[];
  /** En lo que te gana, para que no te pille por sorpresa. */
  readonly watch: readonly string[];
}

export function battlecard(panel: PanelObject | null, rivalId: string): Battlecard {
  const rivals = myRivals(panel);
  const rival = rivals.find((r) => r.id === rivalId);
  if (!panel || !rival) return { say: [], watch: [] };
  const data = precioData(panel);
  const { v: price, u } = priceDecision(panel);
  const theirs = priceOf(rival);
  const mine = data.features.filter((f) => f.has[ME] === 'y' && f.has[rivalId] === 'n').map((f) => f.name);
  const missing = data.features.filter((f) => f.has[ME] === 'n' && f.has[rivalId] === 'y').map((f) => f.name);

  const say = themesOf(rival)
    .slice(0, 2)
    .map((t) => PITCH[t]);
  if (mine.length) say.push(`Con nosotros tienes ${listNames(mine)}.`);
  if (price !== null && theirs !== null && price < theirs) say.push(`Cuesta ${money(price, u || '€')}.`);
  if (data.rating !== null && rival.rating !== undefined && data.rating > rival.rating)
    say.push(`Nuestros clientes nos ponen un ${num(data.rating)}.`);
  const edge = edgeOf(panel);
  if (edge) say.push(edge);

  const watch: string[] = [];
  if (theirs === 0) watch.push('Tiene una opción gratis.');
  else if (price !== null && theirs !== null && theirs < price) watch.push(`Cobra menos: ${money(theirs)}.`);
  if (rival.rating !== undefined && (data.rating === null || rival.rating > data.rating))
    watch.push(`Le puntúan con un ${num(rival.rating)}.`);
  if (missing.length) watch.push(`Incluye ${listNames(missing)} y tú no.`);
  if (rival.size === 'large') watch.push('Es una empresa grande.');
  if (rival.promo?.trim()) watch.push(`Promoción: ${rival.promo.trim()}`);
  if (rival.good.trim()) watch.push(`Hace bien: ${rival.good.trim()}`);
  return { say: say.slice(0, 3), watch };
}

/* ---------- Mapa ---------- */

export const AXES = ['Precio', 'Calidad', 'Rapidez', 'Atención', 'Facilidad', 'Confianza', 'A medida'];

/** Los precios que se conocen, por ficha (tú incluido). */
function knownPrices(panel: PanelObject): ReadonlyMap<string, number> {
  const out = new Map<string, number>();
  const { v } = priceDecision(panel);
  if (v !== null) out.set(ME, v);
  for (const r of myRivals(panel)) {
    const p = priceOf(r);
    if (p !== null) out.set(r.id, p);
  }
  return out;
}

/**
 * Dónde cae un precio en su eje (10 a 90). El centro (50) es el precio del medio de tus rivales: así
 * «más precio» significa más que ellos, no más que la mitad del dibujo.
 */
function priceAxis(prices: ReadonlyMap<string, number>): (price: number) => number {
  const rivals = [...prices].filter(([id]) => id !== ME).map(([, p]) => p);
  const all = [...prices.values()];
  const sorted = (rivals.length ? rivals : all).sort((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  const mid = sorted.length % 2 ? (sorted[half] ?? 0) : ((sorted[half - 1] ?? 0) + (sorted[half] ?? 0)) / 2;
  const low = Math.min(...all);
  const high = Math.max(...all);
  return (price) => {
    if (price < mid) return Math.round(10 + (40 * (price - low)) / (mid - low));
    if (price > mid) return Math.round(50 + (40 * (price - mid)) / (high - mid));
    return 50;
  };
}

/**
 * El mapa tal como se ve: si un eje es «Precio» y el precio se conoce, esa coordenada sale de él (así
 * nadie queda dibujado más caro que otro que cobra más).
 */
export function mapBoard(panel: PanelObject | null): Board {
  const board = boardOf(panel);
  if (!panel || (board.x !== 'Precio' && board.y !== 'Precio')) return board;
  const prices = knownPrices(panel);
  const place = priceAxis(prices);
  const points: Record<string, Point> = {};
  for (const [id, p] of Object.entries(board.points)) {
    const price = prices.get(id);
    const at = price === undefined ? null : place(price);
    points[id] = {
      x: board.x === 'Precio' && at !== null ? at : p.x,
      y: board.y === 'Precio' && at !== null ? at : p.y,
    };
  }
  return { ...board, points };
}

/** Al tocar un criterio: el primero va en horizontal y el segundo en vertical; al repetir, se quita. */
export function nextAxes(board: Board, name: string): { readonly x: string; readonly y: string } {
  if (board.x === name) return { x: '', y: board.y };
  if (board.y === name) return { x: board.x, y: '' };
  if (!board.x) return { x: name, y: board.y };
  if (!board.y) return { x: board.x, y: name };
  return { x: board.x, y: name };
}

/* ---------- Estado y siguiente paso ---------- */

export function strategyStatus(panel: PanelObject | null): SectionStatus {
  const data = strategyData(panel);
  const rivals = myRivals(panel).length;
  const chosen = data.plays.length;
  if (rivals && chosen === MAX_PLAYS) {
    const next = data.plays.find((p) => !p.done);
    return {
      state: 'done',
      conclusion: next
        ? `Tu siguiente paso: ${next.text.replace(/\.$/, '')}.`
        : 'Has hecho tus 3 acciones. Toca elegir las siguientes.',
      note: '',
    };
  }
  const started =
    chosen > 0 ||
    data.own.length > 0 ||
    data.hidden.length > 0 ||
    Object.keys(data.replies).length > 0 ||
    Object.keys(boardOf(panel).points).length > 0;
  const missing = rivals ? '' : ' Falta apuntar un rival.';
  if (!started) return { state: 'pending', conclusion: '', note: `Falta: elegir tus 3 acciones.${missing}` };
  return {
    state: 'doing',
    conclusion: '',
    note: `Llevas ${String(chosen)} de 3 acciones.${missing}`,
  };
}

export function strategyAction(panel: PanelObject | null): Step<never> {
  const rivals = myRivals(panel);
  if (!rivals.length) return { label: 'Apunta a tus competidores', go: 'competidores' };
  const { plays } = strategyData(panel);
  const items = dafo(panel);
  if (!plays.length && !items.some((i) => i.q === 'o' || i.q === 'a'))
    return { label: 'Apunta de qué se quejan tus rivales', go: 'publico' };
  if (plays.length < MAX_PLAYS)
    return { label: `Elige tu acción ${String(plays.length + 1)} de 3`, focus: 'es-plan' };
  if (plays.some((p) => !p.done)) return { label: 'Ir a mi siguiente paso', focus: 'es-plan' };
  return { label: 'Cambia las hechas por acciones nuevas', focus: 'es-plan' };
}
