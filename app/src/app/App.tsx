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
import type { SceneName } from '../engine/engine';
import { Backdrop } from '../ui/Backdrop';
import { BottomBar, tabLabel } from '../ui/BottomBar';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { Header } from '../ui/Header';
import { LazyView, once } from '../ui/LazyView';
import { startKeyboard } from '../state/keyboard';
import { presenting } from '../state/presentacion';
import { liveScene, look, rich, routeScene } from '../state/visual';
import { OfflineBanner } from '../ui/OfflineBanner';
import { Toasts } from '../ui/Toasts';
import { placeOf, route, visitedTabs } from './navigation';
import { hrefFor, TABS, type Route, type TabId } from './router';

/** Agentes (con Astro y Orión dentro) se descarga aparte. */
export const loadAgents = once(() =>
  import('../sections/agentes/AgentesSection').then((m) => m.AgentesSection),
);
/** La primera vez se descarga aparte (mientras lees Inicio): solo se usa una vez. */
export const loadPerfil = once(() => import('../sections/perfil/PerfilScreen').then((m) => m.PerfilScreen));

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

/** Qué se dibuja detrás de cada pantalla. En el móvil, casi todas llevan una imagen suya o nada (ver `liveScene`). */
function sceneFor(current: Route): SceneName {
  if (current.kind !== 'tab') return 'cielo';
  const { tab, sub } = current;
  if (tab === 'proyecto') return showsUniverse() ? 'proyecto' : 'cielo';
  if (tab === 'ruta') return routeScene.value ?? (sub ? 'cielo' : 'ruta');
  if (tab === 'agentes') return sub === 'astro' ? 'galaxia' : sub === 'orion' ? 'orion' : 'agentes';
  if (tab === 'tu') return sub ? 'cielo' : 'tu';
  return tab;
}

const loadShow = once(() => import('../presentacion/Pantalla').then((m) => m.default));

/** La app y, encima cuando se pide, la presentación. Debajo de ella no se puede tocar nada. */
export function App() {
  const format = presenting.value;
  return (
    <>
      <div class="app" inert={format !== null}>
        <Screens />
      </div>
      {format && <LazyView load={loadShow} label="Presentación" props={{ format }} />}
    </>
  );
}

function Screens() {
  const current = route.value;
  const visited = visitedTabs.value;
  useKeepFieldsVisible();
  usePrefetchAgents();
  useEffect(startKeyboard, []);
  useEffect(() => {
    if (current.kind === 'inicio') void loadPerfil().catch(() => undefined);
  }, [current.kind]);

  const title =
    current.kind === 'tab'
      ? tabLabel(current.tab)
      : { ajustes: 'Ajustes', inicio: 'Inicio', perfil: 'Tu perfil' }[current.kind];
  useEffect(() => {
    document.title = `${title} · ValidLance`;
  }, [title]);

  // El lienzo del motor es siempre el mismo: no se reinicia al cambiar de pantalla.
  if (current.kind === 'inicio' || current.kind === 'perfil') {
    const scene = current.kind === 'inicio' ? 'inicio' : current.step === 'listo' ? 'astro' : 'perfil';
    return (
      <>
        <Backdrop key="fondo" scene={scene} />
        <div key="inicio" class="shell shell--inicio">
          <OfflineBanner />
          <ErrorBoundary where={current.kind}>
            {current.kind === 'inicio' ? (
              <InicioScreen />
            ) : (
              <LazyView load={loadPerfil} label="Tu perfil" props={{ step: current.step }} />
            )}
          </ErrorBoundary>
          <Toasts />
        </div>
      </>
    );
  }

  const scene = sceneFor(current);
  // Tu proyecto y Compite llevan su fondo también en el móvil; las demás, solo si se dibujan en directo.
  const behind = liveScene(scene) !== null || scene === 'proyecto' || routeScene.value !== null;
  const live = liveScene(scene) !== null && look.value === 'vivo';
  return (
    <>
      <Backdrop key="fondo" scene={scene} />
      <div
        key="app"
        class={`shell${behind ? ' shell--universe' : ''}${live ? ' shell--live' : ''}${live && rich.value ? ' shell--rich' : ''}`}
      >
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
