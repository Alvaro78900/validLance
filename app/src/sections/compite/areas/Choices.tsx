/** Opciones en forma de botones: se toca una para elegirla y otra vez para quitarla. */
export function Choices<T extends string>({
  legend,
  options,
  value,
  onPick,
}: {
  readonly legend: string;
  readonly options: readonly { readonly id: T; readonly label: string }[];
  readonly value: T | '';
  readonly onPick: (id: T | '') => void;
}) {
  return (
    <fieldset class="ex-set">
      <legend>{legend}</legend>
      <div class="ex-chips">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            class="ex-chip"
            aria-pressed={value === o.id}
            onClick={() => {
              onPick(value === o.id ? '' : o.id);
            }}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
