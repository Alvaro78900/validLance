import { describe, expect, it } from 'vitest';
import type { PanelObject } from '../../src/classic/panel';
import { neighbours, projectGraph, searchGraph } from '../../src/domain/project/graph';
import { nextStep } from '../../src/domain/project/journey';
import { layoutNodes, type UniverseData } from '../../src/engine/layout';

const rival = (id: string, name: string, price: number | null, good = '') => ({ id, name, price, good });
const PANEL: PanelObject = {
  ver: 5,
  mdl: { id: 'saas' },
  idea: { name: 'Café en bici', pitch: 'Café repartido en bici a oficinas' },
  me: {
    v: 1,
    name: 'Lucía',
    occ: 'est',
    res: ['nov'],
    goal: 'extra',
    hours: 6,
    when: [],
    cap: 'c1',
    done: 1,
  },
  compite: {
    ran: { at: 1 },
    sheet: [rival('a', 'Panadería Ñandú', 24, 'Buen café'), rival('b', 'Otro', null)],
  },
  valida: { res: { V: 1200, R: 12, E: 0 } },
  lanza: { biz: 'autonomo', status: {} },
};

describe('el universo de tu proyecto', () => {
  it('vacío: nada encendido, sin competidores ni cifras inventadas', () => {
    for (const panel of [null, { ver: 5, idea: { name: '', pitch: '' } }]) {
      const { nodes } = projectGraph(panel);
      expect(nodes.filter((n) => n.lit)).toEqual([]);
      expect(nodes.some((n) => ['Competidor', 'Resultado', 'Trámite'].includes(n.kind))).toBe(false);
      expect(nodes.some((n) => n.zone === 'informacion')).toBe(false);
    }
  });

  it('cada punto sale de un dato tuyo, con un nombre y un sitio al que ir', () => {
    const { nodes } = projectGraph(PANEL);
    expect(new Set(nodes.map((n) => n.id)).size).toBe(nodes.length);
    expect(nodes.every((n) => n.label.trim() && n.button)).toBe(true);
    expect(nodes.filter((n) => n.kind === 'Resultado').map((n) => n.label)).toEqual([
      `${(1200).toLocaleString('es-ES')} visitas`,
      '12 registros',
    ]);
    expect(nodes.filter((n) => n.kind === 'Competidor')).toHaveLength(2);
    expect(nodes.some((n) => n.kind === 'Trámite')).toBe(true);
  });

  it('las líneas unen puntos que existen y solo relaciones que hay', () => {
    const graph = projectGraph(PANEL);
    const ids = new Set(graph.nodes.map((n) => n.id));
    for (const [a, b] of graph.links) {
      expect(ids.has(a) && ids.has(b)).toBe(true);
      expect(a).not.toBe(b);
    }
    expect(
      neighbours(graph, 'rival-a')
        .map((n) => n.label)
        .sort(),
    ).toEqual(['Competidores', 'Opiniones', 'Precio']);
    // Sin precio ni opinión apuntados, solo está en la lista de competidores.
    expect(neighbours(graph, 'rival-b').map((n) => n.label)).toEqual(['Competidores']);
  });

  it('un único punto es «Tu siguiente paso», el mismo del botón', () => {
    const graph = projectGraph(PANEL);
    const next = graph.nodes.filter((n) => n.next);
    expect(next).toHaveLength(1);
    const { title } = nextStep(PANEL, '');
    if (next[0]?.kind.startsWith('Tarea')) expect(next[0].label).toBe(title);
    expect(projectGraph(null).nodes.filter((n) => n.next).length).toBeLessThanOrEqual(1);
  });

  it('busca sin tildes, en cualquier orden, y dice que no cuando no hay', () => {
    const graph = projectGraph(PANEL);
    expect(searchGraph(graph, 'nandu PANADERIA').map((n) => n.id)).toEqual(['rival-a']);
    expect(searchGraph(graph, 'zzz')).toEqual([]);
    expect(searchGraph(graph, '  ')).toHaveLength(graph.nodes.length);
  });
});

describe('el sitio de cada punto', () => {
  const { nodes, links } = projectGraph(PANEL);
  const zones = ['validacion', 'competencia', 'informacion', 'organizacion'];
  const data: UniverseData = {
    nodes: nodes.map((n) => ({ id: n.id, group: zones.indexOf(n.zone), lit: n.lit, next: !!n.next })),
    links,
  };
  const places = layoutNodes(data, 2.35, 2.6, [0.2, 2]);

  it('siempre el mismo, cada zona en su esquina y dentro de la pantalla', () => {
    expect(layoutNodes(data, 2.35, 2.6, [0.2, 2])).toEqual(places);
    places.forEach(([x, y, z], i) => {
      const group = data.nodes[i]?.group ?? 0;
      expect(Math.sign(x)).toBe(group < 2 ? -1 : 1);
      expect(Math.sign(y)).toBe(group % 2 ? -1 : 1);
      expect(Math.abs(x)).toBeLessThanOrEqual(2.35);
      expect(Math.abs(y)).toBeLessThanOrEqual(2.6);
      expect(Number.isFinite(z)).toBe(true);
      // El hueco del nombre de la zona queda libre.
      if (Math.abs(x) > 0.2) expect(Math.abs(y)).toBeLessThanOrEqual(2);
    });
  });

  it('no hay dos puntos encima', () => {
    places.forEach((a, i) => {
      for (const b of places.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(0.04);
    });
  });

  it('sin puntos no falla', () => {
    expect(layoutNodes({ nodes: [], links: [] }, 2, 2)).toEqual([]);
  });
});
