/** Los pasos que se ven mientras se analiza tu idea (como en la clásica). */
import { Icon } from '../../ui/Icon';
import { Meter } from './BriefCard';

interface Props {
  readonly name: string;
  readonly steps: readonly (readonly [string, string])[];
  /** Paso en marcha; los anteriores ya están hechos. */
  readonly index: number;
}

export function RunProgress({ name, steps, index }: Props) {
  const current = steps[index];
  return (
    <section class="card cp-run" aria-labelledby="cp-run-title">
      <div class="cp-card-h">
        <h3 id="cp-run-title">Analizando «{name}»</h3>
        <span class="cp-tag">Simulación</span>
      </div>
      <Meter value={(Math.max(0, index) / steps.length) * 100} tone="ok" label="Progreso del análisis" />
      <ol class="cp-steps">
        {steps.map(([title, result], i) => {
          const state = i < index ? 'done' : i === index ? 'doing' : 'todo';
          return (
            <li key={title} class={`cp-step cp-step--${state}`}>
              <span class="cp-step-mark" aria-hidden="true">
                {state === 'done' ? (
                  <Icon name="check" size={14} />
                ) : state === 'doing' ? (
                  <i class="cp-spin" />
                ) : null}
              </span>
              <span class="cp-step-text">
                <b>{title}</b>
                {state === 'done' && <small>{result}</small>}
              </span>
            </li>
          );
        })}
      </ol>
      <p class="sr-only" role="status">
        {current ? current[0] : ''}
      </p>
    </section>
  );
}
