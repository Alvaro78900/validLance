/** Todo tu proyecto en una lista normal: busca, mira cuánto hay de cada cosa y ve hasta un punto. */
import { useState } from 'preact/hooks';
import { searchGraph, type ProjectGraph } from '../../domain/project/graph';
import type { ZoneId } from '../../domain/project/journey';
import { Sheet } from '../../ui/Sheet';
import { ZONE_NAMES } from './ZoneSheet';

const ORDER = Object.keys(ZONE_NAMES) as ZoneId[];

function Results({ graph, onPick }: { readonly graph: ProjectGraph; readonly onPick: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const found = searchGraph(graph, query);
  return (
    <>
      <input
        class="text-input"
        type="search"
        aria-label="Buscar en tu proyecto"
        placeholder="Una tarea, un competidor, una cifra…"
        autoComplete="off"
        value={query}
        onInput={(event) => {
          setQuery(event.currentTarget.value);
        }}
      />
      <p class="sr-only" role="status">
        {found.length === 1 ? '1 resultado' : `${String(found.length)} resultados`}
      </p>
      {found.length === 0 && <p class="muted">No hay nada con ese nombre en tu proyecto.</p>}
      {ORDER.map((zone) => {
        const mine = found.filter((n) => n.zone === zone);
        if (!mine.length) return null;
        const lit = mine.filter((n) => n.lit).length;
        return (
          <section key={zone} class="found">
            <h3 class="found-head">
              {ZONE_NAMES[zone]}
              <span>
                {lit} de {mine.length}
                <span class="sr-only"> con datos o hechos</span>
              </span>
            </h3>
            <span class="found-bar" aria-hidden="true">
              <span style={{ width: `${String((lit / mine.length) * 100)}%` }} />
            </span>
            <ul>
              {mine.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    class="found-row"
                    onClick={() => {
                      onPick(n.id);
                    }}
                  >
                    <span class={`node-dot${n.lit ? ' is-lit' : ''}`} aria-hidden="true" />
                    <span class="row-text">
                      <span class="row-title">{n.label}</span>
                      <span class="row-desc">{n.kind}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

export function SearchSheet({
  graph,
  open,
  onPick,
  onClose,
}: {
  readonly graph: ProjectGraph;
  readonly open: boolean;
  readonly onPick: (id: string) => void;
  readonly onClose: () => void;
}) {
  return (
    <Sheet open={open} title="Todo tu proyecto" onClose={onClose}>
      {open && <Results graph={graph} onPick={onPick} />}
    </Sheet>
  );
}
