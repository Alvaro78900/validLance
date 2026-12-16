/**
 * Lo que hace que se sienta como una app: instalarla, saber si hay conexión y avisar de versiones nuevas.
 */
import { signal } from '@preact/signals';
import { isIos, isStandalone } from '../lib/platform';
import { showToast } from './toasts';

/** Evento de Chrome/Android para ofrecer «Instalar» (no está en los tipos estándar). */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

export const online = signal(true);
export const canPromptInstall = signal(false);
export const installed = signal(false);
export const ios = signal(false);

let deferredPrompt: BeforeInstallPromptEvent | null = null;

export function startPwa(win: Window = window): void {
  online.value = win.navigator.onLine;
  win.addEventListener('online', () => {
    online.value = true;
  });
  win.addEventListener('offline', () => {
    online.value = false;
  });

  const nav = win.navigator as Navigator & { standalone?: boolean };
  ios.value = isIos(nav.userAgent, nav.maxTouchPoints);
  installed.value = isStandalone(win.matchMedia('(display-mode: standalone)').matches, nav.standalone);

  win.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    canPromptInstall.value = true;
  });
  win.addEventListener('appinstalled', () => {
    installed.value = true;
    canPromptInstall.value = false;
    deferredPrompt = null;
  });
}

/** Abre el aviso de instalación del navegador (Android y ordenador). */
export async function promptInstall(): Promise<void> {
  if (deferredPrompt === null) return;
  const event = deferredPrompt;
  deferredPrompt = null;
  canPromptInstall.value = false;
  await event.prompt();
  const choice = await event.userChoice;
  if (choice.outcome === 'accepted') installed.value = true;
}

/** Se llama cuando el service worker tiene una versión nueva lista. */
export function announceUpdate(apply: () => void): void {
  showToast('Hay una versión nueva de ValidLance.', {
    action: { label: 'Actualizar', run: apply },
    durationMs: 0,
  });
}

export function announceOfflineReady(): void {
  showToast('Lista para usar sin conexión.');
}
