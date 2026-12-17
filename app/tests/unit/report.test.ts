import { describe, expect, it } from 'vitest';
import type { PanelObject } from '../../src/classic/panel';
import { ranFlow } from '../../src/domain/compite/brief';
import { nicheForRan } from '../../src/domain/compite/niches';
import { reportFileName, reportText, type SavedReading } from '../../src/domain/compite/report';
import golden from './fixtures/informe-golden.json';

interface GoldenCase {
  readonly compite: Record<string, unknown>;
  readonly text: string;
}

const cases = golden as unknown as GoldenCase[];
const flags = (v: unknown): Record<string, boolean> =>
  v && typeof v === 'object' ? (v as Record<string, boolean>) : {};

function reportLikeNew(compite: Record<string, unknown>): string {
  const panel: PanelObject = { compite };
  const flow = ranFlow(panel);
  if (!flow) throw new Error('sin informe');
  const ran = compite['ran'] as { text: string; det: SavedReading; name: string; niche?: string };
  return reportText({
    flow,
    adopt: flags(compite['adopt']),
    road: flags(compite['road']),
    star: flags(compite['star']),
    ran,
    niche: nicheForRan(ran),
  });
}

describe('Informe de Compite: igual que el de la clásica (pruebas de oro)', () => {
  it('hay casos de sobra y con nichos reales', () => {
    expect(cases.length).toBeGreaterThan(40);
    expect(cases.filter((c) => c.text.includes('## Competidores reales')).length).toBeGreaterThan(5);
  });

  it.each(cases.map((c, i) => [i, c] as const))('informe %i', (_i, c) => {
    expect(reportLikeNew(c.compite)).toBe(c.text);
  });
});

describe('Informe de Compite: nombre del archivo', () => {
  it('sin tildes ni signos', () => {
    expect(reportFileName('Café en Bici!')).toBe('analisis-mercado-cafe-en-bici.md');
    expect(reportFileName('')).toBe('analisis-mercado-analisis.md');
    expect(reportFileName('¡¡¡')).toBe('analisis-mercado-analisis.md');
  });
});
