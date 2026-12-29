/** Astro, el mentor: su conversación, la misma que se abre desde Tu proyecto. */
import { classicUrl } from '../../app/router';
import { newConversation } from '../../state/chat';
import { messages } from '../../state/chatStore';
import { Icon } from '../../ui/Icon';
import { Portrait } from '../../ui/Portrait';
import { Chat } from './Chat';

export function AstroScreen() {
  const empty = messages.value.length === 0;
  return (
    <div class={`astro-tab${empty ? ' is-empty' : ''}`}>
      <div class="astro-tools">
        <a class="text-link" href={classicUrl('agentes')}>
          Modo autónomo <Icon name="external" size={14} />
          <span class="sr-only">(se abre en la versión clásica)</span>
        </a>
        <button type="button" class="text-link" disabled={empty} onClick={newConversation}>
          Nueva conversación
        </button>
      </div>
      {empty && (
        <div class="astro-hello" aria-hidden="true">
          <Portrait who="astro" />
        </div>
      )}
      <Chat />
    </div>
  );
}
