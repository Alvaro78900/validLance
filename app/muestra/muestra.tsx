/**
 * Página suelta para probar el motor visual en un móvil sin publicar nada: solo la pantalla de Inicio, con el
 * medidor de fluidez. `npm run muestra` la deja en un único archivo HTML. No forma parte de la app.
 */
import { signal } from '@preact/signals';
import { route } from '../src/app/navigation';
import { render } from 'preact';
import type { Quality } from '../src/engine/quality';
import { InicioScreen } from '../src/sections/InicioScreen';
import { settings } from '../src/state/store';
import { lastStage, look } from '../src/state/visual';
import { Backdrop } from '../src/ui/Backdrop';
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

/** Cambia para volver a empezar la animación. */
const round = signal(0);

function again(): void {
  route.value = { kind: 'inicio' };
  round.value++;
}

// Un archivo suelto no siempre deja cambiar la dirección: aquí no hace falta.
const push = window.history.pushState.bind(window.history);
window.history.pushState = (...args: Parameters<typeof push>) => {
  try {
    push(...args);
  } catch {
    // Sin historial, la muestra funciona igual.
  }
};

function Muestra() {
  const { quality } = settings.value;
  const inside = route.value.kind === 'tab';
  return (
    <div class="shell shell--inicio" key={round.value}>
      <Backdrop scene={inside ? null : 'inicio'} />
      {inside ? (
        <div class="muestra-in">
          <p>Hasta aquí llega la prueba. En la app, ahora empieza tu proyecto.</p>
          <button type="button" class="btn" onClick={again}>
            Verlo otra vez
          </button>
        </div>
      ) : (
        <InicioScreen />
      )}
      <div class="muestra-bar" role="group" aria-label="Probar">
        {LEVELS.map((level) => (
          <button
            key={level.id}
            type="button"
            aria-pressed={quality === level.id}
            onClick={() => {
              settings.value = { ...settings.value, quality: level.id };
              again();
            }}
          >
            {level.label}
          </button>
        ))}
        <button type="button" onClick={again}>
          Repetir
        </button>
      </div>
      {look.value === 'fijo' && quality !== 'fijo' && (
        <p class="fps">Este dispositivo usa la imagen quieta</p>
      )}
    </div>
  );
}

route.value = { kind: 'inicio' };
settings.value = { ...settings.value, showFps: true };
const root = document.getElementById('app');
if (root) render(<Muestra />, root);

// Para grabar el vídeo fotograma a fotograma.
Object.assign(window, { muestra: { stage: lastStage, settings, round } });
