/**
 * Decidir tu precio y tu público: un precio a partir de tus costes y el «por qué» de cada decisión
 * (`compite.why`). El precio y el público se guardan donde ya estaban. Funciones puras.
 */
import type { PanelObject } from '../../classic/panel';
import { recordAt, textAt } from '../../classic/state';
import { cleanPrice } from './decisions';

export type Decision = 'price' | 'audience';

/** Razones para elegir con un toque (puedes cambiarlas o escribir la tuya). */
export const REASONS: Readonly<Record<Decision, readonly string[]>> = {
  price: [
    'Cubre mis costes y me deja margen',
    'Está en línea con lo que cobra mi competencia',
    'Ofrezco más que la competencia y lo vale',
    'Quiero entrar barato para conseguir los primeros clientes',
  ],
  audience: [
    'Son quienes más sufren el problema',
    'Son el perfil que la competencia atiende peor',
    'Sé cómo llegar hasta ellos',
    'Pueden pagar y deciden rápido',
  ],
};

export const whyOf = (panel: PanelObject | null, decision: Decision): string =>
  panel ? textAt(recordAt(recordAt(panel, 'compite'), 'why'), decision) : '';

export function withWhy(panel: PanelObject, decision: Decision, text: string): PanelObject {
  const compite = recordAt(panel, 'compite');
  return {
    ...panel,
    compite: { ...compite, why: { ...recordAt(compite, 'why'), [decision]: text.slice(0, 200) } },
  };
}

/**
 * Precio a partir de lo que te cuesta cada venta y el margen que quieres sobre el precio (0 a 90 %).
 * No incluye impuestos. `null` si faltan datos.
 */
export function priceFromCost(cost: string, margin: string): number | null {
  const c = cleanPrice(cost);
  const m = Number(margin.replace(',', '.'));
  if (c === null || margin.trim() === '' || !Number.isFinite(m) || m < 0 || m > 90) return null;
  return Math.round((c / (1 - m / 100)) * 100) / 100;
}
