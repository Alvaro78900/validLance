/** Las herramientas de siempre dentro de un apartado (la grande se descarga al abrir la primera). */
import { useEffect, useState } from 'preact/hooks';
import type { PanelObject } from '../../../classic/panel';
import type { RanBrief } from '../../../domain/compite/brief';
import { reportError } from '../../../state/errors';
import { once } from '../../../ui/LazyView';
import { Skeleton } from '../../../ui/Skeleton';
import type { CardId } from '../detailState';
import type { SpaceTool as SpaceToolView } from '../space/SpaceTool';
import { Toolbox } from '../space/Toolbox';

const loadTool = once(() => import('../space/SpaceTool').then((m) => m.SpaceTool));

const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function ToolHost({
  title = 'Herramientas',
  ids,
  active,
  setActive,
  panel,
  ran,
  onOpen,
  onFix,
}: {
  readonly title?: string;
  readonly ids: readonly CardId[];
  readonly active: CardId | null;
  readonly setActive: (id: CardId | null) => void;
  readonly panel: PanelObject | null;
  readonly ran: RanBrief;
  readonly onOpen: (id: CardId) => void;
  readonly onFix: () => void;
}) {
  const [Tool, setView] = useState<typeof SpaceToolView | null>(null);

  // La herramienta elegida: se descarga, se abre y se lleva a la vista.
  useEffect(() => {
    if (!active) return;
    let alive = true;
    loadTool()
      .then((view) => {
        if (!alive) return;
        setView(() => view);
        requestAnimationFrame(() => {
          const card = document.getElementById(`cp-fc-${active}`);
          card?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
          card?.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
        });
      })
      .catch((error: unknown) => {
        reportError(error, 'cargar la herramienta de Compite');
      });
    return () => {
      alive = false;
    };
  }, [active]);

  return (
    <Toolbox
      title={title}
      ids={ids}
      active={active}
      onToggle={(id) => {
        setActive(active === id ? null : id);
      }}
    >
      {active &&
        (Tool ? (
          <Tool
            panel={panel}
            ran={ran}
            tool={active}
            onOpen={onOpen}
            onClose={() => {
              setActive(null);
            }}
            onFix={onFix}
          />
        ) : (
          <Skeleton lines={3} label="Cargando la herramienta…" />
        ))}
    </Toolbox>
  );
}
