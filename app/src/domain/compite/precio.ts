/**
 * Precio: dónde queda el tuyo, cuánto ganas, lo que incluye cada uno y el mapa de precio y nota. Tu
 * precio sigue en `compite.price`; lo nuevo va en `compite.precio` (clave que la clásica conserva y no
 * usa). Todo sale de lo que escribes. Funciones puras.
 */
import { isRecord, type PanelObject } from '../../classic/panel';
import { listAt, recordAt, textAt } from '../../classic/state';
import type { SectionStatus } from './competitors';
import { priceDecision } from './decisions';
import { ME } from './express';
import { formatNumber } from '../../lib/format';
import { BILLING, cleanRating, myRivals, type MyRival } from './myRivals';
import type { Step } from './publico';

export const MAX_FEATURES = 8;
const NAME_MAX = 40;
const PROMO_MAX = 80;

export type Has = 'y' | 'n';

/** Algo que se puede incluir y quién lo incluye (`me` eres tú). Sin marca: no lo has mirado. */
export interface Feature {
  readonly id: string;
  readonly name: string;
  readonly has: Readonly<Record<string, Has>>;
}

export interface PrecioData {
  /** Lo que te cuesta cada venta. */
  readonly cost: number | null;
  /** Tus gastos fijos al mes. */
  readonly fixed: number | null;
  /** Las ventas al mes que esperas. */
  readonly sales: number | null;
  readonly features: readonly Feature[];
  /** La nota de reseñas que quieres ganar tú (1 a 5). */
  readonly rating: number | null;
  readonly promo: string;
}

/** Una cantidad de 0 en adelante (vale 0, a diferencia de un precio), o nada. */
export function cleanAmount(value: unknown): number | null {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value.replace(',', '.'))
        : NaN;
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.min(Math.round(n * 100) / 100, 10_000_000);
}

const compiteOf = (panel: PanelObject) => recordAt(panel, 'compite');
const rawOf = (panel: PanelObject) => recordAt(compiteOf(panel), 'precio');
const withPrecio = (panel: PanelObject, change: Record<string, unknown>): PanelObject => ({
  ...panel,
  compite: { ...compiteOf(panel), precio: { ...rawOf(panel), ...change } },
});

const cleanName = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX) : '';

function featureOf(raw: unknown): Feature | null {
  if (!isRecord(raw)) return null;
  const id = textAt(raw, 'id').slice(0, 40);
  const name = cleanName(raw['name']);
  if (!id || !name) return null;
  const has = Object.entries(recordAt(raw, 'has')).filter(
    (e): e is [string, Has] => e[1] === 'y' || e[1] === 'n',
  );
  return { id, name, has: Object.fromEntries(has) };
}

export function precioData(panel: PanelObject | null): PrecioData {
  const raw = panel ? rawOf(panel) : {};
  const sales = cleanAmount(raw['sales']);
  return {
    cost: cleanAmount(raw['cost']),
    fixed: cleanAmount(raw['fixed']),
    sales: sales === null ? null : Math.round(sales),
    features: listAt(raw, 'features')
      .map(featureOf)
      .filter((f) => f !== null)
      .slice(0, MAX_FEATURES),
    rating: cleanRating(raw['rating']),
    promo: textAt(raw, 'promo').slice(0, PROMO_MAX),
  };
}

export type NumbersChange = Partial<Readonly<Record<'cost' | 'fixed' | 'sales', number | null>>>;
export const withNumbers = (panel: PanelObject, change: NumbersChange): PanelObject =>
  withPrecio(panel, change);

export function withFeature(panel: PanelObject, name: string, id: string): PanelObject {
  const clean = cleanName(name);
  const { features } = precioData(panel);
  const same = features.some((f) => f.name.toLowerCase() === clean.toLowerCase());
  if (!clean || same || features.length >= MAX_FEATURES) return panel;
  return withPrecio(panel, { features: [...features, { id, name: clean, has: {} }] });
}

export const withoutFeature = (panel: PanelObject, id: string): PanelObject =>
  withPrecio(panel, { features: precioData(panel).features.filter((f) => f.id !== id) });

