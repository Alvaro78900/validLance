/**
 * Detección del dispositivo. Funciones puras: reciben lo que necesitan para poder probarlas.
 */

/** iPhone o iPad (el iPad moderno dice ser un Mac, pero tiene pantalla táctil). */
export function isIos(userAgent: string, maxTouchPoints: number): boolean {
  if (/iPhone|iPad|iPod/.test(userAgent)) return true;
  return /Macintosh/.test(userAgent) && maxTouchPoints > 1;
}

/** La app está abierta como app instalada, no dentro del navegador. */
export function isStandalone(displayModeStandalone: boolean, iosStandalone: boolean | undefined): boolean {
  return displayModeStandalone || iosStandalone === true;
}

/** Hay vibración disponible (Android sí; iPhone no la ofrece a las webs). */
export function canVibrate(nav: { vibrate?: unknown }): boolean {
  return typeof nav.vibrate === 'function';
}
