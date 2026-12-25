/** Lo que falta antes de analizar, de una pregunta en una. Solo la idea es obligatoria. */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { QuestionId } from '../../../domain/compite/space';

const COPY: Readonly<Record<QuestionId, { readonly ask: string; readonly hint: string }>> = {
  idea: { ask: '¿Qué vas a vender y a quién?', hint: 'Una o dos frases, con tus palabras.' },
  audience: { ask: '¿A quién se lo quieres vender?', hint: 'Si aún no lo sabes, sáltalo.' },
  price: { ask: '¿Cuánto cobrarías?', hint: 'En euros. Si aún no lo sabes, sáltalo.' },
};

export function Question({
  id,
  minIdea,
  onAnswer,
  onCancel,
}: {
  readonly id: QuestionId;
  readonly minIdea: number;
  readonly onAnswer: (value: string) => void;
  readonly onCancel: () => void;
}) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    field.current?.focus();
  }, []);
  return (
    <form
      class="sp-sheet"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const text = value.trim();
        if (id === 'idea' && text.length < minIdea) {
          setError('Cuéntalo con al menos una frase.');
          return;
        }
        if (id === 'price' && text && !/\d/.test(text)) {
          setError('Escribe una cifra, o sáltalo.');
          return;
        }
        onAnswer(text);
      }}
    >
      <label class="sp-q">
        <span>{COPY[id].ask}</span>
        <textarea
          ref={field}
          class="text-input"
          rows={id === 'idea' ? 3 : 1}
          maxLength={id === 'idea' ? 2000 : 120}
          inputMode={id === 'price' ? 'decimal' : 'text'}
          value={value}
          onInput={(e) => {
            setValue(e.currentTarget.value);
            if (error) setError('');
          }}
        />
      </label>
      <p class="fine">{COPY[id].hint}</p>
      <p class="form-error" role="alert">
        {error}
      </p>
      <div class="sp-actions">
        <button type="submit" class="btn btn--primary">
          Seguir
        </button>
        {id !== 'idea' && (
          <button
            type="button"
            class="btn"
            onClick={() => {
              onAnswer('');
            }}
          >
            Saltar
          </button>
        )}
        <button type="button" class="btn btn--ghost" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
