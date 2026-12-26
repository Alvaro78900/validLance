/**
 * Hablar con Astro. Una sola conversación: la misma en Tu proyecto y en su pestaña.
 * Hoy contesta `mentorAnswer` (reglas); aquí se conectará la IA cuando la haya.
 */
import { hrefFor } from '../app/router';
import { mentorAnswer } from '../domain/astro/mentor';
import type { ChatMessage } from '../storage/db';
import { messages, setMessages } from './chatStore';
import { classic } from './classic';
import { showToast } from './toasts';

export const MAX_QUESTION = 300;

export function askAstro(question: string): void {
  const text = question.trim().slice(0, MAX_QUESTION);
  if (!text) return;
  const { panel, agentIdeaText } = classic.value;
  const { text: answer, go } = mentorAnswer(text, { panel, agentIdeaText });
  const reply: ChatMessage = {
    who: 'astro',
    text: answer,
    ...(go && {
      go: {
        label: go.label,
        ...('route' in go.to ? { hash: hrefFor(go.to.route) } : { classic: go.to.classic }),
      },
    }),
  };
  setMessages([...messages.value, { who: 'tu', text }, reply]);
}

/** Empieza de cero, con «Deshacer». */
export function newConversation(): void {
  const before = messages.value;
  if (!before.length) return;
  setMessages([]);
  showToast('Conversación nueva.', {
    action: {
      label: 'Deshacer',
      run: () => {
        setMessages([...before, ...messages.value]);
      },
    },
  });
}
