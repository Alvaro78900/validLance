import { describe, expect, it } from 'vitest';
import { MENTOR_UNKNOWN, mentorAnswer } from '../../src/domain/astro/mentor';
import { demandLine, demandResults, journey, nextStep, zones } from '../../src/domain/project/journey';

const IDEA = { name: 'Café en bici', pitch: 'Café repartido en bici a oficinas' };
const RESULTS = { ver: 5, valida: { res: { V: 140, R: 12, E: 9, HI: 4, PAY: 2, at: 1 } } };
const ME = {
  v: 1,
  name: 'Lucía',
  occ: 'est',
  res: ['nov'],
  goal: 'extra',
  hours: 6,
  when: [],
  cap: 'c1',
  done: true,
};

describe('la ruta del proyecto', () => {
  it('tiene las 5 herramientas en orden y una sola que toca ahora', () => {
    const tools = journey(null);
    expect(tools.map((t) => t.name)).toEqual(['Compite', 'Valida', 'Decisión', 'Genera', 'Lanza']);
    expect(tools.filter((t) => t.next).map((t) => t.id)).toEqual(['compite']);
    expect(tools.every((t) => t.percent === 0)).toBe(true);
  });

  it('Decisión cuenta los datos que tienes, no el avance general', () => {
    const decision = (panel: Parameters<typeof journey>[0]) =>
      journey(panel).find((t) => t.id === 'decision');
    expect(decision({ ver: 5, idea: IDEA })?.status).toBe('Faltan datos');
    expect(decision(RESULTS)?.status).toBe('Tienes 1 de 3 datos');
    const all = decision({ ...RESULTS, compite: { ran: { at: 1 } }, est: { touched: true } });
    expect(all?.percent).toBe(100);
  });

  it('Compite avanza con el análisis y los apartados esenciales', () => {
    const compite = journey({ ver: 5, compite: { ran: { at: 1 } } }).find((t) => t.id === 'compite');
    expect(compite).toMatchObject({ percent: 20, status: 'Análisis hecho' });
  });
});

describe('las 4 zonas', () => {
  it('sin datos, todas dicen «Pendiente»', () => {
    for (const z of zones(null)) expect(z).toMatchObject({ line: 'Pendiente', pending: true });
  });

  it('con datos, enseñan los tuyos', () => {
    const list = zones({ ...RESULTS, idea: IDEA, me: ME, compite: { ran: { at: 1 } } });
    expect(list.map((z) => z.pending)).toEqual([false, false, false, false]);
    expect(list[0]?.line).toBe('12 registros de 140 visitas');
    expect(list[3]?.line).toMatch(/^\d+ de \d+ tareas$/);
  });

  it('los resultados de Valida a cero no cuentan como medidos', () => {
    expect(demandResults({ ver: 5, valida: { res: { V: 0, R: 0, E: 0 } } })).toBeNull();
    expect(demandLine({ visits: 0, signups: 0, surveys: 1 })).toBe('1 respuesta');
    expect(demandLine({ visits: 1, signups: 1, surveys: 0 })).toBe('1 registro de 1 visita');
  });
});

describe('tu siguiente paso', () => {
  it('sin nada, Compite; con el análisis hecho, Precio', () => {
    expect(nextStep(null)).toMatchObject({ button: 'Ir a Compite' });
    const step = nextStep({ ver: 5, idea: IDEA, compite: { ran: { at: 1 } } });
    expect(step.button).toBe('Ir a Precio');
    expect(step.title).not.toMatch(/Estrategia/);
  });

  it('con tu perfil, sale de tus tareas', () => {
    const step = nextStep({ ver: 5, me: ME });
    expect(step.title.length).toBeGreaterThan(10);
    expect(step.why).not.toBe('');
  });
});

describe('Astro, mentor del proyecto (reglas)', () => {
  const ask = (text: string, panel: Parameters<typeof journey>[0] = null) =>
    mentorAnswer(text, { panel, agentIdeaText: '' });

  it('contesta con tus datos y ofrece a dónde ir', () => {
    expect(ask('¿Qué hago ahora?').go?.label).toBe('Ir a Compite');
    expect(ask('¿Alguien lo quiere?', RESULTS).text).toContain('12 registros de 140 visitas');
    expect(ask('¿Qué me falta?').text).toContain('Validación, Competencia, Información');
    expect(ask('¿Qué toca esta semana?').go?.label).toBe('Preparar mis tareas');
    expect(ask('¿Qué toca esta semana?', { ver: 5, me: ME }).text).toMatch(/^Esta semana: /);
    expect(ask('¿Cómo voy?').text).toContain('Compite, sin empezar');
  });

  it('lo de invertir se lo deja a Orión, sin aconsejar', () => {
    for (const q of [
      '¿En qué debería invertir?',
      '¿Compro bitcoin?',
      'háblame de ETF',
      'acciones de Apple',
    ]) {
      const answer = ask(q);
      expect(answer.go?.label).toBe('Ir a Orión');
      expect(answer.text).toContain('no te dice qué comprar');
    }
  });

  it('si no lo sabe, lo dice', () => {
    expect(ask('¿Qué tiempo hizo en 1990 en Cuenca?').text).not.toBe('');
    expect(ask('cuéntame un chiste').text).toBe(MENTOR_UNKNOWN);
  });
});
