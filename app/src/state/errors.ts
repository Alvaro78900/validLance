/**
 * Errores: se apuntan en el registro local (nunca salen del dispositivo) y se avisa con un mensaje amable.
 */
import type { Database, ErrorEntry } from '../storage/db';
import { clearErrors, listErrors, logError, toErrorEntry } from '../storage/errorLog';
import { showToast } from './toasts';

let database: Database | null = null;
/** Errores que pasaron antes de abrir la base de datos (o si no se puede abrir). */
const pending: ErrorEntry[] = [];
let lastToastAt = 0;

export function attachErrorDatabase(db: Database): void {
  database = db;
  const queued = pending.splice(0);
  for (const entry of queued) void logError(db, entry).catch(() => undefined);
}

export function reportError(
  error: unknown,
  where: string,
  options: { readonly notify?: boolean } = {},
): void {
  const entry = toErrorEntry(error, where);
  if (database === null) pending.push(entry);
  else void logError(database, entry).catch(() => pending.push(entry));
  if (import.meta.env.DEV) console.error(`[${where}]`, error);
  const now = Date.now();
  if (options.notify !== false && now - lastToastAt > 10_000) {
    lastToastAt = now;
    showToast(
      'Algo ha fallado, pero tus datos están a salvo. Lo he apuntado en Ajustes › Registro de errores.',
      {
        tone: 'error',
      },
    );
  }
}

export async function readErrorLog(): Promise<ErrorEntry[]> {
  if (database === null) return [...pending];
  return [...(await listErrors(database)), ...pending];
}

export async function wipeErrorLog(): Promise<void> {
  pending.length = 0;
  if (database !== null) await clearErrors(database);
}

/** Atrapa los errores que se escapan de cualquier sitio, para que nunca quede una pantalla en blanco. */
export function installGlobalErrorHandlers(target: Window = window): void {
  target.addEventListener('error', (event) => {
    reportError(event.error ?? event.message, 'global');
  });
  target.addEventListener('unhandledrejection', (event) => {
    reportError(event.reason, 'promesa');
  });
}
