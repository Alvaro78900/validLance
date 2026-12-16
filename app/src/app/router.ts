/**
 * Navegación con enlaces `#/…`. Cada cambio de pestaña es una entrada del historial,
 * así que el botón «atrás» del móvil y del navegador funciona solo, y cada sección tiene su enlace.
 */
export const TABS = ['proyecto', 'valida', 'agentes', 'lanza', 'comunidad'] as const;
export type TabId = (typeof TABS)[number];

export type Route = { readonly kind: 'tab'; readonly tab: TabId } | { readonly kind: 'ajustes' };

export const DEFAULT_ROUTE: Route = { kind: 'tab', tab: 'proyecto' };

function isTab(value: string): value is TabId {
  return (TABS as readonly string[]).includes(value);
}

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').split(/[/?]/)[0] ?? '';
  if (path === 'ajustes') return { kind: 'ajustes' };
  return isTab(path) ? { kind: 'tab', tab: path } : DEFAULT_ROUTE;
}

export function hrefFor(route: Route): string {
  return route.kind === 'ajustes' ? '#/ajustes' : `#/${route.tab}`;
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
