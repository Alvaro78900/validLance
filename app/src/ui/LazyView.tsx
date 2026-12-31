import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { reportError } from '../state/errors';
import { Skeleton } from './Skeleton';

interface LazyViewProps<P extends object> {
  /** Descarga la pantalla (guarda tú la promesa para no pedirla dos veces). */
  readonly load: () => Promise<ComponentType<P>>;
  /** Qué se carga, para el texto de espera y el registro de errores («Compite»). */
  readonly label: string;
  /** Lo que recibe la pantalla, si necesita algo. */
  readonly props?: P;
}

/** Muestra una pantalla que se descarga aparte: esqueleto mientras llega y «Reintentar» si falla. */
export function LazyView<P extends object>({ load, label, props }: LazyViewProps<P>) {
  const [View, setView] = useState<ComponentType<P> | null>(
    () => (loaded.get(load) as ComponentType<P> | undefined) ?? null,
  );
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    load()
      .then((ready) => {
        if (alive) setView(() => ready);
      })
      .catch((error: unknown) => {
        reportError(error, `cargar ${label}`, { notify: false });
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [attempt, load, label]);
  if (View) return <View {...((props ?? {}) as P)} />;
  if (failed) {
    return (
      <div class="section-inner">
        <p class="note">No he podido cargar {label}. ¿Tienes conexión?</p>
        <button
          type="button"
          class="btn"
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          Reintentar
        </button>
      </div>
    );
  }
  return (
    <div class="section-inner">
      <Skeleton lines={5} label={`Cargando ${label}…`} />
    </div>
  );
}

/** Lo ya descargado: se pinta al momento, sin pasar por el esqueleto. */
const loaded = new WeakMap<object, unknown>();

/** Guarda la descarga de un módulo; si falla, la olvida para poder reintentar. */
export function once<T>(importer: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | null = null;
  const load = (): Promise<T> => {
    pending ??= importer();
    pending.then(
      (value) => loaded.set(load, value),
      () => {
        pending = null;
      },
    );
    return pending;
  };
  return load;
}
