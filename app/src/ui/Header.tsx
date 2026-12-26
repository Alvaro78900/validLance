import { goBack, navigate, route } from '../app/navigation';
import { tapFeedback } from '../state/haptics';
import type { SubId } from '../app/router';
import { tabLabel } from './BottomBar';
import { effectivePanel, recordAt, textAt } from '../classic/state';
import { classic } from '../state/classic';

import { Icon } from './Icon';

const SUB_LABEL: Readonly<Record<SubId, string>> = {
  compite: 'Compite',
  analisis: 'Análisis completo',
  competidores: 'Competidores',
  mercado: 'Mercado',
  publico: 'Público',
  precio: 'Precio',
  producto: 'Producto',
  marketing: 'Marketing',
  web: 'Web y buscadores',
  opiniones: 'Opiniones',
  estrategia: 'Estrategia',
};

export function Header() {
  const current = route.value;
  const inSettings = current.kind === 'ajustes';
  const sub = current.kind === 'tab' ? current.sub : undefined;
  // Dentro de Ajustes o de una pantalla de una pestaña (Compite): botón «volver» en vez del logo.
  const inner = inSettings || sub !== undefined;
  const title = inSettings ? 'Ajustes' : sub ? SUB_LABEL[sub] : tabLabel(current.tab);
  // En Compite, arriba va el nombre de tu proyecto en lugar del de la app.
  const projectName =
    sub === 'compite' ? textAt(recordAt(effectivePanel(classic.value.panel), 'idea'), 'name').trim() : '';
  return (
    <header class="topbar">
      {inner ? (
        <button
          type="button"
          class="icon-btn"
          aria-label="Volver"
          onClick={() => {
            tapFeedback();
            goBack();
          }}
        >
          <Icon name="back" />
        </button>
      ) : (
        <span class="brand" aria-hidden="true">
          <img src="icon-192.png" width="28" height="28" alt="" decoding="async" />
        </span>
      )}
      <h1 class={`topbar-title${sub === 'compite' ? ' topbar-title--project' : ''}`}>
        <span class="topbar-app">{projectName || (sub === 'compite' ? 'Tu proyecto' : 'ValidLance')}</span>
        <span class="topbar-sep" aria-hidden="true">
          ·
        </span>
        {title}
      </h1>
      {inSettings ? (
        <span class="icon-btn-space" />
      ) : (
        <a
          class="icon-btn"
          href="#/ajustes"
          aria-label="Ajustes"
          onClick={(event) => {
            event.preventDefault();
            tapFeedback();
            navigate({ kind: 'ajustes' });
          }}
        >
          <Icon name="settings" />
        </a>
      )}
    </header>
  );
}