/** Al tocar: sin mirar → sí → no → sin mirar. `who` es `me` o el id de un rival. */
export function withHas(panel: PanelObject, featureId: string, who: string): PanelObject {
  const features = precioData(panel).features.map((f) => {
    if (f.id !== featureId) return f;
    const now = f.has[who];
    const rest = Object.fromEntries(Object.entries(f.has).filter(([id]) => id !== who));
    const next = now === undefined ? 'y' : now === 'y' ? 'n' : undefined;
    return { ...f, has: next ? { ...rest, [who]: next } : rest };
  });
  return withPrecio(panel, { features });
}

export const withMyRating = (panel: PanelObject, value: string): PanelObject =>
  withPrecio(panel, { rating: cleanRating(value) });

export const withMyPromo = (panel: PanelObject, value: string): PanelObject =>
  withPrecio(panel, { promo: value.slice(0, PROMO_MAX) });

/** «25 €», «19,50 €/mes»… */
export const money = (value: number, unit = '€'): string =>
  `${formatNumber(value, value % 1 ? 2 : 0)} ${unit}`;

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');

/** Las iniciales de cada uno para los gráficos («Academia Sol» → «AS»); si se repiten, «AS2». */
export function initialsMap(items: readonly { readonly id: string; readonly name: string }[]) {
  const seen = new Map<string, number>();
  return new Map(
    items.map((item) => {
      const base = initials(item.name);
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      return [item.id, n === 1 ? base : `${base}${String(n)}`] as const;
    }),
  );
}

export interface PricePoint {
  readonly id: string;
  readonly name: string;
  readonly price: number;
  /** Un precio suelto que apuntaste antes, sin nombre de rival. */
  readonly ref: boolean;
  readonly rating: number | null;
}

/** Los precios con los que te comparas: tus rivales (gratis cuenta como 0) y los sueltos. */
export function pricePoints(panel: PanelObject | null): readonly PricePoint[] {
  const rivals = myRivals(panel).flatMap((r): PricePoint[] => {
    const price = r.price ?? (r.billing === 'free' ? 0 : null);
    return price === null ? [] : [{ id: r.id, name: r.name, price, ref: false, rating: r.rating ?? null }];
  });
  const refs = priceDecision(panel).refs.map((price, i): PricePoint => ({
    id: `ref-${String(i)}`,
    name: 'Precio apuntado',
    price,
    ref: true,
    rating: null,
  }));
  return [...rivals, ...refs];
}

/** Frente a un precio: cuántos cobran menos, más o lo mismo. */
export function compareWith(price: number, points: readonly { readonly price: number }[]) {
  const cheaper = points.filter((p) => p.price < price).length;
  const pricier = points.filter((p) => p.price > price).length;
  return { cheaper, pricier, same: points.length - cheaper - pricier, total: points.length };
}

/** «más que 2 y menos que 1 de 3 rivales». Hace falta al menos 1 precio. */
export function positionText(price: number, points: readonly PricePoint[]): string {
  const { cheaper, pricier, same, total } = compareWith(price, points);
  const what = points.some((p) => p.ref) ? 'precios apuntados' : 'rivales';
  const one = total === 1;
  const all = one ? `tu ${what === 'rivales' ? 'rival' : 'precio apuntado'}` : `los ${String(total)} ${what}`;
  if (cheaper === total) return `más que ${all}`;
  if (pricier === total) return `menos que ${all}`;
  if (same === total) return `lo mismo que ${all}`;
  if (pricier === 0) return `tan caro como el más caro de ${all}`;
  if (cheaper === 0) return `tan barato como el más barato de ${all}`;
  return `más que ${String(cheaper)} y menos que ${String(pricier)} de ${String(total)} ${what}`;
}

/** Lo que te queda de cada venta y qué parte del precio es (puede ser negativo). */
export function marginOf(price: number, cost: number | null): { profit: number; pct: number } | null {
  if (cost === null || price <= 0) return null;
  const profit = Math.round((price - cost) * 100) / 100;
  return { profit, pct: Math.round((profit / price) * 100) };
}

/** Cuántas ventas al mes pagan tus gastos fijos; `null` si falta un dato o no ganas por venta. */
export function breakEven(price: number, cost: number | null, fixed: number | null): number | null {
  const margin = marginOf(price, cost);
  if (!margin || margin.profit <= 0 || fixed === null) return null;
  return Math.ceil(Math.round((fixed / margin.profit) * 1000) / 1000);
}

