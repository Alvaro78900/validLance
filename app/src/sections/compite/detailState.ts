/** Qué tarjetas del «Detalle por áreas» están abiertas (aparte, para no cargar las tarjetas con la pantalla). */

export type CardId = 'mkt' | 'real' | 'eco' | 'est' | 'chain' | 'plan' | 'src';
export type OpenCards = Readonly<Partial<Record<CardId, true>>>;

/** Al analizar, como en la clásica, solo queda abierta «Competidores reales». */
export const DEFAULT_OPEN: OpenCards = { real: true };

export const CARD_IDS: readonly CardId[] = ['mkt', 'real', 'eco', 'est', 'chain', 'plan', 'src'];
export const allOpen = (open: OpenCards): boolean => CARD_IDS.every((id) => open[id]);

/** Lo que pasa al tocar una tarjeta: abrirla (cerrando las demás si no está todo abierto) o cerrarla. */
export function toggleCard(open: OpenCards, id: CardId): OpenCards {
  if (open[id]) return Object.fromEntries(Object.entries(open).filter(([key]) => key !== id));
  return allOpen(open) ? open : { [id]: true };
}
