import type { ComponentChildren } from 'preact';
import { navigate } from '../app/navigation';
import { portedRoute, sectionHref } from '../app/router';
import { tapFeedback } from '../state/haptics';
import { Icon } from './Icon';

interface SectionLinkProps {
  /** Sección de la clásica (`compite`, `genera`…): si ya está en la versión nueva, se abre aquí. */
  readonly section: string;
  readonly class?: string;
  readonly children: ComponentChildren;
  /** Tamaño del icono de «se abre en la clásica». */
  readonly iconSize?: number;
  /** `false`: no añade el icono (quien llama lo pone donde quiere). */
  readonly marker?: boolean;
}

/** Enlace a un apartado: dentro de la app si ya está pasado; si no, a la versión clásica (con su aviso). */
export function SectionLink({
  section,
  class: className,
  children,
  iconSize = 16,
  marker = true,
}: SectionLinkProps) {
  const route = portedRoute(section);
  return (
    <a
      class={className}
      href={sectionHref(section)}
      onClick={
        route
          ? (event) => {
              event.preventDefault();
              tapFeedback();
              navigate(route);
            }
          : undefined
      }
    >
      {children}
      {!route && marker && (
        <>
          {' '}
          <Icon name="external" size={iconSize} />
          <span class="sr-only">(se abre en la versión clásica)</span>
        </>
      )}
    </a>
  );
}
