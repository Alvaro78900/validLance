import { describe, expect, it } from 'vitest';
import {
  overwrittenElsewhere,
  readClassicView,
  readValues,
  undoChange,
  writeValues,
} from '../../src/classic/bridge';
import { FakeStorage, PANEL_V5 } from './helpers';

describe('escribir y deshacer en la clásica', () => {
  it('escribe, recuerda lo de antes y lo deshace', () => {
    const storage = new FakeStorage({ a: '1' });
    const change = writeValues(storage, { a: '2', b: 'nuevo' });
    expect(change.before).toEqual({ a: '1', b: null });
    expect(storage.snapshot()).toEqual({ a: '2', b: 'nuevo' });
    expect(undoChange(storage, change)).toBe('undone');
    expect(storage.snapshot()).toEqual({ a: '1' });
  });

  it('no deshace si alguien lo cambió después (no se pierde ese cambio)', () => {
    const storage = new FakeStorage({ a: '1' });
    const change = writeValues(storage, { a: '2' });
    storage.setItem('a', '3');
    expect(undoChange(storage, change)).toBe('changed-since');
    expect(storage.getItem('a')).toBe('3');
  });

  it('si falla a medias, deja todo como estaba', () => {
    const storage = new FakeStorage({ a: '1', b: '1' });
    storage.failOn = 'b';
    expect(() => writeValues(storage, { a: '2', b: '2' })).toThrow();
    expect(storage.snapshot()).toEqual({ a: '1', b: '1' });
  });

  it('lee varias claves a la vez', () => {
    expect(readValues(new FakeStorage({ a: 'x' }), ['a', 'b'])).toEqual({ a: 'x', b: null });
  });
});

describe('lo que la nueva lee de la clásica', () => {
  it('sin datos: sin panel, sin errores', () => {
    expect(readClassicView(new FakeStorage())).toEqual({
      panel: null,
      broken: false,
      astroWelcomed: false,
      agentIdea: false,
      agentIdeaText: '',
    });
  });

  it('con datos: el panel y si Astro ya dio la bienvenida', () => {
    const view = readClassicView(new FakeStorage({ lv_panel_v1: PANEL_V5, lv_agent_v1: '{"wel":1}' }));
    expect((view.panel?.['idea'] as { name: string }).name).toBe('Café en bici');
    expect(view.broken).toBe(false);
    expect(view.astroWelcomed).toBe(true);
  });

  it('datos dañados: se marca y no rompe nada', () => {
    const view = readClassicView(new FakeStorage({ lv_panel_v1: '{roto', lv_agent_v1: 'tampoco' }));
    expect(view).toEqual({
      panel: null,
      broken: true,
      astroWelcomed: false,
      agentIdea: false,
      agentIdeaText: '',
    });
  });
});

describe('¿otra pestaña ha pisado el cambio?', () => {
  const before = JSON.stringify({ ver: 5, mdl: { id: 'saas', at: 1 }, landing: { tone: 'x' } });
  const after = JSON.stringify({ ver: 5, mdl: { id: 'shop', at: 2 }, landing: { tone: 'x' } });
  const change = { before: { lv_panel_v1: before }, after: { lv_panel_v1: after } };

  it('sí, si la clásica vuelve a guardar lo que tenía antes', () => {
    const stale = JSON.stringify({ ver: 5, landing: { tone: 'y' }, mdl: { id: 'saas', at: 1, sub: '' } });
    expect(overwrittenElsewhere(change, { lv_panel_v1: stale })).toBe(true);
  });

  it('no, si la clásica guarda otras cosas y conserva el cambio', () => {
    const kept = JSON.stringify({ landing: { tone: 'z' }, mdl: { at: 2, id: 'shop', sub: '' }, ver: 5 });
    expect(overwrittenElsewhere(change, { lv_panel_v1: kept })).toBe(false);
  });

  it('no, si solo cambió una parte (lo has tocado tú en la otra pestaña)', () => {
    const partly = JSON.stringify({ ver: 5, mdl: { id: 'shop', at: 9 } });
    expect(overwrittenElsewhere(change, { lv_panel_v1: partly })).toBe(false);
  });

  it('sí, si la clásica borra los datos (por ejemplo, «empezar de cero»)', () => {
    expect(overwrittenElsewhere(change, { lv_panel_v1: null })).toBe(true);
  });

  it('no aplica a cambios que no tocan el panel', () => {
    expect(overwrittenElsewhere({ before: { x: null }, after: { x: '1' } }, { x: null })).toBe(false);
  });
});
