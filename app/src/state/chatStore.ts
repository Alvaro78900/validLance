/** Dónde se guarda tu conversación con Astro: en la base de datos local, y solo ahí. */
import { signal } from '@preact/signals';
import { readKv, writeKv, type ChatMessage, type Database } from '../storage/db';
import { reportError } from './errors';

/** Cuántos mensajes se guardan; al pasar de aquí se olvidan los más antiguos. */
export const MAX_MESSAGES = 200;

export const messages = signal<readonly ChatMessage[]>([]);
let database: Database | null = null;

export function attachChatDatabase(db: Database): void {
  database = db;
  readKv(db, 'chat')
    .then((saved) => {
      if (saved?.length) messages.value = [...saved, ...messages.value];
    })
    .catch((error: unknown) => {
      reportError(error, 'leer tu conversación con Astro', { notify: false });
    });
}

export function setMessages(next: readonly ChatMessage[]): void {
  messages.value = next.slice(-MAX_MESSAGES);
  if (!database) return;
  writeKv(database, 'chat', messages.value).catch((error: unknown) => {
    reportError(error, 'guardar tu conversación con Astro');
  });
}
