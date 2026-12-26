/**
 * Barra fija de abajo: Tu proyecto · Ruta · Agentes (en el centro, rojo y elevado) · Comunidad · Tú.
 * En pantallas grandes se convierte en una columna a la izquierda (mismo orden).
 */
import { navigate, placeOf, route } from '../app/navigation';
import { hrefFor, sameRoute, type TabId } from '../app/router';
import { tapFeedback } from '../state/haptics';
import { Icon, type IconName } from './Icon';

interface TabInfo {
  readonly id: TabId;
  readonly label: string;
  readonly icon: IconName;
}

export const TAB_INFO: readonly TabInfo[] = [
  { id: 'proyecto', label: 'Tu proyecto', icon: 'project' },
  { id: 'ruta', label: 'Ruta', icon: 'route' },
  { id: 'agentes', label: 'Agentes', icon: 'agents' },
  { id: 'comunidad', label: 'Comunidad', icon: 'people' },
  { id: 'tu', label: 'Tú', icon: 'person' },
];

export function tabLabel(id: TabId): string {
  return TAB_INFO.find((t) => t.id === id)?.label ?? '';
}

/**
 * Tocar otra pestaña te lleva a donde la dejaste. Tocar en la que ya estás te saca a su inicio y, si ya
 * estabas en el inicio, sube arriba del todo (como en las apps).
 */
function openTab(id: TabId, active: boolean): void {
  if (!active) {
    navigate(placeOf(id));
    return;
  }
  const root = { kind: 'tab', tab: id } as const;
  if (sameRoute(route.value, root))
    document.getElementById(`sec-${id}`)?.scrollTo({ top: 0, behavior: 'smooth' });
  else navigate(root);
}

export function BottomBar() {
  // Ajustes vive dentro de «Tú».
  const current = route.value.kind === 'tab' ? route.value.tab : 'tu';
  return (
    <nav class="tabbar" aria-label="Secciones">
      {TAB_INFO.map((tab) => {
        const active = tab.id === current;
        const center = tab.id === 'agentes';
        return (
          <a
            key={tab.id}
            href={hrefFor(active ? { kind: 'tab', tab: tab.id } : placeOf(tab.id))}
            class={`tab${center ? ' tab--center' : ''}`}
            aria-current={active ? 'page' : undefined}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
              event.preventDefault();
              tapFeedback();
              openTab(tab.id, active);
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
