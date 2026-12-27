/**
 * El cielo del móvil: pocas estrellas, nítidas en cualquier pantalla, y ninguna detrás de un texto. Son
 * siempre las mismas; solo unas pocas parpadean, muy despacio.
 */
type Star = readonly [x: number, y: number, size: number, light: number];

const WIDE: readonly Star[] = [
  [7, 9, 0.97, 0.66],
  [19, 4, 0.72, 0.48],
  [31, 13, 1.23, 0.95],
  [44, 6, 0.72, 0.54],
  [58, 11, 0.85, 0.6],
  [69, 3, 0.72, 0.42],
  [81, 14, 1.1, 0.84],
  [93, 7, 0.85, 0.6],
  [4, 27, 0.85, 0.54],
  [96, 24, 1.23, 0.9],
  [14, 21, 0.72, 0.42],
  [88, 31, 0.72, 0.48],
  [3, 66, 0.97, 0.66],
  [12, 82, 0.72, 0.48],
  [24, 93, 1.1, 0.78],
  [39, 88, 0.72, 0.48],
  [62, 94, 0.85, 0.54],
  [76, 86, 0.72, 0.42],
  [90, 78, 1.1, 0.72],
  [97, 61, 0.72, 0.48],
];
/** En Tu proyecto hay un nombre en cada esquina: las estrellas quedan en medio y a los lados. */
const BETWEEN: readonly Star[] = [
  [47, 4, 0.98, 0.7],
  [56, 9, 0.72, 0.5],
  [43, 13, 0.72, 0.45],
  [4, 34, 0.98, 0.7],
  [11, 41, 0.72, 0.45],
  [96, 33, 1.1, 0.85],
  [89, 40, 0.72, 0.45],
  [3, 58, 0.72, 0.5],
  [12, 66, 0.98, 0.65],
  [97, 60, 0.85, 0.6],
  [87, 67, 0.72, 0.45],
  [57, 80, 0.72, 0.4],
];
/** El cielo de Agentes: muchas más, sin tapar el título ni los nombres. Salen siempre en el mismo sitio. */
const FULL: readonly Star[] = Array.from({ length: 150 }, (_, i): Star => {
  const at = (k: number): number => (((i + 1) * k) % 1) + 0;
  const big = at(0.7548776662) ** 5;
  return [at(0.6180339887) * 100, at(0.4142135623) * 46, 0.5 + 0.95 * big, 0.38 + 0.6 * at(0.2360679775)];
}).filter(([x, y]) => !(y < 17 && x > 20 && x < 80) && !(y > 38 && x > 12 && x < 88));
const TWINKLE: ReadonlySet<number> = new Set([2, 5, 9, 14]);

interface SkyProps {
  /** Entre los nombres de Tu proyecto. */
  readonly between?: boolean;
  /** Lleno de estrellas (Agentes). */
  readonly full?: boolean;
}

export function Sky({ between = false, full = false }: SkyProps) {
  return (
    <svg class="sky" aria-hidden="true">
      {(full ? FULL : between ? BETWEEN : WIDE).map(([x, y, size, light], i) => (
        <circle
          key={`${String(x)}-${String(y)}`}
          cx={`${String(x)}%`}
          cy={`${String(y)}%`}
          r={size}
          opacity={light}
          class={TWINKLE.has(i) ? 'sky-twinkle' : undefined}
        />
      ))}
    </svg>
  );
}
