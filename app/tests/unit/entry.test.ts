import { describe, expect, it } from 'vitest';
import { parsePanel, type PanelObject } from '../../src/classic/panel';
import {
  IDEA_TOO_SHORT,
  checkIdea,
  entryExtras,
  entryPanel,
  planEntry,
} from '../../src/domain/project/entry';
import { MODEL_CHOICES, activeModel, modelBarLabel, pickedCard } from '../../src/domain/project/model';
import { profileBudget, readProjectIdea } from '../../src/domain/project/reading';

const empty = (): PanelObject => (parsePanel(null) as { ok: true; panel: PanelObject }).panel;

describe('comprobar la idea', () => {
  it('pide al menos 10 letras, con el mismo aviso que la clásica', () => {
    expect(checkIdea('  corta ')).toEqual({ ok: false, error: IDEA_TOO_SHORT });
  });
  it('junta espacios y corta a 600 letras', () => {
    expect(checkIdea('  Clases   de cocina  ')).toEqual({ ok: true, idea: 'Clases de cocina' });
    const long = checkIdea('a'.repeat(700));
    expect(long.ok && long.idea.length).toBe(600);
  });
});

describe('entrar con una idea (como «Empezar» de la clásica)', () => {
  it('deduce el modelo y lo marca como deducido', () => {
    const plan = planEntry('Una app para que los vecinos alquilen huertos urbanos por meses');
    expect(plan.model).toBe('saas');
    expect(plan.deduced).toBe(true);
    expect(plan.name).not.toBe('');
  });

  it('guarda la idea, la frase, el nombre, el modelo y que el perfil se salta', () => {
    const plan = planEntry('Tienda online de ropa de segunda mano para niños. Envíos a toda España.');
    const panel = entryPanel(empty(), plan, 1000) as Record<string, Record<string, unknown>>;
    expect(panel['compite']).toEqual({ brief: { text: plan.idea } });
    expect(panel['idea']?.['pitch']).toBe('Tienda online de ropa de segunda mano para niños.');
    expect(panel['mdl']).toEqual({ id: plan.model, sub: '', custom: '', base: 'auto', at: 1000 });
    expect(panel['me']).toEqual({ skip: true, v: 1, at: 1000 });
    expect(panel['view']).toBe('hub');
    expect(panel['ver']).toBe(5);
  });

  it('sin idea: modelo «Otro», sin tocar la idea, y apunta «nose»', () => {
    const plan = planEntry('');
    expect(plan).toEqual({ idea: '', name: '', model: 'otro', deduced: false });
    const panel = entryPanel(empty(), plan, 5);
    expect(panel['idea']).toBeUndefined();
    expect(panel['mdl']).toMatchObject({ id: 'otro' });
    const extras = entryExtras(plan, new Date('2026-12-16T00:00:00Z'));
    expect(extras['lv_splash_welcome_v1']).toBe('1');
    expect(JSON.parse(extras['lv_v3_perfil_inicial'] ?? '{}')).toMatchObject({ modelo: 'nose' });
  });
});

describe('modelo activo y sus nombres', () => {
  it('las 6 tarjetas, en el orden de la clásica', () => {
    expect(MODEL_CHOICES.map((m) => m.id)).toEqual(['saas', 'trade', 'serv', 'shop', 'info', 'otro']);
  });

  it('nombre de la cabecera, también para «Otro» con tu descripción', () => {
    expect(modelBarLabel(activeModel({ mdl: { id: 'saas' } }))).toBe('SaaS & Apps Web');
    expect(
      modelBarLabel(activeModel({ mdl: { id: 'otro', custom: 'Marketplace de huertos para vecinos' } })),
    ).toBe('Otro: Marketplace de huertos pa…');
    expect(modelBarLabel(activeModel({ mdl: { id: 'otro', custom: 'Mixto' } }))).toBe('Otro: Mixto');
    expect(modelBarLabel(activeModel(null))).toBe('');
  });

  it('«crea» se abre como «Infoproductos» + creador', () => {
    expect(pickedCard(activeModel({ mdl: { id: 'info', sub: 'crea' } }))).toEqual({
      id: 'info',
      sub: 'crea',
    });
    expect(pickedCard(activeModel({ mdl: { id: 'raro' } }))).toEqual({ id: '', sub: '' });
  });
});

describe('lectura de la idea guardada', () => {
  it('usa el presupuesto del perfil si no lo dices en la idea', () => {
    const panel = {
      compite: { brief: { text: 'Clases de cocina online para estudiantes' } },
      me: { cap: 'c1' },
    };
    expect(profileBudget(panel)).toBe(300);
    expect(readProjectIdea(panel)?.budget).toEqual({ v: 300, src: 'perfil' });
  });
  it('sin idea guardada no hay lectura', () => {
    expect(readProjectIdea({ ver: 5 })).toBeNull();
    expect(readProjectIdea(null)).toBeNull();
  });
});
