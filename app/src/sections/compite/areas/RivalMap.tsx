/**
 * Tus competidores como grupos de puntos: tú en el centro y cada uno a tu alrededor. Al tocar uno, la vista vuela
 * hasta él y salen los datos que has apuntado. Debajo está la misma información en una lista normal.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { afterOverlay } from '../../../app/navigation';
import type { PanelObject } from '../../../classic/panel';
import { ME_NODE, rivalData, rivalGroups, type RivalGroup } from '../../../domain/compite/rivalMap';
import { CLUSTER_FIT, clusterSpots } from '../../../engine/clusters';
import type { Area } from '../../../engine/engine';
import { tapFeedback } from '../../../state/haptics';
import { liveStage, look, routeScene } from '../../../state/visual';
import { Sheet } from '../../../ui/Sheet';
import { openRival } from './nav';

const areaOf = (el: Element): Area => {
  const { x, y, width, height } = el.getBoundingClientRect();
  return { x, y, width, height };
};

/** La parte que deja libre el panel: arriba en el móvil, a la izquierda en el ordenador. */
function freeArea(stage: Element): Area {
  const box = areaOf(stage);
  const panel = document.querySelector<HTMLElement>('dialog[open] .sheet-panel');
  if (window.innerWidth >= 1024) return box;
  const left = window.innerHeight - (panel?.offsetHeight ?? window.innerHeight * 0.58) - box.y;
  // Sin salirse del mapa: lo que cae fuera no se ve.
  return { ...box, height: Math.min(box.height, Math.max(150, left)) };
}

/** Coloca los nombres encima de sus puntos en cada fotograma. */
function follow(stageBox: HTMLElement, open: boolean): void {
  const stage = liveStage.value;
  if (!stage) return;
  const box = stageBox.getBoundingClientRect();
  for (const el of Array.from(stageBox.querySelectorAll<HTMLElement>('[data-node]'))) {
    const at = stage.engine.whereIs(el.dataset['node'] ?? '');
    if (!at) continue;
    const half = el.offsetWidth / 2;
    // Con un grupo abierto los datos pueden salirse del hueco: se apartan para que se lean enteros.
    const x = open ? Math.min(box.width - half - 4, Math.max(half + 4, at.x - box.x)) : at.x - box.x;
    el.style.left = `${String(x)}px`;
    el.style.top = `${String(at.y - box.y)}px`;
  }
}

