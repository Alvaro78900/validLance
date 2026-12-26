/**
 * Punto de entrada: arranca la navegación, los datos y la app.
 * Es el único sitio que toca `window` para enganchar cosas globales.
 */
import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app/App';
import { startNavigation } from './app/navigation';
import { installGlobalErrorHandlers, reportError } from './state/errors';
import { announceOfflineReady, announceUpdate, startPwa } from './state/pwa';
import { startClassicSync } from './state/classic';
import { initStore } from './state/store';
import { ErrorBoundary } from './ui/ErrorBoundary';
import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import './styles/components.css';
import './styles/universe.css';

installGlobalErrorHandlers();
startNavigation();
startPwa();
const storeReady = initStore();
startClassicSync();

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
