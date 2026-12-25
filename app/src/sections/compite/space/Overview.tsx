/** Visión general: medidas en anillos y las jugadas para adaptarte a tu mercado. */
import type { Gauge, Move, Overview as Data } from '../../../domain/compite/overview';
import type { CardId } from '../detailState';

const RADIUS = 26;
const LENGTH = 2 * Math.PI * RADIUS;

function Dial({ gauge, onOpen }: { readonly gauge: Gauge; readonly onOpen: (id: CardId) => void }) {
  const ring = gauge.ring === null ? 100 : Math.max(0, Math.min(100, gauge.ring));
  return (
    <button
      type="button"
      class={`sp-dial${gauge.ring === null ? ' sp-dial--flat' : ''}`}
      onClick={() => {
        onOpen(gauge.id);
      }}
    >
      <span class="sp-dial-t">{gauge.title}</span>{' '}
      <span class="sp-ring">
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <circle class="sp-ring-bg" cx="32" cy="32" r={RADIUS} />
          <circle
            class="sp-ring-fg"
            cx="32"
            cy="32"
            r={RADIUS}
            stroke-dasharray={`${String((ring / 100) * LENGTH)} ${String(LENGTH)}`}
          />
        </svg>
        <span class="sp-ring-v">{gauge.value}</span>
      </span>{' '}
      <span class="sp-dial-n">{gauge.note}</span>
    </button>
  );
}

function MoveCard({ move, onOpen }: { readonly move: Move; readonly onOpen: (id: CardId) => void }) {
  return (
    <li class="sp-move">
      <p class="sp-move-a">{move.area}</p>
      <h4>{move.title}</h4>
      <p>{move.why}</p>
      <button
        type="button"
        class="btn btn--small"
        onClick={() => {
          onOpen(move.id);
        }}
      >
        {move.action}
      </button>
    </li>
  );
}

export function Overview({ data, onOpen }: { readonly data: Data; readonly onOpen: (id: CardId) => void }) {
  return (
    <>
      <section class="sp-block" aria-labelledby="sp-view-t">
        <h3 id="sp-view-t">Tu mercado de un vistazo</h3>
        <div class="sp-dials">
          {data.gauges.map((g) => (
            <Dial key={g.title} gauge={g} onOpen={onOpen} />
          ))}
        </div>
      </section>
      <section class="sp-block" aria-labelledby="sp-moves-t">
        <h3 id="sp-moves-t">Cómo adaptarte</h3>
        <ul class="sp-moves">
          {data.moves.map((m) => (
            <MoveCard key={m.area} move={m} onOpen={onOpen} />
          ))}
        </ul>
      </section>
    </>
  );
}
