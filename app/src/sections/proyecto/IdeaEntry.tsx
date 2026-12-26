/**
 * «¿Cuál es tu idea?»: la entrada de la primera vez (como la de la clásica) o, si entraste sin idea,
 * el sitio para escribirla después.
 */
import { useId, useRef, useState } from 'preact/hooks';
import { IDEA_EXAMPLES, IDEA_MAX, checkIdea } from '../../domain/project/entry';
import { status } from '../../state/store';
import { enterIdea, saveIdea } from '../../state/project';
import { Icon } from '../../ui/Icon';

interface IdeaEntryProps {
  /** first: la primera vez (con «Entrar sin idea») · later: ya entraste sin idea. */
  readonly mode: 'first' | 'later';
  /** La idea que ya tenías, para cambiarla. */
  readonly start?: string;
  readonly onSaved?: () => void;
}

export function IdeaEntry({ mode, start = '', onSaved }: IdeaEntryProps) {
  const [text, setText] = useState(start);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const ids = useId();
  const disabled = busy || status.value === 'loading';

  const run = async (idea: string): Promise<void> => {
    setBusy(true);
    const ok = mode === 'first' ? await enterIdea(idea) : await saveIdea(idea);
    setBusy(false);
    if (!ok) return;
    onSaved?.();
    document.getElementById('proj-name')?.focus({ preventScroll: true });
  };

  const submit = (): void => {
    const checked = checkIdea(text);
    if (!checked.ok) {
      setError(checked.error);
      field.current?.focus();
      return;
    }
    setError('');
    void run(checked.idea);
  };

  return (
    <section class="card card--hero" aria-labelledby={`${ids}-label`}>
      {mode === 'first' && <p class="eyebrow">Empieza aquí</p>}
      <form
        class="idea-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label id={`${ids}-label`} class="hero-title" htmlFor={`${ids}-idea`}>
          ¿Cuál es tu idea?
        </label>
        <textarea
          ref={field}
          id={`${ids}-idea`}
          class="idea-input"
          rows={3}
          maxLength={IDEA_MAX}
          autoComplete="off"
          placeholder="Qué ofreces y para quién, en una frase"
          aria-describedby={`${ids}-fine${error ? ` ${ids}-error` : ''}`}
          aria-invalid={error ? 'true' : undefined}
          value={text}
          onInput={(event) => {
            setText(event.currentTarget.value);
            if (error) setError('');
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
        />
        <div class="idea-examples" role="group" aria-label="Ideas de ejemplo">
          <span class="fine">¿Sin idea clara? Prueba con:</span>
          {IDEA_EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              class="chip"
              onClick={() => {
                setText(example);
                setError('');
                field.current?.focus();
              }}
            >
              {example}
            </button>
          ))}
        </div>
        <p id={`${ids}-error`} class="form-error" role="alert">
          {error}
        </p>
        <button type="submit" class="btn btn--primary btn--wide" disabled={disabled}>
          {mode === 'first' ? 'Empezar' : 'Guardar mi idea'} <Icon name="chevron" size={18} />
        </button>
        {mode === 'first' && (
          <button
            type="button"
            class="btn btn--ghost btn--wide"
            disabled={disabled}
            onClick={() => void run('')}
          >
            Entrar sin idea
          </button>
        )}
        <p id={`${ids}-fine`} class="fine">
          {mode === 'first'
            ? 'Detecto el tipo de negocio por ti. Todo se guarda solo en este navegador y lo cambias cuando quieras.'
            : 'Se guarda solo en este navegador y la versión clásica también la verá.'}
        </p>
      </form>
    </section>
  );
}
