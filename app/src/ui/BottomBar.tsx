/**
 * Barra fija de abajo: Tu proyecto · Valida · Agentes (en el centro, destacado) · Lanza · Comunidad.
 * En pantallas grandes se convierte en una columna a la izquierda (mismo orden).
 */
import { navigate, route } from '../app/navigation';
import { hrefFor, type TabId } from '../app/router';
import { tapFeedback } from '../state/haptics';
import { Icon, type IconName } from './Icon';

interface TabInfo {
  readonly id: TabId;
  readonly label: string;
  readonly icon: IconName;
}

export const TAB_INFO: readonly TabInfo[] = [
  { id: 'proyecto', label: 'Tu proyecto', icon: 'project' },
  { id: 'valida', label: 'Valida', icon: 'valida' },
  { id: 'agentes', label: 'Agentes', icon: 'agents' },
  { id: 'lanza', label: 'Lanza', icon: 'lanza' },
  { id: 'comunidad', label: 'Comunidad', icon: 'people' },
];

export function tabLabel(id: TabId): string {
  return TAB_INFO.find((t) => t.id === id)?.label ?? '';
}

/** Tocar la pestaña en la que ya estás te sube arriba del todo, como en las apps. */
function scrollTabToTop(id: TabId): void {
  document.getElementById(`sec-${id}`)?.scrollTo({ top: 0, behavior: 'smooth' });
}

export function BottomBar() {
  const current = route.value.kind === 'tab' ? route.value.tab : null;
  return (
    <nav class="tabbar" aria-label="Secciones">
      {TAB_INFO.map((tab) => {
        const active = tab.id === current;
        const center = tab.id === 'agentes';
        return (
          <a
            key={tab.id}
            href={hrefFor({ kind: 'tab', tab: tab.id })}
            class={`tab${center ? ' tab--center' : ''}`}
            aria-current={active ? 'page' : undefined}
            aria-label={center ? 'Agentes: Astro en el centro, Orión y los demás alrededor' : undefined}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
              event.preventDefault();
              tapFeedback();
              if (active) scrollTabToTop(tab.id);
              else navigate({ kind: 'tab', tab: tab.id });
            }}
          >
            {center ? (
              <span class="tab-orb">
                <Icon name={tab.icon} size={26} />
              </span>
            ) : (
              <Icon name={tab.icon} />
            )}
            <span class="tab-label">{tab.label}</span>
          </a>
        );
      })}
    </nav>
  );
}
