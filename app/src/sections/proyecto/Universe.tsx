/**
 * El universo de Tu proyecto: el agujero negro y tus 4 zonas. En el ordenador, además, tus datos como puntos
 * unidos: al tocar una zona o un punto, la vista vuela hasta allí y se abre su panel. En el móvil el agujero negro
 * es un vídeo corto y tus datos se abren desde sus zonas. Todo está también en una lista normal («Buscar»).
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { afterOverlay } from '../../app/navigation';
import holeUrl from '../../assets/agujero-negro.webp';
import type { Area } from '../../engine/engine';
import { projectGraph, type GraphNode, type ProjectGraph } from '../../domain/project/graph';
import { nextStep, zones, type Zone, type ZoneId } from '../../domain/project/journey';
import { classic } from '../../state/classic';
import { tapFeedback } from '../../state/haptics';
import { liveStage, look, usesFilm, type Stage } from '../../state/visual';
import { Film } from '../../ui/Film';
import { GoLink } from '../../ui/GoLink';
import { Icon, type IconName } from '../../ui/Icon';
import { LazyView, once } from '../../ui/LazyView';
import { Sheet } from '../../ui/Sheet';
import { Sky } from '../../ui/Sky';
import { NodeSheet } from './NodeSheet';
import { SearchSheet } from './SearchSheet';
import { ZoneSheet } from './ZoneSheet';

const loadChat = once(() => import('../astro/Chat').then((m) => m.Chat));

function ZoneButton({ zone, onOpen }: { readonly zone: Zone; readonly onOpen: () => void }) {
  return (
    <button
      type="button"
      class={`zone zone--${zone.id} zone--${zone.side}${zone.pending ? ' is-pending' : ''}`}
      onClick={onOpen}
    >
      <span class="zone-name">{zone.name}</span>
      <span class="zone-line">{zone.line}</span>
    </button>
  );
}

function NextStep() {
  const { panel, agentIdeaText } = classic.value;
  const step = nextStep(panel, agentIdeaText);
  return (
    <section class="next" aria-labelledby="next-title">
      <div class="next-text">
        <h2 id="next-title" class="eyebrow">
          Tu siguiente paso
        </h2>
        <p class="next-what">{step.title}</p>
      </div>
      <GoLink class="btn btn--primary btn--wide" to={step.to}>
        {step.button}
      </GoLink>
    </section>
  );
}

function AskAstro() {
  const [text, setText] = useState('');
  const [asked, setAsked] = useState<string | null>(null);
  const close = () => {
    setAsked(null);
  };
  return (
    <>
      <form
        class="ask"
        onSubmit={(event) => {
          event.preventDefault();
          setAsked(text.trim());
          setText('');
        }}
      >
        <input
          class="ask-input"
          aria-label="Pregunta a Astro por tu proyecto"
          placeholder="Pregunta a Astro"
          autoComplete="off"
          maxLength={300}
          value={text}
          onInput={(event) => {
            setText(event.currentTarget.value);
          }}
        />
        <button type="submit" class="ask-send" aria-label={text.trim() ? 'Enviar' : 'Abrir la conversación'}>
          <Icon name={text.trim() ? 'send' : 'chat'} size={20} />
        </button>
      </form>
      <Sheet open={asked !== null} title="Astro" onClose={close}>
        <LazyView load={loadChat} label="Astro" props={{ first: asked ?? '', onGo: close }} />
      </Sheet>
    </>
  );
}

const GROUPS: readonly ZoneId[] = ['validacion', 'competencia', 'informacion', 'organizacion'];

type Open = { readonly zone: ZoneId } | { readonly node: string } | { readonly search: true } | null;

/** El motor, solo si es él quien dibuja esta pantalla. */
const projectStage = (): Stage | null => (usesFilm('proyecto') ? null : liveStage.value);

const areaOf = (el: Element): Area => {
  const { x, y, width, height } = el.getBoundingClientRect();
  return { x, y, width, height };
};

/** La parte de la pantalla que deja libre el panel: arriba en el móvil, a la izquierda en el ordenador. */
function freeArea(stage: Element): Area {
  const box = areaOf(stage);
  const panel = document.querySelector<HTMLElement>('dialog[open] .sheet-panel');
  if (window.innerWidth >= 1024)
    return { ...box, width: Math.max(300, window.innerWidth - (panel?.offsetWidth ?? 440) - 60 - box.x) };
  return {
    ...box,
    height: Math.max(120, window.innerHeight - (panel?.offsetHeight ?? window.innerHeight * 0.58) - box.y),
  };
}

