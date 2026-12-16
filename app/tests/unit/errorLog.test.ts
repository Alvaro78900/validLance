import { describe, expect, it } from 'vitest';
import { MAX_ERRORS, openDatabase } from '../../src/storage/db';
import {
  clearErrors,
  formatErrorReport,
  listErrors,
  logError,
  toErrorEntry,
} from '../../src/storage/errorLog';
import { freshDbName } from './helpers';

const NOW = new Date('2026-12-16T10:00:00Z');

describe('registro de errores', () => {
  it('convierte cualquier cosa en una entrada', () => {
    expect(toErrorEntry(new Error('roto'), 'inicio', NOW)).toMatchObject({
      at: NOW.toISOString(),
      where: 'inicio',
      message: 'roto',
    });
    expect(toErrorEntry('texto', 'x', NOW).message).toBe('texto');
    expect(toErrorEntry({ raro: true }, 'x', NOW).message).toBe('Error desconocido');
  });

  it(`guarda como máximo ${String(MAX_ERRORS)} errores`, async () => {
    const db = await openDatabase(freshDbName());
    for (let i = 0; i < MAX_ERRORS + 5; i++)
      await logError(db, toErrorEntry(new Error(`e${String(i)}`), 't', NOW));
    const list = await listErrors(db);
    expect(list).toHaveLength(MAX_ERRORS);
    expect(list[0]?.message).toBe('e5');
    await clearErrors(db);
    expect(await listErrors(db)).toHaveLength(0);
    db.close();
  });

  it('el informe muestra la versión y como mucho los 10 últimos', () => {
    const entries = Array.from({ length: 12 }, (_, i) =>
      toErrorEntry(new Error(`fallo ${String(i)}`), 'x', NOW),
    );
    const report = formatErrorReport(entries, '0.1.0', 'Navegador de prueba');
    expect(report.startsWith('ValidLance 0.1.0\nNavegador de prueba\n12 errores')).toBe(true);
    expect(report).toContain('fallo 11');
    expect(report).not.toContain('fallo 1\n');
  });
});
