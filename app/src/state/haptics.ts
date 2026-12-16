import { settings } from './store';
import { canVibrate } from '../lib/platform';

/** Vibración muy corta al tocar, si el móvil la tiene y la persona no la ha desactivado. */
export function tapFeedback(): void {
  if (!settings.value.hapticsEnabled || !canVibrate(navigator)) return;
  try {
    navigator.vibrate(8);
  } catch {
    // Algunos navegadores la bloquean sin avisar: no pasa nada.
  }
}
