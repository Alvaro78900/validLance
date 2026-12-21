/**
 * Cómo se enlazan riesgos → estrategias → recomendaciones en «Riesgos y estrategia»
 * (`xe.edges` y `Ee()` de la clásica). Al señalar un recuadro se iluminan los que van con él.
 */
import type { Flow } from './market';

export type Edge = readonly [string, string];

export const strategyNode = (id: string): string => `s-${id}`;
export const recNode = (id: string): string => `c-${id}`;

/** Las flechas: cada riesgo va a su estrategia y cada estrategia a sus recomendaciones. */
export function chainEdges(chain: Flow['chain']): Edge[] {
  return [
    ...chain.risks.map((r): Edge => [r.id ?? '', strategyNode(r.strat)]),
    ...chain.recs.map((r): Edge => [strategyNode(r.strat ?? ''), recNode(r.id)]),
  ];
}

/**
 * Los recuadros que van con `id`: todo lo que sale de él y todo lo que llega a él. Si es una
 * recomendación, también sus hermanas (las de la misma estrategia), como en la clásica.
 */
export function linkedNodes(edges: readonly Edge[], id: string): Set<string> {
  const seen = new Set<string>([id]);
  const down = (from: string): void => {
    for (const [a, b] of edges) {
      if (a !== from || seen.has(b)) continue;
      seen.add(b);
      down(b);
    }
  };
  const up = (to: string): void => {
    for (const [a, b] of edges) {
      if (b !== to || seen.has(a)) continue;
      seen.add(a);
      up(a);
    }
  };
  down(id);
  up(id);
  if (id.startsWith('c-')) {
    const parent = edges.find(([, b]) => b === id)?.[0];
    if (parent) for (const [a, b] of edges) if (a === parent) seen.add(b);
  }
  return seen;
}