function RivalSheet({ rival, onClose }: { readonly rival: RivalGroup | null; readonly onClose: () => void }) {
  return (
    <Sheet open={rival !== null} title={rival?.name ?? ''} onClose={onClose} glass>
      {rival && (
        <>
          {rival.facts.length ? (
            <dl class="rivals-facts">
              {rival.facts.map((f) => (
                <div key={f.id}>
                  <dt>{f.name}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p class="muted">Todavía no has apuntado nada de este competidor.</p>
          )}
          <button
            type="button"
            class="btn btn--primary btn--wide"
            onClick={() => {
              // Primero se cierra el panel y después se cambia de pantalla.
              afterOverlay(() => {
                openRival(rival.id);
              });
              onClose();
            }}
          >
            Abrir su ficha
          </button>
        </>
      )}
    </Sheet>
  );
}

/** Los datos apuntados de un competidor, repartidos en círculo a su alrededor. */
const ORBIT = 21;
const orbitOf = (i: number, count: number): readonly [number, number] => {
  const a = (i / Math.max(count, 1)) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(a) * ORBIT, Math.sin(a) * ORBIT];
};

/** El mapa ya dibujado: cada competidor es un punto y cada dato que has apuntado, un satélite suyo. */
function Still({
  groups,
  openId,
}: {
  readonly groups: readonly RivalGroup[];
  readonly openId: string | null;
}) {
  const spots = clusterSpots(groups.length);
  return (
    <>
      <svg class="rivals-still" viewBox="-100 -100 200 200" preserveAspectRatio="none" aria-hidden="true">
        {spots.map(([x, y], i) => (
          <line
            key={groups[i]?.id}
            class={groups[i]?.id === openId ? 'is-open' : undefined}
            x1="0"
            y1={-CLUSTER_FIT.up * 100}
            x2={x * CLUSTER_FIT.x * 100}
            y2={-(y * CLUSTER_FIT.y + CLUSTER_FIT.up) * 100}
          />
        ))}
      </svg>
      {spots.map((spot, i) => {
        const group = groups[i];
        if (!group) return null;
        return (
          <svg
            key={group.id}
            class={`rivals-body${group.id === openId ? ' is-open' : ''}`}
            viewBox="-28 -28 56 56"
            style={placeOf(spot)}
            aria-hidden="true"
          >
            <circle class="rivals-halo" r="27" />
            <circle class="rivals-orbit" r={ORBIT} />
            {group.facts.map((f, k) => {
              const [cx, cy] = orbitOf(k, group.facts.length);
              return <circle key={f.id} class="rivals-moon" cx={cx} cy={cy} r="2.1" />;
            })}
            <circle class="rivals-sun" r="8" />
          </svg>
        );
      })}
      <svg
        class="rivals-body rivals-body--me"
        viewBox="-28 -28 56 56"
        style={placeOf([0, 0])}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="rival-halo">
            <stop offset="0" stop-color="#c41e3a" stop-opacity="0.6" />
            <stop offset="1" stop-color="#c41e3a" stop-opacity="0" />
          </radialGradient>
          <radialGradient id="rival-sun" cx="0.36" cy="0.3" r="0.8">
            <stop offset="0" stop-color="#ff9aa9" />
            <stop offset="0.45" stop-color="#c41e3a" />
            <stop offset="1" stop-color="#4a0d18" />
          </radialGradient>
        </defs>
        <circle class="rivals-halo" r="20" />
        <circle class="rivals-you" r="6" />
      </svg>
    </>
  );
}

const placeOf = ([x, y]: readonly [number, number]) => ({
  left: `${String(50 + x * CLUSTER_FIT.x * 50)}%`,
  top: `${String(50 - (y * CLUSTER_FIT.y + CLUSTER_FIT.up) * 50)}%`,
});

export function RivalMap({ panel }: { readonly panel: PanelObject | null }) {
  const groups = useMemo(() => rivalGroups(panel), [panel]);
  const [openId, setOpen] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const stage = liveStage.value;
  const live = look.value === 'vivo';
  const index = groups.findIndex((g) => g.id === openId);
  const rival = groups[index] ?? null;

  useLayoutEffect(() => {
    routeScene.value = 'rivales';
    return () => {
      routeScene.value = null;
    };
  }, []);

  useLayoutEffect(() => {
    const el = box.current;
    if (!stage || !el) return;
    const { engine } = stage;
    const measure = (): void => {
      if (el.offsetWidth) engine.setArea(areaOf(el));
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    const seen = new IntersectionObserver(([entry]) => {
      engine.setAwake(entry?.isIntersecting ?? true);
    });
    seen.observe(el);
    const pane = el.closest('.pane');
    pane?.addEventListener('scroll', measure, { passive: true });
    return () => {
      resize.disconnect();
      seen.disconnect();
      engine.setAwake(true);
      pane?.removeEventListener('scroll', measure);
    };
  }, [stage]);

  useEffect(() => {
    stage?.engine.setRivals(rivalData(groups));
  }, [stage, groups]);

  useEffect(() => {
    const el = box.current;
    if (!stage || !el) return;
    const { engine } = stage;
    engine.onFrame = () => {
      follow(el, index >= 0);
    };
    if (index >= 0) {
      // Arriba del todo, para que el panel no tape el grupo.
      el.scrollIntoView({ block: 'start' });
      engine.setArea(areaOf(el));
      engine.focus({ kind: 'grupo', group: index + 1 }, freeArea(el));
    } else engine.focus({ kind: 'todo' });
    return () => {
      engine.onFrame = null;
    };
  }, [stage, index]);

  const spots = clusterSpots(groups.length);
  return (
    <>
      <div
        ref={box}
        role="group"
        aria-label="Mapa de tus competidores"
        class={`rivals-stage${live ? ' is-live' : ''}${live && rival ? ' is-visiting' : ''}${groups.length > 6 ? ' is-full' : ''}`}
      >
        {!live && <Still groups={groups} openId={openId} />}
        <span class="rivals-me" data-node={ME_NODE} style={placeOf([0, 0])}>
          Tú
        </span>
        {groups.map((g, i) => (
          <button
            key={g.id}
            type="button"
            class="rivals-name"
            data-node={g.id}
            style={placeOf(spots[i] ?? [0, 0])}
            onClick={() => {
              tapFeedback();
              setOpen(g.id);
            }}
          >
            <span>{g.name}</span>
          </button>
        ))}
        {live &&
          rival?.facts.slice(0, 6).map((f) => (
            <span key={f.id} class="rivals-fact" data-node={f.id} aria-hidden="true">
              {f.value}
            </span>
          ))}
      </div>
      <RivalSheet
        rival={rival}
        onClose={() => {
          setOpen(null);
        }}
      />
    </>
  );
}
