/** Por dónde pasa la presentación y cuánto se queda en cada pantalla. */
import type { Route } from '../app/router';

export interface Stop {
  readonly route: Route;
  readonly seconds: number;
}

export const TOUR: readonly Stop[] = [
  { route: { kind: 'inicio' }, seconds: 4.8 },
  { route: { kind: 'tab', tab: 'proyecto' }, seconds: 5 },
  { route: { kind: 'tab', tab: 'ruta' }, seconds: 4.4 },
  { route: { kind: 'tab', tab: 'ruta', sub: 'compite' }, seconds: 5.4 },
  { route: { kind: 'tab', tab: 'agentes' }, seconds: 4.4 },
  { route: { kind: 'tab', tab: 'agentes', sub: 'astro' }, seconds: 4.8 },
  // Un poco más: da tiempo a leer el aviso de riesgo.
  { route: { kind: 'tab', tab: 'agentes', sub: 'orion' }, seconds: 6 },
];

/** La siguiente parada (o la anterior). Al llegar al final vuelve a empezar. */
export const stopAt = (index: number, by: number, length = TOUR.length): number =>
  (((index + by) % length) + length) % length;
