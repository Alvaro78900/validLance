/**
 * La presentación por fuera: fondo negro, el marco ampliado hasta llenar la pantalla y ningún control a la vista.
 * Se maneja con el teclado: Esc sale, las flechas cambian de pantalla y el espacio la detiene.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  FORMATS,
  READY,
  fit,
  frameSource,
  stopPresenting,
  type Format,
  type Order,
} from '../state/presentacion';
import './pantalla.css';

/** Lo que se ven las instrucciones antes de empezar: también tapa el aviso de pantalla completa del navegador. */
const HINT_MS = 5000;

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export default function Pantalla({ format }: { readonly format: Format }) {
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [playing, setPlaying] = useState(false);
  const [scale, setScale] = useState(() => fit(format, innerWidth, innerHeight));
  const send = (order: Order): void => {
    frame.current?.contentWindow?.postMessage(order, '*');
  };

  useEffect(() => {
    root.current?.focus();
    const abort = new AbortController();
    const on = { signal: abort.signal };
    const hint = wait(HINT_MS);
    window.addEventListener(
      'message',
      (event: MessageEvent<unknown>) => {
        if (event.source !== frame.current?.contentWindow || event.data !== READY) return;
        send({ vl: 'zoom', zoom: fit(format, innerWidth, innerHeight) });
        void hint.then(() => {
          if (abort.signal.aborted) return;
          setPlaying(true);
          send({ vl: 'empieza' });
        });
      },
      on,
    );
    window.addEventListener(
      'resize',
      () => {
        const next = fit(format, innerWidth, innerHeight);
        setScale(next);
        send({ vl: 'zoom', zoom: next });
      },
      on,
    );
    // El navegador sale de pantalla completa con Esc sin avisar a la página: se cierra al notarlo.
    let full = false;
    document.addEventListener(
      'fullscreenchange',
      () => {
        if (document.fullscreenElement) full = true;
        else if (full) stopPresenting();
      },
      on,
    );
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') stopPresenting();
        else if (event.key === 'ArrowRight') send({ vl: 'paso', by: 1 });
        else if (event.key === 'ArrowLeft') send({ vl: 'paso', by: -1 });
        else if (event.key === ' ') send({ vl: 'pausa' });
        else return;
        event.preventDefault();
      },
      on,
    );
    return () => {
      abort.abort();
    };
  }, [format]);

  const { width, height } = FORMATS[format];
  return (
    <div
      ref={root}
      class={`show${playing ? ' is-playing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Presentación"
      aria-describedby="show-hint"
      tabIndex={-1}
    >
      <iframe
        ref={frame}
        {...frameSource.attrs}
        name="vl-presentacion"
        title="Recorrido por la app con un proyecto de ejemplo"
        class={`show-frame show-frame--${format}`}
        width={width}
        height={height}
        tabIndex={-1}
        style={{ scale: String(scale) }}
      />
      <p id="show-hint" class="show-hint">
        <strong>Empieza en unos segundos</strong>
        <span>
          <kbd>Esc</kbd> para salir
        </span>
        <span>
          <kbd>←</kbd> <kbd>→</kbd> para cambiar de pantalla
        </span>
        <span>
          <kbd>Espacio</kbd> para quedarte en una
        </span>
      </p>
    </div>
  );
}
