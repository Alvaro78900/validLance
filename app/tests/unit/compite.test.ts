import { describe, expect, it } from 'vitest';
import {
  analyze,
  type AnalysisInput,
  quickClarity,
  shortName,
  withAdopt,
} from '../../src/domain/compite/analyze';
import golden from './fixtures/compite-golden.json';

interface GoldenCase {
  readonly input: AnalysisInput;
  readonly output?: Record<string, unknown>;
  readonly viab?: number;
  readonly risk?: number;
  readonly prob?: number;
  readonly sha?: string;
}

const sortKeys = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(sortKeys)
    : value && typeof value === 'object'
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((k) => [k, sortKeys((value as Record<string, unknown>)[k])]),
        )
      : value;

/** El resultado como lo guarda el script de oro: sin la tabla del sector y con las claves ordenadas. */
function canonical(input: AnalysisInput): string {
  const out: Record<string, unknown> = { ...analyze(input) };
  Reflect.deleteProperty(out, 'P');
  return JSON.stringify(sortKeys(out));
}

const cases = golden as unknown as GoldenCase[];

/** Huella sha-256 en hexadecimal (la misma que guarda el script de oro). */
async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

describe('Compite: igual que la clásica (pruebas de oro)', () => {
  it('hay casos de sobra', () => {
    expect(cases.length).toBeGreaterThan(250);
  });

  it.each(cases.filter((c) => c.output).map((c, i) => [i, c] as const))('caso completo %i', (_i, c) => {
    expect(JSON.parse(canonical(c.input))).toEqual(c.output);
  });

  it('todos los demás casos dan exactamente lo mismo', async () => {
    const wrong: string[] = [];
    for (const [i, c] of cases.entries()) {
      if (!c.sha) continue;
      const json = canonical(c.input);
      if ((await sha256(json)) === c.sha) continue;
      const out = JSON.parse(json) as { viab: number; risk: number; prob: number };
      wrong.push(
        `#${String(i)} ${JSON.stringify(c.input).slice(0, 80)} → viab ${String(out.viab)}/${String(c.viab)}, riesgo ${String(out.risk)}/${String(c.risk)}`,
      );
    }
    expect(wrong).toEqual([]);
  });
});

describe('Compite: piezas sueltas', () => {
  it('nombre corto de un competidor', () => {
    expect(shortName('Apps de recetas y menús genéricos (gratis)')).toBe('Apps de recetas y menús');
    expect(shortName('Corto')).toBe('Corto');
  });

  it('claridad: dice lo que falta', () => {
    const q = quickClarity('Clases de cocina');
    expect(q.missing).toContain('cuánto cobrarías');
    expect(q.confidence.l).toBe('Baja');
  });

  it('adoptar una propuesta nunca baja la viabilidad', () => {
    const r = analyze({
      name: 'Huerto',
      text: 'Una app para que los vecinos alquilen huertos urbanos',
      budget: 2000,
    });
    for (const p of r.props) {
      expect(withAdopt(r, { [p.id]: true }).viab).toBeGreaterThanOrEqual(r.viab);
    }
    expect(withAdopt(r).viab).toBe(r.viab);
  });
});
