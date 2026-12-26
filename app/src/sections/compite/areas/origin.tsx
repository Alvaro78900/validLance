/** La etiqueta de cada dato: «Dato real · fuente · fecha», «Lo has escrito tú» o «Sin dato». */
import type { FieldSource } from '../../../domain/compite/myRivals';
import { ExternalLink } from '../common';

export function Origin({
  src,
  value,
  hint,
}: {
  readonly src?: FieldSource | undefined;
  readonly value: string;
  /** Cómo conseguirlo si falta. */
  readonly hint?: string;
}) {
  if (src)
    return (
      <p class="cs-src">
        <span class="cs-tag cs-tag--real">Dato real</span> · <ExternalLink href={src.u}>{src.n}</ExternalLink>{' '}
        · {src.date}
      </p>
    );
  if (value)
    return (
      <p class="cs-src">
        <span class="cs-tag">Lo has escrito tú</span>
      </p>
    );
  return hint ? (
    <p class="cs-src">
      <span class="cs-tag cs-tag--none">Sin dato</span> {hint}
    </p>
  ) : null;
}
