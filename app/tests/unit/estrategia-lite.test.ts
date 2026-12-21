import { describe, expect, it } from 'vitest';
import { EST_LITE } from '../../src/data/estrategia-lite.generated';
import { EST_DATA } from '../../src/data/estrategia.generated';

/** Copia de un objeto con solo esos campos (los que existen). */
const pick = (obj: Readonly<Record<string, unknown>>, keys: readonly string[]) =>
  Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

describe('datos ligeros de Estrategia para Compite', () => {
  it('son exactamente los campos que usa Compite, sacados de los datos completos', () => {
    expect(EST_LITE.MODELS).toEqual(EST_DATA.MODELS.map((m) => pick(m, ['id', 'n', 'st'])));
    for (const [id, s] of Object.entries(EST_DATA.STRUCTS))
      expect(EST_LITE.STRUCTS[id]).toEqual(pick(s, ['m', 'n']));
    for (const [id, p] of Object.entries(EST_DATA.PRESETS))
      expect(EST_LITE.PRESETS[id]).toEqual(pick(p, ['m', 'st', 'n', 't']));
  });
  it('no tienen nada de más', () => {
    expect(Object.keys(EST_LITE.STRUCTS)).toEqual(Object.keys(EST_DATA.STRUCTS));
    expect(Object.keys(EST_LITE.PRESETS)).toEqual(Object.keys(EST_DATA.PRESETS));
  });
});
