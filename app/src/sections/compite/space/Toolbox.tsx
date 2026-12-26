/**
 * Las herramientas de siempre de un apartado, como pequeños planetas. La que tocas se abre justo
 * debajo, sin salir del apartado.
 */
import type { ComponentChildren } from 'preact';
import { Icon } from '../../../ui/Icon';
import type { CardId } from '../detailState';
import { TOOLS } from '../tools';

export function Toolbox({
  title,
  ids,
  active,
  onToggle,
  children,
}: {
  readonly title: string;
  readonly ids: readonly CardId[];
  readonly active: CardId | null;
  readonly onToggle: (id: CardId) => void;
  /** La herramienta abierta. */
  readonly children: ComponentChildren;
}) {
  return (
    <section class="sp-block" aria-labelledby="sp-tools-t">
      <h3 id="sp-tools-t">{title}</h3>
      <div class="sp-planets">
        {ids.map((id) => {
          const tool = TOOLS.find((t) => t.id === id);
          if (!tool) return null;
          return (
            <button
              key={id}
              type="button"
              class="sp-planet"
              aria-pressed={active === id}
              onClick={() => {
                onToggle(id);
              }}
            >
              <span class="sp-planet-o" aria-hidden="true">
                <Icon name={tool.icon} size={22} />
              </span>{' '}
              <span>{tool.label}</span>
            </button>
          );
        })}
      </div>
      {active !== null && children}
    </section>
  );
}