/** Lo que te queda al mes: (precio − coste) × ventas − gastos fijos. */
export function monthResult(
  price: number,
  cost: number | null,
  fixed: number | null,
  sales: number | null,
): number | null {
  const margin = marginOf(price, cost);
  if (!margin || fixed === null || sales === null) return null;
  return Math.round((margin.profit * sales - fixed) * 100) / 100;
}

/** El final del eje de precios: algo más que el precio más alto, en un número redondo. */
export function axisMax(values: readonly number[]): number {
  const top = Math.max(0, ...values) * 1.15;
  if (top <= 0) return 100;
  const unit = 10 ** Math.floor(Math.log10(top));
  const nice = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((n) => n * unit >= top) ?? 10;
  return Math.max(10, nice * unit);
}

/** De cuánto en cuánto se mueve el precio al arrastrar. */
export const stepFor = (max: number): number => (max <= 30 ? 0.5 : max <= 300 ? 1 : max <= 3000 ? 5 : 50);

/**
 * En qué fila va cada punto para que no se pisen: `positions` va de 0 a 1 y dos puntos de la misma fila
 * guardan al menos `gap` entre ellos.
 */
export function lanes(positions: readonly number[], gap: number): readonly number[] {
  const order = positions.map((p, i) => [p, i] as const).sort((a, b) => a[0] - b[0]);
  const last: number[] = [];
  const out = positions.map(() => 0);
  for (const [p, i] of order) {
    let lane = last.findIndex((end) => p - end >= gap);
    if (lane < 0) lane = last.length;
    last[lane] = p;
    out[i] = lane;
  }
  return out;
}

/** «Suscripción: 2 · Pago único: 1», contando solo lo que sabes. */
export function billingSummary(rivals: readonly MyRival[]): string {
  return BILLING.filter((b) => b.id !== 'unknown')
    .map((b) => ({ label: b.label, n: rivals.filter((r) => r.billing === b.id).length }))
    .filter((b) => b.n > 0)
    .map((b) => `${b.label}: ${String(b.n)}`)
    .join(' · ');
}

/** Lo que solo tienes tú y lo que todos los que has mirado tienen y tú no. */
export function featureInsights(
  features: readonly Feature[],
  rivals: readonly MyRival[],
): { readonly onlyYou: readonly string[]; readonly youMissing: readonly string[] } {
  const theirs = (f: Feature) => rivals.map((r) => f.has[r.id]).filter((h) => h !== undefined);
  return {
    onlyYou: features
      .filter((f) => f.has[ME] === 'y' && theirs(f).length > 0 && theirs(f).every((h) => h === 'n'))
      .map((f) => f.name),
    youMissing: features
      .filter((f) => f.has[ME] === 'n' && theirs(f).length > 0 && theirs(f).every((h) => h === 'y'))
      .map((f) => f.name),
  };
}

const median = (values: readonly number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const hi = sorted[mid] ?? 0;
  return sorted.length % 2 ? hi : ((sorted[mid - 1] ?? hi) + hi) / 2;
};

export interface MapPoint {
  readonly id: string;
  readonly name: string;
  readonly price: number;
  readonly rating: number;
  readonly you: boolean;
}

export interface PriceMap {
  readonly points: readonly MapPoint[];
  /** La mitad de precio y de nota de tus rivales, para repartir las cuatro esquinas. */
  readonly midPrice: number;
  readonly midRating: number;
  /** El principio del eje de notas (termina en 5). */
  readonly low: number;
  /** Esquinas buenas sin nadie (solo si hay 3 rivales o más). */
  readonly empty: readonly string[];
}

export function priceMap(panel: PanelObject | null): PriceMap {
  const rivals = pricePoints(panel).flatMap((p): MapPoint[] =>
    p.rating === null ? [] : [{ id: p.id, name: p.name, price: p.price, rating: p.rating, you: false }],
  );
  const midPrice = median(rivals.map((p) => p.price));
  const midRating = median(rivals.map((p) => p.rating));
  const price = priceDecision(panel).v;
  const rating = precioData(panel).rating;
  const me: MapPoint[] =
    price !== null && rating !== null ? [{ id: ME, name: 'Tú (objetivo)', price, rating, you: true }] : [];
  const points = [...rivals, ...me];
  const lowest = Math.min(3, ...points.map((p) => Math.floor(p.rating * 2) / 2));
  // Quien cae justo en la línea del medio no es ni barato ni caro (así se ve en el dibujo).
  const corner = (cheap: boolean) =>
    rivals.some((p) => (cheap ? p.price < midPrice : p.price > midPrice) && p.rating >= midRating);
  const empty =
    rivals.length < 3
      ? []
      : [
          ...(corner(true) ? [] : ['Barato y bien valorado']),
          ...(corner(false) ? [] : ['Caro y bien valorado']),
        ];
  return { points, midPrice, midRating, low: Math.max(1, lowest), empty };
}

