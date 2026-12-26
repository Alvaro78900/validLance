/**
 * Un apartado del análisis, siempre igual: la pregunta, la respuesta (o lo que falta), una sola cosa que
 * hacer, el detalle y a dónde seguir. Se descarga aparte.
 */
import { useEffect, useState } from 'preact/hooks';
import { route } from '../../../app/navigation';
import { ESSENTIALS } from '../../../domain/compite/answers';
import { isSectionId, type SectionId } from '../../../domain/compite/sectionIds';
import { sectionDef, sectionStatus } from '../../../domain/compite/sections';
import { ranBrief } from '../../../domain/compite/brief';
import { classic } from '../../../state/classic';
import { Icon } from '../../../ui/Icon';
import type { CardId } from '../detailState';
import '../compite.css';
import '../space/space.css';
import './areas.css';
import { AreaBody } from './AreaBody';
import { AstroBox } from './AstroBox';
import { askAdjust, goTo, openTool, rememberSection, takeStart, takeTool, TOOL_SECTION } from './nav';
import { NEXT_ID } from './parts';

/** Las 4 preguntas y el resumen, siempre arriba: se salta de una a otra con un toque. */
function Steps({ current }: { readonly current: SectionId }) {
  const panel = classic.value.panel;
  return (
    <nav class="cs-steps" aria-label="Análisis de competencia">
      <button
        type="button"
        onClick={() => {
          goTo('analisis');
        }}
      >
        <span class="cs-step" aria-hidden="true">
          ≡
        </span>
        Resumen
      </button>
      {ESSENTIALS.map((id, i) => {
        const done = sectionStatus(id, panel).state === 'done';
        return (
          <button
            key={id}
            type="button"
            aria-current={id === current ? 'page' : undefined}
            onClick={() => {
              goTo(id);
            }}
          >
            <span class={done ? 'cs-step is-done' : 'cs-step'} aria-hidden="true">
              {done ? '✓' : i + 1}
            </span>
            {sectionDef(id).name}
            {done && <span class="sr-only"> (listo)</span>}
          </button>
        );
      })}
    </nav>
  );
}

/** Al final de cada apartado: a dónde se sigue. */
function Next({ id }: { readonly id: SectionId }) {
  const at = ESSENTIALS.findIndex((e) => e === id);
  const next = at < 0 ? undefined : ESSENTIALS[at + 1];
  return (
    <button
      id={NEXT_ID}
      type="button"
      class="btn btn--wide cs-next"
      onClick={() => {
        goTo(next ?? 'analisis');
      }}
    >
      {next ? `Siguiente: ${sectionDef(next).name}` : 'Ver el resumen'} <Icon name="chevron" size={18} />
    </button>
  );
}

function Area({ id }: { readonly id: SectionId }) {
  const panel = classic.value.panel;
  const ran = ranBrief(panel);
  const def = sectionDef(id);
  const status = sectionStatus(id, panel);
  const [tool, setTool] = useState<CardId | null>(() => takeTool());
  useEffect(() => {
    rememberSection(id);
    // Si aquí no había nada que hacer, el encargo de «Ahora» no se queda para otro apartado.
    takeStart();
  }, [id]);

  /** Abre una herramienta: aquí mismo si es de este apartado, o en el suyo. */
  const open = (card: CardId) => {
    const target = TOOL_SECTION[card];
    if (card === 'mine') {
      if (id !== 'competidores') goTo('competidores');
    } else if (target === null || target === id) setTool(card);
    else openTool(card);
  };

  return (
    <div class={`section-inner cp cs cs--${id}`}>
      <Steps current={id} />
      <h2 class="section-title">{def.question}</h2>
      {status.state === 'done' ? (
        <p class="cs-conclusion">{status.conclusion}</p>
      ) : (
        <p class="cs-missing">{status.note}</p>
      )}

      <AreaBody
        id={id}
        panel={panel}
        ran={ran}
        tool={tool}
        setTool={setTool}
        onOpen={open}
        onFix={askAdjust}
      />

      <Next id={id} />
      <AstroBox section={id} panel={panel} />
      <details class="cs-more">
        <summary>Para qué sirve este apartado</summary>
        <p>{def.what}</p>
        {def.building && (
          <p>Todavía no tiene su propio resumen: por ahora reúne las herramientas que ayudan.</p>
        )}
      </details>
    </div>
  );
}

export function SectionScreen() {
  const current = route.value;
  const sub = current.kind === 'tab' ? current.sub : undefined;
  return sub && isSectionId(sub) ? <Area key={sub} id={sub} /> : null;
}
