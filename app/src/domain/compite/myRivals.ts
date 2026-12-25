/**
 * «Mis competidores»: la ficha que rellenas tú (nada viene puesto). Se guarda en `compite.sheet` y tu
 * diferencia en `compite.edge`: claves nuevas que la clásica conserva y no usa (no toca
 * `compite.rivals`, que es el mapa y necesita posiciones). Funciones puras.
 */
import { isRecord, type PanelObject } from '../../classic/panel';
import { listAt, recordAt, textAt } from '../../classic/state';
import { cleanPrice } from './decisions';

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

export type RivalType = (typeof RIVAL_TYPES)[number]['id'];
export type Billing = (typeof BILLING)[number]['id'];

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
}

export type MyRivalChange = Partial<Omit<MyRival, 'id'>>;

const NAME_MAX = 40;
const NOTE_MAX = 200;
const WEB_MAX = 200;

const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '');

const oneOf = <T extends string>(options: readonly { readonly id: T }[], value: unknown): T | '' =>
  options.find((o) => o.id === value)?.id ?? '';

const clean = (raw: Readonly<Record<string, unknown>>): MyRival => ({
  id: text(raw['id'], 40),
  name: text(raw['name'], NAME_MAX),
  price: cleanPrice(raw['price']),
  good: text(raw['good'], NOTE_MAX),
  bad: text(raw['bad'], NOTE_MAX),
  web: text(raw['web'], WEB_MAX),
  type: oneOf(RIVAL_TYPES, raw['type']),
  billing: oneOf(BILLING, raw['billing']),
});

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

export function withMyRival(panel: PanelObject, name: string, id: string): PanelObject {
  const trimmed = name.replace(/\s+/g, ' ').trim();
  const list = myRivals(panel);
  if (!trimmed || list.length >= MAX_SHEET) return panel;
  const entry = clean({ id, name: trimmed });
  return withCompite(panel, { sheet: [...list, entry] });
}

export function withMyRivalChange(panel: PanelObject, id: string, change: MyRivalChange): PanelObject {
  const sheet = myRivals(panel).map((r) => {
    if (r.id !== id) return r;
    const next = clean({ ...r, ...change, id });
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

/** Los precios con los que se compara el tuyo: los de tus fichas y los que ya apuntaste sueltos. */
export const comparePrices = (refs: readonly number[], rivals: readonly MyRival[]): readonly number[] => [
  ...refs,
  ...rivals.map((r) => r.price).filter((p): p is number => p !== null),
];
