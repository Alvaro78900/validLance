/**
 * Página suelta para probar la app en un móvil sin publicar nada, con un proyecto de ejemplo que solo vive en
 * la memoria. `npm run muestra` la deja en un único archivo HTML. No forma parte de la app.
 */
import { signal } from '@preact/signals';
import { render } from 'preact';
import { App } from '../src/app/App';
import { navigate, startNavigation } from '../src/app/navigation';
import { refreshClassic } from '../src/state/classic';
import { forgetAnswers } from '../src/state/firstTime';
import { initStore, settings } from '../src/state/store';
import { installed } from '../src/state/pwa';
import { showToast } from '../src/state/toasts';
import { liveStage, tier } from '../src/state/visual';
import { memoryStorage } from '../src/lib/memoryStorage';
import { EXAMPLE } from '../src/presentacion/ejemplo';
import { startFrame } from '../src/presentacion/marco';
import { frameSource, isFrame } from '../src/state/presentacion';
import '../src/styles/tokens.css';
import '../src/styles/base.css';
import '../src/styles/shell.css';
import '../src/styles/components.css';
import '../src/styles/universe.css';
import '../src/styles/desktop.css';
import '../src/styles/inicio.css';
import './muestra.css';

/** Cambia para volver a empezar. */
const round = signal(0);
/** Se elige cómo entrar una sola vez: después no hay nada encima de la app. */
const chosen = signal(false);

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
  chosen.value = true;
}

function Door() {
  return (
    <main class="muestra-door">
      <h1>ValidLance</h1>
      <p>Muestra privada. Nada de lo que escribas se guarda: al recargar vuelve a estar vacía.</p>
      <button
        type="button"
        class="btn btn--primary btn--wide"
        onClick={() => {
          start({});
        }}
      >
        Como la primera vez
      </button>
      <button
        type="button"
        class="btn btn--wide"
        onClick={() => {
          start(EXAMPLE);
        }}
      >
        Con un proyecto de ejemplo
      </button>
      <label class="muestra-fps">
        <input
          type="checkbox"
          checked={settings.value.showFps}
          onChange={(event) => {
            settings.value = { ...settings.value, showFps: event.currentTarget.checked };
          }}
        />
        Ver los fps arriba a la derecha
      </label>
    </main>
  );
}

const Muestra = () => (chosen.value ? <App key={round.value} /> : <Door />);

async function open(root: HTMLElement): Promise<void> {
  await initStore({ dbName: 'validlance-muestra', storage: memoryStorage({}, memory) });
  settings.value = { ...settings.value, quality: 'auto', showFps: false };
  // Aquí dentro no se puede instalar.
  installed.value = true;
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

  render(<Muestra />, root);

  // Para grabar el vídeo fotograma a fotograma.
  Object.assign(window, { muestra: { liveStage, tier, settings, round, navigate, start, example: EXAMPLE } });
}

const root = document.getElementById('app');
// La presentación enseña esta misma página en un marco: como es un archivo suelto, se le pasa entera.
// eslint-disable-next-line no-restricted-properties -- la página entera, tal cual llegó: no se escribe nada en ella
const page = `<!doctype html>${document.documentElement.outerHTML}`;
if (root && isFrame(window)) {
  startFrame(root);
  Object.assign(window, { muestra: { liveStage, tier } });
} else if (root) {
  frameSource.attrs = { srcDoc: page };
  await open(root);
}
