import { describe, expect, it } from 'vitest';
import { MAX_IMPORT_BYTES, buildExport, exportFileName, parseImport } from '../../src/storage/backup';
import { DEFAULT_SETTINGS } from '../../src/storage/db';
import type { Project } from '../../src/storage/legacy';

const NOW = new Date('2026-12-16T10:00:00Z');
const PROJECT: Project = {
  name: 'Café en bici',
  pitch: 'Café repartido en bici',
  audience: 'Oficinas',
  sector: 'hosteleria',
  modelId: 'saas',
  ownerName: null,
};

describe('exportar e importar', () => {
  it('lo exportado se puede volver a importar igual', () => {
    const file = buildExport(PROJECT, DEFAULT_SETTINGS, { lv_panel_v1: '{}' }, NOW);
    const result = parseImport(JSON.stringify(file));
    expect(result).toEqual({ ok: true, file });
  });

  it('el nombre del archivo lleva la fecha', () => {
    expect(exportFileName(NOW)).toBe('validlance-mis-datos-2026-12-16.json');
  });

  it('acepta una copia sin proyecto', () => {
    const file = buildExport(
      null,
      { ...DEFAULT_SETTINGS, hapticsEnabled: false, installHintDismissed: false },
      {},
      NOW,
    );
    const result = parseImport(JSON.stringify(file));
    expect(result.ok && result.file.data.project).toBeNull();
    expect(result.ok && result.file.data.settings.hapticsEnabled).toBe(false);
  });

  it.each([
    ['no es JSON', 'hola'],
    ['es de otra app', JSON.stringify({ app: 'otra', format: 1, data: {} })],
    ['es de otro formato', JSON.stringify({ app: 'validlance', format: 99, data: {} })],
    ['no tiene datos', JSON.stringify({ app: 'validlance', format: 1 })],
    [
      'el proyecto está roto',
      JSON.stringify({ app: 'validlance', format: 1, data: { project: 5, settings: {}, legacy: {} } }),
    ],
    [
      'faltan los ajustes',
      JSON.stringify({ app: 'validlance', format: 1, data: { project: null, legacy: {} } }),
    ],
  ])('rechaza con un mensaje amable si %s', (_caso, text) => {
    const result = parseImport(text);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/ValidLance|copia|archivo/);
  });

  it('rechaza archivos demasiado grandes', () => {
    const result = parseImport(' '.repeat(MAX_IMPORT_BYTES + 1));
    expect(result).toEqual({ ok: false, error: expect.stringContaining('5 MB') as unknown });
  });

  it('descarta claves desconocidas o peligrosas de la parte clásica', () => {
    const text = JSON.stringify({
      app: 'validlance',
      format: 1,
      data: {
        project: null,
        settings: {},
        legacy: { lv_ok: 'a', otra: 'b', 'lv_<img>': 'c', lv_num: 5, ['__proto__']: 'x' },
      },
    });
    const result = parseImport(text);
    expect(result.ok && result.file.data.legacy).toEqual({ lv_ok: 'a' });
  });

  it('recorta los textos del proyecto', () => {
    const text = JSON.stringify({
      app: 'validlance',
      format: 1,
      data: { project: { name: 'n'.repeat(500), pitch: 'p' }, settings: {}, legacy: {} },
    });
    const result = parseImport(text);
    expect(result.ok && result.file.data.project?.name).toHaveLength(120);
  });
});
