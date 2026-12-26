/** Piezas comunes de los apartados: el estado (con forma y texto) y «Qué hacer con esto». */
import type { ComponentChildren } from 'preact';
import type { SectionState } from '../../../domain/compite/competitors';

const STATE: Readonly<Record<SectionState, { readonly mark: string; readonly label: string }>> = {
  pending: { mark: '○', label: 'Pendiente' },
  doing: { mark: '◐', label: 'En curso' },
  done: { mark: '●', label: 'Listo' },
};

export function StateBadge({ state }: { readonly state: SectionState }) {
  return (
    <span class={`cs-state cs-state--${state}`}>
      <span aria-hidden="true">{STATE[state].mark}</span> {STATE[state].label}
    </span>
  );
}

/** Una sola acción, al final de cada apartado. Astro la puede pulsar por ti («Llévame ahí»). */
export const TODO_ID = 'cs-todo-btn';

export function Todo({
  label,
  onClick,
  href,
  children,
}: {
  readonly label: string;
  readonly onClick: () => void;
  /** Si lleva fuera (a unas reseñas), es un enlace. */
  readonly href?: string;
  readonly children?: ComponentChildren;
}) {
  return (
    <section class="cs-todo" aria-labelledby="cs-todo-t">
      <h3 id="cs-todo-t">Qué hacer con esto</h3>
      {href ? (
        <a
          id={TODO_ID}
          class="btn btn--primary"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onClick}
        >
          {label}
          <span class="sr-only"> (se abre en otra pestaña)</span>
        </a>
      ) : (
        <button id={TODO_ID} type="button" class="btn btn--primary" onClick={onClick}>
          {label}
        </button>
      )}
      {children}
    </section>
  );
}
