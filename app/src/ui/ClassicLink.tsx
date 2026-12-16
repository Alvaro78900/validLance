import { classicUrl } from '../app/router';
import { Icon, type IconName } from './Icon';

interface ClassicLinkProps {
  /** Sección de la versión clásica (`#valida`, `#lanza`…). Vacío = inicio. */
  readonly section: string;
  readonly title: string;
  readonly description: string;
  readonly icon: IconName;
}

/** Fila que abre algo que todavía vive en la versión clásica. */
export function ClassicLink({ section, title, description, icon }: ClassicLinkProps) {
  return (
    <li>
      <a class="row-link" href={classicUrl(section)}>
        <span class="row-icon">
          <Icon name={icon} />
        </span>
        <span class="row-text">
          <span class="row-title">{title}</span>
          <span class="row-desc">{description}</span>
        </span>
        <span class="row-end">
          <Icon name="external" size={18} />
          <span class="sr-only">(se abre en la versión clásica)</span>
        </span>
      </a>
    </li>
  );
}

/** Aviso de que esta parte llega pronto a la versión nueva. */
export function ComingSoonNote({ children }: { readonly children: string }) {
  return (
    <p class="note">
      <span class="badge">Muy pronto aquí</span> {children}
    </p>
  );
}
