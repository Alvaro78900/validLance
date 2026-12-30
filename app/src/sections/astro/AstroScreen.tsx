/**
 * La galaxia de Astro: al pulsarlo entras en su espacio. Él está en el centro y sus preguntas lo rodean como
 * planetas. En el móvil, vuestra conversación (la misma que en Tu proyecto) se abre en una hoja; en el ordenador
 * está siempre al lado, en un panel de cristal.
 */
import { useState } from 'preact/hooks';
import { classicUrl } from '../../app/router';
import galaxyUrl from '../../assets/movil/galaxia.webp';
import { MENTOR_QUESTIONS } from '../../domain/astro/mentor';
import { askAstro, newConversation } from '../../state/chat';
import { messages } from '../../state/chatStore';
import { tapFeedback } from '../../state/haptics';
import { GalaxyStage } from '../../ui/GalaxyStage';
import { Icon } from '../../ui/Icon';
import { useWide } from '../../ui/useWide';
import { AskField, ChatSheet } from './AskAstro';
import { Chat } from './Chat';

export function AstroScreen() {
  const [asked, setAsked] = useState<string | null>(null);
  const wide = useWide();
  const empty = messages.value.length === 0;
  return (
    <div class="gx">
      <div class="gx-tools">
        <a class="text-link" href={classicUrl('agentes')}>
          Modo autónomo <Icon name="external" size={14} />
          <span class="sr-only">(se abre en la versión clásica)</span>
        </a>
        <button type="button" class="text-link" disabled={empty} onClick={newConversation}>
          Nueva conversación
        </button>
      </div>
      <GalaxyStage who="astro" title="La galaxia de Astro" still={galaxyUrl} list="Preguntas para Astro">
        {MENTOR_QUESTIONS.map((question) => (
          <button
            key={question}
            type="button"
            onClick={() => {
              tapFeedback();
              if (wide) askAstro(question);
              else setAsked(question);
            }}
          >
            <i aria-hidden="true" />
            <span>{question}</span>
          </button>
        ))}
      </GalaxyStage>
      {wide ? (
        <section class="gx-talk glass" aria-label="Vuestra conversación">
          <Chat />
        </section>
      ) : (
        <div class="gx-foot">
          {!empty && (
            <button
              type="button"
              class="text-link"
              onClick={() => {
                setAsked('');
              }}
            >
              Seguir vuestra conversación <Icon name="chevron" size={16} />
            </button>
          )}
          <AskField label="Escribe a Astro" placeholder="Escribe a Astro" onAsk={setAsked} />
          <ChatSheet
            first={asked}
            onClose={() => {
              setAsked(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
