/**
 * Marco de la app: cabecera, contenido y barra fija.
 * Las pestañas ya abiertas se quedan montadas (ocultas): volver a ellas es instantáneo y conserva el scroll.
 */
import type { ComponentChildren, ComponentType } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { AjustesScreen } from '../sections/AjustesScreen';
import { ComunidadSection } from '../sections/ComunidadSection';
import { LanzaSection } from '../sections/LanzaSection';
import { ProyectoSection } from '../sections/ProyectoSection';
import { ValidaSection } from '../sections/ValidaSection';
import { reportError } from '../state/errors';
import { BottomBar, tabLabel } from '../ui/BottomBar';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { Header } from '../ui/Header';
import { OfflineBanner } from '../ui/OfflineBanner';
import { Skeleton } from '../ui/Skeleton';
import { Toasts } from '../ui/Toasts';
import { route, visitedTabs } from './navigation';
import { TABS, type TabId } from './router';

/** Agentes se descarga aparte. La promesa se guarda para no pedirlo dos veces. */
let agentesModule: Promise<ComponentType> | null = null;
export function loadAgentes(): Promise<ComponentType> {
  agentesModule ??= import('../sections/agentes/AgentesSection').then((m) => m.AgentesSection);
  agentesModule.catch(() => {
    agentesModule = null;
  });
  return agentesModule;
}

function LazyAgentes() {
  const [Section, setSection] = useState<ComponentType | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    loadAgentes()
      .then((loaded) => {
        if (alive) setSection(() => loaded);
      })
      .catch((error: unknown) => {
        reportError(error, 'cargar Agentes', { notify: false });
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [attempt]);
  if (Section) return <Section />;
  if (failed) {
    return (
      <div class="section-inner">
        <p class="note">No he podido cargar esta sección. ¿Tienes conexión?</p>
        <button
          type="button"
          class="btn"
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          Reintentar
        </button>
      </div>
    );
  }
  return (
    <div class="section-inner">
      <Skeleton lines={5} label="Cargando agentes…" />
    </div>
  );
}

const SECTIONS: Readonly<Record<TabId, ComponentType>> = {
  proyecto: ProyectoSection,
  valida: ValidaSection,
  agentes: LazyAgentes,
  lanza: LanzaSection,
  comunidad: ComunidadSection,
};

/** Panel con su propio scroll. Guarda la posición para devolverla al volver. */
function Pane({
  id,
  label,
  active,
  children,
}: {
  id: string;
  label: string;
  active: boolean;
  children: ComponentChildren;
}) {
  const ref = useRef<HTMLElement>(null);
  const saved = useRef(0);
  useLayoutEffect(() => {
    if (active && ref.current) ref.current.scrollTop = saved.current;
  }, [active]);
  return (
    <section
      ref={ref}
      id={id}
      class="pane"
      aria-label={label}
      hidden={!active}
      onScroll={(event) => {
        if (active) saved.current = event.currentTarget.scrollTop;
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

/** Cuando el móvil está libre, descarga Agentes por adelantado para que abrirla sea instantáneo. */
function usePrefetchAgentes(): void {
  useEffect(() => {
    const run = (): void => {
      void loadAgentes().catch(() => undefined);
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
  usePrefetchAgentes();

  const title = current.kind === 'ajustes' ? 'Ajustes' : tabLabel(current.tab);
  useEffect(() => {
    document.title = `${title} · ValidLance`;
  }, [title]);

  return (
    <div class="shell">
      <Header />
      <OfflineBanner />
      <main class="stage">
        {TABS.filter((tab) => visited.has(tab)).map((tab) => {
          const Section = SECTIONS[tab];
          return (
            <Pane
              key={tab}
              id={`sec-${tab}`}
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
          <Pane id="sec-ajustes" label="Ajustes" active>
            <ErrorBoundary where="ajustes">
              <AjustesScreen />
            </ErrorBoundary>
          </Pane>
        )}
      </main>
      <BottomBar />
      <Toasts />
    </div>
  );
}
