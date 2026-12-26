/**
 * Hoja que sube desde abajo (como en las apps).
 * - Se cierra deslizando hacia abajo, tocando fuera, con Escape o con el botón «atrás» del móvil.
 * - Usa <dialog> del navegador: el foco se queda dentro y el resto de la página no se puede tocar.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef } from 'preact/hooks';
import { isOverlayStep, pushOverlayStep } from '../app/navigation';
import { Icon } from './Icon';

/** Lo que hay que arrastrar hacia abajo (en píxeles) para cerrar. */
export const SWIPE_CLOSE_DISTANCE = 90;
/** O un gesto rápido: píxeles por milisegundo. */
export const SWIPE_CLOSE_SPEED = 0.6;

export function shouldCloseAfterSwipe(distance: number, durationMs: number): boolean {
  if (distance <= 0) return false;
  return distance >= SWIPE_CLOSE_DISTANCE || distance / Math.max(durationMs, 1) >= SWIPE_CLOSE_SPEED;
}

interface SheetProps {
  readonly open: boolean;
  readonly title: string;
  readonly onClose: () => void;
  /** Panel de cristal: más bajo, para que el universo se siga viendo detrás. */
  readonly glass?: boolean;
  readonly children: ComponentChildren;
}

export function Sheet({ open, title, onClose, glass = false, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!open || dialog === null) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    pushOverlayStep();
    let closedByBack = false;
    const onPop = (): void => {
      closedByBack = true;
      onCloseRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      if (typeof dialog.close === 'function' && dialog.open) dialog.close();
      else dialog.removeAttribute('open');
      if (!closedByBack && isOverlayStep(window.history.state)) window.history.back();
      opener?.focus();
    };
  }, [open]);

  // Deslizar hacia abajo para cerrar (desde la parte de arriba de la hoja).
  const drag = useRef<{ startY: number; startAt: number; pointer: number } | null>(null);
  const onPointerDown = (event: PointerEvent): void => {
    // El botón «Cerrar» está dentro de la zona que se arrastra: su toque es suyo.
    if (event.button !== 0 || (event.target as Element).closest('button')) return;
    drag.current = { startY: event.clientY, startAt: event.timeStamp, pointer: event.pointerId };
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    panel.current?.classList.add('sheet--dragging');
  };
  const onPointerMove = (event: PointerEvent): void => {
    const state = drag.current;
    if (state?.pointer !== event.pointerId || panel.current === null) return;
    const distance = Math.max(0, event.clientY - state.startY);
    panel.current.style.transform = `translateY(${String(distance)}px)`;
  };
  const endDrag = (event: PointerEvent): void => {
    const state = drag.current;
    if (state?.pointer !== event.pointerId || panel.current === null) return;
    drag.current = null;
    panel.current.classList.remove('sheet--dragging');
    panel.current.style.transform = '';
    if (shouldCloseAfterSwipe(event.clientY - state.startY, event.timeStamp - state.startAt))
      onCloseRef.current();
  };

  if (!open) return null;
  return (
    // Tocar fuera cierra (comodidad con ratón o dedo); con teclado se cierra con Escape o con «Cerrar».
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      class={`sheet${glass ? ' sheet--glass' : ''}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div ref={panel} class="sheet-panel">
        <div
          class="sheet-head"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <span class="sheet-grip" aria-hidden="true" />
          <h2 id={titleId} class="sheet-title">
            {title}
          </h2>
          <button type="button" class="icon-btn" aria-label="Cerrar" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        <div class="sheet-body">{children}</div>
      </div>
    </dialog>
  );
}
