import type { ComponentChildren } from 'preact';
import { navigate } from '../app/navigation';
import { classicUrl, hrefFor } from '../app/router';
import type { Destination } from '../domain/project/journey';
import { tapFeedback } from '../state/haptics';
import { Icon } from './Icon';

interface GoLinkProps {
  readonly to: Destination;
  readonly class?: string;
  readonly children: ComponentChildren;
  /** Para cerrar la hoja desde la que sales. */
  readonly onGo?: () => void;
  readonly iconSize?: number;
}

/** Enlace a una pantalla de la app o, si aún no está aquí, a la versión clásica (con su aviso). */
export function GoLink({ to, class: className, children, onGo, iconSize = 16 }: GoLinkProps) {
  if ('classic' in to) {
    return (
      <a class={className} href={classicUrl(to.classic)}>
        {children}
        <span class="go-out">
          <Icon name="external" size={iconSize} />
          <span class="sr-only">(se abre en la versión clásica)</span>
        </span>
      </a>
    );
  }
  const { route } = to;
  return (
    <a
      class={className}
      href={hrefFor(route)}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        tapFeedback();
        navigate(route);
        onGo?.();
      }}
    >
      {children}
    </a>
  );
}
