/**
 * Avisos cortos que aparecen abajo («toasts»). Pueden llevar un botón, como «Deshacer».
 */
import { signal } from '@preact/signals';

export interface ToastAction {
  readonly label: string;
  readonly run: () => void;
}

export interface Toast {
  readonly id: number;
  readonly message: string;
  readonly tone: 'info' | 'error';
  readonly action: ToastAction | null;
}

export const MAX_TOASTS = 3;
export const toasts = signal<readonly Toast[]>([]);

let nextId = 1;
const timers = new Map<number, ReturnType<typeof setTimeout>>();

export function dismissToast(id: number): void {
  const timer = timers.get(id);
  if (timer !== undefined) clearTimeout(timer);
  timers.delete(id);
  toasts.value = toasts.value.filter((t) => t.id !== id);
}

/** Muestra un aviso. Con botón dura más, para dar tiempo a pulsar «Deshacer». */
export function showToast(
  message: string,
  options: {
    readonly tone?: Toast['tone'];
    readonly action?: ToastAction;
    readonly durationMs?: number;
  } = {},
): number {
  const id = nextId++;
  const toast: Toast = { id, message, tone: options.tone ?? 'info', action: options.action ?? null };
  const kept = toasts.value.slice(-(MAX_TOASTS - 1));
  for (const old of toasts.value) if (!kept.includes(old)) dismissToast(old.id);
  toasts.value = [...kept, toast];
  const duration = options.durationMs ?? (toast.action ? 8000 : 4000);
  if (duration > 0) {
    timers.set(
      id,
      setTimeout(() => {
        dismissToast(id);
      }, duration),
    );
  }
  return id;
}

/** Ejecuta el botón del aviso y lo cierra. */
export function runToastAction(toast: Toast): void {
  dismissToast(toast.id);
  toast.action?.run();
}
