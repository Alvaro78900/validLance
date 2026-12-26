/**
 * Un apartado del análisis: arriba la conclusión (o lo que falta), después el gráfico o la tabla, y al
 * final una sola acción. Se descarga aparte.
 */
import { useEffect, useState } from 'preact/hooks';
import { route } from '../../../app/navigation';
import { isSectionId, type SectionId } from '../../../domain/compite/sectionIds';
import { sectionDef, sectionNumber, sectionStatus } from '../../../domain/compite/sections';
import { ranBrief } from '../../../domain/compite/brief';
import { classic } from '../../../state/classic';
import { Icon } from '../../../ui/Icon';
import type { CardId } from '../detailState';
import '../compite.css';
import '../space/space.css';
import './areas.css';
import { AreaBody } from './AreaBody';
import { AstroBox } from './AstroBox';
import { askAdjust, goTo, openTool, rememberSection, takeTool, TOOL_SECTION } from './nav';
import { StateBadge } from './parts';

function Area({ id }: { readonly id: SectionId }) {
  const panel = classic.value.panel;
  const ran = ranBrief(panel);
  const def = sectionDef(id);
  const status = sectionStatus(id, panel);
  const [tool, setTool] = useState<CardId | null>(() => takeTool());
  useEffect(() => {
    rememberSection(id);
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
      <header class="cs-head">
        <button
          type="button"
          class="cs-back"
          onClick={() => {
            goTo('analisis');
          }}
        >
          <Icon name="back" size={16} /> Los 9 apartados
        </button>
        <p class="eyebrow">
          Apartado {sectionNumber(id)} · {def.essential ? 'Esencial' : 'Avanzado'}
        </p>
        <h2 class="section-title">{def.question}</h2>
        <StateBadge state={status.state} />
        <details class="cs-what">
          <summary>¿Qué es esto?</summary>
          <p>{def.what}</p>
        </details>
      </header>

      {status.state === 'done' ? (
        <p class="cs-conclusion">{status.conclusion}</p>
      ) : (
        <p class="cs-missing">{status.note}</p>
      )}
      {def.building && (
        <p class="fine">Este apartado se está construyendo. Mientras, usa estas herramientas.</p>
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

      <AstroBox section={id} panel={panel} />
    </div>
  );
}

export function SectionScreen() {
  const current = route.value;
  const sub = current.kind === 'tab' ? current.sub : undefined;
  return sub && isSectionId(sub) ? <Area key={sub} id={sub} /> : null;
}
