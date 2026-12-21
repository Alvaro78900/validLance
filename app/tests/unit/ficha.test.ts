import { describe, expect, it } from 'vitest';
import type { PanelObject } from '../../src/classic/panel';
import {
  appendStem,
  briefKey,
  isStale,
  pitchOf,
  readBrief,
  withAdjust,
  withAnalysis,
  withAutoAdjust,
  withMarketAdjust,
  marketAdjust,
  withBriefText,
  withCancelEdit,
} from '../../src/domain/compite/brief';
import golden from './fixtures/ficha-golden.json';

interface GoldenCase {
  readonly before: PanelObject;
  readonly after: { readonly compite: Record<string, unknown>; readonly idea: Record<string, unknown> };
}

const cases = golden as unknown as GoldenCase[];

/** Analiza como la nueva y devuelve lo mismo que se guardó de la clásica (sin la hora). */
function analyzeLikeNew(before: PanelObject) {
  const at = 1;
  const next = withAnalysis(before, readBrief(before), briefKey(before), at);
  const compite = next['compite'] as Record<string, unknown>;
  const idea = next['idea'] as Record<string, unknown>;
  return { compite, idea };
}

describe('Ficha de Compite: guarda lo mismo que la clásica al analizar (pruebas de oro)', () => {
  it('hay casos de sobra', () => {
    expect(cases.length).toBeGreaterThanOrEqual(40);
  });

  it.each(cases.map((c, i) => [i, c] as const))('caso %i', (_i, c) => {
    const got = analyzeLikeNew(c.before);
    const want = c.after;
    const wantRan = { ...(want.compite['ran'] as Record<string, unknown>), at: 1 };
    expect(got.compite['ran']).toEqual(wantRan);
    expect(got.compite['adopt']).toEqual({});
    expect(got.compite['sel']).toBeNull();
    expect(got.compite['autoName'] ?? (c.before['compite'] as Record<string, unknown>)['autoName']).toBe(
      want.compite['autoName'],
    );
    for (const key of ['name', 'pitch', 'audience', 'sector'])
      expect([key, got.idea[key]]).toEqual([key, want.idea[key]]);
  });
});

describe('Ficha de Compite: cambios sueltos', () => {
  const base: PanelObject = { compite: { brief: { text: 'Clases de yoga online para oficinistas' } } };

  it('el informe se queda viejo al cambiar la idea y deja de estarlo al descartar', () => {
    const ran = withAnalysis(base, readBrief(base), briefKey(base), 5);
    expect(isStale(ran)).toBe(false);
    const edited = withBriefText(ran, 'Clases de pilates online');
    expect(isStale(edited)).toBe(true);
    expect(isStale(withCancelEdit(edited))).toBe(false);
  });

  it('los ajustes cuentan para el informe y «todo automático» los quita', () => {
    const ran = withAnalysis(base, readBrief(base), briefKey(base), 5);
    const tuned = withAdjust(ran, { budget: '12.000 €', scope: 'local' });
    expect(isStale(tuned)).toBe(true);
    const brief = (tuned['compite'] as { brief: { adj: { budget: string } } }).brief;
    expect(brief.adj.budget).toBe('12000');
    expect(isStale(withAutoAdjust(tuned))).toBe(false);
  });

  it('añadir lo que falta y la frase corta', () => {
    expect(appendStem('Clases de yoga', 'money')).toBe('Clases de yoga. Cobraría ');
    expect(appendStem('Clases de yoga.', 'aud')).toBe('Clases de yoga. Mi cliente ideal es ');
    expect(appendStem('', 'chan')).toBe('Llegaría a mis primeros clientes por ');
    expect(pitchOf('Hola. Adiós')).toBe('Hola.');
    expect(pitchOf('a '.repeat(100)).length).toBeLessThanOrEqual(140);
  });
});

describe('Ficha de Compite: deslizadores del mercado', () => {
  it('guardan el % en compite.mkt sin tocar lo demás, y null vuelve al calculado', () => {
    const base = { compite: { ran: { text: 'x' }, mkt: { geo: 20 } }, idea: { name: 'A' } };
    const moved = withMarketAdjust(base, { seg: 12 });
    expect(moved['compite']).toEqual({ ran: { text: 'x' }, mkt: { geo: 20, seg: 12 } });
    expect(moved['idea']).toEqual({ name: 'A' });
    expect(marketAdjust(moved)).toEqual({ geo: 20, seg: 12 });
    expect(marketAdjust(withMarketAdjust(moved, { geo: null, seg: null }))).toEqual({ geo: null, seg: null });
  });
});
