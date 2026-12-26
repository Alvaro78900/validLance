/**
 * «Mis competidores»: la ficha que rellenas tú (nada viene puesto). Se guarda en `compite.sheet` y tu
 * diferencia en `compite.edge`: claves nuevas que la clásica conserva y no usa (no toca
 * `compite.rivals`, que es el mapa y necesita posiciones). Funciones puras.
 */
import { isRecord, type PanelObject } from '../../classic/panel';
import { listAt, recordAt, textAt } from '../../classic/state';
import { cleanPrice } from './decisions';
import { cleanThemes, type ThemeId } from './themes';

export const MAX_SHEET = 10;

export const RIVAL_TYPES = [
  { id: 'direct', label: 'Directo', help: 'Vende lo mismo que tú al mismo cliente.' },
  { id: 'indirect', label: 'Indirecto', help: 'Resuelve el mismo problema de otra forma.' },
  { id: 'substitute', label: 'Sustituto', help: 'Lo que hace el cliente si no compra a nadie como tú.' },
] as const;

export const BILLING = [
  { id: 'sub', label: 'Suscripción' },
  { id: 'once', label: 'Pago único' },
  { id: 'free', label: 'Gratis o freemium' },
  { id: 'fee', label: 'Comisión' },
  { id: 'unknown', label: 'No sé' },
] as const;

export const SIZES = [
  { id: 'small', label: 'Pequeño', help: 'De 1 a 10 personas.' },
  { id: 'medium', label: 'Mediano', help: 'De 11 a 100 personas.' },
  { id: 'large', label: 'Grande', help: 'Más de 100 personas.' },
] as const;

export type RivalType = (typeof RIVAL_TYPES)[number]['id'];
export type Billing = (typeof BILLING)[number]['id'];
export type Size = (typeof SIZES)[number]['id'];

/** De dónde sale un dato que no escribiste tú (se borra en cuanto lo cambias). */
export interface FieldSource {
  readonly n: string;
  readonly u: string;
  readonly date: string;
}
export type SourcedField = 'web' | 'offer' | 'priceNote';
/** El nombre: de la lista de tu nicho (consultada a mano) o un tipo de alternativa estimado. */
export type RivalOrigin = 'niche' | 'sector';

export interface MyRival {
  readonly id: string;
  readonly name: string;
  /** Lo que cobra, o `null` si no lo sabes. */
  readonly price: number | null;
  readonly good: string;
  readonly bad: string;
  readonly web: string;
  /** Vacío mientras no lo elijas. */
  readonly type: RivalType | '';
  readonly billing: Billing | '';
  /** Qué ofrece, tamaño aproximado y el precio que publica (texto), si los hay. */
  readonly offer?: string;
  readonly size?: Size;
  readonly priceNote?: string;
  /** La promoción que ofrece («primer mes gratis»…). */
  readonly promo?: string;
  /** La nota media que le dan sus clientes, de 1 a 5 (la apuntas tú al leer sus reseñas). */
  readonly rating?: number;
  /** Quejas que marcas con un toque, además de las que salen de tu nota. */
  readonly themes?: readonly ThemeId[];
  readonly origin?: RivalOrigin;
  readonly src?: Readonly<Partial<Record<SourcedField, FieldSource>>>;
}

/** `size: ''` y `rating: null` quitan lo elegido. */
export type MyRivalChange = Partial<Omit<MyRival, 'id' | 'size' | 'rating'>> & {
  readonly size?: Size | '';
  readonly rating?: number | null;
};

const NAME_MAX = 40;
const NOTE_MAX = 200;
const WEB_MAX = 200;

const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '');

const oneOf = <T extends string>(options: readonly { readonly id: T }[], value: unknown): T | '' =>
  options.find((o) => o.id === value)?.id ?? '';

/** Una nota de reseñas: de 1 a 5, con un decimal como mucho, o nada. */
export function cleanRating(value: unknown): number | null {
  const n =
    typeof value === 'number' ? value : typeof value === 'string' ? Number(value.replace(',', '.')) : NaN;
  if (!Number.isFinite(n) || n < 1 || n > 5) return null;
  return Math.round(n * 10) / 10;
}

const SOURCED: readonly SourcedField[] = ['web', 'offer', 'priceNote'];

function sourcesOf(raw: unknown): Partial<Record<SourcedField, FieldSource>> {
  if (!isRecord(raw)) return {};
  const out: Partial<Record<SourcedField, FieldSource>> = {};
  for (const field of SOURCED) {
    const s = raw[field];
    if (!isRecord(s)) continue;
    const u = webLink(text(s['u'], WEB_MAX));
    const n = text(s['n'], NOTE_MAX);
    if (u && n) out[field] = { n, u, date: text(s['date'], 40) };
  }
  return out;
}

