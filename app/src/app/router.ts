/**
 * Navegación con enlaces `#/…`. Cada cambio de pestaña es una entrada del historial,
 * así que el botón «atrás» del móvil y del navegador funciona solo, y cada sección tiene su enlace.
 */
import { SECTION_IDS } from '../domain/compite/sectionIds';

export const TABS = ['proyecto', 'valida', 'agentes', 'lanza', 'comunidad'] as const;
export type TabId = (typeof TABS)[number];

/** Pantallas dentro de una pestaña (`#/valida/compite`, y los 9 apartados de Compite). */
export const SUBS = {
  valida: ['compite', 'analisis', ...SECTION_IDS],
} as const satisfies Partial<Record<TabId, readonly string[]>>;
export type SubId = (typeof SUBS)[keyof typeof SUBS][number];

export type Route =
  { readonly kind: 'tab'; readonly tab: TabId; readonly sub?: SubId } | { readonly kind: 'ajustes' };

export const DEFAULT_ROUTE: Route = { kind: 'tab', tab: 'proyecto' };

function isTab(value: string): value is TabId {
  return (TABS as readonly string[]).includes(value);
}

function subOf(tab: TabId, value: string | undefined): SubId | undefined {
  const subs: readonly string[] = (SUBS as Partial<Record<TabId, readonly string[]>>)[tab] ?? [];
  return value !== undefined && subs.includes(value) ? (value as SubId) : undefined;
}

export function parseHash(hash: string): Route {
  const [path = '', second] = hash.replace(/^#\/?/, '').split('?')[0]?.split('/') ?? [];
  if (path === 'ajustes') return { kind: 'ajustes' };
  if (!isTab(path)) return DEFAULT_ROUTE;
  const sub = subOf(path, second);
  return sub ? { kind: 'tab', tab: path, sub } : { kind: 'tab', tab: path };
}

export function hrefFor(route: Route): string {
  if (route.kind === 'ajustes') return '#/ajustes';
  return route.sub ? `#/${route.tab}/${route.sub}` : `#/${route.tab}`;
}

/** Secciones de la clásica que ya están en la versión nueva, con su dirección aquí. */
const PORTED: Readonly<Record<string, Route>> = {
  compite: { kind: 'tab', tab: 'valida', sub: 'compite' },
};

/** La ruta de una sección si ya está en la versión nueva; `null` si todavía vive en la clásica. */
export function portedRoute(section: string): Route | null {
  return PORTED[section] ?? null;
}

/** Enlace a una sección: dentro de la versión nueva si ya está pasada; si no, a la clásica. */
export function sectionHref(section: string): string {
  const ported = portedRoute(section);
  return ported ? hrefFor(ported) : classicUrl(section);
}

export function sameRoute(a: Route, b: Route): boolean {
  return hrefFor(a) === hrefFor(b);
}

/** Dirección de la versión clásica (la que sigue publicada) para una sección suya. */
export function classicHref(section: string, baseUrl: string): string {
  const base = baseUrl.replace(/nueva\/?$/, '');
  return section ? `${base}#${section}` : base;
}

/** Lo mismo, con la dirección donde está publicada esta versión. */
export function classicUrl(section = ''): string {
  return classicHref(section, import.meta.env.BASE_URL);
}
