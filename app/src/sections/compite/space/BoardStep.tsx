/**
 * El mapa de dos ejes: elige una ficha y toca el mapa, o arrástrala. También se mueve con las flechas
 * del teclado o con los botones.
 */
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../classic/panel';
import { boardGap, boardOf, type Point } from '../../../domain/compite/board';
import { CRITERIA, ME, lightsOf } from '../../../domain/compite/express';
import type { MyRival } from '../../../domain/compite/myRivals';
import { nudgeOnBoard, placeOnBoard, setAxis } from '../../../state/compite';

const STEP = 10;
const MOVES: readonly {
  readonly label: string;
  readonly mark: string;
  readonly dx: number;
  readonly dy: number;
}[] = [
  { label: 'Menos en el eje horizontal', mark: '←', dx: -STEP, dy: 0 },
  { label: 'Más en el eje vertical', mark: '↑', dx: 0, dy: STEP },
  { label: 'Menos en el eje vertical', mark: '↓', dx: 0, dy: -STEP },
  { label: 'Más en el eje horizontal', mark: '→', dx: STEP, dy: 0 },
];
const KEYS: Readonly<Record<string, number>> = { ArrowLeft: 0, ArrowUp: 1, ArrowDown: 2, ArrowRight: 3 };

/** Dónde has tocado, en coordenadas del mapa (de 0 a 100, con la y hacia arriba). */
function at(event: PointerEvent, board: Element): Point {
  const box = board.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * 100,
    y: 100 - ((event.clientY - box.top) / box.height) * 100,
  };
}

const within = (n: number): number => Math.max(0, Math.min(100, n));

export function BoardStep({
  panel,
  rivals,
}: {
  readonly panel: PanelObject | null;
  readonly rivals: readonly MyRival[];
}) {
  const [selected, setSelected] = useState(ME);
  const [drag, setDrag] = useState<{ readonly id: string; readonly point: Point } | null>(null);
  const board = boardOf(panel);
  const axes = [...new Set([...CRITERIA, ...lightsOf(panel).criteria, board.x, board.y].filter(Boolean))];
  const tokens = [
    { id: ME, mark: 'Tú', name: 'Tu idea' },
    ...rivals.map((r, i) => ({ id: r.id, mark: String(i + 1), name: r.name })),
  ];
  const current = tokens.find((t) => t.id === selected) ?? tokens[0];
  const ready = Boolean(board.x && board.y && board.x !== board.y);
  const gap = boardGap(
    board,
    ME,
    rivals.map((r) => r.id),
  );
  const pointOf = (id: string) => (drag?.id === id ? drag.point : board.points[id]);
  const move = (id: string, dx: number, dy: number) => {
    void nudgeOnBoard(id, dx, dy);
  };

  return (
    <>
      <p class="ex-help">¿Qué dos cosas pesan más para tu cliente?</p>
      {(['x', 'y'] as const).map((axis) => (
        <label key={axis} class="bd-axis">
          <span>{axis === 'x' ? 'Eje horizontal' : 'Eje vertical'}</span>
          <select
            class="text-input"
            value={board[axis]}
            onChange={(e) => {
              void setAxis(axis, e.currentTarget.value);
            }}
          >
            <option value="">Elige</option>
            {axes.map((a) => (
              <option key={a} value={a} disabled={a === board[axis === 'x' ? 'y' : 'x']}>
                {a}
              </option>
            ))}
          </select>
        </label>
      ))}
      {ready && (
        <>
          <div class="ex-chips" role="group" aria-label="Ficha que vas a colocar">
            {tokens.map((t) => (
              <button
                key={t.id}
                type="button"
                class="ex-chip"
                aria-pressed={current?.id === t.id}
                onClick={() => {
                  setSelected(t.id);
                }}
              >
                <b>{t.mark}</b> {t.name}
              </button>
            ))}
          </div>
          <p class="ex-help">Toca el mapa para colocar la ficha elegida, o arrástrala.</p>
          <p class="bd-y" aria-hidden="true">
            ↑ más {board.y.toLowerCase()}
          </p>
          <div
            class="bd"
            onPointerUp={(e) => {
              // Tocar un hueco del mapa coloca la ficha elegida.
              if (drag || e.target !== e.currentTarget || !current) return;
              void placeOnBoard(current.id, at(e, e.currentTarget));
            }}
          >
            {tokens.map((t) => {
              const p = pointOf(t.id);
              if (!p) return null;
              return (
                <button
                  key={t.id}
                  type="button"
                  class={`bd-token${t.id === ME ? ' bd-token--me' : ''}`}
                  style={{ left: `${String(within(p.x))}%`, top: `${String(100 - within(p.y))}%` }}
                  aria-label={`${t.mark}. ${t.name}: ${board.x} ${String(Math.round(p.x))} de 100, ${board.y} ${String(Math.round(p.y))} de 100`}
                  aria-pressed={current?.id === t.id}
                  onPointerDown={(e) => {
                    setSelected(t.id);
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    const map = e.currentTarget.parentElement;
                    if (!map || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
                    setDrag({ id: t.id, point: at(e, map) });
                  }}
                  onPointerUp={() => {
                    if (!drag) return;
                    void placeOnBoard(drag.id, drag.point).finally(() => {
                      setDrag(null);
                    });
                  }}
                  onPointerCancel={() => {
                    setDrag(null);
                  }}
                  onKeyDown={(e) => {
                    const m = MOVES[KEYS[e.key] ?? -1];
                    if (!m) return;
                    e.preventDefault();
                    move(t.id, m.dx, m.dy);
                  }}
                >
                  {t.mark}
                </button>
              );
            })}
          </div>
          <p class="bd-x" aria-hidden="true">
            más {board.x.toLowerCase()} →
          </p>
          <div class="ex-chips" role="group" aria-label={`Mover ${current?.name ?? ''}`}>
            {MOVES.map((m) => (
              <button
                key={m.mark}
                type="button"
                class="ex-chip"
                aria-label={m.label}
                onClick={() => {
                  if (current) move(current.id, m.dx, m.dy);
                }}
              >
                {m.mark}
              </button>
            ))}
          </div>
          <p class={gap ? 'bd-gap' : 'ex-help'} role="status">
            {gap
              ? `Hueco por comprobar: ${gap}. No hay ningún rival tuyo en esa zona.`
              : 'Coloca tu ficha y la de algún rival para ver si tienes hueco.'}
          </p>
        </>
      )}
    </>
  );
}
