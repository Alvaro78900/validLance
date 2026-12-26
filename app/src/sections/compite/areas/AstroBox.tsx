/** Preguntar a Astro dentro de un apartado. Hoy responde con reglas, y lo dice. */
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../classic/panel';
import { astro, suggestedQuestions, type AstroAnswer } from '../../../domain/astro/brain';
import type { SectionId } from '../../../domain/compite/sectionIds';
import { reportError } from '../../../state/errors';
import { NEXT_ID, TODO_ID } from './parts';

export function AstroBox({
  section,
  panel,
}: {
  readonly section: SectionId;
  readonly panel: PanelObject | null;
}) {
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState<{ readonly q: string; readonly a: AstroAnswer } | null>(null);
  const ask = (text: string) => {
    const q = text.trim();
    if (!q) return;
    astro
      .ask({ section, text: q, panel })
      .then((a) => {
        setReply({ q, a });
        setQuestion('');
      })
      .catch((error: unknown) => {
        reportError(error, 'preguntar a Astro');
      });
  };
  return (
    <details class="cs-more">
      <summary>Preguntar a Astro</summary>
      <div class="cs-astro-b">
        <p class="fine">Hoy Astro responde con reglas fijas; todavía no es una IA.</p>
        <div class="ex-chips" role="group" aria-label="Preguntas frecuentes">
          {suggestedQuestions(section).map((q) => (
            <button
              key={q}
              type="button"
              class="ex-chip"
              onClick={() => {
                ask(q);
              }}
            >
              {q}
            </button>
          ))}
        </div>
        <form
          class="ex-add"
          onSubmit={(event) => {
            event.preventDefault();
            ask(question);
          }}
        >
          <input
            class="text-input"
            aria-label="Tu pregunta para Astro"
            placeholder="Tu pregunta"
            maxLength={120}
            value={question}
            onInput={(e) => {
              setQuestion(e.currentTarget.value);
            }}
          />
          <button type="submit" class="btn btn--small">
            Preguntar
          </button>
        </form>
        <div role="status" class="cs-reply">
          {reply && (
            <>
              <p class="cs-reply-q">{reply.q}</p>
              <p>{reply.a.text}</p>
            </>
          )}
        </div>
        {reply?.a.go && (
          <button
            type="button"
            class="btn btn--small"
            onClick={() => {
              const button = document.getElementById(TODO_ID) ?? document.getElementById(NEXT_ID);
              button?.scrollIntoView({ block: 'center' });
              button?.focus();
              button?.click();
            }}
          >
            Llévame ahí
          </button>
        )}
      </div>
    </details>
  );
}
