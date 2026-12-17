import { describe, expect, it } from 'vitest';
import { analyze, type AnalysisInput } from '../../src/domain/compite/analyze';
import {
  buildFlow,
  formatMoney,
  formatNumber,
  type MarketAdjust,
  priceLabel,
  specLabel,
  type UserRival,
} from '../../src/domain/compite/market';
import golden from './fixtures/flujo-golden.json';

interface GoldenInput {
  readonly basis: AnalysisInput;
  readonly mkt: MarketAdjust;
  readonly rivals: readonly (UserRival | null)[];
}
interface GoldenCase {
  readonly input: GoldenInput;
  readonly output?: Record<string, unknown>;
  readonly som?: number;
  readonly verdict?: string;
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

/** El flujo como lo guarda el script de oro: sin el análisis ni la función del radio, con las claves ordenadas. */
function canonical({ basis, mkt, rivals }: GoldenInput): string {
  const out: Record<string, unknown> = { ...buildFlow(analyze(basis), mkt, rivals) };
  Reflect.deleteProperty(out, 'rep');
  const eco: Record<string, unknown> = { ...(out['eco'] as Record<string, unknown>) };
  Reflect.deleteProperty(eco, 'radius');
  out['eco'] = eco;
  return JSON.stringify(sortKeys(out));
}

const cases = golden as unknown as GoldenCase[];

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

describe('Flujo de Compite: igual que la clásica (pruebas de oro)', () => {
  it('hay casos de sobra', () => {
    expect(cases.length).toBeGreaterThan(200);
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
      const out = JSON.parse(json) as { market: { som: number }; ads: { verdict: string } };
      wrong.push(
        `#${String(i)} ${JSON.stringify(c.input.basis).slice(0, 70)} → som ${String(out.market.som)}/${String(c.som)}, anuncios ${out.ads.verdict}/${String(c.verdict)}`,
      );
    }
    expect(wrong).toEqual([]);
  });
});

describe('Flujo de Compite: piezas sueltas', () => {
  it('números y dinero a la española', () => {
    expect(formatNumber(1234567.891, 1)).toBe('1.234.567,9');
    expect(formatNumber(-2500)).toBe('−2.500');
    expect(formatNumber('hola')).toBe('hola');
    expect(formatMoney(120.4)).toBe('120 M€');
    expect(formatMoney(4.56)).toBe('4,6 M€');
    expect(formatMoney(0.35)).toBe('350 mil €');
    expect(formatMoney(0.001)).toBe('< 10 mil €');
  });

  it('etiquetas de los ejes del mapa', () => {
    expect([priceLabel(2), priceLabel(5), priceLabel(8)]).toEqual(['económico', 'medio', 'alto']);
    expect([specLabel(2), specLabel(5), specLabel(8)]).toEqual(['estándar', 'medio', 'a medida']);
  });

  it('tus ajustes del mercado se notan y quedan marcados', () => {
    const rep = analyze({
      name: 'Huerto',
      text: 'Cestas de verdura ecológica a domicilio en Sevilla',
      budget: 3000,
    });
    const base = buildFlow(rep);
    const tuned = buildFlow(rep, { geo: 10, seg: 10 });
    expect(base.market.isGeoCustom).toBe(false);
    expect(tuned.market.isGeoCustom).toBe(true);
    expect(tuned.market.sam).toBeCloseTo(base.market.tamV * 0.1 * 0.1);
  });

  it('un rival tuyo aparece en el mapa como «Añadido por ti»', () => {
    const rep = analyze({ text: 'Clases de yoga online por suscripción', budget: 500 });
    const flow = buildFlow(rep, {}, [{ id: 'u1', name: 'Mi vecina', x: 3, share: 5 }]);
    const mine = flow.eco.comps.find((c) => c.user);
    expect(mine?.kind).toBe('Añadido por ti');
    expect(mine?.y).toBe(5);
  });
});
