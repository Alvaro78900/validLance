/** Sitios de la app a los que se enlaza desde varios lados. */
import type { Destination } from './journey';

export const AGENTS: Destination = { route: { kind: 'tab', tab: 'agentes' } };
export const ASTRO: Destination = { route: { kind: 'tab', tab: 'agentes', sub: 'astro' } };
export const ORION: Destination = { route: { kind: 'tab', tab: 'agentes', sub: 'orion' } };
export const TASKS: Destination = { route: { kind: 'tab', tab: 'proyecto', sub: 'tareas' } };
