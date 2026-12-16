/**
 * Estado de navegación: la ruta actual (sale del `#/…` de la dirección) y qué pestañas ya se han abierto.
 * Las pestañas abiertas se quedan montadas (ocultas) para que volver sea instantáneo.
 *
 * Cada paso dentro de la app se guarda en el historial con `vlDepth` (cuántos pasos llevamos),
 * así el botón «atrás» del móvil funciona y sabemos si «volver» saldría de la app.
 */
import { signal } from '@preact/signals';
import { DEFAULT_ROUTE, hrefFor, parseHash, sameRoute, type Route, type TabId } from './router';

export const route = signal<Route>(DEFAULT_ROUTE);
/** La última pestaña visitada (para la barra cuando estás en Ajustes). */
export const lastTab = signal<TabId>('proyecto');
export const visitedTabs = signal<ReadonlySet<TabId>>(new Set<TabId>(['proyecto']));

function apply(next: Route): void {
  if (!sameRoute(next, route.value)) route.value = next;
  if (next.kind === 'tab') {
    lastTab.value = next.tab;
    if (!visitedTabs.value.has(next.tab)) visitedTabs.value = new Set([...visitedTabs.value, next.tab]);
  }
}

/** Cuántos pasos dentro de la app hay detrás de la entrada actual del historial. */
export function historyDepth(state: unknown): number {
  if (typeof state !== 'object' || state === null) return 0;
  const depth = (state as { vlDepth?: unknown }).vlDepth;
  return typeof depth === 'number' && Number.isInteger(depth) && depth > 0 ? depth : 0;
}

export function startNavigation(win: Window = window): void {
  apply(parseHash(win.location.hash));
  const sync = (): void => {
    apply(parseHash(win.location.hash));
  };
  win.addEventListener('hashchange', sync);
  win.addEventListener('popstate', sync);
}

/** Va a una ruta y deja el paso en el historial. */
export function navigate(next: Route, win: Window = window): void {
  if (sameRoute(next, route.value)) return;
  win.history.pushState({ vlDepth: historyDepth(win.history.state) + 1 }, '', hrefFor(next));
  apply(next);
}

/** Añade un paso al historial sin cambiar de ruta (para cerrar hojas con «atrás»). */
export function pushOverlayStep(win: Window = window): void {
  win.history.pushState(
    { vlDepth: historyDepth(win.history.state) + 1, vlOverlay: true },
    '',
    win.location.href,
  );
}

export function isOverlayStep(state: unknown): boolean {
  return typeof state === 'object' && state !== null && (state as { vlOverlay?: unknown }).vlOverlay === true;
}

/** Botón «volver» de la cabecera: atrás si venimos de la app; si no, a la última pestaña. */
export function goBack(win: Window = window): void {
  if (historyDepth(win.history.state) > 0) {
    win.history.back();
    return;
  }
  const fallback: Route = { kind: 'tab', tab: lastTab.value };
  const target = sameRoute(fallback, route.value) ? DEFAULT_ROUTE : fallback;
  win.history.replaceState(null, '', hrefFor(target));
  apply(target);
}
