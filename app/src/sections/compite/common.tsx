/** Piezas pequeñas que usan varias partes de Compite (para que el detalle pueda descargarse aparte). */
import type { ComponentChildren } from 'preact';
import { Icon } from '../../ui/Icon';

export function ExternalLink({
  href,
  children,
  title,
}: {
  readonly href: string;
  readonly children: ComponentChildren;
  readonly title?: string;
}) {
  return (
    <a class="cp-src" href={href} target="_blank" rel="noopener noreferrer" title={title}>
      {children}
      <Icon name="external" size={12} />
      <span class="sr-only">(se abre en otra pestaña)</span>
    </a>
  );
}

/** Aviso del final: es una simulación (`B()` de la clásica). */
export function SimulationNote() {
  return (
    <p class="cp-note">
      <Icon name="alert" size={18} />
      <span>
        <b>Simulación con datos de mercado.</b> Mezcla cifras publicadas (con enlace) y estimaciones
        (marcadas). No sustituye un estudio de mercado ni asesoramiento legal, fiscal o financiero. Para
        confirmar la demanda, valida con clientes reales: usa Valida y Genera.
      </span>
    </p>
  );
}
