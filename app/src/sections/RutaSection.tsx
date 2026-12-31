/**
 * Ruta: las 5 herramientas en el orden en que se usan, unidas por un camino. Ninguna está bloqueada.
 * Dentro vive Compite, que se descarga aparte solo al abrirlo.
 */
import { useLayoutEffect, useRef } from 'preact/hooks';
import { places } from '../app/navigation';
import { isSectionId } from '../domain/compite/sectionIds';
import { journey, type Tool } from '../domain/project/journey';
import { classic } from '../state/classic';
import { liveStage } from '../state/visual';
import { GoLink } from '../ui/GoLink';
import { Icon } from '../ui/Icon';
import { LazyView, once } from '../ui/LazyView';

/** El análisis completo de Compite. */
export const loadCompite = once(() => import('./compite/CompiteScreen').then((m) => m.CompiteScreen));

/** La primera pantalla de Compite. */
export const loadSpace = once(() => import('./compite/SpaceScreen').then((m) => m.SpaceScreen));

/** Un apartado del análisis (Competidores, Mercado…). */
const loadArea = once(() => import('./compite/areas/SectionScreen').then((m) => m.SectionScreen));

function Stop({ tool, step }: { readonly tool: Tool; readonly step: number }) {
  return (
    <li class={`trail-stop${tool.next ? ' is-next' : ''}${tool.percent === 100 ? ' is-done' : ''}`}>
      <GoLink class="trail-link glass" to={tool.to}>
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

/** Le dice al motor por dónde pasa el camino (el centro de cada parada) y cuánto llevas. */
function useRoad(tools: readonly Tool[]) {
  const ref = useRef<HTMLOListElement>(null);
  const stage = liveStage.value;
  const done = tools.reduce((sum, tool) => sum + tool.percent, 0) / (tools.length * 100);
  useLayoutEffect(() => {
    const list = ref.current;
    if (!stage || !list) return;
    const measure = (): void => {
      if (!list.offsetWidth) return;
      const stops = Array.from(list.querySelectorAll('.trail-dot'), (dot) => {
        const { x, y, width, height } = dot.getBoundingClientRect();
        return { x: x + width / 2, y: y + height / 2 };
      });
      stage.engine.setRoad(stops, done);
    };
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(list);
    const pane = list.closest('.pane');
    pane?.addEventListener('scroll', measure, { passive: true });
    return () => {
      watcher.disconnect();
      pane?.removeEventListener('scroll', measure);
    };
  }, [stage, done]);
  return ref;
}

function Trail() {
  const { panel, agentIdeaText } = classic.value;
  const tools = journey(panel, agentIdeaText);
  const road = useRoad(tools);
  return (
    <div class="section-inner trail-tab">
      <p class="muted">Este es el orden que te recomiendo. Puedes entrar en la que quieras.</p>
      <ol ref={road} class="trail">
        {tools.map((tool, i) => (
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
