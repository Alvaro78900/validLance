/**
 * El mapa de posicionamiento: eliges 2 cosas que importan a tu cliente y colocas las fichas tocando,
 * arrastrando o con las flechas. Nada viene puesto.
 */
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../../classic/panel';
import { boardGap, type Point } from '../../../../domain/compite/board';
import { AXES, mapBoard, nextAxes } from '../../../../domain/compite/estrategia';
import { ME } from '../../../../domain/compite/express';
import { myRivals } from '../../../../domain/compite/myRivals';
import { initialsMap } from '../../../../domain/compite/precio';
import { nudgeOnBoard, placeOnBoard, setAxes } from '../../../../state/compite';
import { Head } from './Head';

const STEP = 10;
const KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, STEP],
  ArrowDown: [0, -STEP],
};

/** Dónde has tocado, de 0 a 100 y con la y hacia arriba. */
function at(event: PointerEvent, map: Element): Point {
  const box = map.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * 100,
    y: 100 - ((event.clientY - box.top) / box.height) * 100,
  };
}

const within = (n: number): number => Math.max(0, Math.min(100, n));

export function Position({ panel }: { readonly panel: PanelObject | null }) {
  const [picked, setPicked] = useState(ME);
  const [drag, setDrag] = useState<{ readonly id: string; readonly point: Point } | null>(null);
  const rivals = myRivals(panel);
  const signs = initialsMap(rivals);
  const board = mapBoard(panel);
  const tokens = [
    { id: ME, sign: 'Tú', name: 'Tu idea' },
    ...rivals.map((r) => ({ id: r.id, sign: signs.get(r.id) ?? '', name: r.name })),
  ];
  const current = tokens.find((t) => t.id === picked) ?? tokens[0];
  const axes = [...new Set([...AXES, board.x, board.y].filter(Boolean))];
  const ready = Boolean(board.x && board.y);
  const gap = boardGap(
    board,
    ME,
    rivals.map((r) => r.id),
  );
  const byPrice = board.x === 'Precio' || board.y === 'Precio';
  return (
    <section class="es-block" aria-labelledby="es-map-t">
      <Head
        n={3}
        id="es-map-t"
        title="Posición"
        help="Un mapa con 2 cosas que le importan a tu cliente. Si hay una zona sin rivales, puede ser tu hueco: compruébalo preguntando."
      />
      <div class="ex-chips" role="group" aria-label="Elige 2 cosas para el mapa">
        {axes.map((name) => {
          const axis = board.x === name ? 'horizontal' : board.y === name ? 'vertical' : '';
          return (
            <button
              key={name}
              type="button"
              class="ex-chip"
              aria-pressed={axis !== ''}
              aria-label={axis ? `${name} (eje ${axis})` : name}
              onClick={() => {
                const next = nextAxes(board, name);
                void setAxes(next.x, next.y);
              }}
            >
              {axis && <b aria-hidden="true">{axis === 'horizontal' ? '↔' : '↕'}</b>} {name}
            </button>
          );
        })}
      </div>
      {!ready ? (
        <p class="muted">Toca 2: la primera irá en horizontal y la segunda en vertical.</p>
      ) : (
        <>
          <div class="es-map-wrap">
            <p class="es-axis es-axis--y" aria-hidden="true">
              más {board.y.toLowerCase()} ↑
            </p>
            <div
              class="es-map"
              onPointerUp={(e) => {
                if (drag || e.target !== e.currentTarget || !current) return;
                void placeOnBoard(current.id, at(e, e.currentTarget));
              }}
            >
              {tokens.map((t) => {
                const p = drag?.id === t.id ? drag.point : board.points[t.id];
                if (!p) return null;
                return (
                  <button
                    key={t.id}
                    type="button"
                    class={t.id === ME ? 'es-token es-token--me' : 'es-token'}
                    style={{ left: `${String(within(p.x))}%`, top: `${String(100 - within(p.y))}%` }}
                    aria-label={`${t.sign}. ${t.name}: ${board.x} ${String(Math.round(p.x))} de 100, ${board.y} ${String(Math.round(p.y))} de 100`}
                    aria-pressed={current?.id === t.id}
                    onPointerDown={(e) => {
                      setPicked(t.id);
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
                      const move = KEYS[e.key];
                      if (!move) return;
                      e.preventDefault();
                      void nudgeOnBoard(t.id, move[0], move[1]);
                    }}
                  >
                    {t.sign}
                  </button>
                );
              })}
            </div>
            <p class="es-axis" aria-hidden="true">
              más {board.x.toLowerCase()} →
            </p>
          </div>
          <div class="ex-chips" role="group" aria-label="Ficha que colocas">
            {tokens.map((t) => (
              <button
                key={t.id}
                type="button"
                class="ex-chip"
                aria-pressed={current?.id === t.id}
                onClick={() => {
                  setPicked(t.id);
                }}
              >
                <b aria-hidden="true">{board.points[t.id] ? '✓' : '○'}</b> {t.name}
              </button>
            ))}
          </div>
          <p class={gap ? 'es-gap' : 'es-origin'} role="status">
            {gap
              ? `Hueco por comprobar: ${gap}. No hay ningún rival tuyo ahí.`
              : 'Elige una ficha y toca el mapa.'}
          </p>
          <p class="es-origin">
            {byPrice
              ? 'Lo colocas tú; el precio sale de lo que apuntaste.'
              : 'Lo colocas tú: es tu opinión, no un dato medido.'}
          </p>
        </>
      )}
    </section>
  );
}
