/** El panel de un punto: qué es, en qué estado está, con qué se une y el botón que lleva allí. */
import { neighbours, type ProjectGraph } from '../../domain/project/graph';
import { GoLink } from '../../ui/GoLink';
import { Sheet } from '../../ui/Sheet';

export function NodeSheet({
  graph,
  id,
  onPick,
  onClose,
}: {
  readonly graph: ProjectGraph;
  readonly id: string | null;
  readonly onPick: (id: string) => void;
  readonly onClose: () => void;
}) {
  const node = graph.nodes.find((n) => n.id === id);
  const near = node ? neighbours(graph, node.id) : [];
  return (
    <Sheet open={node !== undefined} title={node?.label ?? ''} onClose={onClose} glass>
      {node && (
        <>
          <p class="node-kind">
            <span class={`node-dot${node.lit ? ' is-lit' : ''}`} aria-hidden="true" />
            {node.kind}
            {node.next && <span class="badge">Tu siguiente paso</span>}
          </p>
          <p class="muted">{node.detail}</p>
          {near.length > 0 && (
            <div class="stack">
              <h3 class="eyebrow">Unido a</h3>
              <ul class="near">
                {near.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      class="chip"
                      onClick={() => {
                        onPick(n.id);
                      }}
                    >
                      <span class={`node-dot${n.lit ? ' is-lit' : ''}`} aria-hidden="true" />
                      {n.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <GoLink class="btn btn--primary btn--wide" to={node.to} onGo={onClose}>
            {node.button}
          </GoLink>
        </>
      )}
    </Sheet>
  );
}
