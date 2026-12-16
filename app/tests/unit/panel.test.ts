import { describe, expect, it } from 'vitest';
import {
  firstEntryRecord,
  firstSentence,
  hasIdea,
  modelKey,
  needsEntry,
  parsePanel,
  withEntryIdea,
  withModel,
  withProfileSkipped,
  type PanelObject,
} from '../../src/classic/panel';

const panel = (value: Record<string, unknown>): PanelObject => value;

describe('leer lv_panel_v1', () => {
  it('sin datos empieza con la versión 5 de la clásica', () => {
    expect(parsePanel(null)).toEqual({ ok: true, panel: { ver: 5 } });
  });

  it('si está dañado no deja escribir encima', () => {
    expect(parsePanel('{roto')).toEqual({ ok: false });
    expect(parsePanel('[1,2]')).toEqual({ ok: false });
    expect(parsePanel('"texto"')).toEqual({ ok: false });
  });
});

describe('modelo de negocio (como «Continuar con este modelo» de la clásica)', () => {
  it('guarda el modelo con sus campos y la hora', () => {
    expect(withModel(panel({ ver: 5 }), { id: 'saas' }, 123)['mdl']).toEqual({
      id: 'saas',
      sub: '',
      custom: '',
      base: 'auto',
      at: 123,
    });
  });

  it('«sub» solo vale para infoproductos y «custom»/«base» solo para «otro»', () => {
    const info = withModel(panel({}), { id: 'info', sub: 'crea', custom: 'x', base: 'shop' }, 1);
    expect(info['mdl']).toMatchObject({ id: 'info', sub: 'crea', custom: '', base: 'auto' });
    expect(modelKey(info)).toBe('crea');
    const otro = withModel(panel({}), { id: 'otro', sub: 'crea', custom: '  Mi   cosa  ', base: 'shop' }, 1);
    expect(otro['mdl']).toMatchObject({ id: 'otro', sub: '', custom: 'Mi cosa', base: 'shop' });
  });

  it('la descripción de «otro» se corta a 60 letras', () => {
    const otro = withModel(panel({}), { id: 'otro', custom: 'a'.repeat(80) }, 1);
    expect((otro['mdl'] as { custom: string }).custom).toHaveLength(60);
  });

  it('al cambiar de modelo olvida el precio de prueba sin tocar y la estructura elegida', () => {
    const before = panel({
      mdl: { id: 'saas' },
      est: { ver: 1, price: 9 },
      compite: { ran: 1, brief: { text: 'idea', adj: { model: 'auto', st: 'manual' } } },
    });
    const after = withModel(before, { id: 'shop' }, 2);
    expect(after['est']).toEqual({ ver: 1 });
    expect(after['compite']).toEqual({ ran: 1, brief: { text: 'idea', adj: { model: 'auto', st: 'auto' } } });
  });

  it('si el precio lo tocaste tú, se queda', () => {
    const before = panel({ mdl: { id: 'saas' }, est: { ver: 1, touched: true, price: 9 } });
    expect(withModel(before, { id: 'shop' }, 2)['est']).toEqual({ ver: 1, touched: true, price: 9 });
  });

  it('elegir el mismo modelo no borra nada', () => {
    const before = panel({ mdl: { id: 'saas' }, est: { ver: 1, price: 9 } });
    expect(withModel(before, { id: 'saas' }, 2)['est']).toEqual({ ver: 1, price: 9 });
  });

  it('no toca nada más del panel', () => {
    const before = panel({ ver: 5, landing: { tone: 'x' }, lanza: { biz: 'sl' } });
    const after = withModel(before, { id: 'serv' }, 1);
    expect(after['landing']).toBe(before['landing']);
    expect(after['lanza']).toBe(before['lanza']);
    expect(before['mdl']).toBeUndefined();
  });

  it('un modelo desconocido no cuenta como modelo', () => {
    expect(modelKey(panel({ mdl: { id: 'raro' } }))).toBe('');
    expect(modelKey(panel({ mdl: 'saas' }))).toBe('');
  });
});

describe('entrada «¿Cuál es tu idea?»', () => {
  it('la frase corta es la primera frase, hasta 200 letras', () => {
    expect(firstSentence('Clases de cocina. Para estudiantes.')).toBe('Clases de cocina.');
    expect(firstSentence('¿Funciona? Sí')).toBe('¿Funciona?');
    expect(firstSentence('x'.repeat(250))).toHaveLength(200);
  });

  it('guarda la idea entera, su frase y su nombre, sin borrar lo que había', () => {
    const before = panel({
      idea: { audience: 'Oficinas', sector: 'auto' },
      compite: { ran: 3, brief: { budget: 5 } },
    });
    const after = withEntryIdea(before, { idea: 'Café en bici. Para oficinas.', name: '  Café   en bici ' });
    expect(after['idea']).toEqual({
      audience: 'Oficinas',
      sector: 'auto',
      pitch: 'Café en bici.',
      name: 'Café en bici',
    });
    expect(after['compite']).toEqual({ ran: 3, brief: { budget: 5, text: 'Café en bici. Para oficinas.' } });
  });

  it('sin nombre deducido no pisa el nombre que hubiera', () => {
    const after = withEntryIdea(panel({ idea: { name: 'Antes' } }), { idea: 'Una idea larga', name: '' });
    expect((after['idea'] as { name: string }).name).toBe('Antes');
  });

  it('entrar sin idea no cambia nada', () => {
    const before = panel({ ver: 5 });
    expect(withEntryIdea(before, { idea: '', name: '' })).toBe(before);
  });

  it('marca el perfil de bienvenida como saltado, como la clásica', () => {
    expect(withProfileSkipped(panel({ me: { name: 'Ana' } }), 7)['me']).toEqual({
      name: 'Ana',
      skip: true,
      v: 1,
      at: 7,
    });
  });

  it('apunta cómo fue la primera entrada', () => {
    expect(JSON.parse(firstEntryRecord(true, new Date('2026-12-16T10:00:00Z')))).toEqual({
      v: 1,
      estado: 'rapido',
      modelo: 'deducido',
      fecha: '2026-12-16T10:00:00.000Z',
    });
    expect(JSON.parse(firstEntryRecord(false, new Date(0)))).toMatchObject({ modelo: 'nose' });
  });
});

describe('¿hace falta la entrada?', () => {
  it('sí, si no hay idea, ni modelo, ni perfil, ni bienvenida de Astro', () => {
    expect(needsEntry(panel({ ver: 5 }), false)).toBe(true);
  });

  it('no, en cuanto hay cualquiera de esas cosas', () => {
    expect(needsEntry(panel({}), true)).toBe(false);
    expect(needsEntry(panel({ me: { skip: true } }), false)).toBe(false);
    expect(needsEntry(panel({ me: { done: true } }), false)).toBe(false);
    expect(needsEntry(panel({ mdl: { id: 'otro' } }), false)).toBe(false);
    expect(needsEntry(panel({ idea: { name: 'A', pitch: 'B' } }), false)).toBe(false);
  });

  it('una idea a medias (sin frase) no cuenta como idea', () => {
    expect(hasIdea(panel({ idea: { name: 'A', pitch: ' ' } }))).toBe(false);
    expect(needsEntry(panel({ idea: { name: 'A' } }), false)).toBe(true);
  });
});
