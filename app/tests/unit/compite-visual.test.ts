import { describe, expect, it } from 'vitest';
import { rivalData, rivalGroups } from '../../src/domain/compite/rivalMap';
import { diskInverse } from '../../src/engine/bodies';
import { ME_GROUP, buildClusters, clusterNodes, clusterSpots } from '../../src/engine/clusters';
import { KIND } from '../../src/engine/shapes';
import {
  ARMS,
  CORE,
  buildSpace,
  energyMove,
  orbRadius,
  spiralMove,
  starsInScene,
} from '../../src/engine/space';

const kinds = (shape: Float32Array): readonly number[] => Array.from(shape.filter((_, i) => i % 4 === 3));
const at = (shape: Float32Array, i: number) =>
  [shape[i * 4] ?? 0, shape[i * 4 + 1] ?? 0, shape[i * 4 + 2] ?? 0] as const;

describe('la capa de energía y la espiral', () => {
  const stage = { x: 10, y: 60, width: 360, height: 340 };
  const stars = [
    { x: 60, y: 200, r: 43 },
    { x: 320, y: 200, r: 43 },
  ];

  it('cerrada, solo hay capa y polvo: todavía no han salido las estrellas', () => {
    const shape = buildSpace(4000, false, []);
    expect(new Set(kinds(shape))).toEqual(new Set([KIND.dust, KIND.energy]));
    kinds(shape).forEach((k, i) => {
      if (k === KIND.energy) expect(Math.hypot(...at(shape, i))).toBeLessThan(1.5);
    });
  });

  it('abierta, la capa se queda pequeña en el centro y salen los brazos y las dos estrellas', () => {
    const placed = starsInScene({ phase: 'abierta', stage, stars });
    const shape = buildSpace(4000, true, placed);
    expect(new Set(kinds(shape))).toEqual(
      new Set([KIND.dust, KIND.energy, KIND.spiral, KIND.violet, KIND.ember]),
    );
    expect(shape.every(Number.isFinite)).toBe(true);
    kinds(shape).forEach((k, i) => {
      const [x, y, z] = at(shape, i);
      if (k === KIND.energy) expect(Math.hypot(x, y, z)).toBeLessThan(CORE * 1.5);
      if (k === KIND.spiral) expect(Math.hypot(x, y)).toBeLessThan(ARMS * 1.2);
      // El morado, solo a la izquierda (Público); el rojo, a la derecha (Precio).
      if (k === KIND.violet) expect(x).toBeLessThan(0);
      if (k === KIND.ember) expect(x).toBeGreaterThan(0);
    });
  });

  it('las estrellas caen donde está su botón', () => {
    const [left, right] = starsInScene({ phase: 'abierta', stage, stars });
    const unit = orbRadius(stage.width, stage.height);
    expect(left).toEqual({ x: -130 / unit, y: 30 / unit, r: 43 / unit });
    expect(right?.x).toBeCloseTo(130 / unit);
  });

  it('las corrientes no deshacen la capa ni la espiral', () => {
    for (const flow of [0, 3, 40]) {
      const r = Math.hypot(...energyMove([0.6, 0, 0.8], flow));
      expect(Math.abs(r - 1)).toBeLessThan(0.05);
      expect(Math.hypot(...spiralMove([0.9, 0.3, 0], flow))).toBeCloseTo(Math.hypot(0.9, 0.3), 2);
    }
  });

  it('la nube y las partículas de la espiral se ven con la misma inclinación', () => {
    const flat = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const [a, b, c, d] = diskInverse(flat);
    const [x, y] = spiralMove([0.5, -0.8, 0], 0);
    // Va por columnas, como lo lee el dibujo.
    expect(a * x + c * y).toBeCloseTo(0.5, 2);
    expect(b * x + d * y).toBeCloseTo(-0.8, 2);
  });
});

describe('los competidores como grupos de puntos', () => {
  it('de 1 a 10 competidores, cada uno tiene su sitio y ninguno tapa a «Tú»', () => {
    for (let n = 1; n <= 10; n++) {
      const spots = clusterSpots(n);
      expect(spots).toHaveLength(n);
      spots.forEach(([x, y], i) => {
        expect(Math.hypot(x, y)).toBeGreaterThan(0.9);
        for (const [x2, y2] of spots.slice(i + 1)) expect(Math.hypot(x - x2, y - y2)).toBeGreaterThan(0.6);
      });
    }
    expect(clusterSpots(0)).toEqual([]);
  });

  const panel = {
    compite: {
      sheet: [
        { id: 'a', name: 'Tostador Uno', price: 24, good: 'Buen café' },
        { id: 'b', name: 'Máquinas Dos' },
      ],
    },
  };

  it('cada punto es un dato apuntado: lo que falta no se dibuja', () => {
    const groups = rivalGroups(panel);
    expect(groups.map((g) => g.name)).toEqual(['Tostador Uno', 'Máquinas Dos']);
    expect(groups[0]?.facts.map((f) => [f.name, f.value.replace(/\s/g, ' ')])).toEqual([
      ['Precio', '24 €'],
      ['Hace bien', 'Buen café'],
    ]);
    expect(groups[1]?.facts).toEqual([]);
    const data = rivalData(groups);
    // Tú, dos competidores y dos datos; cada uno unido a lo suyo.
    expect(data.nodes).toHaveLength(5);
    expect(data.links).toHaveLength(4);
    expect(new Set(data.nodes.map((n) => n.id)).size).toBe(5);
  });

  it('los datos rodean a su competidor y la nube está a su alrededor', () => {
    const data = rivalData(rivalGroups(panel));
    const spots = clusterNodes(data, 2, 1.5);
    expect(spots[0]?.[0]).toBe(0);
    const core = spots[data.nodes.findIndex((n) => n.id === 'a')] ?? [0, 0, 0];
    data.nodes.forEach((n, i) => {
      const p = spots[i] ?? [0, 0, 0];
      if (n.group === 1) expect(Math.hypot(p[0] - core[0], p[1] - core[1])).toBeLessThan(0.4);
      if (n.group !== ME_GROUP) expect(Math.abs(p[0])).toBeLessThan(2);
    });
    const shape = buildClusters(3000, data, spots);
    expect(shape.every(Number.isFinite)).toBe(true);
    // Tres grupos, cada uno con el 7 % de las partículas.
    expect(kinds(shape).filter((k) => k === KIND.halo).length / 3000).toBeCloseTo(0.21, 1);
  });

  it('sin competidores no hay nada inventado: solo tú', () => {
    expect(rivalData(rivalGroups(null)).nodes).toHaveLength(1);
  });
});
