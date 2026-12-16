import { describe, expect, it } from 'vitest';
import {
  collectLegacy,
  fingerprint,
  legacyKeyCount,
  projectFromLegacy,
  redactSecrets,
} from '../../src/storage/legacy';
import { FakeStorage, PANEL_V5 } from './helpers';

const NOW = new Date('2026-12-16T10:00:00Z');

describe('collectLegacy', () => {
  it('solo copia las claves de la versión clásica (lv_ y vlc_)', () => {
    const storage = new FakeStorage({ lv_panel_v1: PANEL_V5, vlc_cuenta_v1: '{}', otra_web: 'x', lvx: 'y' });
    const snap = collectLegacy(storage, NOW);
    expect(Object.keys(snap.entries).sort()).toEqual(['lv_panel_v1', 'vlc_cuenta_v1']);
    expect(snap.takenAt).toBe(NOW.toISOString());
    expect(legacyKeyCount(snap)).toBe(2);
  });

  it('no cambia nada en el almacenamiento clásico', () => {
    const storage = new FakeStorage({ lv_panel_v1: PANEL_V5 });
    const before = storage.snapshot();
    collectLegacy(storage, NOW);
    expect(storage.snapshot()).toEqual(before);
  });
});

describe('fingerprint', () => {
  it('no depende del orden de las claves', () => {
    const a = { takenAt: '', entries: { lv_a: '1', lv_b: '2' } };
    const b = { takenAt: 'otro', entries: { lv_b: '2', lv_a: '1' } };
    expect(fingerprint(a)).toBe(fingerprint(b));
  });

  it('cambia si cambia un valor', () => {
    const a = { takenAt: '', entries: { lv_a: '1' } };
    const b = { takenAt: '', entries: { lv_a: '2' } };
    expect(fingerprint(a)).not.toBe(fingerprint(b));
    expect(fingerprint(a)).toMatch(/^[0-9a-f]{8}$/);
  });
});

describe('projectFromLegacy', () => {
  it('lee la idea, el modelo y el nombre del formato ver 5', () => {
    const p = projectFromLegacy({ takenAt: '', entries: { lv_panel_v1: PANEL_V5 } });
    expect(p).toEqual({
      name: 'Café en bici',
      pitch: 'Café de especialidad repartido en bici',
      audience: 'Oficinas del centro',
      sector: 'hosteleria',
      modelId: 'saas',
      ownerName: 'Lucía',
    });
  });

  it('devuelve null si no hay idea', () => {
    const panel = JSON.stringify({ ver: '5', idea: { name: '', pitch: '  ' } });
    expect(projectFromLegacy({ takenAt: '', entries: { lv_panel_v1: panel } })).toBeNull();
  });

  it('nunca lanza errores con datos rotos', () => {
    for (const raw of ['{', 'null', '[]', '"texto"', '{"idea":5}', '{"idea":{"name":42}}']) {
      expect(() => projectFromLegacy({ takenAt: '', entries: { lv_panel_v1: raw } })).not.toThrow();
    }
    expect(projectFromLegacy({ takenAt: '', entries: {} })).toBeNull();
  });

  it('recorta textos demasiado largos', () => {
    const panel = JSON.stringify({ idea: { name: 'x'.repeat(1000), pitch: 'y' } });
    expect(projectFromLegacy({ takenAt: '', entries: { lv_panel_v1: panel } })?.name).toHaveLength(120);
  });
});

describe('redactSecrets', () => {
  it('quita la sesión de la cuenta, la clave de Gemini y los tokens', () => {
    const out = redactSecrets({
      vlc_cuenta_v1: JSON.stringify({ token: 'abc' }),
      lv_brain_v1: JSON.stringify({ mode: 'gemini', key: 'AIzaSyAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' }),
      lv_remote_v1: JSON.stringify({ url: 'https://ejemplo.dev', t: 'vl1.abcdefghijklmnopqrstuvwxyz' }),
      lv_otro: 'sk-abcdefghijklmnopqrstu',
      lv_panel_v1: PANEL_V5,
    });
    expect(out['vlc_cuenta_v1']).toBeUndefined();
    expect(JSON.parse(out['lv_brain_v1'] ?? '{}')).toEqual({ mode: 'gemini', key: '[quitado]' });
    expect(JSON.parse(out['lv_remote_v1'] ?? '{}')).toEqual({ url: 'https://ejemplo.dev', t: '[quitado]' });
    expect(out['lv_otro']).toBe('[quitado]');
    expect(out['lv_panel_v1']).toBe(JSON.stringify(JSON.parse(PANEL_V5)));
  });

  it('busca secretos también dentro de listas y objetos anidados', () => {
    const out = redactSecrets({ lv_x: JSON.stringify({ a: [{ password: 'hola' }], b: { apiKey: 'z' } }) });
    expect(JSON.parse(out['lv_x'] ?? '{}')).toEqual({
      a: [{ password: '[quitado]' }],
      b: { apiKey: '[quitado]' },
    });
  });

  it('deja tal cual los campos de secreto vacíos', () => {
    const out = redactSecrets({ lv_brain_v1: JSON.stringify({ key: '' }) });
    expect(JSON.parse(out['lv_brain_v1'] ?? '{}')).toEqual({ key: '' });
  });
});
