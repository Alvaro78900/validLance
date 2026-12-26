import { useEffect, useRef, useState } from 'preact/hooks';

const SAVE_DELAY_MS = 500;

/** Una casilla que se guarda sola un momento después de escribir (y al salir). */
export function Field({
  label,
  value,
  onSave,
  multiline = false,
  decimal = false,
  placeholder,
}: {
  readonly label: string;
  readonly value: string;
  readonly onSave: (value: string) => void;
  readonly multiline?: boolean;
  readonly decimal?: boolean;
  readonly placeholder?: string;
}) {
  const [draft, setDraft] = useState(value);
  const timer = useRef(0);
  const pending = useRef<string | null>(null);
  const saved = useRef(value);
  const save = useRef(onSave);
  save.current = onSave;
  // Mientras escribes no te cambia lo escrito (al guardar «4,» no desaparece la coma).
  const typing = useRef(false);
  useEffect(() => {
    if (value !== saved.current) {
      saved.current = value;
      if (!typing.current) setDraft(value);
    }
  }, [value]);
  const flush = () => {
    window.clearTimeout(timer.current);
    if (pending.current === null) return;
    saved.current = pending.current;
    save.current(pending.current);
    pending.current = null;
  };
  useEffect(() => flush, []);
  const blur = () => {
    typing.current = false;
    const unsaved = pending.current !== null;
    flush();
    // Sin nada pendiente, se ve lo que de verdad ha quedado guardado.
    if (!unsaved) setDraft(saved.current);
  };
  const focus = () => {
    typing.current = true;
  };
  const input = (next: string) => {
    setDraft(next);
    pending.current = next;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, SAVE_DELAY_MS);
  };
  return (
    <label class="cp-mr-f">
      <span>{label}</span>
      {multiline ? (
        <textarea
          class="text-input"
          rows={2}
          maxLength={200}
          placeholder={placeholder}
          value={draft}
          onInput={(e) => {
            input(e.currentTarget.value);
          }}
          onFocus={focus}
          onBlur={blur}
        />
      ) : (
        <input
          class="text-input"
          type="text"
          inputMode={decimal ? 'decimal' : 'text'}
          autoComplete="off"
          maxLength={200}
          placeholder={placeholder}
          value={draft}
          onInput={(e) => {
            input(e.currentTarget.value);
          }}
          onFocus={focus}
          onBlur={blur}
        />
      )}
    </label>
  );
}
