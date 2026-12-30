/**
 * La forma de las galaxias de los agentes: dónde va cada punto de su disco. La de Astro tiene brazos; la de Orión,
 * anillos, como los de su planeta. Funciones puras.
 */
import { KIND, gauss, put, random, share, type Vec3 } from './shapes';

/** Del centro al borde del disco. */
export const GALAXY_RADIUS = 3.3;
/** Lo que gira por segundo, en radianes. */
export const GALAXY_SPIN = 0.035;
export const ARMS = 3;
export const CURL = 2.3;

export type GalaxyKind = 'brazos' | 'anillos';
/** Los anillos de Orión: a qué distancia del centro (de 0 a 1), lo anchos que son y qué parte de las estrellas llevan. */
export const RINGS = [
  { at: 0.42, wide: 0.06, part: 0.36 },
  { at: 0.63, wide: 0.045, part: 0.26 },
  { at: 0.84, wide: 0.055, part: 0.17 },
] as const;

/** Un punto de los anillos, o del centro si no le toca ninguno. */
export function onRings(rnd: () => number): Vec3 {
  let pick = rnd();
  const ring = RINGS.find(({ part }) => (pick -= part) < 0);
  const r = ring ? ring.at + gauss(rnd) * ring.wide : 0.05 + 0.2 * -Math.log(1 - rnd() * 0.96);
  const a = rnd() * Math.PI * 2;
  const far = r * GALAXY_RADIUS;
  return [Math.cos(a) * far, gauss(rnd) * (0.03 + 0.2 * Math.exp(-r * 9)), Math.sin(a) * far];
}

/** Un punto del disco, siguiendo los brazos. */
export function onDisc(rnd: () => number): Vec3 {
  // Cada vez menos hacia fuera, sin un borde que se note.
  const r = Math.min(1.25, 0.04 + 0.42 * -Math.log(1 - rnd() * 0.96));
  const loose = rnd() < 0.45 ? 2.2 : 0.2 + 0.5 * rnd();
  const a = -Math.log(r + 0.05) * CURL + (Math.floor(rnd() * ARMS) * Math.PI * 2) / ARMS + gauss(rnd) * loose;
  const far = r * GALAXY_RADIUS;
  return [Math.cos(a) * far, gauss(rnd) * (0.05 + 0.2 * Math.exp(-r * 9)), Math.sin(a) * far];
}

/** Las partículas del motor cuando forman la galaxia: casi todas en el disco y algunas flotando alrededor. */
export function buildGalaxy(count: number, kind: GalaxyKind = 'brazos'): Float32Array {
  const out = new Float32Array(count * 4);
  const rnd = random(61);
  const inside = kind === 'anillos' ? onRings : onDisc;
  for (let i = 0; i < count; i++) {
    if (share(i) < 0.94) {
      put(out, i, inside(rnd), KIND.disc);
      continue;
    }
    const a = rnd() * Math.PI * 2;
    const r = 0.8 + 3.4 * rnd();
    put(out, i, [Math.cos(a) * r, gauss(rnd) * 1.4, Math.sin(a) * r], KIND.disc);
  }
  return out;
}
