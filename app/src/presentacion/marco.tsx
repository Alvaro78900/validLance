/**
 * Lo que corre dentro del marco de la presentación: la app de verdad, con un proyecto de ejemplo en la memoria.
 * No abre la base de datos ni el almacenamiento de este dispositivo, y no se puede tocar: solo se recorre.
 */
import { signal } from '@preact/signals';
import { render } from 'preact';
import { App, loadAgents } from '../app/App';
import { show } from '../app/navigation';
import { loadSpace } from '../sections/RutaSection';
import { connectClassic } from '../state/classic';
import { READY, zoom, type Order } from '../state/presentacion';
import { settings, status } from '../state/store';
import { liveStage } from '../state/visual';
import { memoryStorage } from '../lib/memoryStorage';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { EXAMPLE } from './ejemplo';
import './marco.css';
import { TOUR, stopAt } from './recorrido';

const started = signal(false);
let at = 0;
let paused = false;
let timer: ReturnType<typeof setTimeout> | undefined;

function wait(): void {
  clearTimeout(timer);
  if (!paused) timer = setTimeout(go, (TOUR[at]?.seconds ?? 5) * 1000, 1);
}

function go(by: number): void {
  at = stopAt(at, by);
  const stop = TOUR[at];
  if (stop) show(stop.route);
  wait();
}

/** La cámara se mueve muy despacio, como si alguien la llevara en la mano. */
function drift(now: number): void {
  liveStage.value?.engine.look(Math.sin(now / 2600) * 0.45, Math.cos(now / 3400) * 0.3);
  requestAnimationFrame(drift);
}

function obey(order: Order): void {
  if (order.vl === 'zoom') {
    zoom.value = order.zoom;
    liveStage.value?.engine.resize();
  } else if (order.vl === 'empieza') {
    if (started.value) return;
    started.value = true;
    wait();
  } else if (!started.value) return;
  else if (order.vl === 'paso') go(order.by);
  else {
    paused = !paused;
    wait();
  }
}

const Presentation = () =>
  started.value ? (
    <>
      <ErrorBoundary where="presentación">
        <App />
      </ErrorBoundary>
      <p class="show-label">Proyecto de ejemplo</p>
    </>
  ) : null;

export function startFrame(root: HTMLElement): void {
  document.documentElement.classList.add('is-show');
  zoom.value = 1;
  const example = memoryStorage(EXAMPLE);
  connectClassic({ storage: example, db: null });
  status.value = 'ready';
  settings.value = { ...settings.value, quality: 'completa', showFps: false, hapticsEnabled: false };
  show({ kind: 'inicio' });
  root.textContent = '';
  render(<Presentation />, root);

  window.addEventListener('message', (event: MessageEvent<Order>) => {
    if (event.source === window.parent) obey(event.data);
  });
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(drift);

  // Todo descargado antes de empezar: en mitad del vídeo no puede aparecer nada cargando.
  void Promise.allSettled([
    import('../engine/engine'),
    import('../engine/places'),
    loadAgents(),
    loadSpace(),
    document.fonts.ready,
  ]).then(() => {
    window.parent.postMessage(READY, '*');
  });
}
