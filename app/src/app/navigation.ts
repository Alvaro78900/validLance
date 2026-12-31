/**
 * Estado de navegación: la ruta actual (sale del `#/…` de la dirección) y qué pestañas ya se han abierto.
 * Las pestañas abiertas se quedan montadas (ocultas) para que volver sea instantáneo.
 *
 * Cada paso dentro de la app se guarda en el historial con `vlDepth` (cuántos pasos llevamos),
 * así el botón «atrás» del móvil funciona y sabemos si «volver» saldría de la app.
 */
import { signal } from '@preact/signals';
import {
  DEFAULT_ROUTE,
  hrefFor,
  isMovedHash,
  parseHash,
  sameRoute,
  type Route,
  type SubId,
  type TabId,
} from './router';

export const route = signal<Route>(DEFAULT_ROUTE);
/** La última pestaña visitada (para la barra cuando estás en Ajustes). */
export const lastTab = signal<TabId>('proyecto');
export const visitedTabs = signal<ReadonlySet<TabId>>(new Set<TabId>(['proyecto']));

/** Dónde te quedaste en cada pestaña (la pantalla de dentro), para volver a ese mismo sitio. */
export const places = signal<Readonly<Partial<Record<TabId, SubId>>>>({});

/** La ruta de una pestaña, en el sitio donde la dejaste. */
export function placeOf(tab: TabId): Route {
  const sub = places.value[tab];
  return sub ? { kind: 'tab', tab, sub } : { kind: 'tab', tab };
}

function apply(next: Route): void {
  if (!sameRoute(next, route.value)) route.value = next;
  if (next.kind === 'tab') {
    if (places.value[next.tab] !== next.sub) {
      const others = Object.entries(places.value).filter(([tab]) => tab !== next.tab);
      places.value = Object.fromEntries(next.sub ? [...others, [next.tab, next.sub]] : others);
    }
    lastTab.value = next.tab;
    if (!visitedTabs.value.has(next.tab)) visitedTabs.value = new Set([...visitedTabs.value, next.tab]);
  }
}

/** Enseña una pantalla sin tocar la dirección ni el historial (el modo presentación). */
export const show = apply;

/** Cuántos pasos dentro de la app hay detrás de la entrada actual del historial. */
export function historyDepth(state: unknown): number {
  if (typeof state !== 'object' || state === null) return 0;
  const depth = (state as { vlDepth?: unknown }).vlDepth;
  return typeof depth === 'number' && Number.isInteger(depth) && depth > 0 ? depth : 0;
}

/** Adónde ir cuando el historial termine de rebobinar (ver `restartAt`). */
let restarting: Route | null = null;

/** `first`: la pantalla con la que se entra si la dirección no pide ninguna. */
export function startNavigation(win: Window = window, first: Route = DEFAULT_ROUTE): void {
  if (first.kind !== 'tab' && /^#?\/?$/.test(win.location.hash)) {
    win.history.replaceState(win.history.state, '', hrefFor(first));
  }
  const sync = (): void => {
    if (restarting) {
      win.history.replaceState(null, '', hrefFor(restarting));
      restarting = null;
    }
    const next = parseHash(win.location.hash);
    if (isMovedHash(win.location.hash)) win.history.replaceState(win.history.state, '', hrefFor(next));
    apply(next);
  };
  sync();
  win.addEventListener('hashchange', sync);
  win.addEventListener('popstate', sync);
}

/**
 * Va a una ruta y deja el paso en el historial. Desde una hoja abierta, ocupa el paso de la hoja:
 * así «atrás» vuelve a la pantalla de debajo y no a una hoja que ya no está.
 */
export function navigate(next: Route, win: Window = window): void {
  if (sameRoute(next, route.value)) return;
  const state: unknown = win.history.state;
  if (isOverlayStep(state)) win.history.replaceState({ vlDepth: historyDepth(state) }, '', hrefFor(next));
  else win.history.pushState({ vlDepth: historyDepth(state) + 1 }, '', hrefFor(next));
  apply(next);
}

/**
 * Va a una ruta y olvida los pasos de antes: «atrás» ya no vuelve a ellos. Para terminar la primera vez,
 * que solo pasa una vez.
 */
export function restartAt(next: Route, win: Window = window): void {
  // Ya está rebobinando: otra vez más se saldría de la app.
  if (restarting) {
    restarting = next;
    apply(next);
    return;
  }
  const depth = historyDepth(win.history.state);
  if (depth > 0) {
    restarting = next;
    win.history.go(-depth);
  } else win.history.replaceState(null, '', hrefFor(next));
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

/** Hace algo cuando la hoja que se está cerrando ya ha dejado el historial en su sitio (para abrir otra). */
export function afterOverlay(run: () => void, win: Window = window): void {
  if (isOverlayStep(win.history.state)) win.addEventListener('popstate', run, { once: true });
  else setTimeout(run, 0);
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
