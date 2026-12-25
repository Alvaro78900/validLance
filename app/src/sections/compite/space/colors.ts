/** Los colores de las dos estrellas (aparte, para que los dibujos se carguen después). */
export type Rgb = readonly [number, number, number];

export interface SunColors {
  readonly dark: Rgb;
  readonly mid: Rgb;
  readonly hot: Rgb;
}

/** Morado oscuro (solo Público) y rojo oscuro (Precio). */
export const PURPLE: SunColors = { dark: [0.16, 0.02, 0.3], mid: [0.46, 0.12, 0.72], hot: [0.93, 0.7, 1] };
export const RED: SunColors = { dark: [0.24, 0.01, 0.03], mid: [0.72, 0.06, 0.1], hot: [1, 0.66, 0.42] };
