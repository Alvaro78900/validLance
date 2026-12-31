/**
 * El modo presentación: un recorrido por la app para grabarla. Lo que se ve es la app de verdad, pero en un marco
 * aparte con un proyecto de ejemplo que solo vive en la memoria: no lee ni toca tus datos.
 */
import { signal } from '@preact/signals';

export type Format = 'horizontal' | 'vertical';

/** Tamaño con el que se maqueta la app en cada formato (luego se amplía hasta llenar la pantalla). */
export const FORMATS: Readonly<Record<Format, { readonly width: number; readonly height: number }>> = {
  horizontal: { width: 1440, height: 810 },
  vertical: { width: 414, height: 736 },
};

/** El formato que se está presentando, o `null`. Mientras tanto, el dibujo de la app de debajo se para. */
export const presenting = signal<Format | null>(null);

/** Dentro del marco: cuánto se amplía, para dibujar con esa misma nitidez. Fuera es `null`. */
export const zoom = signal<number | null>(null);

/** De dónde sale el marco. La muestra lo cambia, porque es un archivo suelto. */
export const frameSource: { attrs: { readonly src: string } | { readonly srcDoc: string } } = {
  attrs: { src: './?presentacion' },
};

/** Lo que la pantalla le dice al marco. */
export type Order =
  | { readonly vl: 'zoom'; readonly zoom: number }
  | { readonly vl: 'empieza' }
  | { readonly vl: 'paso'; readonly by: 1 | -1 }
  | { readonly vl: 'pausa' };

/** Lo que contesta el marco cuando ya está todo cargado. */
export const READY = 'vl-presentacion-lista';

/** Cuántas veces cabe ampliado, sin recortar nada. */
export function fit(format: Format, width: number, height: number): number {
  const size = FORMATS[format];
  return Math.min(width / size.width, height / size.height);
}

/** Lo más que se dibuja, en píxeles: más allá no se nota y solo lo haría ir a tirones. */
const MAX_PIXELS = 3_700_000;

/** La nitidez del dibujo dentro del marco: la de la pantalla de verdad, ampliación incluida. */
export function sharpness(scale: number, width: number, height: number, screen: number): number {
  return Math.max(1, Math.min(screen * scale, Math.sqrt(MAX_PIXELS / (width * height))));
}

/** ¿Es esta página el marco de una presentación? Nunca lo es si se abre sola. */
export const isFrame = (win: Window): boolean => win.parent !== win && win.name === 'vl-presentacion';

/** El botón con el que se abrió: al salir se vuelve a él. */
let opener: HTMLElement | null = null;

/** Empieza. Pide pantalla completa en el mismo clic (después el navegador ya no deja). */
export function present(format: Format, from: HTMLElement): void {
  opener = from;
  const root = document.documentElement;
  // Si no la concede, se presenta igual en la ventana.
  if (typeof root.requestFullscreen === 'function') root.requestFullscreen().catch(() => undefined);
  presenting.value = format;
}

export function stopPresenting(): void {
  presenting.value = null;
  // Cuando la app de debajo ya se puede volver a usar.
  requestAnimationFrame(() => opener?.focus());
  if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
}
