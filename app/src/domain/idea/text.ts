/** Pequeñas ayudas de texto, iguales a las de la versión clásica (para que la lectura de la idea coincida). */

/** Junta los espacios y quita los de los extremos. */
export function clean(value: unknown): string {
  return toText(value).replace(/\s+/g, ' ').trim();
}

/** Minúsculas y sin tildes (no junta espacios). */
export function fold(value: unknown): string {
  return toText(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Primera letra en mayúscula. */
export function capitalize(text: string): string {
  return text && text.charAt(0).toUpperCase() + text.slice(1);
}

/** Recorta a `max` letras sin cortar una palabra por la mitad y añade «…». */
export function shorten(text: string, max: number): string {
  return text.length > max ? text.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : text;
}

export function toText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  return typeof value === 'number' || typeof value === 'boolean' ? String(value) : '';
}
