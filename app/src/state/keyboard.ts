/**
 * El teclado del móvil. En iPhone tapa la página sin avisar: se mide cuánto tapa (`--kb`) y la interfaz se
 * encoge para que el campo quede siempre a la vista. Mientras escribes, la barra de abajo se aparta.
 */

/** Menos de esto no es un teclado: es la barra del navegador, que sale y entra. */
const MIN_KEYBOARD = 140;

const NOT_TEXT: ReadonlySet<string> = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'file',
  'range',
  'color',
]);

export const isTyping = (el: Element | null): boolean =>
  el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !NOT_TEXT.has(el.type));

/** Cuánto tapa el teclado, y si está abierto. Función pura, para poder probarla. */
export function keyboardState(at: {
  readonly typing: boolean;
  /** La altura más grande que se ha visto con este ancho. */
  readonly full: number;
  readonly layout: number;
  readonly visible: number;
  readonly offset: number;
}): { readonly open: boolean; readonly covered: number } {
  const open = at.typing && at.full - at.visible > MIN_KEYBOARD;
  return { open, covered: open ? Math.max(0, Math.round(at.layout - at.visible - at.offset)) : 0 };
}

export function startKeyboard(): () => void {
  const view = window.visualViewport;
  const root = document.documentElement;
  const abort = new AbortController();
  const options = { signal: abort.signal, passive: true };
  // En iPhone, sin esto los botones no se hunden al tocarlos.
  document.addEventListener('touchstart', () => undefined, options);
  if (!view || !window.matchMedia('(pointer: coarse)').matches)
    return () => {
      abort.abort();
    };
  let width = window.innerWidth;
  let full = window.innerHeight;
  const update = (): void => {
    if (window.innerWidth !== width) {
      width = window.innerWidth;
      full = 0;
    }
    full = Math.max(full, window.innerHeight, view.height);
    const { open, covered } = keyboardState({
      typing: isTyping(document.activeElement),
      full,
      layout: window.innerHeight,
      visible: view.height,
      offset: view.offsetTop,
    });
    root.toggleAttribute('data-kb', open);
    root.style.setProperty('--kb', `${String(covered)}px`);
  };
  view.addEventListener('resize', update, options);
  view.addEventListener('scroll', update, options);
  document.addEventListener('focusin', update, options);
  return () => {
    abort.abort();
    root.removeAttribute('data-kb');
    root.style.removeProperty('--kb');
  };
}
