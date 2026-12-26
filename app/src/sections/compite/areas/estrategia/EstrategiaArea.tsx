/**
 * Apartado Estrategia: arriba, lo que toca ahora y tu plan de 3 acciones con propuestas listas para
 * añadir. Después, de dónde salen: diagnóstico y comparativa. El mapa, a un toque.
 */
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../../classic/panel';
import { mapBoard, strategyAction } from '../../../../domain/compite/estrategia';
import { myRivals } from '../../../../domain/compite/myRivals';
import { goTo } from '../nav';
import { Todo } from '../parts';
import { reveal } from '../shared';
import { Compare } from './Compare';
import { Diagnosis } from './Diagnosis';
import { Plan } from './Plan';
import { Position } from './Position';
import './estrategia.css';

export function EstrategiaArea({
  panel,
  before,
  openBefore,
}: {
  readonly panel: PanelObject | null;
  /** Las herramientas de antes: plegadas al final. */
  readonly before: ComponentChildren;
  readonly openBefore: boolean;
}) {
  const action = strategyAction(panel);
  // Solo al llegar: después se abre y se cierra con el dedo.
  const [startOpen] = useState(openBefore);
  const [startMap] = useState(() => Object.keys(mapBoard(panel).points).length > 0);
  const hasRivals = myRivals(panel).length > 0;
  return (
    <>
      <Todo
        label={action.label}
        away={action.go !== undefined}
        onClick={() => {
          if (action.go) goTo(action.go);
          else if (action.focus) reveal(action.focus);
        }}
      />
      <Plan panel={panel} />
      <Diagnosis panel={panel} />
      {hasRivals && <Compare panel={panel} />}
      <details class="cs-more" open={startMap}>
        <summary>Tu mapa: dónde estás tú y dónde ellos</summary>
        <Position panel={panel} />
      </details>
      <details class="cs-more es-before" open={startOpen}>
        <summary>Más herramientas</summary>
        <div class="es-before-b">{before}</div>
      </details>
    </>
  );
}
