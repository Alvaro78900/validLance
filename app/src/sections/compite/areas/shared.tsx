/** Piezas compartidas por los apartados: llevar a un campo, pedir el análisis y explicar un método. */
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { Step } from '../../../domain/compite/publico';
import { goTo } from './nav';

const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Lleva a un bloque de la misma pantalla y deja el foco en su primer control. */
export function reveal(elementId: string): void {
  const block = document.getElementById(elementId);
  if (!block) return;
  // Si está plegado (él o donde vive), se despliega antes.
  for (let el: Element | null = block; el; el = el.parentElement)
    if (el instanceof HTMLDetailsElement) el.open = true;
  block.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  const control = 'button, input, textarea, select, summary';
  const inside = [...block.querySelectorAll<HTMLElement>(control)];
  const first = block.matches(control) ? block : (inside.find((el) => el.tagName !== 'SUMMARY') ?? inside[0]);
  first?.focus({ preventScroll: true });
}

/**
 * La pestaña abierta de un apartado y «Qué hacer con esto»: lleva a otro apartado, o abre la pestaña y
 * deja el foco donde toca.
 */
export function useSteps<T extends string>(initial: T) {
  const [tab, setTab] = useState<T>(initial);
  const [focus, setFocus] = useState<string | null>(null);
  useEffect(() => {
    if (!focus) return;
    reveal(focus);
    setFocus(null);
  }, [focus]);
  const act = (step: Step<T>) => {
    if (step.go) {
      goTo(step.go);
      return;
    }
    if (step.tab) setTab(step.tab);
    if (step.focus) setFocus(step.focus);
  };
  return { tab, setTab, act };
}

/** Sin análisis todavía: lo que sale de él pide tocar la espiral primero. */
export function NeedsAnalysis() {
  return (
    <div class="note">
      Para esto, primero analiza tu idea: toca la espiral en Compite.{' '}
      <button
        type="button"
        class="btn btn--small"
        onClick={() => {
          goTo('compite');
        }}
      >
        Ir a la espiral
      </button>
    </div>
  );
}

/** «¿Qué es esto?» de un método, en dos frases: un «?» pequeño junto al título. */
export function MethodHelp({ children }: { readonly children: ComponentChildren }) {
  return (
    <details class="cs-what cs-help">
      <summary aria-label="¿Qué es esto?">?</summary>
      <p>{children}</p>
    </details>
  );
}
