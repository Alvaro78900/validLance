import { describe, expect, it } from 'vitest';
import { type BriefOptions, detailOf, parseBrief, savedReading } from '../../src/domain/compite/intake';
import golden from './fixtures/lectura-compite-golden.json';

interface GoldenCase {
  readonly text: string;
  readonly opts: BriefOptions;
  readonly profileBudget: number | null;
  readonly output: Record<string, unknown>;
}

const cases = golden as unknown as GoldenCase[];

describe('Lectura de la idea de Compite: igual que la clásica (pruebas de oro)', () => {
  it('hay casos de sobra', () => {
    expect(cases.length).toBeGreaterThan(150);
  });

  it('cada caso da exactamente lo mismo', () => {
    const wrong: string[] = [];
    for (const [i, c] of cases.entries()) {
      const got: unknown = JSON.parse(
        JSON.stringify(parseBrief(c.text, { ...c.opts, profileBudget: c.profileBudget })),
      );
      try {
        expect(got).toEqual(c.output);
      } catch {
        wrong.push(`#${String(i)} ${c.text.slice(0, 50)} ${JSON.stringify(c.opts)}`);
      }
    }
    expect(wrong).toEqual([]);
  });
});

describe('Lectura de la idea de Compite: piezas sueltas', () => {
  it('una idea corta es «Muy básica» o «Básica» y dice qué falta', () => {
    const d = detailOf('Clases de yoga', '');
    expect(d.level).toBeLessThanOrEqual(1);
    expect(d.missing.map((m) => m.k)).toContain('aud');
  });

  it('lo que se guarda no lleva los detalles internos', () => {
    const saved = savedReading(parseBrief('Clases de cocina para estudiantes, 15 € la clase'));
    expect(Object.keys(saved.detail as object).sort()).toEqual(
      ['label', 'level', 'missing', 'msg', 'score', 'words'].sort(),
    );
  });
});
