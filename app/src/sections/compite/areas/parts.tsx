/** Pieza común de los apartados: lo que toca ahora. */
import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { takeStart } from './nav';

/** Una sola acción, arriba de cada apartado. Astro la puede pulsar por ti («Llévame ahí»). */
export const TODO_ID = 'cs-todo-btn';
/** El botón de seguir, al final: lo usa Astro cuando ya no queda nada que hacer en el apartado. */
export const NEXT_ID = 'cs-next-btn';

export function Todo({
  label,
  onClick,
  href,
  away = false,
  children,
}: {
  readonly label: string;
  readonly onClick: () => void;
  /** Si lleva fuera (a unas reseñas), es un enlace. */
  readonly href?: string;
  /** Lleva a otro apartado: al llegar no se hace solo. */
  readonly away?: boolean;
  readonly children?: ComponentChildren;
}) {
  // Si vienes de «Ahora», se hace al llegar: sin tener que tocar otra vez lo mismo.
  useEffect(() => {
    if (takeStart() && !href && !away) onClick();
  }, []);
  return (
    <section class="cs-todo" aria-labelledby="cs-todo-t">
      <h3 id="cs-todo-t">Ahora</h3>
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
