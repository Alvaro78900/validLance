/** Tu plan: una ruta de 3 pasos. Se llena con propuestas de tus datos o escribiendo. */
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../../classic/panel';
import {
  dafo,
  MAX_PLAYS,
  quadrantOf,
  strategyData,
  type Quadrant,
} from '../../../../domain/compite/estrategia';
import { addPlay, removePlay, togglePlay } from '../../../../state/compite';
import { Icon } from '../../../../ui/Icon';
import { Head } from './Head';

const ORDER: readonly Quadrant[] = ['o', 'a', 'd', 'f'];

export function Plan({ panel }: { readonly panel: PanelObject | null }) {
  const [own, setOwn] = useState('');
  const { plays } = strategyData(panel);
  const done = plays.filter((p) => p.done).length;
  // Lo que puedes aprovechar va antes que lo que hay que arreglar.
  const ideas = dafo(panel)
    .filter((i) => !i.own && !plays.some((p) => p.key === i.key))
    .sort((a, b) => ORDER.indexOf(a.q) - ORDER.indexOf(b.q))
    .slice(0, MAX_PLAYS);
  return (
    <section class="es-block" id="es-plan" aria-labelledby="es-plan-t">
      <Head
        n={1}
        id="es-plan-t"
        title="Tu plan"
        help="CAME: corregir debilidades, afrontar amenazas, mantener fortalezas y explotar oportunidades. Elige solo 3: es mejor hacerlas que apuntar 20."
      />
      <p class="es-origin">
        {plays.length ? `${String(done)} de 3 hechas` : 'Elige 3 acciones. Con esas basta para empezar.'}
      </p>
      {plays.length > 0 && (
        <ol class="es-route">
          {plays.map((play, i) => (
            <li key={play.id} class={play.done ? 'is-done' : 'is-set'}>
              <span class="es-stop" aria-hidden="true">
                {play.done ? '✓' : i + 1}
              </span>
              <div class="es-play">
                <p>
                  {play.q && <b class="es-verb">{quadrantOf(play.q).verb}</b>} {play.text}
                </p>
                <div class="es-row">
                  <label class="es-check">
                    <input type="checkbox" checked={play.done} onChange={() => void togglePlay(play.id)} />{' '}
                    Hecha
                  </label>
                  <button
                    type="button"
                    class="cs-link"
                    aria-label={`Quitar: ${play.text}`}
                    onClick={() => void removePlay(play.id)}
                  >
                    Quitar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      {plays.length < MAX_PLAYS && ideas.length > 0 && (
        <div class="es-ideas" id="es-ideas">
          <h4>Propuestas con tus datos</h4>
          <ul>
            {ideas.map((idea) => (
              <li key={idea.id}>
                <p>
                  {idea.move}
                  <small>Porque: {idea.text}</small>
                </p>
                <button
                  type="button"
                  class="btn btn--small"
                  aria-label={`Añadir a mi plan: ${idea.move}`}
                  onClick={() => void addPlay({ text: idea.move, key: idea.key, q: idea.q })}
                >
                  <Icon name="plus" size={16} /> Añadir
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {plays.length < MAX_PLAYS && (
        <form
          class="cs-add"
          onSubmit={(e) => {
            e.preventDefault();
            if (!own.trim()) return;
            void addPlay({ text: own });
            setOwn('');
          }}
        >
          <label class="cp-mr-f">
            <span>O escribe una acción</span>
            <input
              class="text-input"
              maxLength={160}
              value={own}
              onInput={(e) => {
                setOwn(e.currentTarget.value);
              }}
            />
          </label>
          <button type="submit" class="btn btn--small">
            Añadir
          </button>
        </form>
      )}
    </section>
  );
}
