/** Tu plan: una ruta de 3 pasos. Se llena desde el diagnóstico o escribiendo. */
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../../classic/panel';
import { MAX_PLAYS, quadrantOf, strategyData } from '../../../../domain/compite/estrategia';
import { addPlay, removePlay, togglePlay } from '../../../../state/compite';
import { reveal } from '../shared';
import { Head } from './Head';

export function Plan({ panel }: { readonly panel: PanelObject | null }) {
  const [own, setOwn] = useState('');
  const { plays } = strategyData(panel);
  const done = plays.filter((p) => p.done).length;
  const slots = Array.from({ length: MAX_PLAYS }, (_, i) => plays[i] ?? null);
  return (
    <section class="es-block" id="es-plan" aria-labelledby="es-plan-t">
      <Head
        n={4}
        id="es-plan-t"
        title="Tu plan"
        help="CAME: corregir debilidades, afrontar amenazas, mantener fortalezas y explotar oportunidades. Elige solo 3: es mejor hacerlas que apuntar 20."
      />
      <p class="es-origin">{done} de 3 hechas</p>
      <ol class="es-route">
        {slots.map((play, i) => (
          <li key={play?.id ?? `hueco-${String(i)}`} class={play ? (play.done ? 'is-done' : 'is-set') : ''}>
            <span class="es-stop" aria-hidden="true">
              {play?.done ? '✓' : i + 1}
            </span>
            {play ? (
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
            ) : (
              <button
                type="button"
                class="es-slot"
                onClick={() => {
                  reveal('es-dafo');
                }}
              >
                Elegir en el diagnóstico
              </button>
            )}
          </li>
        ))}
      </ol>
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
