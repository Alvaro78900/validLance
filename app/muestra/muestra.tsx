/**
 * Página suelta para probar la app en un móvil sin publicar nada, con un proyecto de ejemplo que solo vive en
 * la memoria. `npm run muestra` la deja en un único archivo HTML. No forma parte de la app.
 */
import { signal } from '@preact/signals';
import { render } from 'preact';
import { App } from '../src/app/App';
import { navigate, startNavigation } from '../src/app/navigation';
import type { Quality } from '../src/engine/quality';
import { refreshClassic } from '../src/state/classic';
import { forgetAnswers } from '../src/state/firstTime';
import { initStore, settings } from '../src/state/store';
import { showToast } from '../src/state/toasts';
import { liveStage, look } from '../src/state/visual';
import { EXAMPLE } from './ejemplo';
import '../src/styles/tokens.css';
import '../src/styles/base.css';
import '../src/styles/shell.css';
import '../src/styles/components.css';
import '../src/styles/universe.css';
import '../src/styles/inicio.css';
import './muestra.css';

const LEVELS: readonly { readonly id: Quality; readonly label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'alto', label: 'Alto' },
  { id: 'medio', label: 'Medio' },
  { id: 'ligero', label: 'Ligero' },
  { id: 'fijo', label: 'Quieta' },
];

/** Cambia para volver a empezar. */
const round = signal(0);
const panelOpen = signal(false);

// Un archivo suelto no siempre deja cambiar la dirección: aquí no hace falta.
for (const name of ['pushState', 'replaceState'] as const) {
  const real = window.history[name].bind(window.history);
  window.history[name] = (data: unknown, unused: string, url?: string | URL | null) => {
    try {
      real(data, unused, url);
    } catch {
      // Sin historial, la muestra funciona igual.
    }
  };
}

/** Tus datos en la muestra: solo están en la memoria. Empieza sin nada, como la primera vez. */
const memory = new Map<string, string>();

/** Vuelve a Inicio, vacía o con el proyecto de ejemplo. */
function start(data: Readonly<Record<string, string>>): void {
  memory.clear();
  for (const [key, value] of Object.entries(data)) memory.set(key, value);
  forgetAnswers();
  refreshClassic();
  navigate({ kind: 'inicio' });
  round.value++;
  panelOpen.value = false;
}

function Bar() {
  const { quality } = settings.value;
  return (
    <div class="muestra-bar" role="group" aria-label="Muestra">
      <button
        type="button"
        aria-expanded={panelOpen.value}
        onClick={() => {
          panelOpen.value = !panelOpen.value;
        }}
      >
        Muestra{look.value === 'fijo' ? ' · imagen quieta' : ''}
      </button>
      {panelOpen.value && (
        <>
          {LEVELS.map((level) => (
            <button
              key={level.id}
              type="button"
              aria-pressed={quality === level.id}
              onClick={() => {
                settings.value = { ...settings.value, quality: level.id };
              }}
            >
              {level.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              start({});
            }}
          >
            Primera vez, sin datos
          </button>
          <button
            type="button"
            onClick={() => {
              start(EXAMPLE);
            }}
          >
            Con proyecto de ejemplo
          </button>
        </>
      )}
    </div>
  );
}

function Muestra() {
  return (
    <>
      <App key={round.value} />
      <Bar />
    </>
  );
}

await initStore({
  dbName: 'validlance-muestra',
  storage: {
    get length() {
      return memory.size;
    },
    key: (i) => [...memory.keys()][i] ?? null,
    getItem: (k) => memory.get(k) ?? null,
    setItem: (k, v) => {
      memory.set(k, v);
    },
    removeItem: (k) => {
      memory.delete(k);
    },
  },
});
settings.value = { ...settings.value, quality: 'auto', showFps: true };
startNavigation(window, { kind: 'inicio' });

// Lo que aún vive en la versión clásica se abre en la web publicada: aquí dentro no está.
const CLASSIC = 'https://alvaro78900.github.io/validLance/';
document.addEventListener(
  'click',
  (event) => {
    const link = (event.target as Element).closest('a');
    const href = link?.getAttribute('href');
    if (!link || !href || href.startsWith('#') || /^https?:/.test(href)) return;
    link.href = CLASSIC + (/#.*$/.exec(href)?.[0] ?? '');
    link.target = '_blank';
    link.rel = 'noopener';
    showToast('Se abre en la versión clásica, en otra pestaña. No ve los datos de esta muestra.');
  },
  true,
);

const root = document.getElementById('app');
if (root) render(<Muestra />, root);

// Para grabar el vídeo fotograma a fotograma.
Object.assign(window, { muestra: { liveStage, settings, round, navigate, start, example: EXAMPLE } });
