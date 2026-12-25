/**
 * Las herramientas, agrupadas en tres apartados, como pequeños planetas. La que tocas se abre justo
 * debajo de su apartado, sin salir del espacio.
 */
import type { ComponentChildren } from 'preact';
import { Icon } from '../../../ui/Icon';
import type { CardId } from '../detailState';
import { TOOLS } from '../tools';

const GROUPS: readonly { readonly title: string; readonly ids: readonly CardId[] }[] = [
  { title: 'Conoce a tu competencia', ids: ['mine', 'real', 'alt', 'eco', 'comp'] },
  { title: 'Ajusta tu oferta', ids: ['est', 'aud', 'dif'] },
  { title: 'Entra en el mercado', ids: ['mkt', 'chain', 'plan', 'viab', 'src'] },
];

export function Toolbox({
  active,
  onToggle,
  children,
}: {
  readonly active: CardId | null;
  readonly onToggle: (id: CardId) => void;
  /** La herramienta abierta (se coloca bajo su apartado). */
  readonly children: ComponentChildren;
}) {
  return (
    <>
      {GROUPS.map((group, i) => (
        <section key={group.title} class="sp-block" aria-labelledby={`sp-g-${String(i)}`}>
          <h3 id={`sp-g-${String(i)}`}>{group.title}</h3>
          <div class="sp-planets">
            {group.ids.map((id) => {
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
          {active !== null && group.ids.includes(active) && children}
        </section>
      ))}
    </>
  );
}