/** Nombres junto a los puntos que estás mirando. Son un adorno: el panel los tiene todos en texto normal. */
function Names({
  nodes,
  stageBox,
}: {
  readonly nodes: readonly GraphNode[];
  readonly stageBox: { readonly current: HTMLDivElement | null };
}) {
  const box = useRef<HTMLDivElement>(null);
  const stage = projectStage();
  useEffect(() => {
    const universe = stageBox.current;
    if (!stage || !universe || nodes.length === 0) return;
    const { engine } = stage;
    const room = freeArea(universe);
    engine.onFrame = () => {
      const used: { x: number; y: number; w: number }[] = [];
      for (const el of Array.from(box.current?.children ?? []) as HTMLElement[]) {
        const at = engine.whereIs(el.dataset['id'] ?? '');
        const w = el.offsetWidth;
        const right = room.x + room.width;
        // Cerca del borde, el nombre se aparta para caber. Si dos nombres se pisan, se queda el primero.
        const x = Math.min(right - 6 - w / 2, Math.max(room.x + 6 + w / 2, at?.x ?? 0));
        const y = (at?.y ?? 0) + 24;
        const free =
          at !== null &&
          at.x > room.x &&
          at.x < right &&
          at.y > room.y &&
          y + 16 < room.y + room.height &&
          !used.some((u) => Math.abs(u.x - x) < (u.w + w) / 2 + 6 && Math.abs(u.y - y) < 26);
        el.style.opacity = free ? '1' : '0';
        if (!free) continue;
        used.push({ x, y, w });
        el.style.transform = `translate(${String(x - w / 2)}px, ${String(y - 12)}px)`;
      }
    };
    return () => {
      engine.onFrame = null;
    };
  }, [stage, nodes, stageBox]);
  return (
    <div ref={box} class="names" aria-hidden="true">
      {nodes.map((n) => (
        <span key={n.id} data-id={n.id}>
          {n.label}
        </span>
      ))}
    </div>
  );
}

/** Envía tus datos y el sitio de la pantalla al motor, y avisa cuando tocas un punto. */
function useUniverse(graph: ProjectGraph, open: Open, onPick: (id: string) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const stage = projectStage();
  const [moved, setMoved] = useState(false);
  const pick = useRef(onPick);
  pick.current = onPick;

  useEffect(() => {
    stage?.engine.setGraph({
      nodes: graph.nodes.map((n) => ({
        id: n.id,
        group: GROUPS.indexOf(n.zone),
        lit: n.lit,
        next: n.next === true,
      })),
      links: graph.links,
    });
  }, [stage, graph]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !stage) return;
    const { engine } = stage;
    const measure = (): void => {
      if (el.offsetWidth) engine.setArea(areaOf(el));
    };
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(el);
    const pane = el.closest('.pane');
    const abort = new AbortController();
    const options = { signal: abort.signal, passive: true };
    pane?.addEventListener('scroll', measure, options);

    // Un dedo gira (lo hace el fondo); dos dedos acercan; un toque sin mover elige el punto.
    const fingers = new Map<number, { x: number; y: number }>();
    let start: { x: number; y: number } | null = null;
    let apart = 0;
    const gap = (): number => {
      const [a, b] = [...fingers.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    el.addEventListener(
      'pointerdown',
      (event) => {
        fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        start = fingers.size === 1 ? { x: event.clientX, y: event.clientY } : null;
        apart = gap();
      },
      options,
    );
    window.addEventListener(
      'pointermove',
      (event) => {
        if (!fingers.has(event.pointerId)) return;
        fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        // Si el dedo se ha movido, ya no es un toque, aunque vuelva al punto de partida.
        if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 8) start = null;
        const now = gap();
        if (now && apart) engine.zoomBy(now / apart);
        apart = now;
      },
      options,
    );
    for (const type of ['pointerup', 'pointercancel'] as const) {
      window.addEventListener(
        type,
        (event) => {
          if (!fingers.delete(event.pointerId)) return;
          setMoved(engine.moved);
          apart = gap();
          const still = start !== null;
          start = null;
          if (type !== 'pointerup' || !still || (event.target as Element).closest('button')) return;
          const id = engine.pick(event.clientX, event.clientY);
          if (id) pick.current(id);
        },
        options,
      );
    }
    return () => {
      watcher.disconnect();
      abort.abort();
    };
  }, [stage]);

  const zone = open && 'zone' in open ? open.zone : null;
  const node = open && 'node' in open ? open.node : null;
  useEffect(() => {
    const el = ref.current;
    if (!stage || !el) return;
    if (zone) stage.engine.focus({ kind: 'grupo', group: GROUPS.indexOf(zone) }, freeArea(el));
    else if (node) stage.engine.focus({ kind: 'punto', id: node }, freeArea(el));
    else stage.engine.focus({ kind: 'todo' });
  }, [stage, zone, node]);

  return {
    ref,
    moved,
    zoom: (factor: number) => {
      stage?.engine.zoomBy(factor);
      setMoved(stage?.engine.moved === true);
    },
    recenter: () => {
      stage?.engine.recenter();
      setMoved(false);
    },
  };
}

