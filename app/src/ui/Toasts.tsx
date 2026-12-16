import { dismissToast, runToastAction, toasts } from '../state/toasts';
import { Icon } from './Icon';

/** Zona de avisos. Siempre está en la página para que los lectores de pantalla los anuncien. */
export function Toasts() {
  return (
    <div class="toasts" aria-live="polite" aria-relevant="additions">
      {toasts.value.map((toast) => (
        <div
          key={toast.id}
          class={`toast toast--${toast.tone}`}
          role={toast.tone === 'error' ? 'alert' : 'status'}
        >
          <p class="toast-msg">{toast.message}</p>
          {toast.action && (
            <button
              type="button"
              class="toast-action"
              onClick={() => {
                runToastAction(toast);
              }}
            >
              {toast.action.label}
            </button>
          )}
          <button
            type="button"
            class="icon-btn icon-btn--sm"
            aria-label="Cerrar aviso"
            onClick={() => {
              dismissToast(toast.id);
            }}
          >
            <Icon name="close" size={18} />
          </button>
        </div>
      ))}
    </div>
  );
}
