/**
 * Pruebas de oro del centro de control: estado, nota y avance de cada módulo, y la recomendación de
 * Astro, iguales que en la clásica. Los casos salen de `scripts/clasica/oro-hub.mjs`.
 */
import { describe, expect, it } from 'vitest';
import golden from './fixtures/hub-golden.json';
import { hubCards, hubSuggestion, HUB_MODULES } from '../../src/domain/project/hub';
import type { PanelObject } from '../../src/classic/panel';

describe('centro de control (oro de la clásica)', () => {
  it('hay casos de sobra', () => {
    expect(golden.length).toBeGreaterThan(100);
  });

  it.each(golden.map((c, i) => [i, c] as const))('caso %i', (_i, c) => {
    const panel = c.panel as PanelObject;
    const cards = hubCards(panel).map((card) => [card.id, card.tone, card.status, card.note, card.percent]);
    expect(cards).toEqual(c.cards);
    const rec = hubSuggestion(panel);
    expect([rec.id, rec.why, rec.source, rec.step ?? null]).toEqual(c.rec);
  });
});

describe('recomendación con la idea que contaste en el chat de Astro', () => {
  it('usa esa idea si aún no hay análisis', () => {
    const rec = hubSuggestion({ ver: 5 }, 'Quiero darme de alta y hacer el papeleo de mi tienda');
    expect(rec.id).toBe('lan');
    expect(rec.source).toBe('idea');
    expect(rec.why).toContain('«Quiero darme de alta y hacer el papeleo de mi tienda»');
  });

  it('sin nada, empieza por la competencia', () => {
    const rec = hubSuggestion(null);
    expect(rec).toMatchObject({ id: 'eco', source: 'modelo', to: 'compite' });
  });

  it('los 6 apartados, en el orden de la clásica', () => {
    expect(HUB_MODULES.map((m) => m.id)).toEqual(['eco', 'est', 'gen', 'val', 'lan', 'pan']);
  });
});
