/** El campo para preguntar a Astro: al enviar (o al tocar el botón vacío) se abre vuestra conversación en una hoja. */
import { useState } from 'preact/hooks';
import { Icon } from '../../ui/Icon';
import { LazyView, once } from '../../ui/LazyView';
import { Sheet } from '../../ui/Sheet';

const loadChat = once(() => import('./Chat').then((m) => m.Chat));

/** La conversación. `first`: lo que ya has preguntado fuera; `null`: cerrada. */
export function ChatSheet({
  first,
  onClose,
}: {
  readonly first: string | null;
  readonly onClose: () => void;
}) {
  return (
    <Sheet open={first !== null} title="Astro" onClose={onClose}>
      <LazyView load={loadChat} label="Astro" props={{ first: first ?? '', onGo: onClose }} />
    </Sheet>
  );
}

interface AskFieldProps {
  readonly label: string;
  readonly placeholder: string;
  readonly onAsk: (text: string) => void;
}

export function AskField({ label, placeholder, onAsk }: AskFieldProps) {
  const [text, setText] = useState('');
  return (
    <form
      class="ask"
      onSubmit={(event) => {
        event.preventDefault();
        onAsk(text.trim());
        setText('');
      }}
    >
      <input
        class="ask-input"
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        maxLength={300}
        value={text}
        onInput={(event) => {
          setText(event.currentTarget.value);
        }}
      />
      <button type="submit" class="ask-send" aria-label={text.trim() ? 'Enviar' : 'Abrir la conversación'}>
        <Icon name={text.trim() ? 'send' : 'chat'} size={20} />
      </button>
    </form>
  );
}
