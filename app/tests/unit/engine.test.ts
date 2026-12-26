import { describe, expect, it } from 'vitest';
import { delay, localProgress, snapshot, spin } from '../../src/engine/morph';
import { Governor, LEVELS, guessLevel } from '../../src/engine/quality';
import {
  KIND,
  buildShape,
  orbitAxes,
  random,
  rockTriangles,
  swirlAngle,
  vTriangles,
} from '../../src/engine/shapes';
import { buildSky } from '../../src/engine/sky';

const count = (shape: Float32Array, kind: number): number =>
  shape.filter((_, i) => i % 4 === 3).filter((k) => k === kind).length;

describe('formas de partículas', () => {
  it('la misma semilla da la misma forma', () => {
    expect(buildShape('inicio', 200)).toEqual(buildShape('inicio', 200));
  });

  it('Inicio reparte partículas entre la V, su borde, la órbita y el polvo', () => {
    const shape = buildShape('inicio', 6000);
    for (const kind of [KIND.dust, KIND.spark, KIND.face, KIND.edge, KIND.orbit])
      expect(count(shape, kind) / 6000).toBeGreaterThan(0.04);
    expect(shape.every(Number.isFinite)).toBe(true);
  });

  it('con menos partículas la forma es la misma: cualquier trozo lleva el mismo reparto', () => {
    const shape = buildShape('inicio', 40_000);
    const part = shape.slice(0, 6000 * 4);
    expect(Math.abs(count(part, KIND.orbit) / 6000 - count(shape, KIND.orbit) / 40_000)).toBeLessThan(0.01);
  });

  it('en Tu proyecto, el polvo gira alrededor del agujero negro sin alejarse, más deprisa cuanto más cerca', () => {
    const to = buildShape('agujero', 600);
    expect(count(to, KIND.swirl)).toBe(600);
    const state = {
      from: to,
      to,
      seeds: new Float32Array(600),
      mix: 1,
      angle: 0,
      axis: orbitAxes().n,
      burst: 0,
    };
    const [now, later] = [snapshot({ ...state, time: 0 }), snapshot({ ...state, time: 3 })];
    const far = (shape: Float32Array, i: number) => Math.hypot(shape[i * 4] ?? 0, shape[i * 4 + 2] ?? 0);
    for (let i = 0; i < 600; i++) expect(far(later, i)).toBeCloseTo(far(now, i), 4);
    expect(swirlAngle(0.8, 0, 1)).toBeGreaterThan(swirlAngle(2, 0, 1));
  });

  it('la V y las piedras son triángulos completos', () => {
    expect(vTriangles()).toHaveLength((8 + 24) * 3);
    expect(rockTriangles()).toHaveLength(20 * 3);
  });
});

describe('viaje entre formas', () => {
  const total = 300;
  const from = buildShape('dispersas', total);
  const to = buildShape('inicio', total);
  const seeds = Float32Array.from({ length: total }, random(1));
  const at = (mix: number, burst = 0) =>
    snapshot({ from, to, seeds, mix, angle: 0, axis: orbitAxes().n, burst, time: 0 });
  const gap = (a: Float32Array, b: Float32Array): number =>
    Math.max(...a.map((v, i) => (i % 4 === 3 ? 0 : Math.abs(v - (b[i] ?? 0)))));

  it('empieza en una forma y termina en la otra', () => {
    expect(gap(at(0), from)).toBeLessThan(1e-5);
    expect(gap(at(1), to)).toBeLessThan(1e-5);
    expect(localProgress(0, 1)).toBe(0);
    expect(localProgress(1, 1)).toBeCloseTo(1);
  });

  it('cambiar a mitad de camino no da saltos', () => {
    const half = at(0.5);
    const next = snapshot({
      from: half,
      to: from,
      seeds,
      mix: 0,
      angle: 0,
      axis: orbitAxes().n,
      burst: 0,
      time: 0,
    });
    expect(gap(next, half)).toBeLessThan(1e-5);
  });

  it('el contorno llega antes que la cara', () => {
    expect(delay(1, KIND.edge)).toBeLessThan(delay(0, KIND.face));
  });

  it('al encenderse solo saltan las chispas, y nunca demasiado lejos', () => {
    const [still, open] = [at(1), at(1, 1)];
    for (let i = 0; i < total * 4; i += 4) {
      const far = Math.hypot(...[0, 1, 2].map((k) => (open[i + k] ?? 0) - (still[i + k] ?? 0)));
      if (to[i + 3] === KIND.spark) expect(far).toBeGreaterThan(0);
      else expect(far).toBe(0);
      expect(far).toBeLessThan(1.6);
    }
  });

  it('girar conserva la distancia al centro', () => {
    const p = spin([1, 2, 3], orbitAxes().n, 1.2);
    expect(Math.hypot(...p)).toBeCloseTo(Math.hypot(1, 2, 3));
  });
});

describe('niveles de calidad', () => {
  it('empieza según el aparato', () => {
    expect(guessLevel({ cores: 8, memory: 8, saveData: false })).toBe('alto');
    expect(guessLevel({ cores: 6, memory: undefined, saveData: false })).toBe('alto');
    expect(guessLevel({ cores: 8, memory: 4, saveData: false })).toBe('medio');
    expect(guessLevel({ cores: 2, memory: 4, saveData: false })).toBe('ligero');
    expect(guessLevel({ cores: 8, memory: 8, saveData: true })).toBe('ligero');
  });

  const run = (g: Governor, ms: number, seconds: number) => {
    for (let t = 0; t < seconds * 1000; t += ms) {
      const next = g.frame(ms);
      if (next) return next;
    }
    return null;
  };

  it('si va fluido, no cambia; si va lento un segundo, baja un nivel', () => {
    const g = new Governor('alto');
    expect(run(g, 16.7, 5)).toBeNull();
    expect(g.fps).toBe(60);
    expect(run(new Governor('alto'), 33, 3)).toBe('medio');
    expect(run(new Governor('medio'), 33, 3)).toBe('ligero');
    expect(run(new Governor('ligero'), 33, 5)).toBeNull();
    expect(run(new Governor('ligero'), 80, 5)).toBe('fijo');
  });

  it('un aparato lentísimo también baja, y un tirón suelto no', () => {
    expect(run(new Governor('alto'), 400, 5)).toBe('medio');
    const g = new Governor('alto');
    expect(run(g, 16.7, 1)).toBeNull();
    expect(g.frame(700)).toBeNull();
    expect(run(g, 16.7, 2)).toBeNull();
  });

  it('una pausa suelta (cambiar de aplicación) no cuenta como lentitud', () => {
    const g = new Governor('alto');
    expect(run(g, 16.7, 1)).toBeNull();
    for (let i = 0; i < 10; i++) expect(g.frame(3000)).toBeNull();
    expect(run(g, 16.7, 2)).toBeNull();
  });

  it('cada nivel dibuja menos que el anterior', () => {
    expect(LEVELS.alto.particles).toBeGreaterThan(LEVELS.medio.particles);
    expect(LEVELS.medio.particles).toBeGreaterThan(LEVELS.ligero.particles);
  });
});

describe('cielo', () => {
  it('lleva las estrellas pedidas y constelaciones que caben en la pantalla', () => {
    for (const aspect of [0.46, 1.6]) {
      const sky = buildSky(280, aspect);
      expect(sky.stars).toHaveLength(280 * 4);
      expect(Math.max(...sky.lines.map(Math.abs))).toBeLessThanOrEqual(1);
    }
  });
});
