/**
 * Marco de la app: cabecera, contenido y barra fija.
 * Las pestañas ya abiertas se quedan montadas (ocultas): volver a ellas es instantáneo y conserva el scroll.
 */
import type { ComponentChildren, ComponentType } from 'preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { AjustesScreen } from '../sections/AjustesScreen';
import { ComunidadSection } from '../sections/ComunidadSection';
import { InicioScreen } from '../sections/InicioScreen';
import { ProyectoSection, showsUniverse } from '../sections/ProyectoSection';
import { RutaSection } from '../sections/RutaSection';
import { TuSection } from '../sections/TuSection';
import { Backdrop } from '../ui/Backdrop';
import { BottomBar, tabLabel } from '../ui/BottomBar';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { Header } from '../ui/Header';
import { LazyView, once } from '../ui/LazyView';
import { OfflineBanner } from '../ui/OfflineBanner';
import { Toasts } from '../ui/Toasts';
import { placeOf, route, visitedTabs } from './navigation';
import { hrefFor, TABS, type TabId } from './router';

/** Agentes (con Astro y Orión dentro) se descarga aparte. */
export const loadAgents = once(() =>
  import('../sections/agentes/AgentesSection').then((m) => m.AgentesSection),
);
const LazyAgents = () => <LazyView load={loadAgents} label="Agentes" />;

const SECTIONS: Readonly<Record<TabId, ComponentType>> = {
  ruta: RutaSection,
  proyecto: ProyectoSection,
  agentes: LazyAgents,
  comunidad: ComunidadSection,
  tu: TuSection,
};

/** Panel con su propio scroll. Guarda por dónde ibas en cada pantalla para devolverlo al volver. */
function Pane({
  id,
  place,
  label,
  active,
  children,
}: {
  id: string;
  place: string;
  label: string;
  active: boolean;
  children: ComponentChildren;
}) {
  const ref = useRef<HTMLElement>(null);
  const saved = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    if (active && ref.current) ref.current.scrollTop = saved.current.get(place) ?? 0;
  }, [active, place]);
  return (
    <section
      ref={ref}
      id={id}
      class="pane"
      aria-label={label}
      hidden={!active}
      onScroll={(event) => {
        if (active) saved.current.set(place, event.currentTarget.scrollTop);
      }}
    >
      {children}
    </section>
  );
}

/** En móvil, al tocar un campo, lo centra para que el teclado no lo tape. */
function useKeepFieldsVisible(): void {
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    const onFocus = (event: FocusEvent): void => {
      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        setTimeout(() => {
          target.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }, 300);
      }
    };
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('focusin', onFocus);
    };
  }, []);
}

/** Cuando el móvil está libre, descarga Agentes por adelantado para que abrirlo sea instantáneo. */
function usePrefetchAgents(): void {
  useEffect(() => {
    const run = (): void => {
      void loadAgents().catch(() => undefined);
    };
    if ('requestIdleCallback' in window) {
      const handle = window.requestIdleCallback(run, { timeout: 4000 });
      return () => {
        window.cancelIdleCallback(handle);
      };
    }
    const timer = setTimeout(run, 2500);
    return () => {
      clearTimeout(timer);
    };
  }, []);
}

export function App() {
  const current = route.value;
  const visited = visitedTabs.value;
  useKeepFieldsVisible();
  usePrefetchAgents();

  const title =
    current.kind === 'tab' ? tabLabel(current.tab) : current.kind === 'ajustes' ? 'Ajustes' : 'Inicio';
  useEffect(() => {
    document.title = `${title} · ValidLance`;
  }, [title]);

  // El lienzo del motor es siempre el mismo: no se reinicia al cambiar de pantalla.
  if (current.kind === 'inicio') {
    return (
      <>
        <Backdrop key="fondo" scene="inicio" />
        <div key="inicio" class="shell shell--inicio">
          <OfflineBanner />
          <ErrorBoundary where="inicio">
            <InicioScreen />
          </ErrorBoundary>
          <Toasts />
        </div>
      </>
    );
  }

  const universe = current.kind === 'tab' && current.tab === 'proyecto' && showsUniverse();
  return (
    <>
      <Backdrop key="fondo" scene={universe ? 'proyecto' : null} />
      <div key="app" class={`shell${universe ? ' shell--universe' : ''}`}>
        <Header />
        <OfflineBanner />
        <main class="stage">
          {TABS.filter((tab) => visited.has(tab)).map((tab) => {
            const Section = SECTIONS[tab];
            return (
              <Pane
                key={tab}
                id={`sec-${tab}`}
                place={hrefFor(placeOf(tab))}
                label={tabLabel(tab)}
                active={current.kind === 'tab' && current.tab === tab}
              >
                <ErrorBoundary where={`pestaña ${tab}`}>
                  <Section />
                </ErrorBoundary>
              </Pane>
            );
          })}
          {current.kind === 'ajustes' && (
            <Pane id="sec-ajustes" place="ajustes" label="Ajustes" active>
              <ErrorBoundary where="ajustes">
                <AjustesScreen />
              </ErrorBoundary>
            </Pane>
          )}
        </main>
        <BottomBar />
        <Toasts />
      </div>
    </>
  );
}