function conclude(price: number, points: readonly PricePoint[], cost: number | null, unit: string): string {
  const mine = money(price, unit);
  if (cost !== null && price < cost)
    return `Con ${mine} pierdes ${money(cost - price, unit)} en cada venta: sube el precio o baja tus costes.`;
  if (cost !== null && price === cost) return `Con ${mine} solo cubres lo que cuesta cada venta: no ganas.`;
  const where = positionText(price, points);
  const margin = marginOf(price, cost);
  return margin
    ? `Cobras ${mine}: ${where}, y ganas ${money(margin.profit, unit)} por venta (${String(margin.pct)} %).`
    : `Cobras ${mine}: ${where}.`;
}

const prices = (n: number): string => (n === 1 ? '1 precio apuntado' : `${String(n)} precios apuntados`);

export function precioStatus(panel: PanelObject | null): SectionStatus {
  const decision = priceDecision(panel);
  const points = pricePoints(panel);
  const data = precioData(panel);
  const doing = (note: string): SectionStatus => ({ state: 'doing', conclusion: '', note });
  if (decision.v !== null) {
    if (points.length < 2)
      return doing(`Llevas: tu precio. Falta: el precio de ${points.length ? '1 rival más' : '2 rivales'}.`);
    const unit = decision.u || '€';
    return { state: 'done', conclusion: conclude(decision.v, points, data.cost, unit), note: '' };
  }
  if (points.length) return doing(`Llevas: ${prices(points.length)}. Falta: elegir el tuyo.`);
  if (data.cost !== null || data.features.length) return doing('Falta: tu precio y el de 2 rivales.');
  return { state: 'pending', conclusion: '', note: 'Falta: tu precio y los de tus rivales.' };
}

export type PrecioTab = 'mine' | 'offer' | 'map' | 'market';

export function precioAction(panel: PanelObject | null): Step<PrecioTab> {
  if (pricePoints(panel).length < 2)
    return myRivals(panel).length >= 2
      ? { label: 'Apunta cuánto cobran tus rivales', tab: 'offer', focus: 'pr-prices' }
      : { label: 'Apunta el precio de 2 competidores', go: 'competidores' };
  const price = priceDecision(panel).v;
  if (price === null) return { label: 'Prueba un precio y quédate con uno', tab: 'mine', focus: 'pr-try' };
  const { cost, features } = precioData(panel);
  if (cost === null) return { label: 'Escribe lo que te cuesta cada venta', tab: 'mine', focus: 'pr-cost' };
  if (price <= cost) return { label: 'Revisa tu precio: así no ganas', tab: 'mine', focus: 'pr-try' };
  if (!features.length) return { label: 'Apunta qué incluye cada uno', tab: 'offer', focus: 'pr-new' };
  return { label: 'Sigue con el apartado Estrategia', go: 'estrategia' };
}

/** Para Astro: cuántas ventas hacen falta, con tus números. */
export function salesAnswer(panel: PanelObject | null): string {
  const price = priceDecision(panel).v;
  const { cost, fixed } = precioData(panel);
  if (price === null || cost === null || fixed === null)
    return 'Para calcularlo necesito tu precio, lo que te cuesta cada venta y tus gastos fijos al mes: escríbelos en «Tu precio».';
  const unit = priceDecision(panel).u || '€';
  const needed = breakEven(price, cost, fixed);
  if (needed === null) return `Con ${money(price, unit)} no ganas nada por venta: no llegas a cubrir gastos.`;
  return `Ganas ${money(price - cost, unit)} por venta: con ${String(needed)} ${needed === 1 ? 'venta' : 'ventas'} al mes pagas ${money(fixed)} de gastos fijos.`;
}
