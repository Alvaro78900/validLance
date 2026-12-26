/** El cielo del fondo: estrellas sueltas y constelaciones de verdad, muy tenues. */
import { random } from './shapes';

interface Constellation {
  readonly name: string;
  /** Centro en la pantalla (−1 a 1) y tamaño. */
  readonly at: readonly [number, number];
  readonly size: number;
  readonly stars: readonly (readonly [number, number])[];
  readonly lines: readonly (readonly [number, number])[];
}

/** Siluetas aproximadas de constelaciones reales. */
export const CONSTELLATIONS: readonly Constellation[] = [
  {
    name: 'Casiopea',
    at: [-0.55, 0.8],
    size: 0.3,
    stars: [
      [-1, 0.25],
      [-0.5, -0.35],
      [0, 0.1],
      [0.45, -0.4],
      [1, 0.35],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  {
    name: 'Osa Mayor',
    at: [0.5, 0.74],
    size: 0.4,
    stars: [
      [-1, 0.35],
      [-0.6, 0.4],
      [-0.25, 0.2],
      [0.1, 0.05],
      [0.2, -0.4],
      [0.8, -0.35],
      [0.9, 0.15],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ],
  },
  {
    name: 'Orión',
    at: [0.66, -0.3],
    size: 0.3,
    stars: [
      [-0.5, 0.9],
      [0.45, 0.75],
      [-0.18, 0.02],
      [0, 0.08],
      [0.18, 0.14],
      [-0.4, -0.85],
      [0.55, -0.75],
    ],
    lines: [
      [0, 1],
      [0, 2],
      [1, 4],
      [2, 3],
      [3, 4],
      [2, 5],
      [4, 6],
      [5, 6],
    ],
  },
  {
    name: 'Lira',
    at: [-0.72, -0.18],
    size: 0.2,
    stars: [
      [0.1, 1],
      [-0.2, 0.5],
      [0.3, 0.45],
      [-0.05, -0.8],
      [0.45, -0.85],
    ],
    lines: [
      [0, 1],
      [0, 2],
      [1, 2],
      [1, 3],
      [2, 4],
      [3, 4],
    ],
  },
];

export interface Sky {
  /** x, y (−1 a 1 en la pantalla), tamaño, brillo. */
  readonly stars: Float32Array;
  /** x, y de cada extremo. */
  readonly lines: Float32Array;
}

/** Coloca el cielo según la forma de la pantalla, para que las constelaciones no se estiren. */
export function buildSky(count: number, aspect: number): Sky {
  const rnd = random(21);
  const stars: number[] = [];
  const lines: number[] = [];
  const sx = aspect < 1 ? 1 : 1 / aspect;
  const sy = aspect < 1 ? aspect : 1;
  for (const c of CONSTELLATIONS) {
    const place = ([x, y]: readonly [number, number]): readonly [number, number] => [
      c.at[0] + x * c.size * sx,
      c.at[1] + y * c.size * sy,
    ];
    for (const s of c.stars) stars.push(...place(s), 2.6, 0.75);
    for (const [a, b] of c.lines) {
      const from = c.stars[a];
      const to = c.stars[b];
      if (from && to) lines.push(...place(from), ...place(to));
    }
  }
  while (stars.length < count * 4) {
    const bright = Math.pow(rnd(), 5);
    stars.push(rnd() * 2 - 1, rnd() * 2 - 1, 0.9 + bright * 1.6, 0.16 + bright * 0.7);
  }
  return { stars: new Float32Array(stars), lines: new Float32Array(lines) };
}
