/**
 * El perfil de Astro y la ruta guardada: se escriben en el formato de la clásica y no tocan nada más.
 */
import { describe, expect, it } from 'vitest';
import {
  cleanName,
  formatHours,
  profileSummary,
  readProfile,
  routeInfo,
  shorten,
  withProfile,
  withRouteOpen,
  withRouteStep,
  withoutProfile,
} from '../../src/domain/route/profile';
import { effectivePanel } from '../../src/classic/state';
import { readClassicView } from '../../src/classic/bridge';
import { FakeStorage } from './helpers';

const DRAFT = {
  name: 'lucía pérez',
  occ: 'emp',
  res: ['nov', 'soc'],
  goal: 'extra',
  goalTxt: 'Llegar a 500 € al mes',
  hours: 6,
  when: ['noc'],
  cap: 'c1',
};
const BASE = {
  ver: 5,
  idea: { name: 'Huerta', pitch: 'Verduras de cerca' },
  mdl: { id: 'serv' },
  landing: { tone: 'x' },
};

describe('nombre y textos', () => {
  it('pone en mayúscula cada nombre si lo escribiste todo igual', () => {
    expect(cleanName('lucía pérez')).toBe('Lucía Pérez');
    expect(cleanName('JOSÉ-LUIS')).toBe('José-Luis');
    expect(cleanName('McDonald')).toBe('McDonald');
    expect(cleanName('  <b>ana</b>  ')).toBe('Bana/b');
  });

  it('horas y textos cortos como la clásica', () => {
    expect(formatHours(3.5)).toBe('3,5 h');
    expect(formatHours(4)).toBe('4 h');
    expect(shorten('Habla con 10 personas de tu público: pregunta cómo lo resuelven hoy', 44)).toBe(
      'Habla con 10 personas de tu público:…',
    );
  });
});

describe('guardar el perfil', () => {
  it('«Preparar mi ruta» lo deja hecho, prepara la ruta y no toca lo demás', () => {
    const panel = withProfile(BASE, DRAFT, { now: 1000, finish: true });
    expect(panel['landing']).toEqual({ tone: 'x' });
    const me = panel['me'] as Record<string, unknown>;
    expect(me).toMatchObject({ name: 'Lucía Pérez', done: true, skip: false, v: 1, at: 1000, hours: 6 });
    expect(panel['route']).toMatchObject({ at: 1000, sig: 'emp|nov+soc|extra|6|c1|serv|1' });
    const info = routeInfo(panel);
    expect(info?.route.fam).toBe('serv');
    expect(info?.slots).toEqual(['Lun por la noche', 'Mié por la noche', 'Jue por la noche']);
  });

  it('al editar, la ruta conserva cuándo empezó y los pasos hechos', () => {
    const first = withProfile(BASE, DRAFT, { now: 1000, finish: true });
    const marked = withRouteStep(first, 'compete', true, { now: 1500 });
    expect(marked).not.toBeNull();
    const again = withProfile(marked ?? {}, { ...DRAFT, hours: 12 }, { now: 2000, finish: true });
    expect(again['route']).toMatchObject({
      at: 1000,
      done: { compete: 1500 },
      sig: 'emp|nov+soc|extra|12|c1|serv|1',
    });
  });

  it('«Saltar por ahora» guarda lo contestado sin dejarlo hecho', () => {
    const panel = withProfile(BASE, { ...DRAFT, skip: true }, { now: 1000 });
    expect(readProfile(panel)).toMatchObject({ done: false, skip: true, occ: 'emp' });
    expect(panel['route']).toBeUndefined();
    expect(routeInfo(panel)).toBeNull();
  });

  it('«Borrar mi perfil» lo vacía y empieza la ruta desde cero', () => {
    const first = withProfile(BASE, DRAFT, { now: 1000, finish: true });
    const cleared = withoutProfile(first);
    expect(readProfile(cleared)).toEqual({
      name: '',
      occ: '',
      res: [],
      goal: '',
      goalTxt: '',
      hours: 0,
      when: [],
      cap: '',
      done: false,
      skip: false,
    });
    expect(cleared['route']).toEqual({ done: {}, sig: '', at: 0, open: false });
    expect(cleared['idea']).toEqual(BASE.idea);
  });

  it('el resumen usa los textos de las opciones', () => {
    expect(profileSummary({ ...DRAFT, name: 'Lucía' })).toEqual({
      name: 'Lucía',
      occ: 'Trabajo por cuenta ajena',
      res: ['Primera vez emprendiendo', 'Tengo socio/a o equipo'],
      goal: 'Ingresos extra',
      goalTxt: 'Llegar a 500 € al mes',
      hours: '4 a 8 h a la semana',
      when: ['noches'],
      cap: 'Hasta 500 €',
    });
  });
});

describe('pasos de la ruta', () => {
  const panel = withProfile(BASE, DRAFT, { now: 1000, finish: true });

  it('marca y desmarca un paso con la hora', () => {
    const marked = withRouteStep(panel, 'talk', true, { now: 5000 });
    expect((marked?.['route'] as { done: object }).done).toEqual({ talk: 5000 });
    const unmarked = withRouteStep(marked ?? {}, 'talk', false, { now: 6000 });
    expect((unmarked?.['route'] as { done: object }).done).toEqual({});
  });

  it('no marca pasos que no están en tu ruta ni sin perfil', () => {
    expect(withRouteStep(panel, 'present', true, { now: 1 })).toBeNull();
    expect(withRouteStep(BASE, 'talk', true, { now: 1 })).toBeNull();
  });

  it('los pasos que ya hiciste en la app se marcan solos', () => {
    const info = routeInfo(panel);
    expect(info?.auto).toEqual({ idea: 1 });
    expect(info?.route.steps.some((s) => s.id === 'idea')).toBe(false);
    const withAnalysis = routeInfo({ ...panel, compite: { ran: { at: 1 } }, est: { touched: true } });
    expect(withAnalysis?.auto).toEqual({ idea: 1, compete: 1, income: 1, price: 1 });
    expect(withAnalysis?.progress.n).toBe(2);
  });

  it('esta semana: los pasos de la semana del primer paso pendiente', () => {
    const info = routeInfo(panel);
    expect(info?.week.n).toBe(1);
    expect(info?.rows.map((s) => s.id)).toEqual(['learn', 'compete', 'price', 'talk']);
    expect(info?.finished).toBe(false);
  });

  it('recuerda si abriste la ruta completa', () => {
    expect(withRouteOpen(BASE, true)['route']).toEqual({ done: {}, sig: '', at: 0, open: true });
    expect(routeInfo(withRouteOpen(panel, true))?.open).toBe(true);
  });
});

describe('datos de la clásica', () => {
  it('lo que falta se lee con sus valores por defecto', () => {
    const full = effectivePanel({ valida: { seen: [true, true] } });
    expect(full['valida']).toMatchObject({ seen: [true, true], pub: [false, false, false, false] });
    expect(full['me']).toMatchObject({ done: false, hours: 0 });
  });

  it('sabe si le contaste tu idea a Astro en el chat de la clásica', () => {
    expect(readClassicView(new FakeStorage({ lv_agent_v1: '{"idea":"Huertos urbanos"}' })).agentIdea).toBe(
      true,
    );
    expect(readClassicView(new FakeStorage({ lv_agent_v1: '{"idea":"  "}' })).agentIdea).toBe(false);
  });
});