function clean(raw: Readonly<Record<string, unknown>>): MyRival {
  const offer = text(raw['offer'], NOTE_MAX);
  const priceNote = text(raw['priceNote'], NOTE_MAX);
  const promo = text(raw['promo'], NOTE_MAX);
  const rating = cleanRating(raw['rating']);
  const themes = cleanThemes(raw['themes']);
  const size = oneOf(SIZES, raw['size']);
  const origin = raw['origin'] === 'niche' || raw['origin'] === 'sector' ? raw['origin'] : '';
  const src = sourcesOf(raw['src']);
  return {
    id: text(raw['id'], 40),
    name: text(raw['name'], NAME_MAX),
    price: cleanPrice(raw['price']),
    good: text(raw['good'], NOTE_MAX),
    bad: text(raw['bad'], NOTE_MAX),
    web: text(raw['web'], WEB_MAX),
    type: oneOf(RIVAL_TYPES, raw['type']),
    billing: oneOf(BILLING, raw['billing']),
    ...(offer ? { offer } : {}),
    ...(size ? { size } : {}),
    ...(priceNote ? { priceNote } : {}),
    ...(promo ? { promo } : {}),
    ...(rating !== null ? { rating } : {}),
    ...(themes.length ? { themes } : {}),
    ...(origin ? { origin } : {}),
    ...(Object.keys(src).length ? { src } : {}),
  };
}

const compiteOf = (panel: PanelObject) => recordAt(panel, 'compite');
const withCompite = (panel: PanelObject, change: Record<string, unknown>): PanelObject => ({
  ...panel,
  compite: { ...compiteOf(panel), ...change },
});

export function myRivals(panel: PanelObject | null): readonly MyRival[] {
  return listAt(panel ? compiteOf(panel) : {}, 'sheet')
    .filter(isRecord)
    .map(clean)
    .filter((r) => r.id && r.name);
}

/** `extra`: lo que ya se sabe al añadirlo (de la lista de tu nicho, por ejemplo), con su fuente. */
export function withMyRival(
  panel: PanelObject,
  name: string,
  id: string,
  extra: MyRivalChange = {},
): PanelObject {
  const trimmed = name.replace(/\s+/g, ' ').trim();
  const list = myRivals(panel);
  if (!trimmed || list.length >= MAX_SHEET) return panel;
  const entry = clean({ ...extra, id, name: trimmed });
  return withCompite(panel, { sheet: [...list, entry] });
}

export function withMyRivalChange(panel: PanelObject, id: string, change: MyRivalChange): PanelObject {
  const sheet = myRivals(panel).map((r) => {
    if (r.id !== id) return r;
    // Lo que cambias pasa a ser tuyo: se le quita la fuente.
    const src = Object.fromEntries(Object.entries(r.src ?? {}).filter(([field]) => !(field in change)));
    const renamed = change.name !== undefined && change.name !== r.name;
    const next = clean({ ...r, src, ...(renamed ? { origin: '' } : {}), ...change, id });
    // Un nombre borrado no quita la ficha: se queda el que tenía.
    return next.name.trim() ? next : { ...next, name: r.name };
  });
  return withCompite(panel, { sheet });
}

export const withoutMyRival = (panel: PanelObject, id: string): PanelObject =>
  withCompite(panel, { sheet: myRivals(panel).filter((r) => r.id !== id) });

/** En qué vas a ser mejor, con tus palabras. */
export const edgeOf = (panel: PanelObject | null): string => (panel ? textAt(compiteOf(panel), 'edge') : '');

export const withEdge = (panel: PanelObject, value: string): PanelObject =>
  withCompite(panel, { edge: value.slice(0, NOTE_MAX) });

/** Un enlace que se puede abrir (solo http y https), o vacío. */
export function webLink(value: string): string {
  const v = value.trim();
  if (!v || /\s/.test(v)) return '';
  const url = /^https?:\/\//i.test(v) ? v : /^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(v) ? `https://${v}` : '';
  return url;
}

/** «0», «0,00 €»…: gratis. */
const ZERO = /^\s*0([.,]0*)?\s*€?\s*$/;

/** Lo que escribes en «Lo que cobra»: el precio y, si es 0, que es gratis. */
export const priceFromText = (value: string): MyRivalChange => ({
  price: cleanPrice(value),
  ...(ZERO.test(value) ? { billing: 'free' as const } : {}),
});

/** Los precios con los que se compara el tuyo: los de tus fichas y los que ya apuntaste sueltos. */
export const comparePrices = (refs: readonly number[], rivals: readonly MyRival[]): readonly number[] => [
  ...refs,
  ...rivals.map((r) => r.price).filter((p): p is number => p !== null),
];
