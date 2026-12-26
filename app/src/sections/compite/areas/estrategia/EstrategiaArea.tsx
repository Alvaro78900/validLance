/**
 * Apartado Estrategia como un informe de una página: diagnóstico, comparativa, posición y plan. Cada
 * parte tiene su propio formato; el detalle se abre en una hoja. Debajo, la siguiente acción.
 */
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../../classic/panel';
import { strategyAction } from '../../../../domain/compite/estrategia';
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
  return (
    <>
      <Diagnosis panel={panel} />
      <Compare panel={panel} />
      <Position panel={panel} />
      <Plan panel={panel} />
      <Todo
        label={action.label}
        onClick={() => {
          if (action.go) goTo(action.go);
          else if (action.focus) reveal(action.focus);
        }}
      />
      <details class="cs-what es-before" open={startOpen}>
        <summary>De la versión anterior</summary>
        <div class="es-before-b">{before}</div>
      </details>
    </>
  );
}
