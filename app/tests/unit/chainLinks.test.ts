import { describe, expect, it } from 'vitest';
import {
  chainEdges,
  linkedNodes,
  recNode,
  strategyNode,
  type Edge,
} from '../../src/domain/compite/chainLinks';
import { analyze } from '../../src/domain/compite/analyze';
import { buildFlow } from '../../src/domain/compite/market';

const edges: Edge[] = [
  ['r1', 's-dif'],
  ['r2', 's-lean'],
  ['r3', 's-dif'],
  ['s-dif', 'c-a'],
  ['s-dif', 'c-b'],
  ['s-lean', 'c-c'],
];

describe('enlaces de riesgos y estrategia', () => {
  it('un riesgo ilumina su estrategia y las recomendaciones de esa estrategia', () => {
    expect([...linkedNodes(edges, 'r1')].sort()).toEqual(['c-a', 'c-b', 'r1', 's-dif']);
  });

  it('una estrategia ilumina sus riesgos y sus recomendaciones', () => {
    expect([...linkedNodes(edges, 's-dif')].sort()).toEqual(['c-a', 'c-b', 'r1', 'r3', 's-dif']);
  });

  it('una recomendación ilumina su estrategia, sus riesgos y sus hermanas', () => {
    expect([...linkedNodes(edges, 'c-a')].sort()).toEqual(['c-a', 'c-b', 'r1', 'r3', 's-dif']);
    expect([...linkedNodes(edges, 'c-c')].sort()).toEqual(['c-c', 'r2', 's-lean']);
  });

  it('con un análisis real, cada riesgo y cada recomendación tienen su estrategia', () => {
    const flow = buildFlow(
      analyze({ name: 'Tienda', text: 'Tienda online de ropa para niños con envíos en 24 h.', budget: 3000 }),
    );
    const all = chainEdges(flow.chain);
    const strategies = new Set(flow.chain.strats.map((s) => strategyNode(s.id)));
    for (const r of flow.chain.risks)
      expect(strategies.has(all.find(([a]) => a === r.id)?.[1] ?? '')).toBe(true);
    for (const r of flow.chain.recs)
      expect(all.some(([a, b]) => b === recNode(r.id) && strategies.has(a))).toBe(true);
  });
});
