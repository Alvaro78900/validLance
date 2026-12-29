/** La conversación con Astro. Es la misma en Tu proyecto (en una hoja) y en su pestaña. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { parseHash } from '../../app/router';
import { MENTOR_QUESTIONS } from '../../domain/astro/mentor';
import type { Destination } from '../../domain/project/journey';
import { askAstro, MAX_QUESTION } from '../../state/chat';
import { messages } from '../../state/chatStore';
import astroFace from '../../assets/movil/retrato-astro.webp';
import type { ChatMessage } from '../../storage/db';
import { GoLink } from '../../ui/GoLink';
import { Icon } from '../../ui/Icon';
import './astro.css';

const destination = (go: NonNullable<ChatMessage['go']>): Destination =>
  go.hash === undefined ? { classic: go.classic ?? '' } : { route: parseHash(go.hash) };

/** La cara de Astro junto a lo que dice. */
const Face = () => <img class="chat-face" src={astroFace} width="36" height="36" alt="" />;

interface ChatProps {
  /** Lo que ya habías escrito fuera (en Tu proyecto): se pregunta al abrir. */
  readonly first?: string;
  /** Al pulsar un enlace de Astro (para cerrar la hoja). */
  readonly onGo?: () => void;
}

export function Chat({ first = '', onGo }: ChatProps) {
  const [text, setText] = useState('');
  const asked = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const list = messages.value;

  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    if (first) askAstro(first);
  }, [first]);
  useEffect(() => {
    if (list.length) end.current?.scrollIntoView({ block: 'end' });
  }, [list.length]);

  return (
    <div class="chat">
      <div class="chat-log" role="log" aria-label="Conversación con Astro">
        <div class="chat-msg chat-msg--astro">
          <Face />
          <p>
            Soy Astro, tu mentor. Pregúntame por tu proyecto. Hoy respondo con reglas y con lo que has
            guardado; todavía no soy una IA.
          </p>
        </div>
        {list.map((m, i) => (
          <div key={i} class={`chat-msg chat-msg--${m.who}`}>
            {m.who === 'astro' && <Face />}
            <span class="sr-only">{m.who === 'tu' ? 'Tú: ' : 'Astro: '}</span>
            <p>{m.text}</p>
            {m.go && (
              <GoLink
                class="btn btn--small chat-go"
                to={destination(m.go)}
                iconSize={14}
                {...(onGo && { onGo })}
              >
                {m.go.label}
              </GoLink>
            )}
          </div>
        ))}
        <div ref={end} class="chat-end" />
      </div>
      <div class="chat-foot">
        <div class="chat-quick" role="group" aria-label="Preguntas rápidas">
          {MENTOR_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              class="chip"
              onClick={() => {
                askAstro(q);
              }}
            >
              {q}
            </button>
          ))}
        </div>
        <form
          class="ask"
          onSubmit={(event) => {
            event.preventDefault();
            askAstro(text);
            setText('');
          }}
        >
          <input
            class="ask-input"
            aria-label="Escribe a Astro"
            placeholder="Escribe a Astro"
            autoComplete="off"
            maxLength={MAX_QUESTION}
            value={text}
            onInput={(event) => {
              setText(event.currentTarget.value);
            }}
          />
          <button type="submit" class="ask-send" aria-label="Enviar">
            <Icon name="send" size={20} />
          </button>
        </form>
      </div>
    </div>
  );
}
