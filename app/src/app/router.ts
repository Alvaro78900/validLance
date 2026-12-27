/**
 * Navegación con enlaces `#/…`. Cada cambio de pestaña es una entrada del historial,
 * así que el botón «atrás» del móvil y del navegador funciona solo, y cada sección tiene su enlace.
 */
import { SECTION_IDS } from '../domain/compite/sectionIds';
import { QUESTIONS } from '../domain/project/questions';

/** En el orden de la barra: Agentes va en el centro. */
export const TABS = ['proyecto', 'ruta', 'agentes', 'comunidad', 'tu'] as const;
export type TabId = (typeof TABS)[number];

/** Pantallas dentro de una pestaña (`#/ruta/compite`, los 9 apartados de Compite, `#/tu/editar`…). */
export const SUBS = {
  ruta: ['compite', 'analisis', ...SECTION_IDS],
  proyecto: ['tareas'],
  agentes: ['astro', 'orion'],
  tu: ['editar', 'privacidad'],
} as const satisfies Partial<Record<TabId, readonly string[]>>;
export type SubId = (typeof SUBS)[keyof typeof SUBS][number];

/** La primera vez: una pantalla por pregunta y, al final, Astro procesa tu perfil. */
export const PERFIL_STEPS = [...QUESTIONS, 'listo'] as const;
export type PerfilStep = (typeof PERFIL_STEPS)[number];

export type Route =
  | { readonly kind: 'tab'; readonly tab: TabId; readonly sub?: SubId }
  | { readonly kind: 'ajustes' }
  /** La pantalla de bienvenida: sale sola la primera vez. */
  | { readonly kind: 'inicio' }
  | { readonly kind: 'perfil'; readonly step: PerfilStep };

export const DEFAULT_ROUTE: Route = { kind: 'tab', tab: 'proyecto' };

/** Pestañas de antes: sus enlaces guardados siguen funcionando y llevan a su sitio nuevo. */
const MOVED: Readonly<Record<string, TabId>> = {
  valida: 'ruta',
  lanza: 'ruta',
};

function isTab(value: string): value is TabId {
  return (TABS as readonly string[]).includes(value);
}

function subOf(tab: TabId, value: string | undefined): SubId | undefined {
  const subs: readonly string[] = (SUBS as Partial<Record<TabId, readonly string[]>>)[tab] ?? [];
  return value !== undefined && subs.includes(value) ? (value as SubId) : undefined;
}

export function parseHash(hash: string): Route {
  const [path = '', second] = hash.replace(/^#\/?/, '').split('?')[0]?.split('/') ?? [];
  if (path === 'ajustes' || path === 'inicio') return { kind: path };
  if (path === 'perfil')
    return { kind: 'perfil', step: PERFIL_STEPS.find((step) => step === second) ?? PERFIL_STEPS[0] };
  const tab = MOVED[path] ?? path;
  if (!isTab(tab)) return DEFAULT_ROUTE;
  const sub = subOf(tab, second);
  return sub ? { kind: 'tab', tab, sub } : { kind: 'tab', tab };
}

/** ¿Es un enlace de la barra de antes? (Para dejar en la dirección el nuevo.) */
export function isMovedHash(hash: string): boolean {
  return (/^#\/?([a-z]+)/.exec(hash)?.[1] ?? '') in MOVED;
}

export function hrefFor(route: Route): string {
  if (route.kind === 'perfil') return `#/perfil/${route.step}`;
  if (route.kind !== 'tab') return `#/${route.kind}`;
  return route.sub ? `#/${route.tab}/${route.sub}` : `#/${route.tab}`;
}

/** Secciones de la clásica que ya están en la versión nueva, con su dirección aquí. */
const PORTED: Readonly<Record<string, Route>> = {
  compite: { kind: 'tab', tab: 'ruta', sub: 'compite' },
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
