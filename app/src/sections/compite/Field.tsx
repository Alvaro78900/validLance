import { useEffect, useRef, useState } from 'preact/hooks';

const SAVE_DELAY_MS = 500;

/** Una casilla que se guarda sola un momento después de escribir (y al salir). */
export function Field({
  label,
  value,
  onSave,
  multiline = false,
  decimal = false,
}: {
  readonly label: string;
  readonly value: string;
  readonly onSave: (value: string) => void;
  readonly multiline?: boolean;
  readonly decimal?: boolean;
}) {
  const [draft, setDraft] = useState(value);
  const timer = useRef(0);
  const pending = useRef<string | null>(null);
  const saved = useRef(value);
  const save = useRef(onSave);
  save.current = onSave;
  useEffect(() => {
    if (value !== saved.current) {
      saved.current = value;
      setDraft(value);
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
          value={draft}
          onInput={(e) => {
            input(e.currentTarget.value);
          }}
          onBlur={flush}
        />
      ) : (
        <input
          class="text-input"
          type="text"
          inputMode={decimal ? 'decimal' : 'text'}
          autoComplete="off"
          maxLength={200}
          value={draft}
          onInput={(e) => {
            input(e.currentTarget.value);
          }}
          onBlur={flush}
        />
      )}
    </label>
  );
}
