/** Ayudas comunes del análisis de Compite (iguales a las de la clásica). */
import { COMPITE } from '../../data/compite.generated';
import type { Dimension } from '../../data/compite.types';

export { formatEuros as eur } from '../../lib/format';

export const DIMS: readonly Dimension[] = ['precio', 'facil', 'personal', 'confianza', 'rapidez'];
export const DIMENSIONS = COMPITE.DIMENSIONS;

export const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));
export const avg = (values: readonly number[]): number =>
  values.reduce((a, b) => a + b, 0) / (values.length || 1);
export const round1 = (value: number): number => Math.round(value * 10) / 10;
/** «2.5» → «2,5», como escribe la clásica los decimales. */
export const comma = (value: number): string => String(value).replace('.', ',');
