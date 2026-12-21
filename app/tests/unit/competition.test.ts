import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/domain/compite/analyze';
import {
  analyzeCompetition,
  competitionScore,
  launchPlaybook,
  levelOf,
  type CompetitionFactor,
} from '../../src/domain/compite/competition';
import { parseBrief } from '../../src/domain/compite/intake';
import { buildFlow } from '../../src/domain/compite/market';
import { detectNiche } from '../../src/domain/compite/niches';

const TUTORING =
  'Clases particulares de matemáticas online para alumnos de ESO en Madrid. Mi cliente ideal son padres preocupados por las notas. Cobraría 20 € la hora y puedo invertir 600 €.';
const BIKES =
  'Taller de reparación de bicicletas eléctricas a domicilio en Teruel para personas mayores. Cobraría 40 € por visita.';

function run(text: string) {
  const reading = parseBrief(text, {});
  const flow = buildFlow(analyze(reading.inp));
  return { flow, niche: detectNiche(text), reading };
}

describe('Análisis de competencia', () => {
  it('el nivel sale de la nota: 66 o más es alta, 45 o más media, el resto baja', () => {
    expect(levelOf(66)).toBe('alta');
    expect(levelOf(65)).toBe('media');
    expect(levelOf(45)).toBe('media');
    expect(levelOf(44)).toBe('baja');
  });

  it('la nota es la media ponderada de los motivos', () => {
    const f = (push: number, weight: number): CompetitionFactor => ({
      id: 'sat',
      label: '',
      value: '',
      push,
      weight,
      src: 'est',
      why: '',
    });
    expect(competitionScore([f(100, 1), f(0, 1)])).toBe(50);
    expect(competitionScore([f(80, 3), f(40, 1)])).toBe(70);
  });

  it('clases particulares: competidores reales verificados y competencia alta', () => {
    const { flow, niche } = run(TUTORING);
    expect(niche?.id).toBe('clases-particulares');
    const a = analyzeCompetition(flow, niche, 'padres preocupados por las notas');
    expect(a.verified).toBe(true);
    expect(a.level).toBe('alta');
    expect(a.rivals.map((r) => r.name)).toContain('Superprof');
    expect(a.rivals.every((r) => r.real)).toBe(true);
    // Los competidores de nicho cuentan como dato real, la saturación como estimación.
    expect(a.factors.find((x) => x.id === 'direct')).toMatchObject({ src: 'real', value: '6' });
    expect(a.factors.find((x) => x.id === 'sat')?.src).toBe('est');
    expect(a.factors.find((x) => x.id === 'scope')?.src).toBe('tuyo');
    expect(a.playbook[0]?.text).toContain('«padres preocupados por las notas»');
    expect(a.playbook[0]?.text).toContain('Tusclasesparticulares');
    expect(a.avoid.length).toBeGreaterThan(0);
  });

  it('sin nicho verificado: lo dice y usa los tipos del sector como estimación', () => {
    const { flow, niche } = run(BIKES);
    expect(niche).toBeNull();
    const a = analyzeCompetition(flow, null);
    expect(a.verified).toBe(false);
    expect(a.rivals.every((r) => !r.real)).toBe(true);
    expect(a.factors.find((x) => x.id === 'direct')?.label).toContain('estimado');
    expect(['alta', 'media', 'baja']).toContain(a.level);
  });

  it('cada nivel tiene su forma de plantear el servicio', () => {
    const { flow } = run(TUTORING);
    const base = { flow, rivals: [], gaps: ['confianza'], audience: '' };
    const low = launchPlaybook({ ...base, level: 'baja' });
    expect(low.steps[0]?.title).toBe('Comprueba que hay demanda de verdad');
    const mid = launchPlaybook({ ...base, level: 'media' });
    expect(mid.steps[0]?.text).toContain('confianza');
    const high = launchPlaybook({ ...base, level: 'alta' });
    expect(high.steps[0]?.text).toContain('los líderes');
    expect(high.steps.map((s) => s.title)).toContain('No compitas solo por precio');
  });
});
