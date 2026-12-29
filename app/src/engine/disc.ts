/** La forma de la galaxia de Astro: dónde va cada punto de su disco. Funciones puras. */
import { KIND, gauss, put, random, share, type Vec3 } from './shapes';

/** Del centro al borde del disco. */
export const GALAXY_RADIUS = 3.3;
/** Lo que gira por segundo, en radianes. */
export const GALAXY_SPIN = 0.035;
export const ARMS = 3;
export const CURL = 2.3;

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
export function buildGalaxy(count: number): Float32Array {
  const out = new Float32Array(count * 4);
  const rnd = random(61);
  for (let i = 0; i < count; i++) {
    if (share(i) < 0.94) {
      put(out, i, onDisc(rnd), KIND.disc);
      continue;
    }
    const a = rnd() * Math.PI * 2;
    const r = 0.8 + 3.4 * rnd();
    put(out, i, [Math.cos(a) * r, gauss(rnd) * 1.4, Math.sin(a) * r], KIND.disc);
  }
  return out;
}
