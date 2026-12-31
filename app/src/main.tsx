/**
 * Punto de entrada: arranca la navegación, los datos y la app.
 * Es el único sitio que toca `window` para enganchar cosas globales.
 */
import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app/App';
import { startNavigation } from './app/navigation';
import { isFrame } from './state/presentacion';
import { installGlobalErrorHandlers, reportError } from './state/errors';
import { announceOfflineReady, announceUpdate, startPwa } from './state/pwa';
import { isFirstTime, startClassicSync } from './state/classic';
import { initStore } from './state/store';
import { ErrorBoundary } from './ui/ErrorBoundary';
import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import './styles/components.css';
import './styles/universe.css';
import './styles/desktop.css';
import './styles/inicio.css';

function mount(): void {
  const root = document.getElementById('app');
  if (!root) return;
  root.textContent = '';
  render(
    <ErrorBoundary where="app">
      <App />
    </ErrorBoundary>,
    root,
  );
  document.documentElement.dataset['ready'] = '1';
  document.getElementById('boot-fail')?.remove();
}

/** La app de siempre, con tus datos. */
function start(): void {
  startPwa();
  // Tu proyecto se lee al momento: si no hay ninguno, se entra por la pantalla de Inicio.
  const storeReady = initStore();
  startNavigation(window, isFirstTime() ? { kind: 'inicio' } : undefined);
  startClassicSync();

  // Normalmente tus datos tardan unos milisegundos en leerse: se espera a tenerlos para que la pantalla
  // no «salte» al aparecer. Si tardan más de 400 ms, se pinta ya con huecos de carga.
  void Promise.race([storeReady, new Promise((resolve) => setTimeout(resolve, 400))]).then(mount);

  const updateSW = registerSW({
    onNeedRefresh() {
      announceUpdate(() => void updateSW(true));
    },
    onOfflineReady() {
      announceOfflineReady();
    },
    onRegisterError(error: unknown) {
      reportError(error, 'service worker', { notify: false });
    },
  });
}

installGlobalErrorHandlers();
const root = document.getElementById('app');
// Dentro del marco de la presentación no se abre nada tuyo: solo el proyecto de ejemplo.
if (root && isFrame(window)) {
  void import('./presentacion/marco').then(({ startFrame }) => {
    startFrame(root);
    document.documentElement.dataset['ready'] = '1';
  });
} else start();
