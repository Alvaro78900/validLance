/**
 * Registro local de errores: se guarda solo en este dispositivo y nunca se envía a nadie.
 * Sirve para que puedas copiar el informe y pasármelo si algo falla.
 */
import { MAX_ERRORS, type Database, type ErrorEntry } from './db';

export function toErrorEntry(error: unknown, where: string, now: Date = new Date()): ErrorEntry {
  const err =
    error instanceof Error ? error : new Error(typeof error === 'string' ? error : 'Error desconocido');
  return {
    at: now.toISOString(),
    where: where.slice(0, 80),
    message: err.message.slice(0, 500),
    stack: (err.stack ?? '').split('\n').slice(0, 8).join('\n').slice(0, 2000),
  };
}

export async function logError(db: Database, entry: ErrorEntry): Promise<void> {
  const tx = db.transaction('errors', 'readwrite');
  await tx.store.add(entry);
  const keys = await tx.store.getAllKeys();
  for (const key of keys.slice(0, Math.max(0, keys.length - MAX_ERRORS))) await tx.store.delete(key);
  await tx.done;
}

export async function listErrors(db: Database): Promise<ErrorEntry[]> {
  return db.getAll('errors');
}

export async function clearErrors(db: Database): Promise<void> {
  await db.clear('errors');
}

/** Texto para copiar y pegar: sin datos de tu proyecto, solo lo técnico. */
export function formatErrorReport(
  entries: readonly ErrorEntry[],
  appVersion: string,
  userAgent: string,
): string {
  const head = [`ValidLance ${appVersion}`, userAgent, `${entries.length} errores`].join('\n');
  const body = entries
    .slice(-10)
    .map((e) => `— ${e.at} · ${e.where}\n${e.message}\n${e.stack}`)
    .join('\n\n');
  return `${head}\n\n${body}`.trim();
}
