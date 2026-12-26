/** Pestañas de un apartado: una cosa por pantalla. Se cambian tocando o con las flechas del teclado. */
import type { ComponentChildren } from 'preact';

export function Tabs<T extends string>({
  name,
  label,
  tabs,
  value,
  onChange,
  children,
}: {
  /** Para los identificadores (`name-tab-…`, `name-panel`). */
  readonly name: string;
  readonly label: string;
  readonly tabs: readonly { readonly id: T; readonly label: string }[];
  readonly value: T;
  readonly onChange: (id: T) => void;
  readonly children: ComponentChildren;
}) {
  const move = (index: number) => {
    const next = tabs[(index + tabs.length) % tabs.length];
    if (!next) return;
    onChange(next.id);
    document.getElementById(`${name}-tab-${next.id}`)?.focus();
  };
  const keys: Readonly<Record<string, (i: number) => void>> = {
    ArrowRight: (i) => {
      move(i + 1);
    },
    ArrowLeft: (i) => {
      move(i - 1);
    },
    Home: () => {
      move(0);
    },
    End: () => {
      move(tabs.length - 1);
    },
  };
  return (
    <div class="cs-tabs-wrap">
      <div class="cs-tabs" role="tablist" aria-label={label}>
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            id={`${name}-tab-${tab.id}`}
            type="button"
            role="tab"
            class="cs-tab"
            aria-selected={tab.id === value}
            aria-controls={tab.id === value ? `${name}-panel` : undefined}
            tabIndex={tab.id === value ? 0 : -1}
            onClick={() => {
              onChange(tab.id);
            }}
            onKeyDown={(e) => {
              const go = keys[e.key];
              if (!go) return;
              e.preventDefault();
              go(i);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div class="cs-tabpanel" id={`${name}-panel`} role="tabpanel" aria-labelledby={`${name}-tab-${value}`}>
        {children}
      </div>
    </div>
  );
}
