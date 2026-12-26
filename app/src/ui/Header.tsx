import { goBack, navigate, route } from '../app/navigation';
import type { SubId } from '../app/router';
import { effectivePanel, recordAt, textAt } from '../classic/state';
import { activeModel, modelBarLabel } from '../domain/project/model';
import { classic } from '../state/classic';
import { tapFeedback } from '../state/haptics';
import { tabLabel } from './BottomBar';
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
  tareas: 'Tareas',
  astro: 'Astro',
  orion: 'Orión',
  editar: 'Editar proyecto',
  privacidad: 'Privacidad',
};

export function Header() {
  const current = route.value;
  const inSettings = current.kind === 'ajustes';
  const sub = current.kind === 'tab' ? current.sub : undefined;
  // Dentro de Ajustes o de una pantalla de una pestaña (Compite): botón «volver» en vez del logo.
  const inner = inSettings || sub !== undefined;
  const title = inSettings ? 'Ajustes' : sub ? SUB_LABEL[sub] : tabLabel(current.tab);
  // En Tu proyecto y en Compite manda el nombre de tu proyecto (o tu modelo, si aún no tiene nombre).
  const home = !inSettings && !sub && current.tab === 'proyecto';
  const { panel } = classic.value;
  const name =
    textAt(recordAt(effectivePanel(panel), 'idea'), 'name').trim() || modelBarLabel(activeModel(panel));
  const over = sub === 'compite' ? name || 'Tu proyecto' : home && name ? 'Tu proyecto' : 'ValidLance';
  const twoLines = sub === 'compite' || (home && name !== '');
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
      <h1 class={`topbar-title${twoLines ? ' topbar-title--project' : ''}`}>
        <span class="topbar-app">{over}</span>
        <span class="topbar-sep" aria-hidden="true">
          ·
        </span>
        {home && name ? name : title}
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