/** Los nombres que se enseñan: los del grupo abierto, o el punto elegido y sus vecinos. */
function namesFor(graph: ProjectGraph, open: Open): readonly GraphNode[] {
  if (!open || 'search' in open) return [];
  if ('zone' in open)
    return graph.nodes
      .filter((n) => n.zone === open.zone)
      .sort((a, b) => Number(b.lit) - Number(a.lit))
      .slice(0, 12);
  const near = new Set(graph.links.flatMap(([a, b]) => (a === open.node ? [b] : b === open.node ? [a] : [])));
  return graph.nodes
    .filter((n) => n.id === open.node || near.has(n.id))
    .sort((a, b) => Number(b.id === open.node) - Number(a.id === open.node))
    .slice(0, 12);
}

function Tool({
  label,
  icon,
  onClick,
  ...rest
}: {
  readonly class: string;
  readonly label: string;
  readonly icon: IconName;
  readonly onClick: () => void;
}) {
  return (
    <button type="button" {...rest} aria-label={label} onClick={onClick}>
      <Icon name={icon} size={20} />
    </button>
  );
}

export function Universe() {
  const [open, setOpen] = useState<Open>(null);
  const { panel, agentIdea, agentIdeaText } = classic.value;
  const list = zones(panel, agentIdea);
  const graph = useMemo(() => projectGraph(panel, agentIdeaText), [panel, agentIdeaText]);
  const { ref, moved, zoom, recenter } = useUniverse(graph, open, (id) => {
    tapFeedback();
    setOpen({ node: id });
  });
  const names = useMemo(() => namesFor(graph, open), [graph, open]);
  const film = usesFilm('proyecto');
  const live = !film && look.value === 'vivo';
  const close = () => {
    setOpen(null);
  };
  const side = (which: Zone['side']) => (
    <div class={`zones zones--${which}`}>
      {list
        .filter((z) => z.side === which)
        .map((z) => (
          <ZoneButton
            key={z.id}
            zone={z}
            onOpen={() => {
              setOpen({ zone: z.id });
            }}
          />
        ))}
    </div>
  );
  return (
    <div
      class={`universe${live ? ' is-live' : ''}${film ? ' is-film' : ''}${open ? ' is-visiting' : ''}`}
      data-zone={open && 'zone' in open ? open.zone : undefined}
    >
      <div class="universe-stage" ref={ref}>
        {film ? (
          <>
            <Sky between />
            <Film name="agujero" />
          </>
        ) : (
          <img class="universe-hole" src={holeUrl} width="1000" height="640" alt="" decoding="async" />
        )}
        {side('left')}
        {side('right')}
        <div class="universe-tools">
          {live && (
            <Tool
              class="tool tool--zoom"
              label="Alejar"
              icon="minus"
              onClick={() => {
                zoom(1 / 1.3);
              }}
            />
          )}
          <Tool
            class="tool"
            label="Buscar en tu proyecto"
            icon="search"
            onClick={() => {
              setOpen({ search: true });
            }}
          />
          {live && (
            <Tool
              class="tool tool--zoom"
              label="Acercar"
              icon="plus"
              onClick={() => {
                zoom(1.3);
              }}
            />
          )}
          {live && moved && (
            <Tool class="tool" label="Volver a la vista de siempre" icon="refresh" onClick={recenter} />
          )}
        </div>
      </div>
      <div class="universe-foot">
        <NextStep />
        <AskAstro />
      </div>
      {live && <Names nodes={names} stageBox={ref} />}
      <ZoneSheet id={open && 'zone' in open ? open.zone : null} onClose={close} />
      <NodeSheet
        graph={graph}
        id={open && 'node' in open ? open.node : null}
        onPick={(id) => {
          setOpen({ node: id });
        }}
        onClose={close}
      />
      <SearchSheet
        graph={graph}
        open={open !== null && 'search' in open}
        onPick={(id) => {
          // Primero se cierra la lista y después se vuela hasta el punto.
          afterOverlay(() => {
            setOpen({ node: id });
          });
          close();
        }}
        onClose={close}
      />
    </div>
  );
}
