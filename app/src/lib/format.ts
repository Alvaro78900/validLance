/** Fecha corta en español, p. ej. «16 dic 2026, 10:05». */
export function formatDateTime(iso: string, locale = 'es-ES', timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    ...(timeZone === undefined ? {} : { timeZone }),
  }).format(date);
}

/** «1 dato» / «3 datos». */
export function plural(count: number, one: string, many: string): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}

const EUROS = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });

/** «2.000 €». */
export function formatEuros(value: number): string {
  return `${EUROS.format(Math.round(value))} €`;
}
