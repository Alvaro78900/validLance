/**
 * Ruta: las 5 herramientas en el orden en que se usan, unidas por un camino. Ninguna está bloqueada.
 * Dentro vive Compite, que se descarga aparte solo al abrirlo.
 */
import { places } from '../app/navigation';
import { isSectionId } from '../domain/compite/sectionIds';
import { journey, type Tool } from '../domain/project/journey';
import { classic } from '../state/classic';
import { GoLink } from '../ui/GoLink';
import { Icon } from '../ui/Icon';
import { LazyView, once } from '../ui/LazyView';

/** El análisis completo de Compite. */
export const loadCompite = once(() => import('./compite/CompiteScreen').then((m) => m.CompiteScreen));

/** La primera pantalla de Compite. */
const loadSpace = once(() => import('./compite/SpaceScreen').then((m) => m.SpaceScreen));

/** Un apartado del análisis (Competidores, Mercado…). */
const loadArea = once(() => import('./compite/areas/SectionScreen').then((m) => m.SectionScreen));

function Stop({ tool, step }: { readonly tool: Tool; readonly step: number }) {
  return (
    <li class={`trail-stop${tool.next ? ' is-next' : ''}${tool.percent === 100 ? ' is-done' : ''}`}>
      <GoLink class="trail-link" to={tool.to}>
        <span class="trail-dot" aria-hidden="true">
          <svg viewBox="0 0 48 48" class="trail-ring">
            <circle cx="24" cy="24" r="21" pathLength="100" />
            <circle
              cx="24"
              cy="24"
              r="21"
              pathLength="100"
              stroke-dasharray={`${String(tool.percent)} 100`}
            />
          </svg>
          <Icon name={tool.icon} size={20} />
        </span>
        <span class="trail-text">
          <span class="trail-name">
            {step}. {tool.name} {tool.next && <span class="badge badge--rec">Te toca</span>}
          </span>
          <span class="trail-question">{tool.question}</span>
          <span class="trail-status">{tool.status}</span>
        </span>
      </GoLink>
    </li>
  );
}

function Trail() {
  const { panel, agentIdeaText } = classic.value;
  return (
    <div class="section-inner">
      <p class="muted">Este es el orden que te recomiendo. Puedes entrar en la que quieras.</p>
      <ol class="trail">
        {journey(panel, agentIdeaText).map((tool, i) => (
          <Stop key={tool.id} tool={tool} step={i + 1} />
        ))}
      </ol>
    </div>
  );
}

export function RutaSection() {
  // La pantalla en la que te quedaste: así, al cambiar de pestaña y volver, sigue donde estaba.
  const sub = places.value.ruta;
  if (sub === 'compite') return <LazyView key="space" load={loadSpace} label="Compite" />;
  if (sub === 'analisis') return <LazyView key="full" load={loadCompite} label="Compite" />;
  if (sub && isSectionId(sub)) return <LazyView key="area" load={loadArea} label="Compite" />;
  return <Trail />;
}
