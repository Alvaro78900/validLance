import { describe, expect, it } from 'vitest';
import { GALAXY_RADIUS, RINGS, buildGalaxy } from '../../src/engine/disc';
import { snapshot } from '../../src/engine/morph';
import { ROAD_TAIL, STOPS, buildRoad, roadAt, roadDone, roadMove, type Road } from '../../src/engine/road';
import { KIND } from '../../src/engine/shapes';

const road: Road = [
  [-4, 0, 0],
  [-2, 1, 0],
  [0, -1, 0],
  [2, 0.5, 0],
  [4, 0, 0],
];
/** En qué punto del camino (0 a 1) está cada parada. */
const stopAt = (n: number): number => (n + ROAD_TAIL) / (STOPS - 1 + ROAD_TAIL * 2);

const state = (to: Float32Array, time: number) => ({
  from: to,
  to,
  seeds: new Float32Array(to.length / 4),
  mix: 1,
  angle: 0,
  axis: [0, 1, 0] as const,
  burst: 0,
  time,
  road,
});

describe('el camino de Ruta', () => {
  it('pasa justo por las cinco paradas', () => {
    road.forEach((stop, n) => {
      roadAt(road, stopAt(n)).forEach((value, axis) => {
        expect(value).toBeCloseTo(stop[axis] ?? 0, 5);
      });
    });
  });

  it('no da saltos entre un tramo y el siguiente', () => {
    for (let t = 0; t < 1; t += 0.002) {
      const [a, b] = [roadAt(road, t), roadAt(road, t + 0.002)];
      expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeLessThan(0.06);
    }
  });

  it('lo hecho ilumina desde la primera parada hasta la última', () => {
    expect(roadDone(0)).toBeCloseTo(stopAt(0));
    expect(roadDone(1)).toBeCloseTo(stopAt(STOPS - 1));
  });

  it('sus luces avanzan, y el viaje entre escenas las recoge donde están', () => {
    const shape = buildRoad(400);
    expect(shape.every(Number.isFinite)).toBe(true);
    const now = snapshot(state(shape, 7));
    let checked = 0;
    for (let i = 0; i < 400; i++) {
      if (shape[i * 4 + 3] !== KIND.flow) continue;
      const start = [shape[i * 4] ?? 0, shape[i * 4 + 1] ?? 0, shape[i * 4 + 2] ?? 0] as const;
      const [x, y] = roadMove([...start], road, 7);
      expect(now[i * 4]).toBeCloseTo(x, 4);
      expect(now[i * 4 + 1]).toBeCloseTo(y, 4);
      checked++;
    }
    expect(checked).toBeGreaterThan(200);
  });
});

describe('la galaxia de Orión', () => {
  it('es de anillos: casi todas sus estrellas están en uno', () => {
    const shape = buildGalaxy(2000, 'anillos');
    let inside = 0;
    for (let i = 0; i < 2000; i++) {
      const r = Math.hypot(shape[i * 4] ?? 0, shape[i * 4 + 2] ?? 0) / GALAXY_RADIUS;
      if (RINGS.some(({ at, wide }) => Math.abs(r - at) < wide * 2.5)) inside++;
    }
    expect(inside / 2000).toBeGreaterThan(0.7);
    expect(shape).not.toEqual(buildGalaxy(2000));
  });
});

describe('la galaxia de Astro', () => {
  it('sus estrellas giran sin alejarse del centro', () => {
    const shape = buildGalaxy(500);
    const [now, later] = [snapshot(state(shape, 0)), snapshot(state(shape, 20))];
    const far = (s: Float32Array, i: number): number => Math.hypot(s[i * 4] ?? 0, s[i * 4 + 2] ?? 0);
    let moved = 0;
    for (let i = 0; i < 500; i++) {
      if (shape[i * 4 + 3] !== KIND.disc) continue;
      expect(far(later, i)).toBeCloseTo(far(now, i), 3);
      if (Math.abs((later[i * 4] ?? 0) - (now[i * 4] ?? 0)) > 0.01) moved++;
    }
    expect(moved).toBeGreaterThan(200);
    // Al salir conservan su aspecto de estrella: si no, todas juntas darían un fogonazo.
    expect(later.filter((k, i) => i % 4 === 3 && k !== KIND.star)).toHaveLength(0);
    expect(GALAXY_RADIUS).toBeGreaterThan(2);
  });
});
